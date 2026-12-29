const video = document.querySelector(".hero-video");
const toggle = document.querySelector(".hero-video-toggle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const playLabel = toggle.getAttribute("aria-label");
const mediaType = 'video/mp4; codecs="avc1.640020"';

function play() {
  video.play().catch(() => {
    // The poster and play button stay available if autoplay is blocked.
  });
}

function useNativeLoop() {
  video.loop = true;
  video.src = video.dataset.src;
}

async function bufferPanorama() {
  const media = new MediaSource();
  const url = URL.createObjectURL(media);
  try {
    const opened = new Promise((resolve) => {
      media.addEventListener("sourceopen", resolve, { once: true });
    });
    video.src = url;
    await opened;
  } finally {
    URL.revokeObjectURL(url);
  }

  const buffer = media.addSourceBuffer(mediaType);
  buffer.mode = "sequence";

  function updateBuffer(operation) {
    return new Promise((resolve, reject) => {
      const listeners = new AbortController();
      const options = { signal: listeners.signal };
      const finish = (error) => {
        listeners.abort();
        if (error) reject(error);
        else resolve();
      };
      buffer.addEventListener("updateend", () => finish(), options);
      buffer.addEventListener("error", () => finish(video.error ?? new Error("Cannot buffer panorama")), options);
      buffer.addEventListener("abort", () => finish(new Error("Panorama buffering was interrupted")), options);
      media.addEventListener("sourceclose", () => finish(new Error("Panorama source closed")), options);
      try {
        operation();
      } catch (error) {
        finish(error);
      }
    });
  }

  const response = await fetch(video.dataset.src);
  if (!response.ok || !response.body) throw new Error("Cannot load panorama");
  const reader = response.body.getReader();
  const parts = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      await updateBuffer(() => buffer.appendBuffer(value));
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }

  const cycle = await new Blob(parts).arrayBuffer();

  async function queueNextCycle() {
    if (buffer.updating || !buffer.buffered.length) return;
    const end = buffer.buffered.end(buffer.buffered.length - 1);
    if (end - video.currentTime > 12) return;
    try {
      // Keep the next pass in the same decoder, without a seek at the join.
      const retainFrom = video.currentTime - 10;
      if (retainFrom > buffer.buffered.start(0)) {
        await updateBuffer(() => buffer.remove(0, retainFrom));
      }
      await updateBuffer(() => buffer.appendBuffer(cycle));
    } catch {
      video.removeEventListener("timeupdate", queueNextCycle);
      fallBackFromStream();
    }
  }

  video.addEventListener("timeupdate", queueNextCycle);
  await queueNextCycle();
}

function fallBackFromStream() {
  const wasPlaying = !video.paused;
  useNativeLoop();
  if (wasPlaying) play();
}

function start() {
  if (!video.hasAttribute("src")) {
    if (window.MediaSource?.isTypeSupported(mediaType)) {
      bufferPanorama().catch(fallBackFromStream);
    } else {
      useNativeLoop();
    }
  }
  play();
}

function showState() {
  const playing = !video.paused;
  toggle.toggleAttribute("data-playing", playing);
  toggle.setAttribute("aria-label", playing ? toggle.dataset.pauseLabel : playLabel);
}

video.addEventListener("play", showState);
video.addEventListener("pause", showState);
toggle.addEventListener("click", () => {
  if (video.paused) start();
  else video.pause();
});
reducedMotion.addEventListener("change", (event) => {
  if (event.matches) video.pause();
});

toggle.hidden = false;
if (!reducedMotion.matches) start();
