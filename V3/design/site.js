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

