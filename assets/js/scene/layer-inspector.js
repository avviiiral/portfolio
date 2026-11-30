/**
 * Layer inspector: the DOM half of the engineering figure.
 *
 * It owns selection, chapter focus and scroll progress; keeps the legend, readout and
 * chapters in sync; and publishes a single state object that the optional WebGL renderer
 * subscribes to. It runs on every device, so the figure stays fully usable when WebGL is
 * unavailable, disabled or still loading.
 */
const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smoothstep = (value) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

/** Share of the entry scroll (section top travelling up to its docked position) spent assembled. */
const EXPLODE_START = 0.3;
/** Leading and trailing slack of the docked range in which the signal path is not moving. */
const REVEAL_LEAD = 0.02;
const REVEAL_SPAN = 0.9;

export function createLayerInspector(section) {
  const plate = section.querySelector("[data-three-scene]");
  const buttons = Array.from(plate.querySelectorAll("[data-scene-node]"));
  const rows = new Map(buttons.map((button) => [button.dataset.sceneNode, button]));
  const chapters = Array.from(section.querySelectorAll("[data-scene-chapter]"));
  const readout = plate.querySelector("[data-scene-readout]");
  const readoutParts = readout
    ? {
        kicker: readout.querySelector("[data-scene-readout-kicker]"),
        title: readout.querySelector("[data-scene-readout-title]"),
        copy: readout.querySelector("[data-scene-readout-copy]")
      }
    : null;

  // The HTML is the source of meaning: titles and descriptions are read from the legend.
  const details = new Map(buttons.map((button) => {
    const description = document.getElementById(button.getAttribute("aria-describedby") || "");
    return [button.dataset.sceneNode, {
      kicker: button.querySelector(".scene-node-index")?.textContent.trim() ?? "",
      title: button.querySelector("strong")?.textContent.trim() ?? "",
      copy: description?.textContent.trim() ?? ""
    }];
  }));
  const chapterFocus = chapters.map((chapter) => (chapter.dataset.focus || "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => rows.has(id)));

  const state = { explode: 0, reveal: 0, focus: new Set(), primary: null };
  const listeners = new Set();
  let selected = null;
  let previewed = null;
  let activeChapter = -1;
  let dockTop = 0;
  let dockStale = true;
  let frame = 0;
  let tracking = false;
  let shownDetail = "";

  function publish() {
    listeners.forEach((listener) => listener(state, false));
  }

  function focusedRowId() {
    const active = document.activeElement;
    return active && active.matches("[data-scene-node]") && plate.contains(active) ? active.dataset.sceneNode : null;
  }

  function renderReadout(id) {
    if (!readoutParts || !id || id === shownDetail) return;
    const detail = details.get(id);
    readoutParts.kicker.textContent = detail.kicker;
    readoutParts.title.textContent = detail.title;
    readoutParts.copy.textContent = detail.copy;
    shownDetail = id;
  }

  function recompute() {
    const chapterIds = chapterFocus[activeChapter] ?? [];
    const primary = previewed ?? selected ?? chapterIds[0] ?? buttons[0]?.dataset.sceneNode ?? null;
    state.primary = primary;
    state.focus.clear();
    if (previewed || selected) state.focus.add(primary);
    else chapterIds.forEach((id) => state.focus.add(id));
    buttons.forEach((button) => {
      const id = button.dataset.sceneNode;
      button.classList.toggle("is-in-focus", state.focus.has(id));
      button.classList.toggle("is-primary", id === primary);
      button.setAttribute("aria-pressed", String(id === selected));
    });
    renderReadout(primary);
    publish();
  }

  function setActiveChapter(index) {
    if (index === activeChapter) return false;
    activeChapter = index;
    // A new chapter re-frames the story, so an earlier pinned inspection is released.
    selected = null;
    chapters.forEach((chapter, chapterIndex) => chapter.classList.toggle("is-active", chapterIndex === activeChapter));
    return true;
  }

  function readDock() {
    const top = Number.parseFloat(getComputedStyle(plate).top);
    dockTop = Number.isFinite(top) ? top : 0;
    dockStale = false;
  }

  function measure() {
    frame = 0;
    if (dockStale) readDock();
    const viewportHeight = window.innerHeight;
    let closest = activeChapter < 0 ? 0 : activeChapter;
    let closestDistance = Number.POSITIVE_INFINITY;
    chapters.forEach((chapter, index) => {
      const bounds = chapter.getBoundingClientRect();
      const distance = Math.abs(bounds.top + bounds.height / 2 - viewportHeight * 0.5);
      if (distance < closestDistance) {
        closestDistance = distance;
        closest = index;
      }
    });

    // Entry: the stack opens while the figure travels up to its docked position.
    // Docked: the signal climbs the levels while the chapters scroll past.
    const containerBounds = plate.parentElement.getBoundingClientRect();
    const entry = clamp01((viewportHeight - containerBounds.top) / Math.max(1, viewportHeight - dockTop));
    const docked = clamp01((dockTop - containerBounds.top) / Math.max(1, containerBounds.height - plate.offsetHeight));
    state.explode = smoothstep((entry - EXPLODE_START) / (1 - EXPLODE_START));
    state.reveal = clamp01((docked - REVEAL_LEAD) / REVEAL_SPAN);

    if (setActiveChapter(closest)) recompute();
    else publish();
  }

  function scheduleMeasure() {
    if (!frame) frame = window.requestAnimationFrame(measure);
  }

  function handleResize() {
    dockStale = true;
    scheduleMeasure();
  }

  function setTracking(next) {
    if (next === tracking) return;
    tracking = next;
    if (tracking) {
      window.addEventListener("scroll", scheduleMeasure, { passive: true });
      window.addEventListener("resize", handleResize, { passive: true });
      handleResize();
    } else {
      window.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", handleResize);
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function preview(id) {
    const next = id ?? focusedRowId();
    if (next === previewed) return;
    previewed = next;
    recompute();
  }

  function toggleSelection(id) {
    selected = id && id !== selected ? id : null;
    recompute();
  }

  buttons.forEach((button) => {
    const id = button.dataset.sceneNode;
    button.addEventListener("pointerenter", () => preview(id));
    button.addEventListener("pointerleave", () => preview(null));
    button.addEventListener("focus", () => preview(id));
    button.addEventListener("blur", () => preview(null));
    button.addEventListener("click", () => toggleSelection(id));
  });
  plate.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && selected) {
      selected = null;
      recompute();
    }
  });

  if ("IntersectionObserver" in window) {
    // Measure scroll only while the section is within a viewport of the screen.
    new IntersectionObserver((entries) => {
      setTracking(entries.some((entry) => entry.isIntersecting));
    }, { rootMargin: "100% 0px" }).observe(section);
  } else {
    setTracking(true);
  }

  // Initial state uses class and text writes only; the first layout read happens later in an
  // animation frame, so module evaluation never forces a synchronous layout before first paint.
  section.classList.add("is-scene-ready");
  plate.classList.add("is-interactive");
  setActiveChapter(0);
  recompute();

  return {
    rows,
    /** Subscribe to state changes; the listener is called at once with `immediate = true`. */
    subscribe(listener) {
      listeners.add(listener);
      listener(state, true);
      return () => listeners.delete(listener);
    },
    /** Pointer over a layer in the drawing (null when it leaves every layer). */
    hover: preview,
    /** Click in the drawing: pins a layer, or releases the pin for empty space. */
    select: toggleSelection
  };
}
