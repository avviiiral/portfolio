/**
 * Sticky enquiry bar on the case-study pages.
 *
 * Each case study ends with its own "Discuss a similar project" link. This bar repeats that
 * link at the bottom of the screen once the reader has scrolled past the plate, and steps
 * aside again when the closing call to action comes into view, so the two never show at once.
 * The bar is `hidden` in the HTML and only revealed here, so without JavaScript, without
 * IntersectionObserver or with a stale stylesheet the page simply keeps its closing link.
 * Dismissing the bar hides it for the rest of the visit. Styles live in
 * assets/css/enquiry-bar.css.
 */
const STORAGE_KEY = "enquiry-bar-dismissed";

const bar = document.querySelector("[data-enquiry-bar]");
const start = document.querySelector("main [data-page-scene]") || document.querySelector("main h1");
const end = document.querySelector("main .actions");

function track(name, parameters) {
  if (typeof window.gtag === "function") window.gtag("event", name, { event_category: "portfolio", ...parameters });
}

function wasDismissed() {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberDismissal() {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Storage unavailable: the bar stays hidden on this page only.
  }
}

function init() {
  const root = document.documentElement;
  const cta = bar.querySelector("a[href]");
  const close = bar.querySelector("[data-enquiry-bar-close]");
  const topic = cta ? new URLSearchParams(cta.search).get("topic") || "" : "";
  let pastStart = false;
  let atEnd = false;
  let dismissed = false;

  function update() {
    const show = pastStart && !atEnd && !dismissed;
    // Never hide the bar from under keyboard focus; focusout re-checks once focus leaves it.
    if (!show && !dismissed && bar.contains(document.activeElement)) return;
    bar.classList.toggle("is-visible", show);
    root.classList.toggle("has-enquiry-bar", show);
  }

  // On narrow screens the theme and back-to-top controls move up by the bar's real height,
  // which grows when a long label wraps.
  const measure = () => root.style.setProperty("--enquiry-bar-space", `${bar.offsetHeight}px`);
  measure();
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(bar);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.target === start) pastStart = !entry.isIntersecting && entry.boundingClientRect.bottom <= 0;
      if (entry.target === end) atEnd = entry.isIntersecting || entry.boundingClientRect.top < 0;
    });
    update();
  });
  observer.observe(start);
  observer.observe(end);

  bar.addEventListener("focusout", (event) => {
    if (!bar.contains(event.relatedTarget)) update();
  });
  cta?.addEventListener("click", () => track("enquiry_bar_click", { topic }));
  close?.addEventListener("click", () => {
    dismissed = true;
    rememberDismissal();
    observer.disconnect();
    update();
    track("enquiry_bar_dismiss", { topic });
  });
}

if (bar && start && end && "IntersectionObserver" in window && !wasDismissed()) {
  bar.hidden = false;
  // Only take over when the bar's stylesheet is in place; otherwise leave the page unchanged.
  if (getComputedStyle(bar).position === "fixed") init();
  else bar.hidden = true;
}
