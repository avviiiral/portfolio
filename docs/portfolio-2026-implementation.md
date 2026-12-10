# Portfolio upgrade, December 2026 — implementation record

Branch `feat/portfolio-proof-video-2026-12-10`, started from `main` at `0f14b4a387dc1a5a600ff458f268eeec7dd80ad4`. Static HTML, CSS and vanilla JavaScript are kept; no framework or runtime dependency was added.

Sources used for every fact: `Aviral_Goyal_Resume.pdf`, the existing case studies, and the public repositories `bgliin.ai`, `visioncount-multi-model`, `Personal_Wealth_Monitoring_System` (commit `acb2895`, 18 November 2026) and `TCS-Stock-Market-Analysis-PowerBI` (commit `ebea265`). Anything that could not be checked is listed in `owner-input-required.md`.

## Phase 1 — skills

- Ponytail and frontend-design were already available as plugins and were used. The `/plugin` slash commands do not exist in the session that did this work, so nothing was installed twice.
- SuperCMO skills v0.1.27 were installed with `npx --yes @supercmo/skills@0.1.27 --claude` after reading the installer: 23 skills in `~/.claude/skills` and the MCP server registered. `uv` was present. The server started and answered; `setup_status` reported no provider key, so generation is blocked (see Phase 5).

## Phase 3 — recruiter proof

- `/resume/`: experience timeline (both management-trainee roles with dates and responsibilities from the PDF, the B.E. and certifications), an availability panel (location, IST, open to full-time and freelance, remote, current role, last updated), an evidence-linked skills matrix with three levels and a written rule for each, and a "Choose the resume for the role" section.
- Three single-column, ATS-friendly resumes, each an HTML page (`noindex`) and an A4 PDF rendered with Playwright by `scripts/render_resume_pdfs.py`: `resume/data-analyst-power-bi/`, `resume/ai-ml-computer-vision/`, `resume/full-stack-python/`. The original `Aviral_Goyal_Resume.pdf` is untouched.
- No percentage skill bars existed in the HTML; their unused CSS (`.skill-pct`, `.skill-bar`, `.skill-fill*`) was deleted from `portfolio-refresh.css`.
- PWMS case study: "How did I verify the AI-assisted code?" with checks taken from the repository (permission tests, the database constraint test, the reliability plan, the duplicate review step). Not added to other projects: no comparable evidence (tests, review records) exists in their repositories.

## Phase 4 — contact and client conversion

- `assets/js/contact-links.js` is the single place in script for the email, phone and WhatsApp number. Loaded on every page, it adds a contact line to the footer, a phone-only floating WhatsApp button (skipped where a page already has a sticky enquiry bar, the contact form or the booking step), page-specific prefilled WhatsApp messages and `whatsapp_click` analytics events. Styles: `assets/css/contact-links.css`.
- Response-time promise: not published (needs confirmation).
- Services page: portrait reused from `profile.webp` (4:5 crop, no new image), "Technical Discovery & Scoping Sprint", "Single-Camera Factory Pilot", and "How do payments, NDAs and data handling work?". No fixed sprint or pilot price, GSTIN or Razorpay link was invented.
- `thank-you.html`: a booking step ("Want to skip the back-and-forth? Book a 20-minute discussion.") that stays hidden until `BOOKING_URL` in `contact-links.js` holds a real link. No booking URL was found.
- Contact topics `discovery` and `factory` added to `assets/js/enquiry-context.js`.

## Phase 5 — AI video

Not generated: no provider credentials, and paid generation needs approval. Scripts, shot plan, prompt drafts, a priced approval table and the exact activation steps are in `video-production-notes.md`. No video file, thumbnail, caption or `VideoObject` was added, and no page mentions a video.

## Phase 6 — case-study proof

- TCS Power BI: a visual-by-visual table read from the `.pbix` report layout (averages on the overview, sums on the trend and table pages, no named measures), the recomputed figures behind each claim, and clearly labelled proposed measures for version 2.
- BGLIIN.AI and VisionCount: model cards with "Not published" and "Not measured" wherever the repository has no figure. No accuracy, FPS or latency was invented.

## Phase 7 — factory camera-counting page

