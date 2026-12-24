
const previews = document.querySelectorAll(".movie-preview video");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const pausedByUser = new WeakSet();
function pause(video) {
  if (!video.paused) { video.dataset.autoPausing = "true"; video.pause(); }
}
const observer = new IntersectionObserver(entries => {
  for (const {target:video, isIntersecting} of entries) {
    video.dataset.visible = String(isIntersecting);
    if (isIntersecting) {
      if (!video.src) { video.src = video.dataset.src; video.load(); }
      if (!document.hidden && !reduceMotion.matches && !pausedByUser.has(video)) video.play().catch(() => {});
    } else pause(video);
  }
}, {threshold:0.35});
for (const video of previews) {
  video.addEventListener("pause", () => {
    if (video.dataset.autoPausing) delete video.dataset.autoPausing;
    else pausedByUser.add(video);
  });
  video.addEventListener("play", () => {
    pausedByUser.delete(video);
    if (!video.muted) for (const other of previews) if (other !== video) other.muted = true;
  });
  video.addEventListener("volumechange", () => {
    if (!video.muted) for (const other of previews) if (other !== video) other.muted = true;
  });
  observer.observe(video);
}
document.addEventListener("visibilitychange", () => {
  for (const video of previews) {
    if (document.hidden) pause(video);
    else if (video.dataset.visible === "true" && !reduceMotion.matches && !pausedByUser.has(video)) video.play().catch(() => {});
  }
});
