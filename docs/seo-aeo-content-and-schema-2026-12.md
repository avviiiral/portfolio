# SEO, answer-engine and conversion pass — December 2026

Branch: `seo/aeo-content-and-schema-2026-12` (not merged; `main` untouched).

This pass rewrites the homepage, services page, the BGLIIN.AI and Personal Wealth Monitoring case studies and both engineering articles around question headings with short direct answers, adds case-study pages for VisionCount Multi-Model and the TCS Power BI analysis, publishes typical budgets in INR, and connects every page into one topic cluster. Every technical claim comes from the project repositories (sources at the end). No metric, client, testimonial or result was invented.

Rankings, AI Overview citations and Core Web Vitals are not guaranteed by any markup; check them in Search Console and PageSpeed Insights after deployment.

## A. Titles, descriptions, H1s and question headings

Titles are 50–60 characters, descriptions 140–155, one H1 per page.

| Page | `<title>` (chars) | Meta description (chars) | H1 |
|---|---|---|---|
| Homepage | Aviral Goyal | Full-Stack, Computer Vision & Power BI (53) | Aviral Goyal builds Django and Angular web apps, YOLOv8 computer vision systems and Power BI dashboards from India, with typical INR budgets and IST hours. (155) | Aviral Goyal Full-stack, computer vision & Power BI developer in India |
| Services | Hire a Django, Power BI & Computer Vision Developer in India (60) | Hire Aviral Goyal for full-stack web apps, Power BI dashboards and YOLOv8 computer vision. Typical INR budgets, IST hours and remote delivery worldwide. (152) | Freelance full-stack, Power BI and computer vision development from India. |
| BGLIIN.AI case study | BGLIIN.AI: YOLOv8 Production Counting on a Factory Line (55) | How BGLIIN.AI counts products on a factory line: RTSP capture, batched YOLOv8 inference, line-crossing counts, shift-aware hourly logs, Django and Angular. (155) | BGLIIN.AI: multi-camera production counting with YOLOv8 |
| PWMS case study | Personal Wealth Monitoring: Django & Angular Case Study (55) | A family investment tracker in Django REST and Angular: role and family scoping, XIRR, FIFO tax reports, NAV-based valuation, import checks and audit logs. (155) | Personal Wealth Monitoring System: family investment tracking in Django and Angular |
| VisionCount (new) | VisionCount: Multi-Camera YOLOv8 Counting with Streamlit (56) | An open-source Python app that runs a separate YOLOv8 model per RTSP camera, logs counts to CSV every 60 seconds and charts them in Streamlit dashboards. (153) | VisionCount Multi-Model: one YOLOv8 model per camera |
| TCS Power BI (new) | TCS Stock Analysis in Power BI: Six Years of NSE Data (53) | A Power BI report on six years of TCS daily prices: combining yearly NSE CSV exports in Pandas, cleaning Indian number formats and lessons on aggregation. (154) | TCS stock market analysis in Power BI, 2020–2026 |
| Article: multi-camera pipeline | How to Design a Multi-Camera YOLOv8 Monitoring Pipeline (55) | Field notes on splitting RTSP capture, YOLOv8 inference and MJPEG streaming, plus frame queues, line-crossing counts and the metrics worth logging first. (153) | How to design a multi-camera YOLOv8 monitoring pipeline |
| Article: auditable calculations | How to Make Portfolio Calculations Auditable: Field Notes (57) | Notes on auditable investment reporting: transaction provenance, duplicate-safe imports, price and NAV selection, cost conventions and reconciliation. (150) | How to make portfolio calculations auditable |

Each question heading below is followed directly by a paragraph that answers it in 40–60 words (class `answer-lead`), then the detail. `scripts/check_site.py` now enforces this on every page: the paragraph must follow its heading, the heading must be a question, and the answer must be 40–60 words. FAQ answers are held to the same 40–60 words (previously 35–70).

Question headings answered in 40–60 words (word count in brackets):

