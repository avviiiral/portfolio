# Aviral Goyal — Portfolio

Static portfolio site for Aviral Goyal (full-stack development, AI/ML, data analytics).

**Live site:** https://aviral-goyal.netlify.app/

There is no build step: plain HTML, CSS and a little vanilla JavaScript, deployed on Netlify.

## What's in this repo

| Path | Purpose |
|---|---|
| `index.html`, `assets/js/home.js` | Homepage: audience paths for clients and hiring teams, an About section, "How to start a project" steps with a ways-to-work table, and an FAQ whose Person, WebPage (speakable) and FAQPage structured data repeats the visible text (HowTo markup was removed in December 2026; Google no longer shows HowTo rich results). `home.js` holds the theme toggle, mobile menu, analytics events and an optional WebMCP `navigateToSection` tool |
| `services/index.html` | Freelance services with one collapsed entry per service (problem, best for, deliverables, technology, scope and budget, client inputs, “done when”, proof), typical INR budgets, the Technical Discovery & Scoping Sprint, the Single-Camera Factory Pilot, who you work with (portrait), and billing, NDA and data-handling terms |
| `services/factory-camera-counting/index.html` | Simple-English page for Indian manufacturers: how camera counting works, internet outages, on-premise deployment, data security, what to provide, the single-camera pilot and its acceptance criteria, FAQ and a Hindi summary |
| `resume/index.html` | Recruiter profile: experience timeline, availability, an evidence-linked skills matrix (Confident / Working knowledge / Learning, no percentages), role interests, case studies and resume downloads |
| `resume/<role>/index.html`, `resume/*.pdf`, `resume/resume-print.css` | Three single-column, ATS-friendly resumes (data analyst and Power BI; AI/ML and computer vision; full-stack Python) as printable `noindex` pages and A4 PDFs rendered by `scripts/render_resume_pdfs.py`. The original `Aviral_Goyal_Resume.pdf` stays as it is |
| `projects/*.html` | Case-study pages linked from the project cards: BGLIIN.AI, Personal Wealth Monitoring, AI Data Analyst Agent, VisionCount Multi-Model and the TCS Power BI analysis. Each opens with question headings answered in 40–60 words, then the detail |
| `assets/projects/` | Real, compressed WebP screenshots used on case studies (currently the TCS Power BI report; public market data only) |
| `articles/*.html` | Engineering notes: multi-camera pipelines, auditable calculations, family-scoped access in Django REST Framework, duplicate-safe imports, Indian digit grouping and summed prices in Power BI, and Power BI project costs in India |
| `portfolio-refresh.css`, `editorial.css`, `case-study.css`, `project-gallery.css`, `project-gallery.scss`, `portfolio.js` | Shared layout foundations, editorial design system, case-study styling, responsive project UI gallery and its SCSS source, and the architecture switcher |
| `assets/previews/` | Three self-contained synthetic SVG interface previews for PWMS, BGLIIN.AI and the AI Data Analyst Agent |
| `assets/js/three-d-scene.js`, `assets/js/scene/` | Engineering figure on the homepage and the 3D service page: capability checks and WebGL lifecycle (`three-d-scene.js`), the shared system model (`system-model.js`), the layer legend and scroll state (`layer-inspector.js`), the Three.js renderer (`system-renderer.js`) and drawing leaders (`leader-lines.js`) |
| `assets/css/engineering-scene.css`, `assets/3d-experience-poster*.svg` | Figure layout and drawing palette (`--scene-*` tokens), plus the light and dark static drawings generated from the model by `scripts/render_scene_poster.mjs` |
| `assets/js/page-scene.js`, `assets/js/scene/page-models.js`, `assets/js/scene/page-renderer.js` | Page plates: the live 3D model on every other page (see below). Capability checks and lifecycle (`page-scene.js`), one model per page built from that page's content (`page-models.js`) and the Three.js renderer (`page-renderer.js`) |
| `assets/css/page-scene.css`, `assets/posters/*.svg` | Plate layout, key and palette (`--scene-*` tokens, matching the homepage figure), card depth styles, and the light and dark static drawings generated from the models by `scripts/render_page_posters.mjs` |
| `assets/js/theme-toggle.js`, `assets/js/projects-page.js`, `assets/js/contact-page.js` | Behaviour moved out of the audience pages' HTML: the light/dark toggle (profile, projects, services, articles, contact, privacy), the projects page's preview dialog and filters, and the contact page's copy buttons |
| `assets/js/depth-tilt.js` | Subtle pointer-led depth on cards marked `data-tilt` (mouse only; off with reduced motion) |
| `assets/js/contact-links.js`, `assets/css/contact-links.css` | The one place in script for the email, phone and WhatsApp number. Adds a contact line to every footer, a phone-only floating WhatsApp button with a page-specific prefilled message, the contact and proof click events (email, WhatsApp, LinkedIn, GitHub, resume PDF) and the thank-you page’s `generate_lead`, and the optional booking step on the thank-you page (`BOOKING_URL`, empty until a real booking page exists) |
| `assets/js/scoping-estimate.js` | Optional scoping questionnaire on the contact page: indicative INR range from the published pricing (optional approximate USD), copied into the contact form; hidden without JavaScript |
| `assets/js/enquiry-context.js` | Contact form context: `/contact/?topic=<id>` pre-selects the project type and subject and records the topic in the hidden `enquiry-context` field |
| `assets/js/enquiry-bar.js`, `assets/css/enquiry-bar.css` | Sticky "Discuss a similar project" bar on the case-study pages: shown after the plate, hidden again when the closing call to action is on screen, dismissible for the rest of the visit, and absent without JavaScript |
| `assets/social/*.jpg`, `scripts/render_social_cards.py` | Per-page 1200×630 social preview cards (title plus the page's plate), used by `og:image`/`twitter:image`. Re-render after changing a page title or plate; needs Playwright, see the script header |
| `sitemap/index.html` | HTML site map: every indexable page grouped by topic (the visible topical map) |
| `ai-info/index.html` | Facts about Aviral Goyal for AI assistants, journalists and recruiters: name spelling, roles, services and prices, citable projects and claim boundaries |
| `entitymap.json` | The person, website, topics and projects the site is about, with identifying links. The Person structured data must match it (`check_site.py` enforces this), so change profiles or name variants here first |
| `privacy/index.html` | Privacy notice: enquiries (Netlify Forms), Google Analytics through Tag Manager, browser storage and third-party providers. Update it, and its `Last updated` date, whenever the site starts handling data differently |
| `thank-you.html` | Redirect target after a Netlify Forms submission (`noindex`) |
| `404.html` | Custom "page not found" page (served automatically by Netlify) |
| `_headers` | Netlify security headers, including the Content-Security-Policy |
| `_redirects` | Permanent redirects from legacy `.html` URLs to clean canonical URLs |
| `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt` | Search crawler discovery, clean canonical URL discovery, and an AI-readable summary of services, career interests and project evidence |
| `favicon.svg` | Scalable browser-tab and bookmark icon |
| `profile.jpg`, `profile.webp` | Portrait (WebP is served first, JPG is the fallback) |
| `og-image.jpg` | 1200×630 social-share image for the homepage, site map, AI facts, 404 and thank-you pages (other pages use their own card in `assets/social/`) |
| `Aviral_Goyal_Resume.pdf` | Downloadable resume |
| `docs/` | `portfolio-2026-implementation.md` (December 2026 upgrade record, including the demo licensing decisions), `portfolio-growth-seo-conversion-2026-12-12.md` (hero paths, service details, project facts, analytics events, keyword-to-page map), `owner-input-required.md` (facts and settings still to confirm), `off-site-launch-checklist.md`, `video-production-notes.md` (scripts, costs and how to add a finished video), analytics set-up notes, a private-lead-tracker template and the SEO notes (`seo-aeo-content-and-schema-2026-12.md`: titles, schema, internal-link map, manual actions; `topical-map-and-icp-keywords-2026-12.md`: topical map, ICP keyword research, information-gain and link-weaving notes) |
| `scripts/check_site.py` | Offline checks (broken links, sitemap, meta tags, markup; on the homepage and audience pages: FAQ schema matching the visible text, Person schema matching `entitymap.json`, author and dates in structured data, breadcrumbs, heading ids, speakable selectors, and one `Last updated` date shared by the page, its schema and the sitemap) |

## Preview locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Netlify Forms only work once deployed, so the contact form will not submit locally. Everything else, including the scoping questionnaire, the WhatsApp links and the footer contact line, works on the local server.

## Checks

```bash
python3 scripts/check_site.py
```

After changing `assets/js/scene/system-model.js` or the `--scene-*` colours, regenerate the static drawings with `node scripts/render_scene_poster.mjs`; CI fails if they are stale (`--check`). Likewise, after changing `assets/js/scene/page-models.js` or the tokens in `assets/css/page-scene.css`, run `node scripts/render_page_posters.mjs`; its `--check` also fails when a key's `data-scene-link` does not name a station of its plate. CI also runs `node --check` and a pinned ESLint (`eslint.config.mjs`, via `npx`) on the scene modules.

After editing a role-specific resume page, regenerate its PDF with `python3 scripts/render_resume_pdfs.py` (Playwright; `CHROME_PATH=/usr/bin/google-chrome` uses an installed Chrome). New pages without a plate of their own get a social card through `scripts/render_social_cards.py <id>`, which reuses a related plate's drawing (`POSTER` map).

The checker validates answer-first sections (a question heading followed by a 40–60-word `answer-lead` paragraph), page titles/descriptions/canonicals, social metadata, markup structure, duplicate IDs, image alt text, safe external links, internal links/anchors, referenced homepage assets, the robots.txt sitemap directive, favicon availability, and sitemap consistency. Google Search Console verification token files are excluded from page validation. The same script runs in GitHub Actions on every push and pull request (`.github/workflows/site-checks.yml`). It needs only Python 3.

## Visual direction

The homepage uses a restrained editorial layout: warm neutral surfaces, strong typography, a concise introduction, curated project case studies, and restrained interactions. Project and engineering-note pages share the same visual language. The light theme is the default; the dark theme is an explicit user preference.

## Search, accessibility and performance

- Keep page titles and descriptions specific to each page, and update canonical/social metadata and `sitemap.xml` together when URLs change. Netlify Pretty URLs are used for clean paths; HTML documents should declare the matching extensionless canonical URL.
- Keep `llms.txt` and `llms-full.txt` accurate when services, skills, contact details, project descriptions or public URLs change. The homepage links to the AI-readable index, and Netlify serves both text files with an explicit content type. These files are supplementary discovery aids, not a guarantee of crawling, indexing or AI recommendations.
- Use descriptive case-study content and real screenshots only. Mask any private, financial, client or production details before publishing.
- Preserve keyboard focus visibility, skip navigation, meaningful image alternatives and reduced-motion support.
- The featured-project SVGs are schematic architecture illustrations, not screenshots of a deployed application. Replace or supplement them with approved, redacted product screenshots when available.
- The project UI gallery uses synthetic SVG dashboard concepts. All figures, labels and records are fictional; they do not depict live production, client or account data.
- Check the live site with Lighthouse/PageSpeed Insights and at least one narrow mobile viewport before merging changes. Search ranking depends on external indexing and relevance; metadata improvements do not guarantee rankings.

## Page plates (3D on every page)

Every page except the homepage, the four articles added in December 2026 and the printable resumes carries one "plate" (the factory camera-counting page reuses the BGLIIN.AI illustration): an axonometric model drawn from that page's own content, in the same white-card, hairline and copper-signal language as the homepage figure. Case studies and articles show their real pipeline stages (for example cameras → frame capture → detection → service layer → dashboard), the profile shows the four tool groups, and the services, projects, articles, contact, privacy, 404 and thank-you pages each have their own scene. Shapes are schematic and never encode a metric.

- **HTML first.** Each plate is a `<figure data-page-scene="…">` with a caption, a described static drawing per theme and, where the page has stages, a key. It is complete without JavaScript.
- **Live model.** `page-scene.js` loads the pinned Three.js build only after the page has loaded and gone idle, when the plate nears the viewport, and only without reduced motion, Save-Data, a low-memory device or a WebGL performance caveat. Pulses travel the route, parts move, stations assemble on first view and separate as the page scrolls. The key, or hovering a station, isolates it; on narrow screens the model is shown closer and pans with the scroll or to the chosen station.
- **Budget.** The loop runs only while the plate is visible and the tab is active, touch devices are capped at 30 fps and 1.5× resolution, resolution steps down on slow frames, and a device that still cannot keep up returns to the static drawing.
- **Adding a plate.** Add a model to `page-models.js`, run `node scripts/render_page_posters.mjs`, add the figure markup (copy an existing plate) plus `page-scene.css` and `page-scene.js` to the page, and register the page in the plate list in `scripts/check_site.py`.

## Architecture and technical notes

The homepage includes an architecture explorer and two technical notes. Keep diagrams aligned with implementation; publish performance figures only when reproducible. The feedback section intentionally avoids fabricated testimonials; add client comments only with permission.

## Adding a project

1. Add a card to `index.html` inside the right group (`Featured work` or `More projects & experiments`) and set `data-category` to any of `fullstack`, `ai`, `data` (space-separated) so the filter buttons work.
2. For a case study, copy an existing file in `projects/`, update its title, description, canonical URL, Open Graph tags, TechArticle and BreadcrumbList, add the URL to `sitemap.xml` and a `.html` → clean-URL line to `_redirects`, register its plate in `scripts/check_site.py`, and add a card to `scripts/render_social_cards.py`. Then list it under its topic in `sitemap/index.html` and `entitymap.json`, and link to it from the matching service card and from at least one related case study or article. Put each question heading's 40–60-word answer in a `<p class="answer-lead">` directly under it.
3. Run `python3 scripts/check_site.py`.

## Videos

No walkthrough video exists yet. `docs/video-production-notes.md` holds the scripts, the priced approval request and the markup to add once a real MP4, poster and captions are in `assets/videos/` and `assets/video-thumbnails/`. Add `VideoObject` structured data only then, with the real upload date.

## Content policy

Only publish results you can back up. Case studies describe scope and design; add accuracy, throughput or business figures only when they come from a reproducible benchmark, and never publish testimonials, client logos or conversion numbers that are not real. Use dummy data in screenshots of anything financial or confidential.

## Deploying

Push to `main`; Netlify publishes the repository root. Check pull requests in a Netlify deploy preview before merging, especially after changing `_headers`.
