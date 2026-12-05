/**
 * Progressive 3D enhancement for the page plates (<figure data-page-scene="…">).
 *
 * Every plate is complete as HTML: a caption, a static drawing per theme and, where the page
 * has stages, a key. This module upgrades a plate to the live WebGL model when the device can
 * afford it, and makes the key (and any element marked data-scene-link) highlight stations.
 *
 * Three.js is fetched only after the page has loaded and the plate is near the viewport, and
 * only without a reduced-motion preference, Save-Data, a low-memory device or a WebGL
 * performance caveat. The loop runs only while the plate is visible. Any failure, or a device
 * that cannot keep the model fluid, leaves the static drawing in place.
 */
import "./depth-tilt.js";

// Same pinned build as the homepage figure, so the browser cache serves both.
const THREE_MODULE_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";
const LOAD_MARGIN = "50% 0px";
const RUN_MARGIN = "80px 0px";

const figures = [...document.querySelectorAll("[data-page-scene]")];

/** Analytics through the site's existing gtag/GTM helper; never sends personal data. */
function track(name, parameters) {
  if (typeof window.gtag === "function") window.gtag("event", name, { event_category: "portfolio", ...parameters });
}

if (figures.length) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const compactQuery = window.matchMedia("(hover: none), (max-width: 760px)");
  const connection = navigator.connection;
  const lowMemory = (typeof navigator.deviceMemory === "number" && navigator.deviceMemory < 4)
    || (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2);
  let webglProbe = null;
  let threeModule = null;

  function supportsWebGL() {
    if (webglProbe !== null) return webglProbe;
    try {
      const probe = document.createElement("canvas");
      const options = { failIfMajorPerformanceCaveat: true };
      const context = probe.getContext("webgl2", options) || probe.getContext("webgl", options);
      webglProbe = Boolean(context);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch (error) {
      console.warn("Page plate: WebGL capability probe failed.", error);
      webglProbe = false;
    }
    return webglProbe;
  }

  /** Reason to keep the static drawing, or an empty string when the live model may run. */
  function staticReason(plate) {
    if (plate.figure.hasAttribute("data-scene-static-only")) return "static-only";
    if (reducedMotion.matches) return "reduced-motion";
    if (connection?.saveData) return "save-data";
    if (lowMemory) return "low-memory";
    if (!("IntersectionObserver" in window) || !("ResizeObserver" in window)) return "unsupported";
    if (plate.failed) return plate.failed;
    if (!supportsWebGL()) return "no-webgl";
    return "";
  }

  function loadThree() {
    if (!threeModule) {
      threeModule = Promise.all([import(THREE_MODULE_URL), import("./scene/page-renderer.js"), import("./scene/page-models.js")]);
      threeModule.catch(() => { threeModule = null; });
    }
    return threeModule;
  }

  function setupPlate(figure) {
    const id = figure.dataset.pageScene;
    const viewport = figure.querySelector("[data-scene-viewport]");
    if (!viewport) return null;
    const keys = [...figure.querySelectorAll("button[data-scene-link]")];
    const linked = figure.id ? [...document.querySelectorAll(`[data-scene-link][data-scene-for="${figure.id}"]`)] : [];
    const labels = new Map();
    [...keys, ...linked].forEach((element) => {
      const label = element.dataset.sceneLabel || element.querySelector("strong, h3")?.textContent || element.textContent;
      if (!labels.has(element.dataset.sceneLink)) labels.set(element.dataset.sceneLink, label.replace(/\s+/g, " ").trim());
    });
    const tag = document.createElement("span");
    tag.className = "page-figure-tag";
    tag.setAttribute("aria-hidden", "true");
    viewport.append(tag);

    const plate = { id, figure, viewport, keys, linked, tag, renderer: null, failed: "", loading: false, generation: 0, onScreen: false, pinned: null, preview: null, engaged: false };

    /** First deliberate interaction with this plate on this page view. */
    function engage(how) {
      if (plate.engaged) return;
      plate.engaged = true;
      track("plate_interaction", { plate: id, interaction: how, mode: figure.dataset.sceneMode || "static" });
    }
    figure.querySelector("[data-plate-cta]")?.addEventListener("click", () => track("plate_cta_click", { plate: id }));

    function setMode(mode, reason) {
      figure.dataset.sceneMode = mode;
      if (reason) figure.dataset.sceneFallback = reason;
      else delete figure.dataset.sceneFallback;
    }

    function syncEmphasis() {
      const focus = plate.preview ?? plate.pinned;
      keys.forEach((key) => {
        key.setAttribute("aria-pressed", String(key.dataset.sceneLink === plate.pinned));
        key.classList.toggle("is-hovered", key.dataset.sceneLink === plate.preview);
      });
      linked.forEach((element) => element.classList.toggle("is-scene-linked", element.dataset.sceneLink === focus));
      plate.renderer?.setEmphasis(focus);
      tag.textContent = focus ? labels.get(focus) || "" : "";
    }

    keys.forEach((key) => {
      key.addEventListener("click", () => {
        plate.pinned = plate.pinned === key.dataset.sceneLink ? null : key.dataset.sceneLink;
        syncEmphasis();
        engage("key");
      });
    });
    [...keys, ...linked].forEach((element) => {
      const enter = () => { plate.preview = element.dataset.sceneLink; syncEmphasis(); };
      const leave = () => { if (plate.preview === element.dataset.sceneLink) plate.preview = null; syncEmphasis(); };
      element.addEventListener("pointerenter", (event) => { if (event.pointerType !== "touch") enter(); });
      element.addEventListener("pointerleave", leave);
      // Preview on keyboard focus only; a mouse click focuses the button too, and that focus
      // must not keep a station highlighted after it has been unpinned.
      element.addEventListener("focusin", () => { if (element.matches(":focus-visible")) enter(); });
      element.addEventListener("focusout", leave);
    });
    figure.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && plate.pinned) {
        plate.pinned = null;
        syncEmphasis();
      }
    });

    function scrollProgress() {
      const bounds = figure.getBoundingClientRect();
      const height = window.innerHeight || document.documentElement.clientHeight;
      return (height - bounds.top) / (height + bounds.height);
    }

    function syncRunning() {
      plate.renderer?.setRunning(plate.onScreen && !document.hidden);
    }

    function teardown() {
      plate.generation += 1;
      plate.loadObserver?.disconnect();
      plate.loadObserver = null;
      plate.runObserver?.disconnect();
      plate.runObserver = null;
      plate.renderer?.dispose();
      plate.renderer = null;
      plate.loading = false;
      plate.onScreen = false;
      tag.classList.remove("is-visible");
    }

    function fail(reason, error) {
      if (error) console.warn(`Page plate "${id}": the live model is unavailable, so the static drawing stays in place.`, error);
      plate.failed = reason;
      teardown();
      setMode("static", reason);
    }

    async function load() {
      const ticket = plate.generation;
      plate.loading = true;
      setMode("loading", "");
      try {
        const [THREE, { createPageRenderer }, { PAGE_MODELS }] = await loadThree();
        if (ticket !== plate.generation) return;
        const reason = staticReason(plate);
        const model = PAGE_MODELS[id];
        if (reason || !model) {
          plate.loading = false;
          setMode("static", reason || "unknown-model");
          return;
        }
        plate.renderer = createPageRenderer(THREE, {
          figure,
          viewport,
          model,
          compact: compactQuery.matches,
          onHover: (groupId) => { plate.preview = groupId; syncEmphasis(); },
          onSelect: (groupId) => {
            plate.pinned = groupId && plate.pinned !== groupId ? groupId : null;
            syncEmphasis();
            if (groupId) engage("model");
          },
          onAnchor: (x, y, visible) => {
            const show = visible && Boolean(tag.textContent);
            tag.classList.toggle("is-visible", show);
            if (show) tag.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
          },
          onFirstFrame: () => setMode("webgl", ""),
          onSlow: () => fail("slow-device"),
          onContextLost: () => fail("context-lost", new Error("The browser discarded the WebGL context."))
        });
        plate.loading = false;
        plate.renderer.setScroll(scrollProgress(), true);
        syncEmphasis();
        plate.runObserver = new IntersectionObserver((entries) => {
          plate.onScreen = entries.some((entry) => entry.isIntersecting);
          syncRunning();
        }, { rootMargin: RUN_MARGIN });
        plate.runObserver.observe(figure);
      } catch (error) {
        if (ticket === plate.generation) fail("error", error);
      }
    }

    function evaluate() {
      const reason = staticReason(plate);
      if (reason) {
        if (plate.renderer || plate.loading || plate.loadObserver) teardown();
        setMode("static", reason);
        return;
      }
      if (plate.renderer || plate.loading || plate.loadObserver) return;
      plate.loadObserver = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        plate.loadObserver.disconnect();
        plate.loadObserver = null;
        load();
      }, { rootMargin: LOAD_MARGIN });
      plate.loadObserver.observe(figure);
    }

    syncEmphasis();
    return { evaluate, syncRunning, scrollProgress, plate };
  }

  const plates = figures.map(setupPlate).filter(Boolean);

  let scrollFrame = 0;
  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      plates.forEach(({ plate, scrollProgress }) => plate.renderer?.setScroll(scrollProgress()));
    });
  }

  const themeObserver = new MutationObserver(() => plates.forEach(({ plate }) => plate.renderer?.refreshTheme()));

  function start() {
    plates.forEach(({ evaluate }) => evaluate());
    reducedMotion.addEventListener("change", () => plates.forEach(({ evaluate }) => evaluate()));
    connection?.addEventListener?.("change", () => plates.forEach(({ evaluate }) => evaluate()));
    document.addEventListener("visibilitychange", () => plates.forEach(({ syncRunning }) => syncRunning()));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  // Keep the critical path free: consider WebGL only once the page has loaded and gone idle.
  const later = (callback) => ("requestIdleCallback" in window ? window.requestIdleCallback(callback, { timeout: 1200 }) : window.setTimeout(callback, 200));
  if (document.readyState === "complete") later(start);
  else window.addEventListener("load", () => later(start), { once: true });
}
