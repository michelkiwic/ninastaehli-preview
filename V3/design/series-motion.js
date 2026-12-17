// The four installation photographs are 1030 × 687. Draw a temporary paper
// copy of just the moving object so the original, uncropped print stays put.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function lift(figure, path, [x, y, w, h], poses, duration, delay = 0) {
  const part = document.createElement("canvas");
  part.width = w;
  part.height = h;
  part.setAttribute("aria-hidden", "true");
  const ctx = part.getContext("2d");
  ctx.translate(-x, -y);
  ctx.clip(new Path2D(path));
  ctx.filter = "grayscale(1)";
  ctx.drawImage(figure.querySelector("img"), 0, 0, 1030, 687);
  part.style.cssText = "left:" + x / 10.3 + "%;top:" + y / 6.87 + "%;width:" + w / 10.3 + "%";
  figure.append(part);
  // Positions relative to the print, rotations in degrees. Each stamp has
  // its own trajectory, but all four scenes use the same paper and blue ink.
  const keyframes = poses.map(([dx, dy, angle, scale = 1], i) => ({
    transform: `translate(${dx / w * 100}%,${dy / h * 100}%) rotate(${angle}deg) scale(${scale})`,
    opacity: i === 0 || i === poses.length - 1 ? 0 : 1,
    easing: "ease-in-out"
  }));
  const motion = part.animate(keyframes, { duration, delay, fill: "both" });
  motion.onfinish = motion.oncancel = () => part.remove();
}

const scenes = {
  "touching-heroes"(figure) {
    // Two extra little heroes skip across the front row.
    const hero = `M861 459 C851 395 926 398 940 442 Q941 462 927 474
      Q976 500 930 538 L913 557 Q924 597 892 590 L877 577 853 600
      Q827 618 820 592 L856 543 Q793 507 848 479Z
      M851 493 Q825 505 853 523Z M929 489 L931 520 Q953 509 929 489Z`;
    for (const delay of [0, 290]) {
      lift(figure, hero, [810, 400, 150, 210], [
        [0, 0, 0], [-85, -110, -18], [-206, 3, 10, .93],
        [-325, -164, -20, 1.22], [-473, 2, 8], [-591, -86, -14, .7], [-725, -8, 0, .35]
      ], 1650, delay);
    }
  },
  "text-exit-right"(figure) {
    // The tiny instruction on the plinth literally exits right.
    for (const delay of [0, 210, 420]) {
      lift(figure, "M289 556 L435 542 435 577 289 591Z", [288, 541, 149, 51], [
        [0, 0, 0], [42, -80, -8, 1.6], [310, -110, 8, 2.45], [960, -160, -9, 2.9]
      ], 1280, delay);
    }
  },
  "battlefields-of-cupiditas"(figure) {
    // The light in the doorway folds into a paper airplane and takes off.
    const plane = "M475 183 L681 211 L547 298 L544 256 L512 274 L525 237Z";
    lift(figure, plane, [474, 182, 208, 117], [
      [-720, 140, -8, .94], [-452, 107, -12, 1.17],
      [-267, 66, -8, 1.3], [-75, 39, -2, 1.35],
      [117, 45, 5, 1.29], [304, 70, 8, 1.18], [614, 38, -9, 1.04]
    ], 3500);
  },
  "glory-land"(figure) {
    // A fan of green pendulums swings out around the metal pin.
    const green = "M598 211 L616 212 618 219 633 220 C634 282 655 271 622 339 Q615 355 638 365 C670 390 636 458 593 440 Q558 421 584 366 C600 333 560 304 591 248Z";
    for (const d of [-1, 1]) {
      lift(figure, green, [570, 210, 84, 236], [
        [0, 0, 0], [93*d, 45, 54*d], [111*d, 159, 113*d], [107*d, 104, 85*d],
        [79*d, 30, 42*d], [0, 0, 0]
      ], 1890, d === 1 ? 0 : 110);
    }
  }
};

