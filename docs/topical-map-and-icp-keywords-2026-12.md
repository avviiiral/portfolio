# Topical map, ICP keywords, information gain and link weaving (December 2026)

Companion to `seo-aeo-content-and-schema-2026-12.md`. Written 10 December 2026.

**Data limits.** No Search Console, Google Ads Keyword Planner or other volume tool was connected, so this file has **no search volumes, difficulty scores or ranking positions**. Keyword choices come from what Google showed for each query on 10 December 2026 (a SERP check: which page types rank, and what they cover). Re-check with Search Console query data once the site has a few weeks of impressions.

## 1. Ideal clients and their searches

| ICP | What they need | Example searches | What ranks today (10 Dec 2026) | Page that answers | Verdict |
|---|---|---|---|---|---|
| Factory owners and plant heads in India | Count parts or products per station and hour without manual tallies | camera production counting system; AI part counting system price; conveyor counting camera India | Mixed: vendor product listings (an IndiaMart listing at ₹4,30,000 a unit), vendor solution pages, Roboflow tutorials, Fiverr gigs, a university thesis | `/services/#ai-computer-vision`, `/projects/bgliin-ai` | **Opportunity.** No single page type dominates, so a clear service page backed by a real case study can compete. See gap G1 |
| Small businesses and founders wanting Power BI reports | Replace spreadsheet reporting with a dashboard at a known price | freelance Power BI developer India; Power BI dashboard cost India | Head term: marketplace listings only (Upwork, Fiverr, Contra, freelancermap). Cost query: agency cost guides | `/services/#power-bi-dashboards`, `/projects/tcs-power-bi-stock-analysis` | **Page-type mismatch on the head term**: a personal site will not outrank marketplace listings. Get listed on them (off-site). Target the cost question instead (gap G2) |
| Startups and businesses needing a web app | A Django and Angular developer for an internal tool or client app | hire Django Angular developer India; freelance full-stack developer India | Marketplace and talent-network listings (Upwork, Arc, Twine, Freelancer) | `/services/#full-stack-web-apps`, `/projects/personal-wealth-monitoring` | **Mismatch on head terms.** Win long-tail technical queries with engineering notes (gaps G5, G6) |
| Recruiters and hiring managers | Check who Aviral Goyal is and what he has built | Aviral Goyal; Aviral Goyal developer; avviiiral | Other people: several developers named **Aviral Goel**, plus Avi Goyal and Aviral Sharma. This site did not appear | `/`, `/resume/`, `/ai-info/` | **Entity problem.** Fixed on-site with `/ai-info/`, `entitymap.json`, consistent `sameAs` and `disambiguatingDescription`; off-site, link the site from LinkedIn Featured and the GitHub profile |
| Developers and students | How-to answers for the same problems | YOLOv8 multi-camera counting line crossing; Power BI stock market dashboard project; weighted average cost vs FIFO | Tutorials (Roboflow, LearnOpenCV, Ultralytics docs), GitHub repos, Fabric community gallery, Contra and Maven portfolio posts, finance explainers | `/articles/multi-camera-monitoring`, `/projects/tcs-power-bi-stock-analysis`, `/articles/auditable-portfolio-calculations` | **Aligned** (informational pages for informational queries). Rank on information gain: the top results are single-camera tutorials and student dashboards |

## 2. Topical map