- **Homepage:** What has Aviral Goyal built? (48); How do you start a project with Aviral? (55)
- **Services:** What services does Aviral Goyal offer? (53); How much does a project cost? (56); How does remote work with an India-based developer run? (52)
- **BGLIIN.AI case study:** What problem does BGLIIN.AI solve? (53); How does the pipeline work? (57); How does it count parts without double counting? (58); Why one batched model instead of one model per camera? (55)
- **PWMS case study:** What problem does PWMS solve? (54); How is the system built? (54); How does it keep each family’s data separate? (58); How are holdings and prices calculated? (58); How are duplicate imports prevented? (60)
- **VisionCount (new):** What is VisionCount Multi-Model? (54); How does the architecture work? (56); When does a separate model per camera make sense? (51); What does the count measure? (57)
- **TCS Power BI (new):** What does the TCS Power BI dashboard show? (54); Where does the data come from? (55); How was the data prepared? (54); How is the report built? (57); What would I change in version 2? (56)
- **Article: multi-camera pipeline:** Why separate capture, inference and streaming? (58); How should frames move between threads? (58); How do you count objects, not detections? (57)
- **Article: auditable calculations:** Why keep transaction provenance? (53); Which conventions must each measure state? (60); How do reconciliation checks catch errors? (56)

## B. Structured data

All JSON-LD is in the pages themselves (search for `application/ld+json`). Node identifiers are shared across pages, so the Person, Services and articles form one graph.

| Page | JSON-LD nodes |
|---|---|
| Homepage | Person `/#person`, Service `/services/#full-stack-web-apps`, Service `/services/#power-bi-dashboards`, Service `/services/#ai-computer-vision`, WebSite `/#website`, WebPage `/#webpage`, HowTo `/#how-to-start`, FAQPage `/#faq` |
| Services | WebPage `/services/#webpage`, Service `/services/#full-stack-web-apps`, Service `/services/#power-bi-dashboards`, Service `/services/#ai-computer-vision`, BreadcrumbList `/services/#breadcrumb`, FAQPage `/services/#faq` |
| BGLIIN.AI case study | TechArticle `/projects/bgliin-ai#article`, BreadcrumbList `/projects/bgliin-ai#breadcrumb` |
| PWMS case study | TechArticle `/projects/personal-wealth-monitoring#article`, BreadcrumbList `/projects/personal-wealth-monitoring#breadcrumb` |
| VisionCount (new) | TechArticle `/projects/visioncount-multi-model#article`, BreadcrumbList `/projects/visioncount-multi-model#breadcrumb` |
| TCS Power BI (new) | TechArticle `/projects/tcs-power-bi-stock-analysis#article`, BreadcrumbList `/projects/tcs-power-bi-stock-analysis#breadcrumb` |
| Article: multi-camera pipeline | TechArticle `/articles/multi-camera-monitoring#article`, BreadcrumbList `/articles/multi-camera-monitoring#breadcrumb` |
| Article: auditable calculations | TechArticle `/articles/auditable-portfolio-calculations#article`, BreadcrumbList `/articles/auditable-portfolio-calculations#breadcrumb` |
| Projects hub | CollectionPage `/projects/#webpage`, BreadcrumbList `/projects/#breadcrumb`, FAQPage `/projects/#faq` |
| Articles hub | CollectionPage `/articles/#webpage`, BreadcrumbList `/articles/#breadcrumb`, FAQPage `/articles/#faq` |
| Recruiter profile | ProfilePage `/resume/#webpage`, BreadcrumbList `/resume/#breadcrumb`, FAQPage `/resume/#faq` |

- **Person** (homepage): `jobTitle`, `hasOccupation` with `occupationLocation` India, `knowsAbout`, `sameAs` GitHub and LinkedIn, and `makesOffer` pointing at the three Service nodes.
- **Service** (services page, full definitions): Full-Stack Web Application Development, Power BI Dashboard Development, AI and Computer Vision Automation. Each has `areaServed` India and Worldwide, `offers` with an INR `PriceSpecification` matching the visible pricing table, and `subjectOf` pointing at the case study that proves it. The homepage repeats only the `@id`, name, URL and provider, so the details live in one place.
- **FAQPage** (homepage, services, projects, articles hub, contact, resume): text is identical to the visible FAQ; the checker fails the build if they drift.
- **TechArticle + BreadcrumbList** (all case studies and both articles): author `@id`, `datePublished`, `dateModified`, `about` the `SoftwareSourceCode` with its repository. The visible breadcrumb and "Last updated" byline match the markup and the sitemap `lastmod`.

What the markup does not do: Google no longer shows FAQ rich results for sites like this one (restricted to government and health sites in August 2023, then removed). FAQPage and Service markup still describe the page to search and answer engines, but the visible question-and-answer text is what gets quoted.

## C. Topic cluster and internal links

Hubs and spokes:

| Cluster | Hub | Spokes (proof) | Supporting article |
|---|---|---|---|
| Computer vision / YOLOv8 counting | Services `#ai-computer-vision` | BGLIIN.AI, VisionCount | How to design a multi-camera YOLOv8 monitoring pipeline |
| Full-stack Django + Angular | Services `#full-stack-web-apps` | Personal Wealth Monitoring System | How to make portfolio calculations auditable |
| Power BI and data analytics | Services `#power-bi-dashboards` | TCS stock analysis in Power BI | How to make portfolio calculations auditable (BI section) |
| Pricing and process | Services `#pricing` | Homepage FAQ, homepage "How do you start a project" | — |

Rules applied: every case study links to its service hub, its sibling project and its article; every article links to the projects it draws on and to the service hub; anchors name the thing linked ("production counting on a factory line", not "click here"). Featured project titles on the projects hub are now links, so the hub's links carry project names instead of only "Case Study". Internal links that pointed at `.html` URLs (which answered with a 301) now point at the canonical clean URLs.

Links as published (generated from the HTML on this branch; navigation, footer and breadcrumb links omitted):

| From | To | Anchor text (as published) |
|---|---|---|
| Home | Projects | Explore Projects |
| Home | Services | Freelance Services |
| Home | Resume | Recruiter Profile |
| Home | Projects | Explore the systems behind selected projects |
| Home | Services | Explore freelance services |
| Home | Resume | View recruiter profile |
| Home | BGLIIN.AI | BGLIIN.AI |
| Home | VisionCount | VisionCount |
| Home | PWMS | Personal Wealth Monitoring System |
| Home | TCS Power BI | TCS stock analysis in Power BI |
| Home | Projects | Browse all projects |
| Home | BGLIIN.AI | BGLIIN.AI case study: |
| Home | BGLIIN.AI | Read the BGLIIN.AI case study |
| Home | PWMS | Personal Wealth Monitoring System case study: |
| Home | PWMS | Personal Wealth Monitoring |
| Home | PWMS | Read the wealth monitoring case study |
| Home | Services | typical budgets in INR |
| Home | Services | See freelance services |
| Home | Multi-camera article | how to design a multi-camera YOLOv8 monitoring pipeline |
| Home | Auditable calculations article | how to make portfolio calculations auditable |
| Home | Articles | Read the engineering articles |
| Home | Services | services page |
| Home | Resume | recruiter profile |
| Home | Projects | projects page |
| Services | Home | Home |
| Services | PWMS | a family investment tracker with role and family scoping |
| Services | TCS Power BI | six years of TCS stock prices in Power BI |
| Services | BGLIIN.AI | production counting on a factory line |
| Services | VisionCount | a model-per-camera counter |
| Services | Home | This portfolio |
| Services | TCS Power BI | TCS analysis |
| Services | VisionCount | VisionCount |
| Services | PWMS | PWMS |
| Services | BGLIIN.AI | BGLIIN.AI |
| Services | BGLIIN.AI | Industrial computer vision BGLIIN.AI Ten-camera production counting with batched YOLOv8 inference, line-crossing logic, Django and Angular. Read the BGLIIN.AI case study |
| Services | VisionCount | Computer vision · Streamlit VisionCount Multi-Model A separate YOLOv8 model per RTSP camera, CSV count logs and Streamlit dashboards. Read the VisionCount case study |
| Services | PWMS | Full-stack data product Personal Wealth Monitoring System Family-scoped investment tracking with XIRR, FIFO tax reports and NAV-based valuation. Read the wealth monitoring case study |
| Services | TCS Power BI | Power BI · Data analytics TCS stock analysis in Power BI Six yearly NSE exports combined in Pandas into a three-page Power BI report. Read the Power BI case study |
| Services | Home | homepage FAQ |
| Services | Resume | Are you a recruiter? View my professional profile and resume |
| Projects | Home | Home |
| Projects | Resume | View professional profile |
| Projects | Services | Discuss a similar project |
| Projects | BGLIIN.AI | Case Study |
| Projects | PWMS | Case Study |
| Projects | VisionCount | Case Study |
| Projects | TCS Power BI | Case Study |
| Projects | Services | services page |
| Articles | Home | Home |
| Articles | BGLIIN.AI | BGLIIN.AI |
| Articles | VisionCount | VisionCount |
| Articles | Multi-camera article | Read the multi-camera pipeline article |
| Articles | PWMS | Personal Wealth Monitoring System |
| Articles | TCS Power BI | TCS Power BI analysis |
| Articles | Auditable calculations article | Read the auditable calculations article |
| Articles | Projects | Explore project case studies |
| Resume | Home | Home |
| Resume | BGLIIN.AI | Industrial computer vision BGLIIN.AI Camera ingestion, YOLOv8/OpenCV inference, Django services and an Angular monitoring interface. Read the BGLIIN.AI case study |
| Resume | PWMS | Full-stack financial data Personal Wealth Monitoring System Holdings, transactions, mutual funds, SIPs, price/NAV data and portfolio reporting workflows. Read the wealth monitoring case study |
| Resume | VisionCount | Computer vision · Streamlit VisionCount Multi-Model A separate YOLOv8 model per RTSP camera, threaded capture, CSV count logs and Streamlit dashboards. Read the VisionCount case study |
| Resume | TCS Power BI | Power BI · Data analytics TCS stock analysis in Power BI Six yearly NSE exports combined in Pandas and reported in Power BI, with a documented version-two plan. Read the Power BI case study |
| BGLIIN.AI | VisionCount | VisionCount |
| BGLIIN.AI | Multi-camera article | how to design a multi-camera YOLOv8 monitoring pipeline |
| BGLIIN.AI | VisionCount | VisionCount: a separate YOLOv8 model for each camera |
| BGLIIN.AI | Multi-camera article | Designing a multi-camera YOLOv8 monitoring pipeline |
| BGLIIN.AI | Services | Computer vision and automation services, with typical budgets |
| VisionCount | BGLIIN.AI | BGLIIN.AI |
| VisionCount | BGLIIN.AI | BGLIIN.AI: ten-camera production counting with one batched YOLOv8 model |
| VisionCount | Multi-camera article | How to design a multi-camera YOLOv8 monitoring pipeline |
| VisionCount | Services | Computer vision services and typical budgets |
| PWMS | Auditable calculations article | auditable calculations article |
| PWMS | Auditable calculations article | How to make portfolio calculations auditable |
| PWMS | Services | Full-stack web application services, with typical budgets |
| PWMS | TCS Power BI | TCS stock analysis in Power BI |
| TCS Power BI | Auditable calculations article | How to make portfolio calculations auditable |
| TCS Power BI | PWMS | Personal Wealth Monitoring System: investment tracking in Django and Angular |
| TCS Power BI | Services | Power BI dashboard services and typical budgets |
| Multi-camera article | BGLIIN.AI | BGLIIN.AI |
| Multi-camera article | VisionCount | VisionCount |
| Multi-camera article | BGLIIN.AI | BGLIIN.AI: ten-camera production counting with one batched YOLOv8 model |
| Multi-camera article | VisionCount | VisionCount: a separate YOLOv8 model for each RTSP camera |
| Multi-camera article | Services | Computer vision services and typical budgets |
| Auditable calculations article | PWMS | Personal Wealth Monitoring System |
| Auditable calculations article | TCS Power BI | TCS Power BI analysis |
| Auditable calculations article | PWMS | Personal Wealth Monitoring System: family investment tracking in Django and Angular |
| Auditable calculations article | TCS Power BI | TCS stock analysis in Power BI |
| Auditable calculations article | Services | Power BI dashboard services and typical budgets |

