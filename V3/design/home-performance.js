import {
  visibleHeads, chorus, handBloom, splitHead, springHead, mountDeanHop, mountDeanPopUp,
  peek, bicycle, butterflies, parade, marginalia, ninaTrail, airMail, newspaperWalk, paperScene
} from "./home-collage.js";
import { deck, openPortal, projecting, dismiss } from "./home-cinema.js";

const italian = document.documentElement.lang.startsWith("it");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const panorama = document.querySelector(".hero-video");
const banner = panorama.parentElement;
const heading = document.querySelector("#selected");
const headingAnimations = [mountDeanHop, mountDeanPopUp];
let nextHeadingAnimation = 0;
heading.addEventListener("pointerenter", event => {
  if (event.pointerType !== "mouse" || reduced.matches || paperScene(heading.parentElement)) return;
  const animate = headingAnimations[Math.floor(nextHeadingAnimation / 2)];
  const mirrored = nextHeadingAnimation % 2 === 1;
  if (animate(heading, mirrored)) {
    nextHeadingAnimation = (nextHeadingAnimation + 1) % (headingAnimations.length * 2);
  }
});
const series = [...document.querySelectorAll(".home-series figure")];
const screens = series.filter(pic => !pic.closest("a").pathname.endsWith("/ninastaehli-preview/V3/touching-heroes/"));
const pictures = [banner, ...series];
const margins = [heading.parentElement, document.querySelector(".more-work")];
const indexLinks = [...document.querySelectorAll(".home-index a")];
const chooseScene = deck([peek, parade, butterflies, bicycle, chorus, airMail, newspaperWalk, marginalia]);
let cursor;
let idleTimer;
let dwell;
let busyUntil = 0;
let nextIsFilm = true;
let sweep = [];
let crossings = [];
let anchor;

function allowed() {
  return !document.hidden && !reduced.matches && !panorama.paused &&
    !document.querySelector("dialog[open], .projecting");
}

function inView(element) {
  const box = element.getBoundingClientRect();
  const visible = Math.min(innerHeight, box.bottom) - Math.max(box.top, 0);
  return visible > Math.min(box.height * .69, innerHeight * .56);
}

function chooseTarget(list) {
  const visible = list.filter(inView);
  const free = visible.filter(el => !el.closest("a:hover, a:focus-visible") && !el.matches(":hover"));
  const pool = free.length ? free : visible;
  return pool[Math.floor(Math.random() * pool.length)];
}

function clearScene() {
  document.querySelectorAll(".paper-scene").forEach(layer => layer.remove());
}

function playScene() {
  const photo = chooseTarget(pictures);
  const gap = chooseTarget(margins);
  const scene = chooseScene();
  if (scene === newspaperWalk) {
    if (inView(banner) && newspaperWalk(panorama)) return;
    if (photo) peek(photo);
    return;
  }
  if (scene === marginalia) {
    const row = chooseTarget(indexLinks);
    if (row) marginalia(row, row.pathname.split("/").filter(Boolean).pop());
    else if (photo) butterflies(photo);
    return;
  }
  if (scene === airMail) {
    const from = chooseTarget(series);
    const to = chooseTarget(series.filter(pic => pic !== from));
    if (from && to) airMail(from, to);
    else if (photo) butterflies(photo);
    else if (gap) bicycle(gap);
    return;
  }
  if (scene === chorus && inView(banner)) chorus(panorama);
  else if (scene === bicycle && gap) bicycle(gap);
  else if (scene === parade && gap) parade(gap);
  else if (photo) {
    if (scene === peek || scene === bicycle) peek(photo);
    else if (scene === chorus) parade(photo);
    else scene(photo);
  } else if (gap) bicycle(gap);
}

function schedule(delay = 14000 + Math.random() * 9500) {
  clearTimeout(idleTimer);
  if (!reduced.matches && !document.hidden && !panorama.paused) {
    idleTimer = setTimeout(visit, delay);
  }
}

function visit() {
  if (!allowed() || projecting() || performance.now() < busyUntil ||
      document.querySelector(".paper-scene, .home-series a:hover figure canvas")) {
    schedule(3600);
    return;
  }
  if (nextIsFilm) {
    const photo = inView(banner) ? banner : chooseTarget(screens);
    if (photo) openPortal(photo, cursor);
  }
  if (!projecting()) playScene();
  nextIsFilm = !projecting();
  schedule();
}

function requestFilm(photo, { pointer = cursor, ...options } = {}) {
  if (!allowed() || projecting() || !inView(photo)) return;
  cancelDwell();
  clearScene();
  if (photo !== banner && !screens.includes(photo)) {
    // This series has no associated film. The little ceramic cast performs live.
    parade(photo);
  } else {
    openPortal(photo, pointer, options);
  }
  nextIsFilm = false;
  schedule();
}

function waitForFilm(photo, delay) {
  clearTimeout(dwell);
  dwell = setTimeout(() => requestFilm(photo), delay);
}

function cancelDwell() {
  clearTimeout(dwell);
}

function resetGestures() {
  sweep = [];
  crossings = [];
  anchor = null;
  cancelDwell();
}

function rest() {
  clearTimeout(idleTimer);
  resetGestures();
  clearScene();
  dismiss(true);
}

