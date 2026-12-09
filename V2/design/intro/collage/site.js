const scene = document.querySelector(".collage-main");
const scenes = JSON.parse(document.querySelector("#collage-scenes").textContent);
const caption = scene.querySelector(".collage-caption");
const announcement = scene.querySelector(".collage-announcement");
const remix = scene.querySelector("#collage-remix");
const motion = document.querySelector("#collage-motion");
const artSlots = [...scene.querySelectorAll(".art-scrap img")];
const portraitSlots = [...scene.querySelectorAll(".cast-piece img")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const decoded = new Map();
let activeIndex = 0;
let requestedIndex = 0;
let requestId = 0;
let timer;

function preload(next) {
  return Promise.all([...next.art, ...next.portraits].map(({ src }) => {
    if (!decoded.has(src)) {
      const image = new Image();
      image.src = src;
      decoded.set(src, image.decode().then(() => true, () => {
        decoded.delete(src);
        return false;
      }));
    }
    return decoded.get(src);
  }));
}

async function advance(announce = false) {
  clearTimeout(timer);
  requestedIndex = (requestedIndex + 1) % scenes.length;
  const index = requestedIndex;
  const request = ++requestId;
  const next = scenes[index];
  const images = [...next.art, ...next.portraits];
  const ready = await preload(next);
  if (request !== requestId) return;
  if (!announce && (document.hidden || scene.dataset.motion !== "on")) {
    requestedIndex = activeIndex;
    return;
  }

  [...artSlots, ...portraitSlots].forEach((slot, position) => {
    if (!ready[position]) return;
    const image = images[position];
    if (slot.getAttribute("src") !== image.src) slot.src = image.src;
    slot.alt = image.alt;
    if (image.treatment) slot.parentElement.dataset.treatment = image.treatment;
  });
  activeIndex = index;
  scene.dataset.mix = String(index % 3);
  scene.dataset.paper = scene.dataset.paper === "cobalt" ? "blueprint" : "cobalt";
  caption.textContent = next.caption;
  if (announce) announcement.textContent = next.caption;
  schedule();
  void preload(scenes[(index + 1) % scenes.length]);
}

function schedule() {
  clearTimeout(timer);
  if (!document.hidden && scene.dataset.motion === "on") {
    timer = setTimeout(advance, 4100);
  }
}

function setMotion(value) {
  scene.dataset.motion = value;
  motion.textContent = value === "on" ? motion.dataset.pause : motion.dataset.play;
  schedule();
}

function applyMotionPreference() {
  motion.hidden = reduced.matches;
  setMotion(reduced.matches ? "off" : "on");
}

remix.addEventListener("click", () => { void advance(true); });
motion.addEventListener("click", () => {
  setMotion(scene.dataset.motion === "on" ? "paused" : "on");
});
document.addEventListener("visibilitychange", schedule);
reduced.addEventListener("change", applyMotionPreference);

remix.hidden = false;
applyMotionPreference();
void preload(scenes[1]);

