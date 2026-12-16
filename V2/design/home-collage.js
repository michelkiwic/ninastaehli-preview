// The homepage shares its physical paper pieces with the entrance.
const paper = new Map();
const blue = "#386b90";
const tau = Math.PI * 2;

function print(source) {
  const ink = document.createElement("canvas");
  ink.width = source.width;
  ink.height = source.height;
  const ctx = ink.getContext("2d");
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, ink.width, ink.height);
  return { source, ink };
}

export function cutout(name) {
  if (!paper.has(name)) {
    const original = document.querySelector('canvas[data-cut="' + name + '"]');
    if (!original || original.width === 300) return null;
    paper.set(name, print(original));
  }
  return paper.get(name);
}

// Size is the width of the piece, including the paper's original orientation.
function stamp(ctx, piece, x, y, width, angle, flip = false, inkOnly = false) {
  if (!piece || width <= 0) return;
  const h = width * piece.source.height / piece.source.width;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  const offset = inkOnly ? 0 : width * .052;
  ctx.drawImage(piece.ink, -width/2 - offset, -h/2 + offset, width, h);
  if (!inkOnly) ctx.drawImage(piece.source, -width/2, -h/2, width, h);
  ctx.restore();
}

function rise(t, start, end) {
  const phase = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return phase * phase * (3 - 2 * phase);
}

function burst(ctx, x, y, radius, angle, color = "#94bfdc") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 20; i++) {
    const r = radius * (i % 2 ? .42 : 1);
    ctx.lineTo(Math.cos(i * tau / 20) * r, Math.sin(i * tau / 20) * r);
  }
  ctx.fill();
  ctx.restore();
}

const paperScenes = new WeakMap();

export function paperScene(host) {
  const scene = paperScenes.get(host);
  return scene?.isConnected ? scene : null;
}

