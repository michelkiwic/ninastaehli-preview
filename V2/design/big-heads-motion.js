// Outlines traced on the 850 × 567 version of the banner photograph.
const photoWidth = 850;
const photoHeight = 567;
const ink = "#386b90";
const portraits = [
  { center: [93, 267], box: [27, 207, 135, 120], outline: "M32 265 Q34 249 43 244 Q53 226 70 219 Q92 208 107 211 Q124 212 133 225 Q147 239 153 261 Q158 275 148 289 Q139 305 128 312 Q119 325 98 324 Q76 325 59 317 Q38 306 34 289Z" },
  { center: [246, 269], box: [179, 209, 137, 121], outline: "M185 252 Q187 243 202 235 Q218 226 229 216 Q242 208 258 214 Q275 220 296 236 Q311 248 312 264 Q300 292 285 309 Q268 329 246 325 Q225 323 209 300 Q195 279 185 252Z" },
  { center: [408, 275], box: [339, 218, 136, 121], outline: "M344 233 Q353 222 365 225 L386 231 Q410 225 435 232 Q446 221 455 222 Q466 221 470 233 Q473 242 462 248 Q471 271 467 294 Q465 314 452 323 Q436 333 405 332 Q378 330 362 316 Q351 304 355 277 Q354 262 358 251 Q347 250 342 243Z" },
  { center: [585, 272], box: [525, 212, 122, 117], outline: "M534 247 Q546 224 569 219 Q594 211 616 223 Q628 214 634 222 Q639 228 634 239 Q647 260 640 283 Q635 309 613 321 Q597 327 575 322 Q546 314 535 295 Q523 275 534 247Z" },
  { center: [737, 271], box: [642, 212, 195, 110], outline: "M647 298 Q657 280 673 272 L680 250 Q693 225 717 219 Q744 210 767 222 Q795 237 796 273 Q815 278 829 294 Q837 303 828 305 Q811 305 792 300 Q766 319 736 316 Q703 315 684 292 Q667 296 652 303 Q645 304 647 298Z" },
];

const banner = document.querySelector(".home-banner");
const photo = banner.querySelector("img");
const canvas = banner.querySelector(".hero-print");
const trigger = banner.querySelector(".hero-play");
const ctx = canvas.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const rad = Math.PI / 180;
const bands = 4;
const ease = (time, from, to) => {
  const p = Math.min(1, Math.max(0, (time - from) / (to - from)));
  return p * p * (3 - 2 * p);
};
const envelope = (time, riseStart, riseEnd, fallStart, fallEnd) =>
  ease(time, riseStart, riseEnd) - ease(time, fallStart, fallEnd);

let effect;
let print;
let heads;
let visible = false;
let timer;
let frame;
let hovered = -1;
let firstSurprise = true;
let width, height, density, scale, left, top;

function makePrint() {
  const sheet = document.createElement("canvas");
  sheet.width = photo.naturalWidth;
  sheet.height = photo.naturalHeight;
  const paper = sheet.getContext("2d");
  paper.drawImage(photo, 0, 0);
  const pixels = paper.getImageData(0, 0, sheet.width, sheet.height);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const gray = data[i] * .24 + data[i + 1] * .67 + data[i + 2] * .09;
    data[i] = data[i + 1] = data[i + 2] = (gray - 18) * 1.16;
  }
  paper.putImageData(pixels, 0, 0);
  print = sheet;

  heads = portraits.map(({ center, box, outline }) => {
    const [x, y, w, h] = box;
    const mask = new Path2D(outline);
    const pieces = Array.from({ length: bands }, (_, index) => {
      const strip = document.createElement("canvas");
      const resolution = sheet.width / photoWidth;
      strip.width = Math.ceil(w * resolution);
      strip.height = Math.ceil(h * resolution);
      const slice = strip.getContext("2d");
      slice.scale(resolution, resolution);
      slice.translate(-x, -y);
      slice.clip(mask);
      if (index > 0) {
        const seam = h / bands;
        const upper = y + (index - 1) * seam;
        const lower = upper + seam;
        slice.beginPath();
        slice.moveTo(x, index === 1 ? y : upper + 8);
        slice.lineTo(x + w, index === 1 ? y : upper - 8);
        slice.lineTo(x + w, index === bands - 1 ? y + h : lower - 8);
        slice.lineTo(x, index === bands - 1 ? y + h : lower + 8);
        slice.closePath();
        slice.clip();
      }
      slice.drawImage(sheet, 0, 0, photoWidth, photoHeight);
      return strip;
    });
    return { center, box, mask, whole: pieces[0], pieces: pieces.slice(1) };
  });
}

// Keep the traced coordinates aligned with the centered object-fit crop.
function measure() {
  const rect = canvas.parentElement.getBoundingClientRect();
  width = rect.width;
  height = rect.height;
  density = Math.min(devicePixelRatio || 1, 2, 2000 / width);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  scale = Math.max(width / photoWidth, height / photoHeight);
  left = (width - photoWidth * scale) / 2;
  top = (height - photoHeight * scale) / 2;
}