## D. Content gaps and conversion fixes

| Gap found | Fix on this branch |
|---|---|
| Case studies were short and generic ("a YOLOv8 model processes frames"), with no detail a reader could check | Rewritten from the repositories: capture timeouts and frame sizes, queue limits, batch size, the line-crossing rule and its limit, role and family scoping, price-selection order, duplicate-safe imports, and a "what I would change" section on each |
| VisionCount and the TCS Power BI report existed only as GitHub links inside a collapsed list | Dedicated case-study pages with their own 3D plate, social card, schema, FAQ entries and links from home, services, projects, resume and articles |
| No pricing signal at all ("I don't publish fixed rates") | Typical INR budgets per engagement, mapped to the contact form's existing ranges, on the services page, in the homepage FAQ, in Service markup and in `llms.txt` |
| No working-hours signal for remote clients | IST (UTC+5:30) and "overlap hours agreed at kick-off" on the homepage hero, how-to-start answer and services page |
| Homepage H1 was the name only | H1 now names the person and the work ("Aviral Goyal — full-stack, computer vision & Power BI developer in India") |
| Service cards listed tools but no evidence | Each card links to the project that proves it |
| Weak CTAs ("Discuss your project") | "Get a scoped quote" and "See typical budgets" on the services page; each new case study has its own enquiry topic (`?topic=visioncount`, `?topic=tcs`) that pre-fills the contact form |
| Articles had no byline, date or breadcrumb | Author byline, published and updated dates, visible breadcrumb |
| The projects page described the TCS report as having "volatility and yearly-growth views, DAX measures" | Corrected to what the .pbix contains (built-in aggregations, three pages); the case study documents version-two changes |