// Draw in the host's coordinates on a canvas above the page. Extra space
// around the canvas lets the rotating heads follow a portal beyond the video.
export function animatePaper(host, duration, draw, padding = 0) {
  const canvas = document.createElement("canvas");
  canvas.className = "paper-scene";
  canvas.setAttribute("aria-hidden", "true");
  const w = host.clientWidth, h = host.clientHeight;
  const width = w + padding * 2, height = h + padding * 2;
  const box = host.getBoundingClientRect();
  canvas.style.left = box.left + scrollX - padding + "px";
  canvas.style.top = box.top + scrollY - padding + "px";
  canvas.style.width = width + "px";
  canvas.style.height = height + "px";
  const resolution = Math.min(devicePixelRatio, 1.6, 2100 / width, 3200 / height);
  canvas.width = Math.round(width * resolution);
  canvas.height = Math.round(height * resolution);
  const ctx = canvas.getContext("2d");
  ctx.scale(resolution, resolution);
  ctx.translate(padding, padding);
  document.body.append(canvas);
  paperScenes.set(host, canvas);
  const start = performance.now();
  function frame(now) {
    const elapsed = Math.max(0, now - start);
    const t = elapsed / duration;
    if (!canvas.isConnected || t >= 1 || document.hidden) {
      canvas.remove();
      return;
    }
    ctx.clearRect(-padding, -padding, width, height);
    if (draw(ctx, t, w, h, elapsed) === false) {
      canvas.remove();
      return;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return canvas;
}

// Centers, radii and silhouettes measured in each 1020px stretch of the
// 1200 x 510 panorama. The two even-numbered casts are already mirrored.
const casts = [
  [[132,148,57,66], [328,149,67,70], [532,162,59,55,"horns"], [745,124,71,99,"ears"], [930,161,65,63]],
  [[116,151,72,72,"pig"], [302,146,61,72,"cat"], [526,148,81,77], [737,166,60,55], [925,163,67,60]],
  [[130,144,72,64], [328,149,79,69,"cone"], [526,159,74,65,"bear"], [748,155,69,67], [933,147,73,62,"wings"]],
  [[116,154,64,59], [307,158,80,89,"hair"], [523,165,60,58], [720,136,82,80], [929,155,61,59]]
];

const contours = {
  ears: "M-60 0 Q-98 -133 -62 -99 L-34 -43 Q-5 -54 31 -41 L74 -96 Q103 -104 65 -9 Q91 79 5 96 Q-83 92 -60 0Z",
  cat: "M-84 -32 Q-98 -150 -52 -62 Q-27 -77 34 -63 Q105 -138 87 -25 Q119 96 5 99 Q-108 107 -84 -32Z",
  pig: "M-98 -22 L-71 -38 Q-42 -71 18 -66 L69 -99 L84 -93 L81 -34 Q115 84 19 97 Q-69 99 -74 6 L-100 -5Z",
  bear: "M-68 -52 Q-125 -74 -77 -96 L-45 -88 Q-18 -99 49 -88 Q114 -126 98 -66 L81 -60 Q113 91 12 99 Q-99 103 -68 -52Z",
  cone: "M-96 -12 Q-67 -55 -13 -97 Q10 -107 81 -44 L100 -12 Q72 85 11 99 Q-69 106 -96 -12Z",
  hair: "M-92 -29 Q-101 -93 1 -99 Q86 -98 91 -26 L106 90 L71 78 L53 106 L-33 92 L-58 110 L-84 93 L-104 96Z",
  horns: "M-90 -28 Q-11 -141 84 -30 L224 -15 L196 14 L96 14 Q73 111 -11 99 Q-93 89 -96 19 L-212 -6 L-221 -34Z",
  wings: "M-99 -6 C-65 -145 79 -111 99 8 L161 65 L95 43 Q-1 155 -86 44 L-151 78 L-134 44Z"
};

export function visibleHeads(video) {
  if (video.readyState < 2) return [];
  const scale = Math.max(video.clientWidth / 1200, video.clientHeight / 510);
  const left = (video.clientWidth - 1200 * scale) / 2;
  const top = (video.clientHeight - 510 * scale) / 2;
  const shift = (video.currentTime % 68) * 60;
  const heads = [];
  for (let i = 0; i <= 5; i++) {
    for (const [cx, cy, rx, ry, shape] of casts[i % 4]) {
      const sx = cx + i * 1020 - shift;
      const x = left + sx * scale;
      if (x < rx * scale || x > video.clientWidth - rx * scale) continue;
      heads.push({ id: (i % 4) * 1020 + cx, sx, cy, rx, ry, shape, x, y: top + cy * scale, scale });
    }
  }
  return heads;
}

function takeHead(video, head, grayscale = false) {
  const { sx, cy, rx, ry, shape } = head;
  const piece = document.createElement("canvas");
  const wide = shape === "horns" ? 2.25 : shape === "wings" ? 1.65 : 1.1;
  piece.width = Math.ceil(2 * rx * wide);
  piece.height = Math.ceil(2.2 * ry);
  const ctx = piece.getContext("2d");
  ctx.translate(piece.width/2, piece.height/2);
  if (shape) {
    ctx.scale(rx/100, ry/100);
    ctx.clip(new Path2D(contours[shape]));
    ctx.scale(100/rx, 100/ry);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, -.1, 0, tau);
    ctx.clip();
  }
  if (grayscale) ctx.filter = "grayscale(1)";
  ctx.drawImage(video, -sx, -cy, 1200, 510);
  return print(piece);
}

// The cast steps out of the panorama to run the projector. Sample just the
// visible faces once, then animate those small prints independently of the film.
export function zoetrope(video, shell, centerX, centerY, width) {
  const heads = visibleHeads(video);
  if (!heads.length) return;
  const photos = heads.map(head => takeHead(video, head, true));
  const box = video.getBoundingClientRect();
  const cx = centerX - box.left, cy = centerY - box.top;
  const count = heads.length < 4 ? heads.length * 2 : heads.length;
  const rx = Math.min(width * .69, box.width * .408);
  const ry = Math.min(width * .395, box.height * .372);
  let closing;
  animatePaper(video.parentElement, Infinity, (ctx, t, w, h, elapsed) => {
    if (!shell.isConnected) return false;
    const time = elapsed / 1000;
    if (shell.classList.contains("leaving")) closing ??= time;
    const open = rise(time, 0, .74);
    const spin = time * .82 + open * .75;
    ctx.globalAlpha = closing == null ? open : 1 - rise(time, closing, closing + .32);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineWidth = width * .037;
    ctx.strokeStyle = blue;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, tau);
    ctx.stroke();
    ctx.lineWidth = width * .012;
    ctx.setLineDash([width * .023, width * .024]);
    ctx.lineDashOffset = -spin * width * .47;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < count; i++) {
      const source = i % heads.length;
      const head = heads[source], piece = photos[source];
      const phase = i * tau / count + spin;
      const u = rise(time, i * .04, .66 + i * .04);
      const size = width * (.255 + .032 * Math.sin(phase));
      const x = head.x * (1 - u) + (cx + rx * Math.cos(phase)) * u;
      const y = head.y * (1 - u) + (cy + ry * Math.sin(phase)) * u;
      const scale = size / (2 * head.ry) * u + head.scale * (1 - u);
      stamp(ctx, piece, x, y, piece.source.width * scale, Math.sin(phase * 3) * .28,
        i >= heads.length);
    }
  }, Math.ceil(width));
}

