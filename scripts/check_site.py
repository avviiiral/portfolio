#!/usr/bin/env python3
"""Offline sanity checks for this static portfolio. Standard library only.

Run from the repository root:  python3 scripts/check_site.py

Checks (exit code 1 if any fail):
  * every page has <title>, a meta description and an <h1>; indexable pages have a canonical URL
  * HTML tags are balanced and ids are unique
  * every <img> has an alt attribute; target="_blank" links include rel="noopener"
  * internal links and #anchors point at files / ids that exist
  * sitemap.xml lists every indexable page and nothing that does not exist
  * local files referenced from <meta og:image>/<twitter:image> exist
  * JSON-LD script blocks parse as JSON and include a schema context
"""
import html
import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://aviral-goyal.netlify.app"
GTM_CONTAINER = "GTM-TT9Q7MHF"
VOID = {"meta", "link", "img", "input", "br", "hr", "source", "area", "base", "col", "embed", "param", "track", "wbr"}
SKIP_DIRS = {".git", "node_modules", ".github"}

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.problems = [], []
        self.ids, self.links, self.metas, self.imgs_missing_alt = [], [], {}, 0
        self.title, self._in_title, self.h1 = "", False, 0
        self.canonical, self.canonical_count, self.blank_without_noopener = None, 0, []
        self._ld, self._in_ld = [], False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script" and a.get("type") == "application/ld+json":
            self._in_ld = True
            self._ld.append("")
        if tag not in VOID:
            self.stack.append((tag, self.getpos()))
        if "id" in a:
            self.ids.append(a["id"])
        if tag == "title":
            self._in_title = True
        elif tag == "h1":
            self.h1 += 1
        elif tag == "meta":
            key = a.get("name") or a.get("property")
            if key:
                self.metas[key] = a.get("content", "")
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical_count += 1
            self.canonical = a.get("href")
        elif tag == "img":
            if "alt" not in a:
                self.imgs_missing_alt += 1
            for attr in ("src", "srcset"):
                value = a.get(attr, "")
                if value and not value.startswith(("http://", "https://", "data:")):
                    candidate = value.split(",")[0].strip().split()[0]
                    if not (ROOT / candidate.lstrip("/")).is_file():
                        self.problems.append(f"image {attr} points at missing file {candidate}")
        elif tag == "a" and a.get("href") is not None:
            self.links.append(a["href"])
            if a.get("target") == "_blank" and "noopener" not in (a.get("rel") or ""):
                self.blank_without_noopener.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "script" and self._in_ld:
            self._in_ld = False
            self._check_ld(self._ld[-1])
        if tag == "title":
            self._in_title = False
        if tag in VOID:
            return
        if not self.stack or self.stack[-1][0] != tag:
            top = self.stack[-1] if self.stack else None
            self.problems.append(f"unexpected </{tag}> at line {self.getpos()[0]} (open: {top})")
        else:
            self.stack.pop()

    def handle_data(self, data):
        if self._in_ld:
            self._ld[-1] += data
        if self._in_title:
            self.title += data

    def _check_ld(self, raw):
        try:
            doc = json.loads(raw)
        except ValueError as exc:
            self.problems.append(f"invalid JSON-LD: {exc}")
            return
        if not isinstance(doc, (dict, list)) or (isinstance(doc, dict) and "@context" not in doc):
            self.problems.append("JSON-LD block is missing @context")

def read_file(path: Path) -> str:
    """Text of a repository file; stops the check with a clear message if it cannot be read."""
    try:
        return path.read_text(encoding="utf-8")
    except OSError as exc:
        sys.exit(f"check_site: cannot read {path.relative_to(ROOT)}: {exc}")


def html_files():
    """Return site pages, excluding service-owned verification token documents."""
    pages = []
    for path in ROOT.rglob("*.html"):
        if set(path.relative_to(ROOT).parts) & SKIP_DIRS:
            continue
        # Google Search Console verification files contain a plain token, not a
        # site page. Keep the token deployed, but do not validate or index it.
        try:
            if path.read_text(encoding="utf-8").lstrip().startswith("google-site-verification:"):
                continue
        except OSError as exc:
            print(f"Could not read {path}: {exc}", file=sys.stderr)
            continue
        pages.append(path)
    return sorted(pages)

def url_for(path: Path) -> str:
    """Return the public canonical URL under Netlify Pretty URLs."""
    rel = path.relative_to(ROOT).as_posix()
    if rel == "index.html":
        return SITE + "/"
    if rel.endswith("/index.html"):
        return f"{SITE}/{rel[:-len('index.html')]}"
    if rel.endswith(".html"):
        return f"{SITE}/{rel[:-5]}"
    return f"{SITE}/{rel}"

def resolve_internal(href: str, page: Path):
    """Return (target_file, fragment) for an internal href, or None for external/ignored links."""
    if href.startswith(("mailto:", "tel:", "javascript:", "data:")):
        return None
    u = urlparse(href)
    if u.scheme in ("http", "https"):
        if u.netloc != urlparse(SITE).netloc:
            return None
        path = u.path
    elif u.scheme or u.netloc:
        return None
    else:
        path = u.path
    if path == "":
        target = page
    elif path.startswith("/"):
        target = ROOT / path.lstrip("/")
    else:
        target = (page.parent / path)
    if target.is_dir() or path.endswith("/") or path == "/":
        target = target / "index.html"
    elif not target.exists() and not target.suffix:
        # Netlify Pretty URLs expose .html files without their suffix.
        html_candidate = target.with_suffix(".html")
        index_candidate = target / "index.html"
        if html_candidate.is_file():
            target = html_candidate
        elif index_candidate.is_file():
            target = index_candidate
    return target, u.fragment

def visible_text(fragment: str) -> str:
    """Text of an HTML fragment as a reader (or answer engine) sees it: tags dropped, entities decoded."""
    return " ".join(html.unescape(re.sub(r"<[^>]+>", "", fragment)).split())


