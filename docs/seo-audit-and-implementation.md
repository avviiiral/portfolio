# Technical SEO audit and implementation plan

Site: https://aviral-goyal.netlify.app/
Hosting: static HTML/CSS/vanilla JavaScript deployed from the repository root on Netlify.

## Audit summary

The site already has useful SEO foundations: unique titles and descriptions, canonical URLs, Open Graph/Twitter metadata, Person/WebSite JSON-LD on the homepage, CreativeWork JSON-LD on project pages, crawlable case studies, robots.txt, sitemap.xml, a custom 404 page, and an offline site-check script.

The existing implementation already includes page metadata, canonicals, structured data, crawl controls and performance-oriented delivery headers. This branch tightens the offline SEO checks so they enforce content/schema consistency without imposing unsupported FAQ word-count targets or treating Speakable as a universal Google Search requirement.

This is a repository audit, not a claim that Google rankings or Core Web Vitals have been measured. Run Lighthouse/PageSpeed Insights and Google Search Console after deployment.

## 1. Keyword and search-intent map

| Intent | Topics to target naturally | Best destination |
|---|---|---|
| Branded | Aviral Goyal developer, Aviral Goyal portfolio | Homepage |
| Hiring / evaluation | software developer portfolio, Python developer, full-stack developer, Django Angular developer | Homepage and services/contact |
| AI / ML | machine learning projects, computer vision developer, YOLOv8 OpenCV project | BGLIIN.AI case study |
| Web engineering | Django REST API, Angular application, full-stack web architecture | Case studies |
| BI / analytics | Power BI dashboards, Python data analytics, reporting automation | Homepage and relevant case studies |
| Finance application | personal wealth monitoring system, portfolio analytics application | Wealth Monitoring case study |
| AI-assisted analysis | Python data analyst agent, Streamlit analytics app | AI Data Analyst Agent case study |

Give each page one primary search intent. The homepage describes your breadth; case studies answer specific technical questions. Avoid keyword stuffing and thin pages created only for search terms.

### Metadata examples

Homepage (implemented in index.html):
~~~html
<title>Aviral Goyal | Software Developer, AI/ML &amp; Data Analytics</title>
<meta name="description" content="Aviral Goyal is a software developer working across Python, Django, Angular, AI/ML, computer vision, Power BI dashboards and data analytics. Explore engineering projects and case studies.">
<link rel="canonical" href="https://aviral-goyal.netlify.app/">
~~~

Projects listing: the current #projects URL is an anchor on the homepage, not a separate document. Keep the homepage canonical. If a standalone projects index is built later, it could use:
~~~html
<title>Software Engineering &amp; AI/ML Projects | Aviral Goyal</title>
<meta name="description" content="Explore Aviral Goyal's engineering case studies in Python, Django, Angular, computer vision, machine learning and data analytics.">
<link rel="canonical" href="https://aviral-goyal.netlify.app/projects/">
~~~
Only use that canonical after a real, crawlable /projects/ page exists.

Case-study example:
~~~html
<title>BGLIIN.AI | YOLOv8 Computer Vision &amp; Production Monitoring</title>
<meta name="description" content="Explore an industrial monitoring architecture using RTSP camera capture, YOLOv8 inference, OpenCV, Django APIs and an Angular dashboard.">
<link rel="canonical" href="https://aviral-goyal.netlify.app/projects/bgliin-ai.html">
~~~

Each case study should have its own accurate title, description, canonical URL, social metadata, one descriptive H1 and visible project content. Existing project pages already follow this pattern.

### Heading hierarchy

- One descriptive H1 per document. The homepage's H1 describes web apps, AI tools and data experiences.
- H2 for major sections such as About, Technical Skills, Services, Projects, Architecture, Notes, FAQ and Contact.
- H3 for subsections within a major section; use H4 only for genuine nesting.
- Use headings for content structure, not styling. Mention technologies where they describe actual work, not as a keyword list.

## 2. Netlify technical SEO and delivery

### Headers and caching

The _headers file now activates baseline security headers. The Content Security Policy intentionally permits inline scripts/styles because the current pages use them; this is a compatibility baseline, not a strict CSP. If scripts/styles are externalized, remove inline code and tighten the policy. Test the contact form, Google Fonts, images and theme toggle in a Netlify deploy preview after CSP changes.

CSS/JS receive bounded one-week caching and images 30-day caching; crawler files revalidate hourly. If asset filenames become content-hashed, increase their cache lifetime to public, max-age=31536000, immutable. Avoid one-year immutable caching for unversioned filenames because updated files can remain stale.