export function chorus(video, solo) {
  const heads = solo ? [solo] : visibleHeads(video);
  if (!heads.length) return;
  const prints = heads.map(head => takeHead(video, head, true));
  const start = video.currentTime;
  const duration = solo ? 1150 : 2770;
  animatePaper(video.parentElement, duration, (ctx, t, w, h) => {
    const elapsed = (video.currentTime - start + 68) % 68;
    heads.forEach((head, index) => {
      const u = solo ? t : t * 1.8 - index * .15;
      if (u <= 0 || u >= 1) return;
      ctx.save();
      ctx.globalAlpha *= rise(u, 0, .23) * (1 - rise(u, .73, 1));
      const piece = prints[index];
      const size = piece.source.width * head.scale;
      const x = head.x - elapsed * 60 * head.scale;
      const y = head.y;
      const side = head.x > w / 2 ? -1 : 1;
      const lift = Math.sin(u * Math.PI);
      const spin = side * lift * (.45 + .25 * Math.sin(u * tau));
      for (let j = solo ? 4 : 2; j >= 0; j--) {
        const height = lift * (1 - j * .18);
        stamp(ctx, piece, x + height * side * h * (solo ? .33 : .13),
          y + height * h * (solo ? .28 : -.11), size * (1 + height * .42),
          spin - j * .1 * lift, false, j % 2 === 1);
      }
      if (lift > .55) burst(ctx, x - side * h * .12, y * .48, h * (lift - .55) * .14, spin);
      ctx.restore();
    });
  });
}

// Three offset strips unzip the portrait, then slide back into register.
export function splitHead(video, head) {
  const face = takeHead(video, head, true);
  const width = face.source.width * head.scale * 1.15;
  const height = width * face.source.height / face.source.width;
  animatePaper(video.parentElement, 1180, (ctx, t, w, h, elapsed) => {
    const open = rise(t, .08, .42) * (1 - rise(t, .61, .94));
    const side = head.x < w / 2 ? 1 : -1;
    const drift = .16 + .18 * rise(t, 0, .55);
    const x = head.x - elapsed * .06 * head.scale + side * width * drift;
    const y = head.y + height * (head.y < h / 2 ? .13 : -.13);
    const star = rise(t, .14, .39) * (1 - rise(t, .67, .92));
    const radius = width * .39;
    const starX = x + side * width * .13;
    const starY = y - height * .14;
    ctx.save();
    ctx.globalAlpha *= star;
    burst(ctx, starX, starY, radius * (.45 + .55 * star), side * .34 * t, blue);
    ctx.restore();
    for (let band = 0; band < 3; band++) {
      ctx.save();
      ctx.globalAlpha = rise(t, 0, .16) * (1 - rise(t, .81, 1));
      ctx.translate(x + (band - 1) * width * .54 * open, y);
      ctx.rotate((band - 1) * .17 * open);
      ctx.beginPath();
      ctx.rect(-width, height * (band / 3 - .5), width * 2, height / 3);
      ctx.clip();
      stamp(ctx, face, 0, 0, width, 0);
      ctx.restore();
    }
  });
}

