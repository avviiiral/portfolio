# Portfolio growth, SEO and conversion pass — 12 December 2026

Branch `feature/portfolio-growth-seo-conversion-2026-12-12`, started from `main` at `8bb0d684136616f0f67921b96031e2b3635b15a9`. Not merged, not deployed. Static HTML, CSS and vanilla JavaScript are kept; no dependency was added.

Most of the brief was already in place from the passes of 10 and 12 December (question-led copy, INR pricing, schema graph, role resumes, skills matrix, model cards, sitemap, entity map). This pass fills the gaps found in the audit and corrects one inaccurate claim. Sources: the five project repositories (read on 12 December 2026, including their commit history) and the existing pages.

## What changed

| Area | Change |
|---|---|
| Homepage hero | Positioning line “Building intelligent software, AI systems and data-driven applications”, supporting copy naming Python, Django, Angular, ML, computer vision and Power BI, and two labelled paths: **For businesses** (Hire me for a project, Explore freelance services) and **For recruiters** (View professional profile, Download resume). The keyword H1 from the earlier pass is unchanged |
| Services | “What does each service include?”: eight collapsed entries (full-stack apps, Django backend, Angular frontend, Power BI, AI/ML prototypes, computer vision, Python automation, manufacturing monitoring), each with problem, best for, deliverables, technology, scope and budget, client inputs, “done when” and proof, plus an enquiry link. Budgets come only from the published pricing table; services without a range say so |
| Contact form | Added Company (optional) and “New project or existing application?”; the email label asks for a work or business email; new project type “Computer vision or production monitoring”, pre-selected from BGLIIN.AI, VisionCount, multi-camera, factory and the new `vision` topic. Privacy notice lists the new fields |
| Recruiter profile | Concrete professional summary; skills matrix gains a “Where it was used” column separating work (not published), public code and practice notebooks. DAX is now marked as used at work, as the data-analyst resume already states |
| Role resumes | Every project lists its GitHub repository; a new “Engineering notes” section links the relevant articles. PDFs re-rendered (still two pages each). Long URLs now wrap on phones |
| Case studies | A “Project facts” table on all five: type, role (from commit history), testing and validation, verified outcomes (“Not measured” where none exist), demo and code |
| AI Data Analyst Agent | Rewritten from its repository. The site said it adds optional AI-written explanations; the linked code has no language model (keyword rules, RapidFuzz column matching, Pandas, fixed templates). Corrected on the case study, homepage, projects page and FAQ (schema too), services, recruiter profile, both role resumes, site map, `/ai-info/`, `llms.txt`, `llms-full.txt`, the illustration, the plate model and the social card. The page now has a breadcrumb, byline, dates and `TechArticle` markup like the other case studies |
| Hub headings | Projects H1: “Full-stack, AI/ML and Power BI projects built around real problems.” Articles H1: “Engineering notes on computer vision, Django and Power BI.” |
| Analytics | One delegated click listener in `contact-links.js`: `email_click`, `whatsapp_click` (now also on the static WhatsApp buttons of the factory and contact pages), `linkedin_click`, `github_click`, `resume_download`, and `generate_lead` on the thank-you page. Each click is sent once; the old per-button WhatsApp listeners were removed. The analytics guide listed two events the site no longer sends; it is corrected |
| Caching | `audience-pages.css` and `home-index.css` links carry `?v=20261212` so returning visitors get the new styles |

Dates: every page whose content changed shows “Last updated 12 December 2026”, with matching `dateModified` and sitemap `lastmod`.

## Keyword intent by page

One primary intent per page; secondary topics only where the page already has the evidence. No new landing pages were created: each keyword below already has a page that proves it, and thin pages for the rest would compete with them.