def ld_nodes_all(source: str) -> list:
    """Every top-level JSON-LD node of a page, in order."""
    graph = []
    for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S):
        try:
            doc = json.loads(raw)
        except ValueError:
            continue  # reported by the general JSON-LD check
        graph += doc.get("@graph", [doc]) if isinstance(doc, dict) else doc
    return [node for node in graph if isinstance(node, dict)]


def ld_nodes(source: str) -> dict:
    """JSON-LD nodes of a page, keyed by @type (first node of each type wins)."""
    graph = ld_nodes_all(source)
    nodes = {}
    for node in graph:
        types = node.get("@type") if isinstance(node, dict) else None
        for name in types if isinstance(types, list) else [types]:
            nodes.setdefault(name, node)
    return nodes


# A question heading (h2/h3, never spanning into another heading) followed directly by its answer-lead paragraph.
ANSWER_LEAD = r'<h([23])\b[^>]*>((?:(?!</?h[1-6]\b).)*?)</h\1>\s*<p class="[^"]*\banswer-lead\b[^"]*">(.*?)</p>'


def check_faq(rel: str, source: str, nodes: dict) -> list:
    """FAQPage answers must say exactly what the visible FAQ says: schema that drifts from the page
    is misleading. Answers stay about 40-60 words, the length answer engines and voice assistants quote."""
    problems = []
    visible_faq = [(visible_text(q), visible_text(a)) for q, a in re.findall(
        r'<div class="(?:home|page)-faq-item">\s*<h3 id="[^"]+">(.*?)</h3>\s*<p class="(?:home|page)-faq-answer">(.*?)</p>', source, re.S)]
    faq = nodes.get("FAQPage")
    schema_faq = [(item.get("name", ""), item.get("acceptedAnswer", {}).get("text", "")) for item in (faq or {}).get("mainEntity", [])]
    if not visible_faq:
        problems.append(f"{rel}: missing the visible FAQ (#faq .home-faq-item / .page-faq-item)")
    elif schema_faq != visible_faq:
        problems.append(f"{rel}: FAQPage structured data does not match the visible FAQ questions and answers")
    # Google does not prescribe a fixed FAQ answer length. Keep schema aligned
    # with visible content; avoid arbitrary word-count targets.
    return problems


def check_answer_page(rel: str, source: str) -> list:
    """Pages written for answer engines (the homepage and the audience pages): an FAQ that matches its
    schema, an author and dates in the page's structured data, an optional speakable annotation,
    a breadcrumb on inner pages, an id on every heading and links to About and Privacy."""
    problems = []
    nodes = ld_nodes(source)
    problems += check_faq(rel, source, nodes)
    page = next((node for name, node in nodes.items() if name in ("WebPage", "ProfilePage", "CollectionPage", "ContactPage")), {})
    if not page:
        problems.append(f"{rel}: no WebPage-type node in the structured data")
    if rel != "index.html":
        if not (page.get("author") or {}).get("name"):
            problems.append(f"{rel}: page structured data needs an author with a name")
        if "BreadcrumbList" not in nodes or 'class="page-breadcrumb"' not in source:
            problems.append(f"{rel}: needs a visible breadcrumb and BreadcrumbList structured data")
        if 'href="/#about"' not in source:
            problems.append(f"{rel}: footer is missing the About link")
    if not page.get("datePublished") or not page.get("dateModified"):
        problems.append(f"{rel}: page structured data needs datePublished and dateModified")
    # Speakable is an optional, limited-availability feature, not a general
    # requirement for indexability or eligibility in Google Search.
    for tag, attrs in re.findall(r"<(h[1-6])\b([^>]*)>", source):
        if 'id="' not in attrs:
            problems.append(f"{rel}: <{tag}> without an id (every heading needs one for deep links)")
    if 'href="/privacy/"' not in source:
        problems.append(f"{rel}: missing the link to the privacy notice")
    return problems


def check_home_answers(source: str) -> list:
    """The homepage's one "last updated" signal. FAQ parity and page structure are checked
    separately. (HowTo markup was removed: Google retired HowTo rich results.)"""
    problems = check_answer_page("index.html", source)

    # One "last updated" date: the visible <time>, WebPage.dateModified and the sitemap's homepage lastmod.
    if not re.search(r'class="home-footer-updated">Last updated <time datetime="[\d-]+">', source):
        problems.append("index.html: the footer needs a visible 'Last updated' <time>")
    for href in ('href="#about"', 'href="#faq"', 'src="/assets/js/home.js"'):
        if href not in source:
            problems.append(f"index.html: missing {href}")
    return problems


