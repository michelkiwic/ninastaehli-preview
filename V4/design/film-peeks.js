import { deck, filmLibrary, screen } from "./home-cinema.js";

const strip = document.querySelector(".film-strip");
const surprise = document.querySelector(".surprise-film");
const films = [...document.querySelectorAll(".film-peek")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let active;
let closeTimer;
let touchPreview;

function shuffle() {
  const links = [...surprise.querySelectorAll(".film-peek")];
  const next = links[Math.floor(Math.random() * links.length)];
  surprise.insertBefore(next, links[0]);
}
shuffle();

const frames = [...strip.querySelectorAll(".film-peek")];
const drawClip = deck(filmLibrary);
const hand = strip.parentElement.querySelector(".film-grip canvas");
const screenings = new WeakMap();
let visible = false;
let advancing = false;

const nextFilm = document.createElement("button");
nextFilm.type = "button";
nextFilm.className = "film-next";
const nextLabel = document.documentElement.lang.startsWith("it") ? "Prossimo film" : "Next film";
nextFilm.setAttribute("aria-label", nextLabel);
nextFilm.title = nextLabel;
strip.closest(".section-head").append(nextFilm);
nextFilm.addEventListener("click", () => advanceFilm(true));

function canAdvance(manual) {
  return visible && !document.hidden && !document.querySelector("dialog[open]") &&
    (manual || (!reduced.matches && !active && !strip.matches(":hover, :focus-within")));
}

async function advanceFilm(manual = false) {
  if (advancing || !canAdvance(manual)) return;
  advancing = true;
  nextFilm.setAttribute("aria-disabled", "true");
  try {
    await replaceFilm(manual);
  } finally {
    advancing = false;
    nextFilm.removeAttribute("aria-disabled");
  }
}

async function replaceFilm(manual) {
  const showing = new Set(frames.map(frame => frame.getAttribute("aria-label")));
  let clip = drawClip();
  while (showing.has(clip.title)) clip = drawClip();
  const poster = new Image();
  poster.src = clip.poster;
  try { await poster.decode(); } catch { return; }
  if (!canAdvance(manual)) return;
  if (manual) closePrint();

  const [frame, second] = frames;
  const still = frame.querySelector(".film-still");
  if (!reduced.matches) await pullFilm(frame, second, poster);
  if (!canAdvance(manual) || (manual && strip.matches(":focus-within"))) return;

  const video = frame.querySelector("video");
  video.removeAttribute("src");
  video.dataset.src = clip.src;
  video.poster = still.src = clip.poster;
  video.load();
  frame.href = clip.href || clip.src;
  frame.setAttribute("aria-label", clip.title);
  frame.querySelector(".film-caption span").textContent = clip.title;
  if (clip.href) screenings.delete(frame);
  else screenings.set(frame, clip);

  frames.push(frames.shift());
  strip.append(frame);
}

async function pullFilm(frame, second, incoming) {
  const step = second.offsetLeft - frame.offsetLeft;
  incoming.className = "film-still film-incoming";
  incoming.alt = "";
  incoming.style.cssText = `left:${frames.at(-1).offsetLeft + step}px;top:${frame.offsetTop}px;width:${frame.offsetWidth}px`;
  strip.append(incoming);
  strip.classList.add("pulling");
  const timing = { duration: 620, easing: "cubic-bezier(.47,.02,.23,1)", fill: "forwards" };
  const slides = [...frames, incoming].map(item => item.animate([
    { translate: "0" }, { translate: `${-step}px` }
  ], timing));
  hand?.animate([
    { translate: "0", rotate: "0deg" },
    { translate: `${-step * .26}px -5px`, rotate: "-12deg", offset: .78 },
    { translate: "0", rotate: "0deg" }
  ], timing.duration);
  await Promise.allSettled(slides.map(slide => slide.finished));
  slides.forEach(slide => slide.cancel());
  incoming.remove();
  strip.classList.remove("pulling");
}

setInterval(advanceFilm, 4800);

// Leave the perforations and the other frames available as targets. Grow the
// projection away from the strip and keep even the outer frames on the sheet.
function position(link) {
  const box = link.getBoundingClientRect();
  const print = link.querySelector(".film-print");
  const gutter = 16 + print.offsetHeight * .11;
  const half = print.offsetWidth / 2;
  const x = box.left + box.width / 2;
  const width = document.documentElement.clientWidth;
  const center = Math.max(half + gutter, Math.min(width - half - gutter, x));
  print.style.setProperty("--shift", center - x + "px");
  const below = box.top < print.offsetHeight + 65 && innerHeight - box.bottom > box.top;
  link.classList.toggle("below", below);
}

function closePrint() {
  clearTimeout(closeTimer);
  if (!active) return;
  const link = active;
  active = null;
  link.classList.remove("projecting");
  const video = link.querySelector("video");
  video.pause();
  if (video.readyState) video.currentTime = 0;
  if (surprise.contains(link) && !link.matches(":focus")) surprise.append(link);
}

function project(link) {
  if (strip.classList.contains("pulling") && strip.contains(link)) return;
  clearTimeout(closeTimer);
  if (active === link) return;
  closePrint();
  active = link;
  link.classList.add("projecting");
  position(link);
  if (reduced.matches) return;
  const video = link.querySelector("video");
  link.style.setProperty("--film-stamp", `url("${video.poster}")`);
  if (!video.src) video.src = video.dataset.src;
  video.muted = true;
  video.play().catch(() => { /* Keep the poster and link if autoplay is blocked. */ });
}

function leave() {
  // A rotated preview and its caption can briefly cross the pointer while
  // opening. Re-check the actual target before dismissing the print.
  const next = films.find(link => link.matches(":hover"));
  if (next) project(next);
  else closePrint();
}

for (const link of films) {
  link.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") project(link);
  });
  link.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse" && active === link) {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(leave, 180);
    }
  });
  link.addEventListener("focus", () => {
    if (link.matches(":focus-visible") && touchPreview !== link) project(link);
  });
  link.addEventListener("blur", () => {
    if (active === link) closePrint();
  });
  link.addEventListener("click", event => {
    // First tap previews, second tap follows the regular project link.
    if (event.detail && touchPreview === link) {
      event.preventDefault();
      project(link);
    } else if (screenings.has(link) && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      closePrint();
      screen(screenings.get(link));
    }
    touchPreview = null;
  });
}

document.addEventListener("pointerdown", event => {
  const link = event.target.closest(".film-peek");
  touchPreview = event.pointerType !== "mouse" && link !== active ? link : null;
  if (active && !active.contains(event.target)) closePrint();
});
document.addEventListener("keydown", event => {
  touchPreview = null;
  if (event.key === "Escape") closePrint();
});
document.addEventListener("visibilitychange", closePrint);
window.addEventListener("pagehide", closePrint);
window.addEventListener("resize", () => { if (active) position(active); });
reduced.addEventListener("change", closePrint);

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.target === strip) visible = entry.isIntersecting;
    if (!entry.isIntersecting && active && entry.target.contains(active)) closePrint();
  }
});
observer.observe(strip);
observer.observe(surprise);
