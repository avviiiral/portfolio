/*
 * Homepage behaviour: theme toggle, mobile menu, audience-path analytics and an optional
 * WebMCP tool. Kept out of the HTML so the page carries more readable content than script.
 * The pre-paint theme restore stays inline in <body> to avoid a flash of the wrong theme.
 */
const modeToggle = document.getElementById("modeToggle");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

function syncThemeToggle() {
  if (!modeToggle) return;
  const dark = document.body.classList.contains("dark");
  modeToggle.textContent = dark ? "LIGHT" : "DARK";
  modeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  modeToggle.setAttribute("aria-pressed", String(dark));
  if (themeColorMeta) themeColorMeta.setAttribute("content", dark ? "#121714" : "#f5f3ee");
}

if (modeToggle) {
  modeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    try {
      window.localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
    } catch {
      // Storage can be unavailable (private mode, blocked storage); the toggle still works for this visit.
    }
    syncThemeToggle();
  });
  syncThemeToggle();
}

const menuToggle = document.getElementById("menuToggle");
const primaryNavigation = document.getElementById("primary-navigation");
if (menuToggle && primaryNavigation) {
  const closeMenu = () => {
    primaryNavigation.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
  };
  menuToggle.addEventListener("click", () => {
    const expanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!expanded));
    menuToggle.setAttribute("aria-label", expanded ? "Open navigation menu" : "Close navigation menu");
    primaryNavigation.classList.toggle("is-open", !expanded);
  });
  primaryNavigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  // Close the open mobile menu on Escape and return focus to the toggle.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && primaryNavigation.classList.contains("is-open")) {
      closeMenu();
      menuToggle.focus();
    }
  });
}

function trackPortfolioEvent(eventName, parameters = {}) {
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, { event_category: "portfolio", ...parameters });
  }
}

document.querySelectorAll('a[href="/contact/"], a[href="/services/"], a[href="/resume/"]').forEach((link) => {
  link.addEventListener("click", () => trackPortfolioEvent("audience_path_click", { path: link.getAttribute("href") }));
});

/*
 * WebMCP (an experimental browser API, behind a flag in Chromium): lets a browser agent move
 * the visitor to a homepage section instead of guessing from the layout. Each section is read
 * from the page, so the tool can only offer sections that exist. Browsers without the API skip
 * this block, and a change in the draft API cannot break the page.
 */
const modelContext = navigator.modelContext;
if (modelContext && typeof modelContext.registerTool === "function") {
  const sections = new Map();
  document.querySelectorAll("main section[id][aria-labelledby]").forEach((section) => {
    const heading = document.getElementById(section.getAttribute("aria-labelledby"));
    if (heading) sections.set(section.id, heading.textContent.trim());
  });
  try {
    modelContext.registerTool({
      name: "navigateToSection",
      description: "Scroll Aviral Goyal's portfolio homepage to one section (for example about, featured-work, how-to-start, faq or home-contact) and return that section's heading.",
      inputSchema: {
        type: "object",
        properties: {
          section: {
            type: "string",
            enum: [...sections.keys()],
            description: "Id of the homepage section to show."
          }
        },
        required: ["section"]
      },
      async execute({ section }) {
        const target = sections.has(section) ? document.getElementById(section) : null;
        if (!target) {
          return { content: [{ type: "text", text: `Unknown section. Available sections: ${[...sections.keys()].join(", ")}.` }] };
        }
        target.scrollIntoView({ block: "start" });
        trackPortfolioEvent("agent_navigate_section", { section });
        return { content: [{ type: "text", text: `Showing "${sections.get(section)}".` }] };
      }
    });
  } catch {
    // The draft API may change shape; the homepage works the same without the tool.
  }
}