document.addEventListener("pointermove", e => {
  if (e.pointerType === "mouse") cursor = { x: e.clientX, y: e.clientY };
}, { passive: true, capture: true });
document.documentElement.addEventListener("pointerleave", () => { cursor = null; });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    resetGestures();
    dismiss();
    clearScene();
    schedule();
  }
});
window.addEventListener("resize", () => {
  clearScene();
  dismiss(true);
  resetGestures();
});
window.addEventListener("scroll", () => {
  busyUntil = performance.now() + 700;
  resetGestures();
}, { passive: true });
window.addEventListener("pagehide", rest);
window.addEventListener("pageshow", () => schedule(5400));
panorama.addEventListener("pause", rest);
panorama.addEventListener("playing", () => schedule(5400));
document.addEventListener("visibilitychange", () => document.hidden ? rest() : schedule(5400));
reduced.addEventListener("change", () => reduced.matches ? rest() : schedule());
document.querySelector(".menu-button").addEventListener("click", rest);
document.querySelector("#site-menu").addEventListener("close", () => schedule());
for (const frame of document.querySelectorAll(".film-peek")) {
  for (const event of ["pointerenter", "focus"]) {
    frame.addEventListener(event, () => {
      clearScene();
      dismiss(true);
      cancelDwell();
      schedule();
    });
  }
}

const headEffects = [chorus, splitHead, handBloom, springHead];
let nextHeadEffect = 0;
const trail = ninaTrail(panorama);
banner.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || !allowed() || projecting()) return;
  if (paperScene(banner)?.classList.contains("newspaper-walk")) return;
  const box = panorama.getBoundingClientRect();
  const x = event.clientX - box.left, y = event.clientY - box.top;
  trail(x, y);
  if (anchor && Math.hypot(anchor.x - x, anchor.y - y) < 14) return;
  anchor = null;
  cancelDwell();
  const hit = visibleHeads(panorama).find(h =>
    Math.hypot((h.x - x) / h.rx, (h.y - y) / h.ry) < h.scale * 1.12);
  if (!hit) return;
  const now = performance.now();
  // Brush across three different masks to open a portal without waiting.
  sweep = sweep.filter(entry => now - entry.at < 1450 && entry.id !== hit.id);
  sweep.push({ id: hit.id, at: now });
  if (sweep.length >= 3) {
    sweep = [];
    requestFilm(banner);
    return;
  }
  if (!paperScene(banner)) {
    headEffects[nextHeadEffect](panorama, hit);
    nextHeadEffect = (nextHeadEffect + 1) % headEffects.length;
  }
  anchor = { x, y };
  waitForFilm(banner, 1210);
});
banner.addEventListener("pointerleave", () => {
  sweep = [];
  anchor = null;
  cancelDwell();
});
banner.setAttribute("role", "button");
banner.setAttribute("aria-label", italian ? "Scopri una sorpresa di Big Heads" : "Show a Big Heads surprise");
function syncTrigger() {
  const enabled = !panorama.paused && !reduced.matches;
  banner.tabIndex = enabled ? 0 : -1;
  banner.setAttribute("aria-disabled", String(!enabled));
}
syncTrigger();
panorama.addEventListener("play", syncTrigger);
panorama.addEventListener("pause", syncTrigger);
reduced.addEventListener("change", syncTrigger);

let nextBannerScene = "orbit";
function playBannerSurprise(keyboard = false, pointer = null) {
  if (projecting()) {
    dismiss();
    return;
  }
  if (!allowed() || !inView(banner)) return;
  if (nextBannerScene === "newspaper") {
    resetGestures();
    clearScene();
    if (newspaperWalk(panorama)) {
      nextBannerScene = "film";
      nextIsFilm = true;
      schedule();
      return;
    }
  }
  requestFilm(banner, { orbit: nextBannerScene === "orbit", keyboard, pointer });
  if (projecting()) nextBannerScene = nextBannerScene === "orbit" ? "newspaper" : "orbit";
}

banner.addEventListener("keydown", event => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  if (!event.repeat) playBannerSurprise(true);
});
banner.addEventListener("click", event => {
  const pointer = event.detail ? { x: event.clientX, y: event.clientY } : null;
  playBannerSurprise(false, pointer);
});

// A quick there-and-back between two prints calls the flying courier.
for (const card of document.querySelectorAll(".home-series a")) {
  // Leave the original animated cutout time to complete its choreography.
  const figure = card.querySelector("figure");
  figure.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse" || !allowed() || projecting()) return;
    if (paperScene(card.parentElement)) return;
    clearScene();
    const now = performance.now();
    crossings = crossings.filter(crossing => now - crossing.at < 1450).slice(-2);
    const [first, second] = crossings;
    if (first?.figure === figure && second && second.figure !== figure && inView(figure) && inView(second.figure)) {
      crossings = [];
      cancelDwell();
      airMail(second.figure, figure);
      schedule();
      return;
    }
    crossings.push({ figure, at: now });
    waitForFilm(figure, 2250);
  });
  figure.addEventListener("pointerleave", cancelDwell);
}

for (const link of indexLinks) {
  const page = link.pathname.split("/").filter(Boolean).pop();
  const perform = () => {
    if (reduced.matches || projecting() || paperScene(link)) return;
    marginalia(link, page);
  };
  link.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") perform();
  });
  link.addEventListener("focus", () => {
    if (link.matches(":focus-visible")) perform();
  });
}

schedule(5400);