// A blue spring uncoils and tosses the head sideways before catching it.
export function springHead(video, head) {
  const face = takeHead(video, head, true);
  const width = face.source.width * head.scale;
  animatePaper(video.parentElement, 1190, (ctx, t, w, h, elapsed) => {
    const side = head.x < w / 2 ? 1 : -1;
    const bounce = Math.abs(Math.sin(t * tau)) * (1 - .63 * t);
    const dx = side * width * bounce * .94;
    const dy = -Math.min(head.y * .55, width * .7) * bounce;
    ctx.save();
    ctx.globalAlpha = rise(t, 0, .15) * (1 - rise(t, .8, 1));
    ctx.translate(head.x - elapsed * .06 * head.scale, head.y);
    ctx.strokeStyle = blue;
    ctx.lineWidth = Math.max(2, width * .035);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 1; i <= 36; i++) {
      const u = i / 36;
      ctx.lineTo(dx * u, dy * u + Math.sin(u * tau * 3) * width * .10 * bounce);
    }
    ctx.stroke();
    stamp(ctx, face, dx, dy, width, side * bounce * .72);
    ctx.restore();
  });
}

// Trace Mount 'n' Dean in the original photograph's 705 × 470 coordinates.
const deanPhoto = new Image();
deanPhoto.src = "/ninastaehli-preview/V2/wp-content/uploads/2022/01/big-heads-nina-staehli-mount-dean-705x470.jpg";
let deanMask;
function mountDeanPrint() {
  if (!deanPhoto.naturalWidth) return;
  if (!deanMask) {
    const mask = document.createElement("canvas");
    mask.width = 190;
    mask.height = 163;
    const brush = mask.getContext("2d");
    brush.translate(-393, -7);
    brush.clip(new Path2D("M395 70 Q394 57 415 55 C456 -10 518 -3 557 53 C570 70 601 75 566 98 C551 123 558 154 480 168 Q435 169 414 105 Q411 91 395 76Z"));
    brush.filter = "grayscale(1) contrast(1.15)";
    brush.drawImage(deanPhoto, 0, 0);
    deanMask = print(mask);
  }
  return deanMask;
}

function animateWorkTitle(title, mirrored, duration, draw) {
  const row = title.parentElement;
  const size = Math.min(title.offsetHeight * 1.18, row.clientHeight * .42);
  const end = Math.min(title.offsetWidth + size * .82, row.clientWidth * .46);
  return animatePaper(row, duration, (ctx, t, w, h) => {
    ctx.save();
    if (mirrored) {
      ctx.translate(end + size * .9, 0);
      ctx.scale(-1, 1);
    }
    draw(ctx, t, h, size, end);
    ctx.restore();
  });
}

export function mountDeanHop(title, mirrored) {
  const mask = mountDeanPrint();
  if (!mask) return;
  const hand = cutout("hand");
  return animateWorkTitle(title, mirrored, 1480, (ctx, t, h, size, end) => {
    const reveal = rise(t, 0, .13) - rise(t, .81, 1);
    const wings = rise(t, .49, .63) - rise(t, .79, .94);
    const y = h / 2 - size * .35;
    for (let i = 3; i >= 0; i--) {
      const progress = rise(t - i * .039, 0, .62);
      const x = size * .53 + (end - size * .53) * progress;
      const bounce = Math.abs(Math.sin(progress * Math.PI * 3));
      const height = y - size * .32 * bounce + size * .34 * progress;
      if (!i) {
        for (const side of [-1, 1]) {
          stamp(ctx, hand, x + side * size * .52 * wings, height - size * .14,
            size * .45 * wings, -side * (2.1 + .38 * Math.sin(t * tau * 6)), side < 0);
        }
        burst(ctx, x + size * .44, height - size * .53, size * .17 * wings, t * tau);
      }
      const scale = i ? reveal * (1 - i * .13) * (1 - wings) : reveal;
      stamp(ctx, mask, x, height, size * scale, .26 * Math.sin(t * tau * 3), false, i > 0);
    }
  });
}