`/services/factory-camera-counting/`: simple-English page for Indian manufacturers covering the problem, the camera-to-dashboard flow, detection and counting, internet outages, on-premise deployment, data security, what the customer provides, the single-camera pilot and how success is judged, five FAQs (schema generated from the visible text), a Hindi summary and WhatsApp calls to action. Data-handling statements are limited to what the BGLIIN.AI code supports (frames processed in memory, no video written, no cloud dependency); see the Ultralytics note in `owner-input-required.md`. No video is embedded because none exists. Added to the sitemap, HTML site map, `_redirects`, `entitymap.json`, `llms.txt`, `llms-full.txt`, the checker's plate and answer-page lists, internal links, and a new social card.

## Phase 8 — interactive demos

### A. Browser YOLO object-counting demo — not published

- Ultralytics YOLOv8 code and its official weights are licensed under AGPL-3.0 (or a paid Ultralytics Enterprise licence). An ONNX export of those weights served from a public page is a distribution of AGPL-covered material, which brings source-availability obligations that need your decision, not mine.
- The BGLIIN.AI weights are not public and were trained for a workplace; they must not be redistributed without permission.
- Safe routes, for you to choose: (1) a separate public repository for the demo, licensed AGPL-3.0 as a whole and linked from the portfolio rather than embedded; or (2) a detector with a permissive licence (check the current licence of candidates such as YOLOX or RT-DETR, both published under Apache-2.0 at the time of writing) running in ONNX Runtime Web (MIT) inside a Web Worker, with sample video you recorded yourself.
- The portfolio's CSP would need `'wasm-unsafe-eval'` in `script-src` and `worker-src 'self'`; the model must load only after the visitor presses start.

### B. Angular dashboard demo — not published

`Live-PLC-Dashboard` already has dashboard fixtures (`frontend/src/testing/dashboard-fixtures.ts`), so a read-only static demo is technically feasible: a demo build configuration with an HTTP interceptor that returns the fixtures and a guard that skips login, built with `--base-href /demos/plc-dashboard/`. That work belongs in the `Live-PLC-Dashboard` repository, and the interface was built for a plant, so it needs the employer's permission and a check that the fixtures contain no plant identifiers before anything is published here.

### C. Scoping questionnaire — implemented

On `/contact/`, hidden without JavaScript: seven questions, an indicative INR range taken from the published pricing table (with an optional approximate USD figure at a fixed, dated rate), a "not a quote" note, and a button that copies the answers into the Netlify contact form (`enquiry-context` = `scoping-estimate`). Nothing is sent until the visitor submits the form, so the privacy notice did not change. Script: `assets/js/scoping-estimate.js`.

## Phase 9 — articles

Written from the source code and data, with excerpts from the owner's own repositories:

1. `/articles/django-rest-framework-family-scoped-access`
2. `/articles/duplicate-safe-data-imports` (includes the date-correction path and a real limitation: decimal formatting changes the fingerprint)
3. `/articles/power-bi-indian-digit-grouping-and-summed-prices` (topics 3 and 4 combined; every number recomputed from the CSVs)
4. `/articles/power-bi-project-cost-india` (from the published price range)

A separate "locale-aware Power Query" article was not written: the query steps are inside the `.pbix` data model and could not be extracted here.

## Phase 10 — trust

No testimonials, ratings, logos or reviews were written. The off-site checklist explains how to collect permission-approved LinkedIn recommendations.

## Phase 11 — search and machine-readable files

`robots.txt` already allows every crawler. Updated only where site facts changed: `sitemap.xml`, `sitemap/index.html`, `entitymap.json` topic pages, `llms.txt`, `llms-full.txt` and the limits on `/ai-info/` (employers and certifications are now published on the recruiter profile). No new AI-specific files, no `VideoObject`, no new `sameAs` profiles.

## Phase 12 — accessibility, performance, responsiveness

Checked with Playwright and axe-core 4 on 19 pages at 1440, 820 and 390 pixels in light and dark themes (114 page views): no horizontal overflow, no console errors, no broken images. Issues introduced by this work were fixed (WhatsApp button contrast on case-study pages, scrollable code blocks made focusable, questionnaire checkbox sizing). Pre-existing axe findings left unchanged: homepage table `aria-required-children`, contrast of `.aside-kicker` and `.error-route` and a label/name mismatch on the thank-you and 404 pages, and scrollable `.architecture-case` and `.page-figure-keys` regions on case studies on phones. The 3D plates, their static fallbacks and loading rules are unchanged; nothing new loads automatically.

## Phase 14 — validation

See the commit message and the final report for the exact commands and results.