Do not add speculative redirects. The current canonical host is `aviral-goyal.netlify.app`; public case studies use clean Netlify Pretty URLs and legacy `.html` paths redirect permanently. Preserve these URLs unless a real custom domain or migration is introduced. If a URL changes, add a one-to-one 301 redirect and update internal links, canonicals and sitemap together.

### robots.txt and sitemap.xml

Keep robots.txt public and allow crawling of public pages. Its Sitemap directive should use the absolute HTTPS sitemap URL. The sitemap contains the homepage, projects/services/profile/articles/contact indexes, three project case studies, two engineering articles and the dedicated 3D website service page. Add each new public, indexable HTML page and remove deleted pages. Do not include 404.html or the noindex thank-you page. Set lastmod only when a page materially changes.

After deployment, submit https://aviral-goyal.netlify.app/sitemap.xml in Google Search Console and inspect the homepage and each case study. A sitemap aids discovery but does not guarantee indexing.

### Core Web Vitals and assets

Measure mobile and desktop using PageSpeed Insights and Lighthouse. Use the Search Console field report when enough real-user data exists. Good Core Web Vitals thresholds are LCP <= 2.5 seconds, INP <= 200 milliseconds and CLS <= 0.1 at the 75th percentile.

- LCP: identify the actual largest above-the-fold element before optimizing. The hero portrait is already dimensioned, WebP-first with JPG fallback and marked high priority. Do not lazy-load the LCP image. Keep font preconnects limited to origins actually used; consider a system-font fallback or local subset if external font loading is material.
- INP: profile event handlers and third-party scripts; keep interactions lightweight. Defer non-critical scripts and avoid unnecessary analytics/chat widgets.
- CLS: reserve image dimensions/aspect ratios, avoid injecting content above existing content and test font-related shifts.
- Images: use WebP/AVIF where practical with fallbacks, compress thumbnails, specify width and height, and lazy-load below-the-fold images. Do not lazy-load the LCP image.
- CSS/JS: keep the static site lean and remove unused code only after verifying references. Avoid large libraries for simple interactions.
- Third parties: audit fonts, analytics and embeds for performance and privacy impact.

## 3. Structured data

The homepage already has Person and WebSite JSON-LD. Keep official profile links in sameAs and ensure schema details match visible content.

A reusable case-study schema example (the current pages use CreativeWork, a suitable conservative choice for engineering write-ups):
~~~html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "CreativeWork",
  "@id": "https://aviral-goyal.netlify.app/projects/bgliin-ai.html#project",
  "name": "BGLIIN.AI",
  "headline": "BGLIIN.AI: Industrial Computer Vision and Production Monitoring",
  "description": "An industrial monitoring case study covering RTSP camera capture, YOLOv8 inference, OpenCV, Django APIs and an Angular dashboard.",
  "url": "https://aviral-goyal.netlify.app/projects/bgliin-ai.html",
  "inLanguage": "en",
  "author": {
    "@type": "Person",
    "@id": "https://aviral-goyal.netlify.app/#person",
    "name": "Aviral Goyal",
    "url": "https://aviral-goyal.netlify.app/"
  },
  "keywords": ["Computer vision", "YOLOv8", "OpenCV", "Django", "Angular", "RTSP"],
  "isPartOf": {
    "@type": "WebSite",
    "@id": "https://aviral-goyal.netlify.app/#website",
    "url": "https://aviral-goyal.netlify.app/",
    "name": "Aviral Goyal — Portfolio"
  }
}
</script>
~~~
Use SoftwareSourceCode only when the page primarily documents a specific source artifact and its repository/language details are accurate. Structured data helps search engines understand a page but does not guarantee rich results or higher rankings. Validate JSON-LD with Schema Markup Validator and the Rich Results Test where applicable.

## 4. Experience, trust and internal linking

Each case study should explain:
1. The problem or workflow being addressed.
2. Your personal contribution.
3. Architecture choices and trade-offs.
4. Failure modes and constraints encountered.
5. How readers can inspect the implementation (repository, demo, diagram or redacted screenshot).
6. What was measured and how.

Distinguish implemented features from planned work. Do not invent client names, testimonials, production metrics, model accuracy, user counts or performance gains. Use redacted diagrams and synthetic data for confidential systems. Keep resume/profile details consistent across the site and social profiles.

Internal links should connect:
- Homepage project cards to their matching case studies.
- Skills to relevant case studies (several skill cards already do this).
- Case studies to related engineering notes and back to projects/contact.
- Articles to related case studies and the homepage.
- Every page to a clear home/portfolio navigation path.

Use descriptive anchor text such as “YOLOv8 multi-camera monitoring case study” rather than repeated “click here.” Avoid thin technology-tag pages unless they contain useful unique content.

