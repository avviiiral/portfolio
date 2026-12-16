/**
 * Site-wide contact details: the one place the public email, phone and WhatsApp number live in script.
 *
 * Every page loads this module. It adds a contact line to the page footer, a floating WhatsApp
 * button on phones (not on pages that already have a sticky enquiry bar or the contact form),
 * and, on the thank-you page, a booking link when BOOKING_URL is set. WhatsApp messages are
 * prefilled with the page's context. Without JavaScript the footers still link to /contact/.
 * It also sends the site's contact and proof analytics events (email, WhatsApp, LinkedIn, GitHub,
 * resume PDF) and the thank-you page's lead event; see docs/portfolio-analytics-and-leads.md.
 */
const CONTACT = {
  email: "aviralgoyal739@gmail.com",
  phone: "+91 73999-99508",
  whatsapp: "917399999508"
};

// Cal.com (or similar) booking page shown after a contact form submission. Leave empty until a
// real, public booking link exists: an empty value keeps the booking step hidden.
const BOOKING_URL = "";

// First matching path prefix wins; "/" only matches the homepage.
const MESSAGES = [
  ["/services/factory-camera-counting", "Hi Aviral, I am interested in your factory camera-counting solution."],
  ["/projects/bgliin-ai", "Hi Aviral, I read the BGLIIN.AI case study and would like to discuss a camera-counting project."],
  ["/projects/visioncount-multi-model", "Hi Aviral, I read the VisionCount case study and would like to discuss a camera-counting project."],
  ["/projects/tcs-power-bi-stock-analysis", "Hi Aviral, I would like to discuss a Power BI project."],
  ["/articles/power-bi", "Hi Aviral, I would like to discuss a Power BI project."],
  ["/projects/personal-wealth-monitoring", "Hi Aviral, I would like to discuss a web application project."],
  ["/articles/django", "Hi Aviral, I would like to discuss a web application project."],
  ["/articles/duplicate-safe", "Hi Aviral, I would like to discuss a data import or web application project."],
  ["/projects/ai-data-analyst-agent", "Hi Aviral, I would like to discuss an AI or data automation project."],
  ["/resume", "Hi Aviral, I saw your recruiter profile and would like to discuss a role."],
  ["/services", "Hi Aviral, I would like to discuss a project from your services page."]
];
const DEFAULT_MESSAGE = "Hi Aviral, I visited your portfolio and would like to discuss an opportunity.";

const path = window.location.pathname;
const match = path === "/" ? null : MESSAGES.find(([prefix]) => path.startsWith(prefix));
const whatsappUrl = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(match ? match[1] : DEFAULT_MESSAGE)}`;

const WHATSAPP_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.9A11.82 11.82 0 0 0 12.05 0Zm0 21.79a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.27c0-5.45 4.44-9.88 9.89-9.88a9.88 9.88 0 0 1 9.88 9.89c0 5.45-4.44 9.89-9.89 9.89Zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.42.25-.69.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35Z"/></svg>';

function link(href, text, external) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.textContent = text;
  if (external) {
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
  }
  return anchor;
}

// One click listener for every page: which way did the visitor choose to get in touch or check the work?
// Parameters name the link type and where it sits, never anything the visitor typed.
const CLICK_EVENTS = [
  [(link) => link.protocol === "mailto:", "email_click"],
  [(link) => link.hostname === "wa.me", "whatsapp_click"],
  [(link) => /(^|\.)linkedin\.com$/.test(link.hostname), "linkedin_click"],
  [(link) => link.hostname === "github.com", "github_click"],
  [(link) => link.origin === window.location.origin && link.pathname.endsWith(".pdf"), "resume_download"]
];

function track(name, parameters) {
  if (typeof window.gtag === "function") window.gtag("event", name, { event_category: "contact", ...parameters });
}

document.addEventListener("click", (event) => {
  // An <a> exposes protocol, hostname, origin and pathname itself, so no URL parsing is needed.
  const anchor = event.target.closest?.("a[href]");
  if (!anchor) return;
  const match = CLICK_EVENTS.find(([test]) => test(anchor));
  if (!match) return;
  const placement = anchor.classList.contains("whatsapp-fab") ? "floating" : anchor.closest(".site-contact") ? "footer" : "page";
  track(match[1], match[1] === "resume_download" ? { placement, file: anchor.pathname.split("/").pop() } : { placement });
});

// The contact form redirects here after Netlify accepts a submission: count it once as a lead.
if (/^\/thank-you(\.html)?$/.test(path)) track("generate_lead", { form: "contact" });

function render() {
  const footer = document.querySelector(".audience-footer-inner, .home-footer-inner, main > footer, .site-footer");
  if (footer && !footer.querySelector(".site-contact")) {
    const line = document.createElement("p");
    line.className = "site-contact";
    const whatsapp = link(whatsappUrl, "WhatsApp", true);
    whatsapp.setAttribute("aria-label", "WhatsApp (opens in a new tab)");
    line.append(link(`mailto:${CONTACT.email}`, CONTACT.email), link(`tel:+${CONTACT.whatsapp}`, CONTACT.phone), whatsapp);
    footer.append(line);
  }

  const hasOwnCta = document.querySelector("[data-enquiry-bar], form[name='contact'], [data-booking]");
  if (!hasOwnCta) {
    const fab = link(whatsappUrl, "", true);
    fab.className = "whatsapp-fab";
    fab.setAttribute("aria-label", "Message Aviral on WhatsApp (opens in a new tab)");
    fab.innerHTML = `${WHATSAPP_ICON}<span>WhatsApp</span>`;
    document.body.append(fab);
  }

  const booking = document.querySelector("[data-booking]");
  const bookingLink = booking?.querySelector("[data-booking-link]");
  if (BOOKING_URL && booking && bookingLink) {
    bookingLink.href = BOOKING_URL;
    booking.hidden = false;
  }
}

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = "/assets/css/contact-links.css";
stylesheet.addEventListener("load", render, { once: true });
stylesheet.addEventListener("error", render, { once: true });
document.head.append(stylesheet);
