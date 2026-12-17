const scene = document.querySelector("#intro-scene");
const stage = scene.querySelector(".intro-stage");
const suspects = scene.querySelector(".suspects");
const witnesses = [...suspects.querySelectorAll(".suspect")];
const reveal = scene.querySelector("#reveal-nina");
const enter = scene.querySelector("#intro-enter");
const again = scene.querySelector("#intro-again");
const portrait = scene.querySelector(".intro-portrait");
const reaction = scene.querySelector(".intro-reaction");
const speaker = scene.querySelector("#intro-speaker");
const line = scene.querySelector("#intro-line");
const before = scene.querySelector("[data-before]");
const after = scene.querySelector("[data-after]");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let responseAnimation;

function selectWitness(witness) {
  for (const candidate of witnesses) {
    candidate.setAttribute("aria-pressed", String(candidate === witness));
  }
  speaker.hidden = !witness;
  speaker.textContent = witness?.querySelector(".suspect-name").textContent ?? "";
  line.textContent = witness?.dataset.line ?? scene.dataset.question;
}

for (const witness of witnesses) {
  witness.addEventListener("click", () => {
    selectWitness(witness);
    if (!reduceMotion.matches) {
      responseAnimation?.cancel();
      const direction = witness === witnesses[0] ? -1 : 1;
      responseAnimation = stage.querySelector(".intro-art").animate(
        [
          { transform: "scale(1)" },
          { transform: "translateX(" + direction * 2 + "px) scale(1.014)" },
          { transform: "translateX(" + direction * -1 + "px) scale(1.008)" },
          { transform: "scale(1)" },
        ],
        { duration: 520, easing: "ease-out" },
      );
    }
  });
}

function setRevealed(visible) {
  responseAnimation?.cancel();
  selectWitness(null);
  scene.dataset.state = visible ? "answer" : "question";
  suspects.hidden = visible;
  reveal.hidden = visible;
  enter.hidden = !visible;
  again.hidden = !visible;
  portrait.hidden = !visible;
  reaction.hidden = !visible;
  before.hidden = visible;
  after.hidden = !visible;
  if (visible) line.textContent = scene.dataset.answer;
}

reveal.addEventListener("click", () => {
  setRevealed(true);
  enter.focus();
});
again.addEventListener("click", () => {
  setRevealed(false);
  reveal.focus();
});

setRevealed(false);

