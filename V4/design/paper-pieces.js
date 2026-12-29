import { paperShapes } from "./intro/cuts.js";

// Print the cutouts used on this page. Keep all artwork in colour.
const photo = new Image();
photo.src = new URL("./intro/nina-paper.jpg", import.meta.url);
const shapes = paperShapes((path, x, y, w, h) => ({ path: new Path2D(path), x, y, w, h }));
const ninaParts = [shapes.body, shapes.head, shapes.footA, shapes.footB];
const ninaPath = new Path2D();
for (const part of ninaParts) ninaPath.addPath(part.path);
const ninaLeft = Math.min(...ninaParts.map(part => part.x));
const ninaTop = Math.min(...ninaParts.map(part => part.y));
shapes.nina = {
  path: ninaPath, x: ninaLeft, y: ninaTop, scale: .5,
  w: Math.max(...ninaParts.map(part => part.x + part.w)) - ninaLeft,
  h: Math.max(...ninaParts.map(part => part.y + part.h)) - ninaTop
};

function print(canvas) {
  const {path, x, y, w, h, scale = 1} = shapes[canvas.dataset.cut];
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.translate(-x, -y);
  ctx.clip(path);
  ctx.filter = "grayscale(1) contrast(1.3)";
  ctx.drawImage(photo, x, y, w, h, x, y, w, h);
}

photo.decode().then(() => {
  const hands = document.querySelector(".brand-hands");
  if (hands) {
    for (let index = 0; index < 12; index++) {
      const hand = document.createElement("canvas");
      hand.dataset.cut = "hand";
      hand.style.setProperty("--angle", index * 30 + "deg");
      hand.style.setProperty("--order", index);
      hands.append(hand);
    }
  }
  document.querySelectorAll("canvas[data-cut]").forEach(print);
}).catch(() => document.documentElement.classList.add("no-paper"));

// A little resistance, like the paper in the entrance. The links never move.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function lean(event) {
  if (event.pointerType === "touch") return;
  const dx = (event.clientX / innerWidth - .5) * 2;
  const dy = (event.clientY / innerHeight - .5) * 2;
  document.documentElement.style.setProperty("--lean", (dx * 5).toFixed(2) + "deg");
  document.documentElement.style.setProperty("--lift", (dy * 4).toFixed(2) + "px");
}
function syncMotion() {
  if (reduced.matches) {
    document.removeEventListener("pointermove", lean);
    document.documentElement.style.removeProperty("--lean");
    document.documentElement.style.removeProperty("--lift");
  } else {
    document.addEventListener("pointermove", lean, { passive: true });
  }
}
reduced.addEventListener("change", syncMotion);
syncMotion();
