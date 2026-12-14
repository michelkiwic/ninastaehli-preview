// All outlines and hinge points are in the coordinates of the original 2048 × 1536 photograph.
const photo = document.querySelector(".source");
const stage = document.querySelector("canvas");
const ctx = stage.getContext("2d");
const poster = document.querySelector(".poster");
const motion = document.querySelector(".motion");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const blackPaper = document.documentElement.dataset.paper === "black";
const blue = getComputedStyle(document.documentElement).getPropertyValue("--blue").trim();
const rad = Math.PI / 180;

function sheet(width, height) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  return surface.getContext("2d");
}

// Develop one high-contrast black and white print. Cache each cut and its blue ink
// impression once so the animation only needs to position and rotate paper.
function cutPaper() {
  const print = sheet(photo.naturalWidth, photo.naturalHeight);
  print.drawImage(photo, 0, 0);
  const pixels = print.getImageData(0, 0, print.canvas.width, print.canvas.height);
  const { data } = pixels;
  // Keep the edges of the black shoes and hair visible against the dark paper.
  const shadowFloor = blackPaper ? 30 : 0;
  const printScale = (255 - shadowFloor) / 255;
  for (let i = 0; i < data.length; i += 4) {
    const gray = data[i] * .26 + data[i + 1] * .64 + data[i + 2] * .1;
    const grain = (Math.random() - .5) * 28;
    const tone = Math.max(0, (gray - 50) * 1.31 + grain);
    data[i] = data[i + 1] = data[i + 2] = shadowFloor + tone * printScale;
  }
  print.putImageData(pixels, 0, 0);

  // Print the blank corner next to the first column as a fine paper grain.
  const texture = sheet(144, 128);
  const tile = texture.createImageData(144, 128);
  for (let i = 0; i < tile.width * tile.height; i++) {
    const source = ((423 + Math.floor(i / tile.width)) * pixels.width + 257 + i % tile.width) * 4;
    const value = 128 + (data[source] - data[source + 4]) * 5;
    tile.data.set([value, value, value, 255], i * 4);
  }
  texture.putImageData(tile, 0, 0);
  poster.style.setProperty("--tooth", "url(" + texture.canvas.toDataURL() + ")");

  function cut(path, x, y, w, h, pinX, pinY) {
    const piece = sheet(w, h);
    piece.translate(-x, -y);
    piece.clip(new Path2D(path));
    piece.drawImage(print.canvas, 0, 0);
    const ink = sheet(w, h);
    ink.drawImage(piece.canvas, 0, 0);
    ink.globalCompositeOperation = "source-in";
    ink.fillStyle = blue;
    ink.fillRect(0, 0, w, h);
    return { piece: piece.canvas, ink: ink.canvas, x: x - pinX, y: y - pinY };
  }
  return {
    body: cut(`M226 392 L739 337 744 410 997 414 1028 224 1503 285 1494 410 1517 430
      Q1570 408 1584 465 L1624 514 1656 543 Q1703 563 1710 608 L1760 711
      Q1758 801 1748 900 L1753 1080 1570 1073 1534 1096 1530 1124 1503 1142 1484 1119
      Q1418 1147 1393 1138 L1330 1060 Q1272 1059 1174 1086 L1161 1046 765 1039
      L760 1046 226 1090 Q241 841 231 727Z`, 221, 220, 1545, 930, 1024, 715),
    head: cut(`M1753 715 Q1768 696 1783 681 L1822 658 Q1852 644 1920 655
      Q2010 669 2015 770 L1984 837 Q1966 865 1908 873 Q1883 876 1852 855
      Q1801 842 1792 831 L1755 829Z`, 1749, 643, 273, 237, 1885, 760),
    footA: cut(`M231 508 Q171 491 158 465 L104 428 Q68 412 87 462
      Q99 496 134 518 Q189 552 195 588 Q199 622 234 646Z`, 74, 420, 167, 229, 229, 571),
    footB: cut(`M239 938 Q177 950 161 1002 Q162 1028 131 1039 L70 1068
      Q6 1140 45 1158 Q62 1163 117 1116 Q153 1076 232 1054Z`, 25, 934, 218, 234, 229, 997),
    hand: cut(`M1515 432 Q1491 387 1439 410 Q1411 451 1457 511 Q1464 536 1391 620
      Q1376 643 1396 636 L1447 583 1408 662 Q1404 681 1421 670 L1465 600
      L1437 681 Q1437 703 1453 689 L1489 605 1480 683 Q1484 704 1498 688
      L1517 612 Q1547 654 1565 633 Q1539 622 1529 578 L1521 508 Q1504 468 1515 432Z`,
      1378, 398, 194, 303, 1473, 409),
    page: cut("M228 393 L739 339 765 1041 226 1088 237 793Z", 221, 334, 551, 760, 233, 716)
  };
}