const alternateScenes = {
  "touching-heroes"(figure) {
    // The wall placard deals itself into three placards above the crowd.
    for (const side of [-1, 1, 0]) {
      lift(figure, "M559 85 L626 83 625 175 559 176Z", [558, 82, 69, 95], [
        [0, 0, 0], [-32, 12, -9, 1.18],
        [-78 + side * 166, 68 + Math.abs(side) * 32, side * 24, 2.05],
        [-78 + side * 152, 59 + Math.abs(side) * 32, side * 17, 1.94],
        [-24, -10, -5, 1.18], [0, 0, 0]
      ], 1690, side === 0 ? 110 : 0);
    }
  },
  "text-exit-right"(figure) {
    // A sitter hops from portrait to portrait, shrinking into perspective.
    const sitter = `M137 134 Q101 83 124 67 Q152 52 192 88 Q230 128 195 151
      L202 182 194 207 215 239 207 282 Q221 317 204 309 L194 298 190 252
      165 226 140 241 150 280 150 303 131 293 128 274 111 235 123 206
      113 178 122 145Z`;
    lift(figure, sitter, [109, 60, 110, 255], [
      [0, 0, 0], [79, -41, 19, .9], [188, 60, -8, .72],
      [241, -26, 21, .62], [286, 96, -8, .48],
      [406, 4, 17, .46], [515, 119, -6, .39],
      [618, 47, 21, .36], [689, 118, 0, .35], [947, 94, 24, .26]
    ], 1920);
  },
  "battlefields-of-cupiditas"(figure) {
    // The daylight in the arch peels off and closes into a spinning disc.
    const arch = "M472 168 C510 9 785 -6 858 168Z";
    for (const side of [-1, 1]) {
      lift(figure, arch, [470, 34, 390, 136], [
        [0, 0, 0], [-118, 115, side * 19, .84],
        [-150, 216 + side * 55, side === 1 ? 180 : 0, .81],
        [-150 - side * 55, 216, side === 1 ? 270 : 90, .81],
        [-150, 216 - side * 55, side === 1 ? 360 : 180, .81],
        [-80, 90, 354, .65], [0, 0, 360]
      ], 1850);
    }
  },
  "glory-land"(figure) {
    // The little white figure cartwheels from its wooden panel onto the ceramics.
    const doll = `M897 286 C870 260 885 208 914 207 C945 205 960 254 939 280
      L950 298 954 340 948 354 950 379 936 381 923 350 911 370 905 414
      888 413 888 362 Q879 352 884 311Z`;
    lift(figure, doll, [878, 205, 79, 212], [
      [0, 0, 0], [-73, -66, -28, 1.13], [-208, -150, -194, .94],
      [-307, -175, -370, .72], [-311, -188, -355, .79],
      [-409, -204, -534, .68], [-464, -163, -727, .74],
      [-464, -152, -720, .55]
    ], 1810);
  }
};

function purplePendulum(figure) {
  // The purple inflatable swings out from the edge and drops back into the print.
  const purple = "M1029 114 C905 154 784 228 705 318 C641 390 651 445 699 506 C753 577 830 636 898 686 H1029Z";
  lift(figure, purple, [650, 114, 380, 573], [
    [0, 0, 0], [-73, -34, -13, .89], [-345, -73, -49, .66],
    [-466, -29, -85, .58], [-337, -81, -41, .66],
    [-102, -40, 13, .88], [0, 0, 0]
  ], 2310);
}

for (const link of document.querySelectorAll(".home-series a")) {
  const slug = link.pathname.split("/").filter(Boolean).pop();
  const variants = [scenes[slug], alternateScenes[slug]].filter(Boolean);
  if (slug === "battlefields-of-cupiditas") variants.push(purplePendulum);
  let next = 0;
  const figure = link.querySelector("figure");
  let timer;
  function play() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!reduced.matches && variants.length && figure.querySelector("img").naturalWidth && !figure.querySelector("canvas")) {
        variants[next](figure);
        next = (next + 1) % variants.length;
      }
    }, 140);
  }
  function stop() {
    clearTimeout(timer);
    figure.querySelectorAll("canvas").forEach(piece => piece.getAnimations().forEach(a => a.cancel()));
  }
  figure.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") play(); });
  figure.addEventListener("pointerleave", stop);
  link.addEventListener("focus", () => { if (link.matches(":focus-visible")) play(); });
  link.addEventListener("blur", stop);
  reduced.addEventListener("change", stop);
}
