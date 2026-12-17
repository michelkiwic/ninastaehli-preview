import { cutout, zoetrope } from "./home-collage.js";

const italian = document.documentElement.lang.startsWith("it");
const panorama = document.querySelector(".hero-video");
const reel = Array.from(document.querySelectorAll(".film-peek"), link => {
  const film = link.querySelector("video");
  return { title: link.getAttribute("aria-label"), href: link.href, src: film.dataset.src, poster: film.poster };
});

// These additional excerpts have no individual film player in the archive.
// Play the supplied clip in a local screening, with its original sound on demand.
const extras = [
  ["the-tower", "The Tower"],
  ["casa-nostra", "Casa Nostra"],
  ["mount-n-dean", "Mount’n Dean"],
  ["occupy-orf", "Occupy ORF"],
  ["last-supper", "Last Supper"],
  ["quartet-encore", "Quartet of Bambi"],
  ["chou-de-voltaire", "Chou de Voltaire"],
  ["ruby-dean", "Ruby Dean and the White Silence"],
  ["enzo-genesis", "Enzo Genesis"]
].map(([key, title]) => {
  const base = new URL("./excerpts/" + key, import.meta.url);
  return { title, src: base + ".mp4", poster: base + ".webp" };
});

// Draw without replacement, so a return visit to a hotspot brings something new.
export function deck(items, first) {
  let bag = [];
  let previous;
  return () => {
    if (!bag.length) {
      bag = [...items];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (previous === undefined && first !== undefined) {
        bag.splice(bag.indexOf(first), 1);
        bag.push(first);
      } else if (bag.at(-1) === previous) bag.reverse();
    }
    previous = bag.pop();
    return previous;
  };
}

export const filmLibrary = [...extras, ...reel];
const drawFilm = deck(filmLibrary, reel[Math.floor(Math.random() * reel.length)]);
const frames = ["tunnel", "spectacles", "walker", "iris"];
const drawFrame = deck(frames, "iris");
const drawBannerFrame = deck([...frames, "zoetrope"]);
let current;

function make(tag, name, parent) {
  const item = document.createElement(tag);
  item.className = name;
  parent.append(item);
  return item;
}

export function screen(clip) {
  const dialog = make("dialog", "home-screening", document.body);
  dialog.setAttribute("aria-label", clip.title);
  const close = make("button", "screening-close", dialog);
  close.textContent = "×";
  close.setAttribute("aria-label", italian ? "Chiudi" : "Close");
  const film = make("video", "screening-film", dialog);
  film.controls = true;
  film.playsInline = true;
  film.poster = clip.poster;
  film.src = clip.src;
  const caption = make("div", "screening-title", dialog);
  make("span", "", caption).textContent = clip.title;
  const archive = make("a", "", caption);
  archive.href = document.querySelector(".film-peek[href*='movies/']").href.split("#")[0];
  archive.textContent = italian ? "Film" : "Films";
  const resume = !panorama.paused;
  panorama.pause();
  close.onclick = () => dialog.close();
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    film.pause();
    dialog.remove();
    if (resume && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      panorama.play().catch(() => {});
    }
  });
  dialog.showModal();
  film.play().catch(() => {});
}

function paper(parent, piece, name) {
  const print = cutout(piece);
  if (!print) return;
  const canvas = make("canvas", name, parent);
  canvas.width = print.source.width;
  canvas.height = print.source.height;
  canvas.getContext("2d").drawImage(print.source, 0, 0);
  return canvas;
}

function mountFrame(shell, kind, poster) {
  const decoration = make("span", "portal-paper", shell);
  decoration.setAttribute("aria-hidden", "true");
  if (kind === "iris") {
    for (let i = 0; i < 16; i++) {
      const spoke = make("span", "spoke", decoration);
      spoke.style.setProperty("--turn", i * 22.5 + "deg");
      spoke.style.setProperty("--beat", i * 31 + "ms");
      paper(spoke, "hand", "ray");
    }
  } else if (kind === "spectacles") {
    paper(decoration, "head", "projectionist");
    for (const side of ["left", "right"]) {
      const lens = make("span", "lens " + side, decoration);
      lens.style.backgroundImage = 'url("' + poster + '")';
    }
  } else if (kind === "walker") {
    paper(decoration, "footA", "foot left");
    paper(decoration, "footB", "foot right");
    paper(decoration, "hand", "arm left");
    paper(decoration, "hand", "arm right");
    paper(decoration, "head", "passenger");
  } else if (kind === "tunnel") {
    for (let i = 3; i >= 1; i--) {
      const echo = make("span", "echo", decoration);
      echo.style.setProperty("--copy", i);
      echo.style.backgroundImage = 'url("' + poster + '")';
    }
  }
}