function stamp(part, x, y, angle = 0, sx = 1, sy = sx, ink = false, opacity = 1) {
  if (opacity <= 0 || !sx || !sy) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle * rad);
  ctx.scale(sx, sy);
  ctx.globalAlpha = opacity;
  ctx.drawImage(ink ? part.ink : part.piece, part.x, part.y);
  ctx.restore();
}

const mix = (a, b, t) => a + (b - a) * t;
function ease(time, start, end) {
  const t = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

let pieces;
let width, height;
let pointerX = 0, pointerY = 0, driftX = 0, driftY = 0;
let cursorTravel;
const duration = 13;

function updateParallax() {
  const offsetX = cursorTravel * driftX;
  const offsetY = cursorTravel * driftY;
  poster.style.setProperty("--cursor-x", offsetX.toFixed(2) + "px");
  poster.style.setProperty("--cursor-y", offsetY.toFixed(2) + "px");
}
// In flight the newspaper stays whole. Extra feet kick out from behind the
// fold, then two more heads pop out of the collar like a strip of contact prints.
function flight(t, amount, angle, scale) {
  const { footA, footB, body, head } = pieces;
  const kick = Math.sin(t * Math.PI * 2);
  const flare = ease(t, .35, 1.2) - ease(t, 2.45, 3.4);
  const split = ease(t, 1.55, 2.35) - ease(t, 3.2, 3.85);
  const speed = 1 - amount + (1 - ease(t, 0, .85)) + ease(t, 3.45, 4.25) + ease(t, 12.35, 13);
  ctx.save();
  ctx.rotate(angle * rad);
  ctx.scale(scale * amount, scale * amount);
  // A streak of progressively fainter misregistered blue prints.
  for (let i = 4; i > 0; i--) {
    const x = -24 - speed * i * 46;
    const y = 25 + 6 * i;
    const alpha = i === 1 ? 1 : speed * .09;
    stamp(body, x, y, 0, 1, 1, true, alpha);
    stamp(footA, x - 786, y - 144, 6 * kick, 1, 1, true, alpha);
    stamp(footB, x - 786, y + 282, -6 * kick, 1, 1, true, alpha);
    stamp(head, x + 861, y + 45, 0, 1, 1, true, alpha);
  }
  for (const side of [-1, 1]) {
    const foot = side < 0 ? footA : footB;
    const base = 69 + side * 213;
    const turn = -side * 6 * kick;
    stamp(foot, -773, base, turn);
    if (flare > 0) {
      stamp(foot, -773, base - side * 155 * flare, turn + side * (28 + 9 * kick) * flare);
    }
    if (split > 0) stamp(head, 861 - 123 * split, 45 + side * split * 245, side * 24 * split);
  }
  if (amount === 1) stamp(head, 861, 45, kick * 2);
  stamp(body, 0, 0);
  ctx.restore();
}

// The same open spread becomes four wings, hinged on the spine.
function butterfly(t, amount, scale) {
  const { page, footA, footB } = pieces;
  const flap = Math.sin((t - 4.7) * 7.2);
  const span = 1 + .19 * flap;
  ctx.save();
  ctx.scale(amount * scale, amount * scale);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    stamp(page, 0, 50, 29 + 6 * flap, .77 * span, .52, true);
    stamp(page, 0, 10, 29 + 6 * flap, .77 * span, .52);
    stamp(page, 10, -70, -28 + 9 * flap, 1.12 * span, .62, true);
    stamp(page, 0, -30, -28 + 9 * flap, 1.12 * span, .62);
    ctx.restore();
  }
  stamp(footA, -55, 230, -77 + 9 * flap);
  stamp(footB, 55, 230, -102 - 9 * flap);
  stamp(page, -108, 38, 0, .4, .65);
  ctx.restore();
}