Three pillars, each with one service hub, the case studies that prove it and the engineering notes behind them. The same grouping is the visible [site map](https://aviral-goyal.netlify.app/sitemap/) and the `topics` list in `entitymap.json`.

| Pillar | Hub | Existing cluster pages | Gaps (not written yet) |
|---|---|---|---|
| Computer vision and production monitoring | `/services/#ai-computer-vision` | BGLIIN.AI, VisionCount, multi-camera pipeline article | **G1** Camera-based production counting for factories: a service page with process, typical budget, what is needed on site and an FAQ. **G3** Line-crossing counts versus per-frame detections, with the two systems as examples. **G4** Reconnecting RTSP streams in OpenCV without freezing the dashboard |
| Power BI and data analytics | `/services/#power-bi-dashboards` | TCS Power BI analysis, AI Data Analyst Agent, auditable calculations article | **G2** What a Power BI dashboard costs in India from a freelancer, using the published bands. **G7** Converting Indian digit grouping (3,73,28,84,248.70) in Power Query. **G8** Why summing prices breaks Power BI trend charts |
| Full-stack web applications | `/services/#full-stack-web-apps` | Personal Wealth Monitoring System, 3D scroll websites | **G5** Family-scoped access control in Django REST Framework. **G6** Duplicate-safe CSV imports with SHA-256 keys and a unique constraint |
| Identity (supports all three) | `/` | Recruiter profile, facts page, contact | None |

Write gaps in this order: G1 and G2 (closest to paying clients), then G7 and G8 (cheap to write, unique, from the TCS work), then G5 and G6, then G3 and G4. Each new page goes into the site map, `entitymap.json`, its pillar's service card and at least one related case study.

The AI Data Analyst Agent page is the thinnest (about 300 words, no code-level facts). Rewrite it from its repository, as was done for the other case studies, before promoting it.

## 3. Information gain added in this pass

What the ranking pages for these topics do not have, now stated near the top of each page so readers and answer engines meet it first. Every point comes from the project's own code or data, already described lower on the same page.

| Page | Added |
|---|---|
| BGLIIN.AI | Key findings: the unread hourly reset signal (rows hold running totals), the 512×288 versus 1920×1080 coordinate scaling, and the 12-pixel movement plus 20-frame cooldown rule and its failure case |
| VisionCount | Key findings: the count measures activity, not unique items; a second browser tab doubles the camera threads and CSV rows; per-camera locks on lazy model loading |
| TCS Power BI | Key findings: 3 duplicated boundary rows out of 1,493; why day 31 and 2026 dip; Indian digit grouping arrives as text |
| PWMS | Key findings box, and one new fact: the tax report's first-in, first-out order is the order in which Indian mutual fund redemptions are matched to purchases for capital gains |
| Multi-camera article | Key findings box and a BGLIIN.AI versus VisionCount comparison table (models, where inference runs, buffer, frame size, what a count means, where counts go, best fit). Tutorials in the top results cover one camera and one model |
| Auditable calculations article | Key findings box |

Not done: no benchmarks, accuracy figures, client results or testimonials were added, because none exist to cite.

## 4. Internal link weaving

Before this pass, the two articles were linked only from the homepage, the articles hub and their own case studies, and case studies had no footer.

| From | To | Anchor |
|---|---|---|
| Services, Power BI card | Auditable calculations article | how to make calculations auditable |
| Services, computer vision card | Multi-camera article | designing a multi-camera YOLOv8 pipeline |
| Projects hub, four featured cards | The matching article | Engineering note |
| Recruiter profile, case studies intro | Both articles | descriptive titles |
| TCS case study, related reading | AI Data Analyst Agent | exploring a dataset in Python and Streamlit |
| AI Data Analyst Agent, new related reading | TCS, auditable article, Power BI services | descriptive titles |
| Every case study (new footer) and both articles | Projects or articles hub, recruiter profile, privacy, site map | plain labels |
| Every audience-page footer, the 3D service page, 404 and thank-you | Site map | Site map |
| Homepage footer | Site map, facts page | Site map; Facts for AI and press |

## 5. Structured data

- Every page now carries JSON-LD; `404.html` and `thank-you.html` got a `WebPage` node (both stay `noindex`).
- The homepage `Person` gained `alternateName` (`avviiiral`, `अविरल गोयल`), a `disambiguatingDescription`, and Wikipedia `sameAs` links on 13 `knowsAbout` topics. YOLOv8 stays plain text, because the Wikipedia article covers the whole YOLO series, not that version.
- The homepage `HowTo` node was removed: Google stopped showing HowTo rich results in 2023, and the plugin's schema check flags it.
- `entitymap.json` holds the person's profiles and name variants; `check_site.py` fails if any `Person` node disagrees with it, or if it lists a page that is not in `sitemap.xml`.

### Why misspellings are not in the schema

The request was to add every possible misspelling of the name. That was not done:

1. Google's structured-data guidelines require markup to describe what the page shows. A list of misspellings in `alternateName` is keyword stuffing in markup, and spammy structured data can lose rich results or earn a manual action.
2. Google already corrects misspelled queries itself.
3. The likeliest typo, **Aviral Goel**, belongs to several real developers who currently fill the brand results. Declaring that name as an alias would tell search engines those people's pages are about you, which is the opposite of what the site needs.

Instead, `/ai-info/` says in visible text how the name is spelled and that Aviral Goel is a different person, and the schema carries only genuine variants: the handle and the Hindi spelling (please confirm the Hindi spelling is the one you use).

## 6. Checks to run after deploy

1. Search Console: submit `sitemap.xml` again and inspect `/ai-info/` and `/sitemap/`.
2. Rich Results Test on the homepage and `/ai-info/`: `Person` should show the name variants and `sameAs`.
3. In four to six weeks, search "Aviral Goyal" and "Aviral Goyal developer" again and compare with section 1.
4. Pull Search Console queries for the three pillars and replace the example searches above with real ones.