## 5. Prioritized rollout

### High
- [x] Update homepage title, description and social copy to represent software development alongside AI/ML and analytics.
- [x] Activate Netlify security headers and explicit cache policies.
- [ ] Deploy a Netlify preview and test CSP compatibility, contact form, theme toggle, fonts and image loading.
- [ ] Run python3 scripts/check_site.py and fix every error before merging.
- [ ] Run mobile/desktop Lighthouse and PageSpeed Insights; record actual LCP, INP diagnostics, CLS, page weight and failed requests.
- [ ] Verify sitemap, robots and canonicals; submit the sitemap in Search Console.

### Medium
- [ ] Add original, approved, privacy-safe screenshots to case studies with descriptive alt text, dimensions and lazy loading where appropriate.
- [ ] Expand case studies with specific contribution, implementation decisions, limitations and reproducible measurements where available.
- [ ] Add related-article links and contextual internal links between case studies.
- [ ] Validate Person and CreativeWork JSON-LD after edits.

### Low
- [ ] Consider a dedicated projects index only if it provides meaningful unique content and stable URLs.
- [ ] Consider local font hosting/subsetting after measuring whether external fonts are a material bottleneck.
- [ ] Consider hashed asset filenames and immutable caching if a build pipeline is introduced.

## Verification

Run locally:
~~~bash
python3 scripts/check_site.py
~~~

After deployment, check:
- https://aviral-goyal.netlify.app/robots.txt
- https://aviral-goyal.netlify.app/sitemap.xml
- Every canonical project/article URL returns HTTP 200.
- /thank-you.html remains noindex and is absent from the sitemap.
- The custom 404 response returns an actual 404 status.
- Security and cache headers are present in DevTools or with curl -I.

Search visibility depends on content usefulness, external signals, competition and search-engine decisions; no implementation can guarantee rankings.


## Implementation update — 30 November 2026

The approved implementation keeps the existing static HTML/CSS/vanilla JavaScript deployment and the Netlify hostname. `netlify.toml` explicitly publishes the repository root without a build command; `_headers` and `_redirects` remain the delivery-policy sources of truth. No SPA migration or Docker setup is required.

### Search and answer-engine foundations
- Homepage Person and WebSite entities use the existing WebP portrait consistently; service channels point to the published contact page.
- The articles index exposes a CollectionPage and ItemList for its two published engineering notes.
- Project case-study pages use CreativeWork for the documented engineering work and retain BreadcrumbList data. Article detail pages retain TechArticle.
- Titles, descriptions and social snippets are distinct and aligned with each page's visible purpose.
- `robots.txt`, `sitemap.xml` and `llms.txt` describe public canonical content and the new 3D scroll-led service. The sitemap excludes noindex utility pages and sets lastmod only on materially updated URLs.
- Public page content remains HTML-first. AI and answer engines should use the published pages as source of truth and must not infer unpublished client outcomes, rates or performance claims.

### 3D scroll-led website service
- Semantic HTML renders first; Three.js is dynamically loaded only on capable desktop devices.
- Mobile, reduced-motion, Save-Data, low-memory and WebGL-unavailable environments retain the static poster and all explanatory content.
- The scene is decorative; it does not contain essential information. Scroll progress updates the scene without scroll hijacking; rendering pauses when off-screen or the tab is hidden.
- The Three.js module is pinned to a versioned jsDelivr URL and permitted by the Netlify Content Security Policy.

### Validation and deployment
- Run `python3 scripts/check_site.py` from the repository root before deployment.
- Run the Lighthouse workflow manually against the Netlify deploy-preview URL after Netlify has built this branch. It audits the home, projects, services and new 3D service routes.
- Repository checks validate metadata, canonical consistency, internal links, JSON-LD parsing, sitemap coverage, redirects and local assets. Lighthouse is a separate browser-level check; its scores must be measured on the deployed preview, not guessed from source code.
- Review Search Console indexing and Core Web Vitals again after deployment. A sitemap or schema update does not guarantee indexing or rankings.


## Implementation update — 1 December 2026 (SAGE SEO/AEO/GEO report)

A SAGE scan of the homepage scored 64/100 (grade C). Its main finding was that answer engines extracted only about 70 words from the page: the copy was spread across short cards, so a Readability-style extractor picked one small block. A local Readability run now extracts about 1,300 words from the homepage (it found 19 before), and every new sentence is drawn from facts already published on the services, profile and project pages.