// A folded page opens and the mask tumbles out, then drops back into the fold.
export function mountDeanPopUp(title, mirrored) {
  const mask = mountDeanPrint();
  const page = cutout("page");
  if (!mask || !page) return;
  return animateWorkTitle(title, mirrored, 1780, (ctx, t, h, size, end) => {
    const arrive = rise(t, 0, .27), leave = rise(t, .79, 1);
    const open = rise(t, .18, .38) - rise(t, .73, .93);
    const turn = rise(t, .32, .76);
    const arc = Math.sin(turn * Math.PI);
    const x = size * .53 + (end - size * .53) * (arrive - leave);
    const y = h * .62;
    ctx.globalAlpha = rise(t, 0, .1) - rise(t, .9, 1);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-.8 * (1 - arrive) + .55 * leave - .08 * open);
    ctx.scale(.18 + .82 * open, 1);
    stamp(ctx, page, 0, 0, size * .76, 0, false, true);
    ctx.restore();

    const headX = x + size * (turn - .5) * .72;
    const headY = y + size * (.05 - .96 * arc);
    const headSize = size * (.68 + .18 * arc) * Math.min(1, arc * 4);
    stamp(ctx, mask, headX, headY, headSize, turn * tau - .12);
    if (arc > .65) burst(ctx, headX + .53 * size, headY - .15 * size,
      size * .3 * (arc - .65), -turn * tau);
  });
}

// The entrance's paper hands fan out behind a mask, then tuck away again.
export function handBloom(video, head) {
  const hand = cutout("hand");
  if (!hand) return chorus(video, head);
  const mask = takeHead(video, head, true);
  const start = video.currentTime;
  animatePaper(video.parentElement, 1150, (ctx, t, w, h) => {
    const elapsed = (video.currentTime - start + 68) % 68;
    const x = head.x - elapsed * 60 * head.scale;
    const lift = rise(t, 0, .34) - rise(t, .66, 1);
    const center = Math.max(.43 * h, Math.min(w - .43 * h, x));
    const turn = rise(t, .04, .94) * tau / 4;
    ctx.save();
    ctx.globalAlpha = rise(t, 0, .2) - rise(t, .76, 1);
    ctx.translate(x + (center - x) * lift, head.y + (.46 * h - head.y) * lift);
    for (let i = 0; i < 12; i++) {
      const delay = i * .014;
      const open = rise(t, .03 + delay, .25 + delay) - rise(t, .57 + delay, .81 + delay);
      const wave = Math.sin(t * tau * 2 - i * tau / 6);
      ctx.save();
      ctx.rotate(i * tau / 12 + turn);
      stamp(ctx, hand, 0, h * open * (.265 + .018 * wave), h * open * .185, .14 * wave);
      ctx.restore();
    }
    stamp(ctx, mask, 0, 0, mask.source.width * head.scale * (1 + .26 * lift),
      -.23 * lift * Math.sin(t * tau));
    ctx.restore();
  });
}

// A loose newspaper crosses the stage, unfolds into Nina, then folds shut.
export function newspaperWalk(video) {
  const page = cutout("page");
  const portrait = cutout("head");
  const hand = cutout("hand");
  const shoes = [cutout("footA"), cutout("footB")];
  if (!page || !portrait || !hand || shoes.some(shoe => !shoe)) return;

  const scene = animatePaper(video.parentElement, 4400, (ctx, t, w, h) => {
    const size = Math.min(h * .48, w * .32);
    const arrive = rise(t, 0, .24);
    const leave = rise(t, .77, 1);
    const unfold = rise(t, .15, .32) - rise(t, .68, .84);
    const walk = rise(t, .24, .45) + rise(t, .59, .73);
    const bow = rise(t, .42, .52) - rise(t, .52, .64);
    const phase = walk * tau * 1.5;
    const folded = 1 - unfold;
    const x = -size + (w * .34 + size) * arrive + w * .151 * walk + (w * .358 + size) * leave;
    const y = h * .72 - size * (.08 * Math.abs(Math.sin(phase)) + .12 * folded * Math.sin(t * tau * 4));

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.rotate(.1 * Math.sin(phase) - .56 * folded);

    for (const [i, side] of [-1, 1].entries()) {
      const step = Math.sin(phase + i * Math.PI);
      const lift = Math.max(0, Math.cos(phase + i * Math.PI));
      stamp(ctx, shoes[i], side * .17 + step * .14, unfold * (.475 - lift * .13),
        .235 * unfold, -1.55 + step * .27, i === 1);
    }

    ctx.rotate(bow * .48);
    stamp(ctx, portrait, .10 * bow, -.49 * unfold + .16 * bow,
      .49 * unfold, -Math.PI / 2 + bow * .29);

    // Both sides of the spread share a crease at the centre.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * (.12 + unfold * .12), -.035);
      ctx.rotate(side * (.07 + folded * .17));
      ctx.scale((.64 + unfold * .36) * side, 1);
      stamp(ctx, page, 0, 0, .55, 0);
      ctx.restore();
      stamp(ctx, hand, side * (.18 + .27 * unfold), .02,
        .18 * unfold, -2.52 * side, side === 1);
    }
    ctx.restore();
  });
  scene.classList.add("newspaper-walk");
  return scene;
}

