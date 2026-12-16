/**
 * Optional scoping questionnaire on the contact page.
 *
 * Shows the typical budget published on /services/#pricing for the chosen category (an indicative
 * range, not a quote) and copies the answers into the Netlify contact form. Nothing is sent or
 * stored here: the visitor still reviews and submits the contact form. Without JavaScript the
 * questionnaire stays hidden and the contact form works as before.
 */

// Same ranges as the services pricing table; null means the published range is open at that end.
// Keep both in step when prices change.
const CATEGORIES = {
  fix: { label: "Fix or feature for an existing app", min: null, max: 25000, type: "Bug fix or feature improvement" },
  website: { label: "Business website", min: 10000, max: 25000, type: "Website or web application" },
  dashboard: { label: "Power BI dashboard", min: 10000, max: 50000, type: "Data analytics or Power BI" },
  cv: { label: "Computer vision proof of concept", min: 25000, max: 50000, type: "Computer vision or production monitoring" },
  "3d": { label: "3D or scroll-led page", min: 25000, max: 50000, type: "3D or interactive web experience" },
  app: { label: "Full-stack web application", min: 50000, max: null, type: "Website or web application" },
  multicam: { label: "Multi-camera monitoring system", min: 50000, max: null, type: "Computer vision or production monitoring" },
  unsure: { label: "Not sure yet", min: null, max: null, type: "Other / not sure yet" }
};
// shortcut: fixed reference rate (checked 10 December 2026), not live; update it every few months or drop the US dollar option.
const INR_PER_USD = 93;
const RATE_NOTE = "at about ₹93 per US dollar (December 2026)";

const inr = (value) => `₹${value.toLocaleString("en-IN")}`;
const usd = (value) => `US$${(Math.round(value / INR_PER_USD / 10) * 10).toLocaleString("en-US")}`;

function rangeText({ min, max }, withUsd) {
  const money = (value) => (withUsd ? `${inr(value)} (${usd(value)})` : inr(value));
  if (min !== null && max !== null) return `${money(min)} to ${money(max)}`;
  if (max !== null) return `up to ${money(max)}`;
  if (min !== null) return `${money(min)} and above`;
  return "";
}

const details = document.querySelector("[data-scoping]");
const scopingForm = document.querySelector("[data-scoping-form]");
const contactForm = document.querySelector("form[name='contact']");

if (details && scopingForm && contactForm) {
  const result = scopingForm.querySelector("[data-scoping-result]");
  const range = scopingForm.querySelector("[data-scoping-range]");
  const detail = scopingForm.querySelector("[data-scoping-detail]");
  let summary = "";
  details.hidden = false;

  scopingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const answers = new FormData(scopingForm);
    const category = CATEGORIES[answers.get("category")];
    if (!category) return;
    const withUsd = answers.get("currency") === "USD";
    const text = rangeText(category, withUsd);
    range.textContent = text
      ? `${category.label}: indicative range ${text}.`
      : "No typical range for this yet: a Technical Discovery & Scoping Sprint will give you a written scope and estimate.";
    const notes = ["This is an indicative estimate from the published typical budgets, not a contractual quote. The final price is agreed in writing after scoping."];
    if (withUsd && text) notes.push(`US dollar amounts are approximate, ${RATE_NOTE}; invoices are issued in rupees.`);
    if (answers.getAll("integrations").length > 1) notes.push("Several integrations usually put a project towards the upper end of its range.");
    detail.textContent = notes.join(" ");
    summary = [
      `Project category: ${category.label}`,
      answers.get("problem") && `Main problem: ${answers.get("problem")}`,
      answers.get("features") && `Expected features: ${answers.get("features")}`,
      `Integrations: ${answers.getAll("integrations").join(", ") || "none listed"}`,
      `Timeline: ${answers.get("timeline") || "flexible"}`,
      `Deployment: ${answers.get("deployment") || "not sure"}`,
      `Budget: ${answers.get("budget") || "prefer to discuss"}`,
      text && `Indicative range shown: ${rangeText(category, false)}`
    ].filter(Boolean).join("\n");
    result.hidden = false;
    if (typeof window.gtag === "function") window.gtag("event", "scoping_estimate", { event_category: "contact", category: answers.get("category") });
  });

  scopingForm.querySelector("[data-scoping-apply]")?.addEventListener("click", () => {
    const answers = new FormData(scopingForm);
    const category = CATEGORIES[answers.get("category")];
    if (!category || !summary) return;
    const set = (selector, value) => {
      const field = contactForm.querySelector(selector);
      if (field && value) field.value = value;
    };
    set("#project-type", category.type);
    set("#project-budget", answers.get("budget"));
    set("#project-timeline", answers.get("timeline"));
    set("#contact-subject", `Indicative estimate: ${category.label}`);
    set("input[name='enquiry-context']", "scoping-estimate");
    const message = contactForm.querySelector("#contact-message");
    if (message) message.value = message.value.trim() ? `${message.value.trim()}\n\n${summary}` : summary;
    contactForm.querySelector("#contact-name")?.focus();
  });
}