### Changes
- **About (`#about`)**: a definition-style answer ("Aviral Goyal is a full-stack developer and AI/ML engineer based in India…") plus a `<dl>` of the four areas of work.
- **How to start a project (`#how-to-start`)**: the four engagement steps from the services page as an `<ol>`, and a ways-to-work `<table>` (engagement, good for, what you get) that stacks into cards on small screens while keeping table semantics.
- **FAQ (`#faq`)**: six question headings, each answered in 51–54 plain words, always visible (no accordion) so crawlers and voice assistants can read them.
- **Structured data**: a WebPage node (datePublished 2026-05-28, the repository's first commit; dateModified; speakable selectors `#about-summary` and `.home-faq-answer`), FAQPage and HowTo nodes that repeat the visible text word for word, a WebSite description, and Person address/email. `check_site.py` fails if the schema and the visible text drift apart.
- **Recency**: a visible "Last updated" `<time>` in the homepage footer. `check_site.py` keeps it equal to WebPage `dateModified` and the sitemap `lastmod`.
- **Links and headings**: every homepage heading has an id; case-study links say which case study they open; image links carry visually hidden text; the logo link has readable text instead of an `aria-label` over "AG"; the footer links About, FAQ and Privacy.
- **Script weight**: the homepage behaviour script moved to `assets/js/home.js`.
- **Privacy notice (`/privacy/`)**: describes what the code actually does (Netlify Forms fields, Google Analytics through Tag Manager, the `theme` and `enquiry-bar-dismissed` storage keys, Google Fonts and jsDelivr). It has its own plate (Plate 13), social card, sitemap entry and redirect, and is linked from every site footer and from the contact form's privacy note.
- **WebMCP**: the contact form carries `toolname`/`tooldescription`/`toolparamdescription` attributes (no `toolautosubmit`, so the visitor still submits), and `home.js` registers a feature-detected `navigateToSection` tool. Neither loads a polyfill, so browsers without the experimental API are unaffected.
- **llms.txt**: About summary, project steps, FAQ answers and the privacy notice link.

### Deliberately not changed
- **BreadcrumbList on the homepage**: a one-item breadcrumb adds nothing. Inner pages keep theirs, and the new privacy page has one.
- **WebSite `potentialAction` (SearchAction)**: the site has no search, and declaring one would be false.
- **Article schema on the homepage**: the homepage is not an article; the engineering notes already use TechArticle.
- **"Modern image formats"**: the flagged images are SVG diagrams, which are vector and smaller than a WebP or AVIF of the same drawing. The portrait already serves WebP.
- **"RDFa detected"**: this is the Open Graph `property=` attributes, which link previews need.
- **WebMCP polyfill (`@mcp-b/global`)**: it would add a third-party script and a CSP exception for an API that is still a browser experiment.

### Review before merging
- The privacy notice states practices on the owner's behalf (enquiries used only to reply, no mailing list, deletion on request). Confirm they are accurate and that the GA4 tag in the GTM container matches the description.
- Re-run SAGE and Lighthouse on the Netlify deploy preview. Scores depend on the tool's heuristics and will not move rankings by themselves.


## Implementation update — 1 December 2026 (SAGE reports on deploy preview 19)

SAGE re-scanned five inner pages on the deploy preview: profile 65, articles 58, contact 64, projects 67 and services 63. The same gaps repeated on each page, so the fixes are shared. A local Readability run (which reproduces SAGE's 62-word count for the old articles page) now extracts 626 / 327 / 347 / 1,054 / 918 words from the profile, articles, contact, projects and services pages (before: 56 / 62 / 99 / 780 / 261).

### Changes on all five pages
- **FAQ**: five or six page-specific questions with 42–55 word answers, always visible, with FAQPage structured data generated from the same text. No question repeats the homepage FAQ; the services page links to the homepage FAQ for location, existing applications and pricing instead of duplicating them. Each FAQ opens with a definition-style answer ("BGLIIN.AI is a…", "Aviral Goyal is a…").
- **Structured data**: each page's JSON-LD is now an `@graph` with the page node (author with a name, publisher, datePublished from the page's first commit, dateModified, speakable `#page-summary` and `.page-faq-answer`, breadcrumb), a BreadcrumbList and the FAQPage.
- **Visible signals**: a breadcrumb above each hero, "Last updated" with a `<time>` in the footer, an About link in the footer, and an id on every heading.
- **Links**: the "AG." logo link now has readable text, and "Read the case study"/"Read the article" links say which one they open.
- **Weight**: the inline behaviour scripts moved to `assets/js/theme-toggle.js`, `projects-page.js` and `contact-page.js`; the contact and projects pages lost their inline `style` attributes. `audience-pages.css` is linked with `?v=20261201` so returning visitors fetch the new rules.

### Page-specific changes
- **Profile**: clearer title ("Full-Stack, AI/ML & Power BI Developer Resume"); the toolkit plate's drawing now loads lazily (it is below the fold).
- **Projects**: meta description cut to 149 characters, H1 now names software, AI and data, and the enlarged-preview image has width and height so its box is reserved.
- **Contact**: H1 names who and why ("Contact Aviral Goyal about a project or role."), title names projects and full-time roles, every form field has a WebMCP `toolparamdescription`, and the tool description is one short sentence. The availability badges and the "Email me directly" link now pass WCAG AA contrast (they did not before).
- **Articles**: the nav marked the enquiry button as the current page; it now marks Articles.
- Three detail-page meta descriptions over 160 characters were shortened, and `check_site.py` now enforces 70–160.

### Not changed, and why
- **"Modern image formats"**: every flagged image is an SVG drawing (the plates and the case-study diagrams). SVG is vector and smaller than a WebP or AVIF of the same drawing; the only photo already serves WebP.
- **"URL differs from canonical after redirect"**: on a deploy preview the canonical correctly points at the production host. The production homepage scan reported "Current URL matches canonical".
- **Hero images without `loading="lazy"`**: the light drawing of each hero plate is above the fold and is the likely largest paint, so it stays eager. Only the profile page's below-the-fold toolkit drawing was changed.
- **Reading ease**: new copy uses short, plain sentences (estimated reading ease rose on every page), but names such as Django, PostgreSQL and TensorFlow keep technical pages below a voice-assistant score.
- **Keyword density ("data" at 3.4% on the profile)**: the new text dilutes it naturally; no words were added only to change the ratio.


## Google Search policy guardrails (December 2026 review)

- Write for people first. Use the terms a prospective client or recruiter would naturally use only where they accurately describe the page and the work. Do not create near-duplicate landing pages, repeat keyword variants, or add text solely to manipulate rankings.
- Keep structured data accurate, visible-content-aligned and relevant to the page. Valid JSON-LD does not guarantee a rich result, indexing or ranking. Do not add unsupported review, rating, employment, credential or performance claims.
- FAQ markup may remain useful as a machine-readable description when it accurately represents visible FAQs, but Google limits FAQ rich-result display primarily to well-known, authoritative government- and health-focused sites. Do not forecast FAQ rich snippets for this personal portfolio.
- Speakable markup is an optional feature with limited availability, not a general SEO requirement. Its presence is not a substitute for crawlable text, clear page structure or useful content.
- Google does not prescribe a 40–60-word FAQ answer length. Keep answers as concise or detailed as the reader needs; validate that structured answers match the visible page rather than enforcing arbitrary word counts.
- A sitemap is a discovery hint, not an indexing guarantee. Keep only canonical, indexable, successful URLs in it, and update `lastmod` only for meaningful page changes. Verify deployed response codes and canonical destinations after publishing.
- Treat Core Web Vitals as real-user experience metrics, not a ranking shortcut. Measure LCP, INP and CLS with PageSpeed Insights / Search Console field data; do not claim a page passes without measurement.


### Editorial article structured data

The six engineering article detail pages use Google's documented `Article` structured-data type rather than the more specific Schema.org `TechArticle` subtype. Each article node includes a concise headline, representative social image, canonical page URL, publication and modification dates, and a named Person author with a profile URL. The site checker validates these fields so later edits do not silently remove the article identity signals.

Google's Article documentation lists `Article`, `NewsArticle` and `BlogPosting` as the supported types and recommends author identity, headline, image and date properties where applicable. This markup helps Google understand the article; it does not guarantee a rich result or ranking improvement.

### Avoid arbitrary content-length rules

The site checker no longer rejects meta descriptions based on a fixed character count or answer paragraphs based on a fixed word count. Google does not prescribe universal character or answer-length thresholds. Titles and descriptions should be concise, distinctive, accurate and useful; snippets can vary by query and device. Answer paragraphs should answer the visible question completely without padding or cutting useful context.


### Official Google references

- [Google Search Essentials](https://developers.google.com/search/docs/essentials)
- [Spam policies for Google Web Search](https://developers.google.com/search/docs/essentials/spam-policies)
- [Influencing title links in Search](https://developers.google.com/search/docs/appearance/title-link)
- [How to write meta descriptions](https://developers.google.com/search/docs/appearance/snippet)
- [Structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
- [FAQ structured data](https://developers.google.com/search/docs/appearance/structured-data/faqpage)
- [Speakable structured data](https://developers.google.com/search/docs/appearance/structured-data/speakable)
- [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals)
