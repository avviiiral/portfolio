# Owner input required

Facts, prices, URLs and policies that could not be verified from the repository, the PDF resume or the public source repositories. None of them is shown on the site as a placeholder: each item is either left out or worded so it stays true until you decide.

## Urgent: security review of another repository

- A security problem was found in one of the public source repositories read during the audit. Details were reported privately in the implementation summary, not in this public repository. Fix it before pinning that repository or linking it more prominently.

## Recruiter profile

| Item | Where it would go | Status |
|---|---|---|
| Notice period or available-from date | `/resume/#availability` | Not shown; the page asks recruiters to email |
| On-site or hybrid preference, and willingness to relocate | `/resume/#availability` | Not shown |
| Whether the 10-camera initiatives in the two roles are the BGLIIN.AI project, and whether each employer allows it to be named | `/resume/#experience`, case study | The page links them loosely ("the camera-monitoring work is described in the BGLIIN.AI case study"); confirm or remove |
| Skills matrix levels (Confident / Working knowledge / Learning) | `/resume/` skills matrix | Set from the evidence rule written on the page; adjust if you disagree |
| Measured figures for "reducing manual reporting effort" (PDF resume) | Resume pages | Kept unquantified, as in the PDF |

## Services and billing

| Item | Status |
|---|---|
| Response-time promise ("Replies within four working hours, Monday to Saturday, IST") | **Not published.** Publish only once you can keep it every week |
| Technical Discovery & Scoping Sprint fee, and how long the credit against the build stays valid | Page says the fee is "confirmed in writing before the sprint starts" and is credited if the build goes ahead |
| Single-Camera Factory Pilot: standard duration, price, whether site visits are included and travel terms | Page says "a fixed number of production days, written into the pilot agreement" |
| GST registration status and GSTIN | Not stated; the page asks clients who need a GST invoice to say so. Add the GSTIN only when registered |
| Payment methods | Page says UPI or bank transfer against an invoice; confirm this is true |
| Razorpay payment links | Not configured; nothing published |
| Advance and milestone percentages | Not published; the page says they are set in the written scope |
| Data retention wording ("deleted or returned when it ends, unless the scope says otherwise") | Published as a commitment; confirm you will keep it |
| Remote access wording ("set up only if you ask, behind a login") on the factory page | Published as a commitment; confirm |
| **Ultralytics usage analytics** | The factory page says counting sends nothing to an outside server. The Ultralytics library can send anonymous usage events unless disabled. For every deployment run `yolo settings sync=False` (or set `sync: False` in its settings file) so the statement stays true |
| Hardware wording (Windows PC, NVIDIA GPU, 16 GB memory) | Taken from the BGLIIN.AI README's recommended system; confirm for new pilots |

## Booking after the contact form

- No Cal.com or other public booking URL was found, so the booking step on `thank-you.html` stays hidden.
- To turn it on: set `BOOKING_URL` in `assets/js/contact-links.js` to your real booking page (for example `https://cal.com/<your-handle>/20min`), then add Cal.com to the third-party services list in `privacy/index.html` and update its `Last updated` date, `dateModified` and the sitemap `lastmod` together.

## Scoping questionnaire

- The optional USD display uses a fixed rate of ₹93 per US dollar, checked on 10 December 2026 (`assets/js/scoping-estimate.js`). Update it every few months or remove the option.
- The INR ranges mirror the pricing table on `/services/`. Change both together.

## Case studies and model cards

| Item | Status |
|---|---|
| BGLIIN.AI training data: image source, number of images and labels, classes, YOLOv8 size variant | Model card says "Not published" |
| Any measured precision, recall, mAP, count accuracy against a manual tally, latency or FPS, with the hardware used | Model cards say "Not measured" |
| AI-assistance statement on the PWMS case study ("Parts of PWMS were written with AI coding assistants") | Based on your brief and your described workflow; confirm the wording |
| Performance checks for the AI-assisted work | Not claimed: no published latency or query-count baseline was found in the repository |

## Added on 12 December 2026

| Item | Status |
|---|---|
| **AI Data Analyst Agent wording** | The linked repository (`AI-Data-Analyst-Agent_v1`, one commit, June 2026) has no language model: questions are matched by keywords and RapidFuzz, and summaries come from fixed templates. Every page, both role resumes, `llms.txt`, `llms-full.txt` and the illustration now say so. If a newer version with an LLM exists, publish its code first, then restore the claim with a link to it |
| BGLIIN.AI and employer permission | Confirm the employer allows the BGLIIN.AI repository to stay public and to be described on this site. The reason was given privately in the summary of 12 December 2026; it overlaps the recruiter-profile question above |
| PLC signals in the BGLIIN.AI architecture | The brief asked for "IP cameras / PLC signals" as the first stage. The BGLIIN.AI repository reads cameras only, so PLC signals were not added to that case study. The Live PLC Dashboard needs permission before it is described (see Demos) |
| Contact form: new fields | `company` and `project-stage` were added. After the next deploy, send a test enquiry and check that both appear in Netlify Forms and in the notification email |
| GA4 key event | Mark `generate_lead` as a key event and add triggers for the new click events (see `portfolio-analytics-and-leads.md`) |
| Prices for services without a published range | Django backend, Angular frontend, AI/ML prototypes and Python automation say "priced in the written scope". Add a range to the pricing table only when you are happy to quote it |
| Testimonials block | Not on the site. When three permission-approved testimonials exist, add a section to the homepage and services page with each person's name, role, company (if they agree) and a link to the original, such as their LinkedIn recommendation. Add no `Review` or `AggregateRating` structured data |

## Videos

- Approve the provider, model, resolution and budget in `docs/video-production-notes.md` (recommended: Seedance 2.0 Fast at 1080p plus ElevenLabs, about $170 with retakes), or supply your own keys.

## Demos

- **Browser YOLO demo:** needs your decision on licensing (see `docs/portfolio-2026-implementation.md`, Phase 8). Nothing was published.
- **Angular dashboard demo:** needs permission to publish the Live PLC Dashboard interface (built for a plant) and a demo build configuration in that repository.

## Trust

- There are no published testimonials, and none were written. The site keeps them out until at least three genuine, permission-approved testimonials exist. See the LinkedIn recommendations section of `docs/off-site-launch-checklist.md`.

## Articles not written

- **"Locale-aware Power Query transformations"** as a separate first-hand article: the Power Query steps live inside the `.pbix` data model, which could not be extracted here (an attempt to install a `.pbix` extraction library was blocked by an automatic safety check). The verifiable parts (Indian digit grouping in the source files, the Pandas behaviour) were folded into the Power BI data article. If you export the query steps from Power BI Desktop (Transform Data → Advanced Editor), a dedicated article can follow.