export function projecting() {
  return Boolean(current);
}

export function dismiss(immediate = false) {
  if (!current) return;
  const { shell, video, timer, observer, returnFocus } = current;
  clearTimeout(timer);
  observer.disconnect();
  current = null;
  if (shell.contains(document.activeElement)) returnFocus?.focus({ preventScroll: true });
  video.pause();
  if (immediate) shell.remove();
  else {
    shell.classList.add("leaving");
    setTimeout(() => shell.remove(), 390);
  }
}

// Center on the cursor when it's over the source photo. Near the viewport
// edges, keep the film and its controls on screen.
export function openPortal(photo, pointer, { orbit, keyboard } = {}) {
  if (current || document.querySelector("dialog[open], .projecting")) return;
  const project = photo.closest(".art-card");
  const box = photo.getBoundingClientRect();
  const top = Math.max(0, box.top);
  const bottom = Math.min(innerHeight, box.bottom);
  if (bottom - top < 125) return;
  const kind = orbit ? "zoetrope"
    : photo === panorama.parentElement && orbit === undefined ? drawBannerFrame()
    : drawFrame();
  const rotatingHeads = kind === "zoetrope";
  const width = rotatingHeads
    ? Math.min(box.width * .61, (bottom - top) * .88, 470)
    : Math.min(box.width * .66, (bottom - top) * .95, 470);
  const photoCenterX = box.left + box.width / 2;
  const viewportWidth = document.documentElement.clientWidth;
  const overPhoto = pointer && pointer.x >= box.left && pointer.x <= box.right &&
    pointer.y >= top && pointer.y <= bottom;
  const side = overPhoto ? (pointer.x > photoCenterX ? -1 : 1) : Math.random() < .5 ? -1 : 1;
  const offset = Math.min(box.width * .26, (box.width - width) * .36);
  const x = overPhoto ? pointer.x : photoCenterX + (rotatingHeads ? 0 : offset * side);
  const y = overPhoto ? pointer.y : (top + bottom) / 2;
  const marginX = Math.min(viewportWidth / 2, width * .58 + 8);
  const marginY = Math.min(innerHeight / 2, width * .44 + 8);
  const centerX = Math.max(marginX, Math.min(viewportWidth - marginX, x));
  const centerY = Math.max(marginY, Math.min(innerHeight - marginY, y));
  const match = project && reel.find(f => f.href.split("#")[0] === project.href);
  const clip = match || drawFilm();
  const shell = make("div", "cinema-portal " + kind, document.body);
  shell.style.width = width + "px";
  shell.style.left = centerX + scrollX + "px";
  shell.style.top = centerY + scrollY + "px";
  shell.style.setProperty("--tilt", (side * -5) + "deg");
  if (rotatingHeads) zoetrope(panorama, shell, centerX, centerY, width);
  else mountFrame(shell, kind, clip.poster);

  const link = make(clip.href ? "a" : "button", "portal-ticket", shell);
  link.setAttribute("aria-label", clip.title);
  if (clip.href) link.href = clip.href;
  else link.onclick = () => {
    dismiss(true);
    screen(clip);
  };
  const aperture = make("span", "portal-aperture", link);
  const video = make("video", "", aperture);
  video.setAttribute("aria-hidden", "true");
  video.playsInline = true;
  video.loop = video.muted = true;
  video.poster = clip.poster;
  video.src = clip.src;
  video.play().catch(() => {});
  const caption = make("span", "portal-caption", link);
  caption.textContent = clip.title;
  if (!clip.href) make("span", "", caption).textContent = "▶";
  const close = make("button", "portal-close", shell);
  close.setAttribute("aria-label", italian ? "Chiudi" : "Close");
  close.textContent = "×";
  close.onclick = () => dismiss();

  const observer = new IntersectionObserver(([entry]) => {
    if (current?.shell === shell && !entry.isIntersecting) dismiss(true);
  });
  observer.observe(photo);
  current = { shell, video, observer, returnFocus: keyboard ? photo : null };
  if (keyboard) link.focus({ preventScroll: true });
  function expire() {
    if (current?.shell !== shell) return;
    if (shell.matches(":focus-within") || (matchMedia("(hover: hover)").matches && shell.matches(":hover"))) {
      current.timer = setTimeout(expire, 500);
    } else dismiss();
  }
  current.timer = setTimeout(expire, 7600);
}