// Each smaller cutout follows the one ahead with a little elastic lag.
export function ninaTrail(video) {
  const banner = video.parentElement;
  let layer, target, chain, lastMove, previous, direction;
  function draw(ctx, t, w, h, elapsed) {
    const now = performance.now();
    const dt = Math.min(64, now - previous);
    previous = now;
    const age = now - lastMove;
    if (age >= 1120) return false;
    const settle = rise(age, 90, 430);
    const size = Math.min(w * .168, h * .49, 210);
    const clamp = (v, margin, limit) => Math.max(margin, Math.min(limit - margin, v));
    const sway = Math.sin(elapsed * .006);
    const front = chain[0];
    const horizontalGap = target.x - front.x;
    const heading = Math.abs(horizontalGap) > size * .08 ? Math.sign(horizontalGap) : Math.sign(direction);
    direction += (heading - direction) *
      (1 - Math.exp(-dt / 115));
    // Keep a small offset at rest and let the tail curl through turns.
    let anchor = target;
    for (const [i, part] of chain.entries()) {
      const follow = 1 - Math.exp(-dt / [36, 180, 260][i]);
      const dx = i ? -size * direction * (.72 - .49 * settle) : 0;
      const dy = size * (i ? -.065 : -.18 + sway * .045);
      const margin = size * part.scale;
      part.x += (clamp(anchor.x + dx, margin * .53, w) - part.x) * follow;
      part.y += (clamp(anchor.y + dy, margin * .32, h) - part.y) * follow;
      part.angle += ((anchor.y - part.y) / size * .42 + sway * .08 - part.angle) * follow;
      anchor = part;
    }
    ctx.save();
    ctx.globalAlpha *= rise(elapsed, 0, 360) * (1 - rise(age, 620, 1120));
    for (let i = 2; i >= 0; i--) {
      const part = chain[i];
      stamp(ctx, cutout("nina"), part.x, part.y, size * part.scale, part.angle);
    }
    ctx.restore();
  }
  return (x, y) => {
    if (video.readyState < 2 || y < video.clientHeight * .63 || !cutout("nina")) return;
    const now = performance.now();
    if (!layer?.isConnected) {
      if (paperScene(banner)) return;
      if (!target || now - lastMove > 390 || target.started) {
        target = { x, y };
        lastMove = now;
        return;
      }
      lastMove = now;
      if (Math.abs(x - target.x) < Math.min(90, video.clientWidth * .065)) return;
      direction = Math.sign(x - target.x);
      chain = [1, .72, .5].map(scale => ({ ...target, scale, angle: 0 }));
      previous = now;
      layer = animatePaper(banner, Infinity, draw);
    }
    target = { x, y, started: true };
    lastMove = now;
  };
}

// An upside-down visitor walks along a picture's upper edge on her fingertips.
export function peek(host) {
  const side = Math.random() > .5 ? 1 : -1;
  animatePaper(host, 3750, (ctx, t, w, h) => {
    const size = Math.min(w * .25, h * .43);
    const x = w * (.5 + side * (.2 - .33 * rise(t, .16, .83)));
    const lift = rise(t, .075, .27) - rise(t, .73, .94);
    const bounce = Math.sin(6 * tau * t);
    for (const d of [-1, 1]) {
      const grip = rise(t, d < 0 ? 0 : .065, .18) - rise(t, .84, 1);
      stamp(ctx, cutout("hand"), x + d * size * .82, size * (-.55 + grip * (.62 + d * bounce * .09)),
        size * .5, d * .24, d < 0);
    }
    stamp(ctx, cutout("head"), x, size * (-.6 + lift * (1.14 + bounce * .06)),
      size, Math.PI/2 + Math.sin(t * tau * 3) * .25);
  });
}

