/**
 * Progressive 3D enhancement for the engineering figure ([data-scene-section]).
 *
 * The HTML figure (static drawing, layer legend, readout and chapters) is complete on its
 * own, and layer-inspector.js makes it interactive on every device. The WebGL drawing is an
 * enhancement: Three.js is downloaded only for wide, fine-pointer screens with hardware
 * WebGL, adequate memory, no Save-Data request and no reduced-motion preference, and only
 * when the figure approaches the viewport. Any failure keeps the static drawing in place.
 */
import { createLayerInspector } from "./scene/layer-inspector.js";

// Pinned, minified ES module build; allowed by the script-src rule in _headers.
const THREE_MODULE_URL = "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";
const LOAD_MARGIN = "60% 0px";
const RUN_MARGIN = "120px 0px";

const section = document.querySelector("[data-scene-section]");
const plate = section?.querySelector("[data-three-scene]");
const viewport = plate?.querySelector("[data-scene-viewport]");

if (section && plate && viewport) {
  const inspector = createLayerInspector(section);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wideFinePointer = window.matchMedia("(min-width: 980px) and (pointer: fine)");
  const connection = navigator.connection;
  const lowMemory = (typeof navigator.deviceMemory === "number" && navigator.deviceMemory < 4)
    || (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2);
  const themeObserver = new MutationObserver(() => renderer?.refreshTheme());

  let webglProbe = null;
  let renderer = null;
  let unsubscribe = null;
  let loadObserver = null;
  let runObserver = null;
  let generation = 0;
  let onScreen = false;
  let failed = false;

  function supportsWebGL() {
    if (webglProbe !== null) return webglProbe;
    try {
      const probe = document.createElement("canvas");
      const options = { failIfMajorPerformanceCaveat: true };
      const context = probe.getContext("webgl2", options) || probe.getContext("webgl", options);
      webglProbe = Boolean(context);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch (error) {
      console.warn("Engineering scene: WebGL capability probe failed.", error);
      webglProbe = false;
    }
    return webglProbe;
  }

  /** Reason the static drawing should be used, or an empty string when WebGL may run. */
  function staticReason() {
    if (reducedMotion.matches) return "reduced-motion";
    if (!wideFinePointer.matches) return "compact";
    if (connection?.saveData) return "save-data";
    if (lowMemory) return "low-memory";
    if (!("IntersectionObserver" in window) || !("ResizeObserver" in window)) return "unsupported";
    if (failed) return "error";
    if (!supportsWebGL()) return "no-webgl";
    return "";
  }

  function setMode(mode, reason) {
    plate.dataset.sceneMode = mode;
    if (reason) plate.dataset.sceneFallback = reason;
    else delete plate.dataset.sceneFallback;
  }

  function syncRunning() {
    renderer?.setRunning(onScreen && !document.hidden);
  }

  function teardown() {
    generation += 1;
    loadObserver?.disconnect();
    loadObserver = null;
    runObserver?.disconnect();
    runObserver = null;
    themeObserver.disconnect();
    unsubscribe?.();
    unsubscribe = null;
    renderer?.dispose();
    renderer = null;
    onScreen = false;
  }

  function fail(error) {
    console.warn("Engineering scene: the 3D drawing is unavailable, so the static drawing stays in place.", error);
    failed = true;
    teardown();
    setMode("static", "error");
  }

  async function load() {
    const ticket = generation;
    setMode("loading", "");
    try {
      const [THREE, { createSystemRenderer }] = await Promise.all([
        import(THREE_MODULE_URL),
        import("./scene/system-renderer.js")
      ]);
      if (ticket !== generation) return;
      const reason = staticReason();
      if (reason) {
        setMode("static", reason);
        return;
      }
      renderer = createSystemRenderer(THREE, {
        plate,
        viewport,
        rows: inspector.rows,
        onHover: inspector.hover,
        onSelect: inspector.select,
        onFirstFrame: () => setMode("webgl", ""),
        onContextLost: () => fail(new Error("The browser discarded the WebGL context."))
      });
      unsubscribe = inspector.subscribe((state, immediate) => renderer.update(state, immediate));
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      themeObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      runObserver = new IntersectionObserver((entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        syncRunning();
      }, { rootMargin: RUN_MARGIN });
      runObserver.observe(plate);
      renderer.renderNow();
    } catch (error) {
      if (ticket === generation) fail(error);
    }
  }

  function evaluate() {
    const reason = staticReason();
    if (reason) {
      teardown();
      setMode("static", reason);
      return;
    }
    if (renderer || loadObserver || plate.dataset.sceneMode === "loading") return;
    // Download Three.js only when the figure is about to be seen.
    loadObserver = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      loadObserver.disconnect();
      loadObserver = null;
      load();
    }, { rootMargin: LOAD_MARGIN });
    loadObserver.observe(section);
  }

  function start() {
    reducedMotion.addEventListener("change", evaluate);
    wideFinePointer.addEventListener("change", evaluate);
    connection?.addEventListener?.("change", evaluate);
    document.addEventListener("visibilitychange", syncRunning);
    evaluate();
  }

  // Keep the critical path (hero image, fonts) free: consider WebGL only after the page load.
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
