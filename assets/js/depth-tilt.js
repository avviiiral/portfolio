/**
 * Subtle depth on cards marked [data-tilt]: the card leans towards the pointer and catches a
 * soft highlight. Mouse and pen only, never on touch, and off with a reduced-motion
 * preference. Styles live in assets/css/page-scene.css.
 */
const MAX_TILT = 2.5;

const canTilt = window.matchMedia("(hover: hover) and (pointer: fine)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const cards = [...document.querySelectorAll("[data-tilt]")];

function attach(card) {
  let frame = 0;
  let pending = null;

  function apply() {
    frame = 0;
    if (!pending) return;
    const bounds = card.getBoundingClientRect();
    const x = (pending.clientX - bounds.left) / bounds.width;
    const y = (pending.clientY - bounds.top) / bounds.height;
    const strength = Number.parseFloat(card.dataset.tilt) || 1;
    card.style.setProperty("--tilt-x", `${((0.5 - y) * 2 * MAX_TILT * strength).toFixed(2)}deg`);
    card.style.setProperty("--tilt-y", `${((x - 0.5) * 2 * MAX_TILT * strength).toFixed(2)}deg`);
    card.style.setProperty("--tilt-glare-x", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--tilt-glare-y", `${(y * 100).toFixed(1)}%`);
  }

  card.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !canTilt.matches || reducedMotion.matches) return;
    pending = event;
    card.classList.add("is-tilting");
    if (!frame) frame = window.requestAnimationFrame(apply);
  }, { passive: true });

  card.addEventListener("pointerleave", () => {
    pending = null;
    card.classList.remove("is-tilting");
    card.style.setProperty("--tilt-x", "0deg");
    card.style.setProperty("--tilt-y", "0deg");
  }, { passive: true });
}

cards.forEach(attach);
