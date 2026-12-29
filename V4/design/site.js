const menu = document.querySelector("#site-menu");
const menuButton = document.querySelector(".menu-button");
const lightbox = document.querySelector("#lightbox");
const image = lightbox.querySelector(".lightbox-image");
const counter = lightbox.querySelector(".lightbox-counter");
const caption = lightbox.querySelector(".lightbox-caption");
const steps = [...lightbox.querySelectorAll("[data-step]")];

document.querySelector("[data-page-back]")?.addEventListener("click", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (!document.referrer || new URL(document.referrer).origin !== location.origin) return;
  if (!(window.navigation?.canGoBack ?? history.length > 1)) return;
  event.preventDefault();
  history.back();
});

menuButton.addEventListener("click", () => {
  menu.showModal();
  menuButton.setAttribute("aria-expanded", "true");
});
menu.addEventListener("close", () => menuButton.setAttribute("aria-expanded", "false"));

for (const dialog of [menu, lightbox]) {
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
}

const galleries = new Map();
for (const preview of document.querySelectorAll(".source-news .copy-column img")) {
  const source = preview.currentSrc || preview.src || "";
  if (/City-of-Zug|Logo-Webseite/i.test(source)) {
    preview.classList.add("news-logo");
    const existingLink = preview.closest("a");
    if (existingLink) existingLink.replaceWith(preview);
    continue;
  }
  let link = preview.closest("a");
  if (!link) {
    link = document.createElement("a");
    preview.before(link);
    link.append(preview);
  }
  link.href = preview.src;
  link.removeAttribute("target");
  link.dataset.gallery = "news";
  link.classList.add("news-image-link");
  if (!preview.alt) {
    preview.alt = preview.closest(".block-news")?.querySelector("h2")?.textContent ?? "News image";
  }
}
document.querySelectorAll(".source-invitations .media-column img").forEach((preview, index) => {
  const link = document.createElement("a");
  link.href = preview.src;
  link.dataset.gallery = "invitations";
  if (!preview.alt) preview.alt = "Invitation postcard " + (index + 1);
  preview.before(link);
  link.append(preview);
});
for (const link of document.querySelectorAll("[data-gallery]")) {
  const name = link.dataset.gallery;
  if (!galleries.has(name)) galleries.set(name, []);
  galleries.get(name).push(link);
}

let activeGallery = [];
let imageIndex = 0;

function showImage(index) {
  imageIndex = (index + activeGallery.length) % activeGallery.length;
  const link = activeGallery[imageIndex];
  const description = link.querySelector("img").alt;
  const figureCaption = link.closest("figure")?.querySelector("figcaption");
  image.src = link.href;
  image.alt = description;
  counter.textContent = (imageIndex + 1) + " / " + activeGallery.length;
  caption.textContent = figureCaption?.textContent ?? "";
  for (const step of steps) step.hidden = activeGallery.length <= 1;
}

for (const gallery of galleries.values()) {
  gallery.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      activeGallery = gallery;
      showImage(index);
      lightbox.showModal();
    });
  });
}
for (const step of steps) {
  step.addEventListener("click", () => showImage(imageIndex + Number(step.dataset.step)));
}
lightbox.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    showImage(imageIndex + (event.key === "ArrowLeft" ? -1 : 1));
  }
});
lightbox.addEventListener("close", () => image.removeAttribute("src"));

const humorLink = document.querySelector(".site-nav .humor-link");
if (humorLink) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let timer;
  function scheduleHeads() {
    timer = setTimeout(playHeads, 9000 + Math.random() * 14000);
  }

  function playHeads() {
    if (humorLink.classList.contains("show-heads")) return;
    clearTimeout(timer);
    const bounds = humorLink.getBoundingClientRect();
    if (document.hidden || reducedMotion.matches || !bounds.width || bounds.bottom <= 0 || bounds.top >= innerHeight) {
      scheduleHeads();
      return;
    }
    humorLink.classList.add("show-heads");
    timer = setTimeout(() => {
      humorLink.classList.remove("show-heads");
      scheduleHeads();
    }, 2680);
  }

  const portraits = [...humorLink.querySelectorAll(".humor-heads img")];
  if (portraits.length === 2) Promise.all(portraits.map(img => img.decode())).then(() => {
    humorLink.addEventListener("pointerenter", playHeads);
    humorLink.addEventListener("focus", playHeads);
    scheduleHeads();
  }, () => {});
}