// A rolling Nina head, gently escorted by two hands.
export function bicycle(host) {
  const reverse = Math.random() < .5;
  animatePaper(host, 4650, (ctx, t, w, h) => {
    const size = Math.min(h * .62, w * .19);
    const x = (w + size * 2) * t - size;
    const roll = x / (size * .58);
    const bob = Math.sin(t * tau * 2.2) * size * .035;
    ctx.save();
    if (reverse) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.translate(x, h * .52 + bob);
    ctx.rotate(roll);
    for (const d of [-1, 1]) {
      ctx.save();
      const reach = size * (.43 + .05 * Math.sin(t * tau * 2 + d));
      ctx.translate(d * reach, size * (.13 + .08 * Math.sin(t * tau * 2 + d)));
      ctx.rotate(d * (.28 + .12 * Math.sin(t * tau * 2)));
      stamp(ctx, cutout("hand"), 0, 0, size * .28, d < 0 ? -.32 : -.32, d > 0);
      ctx.restore();
    }
    stamp(ctx, cutout("head"), 0, -size * .07, size * .58, -Math.PI / 2);
    burst(ctx, 0, 0, size * .08, .18);
    ctx.restore();
  });
}

export function butterflies(host) {
  animatePaper(host, 3100, (ctx, t, w, h) => {
    const s = Math.min(w * .14, h * .34);
    const flap = Math.sin(t * 9 * tau);
    ctx.save();
    ctx.translate(w * (1.16 - 1.32 * t), h * (.52 + .24 * Math.sin(t * 1.5 * tau)));
    ctx.rotate(-.25 + .22 * flap);
    for (const d of [-1, 1]) {
      stamp(ctx, cutout("page"), d * s * (.37 + .16 * flap), 0, s * (.67 + .22 * flap), d * .46, d > 0);
      stamp(ctx, cutout(d === 1 ? "footA" : "footB"), d * s * .13, s * .55, s * .27, -1.65);
    }
    stamp(ctx, cutout("head"), 0, -s * .28, s * .65, -1.67);
    ctx.restore();
  });
}

// Nina carries the original book page between two trapdoors in the photographs.
export function airMail(from, to) {
  const stage = from.closest(".home-series");
  const page = cutout("page");
  if (!page || !cutout("head")) return;
  const base = stage.getBoundingClientRect();
  function gate(figure) {
    const b = figure.getBoundingClientRect();
    return { x: b.left - base.left + b.width * .5, y: b.top - base.top + b.height * .705 };
  }
  const a = gate(from), b = gate(to);
  const vertical = Math.abs(b.x - a.x) < 10;
  const size = Math.min(196, from.clientWidth * .224);
  function hole(ctx, point, open) {
    if (open <= 0) return;
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.scale(size * open, size * open);
    for (const [radius, color] of [[.84,blue], [.75,"#f7f7f7"], [.71,"#090909"]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * .215, 0, 0, tau);
      ctx.fill();
    }
    ctx.restore();
  }
  animatePaper(stage, 3580, (ctx, t, w, h) => {
    const trip = rise(t, .245, .745);
    const bow = Math.sin(trip * Math.PI);
    const flap = Math.sin(t * tau * 8);
    const lift = rise(t, .105, .29) - rise(t, .73, .93);
    const x = a.x + (b.x - a.x) * trip + (vertical ? size * .72 * Math.sin(tau * trip) : 0);
    const y = a.y + (b.y - a.y) * trip + size * (.78 - 1.53 * lift - .235 * bow + .04 * flap);
    hole(ctx, a, rise(t, 0, .13) - rise(t, .27, .45));
    hole(ctx, b, rise(t, .56, .71) - rise(t, .91, 1));
    if (!lift) return;
    ctx.save();
    if (trip === 0 || trip === 1) {
      ctx.beginPath();
      ctx.rect(0, 0, w, (trip ? b : a).y + size * .07);
      ctx.clip();
    }
    ctx.translate(x, y);
    ctx.rotate(.1 * flap + bow * Math.sign(b.x - a.x) * .19);
    const s = size * (.78 + .22 * bow);
    for (const d of [-1, 1]) {
      stamp(ctx, page, d * s * .55, -s * (.1 + flap * .16),
        s * .54, d * (1.19 - flap * .53), d === 1);
      stamp(ctx, cutout(d < 0 ? "footA" : "footB"), d * s * .18, s * .37,
        s * .235, -1.65 + d * flap * .36);
    }
    stamp(ctx, cutout("head"), 0, -s * .44, s * .55, -Math.PI / 2 + flap * .13);
    stamp(ctx, page, 0, s * .09, s * .70, -.13);
    for (const d of [-1, 1]) stamp(ctx, cutout("hand"), d * s * .36, -s * .15, s * .21, d * .28, d === 1);
    ctx.restore();
  });
}

