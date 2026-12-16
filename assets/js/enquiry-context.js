/**
 * Enquiry context for the contact form.
 *
 * Calls to action elsewhere on the site link to /contact/?topic=<id>. When a known topic
 * arrives, the form starts from it: the project type is pre-selected, a subject is suggested
 * (both only if still empty, and both editable), a short note says what was carried over, and
 * the hidden "enquiry-context" field records the topic so each Netlify submission shows which
 * page started the conversation. Only topics listed below are accepted; nothing from the URL
 * is ever written into the page as text.
 */
const TOPICS = {
  bgliin: { type: "Computer vision or production monitoring", subject: "A project like BGLIIN.AI (industrial computer vision)", note: "the BGLIIN.AI case study" },
  pwms: { type: "Website or web application", subject: "An application like the Personal Wealth Monitoring System", note: "the Personal Wealth Monitoring case study" },
  analyst: { type: "AI, data or automation", subject: "A project like the AI Data Analyst Agent", note: "the AI Data Analyst Agent case study" },
  visioncount: { type: "Computer vision or production monitoring", subject: "A camera counting system like VisionCount", note: "the VisionCount case study" },
  tcs: { type: "Data analytics or Power BI", subject: "A Power BI report like the TCS stock analysis", note: "the TCS Power BI case study" },
  multicam: { type: "Computer vision or production monitoring", subject: "A multi-camera monitoring pipeline", note: "the multi-camera monitoring article" },
  audit: { type: "Data analytics or Power BI", subject: "Auditable reporting or portfolio calculations", note: "the auditable calculations article" },
  web: { type: "Website or web application", subject: "A website or web application", note: "websites and full-stack applications" },
  dashboards: { type: "Data analytics or Power BI", subject: "An analytics or Power BI dashboard", note: "analytics and Power BI dashboards" },
  ai: { type: "AI, data or automation", subject: "An AI or automation workflow", note: "applied AI and workflow automation" },
  vision: { type: "Computer vision or production monitoring", subject: "A computer vision or camera-counting project", note: "computer vision services" },
  "3d": { type: "3D or interactive web experience", subject: "A 3D or interactive web experience", note: "3D and interactive web experiences" },
  discovery: { type: "Other / not sure yet", subject: "A Technical Discovery & Scoping Sprint", note: "the discovery and scoping sprint" },
  factory: { type: "Computer vision or production monitoring", subject: "A Single-Camera Factory Pilot", note: "the factory camera-counting page" }
};

const form = document.querySelector("form[name='contact']");
const topicId = new URLSearchParams(window.location.search).get("topic");
const topic = topicId && Object.prototype.hasOwnProperty.call(TOPICS, topicId) ? TOPICS[topicId] : null;

if (form && topic) {
  const type = form.querySelector("#project-type");
  const subject = form.querySelector("#contact-subject");
  const context = form.querySelector("input[name='enquiry-context']");
  const note = form.querySelector("[data-enquiry-note]");

  if (type && !type.value && [...type.options].some((option) => option.value === topic.type || option.text === topic.type)) {
    type.value = topic.type;
  }
  if (subject && !subject.value) subject.value = topic.subject;
  if (context) context.value = topicId;
  const noteTopic = note?.querySelector("[data-enquiry-topic]");
  if (note && noteTopic) {
    noteTopic.textContent = topic.note;
    note.hidden = false;
  }
  if (typeof window.gtag === "function") {
    window.gtag("event", "enquiry_context", { event_category: "portfolio", topic: topicId });
  }
}