| Page | Primary intent | Secondary topics |
|---|---|---|
| `/` | Aviral Goyal, full-stack developer and AI/ML engineer in India | Full stack Python developer, AI ML engineer, computer vision engineer, Power BI developer |
| `/services/` | Hire a freelance Python and Django developer in India | Django REST Framework developer, custom web application development, Angular web application developer, Power BI dashboard development, computer vision development services, AI automation developer, Python workflow automation |
| `/services/factory-camera-counting/` | Camera-based production counting for factories | AI-powered production monitoring, industrial computer vision, real-time object counting, manufacturing dashboard development |
| `/resume/` | Full stack Python developer / Python Django developer (recruiter) | Machine learning engineer, computer vision engineer, Power BI developer, data analyst, Python data analyst, SQL developer |
| `/projects/` | Full-stack, AI/ML and Power BI case studies | Portfolio of Django, YOLOv8 and Power BI projects |
| `/projects/bgliin-ai` | Multi-camera YOLOv8 production monitoring | YOLOv8 object detection developer, real-time object counting, Python Django analytics platform |
| `/projects/visioncount-multi-model` | YOLOv8 counting with one model per camera | OpenCV developer, YOLOv8 developer |
| `/projects/personal-wealth-monitoring` | Django REST Framework and Angular application | Python Django developer, Angular developer |
| `/projects/tcs-power-bi-stock-analysis` | Power BI stock market dashboard | Power BI developer, Python data analyst |
| `/projects/ai-data-analyst-agent` | Streamlit app for profiling CSV and Excel data | Pandas data exploration. Not targeted at “AI agent” searches: the code has no language model |
| `/articles/multi-camera-monitoring` | How to design a multi-camera YOLOv8 pipeline | RTSP capture, line-crossing counts |
| `/articles/django-rest-framework-family-scoped-access` | Django REST Framework object-level permissions | Multi-tenant data scoping |
| `/articles/duplicate-safe-data-imports` | Duplicate-safe CSV and Excel imports in Django | Data validation |
| `/articles/power-bi-project-cost-india` | Power BI dashboard cost in India | Freelance Power BI pricing |
| `/articles/power-bi-indian-digit-grouping-and-summed-prices` | Indian number format (lakh, crore) in Power BI | Aggregation errors in trend charts |
| `/articles/auditable-portfolio-calculations` | Auditable financial calculations | Reconciliation checks |
| `/contact/` | Contact Aviral Goyal | Hire for a project, recruiter contact |

Not targeted, and why: **PLC monitoring dashboard** (the Live PLC Dashboard is not described on the site until the employer agrees; BGLIIN.AI reads cameras only) and **AI data analyst agent** as an AI-agent claim (see above).

## Checks run

| Check | Result |
|---|---|
| `python3 scripts/check_site.py` | OK, 27 pages |
| `node --check` on `assets/js/*.js`, `assets/js/scene/*.js`, `scripts/*.mjs` | Pass |
| `npx eslint@10.16.0` (CI command) | Pass, after removing a `URL` dependency the first draft introduced |
| `render_scene_poster.mjs --check`, `render_page_posters.mjs --check` | Up to date (analyst posters regenerated after the model title changed) |
| Playwright, 9 pages × 1440, 820 and 390 px | No horizontal overflow, no console errors |
| axe-core 4 (WCAG 2 A and AA) on the same 9 pages at 1440 px | No violations |
| Analytics events with a dataLayer spy | Each click type fires once with the expected parameters; `generate_lead` fires on the thank-you page |
| Contact form `?topic=factory` | Pre-selects “Computer vision or production monitoring”; new fields present |

Lighthouse 12, one run each, simulated mobile, on a local Python server (no Netlify compression or CDN, so not comparable with production):

| Page | `main` | This branch |
|---|---|---|
| Home: performance / accessibility / best practices / SEO | 96 / 100 / 100 / 100; LCP 2.3 s, TBT 0 ms, CLS 0.037 | 95 / 100 / 100 / 100; LCP 2.5 s, TBT 0 ms, CLS 0.006 |
| Services | 98 / 100 / 100 / 100; LCP 2.1 s, CLS 0 | 97 / 100 / 100 / 100; LCP 2.3 s, CLS 0 |

The differences are within run-to-run noise. Measure the deploy preview with PageSpeed Insights before claiming any change.

## Not done

- No testimonials, metrics, clients, certifications or demos were invented; empty slots are listed in `owner-input-required.md`.
- No new landing pages, no new structured-data types and no `Service` nodes for the five new service entries (the three existing `Service` nodes still describe the three areas).
- The 3D scenes and their static fallbacks are unchanged.