// Three miniature acts performed in the spare space beside the index titles.
// Measure the lettering in each language so the cast never obscures the link.
export function marginalia(link, page) {
  const left = link.querySelector("h2").offsetWidth * 1.08 + 5;
  const space = link.clientWidth - left - 12;
  if (space < 46) return;
  const stills = page === "exhibitions" ? [...document.querySelectorAll(".home-series img")] : [];
  const count = Math.min(4, Math.max(1, Math.floor(space / 52)));
  animatePaper(link, 2050, (ctx, t, w, h) => {
    const step = space / count;
    const s = Math.min(h * .74, step * 1.09);
    for (let i = 0; i < count; i++) {
      const u = (t - i * .058) / .81;
      if (u < 0 || u > 1) continue;
      const lift = rise(u, 0, .24) - rise(u, .7, 1);
      const x = left + space - (i + .5) * step;
      const wave = Math.sin(u * tau + i * 1.52);
      if (page === "news") {
        stamp(ctx, cutout("page"), x, h * (1.45 - lift * .95), s * .69, (1 - lift) * 2 + wave * .36);
        stamp(ctx, cutout("hand"), x, h * (1.75 - lift * .91), s * .38, Math.PI + wave * .28);
      } else if (page === "exhibitions") {
        const still = stills[i];
        if (!still?.naturalWidth) continue;
        ctx.save();
        ctx.translate(x, h * (.5 + wave * .07));
        ctx.rotate(wave * .19);
        ctx.scale(lift, lift);
        ctx.fillStyle = blue;
        ctx.fillRect(-s * .56, -s * .31, s, s * .76);
        ctx.fillStyle = "#fff";
        ctx.fillRect(-s * .5, -s * .38, s, s * .76);
        ctx.filter = "grayscale(1)";
        ctx.drawImage(still, -s * .45, -s * .33, s * .9, s * .60);
        ctx.restore();
      } else {
        stamp(ctx, cutout("head"), x, h * (1.48 - lift * .95 + wave * .08),
          s * .93, -Math.PI / 2 + wave * .32, i % 2, i % 2 && u < .39);
      }
    }
  });
}

// A little clay antihero breaks ranks and brings the rest of the line along.
export function parade(host) {
  const original = document.querySelector(".home-series img");
  if (!original.naturalWidth) return butterflies(host);
  const piece = document.createElement("canvas");
  piece.width = 150;
  piece.height = 210;
  const ctx = piece.getContext("2d");
  ctx.translate(-810, -400);
  ctx.clip(new Path2D("M861 459 C851 395 926 398 940 442 Q941 462 927 474 Q976 500 930 538 L913 557 Q924 597 892 590 L877 577 853 600 Q827 618 820 592 L856 543 Q793 507 848 479Z M851 493 Q825 505 853 523Z M929 489 L931 520 Q953 509 929 489Z"), "evenodd");
  ctx.filter = "grayscale(1)";
  ctx.drawImage(original, 0, 0, 1030, 687);
  const hero = print(piece);
  animatePaper(host, 4950, (scene, t, w, h) => {
    const size = Math.min(w / 9, h * .37);
    for (let i = 0; i < 6; i++) {
      const x = (w + size * 9) * t - size * (1 + 1.3 * i);
      const step = (x / size + i * .8) * 3.2;
      const y = h - size * (.77 + .43 * Math.abs(Math.sin(step)));
      stamp(scene, hero, x, y, size * (i === 0 ? 1.06 : .85), Math.cos(step) * .24, true);
      if (i === 0) burst(scene, x, y - size * .91, size * .15, step * .14);
    }
  });
}