def main() -> int:
    errors = []
    pages = {p: Page() for p in html_files()}
    ids_by_page = {}
    # Keep the homepage a compact navigation hub and ensure the Netlify contact form has one canonical location.
    homepage = ROOT / "index.html"
    if homepage.is_file():
        home_source = read_file(homepage)
        home_sections = re.findall(r'<section\b[^>]*\bid="([^"]+)"', home_source)
        expected_home_sections = {"hero", "about", "services-overview", "home-pathways", "featured-work", "how-to-start", "home-writing", "faq", "home-contact"}
        if set(home_sections) != expected_home_sections:
            errors.append(f"index.html: expected compact homepage sections {sorted(expected_home_sections)}, found {sorted(set(home_sections))}")
        # The H1 opens with the name; a role line may follow inside it.
        if not re.search(r'<h1\b[^>]*>\s*Aviral Goyal\b', home_source):
            errors.append("index.html: primary heading should identify Aviral Goyal")
        if re.search(r'<form\b', home_source, re.I):
            errors.append("index.html: move the long enquiry form to /contact/ to keep the homepage concise")
        errors += check_home_answers(home_source)
    contact_page = ROOT / "contact" / "index.html"
    contact_forms = []
    for page_path in pages:
        page_source = read_file(page_path)
        if re.search(r'<form\b[^>]*\bname=["\']contact["\']', page_source, re.I):
            contact_forms.append(page_path.relative_to(ROOT).as_posix())
    if contact_forms != ["contact/index.html"]:
        errors.append(f"expected one Netlify contact form in contact/index.html, found {contact_forms}")

    # Keep theme behavior consistent across every project and engineering-note detail page.
    detail_pages = [
        "projects/bgliin-ai.html",
        "projects/personal-wealth-monitoring.html",
        "projects/ai-data-analyst-agent.html",
        "articles/multi-camera-monitoring.html",
        "articles/auditable-portfolio-calculations.html",
    ]
    for rel in detail_pages:
        detail_path = ROOT / rel
        if not detail_path.is_file():
            errors.append(f"{rel}: missing detail page")
            continue
        detail_source = read_file(detail_path)
        for marker in (
            'localStorage.getItem("theme") === "dark"',
            'id="modeToggle"',
            'body.classList.toggle("dark")',
            'name="theme-color" content="#f5f3ee"',
        ):
            if marker not in detail_source:
                errors.append(f"{rel}: missing shared theme behavior marker {marker}")

    # Case studies carry one sticky enquiry bar that repeats the page's closing call to action
    # (same contact topic), plus its stylesheet and progressive-enhancement module.
    enquiry_script = ROOT / "assets" / "js" / "enquiry-context.js"
    known_topics = set(re.findall(r'^\s*"?([\w-]+)"?: \{ type:', read_file(enquiry_script), re.M)) if enquiry_script.is_file() else set()
    for rel in ("projects/bgliin-ai.html", "projects/personal-wealth-monitoring.html", "projects/ai-data-analyst-agent.html"):
        page = ROOT / rel
        if not page.is_file():
            continue
        source = read_file(page)
        bars = re.findall(r'<aside class="enquiry-bar"[^>]*>(.*?)</aside>', source, re.S)
        if len(bars) != 1:
            errors.append(f"{rel}: expected one sticky enquiry bar, found {len(bars)}")
            continue
        if not re.search(r'<aside class="enquiry-bar" data-enquiry-bar aria-label="[^"]+" hidden>', source):
            errors.append(f"{rel}: enquiry bar must be labelled and start hidden (revealed by enquiry-bar.js)")
        bar_topics = re.findall(r'href="/contact/\?topic=([\w-]+)"', bars[0])
        actions = re.search(r'<div class="actions">(.*?)</div>', source, re.S)
        closing_topics = re.findall(r'href="/contact/\?topic=([\w-]+)"', actions.group(1)) if actions else []
        if len(bar_topics) != 1 or bar_topics != closing_topics[:1]:
            errors.append(f"{rel}: enquiry bar topic {bar_topics} should match the closing call to action {closing_topics[:1]}")
        elif known_topics and bar_topics[0] not in known_topics:
            errors.append(f"{rel}: enquiry bar topic {bar_topics[0]} is not listed in enquiry-context.js")
        for required in ('href="/assets/css/enquiry-bar.css"', 'src="/assets/js/enquiry-bar.js"', "data-enquiry-bar-close"):
            if required not in source:
                errors.append(f"{rel}: enquiry bar is missing {required}")
    for rel, guards in (
        ("assets/js/enquiry-bar.js", ("IntersectionObserver", "sessionStorage", 'position === "fixed"')),
        ("assets/css/enquiry-bar.css", (".enquiry-bar[hidden]", "@media (prefers-reduced-motion: reduce)", "@media (max-width: 680px)", "@media print")),
    ):
        asset = ROOT / rel
        if not asset.is_file():
            errors.append(f"{rel}: enquiry bar file not found")
            continue
        asset_source = read_file(asset)
        for required in guards:
            if required not in asset_source:
                errors.append(f"{rel}: missing fallback/responsive rule {required}")

    case_css_path = ROOT / "case-study.css"
    if not case_css_path.is_file():
        errors.append("case-study.css not found")
    else:
        case_css = read_file(case_css_path)
        for marker in ("body.dark", "--case-bg:#121714", ".mode-toggle"):
            if marker not in case_css:
                errors.append(f"case-study.css: missing shared theme rule {marker}")

    # SVG architecture diagrams must fit the responsive card frame instead of being cropped.
    home_css_path = ROOT / "home-index.css"
    projects_css_path = ROOT / "editorial.css"
    if not home_css_path.is_file() or "object-fit: contain;" not in read_file(home_css_path) or "position: absolute;" not in read_file(home_css_path):
        errors.append("home-index.css: featured project diagrams must use a positioned contain-fit image")
    if not projects_css_path.is_file() or "object-fit:contain;" not in read_file(projects_css_path) or "position:absolute;" not in read_file(projects_css_path):
        errors.append("editorial.css: catalogue project diagrams must use a positioned contain-fit image")

    # Synthetic project gallery must use the three local, self-contained preview assets.
    project_page = ROOT / "projects" / "index.html"
    if not project_page.is_file():
        errors.append("projects/index.html not found")
    else:
        project_source = read_file(project_page)
        for marker in (
            'id="project-ui-previews"',
            'id="project-preview-dialog"',
            'class="project-gallery-open"',
            'data-caption=',
        ):
            if marker not in project_source:
                errors.append(f"projects/index.html: missing gallery marker {marker}")
        for preview in (
            "assets/illustrations/wealth-monitoring.svg",
            "assets/illustrations/industrial-vision.svg",
            "assets/illustrations/data-analyst.svg",
        ):
            if preview not in project_source:
                errors.append(f"projects/index.html: missing gallery image reference {preview}")
            elif not (ROOT / preview).is_file():
                errors.append(f"projects/index.html: missing gallery image file {preview}")

    # Layout regressions reported from the PR preview: image ratios, catalogue contrast and recruiter portrait sizing.
    gallery_css_path = ROOT / "project-gallery.css"
    if gallery_css_path.is_file():
        gallery_css = read_file(gallery_css_path)
        for marker in (
            ".project-gallery-media {",
            "aspect-ratio: 16 / 9;",
            "height: auto !important;",
            "width: 100% !important;",
            "object-fit: contain;",
            "#project-catalogue .projects-subhead",
            "#project-catalogue .project-links > a.project-btn",
            "color: #17211a !important;",
            "background: #ffffff !important;",
            "body.dark #project-catalogue .project-links > a.project-btn",
        ):
            if marker not in gallery_css:
                errors.append(f"project-gallery.css: missing responsive/theme rule {marker}")
    else:
        errors.append("project-gallery.css: gallery stylesheet not found")

    project_source = read_file(ROOT / "projects" / "index.html") if (ROOT / "projects" / "index.html").is_file() else ""
    if 'href="/project-gallery.css?v=20261119-4"' not in project_source:
        errors.append("projects/index.html: gallery stylesheet cache-busting version is missing")
    if project_source.count('class="project-gallery-media"') != 3:
        errors.append("projects/index.html: all three gallery screenshots must use the fixed-ratio media wrapper")

    resume_source = read_file(ROOT / "resume" / "index.html") if (ROOT / "resume" / "index.html").is_file() else ""
    if not re.search(r'href="/audience-pages\.css\?v=\d{8}[^"]*"', resume_source):
        errors.append("resume/index.html: portrait stylesheet cache-busting version is missing")

    portrait_css_path = ROOT / "audience-pages.css"
    if portrait_css_path.is_file():
        portrait_css = read_file(portrait_css_path)
        for marker in (
            ".audience-profile img",
            "grid-template-columns: minmax(0, 1fr);",
            "width: 230px !important;",
            "height: 287.5px !important;",
            "width: 190px !important;",
            "height: 237.5px !important;",
            "width: 112px !important;",
            "height: 140px !important;",
        ):
            if marker not in portrait_css:
                errors.append(f"audience-pages.css: recruiter portrait ratio rule missing {marker}")
    else:
        errors.append("audience-pages.css not found")

    for rel in ("thank-you.html", "404.html"):
        utility = ROOT / rel
        if not utility.is_file():
            errors.append(f"{rel}: utility page not found")
            continue
        utility_source = read_file(utility)
        for marker in (
            'localStorage.getItem("theme") === "dark"',
            'id="modeToggle"',
            'body.classList.toggle("dark")',
            'name="theme-color" content="#f5f3ee"',
        ):
            if marker not in utility_source:
                errors.append(f"{rel}: missing shared theme behavior marker {marker}")

    for path in ("project-gallery.css", "project-gallery.scss"):
        if not (ROOT / path).is_file():
            errors.append(f"{path}: gallery stylesheet not found")

    for p, parser in pages.items():
        source = read_file(p)
        parser.feed(source)
        parser.close()
        rel = p.relative_to(ROOT).as_posix()
        gtm_script = f"https://www.googletagmanager.com/gtm.js?id={GTM_CONTAINER}"
        if source.count(gtm_script) != 1:
            errors.append(f"{rel}: expected exactly one Google tag script for {GTM_CONTAINER}")
        if "window.dataLayer = window.dataLayer || [];" not in source or "function gtag()" not in source:
            errors.append(f"{rel}: missing Google tag dataLayer initialization")
        if rel == "resume/index.html" and '"@type":"ProfilePage"' not in source:
            errors.append(f"{rel}: missing ProfilePage structured data")
        ids_by_page[p] = set(parser.ids)

    indexable = []
    for p, pg in pages.items():
        rel = p.relative_to(ROOT).as_posix()
        noindex = "noindex" in pg.metas.get("robots", "")
        if not pg.title.strip():
            errors.append(f"{rel}: missing <title>")
        description = pg.metas.get("description", "").strip()
        if not description and not noindex:
            errors.append(f"{rel}: missing meta description")
        elif description and not noindex and not (70 <= len(description) <= 160):
            errors.append(f"{rel}: meta description length {len(description)} is outside 70–160 characters")
        if not noindex:
            for social_key in ("og:title", "og:description", "og:url", "og:image", "twitter:card", "twitter:title", "twitter:description", "twitter:image"):
                if not pg.metas.get(social_key):
                    errors.append(f"{rel}: missing {social_key} metadata")
            if pg.metas.get("twitter:card") != "summary_large_image":
                errors.append(f"{rel}: twitter:card should be summary_large_image")
        if pg.h1 < 1 and rel not in ("thank-you.html", "404.html"):
            errors.append(f"{rel}: no <h1>")
        if pg.h1 > 1:
            errors.append(f"{rel}: {pg.h1} <h1> elements (expected 1)")
        if not noindex:
            indexable.append(p)
            if pg.canonical_count != 1:
                errors.append(f"{rel}: expected exactly one canonical link, found {pg.canonical_count}")
            elif pg.canonical != url_for(p):
                errors.append(f"{rel}: canonical {pg.canonical} does not exactly match {url_for(p)}")
        errors += [f"{rel}: {m}" for m in pg.problems]
        if pg.stack:
            errors.append(f"{rel}: unclosed tags: {[t for t, _ in pg.stack]}")
        dup = sorted({i for i in pg.ids if pg.ids.count(i) > 1})
        if dup:
            errors.append(f"{rel}: duplicate ids {dup}")
        if pg.imgs_missing_alt:
            errors.append(f"{rel}: {pg.imgs_missing_alt} <img> without alt")
        for href in pg.blank_without_noopener:
            errors.append(f"{rel}: target=_blank without rel=noopener -> {href}")
        for key in ("og:image", "twitter:image"):
            val = pg.metas.get(key)
            if val and val.startswith(SITE):
                f = ROOT / urlparse(val).path.lstrip("/")
                if not f.is_file():
                    errors.append(f"{rel}: {key} points at missing file {val}")
        for href in pg.links:
            hit = resolve_internal(href, p)
            if hit is None:
                continue
            target, frag = hit
            if not target.exists():
                errors.append(f"{rel}: broken internal link {href}")
            elif frag and target.suffix == ".html":
                tid = ids_by_page.get(target)
                if tid is not None and frag not in tid:
                    errors.append(f"{rel}: link {href} -> missing #{frag} in {target.relative_to(ROOT)}")

    # The two articles reported in Search Console must have one exact, self-referential
    # canonical across HTML, Open Graph, Article JSON-LD, sitemap and internal links.
    target_articles = {
        "articles/multi-camera-monitoring.html": f"{SITE}/articles/multi-camera-monitoring",
        "articles/auditable-portfolio-calculations.html": f"{SITE}/articles/auditable-portfolio-calculations",
    }
    for rel, canonical in target_articles.items():
        article_path = ROOT / rel
        parser = pages.get(article_path)
        if parser is None:
            errors.append(f"{rel}: target article page not found")
            continue
        if parser.canonical_count != 1 or parser.canonical != canonical:
            errors.append(f"{rel}: expected one self-canonical URL {canonical}")
        if parser.metas.get("og:url") != canonical:
            errors.append(f"{rel}: og:url must match canonical {canonical}")
        article_node = next((node for node in ld_nodes_all(read_file(article_path))
                             if node.get("@type") in ("Article", "NewsArticle", "BlogPosting")), None)
        if not article_node:
            errors.append(f"{rel}: missing Article structured data")
        else:
            if article_node.get("url") != canonical or article_node.get("mainEntityOfPage") != canonical:
                errors.append(f"{rel}: Article url and mainEntityOfPage must match canonical {canonical}")
        if "noindex" in parser.metas.get("robots", "").lower():
            errors.append(f"{rel}: target article must remain indexable")
    article_index = ROOT / "articles" / "index.html"
    if article_index.is_file():
        index_source = read_file(article_index)
        for canonical in target_articles.values():
            path = urlparse(canonical).path
            if f'href="{path}"' not in index_source:
                errors.append(f"articles/index.html: missing canonical internal link {path}")
    redirect_path = ROOT / "_redirects"
    redirect_text = read_file(redirect_path) if redirect_path.is_file() else ""
    for rel, canonical in target_articles.items():
        legacy = "/" + rel
        target = urlparse(canonical).path
        if not re.search(r"^" + re.escape(legacy) + r"\s+" + re.escape(target) + r"\s+301$", redirect_text, re.M):
            errors.append(f"_redirects: missing permanent redirect {legacy} -> {target}")
    netlify_text = read_file(ROOT / "netlify.toml") if (ROOT / "netlify.toml").is_file() else ""
    if not re.search(r"(?m)^\[build\.processing\.html\]\s*\n\s*pretty_urls\s*=\s*true\s*$", netlify_text):
        errors.append("netlify.toml: explicitly enable pretty_urls=true to consolidate .html aliases")

    # Search Console's newly discovered URLs: lock down their indexability signals,
    # structured-data identity, sitemap membership and discovery links as regressions.
    target_discovered_pages = {
        "projects/index.html": (f"{SITE}/projects/", "CollectionPage", ("index.html", "services/index.html")),
        # Project case studies publish schema.org TechArticle nodes.
        # Validate their actual, more-specific type instead of requiring generic Article.
        "projects/ai-data-analyst-agent.html": (f"{SITE}/projects/ai-data-analyst-agent", "TechArticle", ("index.html", "projects/index.html", "resume/index.html", "services/index.html")),
        "projects/bgliin-ai.html": (f"{SITE}/projects/bgliin-ai", "TechArticle", ("index.html", "projects/index.html", "resume/index.html", "services/index.html")),
        "projects/personal-wealth-monitoring.html": (f"{SITE}/projects/personal-wealth-monitoring", "TechArticle", ("index.html", "projects/index.html", "resume/index.html", "services/index.html")),
        "resume/index.html": (f"{SITE}/resume/", "ProfilePage", ("index.html", "projects/index.html", "services/index.html")),
        "services/3d-scroll-websites/index.html": (f"{SITE}/services/3d-scroll-websites/", "WebPage", ("index.html", "projects/index.html", "services/index.html")),
    }
    for rel, (canonical, schema_type, linking_pages) in target_discovered_pages.items():
        page_path = ROOT / rel
        parser = pages.get(page_path)
        if parser is None:
            errors.append(f"{rel}: Search Console target page not found")
            continue
        if "noindex" in parser.metas.get("robots", "").lower():
            errors.append(f"{rel}: Search Console target page must remain indexable")
        if parser.canonical_count != 1 or parser.canonical != canonical:
            errors.append(f"{rel}: expected exactly one self-canonical URL {canonical}")
        if parser.metas.get("og:url") != canonical:
            errors.append(f"{rel}: og:url must match canonical {canonical}")
        nodes = ld_nodes_all(read_file(page_path))
        page_node = next((node for node in nodes if node.get("@type") == schema_type), None)
        if not page_node:
            errors.append(f"{rel}: missing {schema_type} structured data")
        elif page_node.get("url") != canonical:
            errors.append(f"{rel}: {schema_type}.url must match canonical {canonical}")
        for source_rel in linking_pages:
            source_path = ROOT / source_rel
            if not source_path.is_file():
                errors.append(f"{rel}: expected discovery source {source_rel} is missing")
                continue
            source = read_file(source_path)
            target_path = urlparse(canonical).path
            if f'href="{target_path}"' not in source:
                errors.append(f"{source_rel}: missing internal link to {target_path}")

    # sitemap <-> files
    sm = ROOT / "sitemap.xml"
    if sm.is_file():
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locations = [e.text.strip() for e in ET.parse(sm).getroot().findall("s:url/s:loc", ns) if e.text]
        listed = set(locations)
        if len(locations) != len(listed):
            errors.append("sitemap.xml: duplicate URL entries found")
        wanted = {url_for(p) for p in indexable}
        for missing in sorted(wanted - listed):
            errors.append(f"sitemap.xml: missing {missing}")
        for extra in sorted(listed - wanted):
            errors.append(f"sitemap.xml: lists {extra} but no indexable page matches")
    else:
        errors.append("sitemap.xml not found")

    # Crawler discovery and browser identity assets.
    robots = ROOT / "robots.txt"
    if not robots.is_file():
        errors.append("robots.txt not found")
    else:
        directives = {line.strip() for line in read_file(robots).splitlines()}
        expected_sitemap = f"Sitemap: {SITE}/sitemap.xml"
        if expected_sitemap not in directives:
            errors.append(f"robots.txt: missing {expected_sitemap}")
        if "User-agent: *" not in directives or "Allow: /" not in directives:
            errors.append("robots.txt: public crawl access must remain allowed")

    llms = ROOT / "llms.txt"
    if not llms.is_file():
        errors.append("llms.txt not found")
    elif "https://aviral-goyal.netlify.app/services/3d-scroll-websites/" not in read_file(llms):
        errors.append("llms.txt: missing canonical 3D service URL")

    idx = ROOT / "index.html"
    favicon = ROOT / "favicon.svg"
    if not favicon.is_file():
        errors.append("favicon.svg not found")
    elif idx.is_file() and 'rel="icon" type="image/svg+xml" href="/favicon.svg"' not in read_file(idx):
        errors.append('index.html: missing SVG favicon link')

    # Legacy .html URLs should permanently redirect to their clean canonical paths.
    redirects_file = ROOT / "_redirects"
    required_redirects = {
        ("/index.html", "/", "301"),
        ("/projects/index.html", "/projects/", "301"),
        ("/services/index.html", "/services/", "301"),
        ("/resume/index.html", "/resume/", "301"),
        ("/articles/index.html", "/articles/", "301"),
        ("/contact/index.html", "/contact/", "301"),
        ("/privacy/index.html", "/privacy/", "301"),
        ("/sitemap/index.html", "/sitemap/", "301"),
        ("/ai-info/index.html", "/ai-info/", "301"),
        ("/projects/bgliin-ai.html", "/projects/bgliin-ai", "301"),
        ("/projects/visioncount-multi-model.html", "/projects/visioncount-multi-model", "301"),
        ("/projects/tcs-power-bi-stock-analysis.html", "/projects/tcs-power-bi-stock-analysis", "301"),
        ("/projects/personal-wealth-monitoring.html", "/projects/personal-wealth-monitoring", "301"),
        ("/projects/ai-data-analyst-agent.html", "/projects/ai-data-analyst-agent", "301"),
        ("/articles/multi-camera-monitoring.html", "/articles/multi-camera-monitoring", "301"),
        ("/articles/auditable-portfolio-calculations.html", "/articles/auditable-portfolio-calculations", "301"),
        ("/articles/django-rest-framework-family-scoped-access.html", "/articles/django-rest-framework-family-scoped-access", "301"),
        ("/articles/duplicate-safe-data-imports.html", "/articles/duplicate-safe-data-imports", "301"),
        ("/articles/power-bi-indian-digit-grouping-and-summed-prices.html", "/articles/power-bi-indian-digit-grouping-and-summed-prices", "301"),
        ("/articles/power-bi-project-cost-india.html", "/articles/power-bi-project-cost-india", "301"),
        ("/services/factory-camera-counting/index.html", "/services/factory-camera-counting/", "301"),
        ("/services/3d-scroll-websites/index.html", "/services/3d-scroll-websites/", "301"),
    }
    if not redirects_file.is_file():
        errors.append("_redirects not found")
    else:
        actual_redirects = set()
        for line in read_file(redirects_file).splitlines():
            parts = line.split()
            if len(parts) >= 3 and parts[0] and not parts[0].startswith("#"):
                actual_redirects.add((parts[0], parts[1], parts[2]))
        for source, target, code in sorted(required_redirects - actual_redirects):
            errors.append(f"_redirects: missing permanent redirect {source} -> {target} ({code})")

    # Audience pages SAGE audits as answer sources: FAQ = schema, author, dates, breadcrumb, heading ids.
    for rel in ("resume/index.html", "projects/index.html", "services/index.html", "articles/index.html", "contact/index.html",
                "services/factory-camera-counting/index.html"):
        page = ROOT / rel
        if page.is_file():
            errors += check_answer_page(rel, read_file(page))
        else:
            errors.append(f"{rel}: page not found")

    # Article detail pages use a Google-supported Article vocabulary type.
    # Keep author, headline, image and publication dates present and regression-tested.
    article_pages = (
        "articles/multi-camera-monitoring.html",
        "articles/auditable-portfolio-calculations.html",
        "articles/django-rest-framework-family-scoped-access.html",
        "articles/duplicate-safe-data-imports.html",
        "articles/power-bi-indian-digit-grouping-and-summed-prices.html",
        "articles/power-bi-project-cost-india.html",
    )
    for rel in article_pages:
        article_path = ROOT / rel
        if not article_path.is_file():
            errors.append(f"{rel}: article detail page not found")
            continue
        article = next((node for node in ld_nodes_all(read_file(article_path))
                        if node.get("@type") in ("Article", "NewsArticle", "BlogPosting")), None)
        if not article:
            errors.append(f"{rel}: missing Google-supported Article structured data type")
            continue
        for field in ("headline", "image", "datePublished", "dateModified", "mainEntityOfPage"):
            if not article.get(field):
                errors.append(f"{rel}: Article structured data is missing {field}")
        author = article.get("author") or {}
        if author.get("@type") != "Person" or not author.get("name") or not author.get("url"):
            errors.append(f"{rel}: Article author needs Person, name and url")

    # One "last updated" signal per page: the visible <time>, the structured data's dateModified and
    # the sitemap's lastmod must agree, so answer engines are never told two different dates.
    sitemap_dates = dict(re.findall(r"<loc>([^<]+)</loc><lastmod>([\d-]+)</lastmod>", read_file(ROOT / "sitemap.xml"))) if (ROOT / "sitemap.xml").is_file() else {}
    for page_path in pages:
        page_source = read_file(page_path)
        shown = set(re.findall(r'Last updated <time datetime="([\d-]+)">', page_source))
        if not shown:
            continue
        rel = page_path.relative_to(ROOT).as_posix()
        modified = set(re.findall(r'"dateModified":\s*"([\d-]+)"', page_source))
        lastmod = sitemap_dates.get(url_for(page_path))
        dates = shown | modified | ({lastmod} if lastmod else set())
        if len(dates) != 1 or not modified or not lastmod:
            errors.append(f"{rel}: visible 'Last updated', dateModified and sitemap lastmod must all be set and equal (found {sorted(dates)})")

    # Answer-first sections: require question-shaped headings and a directly following
    # answer paragraph, but do not impose an unsupported word-count target.
    for page_path in pages:
        page_source = read_file(page_path)
        rel = page_path.relative_to(ROOT).as_posix()
        for _, heading, answer in re.findall(ANSWER_LEAD, page_source, re.S):
            if not visible_text(heading).endswith("?"):
                errors.append(f"{rel}: heading '{visible_text(heading)}' before an answer-lead should be a question")
        if page_source.count("answer-lead") != len(re.findall(ANSWER_LEAD, page_source, re.S)) + page_source.count('".answer-lead"'):
            errors.append(f"{rel}: every answer-lead paragraph must follow its question heading directly")

    # Privacy notice: dated, reachable from every site footer and from the form that collects data.
    privacy_page = ROOT / "privacy" / "index.html"
    if not privacy_page.is_file():
        errors.append("privacy/index.html: privacy notice not found")
    else:
        privacy_source = read_file(privacy_page)
        modified = re.search(r'"dateModified": "([\d-]+)"', privacy_source)
        if not modified or f'Last updated <time datetime="{modified.group(1)}">' not in privacy_source:
            errors.append("privacy/index.html: the visible 'Last updated' <time> must match WebPage dateModified")
    for rel in ("index.html", "contact/index.html", "projects/index.html", "services/index.html",
                "services/3d-scroll-websites/index.html", "services/factory-camera-counting/index.html",
                "resume/index.html", "articles/index.html"):
        page = ROOT / rel
        if page.is_file() and 'href="/privacy/"' not in read_file(page):
            errors.append(f"{rel}: footer is missing the link to the privacy notice")
    contact_source = read_file(contact_page) if contact_page.is_file() else ""
    if 'class="form-privacy-note"' in contact_source and not re.search(r'class="form-privacy-note">[^<]*(?:<(?!/p>)[^<]*)*href="/privacy/"', contact_source):
        errors.append("contact/index.html: the form's privacy note should link to the privacy notice")

    # Sitemap URLs should be absolute HTTPS URLs on the configured site.
    if sm.is_file():
        for loc in listed:
            u = urlparse(loc)
            if u.scheme != "https" or u.netloc != urlparse(SITE).netloc:
                errors.append(f"sitemap.xml: unexpected URL {loc}")

    # local assets referenced from index.html
    idx = ROOT / "index.html"
    if idx.is_file():
        for ref in re.findall(r'(?:src|srcset|href)="([^"#?]+\.(?:jpg|jpeg|png|webp|pdf|svg))"', read_file(idx)):
            if ref.startswith(("http://", "https://")):
                continue
            if not (ROOT / ref.lstrip("/")).is_file():
                errors.append(f"index.html: referenced file missing: {ref}")


    homepage_source = read_file(ROOT / "index.html") if (ROOT / "index.html").is_file() else ""
    for required in ('data-scene-section', 'data-three-scene', 'assets/js/three-d-scene.js', '/assets/3d-experience-poster.svg'):
        if required not in homepage_source:
            errors.append(f"index.html: missing homepage 3D progressive-enhancement marker {required}")

    # Progressive-enhancement contract for the 3D service page.
    three_d_page = ROOT / "services" / "3d-scroll-websites" / "index.html"
    if not three_d_page.is_file():
        errors.append("3D service page not found")
    else:
        three_d_source = read_file(three_d_page)
        for required in (
            'data-three-scene',
            'data-scene-section',
            '/assets/3d-experience-poster.svg',
            '"@type":"Service"',
        ):
            if required not in three_d_source:
                errors.append(f"3D service page: missing progressive-enhancement/schema marker {required}")
    three_d_css = ROOT / "services" / "three-d-scroll-websites.css"
    if not three_d_css.is_file():
        errors.append("3D service stylesheet not found")
    else:
        style_source = read_file(three_d_css)
        for required in ("@media(max-width:620px)", "@media(prefers-reduced-motion:reduce)"):
            if required not in style_source:
                errors.append(f"3D service stylesheet: missing responsive/accessibility rule {required}")

    # The engineering figure is shared by both 3D pages. Its HTML must stay complete without
    # JavaScript: a static drawing for each theme and a described, focusable control per layer.
    scene_css = ROOT / "assets" / "css" / "engineering-scene.css"
    if not scene_css.is_file():
        errors.append("assets/css/engineering-scene.css not found")
    else:
        scene_style = read_file(scene_css)
        for required in ("scene-poster", "@media (max-width: 979px)", "@media (prefers-reduced-motion: reduce)", "--scene-ink"):
            if required not in scene_style:
                errors.append(f"engineering-scene.css: missing fallback/responsive rule {required}")
    for rel in ("assets/3d-experience-poster.svg", "assets/3d-experience-poster-dark.svg"):
        if not (ROOT / rel).is_file():
            errors.append(f"{rel}: static drawing not found (run node scripts/render_scene_poster.mjs)")
    for module in ("system-model.js", "system-renderer.js", "layer-inspector.js", "leader-lines.js"):
        if not (ROOT / "assets" / "js" / "scene" / module).is_file():
            errors.append(f"assets/js/scene/{module}: 3D scene module not found")
    for rel, source in (("index.html", homepage_source), ("services/3d-scroll-websites/index.html", three_d_source if three_d_page.is_file() else "")):
        page_ids = set(re.findall(r'\bid="([^"]+)"', source))
        nodes = re.findall(r'<button\b[^>]*\bdata-scene-node="([^"]+)"[^>]*>', source)
        if len(nodes) != 6:
            errors.append(f"{rel}: expected 6 engineering layer controls, found {len(nodes)}")
        for button in re.findall(r'<button\b[^>]*\bdata-scene-node="[^"]+"[^>]*>', source):
            described = re.search(r'aria-describedby="([^"]+)"', button)
            if not described or described.group(1) not in page_ids:
                errors.append(f"{rel}: layer control without an existing aria-describedby target: {button[:80]}")
    three_d_script = ROOT / "assets" / "js" / "three-d-scene.js"
    if not three_d_script.is_file():
        errors.append("3D scene module not found")
    else:
        scene_source = read_file(three_d_script)
        for required in (
            "prefers-reduced-motion",
            "IntersectionObserver",
            "visibilitychange",
            "saveData",
            "deviceMemory",
            "cdn.jsdelivr.net/npm/three@0.180.0",
        ):
            if required not in scene_source:
                errors.append(f"3D scene module: missing fallback/performance guard {required}")
    # Page plates: every page other than the homepage carries one live 3D plate with a static
    # drawing for each theme, the shared stylesheet and the progressive-enhancement module.
    page_plates = {
        "projects/index.html": "projects",
        "projects/bgliin-ai.html": "bgliin",
        "projects/personal-wealth-monitoring.html": "pwms",
        "projects/ai-data-analyst-agent.html": "analyst",
        "projects/visioncount-multi-model.html": "visioncount",
        "projects/tcs-power-bi-stock-analysis.html": "tcs",
        "services/index.html": "services",
        "services/3d-scroll-websites/index.html": "web3d",
        "services/factory-camera-counting/index.html": "bgliin",
        "resume/index.html": "skills",
        "articles/index.html": "articles",
        "articles/multi-camera-monitoring.html": "multicam",
        "articles/auditable-portfolio-calculations.html": "audit",
        "contact/index.html": "contact",
        "privacy/index.html": "privacy",
        "404.html": "notfound",
        "thank-you.html": "delivered",
    }
    models_path = ROOT / "assets" / "js" / "scene" / "page-models.js"
    models_source = read_file(models_path) if models_path.is_file() else ""
    if not models_source:
        errors.append("assets/js/scene/page-models.js: page plate models not found")
    for rel, model in page_plates.items():
        page = ROOT / rel
        if not page.is_file():
            continue
        source = read_file(page)
        scenes = re.findall(r'data-page-scene="([^"]+)"', source)
        if scenes != [model]:
            errors.append(f"{rel}: expected one page plate data-page-scene=\"{model}\", found {scenes}")
        # Static-only plates (case studies) show an editorial illustration instead of the generated posters.
        drawings = ('/assets/illustrations/',) if "data-scene-static-only" in source else (f'/assets/posters/{model}.svg', f'/assets/posters/{model}-dark.svg')
        for required in ('/assets/css/page-scene.css', 'src="/assets/js/page-scene.js"', *drawings, 'data-scene-viewport'):
            if required not in source:
                errors.append(f"{rel}: page plate is missing {required}")
        if f"MODELS.{model} = " not in models_source:
            errors.append(f"{rel}: page plate model {model} is not defined in page-models.js")
        for theme_suffix in ("", "-dark"):
            if not (ROOT / "assets" / "posters" / f"{model}{theme_suffix}.svg").is_file():
                errors.append(f"assets/posters/{model}{theme_suffix}.svg: static drawing not found (run node scripts/render_page_posters.mjs)")
    if "data-page-scene" in homepage_source:
        errors.append("index.html: the homepage keeps the engineering figure; it should not also carry a page plate")
    for rel in ("assets/js/page-scene.js", "assets/js/depth-tilt.js", "assets/js/scene/page-renderer.js", "assets/css/page-scene.css"):
        if not (ROOT / rel).is_file():
            errors.append(f"{rel}: page plate file not found")
    plate_script = ROOT / "assets" / "js" / "page-scene.js"
    if plate_script.is_file():
        plate_source = read_file(plate_script)
        for required in ("prefers-reduced-motion", "IntersectionObserver", "visibilitychange", "saveData", "deviceMemory", "failIfMajorPerformanceCaveat", "cdn.jsdelivr.net/npm/three@0.180.0"):
            if required not in plate_source:
                errors.append(f"page plate module: missing fallback/performance guard {required}")
    plate_css = ROOT / "assets" / "css" / "page-scene.css"
    if plate_css.is_file():
        plate_style = read_file(plate_css)
        for required in ("--scene-ink", "page-figure-poster", "@media (prefers-reduced-motion: reduce)", "@media (max-width: 560px)", "@media print"):
            if required not in plate_style:
                errors.append(f"page-scene.css: missing fallback/responsive rule {required}")

    netlify_config = ROOT / "netlify.toml"
    if not netlify_config.is_file() or 'publish = "."' not in read_file(netlify_config):
        errors.append('netlify.toml: static site must publish the repository root')

    lighthouse_config = ROOT / "lighthouserc.json"
    if not lighthouse_config.is_file():
        errors.append("lighthouserc.json not found")
    else:
        try:
            json.loads(read_file(lighthouse_config))
        except ValueError as exc:
            errors.append(f"lighthouserc.json: invalid JSON: {exc}")

    # entitymap.json is the one place the person's profiles and name variants are written down:
    # every Person node that lists them must agree with it, and every page it maps must exist.
    try:
        entity_map = json.loads((ROOT / "entitymap.json").read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        errors.append(f"entitymap.json: cannot read: {exc}")
        entity_map = None
    if entity_map:
        person = entity_map["person"]
        for p in pages:
            for node in ld_nodes_all(read_file(p)):
                if node.get("@type") != "Person" or node.get("@id") != person["@id"] or "sameAs" not in node:
                    continue
                rel = p.relative_to(ROOT).as_posix()
                if node["sameAs"] != person["sameAs"]:
                    errors.append(f"{rel}: Person sameAs differs from entitymap.json")
                if node.get("alternateName") != person["alternateName"]:
                    errors.append(f"{rel}: Person alternateName differs from entitymap.json")
        mapped = {u.split("#")[0] for t in entity_map["topics"] for u in [t["hub"], *t["pages"]]}
        mapped |= {project["url"] for project in entity_map["projects"]}
        for url in sorted(mapped - (listed if sm.is_file() else set())):
            errors.append(f"entitymap.json: {url} is not an indexable page in sitemap.xml")

    if errors:
        print(f"{len(errors)} problem(s) found:")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK: {len(pages)} page(s) checked, sitemap and internal links consistent.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