function stamp(head, piece, dx, dy, angle, size, alpha, blue = false) {
  const [cx, cy] = head.center;
  ctx.save();
  ctx.translate(cx + dx, cy + dy);
  ctx.rotate(angle * rad);
  ctx.scale(size, size);
  ctx.translate(-cx, -cy);
  ctx.globalAlpha = alpha;
  if (blue) {
    ctx.fillStyle = ink;
    ctx.fill(head.mask);
  } else {
    ctx.drawImage(piece, ...head.box);
  }
  ctx.restore();
}

function cutUp(head, t, direction, distance) {
  const lift = envelope(t, 0, .34, 1.03, 1.86);
  if (lift <= 0) return;
  const split = envelope(t, .16, .6, .96, 1.59);
  const dx = direction * distance * lift;
  const dy = -lift * (49 + 7 * Math.sin(t * 5));
  const angle = direction * lift * (13 + Math.sin(t * 5) * 6);
  const size = 1 + .14 * lift;

  stamp(head, head.whole, 0, 0, 0, 1, .6 * lift, true);
  stamp(head, head.whole, dx * .46, dy * .64, angle * .55, size, .38 * lift);
  stamp(head, head.whole, dx + 6, dy + 6, angle, size, .94 * lift, true);
  if (split < .012) {
    stamp(head, head.whole, dx, dy, angle, size, 1);
    return;
  }
  head.pieces.forEach((piece, index) => {
    const stagger = index - 1;
    const x = dx + stagger * direction * (18 + 5 * Math.sin(t * 7)) * split;
    const y = dy + stagger * 10 * split;
    stamp(head, piece, x, y, angle + stagger * split * 9, size, 1);
  });
}

function chorus(t) {
  heads.forEach((head, index) => {
    const direction = index > 2 ? -1 : 1;
    cutUp(head, t - index * .15, direction, 15 + Math.abs(index - 2) * 7);
  });

  // For a moment two smaller heads peek in over the seated group.
  for (const [index, side] of [[1, -1], [3, 1]]) {
    const head = heads[index];
    const peek = envelope(t, .84, 1.23, 1.65, 2.45);
    if (peek <= 0) continue;
    const x = side * (26 + 9 * Math.sin(t * 5));
    const y = -peek * (106 + side * 8);
    const angle = side * (22 - peek * 15);
    stamp(head, head.whole, x + 5, y + 5, angle, .68, peek, true);
    stamp(head, head.whole, x, y, angle, .68, peek);
  }
}

function paint(now) {
  if (!effect) return;
  const elapsed = (now - effect.start) / 1000;
  if (elapsed >= effect.duration) {
    halt();
    scheduleSurprise();
    return;
  }
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.translate(left, top);
  ctx.scale(scale, scale);
  ctx.globalAlpha = envelope(elapsed, 0, .21, effect.duration - .42, effect.duration);
  ctx.drawImage(print, 0, 0, photoWidth, photoHeight);
  ctx.globalAlpha = 1;

  if (effect.index === null) {
    chorus(elapsed);
  } else {
    const index = effect.index;
    const direction = index >= 3 || index === 1 ? -1 : 1;
    cutUp(heads[index], elapsed - .08, direction, 22 + index * 3);
  }
  frame = requestAnimationFrame(paint);
}

function halt() {
  cancelAnimationFrame(frame);
  effect = null;
  canvas.hidden = true;
}

function play(index) {
  if (!visible || document.hidden || reduced.matches || !print) return;
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  canvas.hidden = false;
  effect = { index, start: performance.now(), duration: index === null ? 3.03 : 2.22 };
  frame = requestAnimationFrame(paint);
}

function scheduleSurprise() {
  clearTimeout(timer);
  if (!visible || document.hidden || reduced.matches || effect) return;
  const delay = firstSurprise ? 12000 : 29000 + Math.random() * 14000;
  timer = setTimeout(() => {
    firstSurprise = false;
    play(null);
  }, delay);
}

function sync() {
  trigger.hidden = reduced.matches;
  if (!visible || document.hidden || reduced.matches) {
    hovered = -1;
    halt();
  }
  scheduleSurprise();
}

async function start() {
  if (!ctx) return;
  await photo.decode();
  makePrint();
  measure();
  trigger.addEventListener("pointermove", event => {
    if (event.pointerType === "touch") return;
    const x = (event.clientX - trigger.getBoundingClientRect().left - left) / scale;
    const closest = heads.reduce((best, head, index) =>
      Math.abs(head.center[0] - x) < Math.abs(heads[best].center[0] - x) ? index : best, 0);
    if (closest !== hovered) {
      hovered = closest;
      play(closest);
    }
  });
  trigger.addEventListener("pointerleave", () => { hovered = -1; });
  trigger.addEventListener("click", () => play(null));
  new ResizeObserver(measure).observe(banner);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .45;
    sync();
  }, { threshold: .45 }).observe(banner);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  sync();
}

start().catch(() => { trigger.hidden = true; });