## Facts used, and where they come from

| Claim on the site | Source |
|---|---|
| BGLIIN.AI: capture threads, RTSP over TCP via FFmpeg, 5 s timeouts, frames resized to 512×288 (lines set in 1920×1080), five-frame drop-oldest queue, separate inference and logger processes | `bgliin.ai/backend/core/camera_manager.py`, `core/system_controller.py`, `core/config.py` |
| BGLIIN.AI: one model, batch of 8, CUDA, confidence 0.3, box centres | `core/inference.py`, `core/config.py` |
| BGLIIN.AI: line-crossing rule, 10-sample memory, 12 px threshold, 20-frame cooldown, multiplier | `core/counter.py`, `core/config.py` |
| BGLIIN.AI: the logger sets an hourly `reset_flag` that the inference process never reads, so hourly rows hold running totals | `core/csv_writer.py`, `core/inference.py` (listed under "What would I change next?") |
| BGLIIN.AI: shift window, targets from cycle time, MJPEG feed, session auth, user management, hourly CSV read by the API | `core/inference.py`, `apps/analytics/models.py`, `apps/cameras/urls.py`, `django_project/settings.py`, `apps/accounts/urls.py`, `apps/analytics/views.py` |
| PWMS: stack, roles and family scope, weighted average cost, price order, FIFO tax report, SHA-256 import keys, audit logs, limitations | `Personal_Wealth_Monitoring_System/README.md` |
| VisionCount: ten cameras, per-camera model/class/threshold, lazy registry with double-checked locking, 640×360, two-frame buffer, 5 s reconnect, 60 s CSV logging, Streamlit pages | `visioncount-multi-model/config.py`, `utils/*.py`, `app.py`, `pages/*.py`, `README.md` |
| VisionCount: workers live in per-session state (second tab = second set of threads) | `utils/state.py` (`st.session_state`) |
| TCS: six NSE-format exports, 11 Feb 2020 – 10 Feb 2026, 1,493 rows / 1,490 dates, 14 columns, Indian digit grouping, three repeated boundary dates, 28 rows in 2026 | `Combined_TCS_Stock_Data.csv` and the six `Quote-Equity-TCS-EQ-*.csv` files |
| TCS: three pages, averages on the overview, sums on the trend and table pages, one table with the automatic date hierarchy | `TCS Stock Market Dashboard.pbix` (`Report/Layout`, `DiagramLayout`) and the three screenshots |

## To confirm before merging

1. **Price mapping.** Typical budgets were matched to the contact form's bands: focused fix under ₹10,000–₹25,000; website ₹10,000–₹25,000; Power BI ₹10,000–₹50,000; computer vision proof of concept ₹25,000–₹50,000; 3D page ₹25,000–₹50,000; full-stack app and multi-camera system ₹50,000 and above. Change the services table, the homepage FAQ answer, the Service `offers` and `llms.txt` / `llms-full.txt` together if any range is wrong.
2. **TCS data source.** The CSV files are in NSE India's historical-quote format, but the repository README says Yahoo Finance. The site says NSE; fix whichever is wrong.
3. **Version-two notes.** The TCS and VisionCount pages say openly what would change (summed prices on the trend page; per-session camera workers). This is deliberate first-hand evidence, but if you fix the .pbix or the Streamlit state first, update those sections.

## Manual actions (outside this repository)

- Netlify: check the branch deploy preview on desktop and a phone, then merge.
- Google Search Console: resubmit `sitemap.xml`; use URL Inspection → Request indexing for `/projects/visioncount-multi-model`, `/projects/tcs-power-bi-stock-analysis`, `/services/` and the homepage. Run the Rich Results Test on one case study and the services page.
- Bing Webmaster Tools: submit the sitemap (Copilot answers draw on Bing's index).
- GitHub `TCS-Stock-Market-Analysis-PowerBI`: the README lists `TCS_Stock_Dashboard.pbix` and `data/TCS_Combined_2020_2026.csv`, which do not exist under those names, and names Yahoo Finance as the source. Set the repository website field to the case-study URL.
- GitHub `visioncount-multi-model`: the root holds about 60 `auto_*.txt` files containing "Auto commit N". Clients and recruiters who open the repository from the case study will see them; remove them and stop the job that creates them. Set the website field to the case-study URL.
- GitHub `bgliin.ai`: set the website field to the case-study URL, and keep the repository README consistent with the parameters quoted on the case study.
- LinkedIn: add the two new case studies to Featured.
- Resume PDF: add VisionCount and the TCS Power BI report if they should appear there too.