// A clock of hands. The delayed growth makes the fingers unfurl in sequence.
function flower(t, amount, scale) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.rotate((t * 29 + driftX * 16) * rad);
  for (let i = 0; i < 12; i++) {
    const start = 8.13 + i * .052;
    const reach = (ease(t, start, start + .52) - ease(t, 12 + i * .031, 12.64 + i * .031));
    if (reach <= 0) continue;
    const stretch = reach * (1.42 + .17 * Math.cos(5 * t - i * .9));
    ctx.save();
    ctx.rotate(i * 30 * rad);
    stamp(pieces.hand, 19, 118 * amount, -1, 1.08 * reach, stretch, true);
    stamp(pieces.hand, 0, 105 * amount, 0, 1.08 * reach, stretch);
    ctx.restore();
  }
  ctx.restore();
}

// A passing reflection is masked to the two lenses in the original portrait.
const glasses = new Path2D(`M1885 695 Q1880 667 1908 669 Q1935 668 1934 707
  Q1934 730 1917 731 Q1886 729 1885 695Z M1901 755 Q1934 729 1943 773
  Q1952 818 1914 811 Q1894 807 1894 777Z`);

function reflection(t, size, angle) {
  if (t <= 10.96 || t >= 11.76) return;
  ctx.save();
  ctx.rotate(angle * rad);
  ctx.scale(size, size);
  ctx.translate(-1885, -760);
  ctx.clip(glasses);
  ctx.translate(1910, mix(606, 866, (t - 10.96) / .8));
  ctx.rotate(.55);
  ctx.fillStyle = blue;
  ctx.fillRect(-70, -13, 140, 27);
  ctx.fillStyle = "white";
  ctx.fillRect(-70, -2, 140, 7);
  ctx.fillRect(-70, 9, 140, 2);
  ctx.restore();
}

function draw(t) {
  const beat = t * Math.PI * 2 / duration;
  const portrait = width / height <= .65;
  const wide = ease(width / height, 1, 1.65);
  const x = width * (portrait ? .53 : .64 - wide * .045);
  const y = height * (portrait ? .46 : .405 - wide * .036);
  const scale = Math.min(Math.hypot(x, y), height * 1.20, width * 1.24) / 2000;
  const wingScale = Math.min(width * (portrait ? .955 : .76), height * .86) / 1600;
  const sunScale = Math.min(width * .87, height * .606) / 1140;
  const lift = ease(t, 3.9, 4.86);
  const fold = ease(t, 8.13, 8.95);
  const land = ease(t, 12.05, 13);
  const flying = 1 - lift + land;
  const wings = lift - fold;
  const sun = fold - land;
  const angle = -Math.atan2(y, x) / rad + 2.3 * Math.sin(beat * 3) + driftY * 3;
  const tilt = wings * ((portrait ? 0 : -14) + 10 * Math.sin(beat * 4) + driftX * 6) + sun * driftX * 4;
  const shake = Math.sin(beat * 6);
  const push = (ease(t, 0, 1.15) - ease(t, 1.15, 3.3) - .42 * (ease(t, 3.3, 3.82) - lift));
  const cx = width * (.51 + (portrait ? .012 : .038) * push + (portrait ? .01 : .06) * wings
    + (portrait ? .013 : .045) * wings * Math.cos(beat * 4)) + driftX * cursorTravel * 1.65;
  const cy = height * (.47 - (portrait ? .026 : .02) * push + .011 * shake - .013 * flying)
    + driftY * cursorTravel * 1.65;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt * rad);
  if (flying > 0) flight(t, flying, angle, scale);
  if (wings > 0) butterfly(t, wings, wingScale);
  if (sun > 0) flower(t, sun, sunScale);
  // Keep the face in view throughout both changes of scale.
  if (flying < 1) {
    const hx = flying * scale * (861 * Math.cos(angle * rad) - 45 * Math.sin(angle * rad));
    const hy = flying * scale * (861 * Math.sin(angle * rad) + 45 * Math.cos(angle * rad))
      - wings * wingScale * 196;
    const zoom = ease(t, 10.4, 10.97) - ease(t, 11.84, 12.51);
    const size = flying * scale + wings * wingScale * 1.48 + sun * sunScale * (2.1 + shake * .12 + zoom);
    const rotation = mix(-90 + shake * 5 + driftX * 9, angle, flying);
    stamp(pieces.head, hx - size * 9, hy + size * 8, rotation, size, size, true);
    stamp(pieces.head, hx, hy, rotation, size);
    reflection(t, size, rotation);
  }
  ctx.restore();
}

let time = 0;
let lastFrame;
let request;
let playing = !reduced.matches;

function frame(now) {
  const dt = lastFrame === undefined ? 0 : Math.min(.09, (now - lastFrame) / 1000);
  lastFrame = now;
  time = (time + dt) % duration;
  if (driftX !== pointerX || driftY !== pointerY) {
    const follow = 1 - Math.exp(-dt * 8);
    driftX = Math.abs(driftX - pointerX) < .001 ? pointerX : mix(driftX, pointerX, follow);
    driftY = Math.abs(driftY - pointerY) < .001 ? pointerY : mix(driftY, pointerY, follow);
    updateParallax();
  }
  draw(time);
  request = requestAnimationFrame(frame);
}

function syncPlayback() {
  cancelAnimationFrame(request);
  lastFrame = undefined;
  const label = playing ? motion.dataset.pause : motion.dataset.play;
  motion.setAttribute("aria-label", label);
  motion.title = label;
  motion.classList.toggle("paused", !playing);
  if (playing && !document.hidden) request = requestAnimationFrame(frame);
}

function resize() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  cursorTravel = Math.min(12, width * .02, height * .02);
  updateParallax();
  const density = Math.min(window.devicePixelRatio || 1, 2, 2600 / Math.max(width, height));
  stage.width = Math.round(width * density);
  stage.height = Math.round(height * density);
  ctx.setTransform(density, 0, 0, density, 0, 0);
  draw(time);
}

async function start() {
  await photo.decode();
  pieces = cutPaper();
  resize();
  photo.style.opacity = 0;
  new ResizeObserver(resize).observe(stage);
  poster.addEventListener("pointermove", e => {
    if (e.pointerType === "touch" || reduced.matches) return;
    pointerX = e.clientX / width * 2 - 1;
    pointerY = e.clientY / height * 2 - 1;
  });
  poster.addEventListener("pointerleave", () => { pointerX = pointerY = 0; });
  motion.hidden = false;
  motion.addEventListener("click", () => {
    playing = !playing;
    syncPlayback();
  });
  reduced.addEventListener("change", () => {
    playing = !reduced.matches;
    if (reduced.matches) {
      pointerX = pointerY = driftX = driftY = 0;
      updateParallax();
      draw(time);
    }
    syncPlayback();
  });
  document.addEventListener("visibilitychange", syncPlayback);
  syncPlayback();
}

// The static photograph and entry link also work without canvas or JavaScript.
if (ctx) start().catch(error => console.warn("Using the still portrait.", error));
