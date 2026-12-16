#!/usr/bin/env python3
"""Render the 1200x630 social preview card for every page that has a 3D plate.

A shared link (LinkedIn, WhatsApp, Slack, X) then previews the page's own title and plate
instead of the generic homepage image. Text comes from each page; the drawing is the page's
static plate (assets/posters/<id>.svg), so the card matches what visitors see.

Unlike the other scripts this one needs a browser to rasterise the card:

    pip install playwright && playwright install chromium
    python3 scripts/render_social_cards.py            # all cards
    python3 scripts/render_social_cards.py bgliin      # one card
    CHROME_PATH=/usr/bin/google-chrome python3 scripts/render_social_cards.py   # use an installed Chrome

Output: assets/social/<id>.jpg. Re-run after changing a page title or its plate.
"""
import asyncio
import base64
import html
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "assets" / "social"
WIDTH, HEIGHT = 1200, 630

# id: (page, eyebrow, title, summary, plate caption)
CARDS = {
    "projects": ("projects/index.html", "Selected work · Case studies", "Projects built around real problems.",
                 "Industrial computer vision, full-stack applications, financial data workflows and AI-assisted analytics.",
                 "Plate 02 — Three systems, one practice"),
    "bgliin": ("projects/bgliin-ai.html", "Case study · Computer vision", "BGLIIN.AI",
               "Camera feeds to production insight with RTSP capture, YOLOv8, OpenCV, Django and Angular.",
               "Plate 03 — Capture to dashboard"),
    "pwms": ("projects/personal-wealth-monitoring.html", "Case study · Full-stack application", "Personal Wealth Monitoring System",
             "Holdings, transactions, mutual funds and SIPs in one Django and Angular application.",
             "Plate 04 — Ledger to report"),
    "analyst": ("projects/ai-data-analyst-agent.html", "Case study · Data exploration prototype", "AI Data Analyst Agent",
                "Profiles CSV and Excel files and answers simple typed questions with Pandas; no language model.",
                "Plate 05 — Upload to answer"),
    "visioncount": ("projects/visioncount-multi-model.html", "Case study · Computer vision", "VisionCount Multi-Model",
                    "One YOLOv8 model per RTSP camera, CSV count logs and Streamlit dashboards.",
                    "Plate 14 — One camera, one model"),
    "tcs": ("projects/tcs-power-bi-stock-analysis.html", "Case study · Power BI", "TCS stock analysis in Power BI",
            "Six yearly NSE exports combined in Pandas and explored in a three-page Power BI report.",
            "Plate 15 — Six exports, one report"),
    "services": ("services/index.html", "Freelance services · Remote", "Web, data and AI solutions shaped around real work.",
                 "Websites, full-stack applications, Power BI dashboards and applied AI for clients in India and internationally.",
                 "Plate 06 — Three areas of practice"),
    "web3d": ("services/3d-scroll-websites/index.html", "Service · 3D web experiences", "Make complex ideas feel tangible.",
              "Scroll-led 3D websites built on fast HTML, accessible content and optional WebGL.",
              "Plate 07 — A page, exploded"),
    "skills": ("resume/index.html", "Recruiter profile", "Full-stack development, applied AI and data analytics.",
               "Python, Django, Angular, YOLOv8, OpenCV and Power BI. Open to roles in India and remote.",
               "Plate 08 — Toolkit, by area"),
    "articles": ("articles/index.html", "Engineering journal", "Notes from building real systems.",
                 "Architecture, reliability, computer vision and auditable data workflows.",
                 "Plate 09 — Notes on the drafting table"),
    "multicam": ("articles/multi-camera-monitoring.html", "Article · Computer vision", "Designing a multi-camera monitoring pipeline",
                 "Separate capture, inference and streaming, then measure under real network conditions.",
                 "Plate 10 — Three workloads, kept apart"),
    "audit": ("articles/auditable-portfolio-calculations.html", "Article · Data engineering", "Making portfolio calculations auditable",
              "Transaction provenance, explicit conventions and reconciliation checks.",
              "Plate 11 — Value, with its evidence"),
    "contact": ("contact/index.html", "Contact · India · Remote worldwide", "Start a conversation.",
                "Freelance projects, full-time roles and collaborations across web, data and AI.",
                "Plate 12 — From India, to anywhere"),
    "factory": ("services/factory-camera-counting/index.html", "Service · Manufacturing · India", "Count production automatically, with one camera.",
                "An IP camera and YOLOv8 on a PC inside your factory. Start with a one-camera pilot checked against your manual tally.",
                "Plate 16 — Camera to count"),
    "drf-access": ("articles/django-rest-framework-family-scoped-access.html", "Article · Django REST Framework", "Family-scoped access control in Django REST Framework",
                   "Roles kept apart from families, a server-side scope and the tests that pin each rule.",
                   "Plate 04 — Ledger to report"),
    "imports": ("articles/duplicate-safe-data-imports.html", "Article · Data engineering", "Duplicate-safe data imports and validation",
                "Row fingerprints, a duplicate preview and a database constraint with the final word.",
                "Plate 11 — Value, with its evidence"),
    "powerbi-data": ("articles/power-bi-indian-digit-grouping-and-summed-prices.html", "Article · Power BI", "Indian digit grouping and summed prices in Power BI",
                     "Three data fixes behind a six-year TCS report, with the numbers.",
                     "Plate 15 — Six exports, one report"),
    "powerbi-cost": ("articles/power-bi-project-cost-india.html", "Article · Pricing", "What does a Power BI project cost in India?",
                     "A typical ₹10,000 to ₹50,000 range, what moves a project within it and what is not included.",
                     "Plate 06 — Three areas of practice"),
    "privacy": ("privacy/index.html", "Privacy notice", "What this site collects, and why.",
                "Enquiries, analytics and a theme preference kept in your browser. Nothing is sold and no ads run.",
                "Plate 13 — Where data goes"),
}

# Cards for pages without a plate of their own reuse the drawing of a related plate.
POSTER = {"factory": "bgliin", "drf-access": "pwms", "imports": "audit", "powerbi-data": "tcs", "powerbi-cost": "services"}

FONT_LINK = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap"


def fail(action: str, path: Path, error: Exception) -> None:
    """Stop with one readable line instead of a traceback when a file cannot be used."""
    sys.exit(f"render_social_cards: could not {action} {path.relative_to(ROOT)} ({error})")


def read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except OSError as error:
        fail("read", path, error)


def canonical_path(page: str) -> str:
    source = read_text(ROOT / page)
    match = re.search(r'<link rel="canonical" href="https://[^/]+(/[^"]*)"', source)
    return match.group(1) if match else "/"


def tight_poster(card_id: str):
    """The plate's poster cropped to its drawing: posters keep headroom for the live model's
    exploded and rotated states, which a still card does not need."""
    poster_path = ROOT / "assets" / "posters" / f"{card_id}.svg"
    svg = read_text(poster_path)
    numbers = []
    for attr in re.findall(r'(?:points|d)="([^"]+)"', svg):
        values = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", attr)]
        numbers.extend(zip(values[0::2], values[1::2]))
    for cx, cy, r in re.findall(r'<circle cx="(-?[\d.]+)" cy="(-?[\d.]+)" r="([\d.]+)"', svg):
        numbers.append((float(cx), float(cy)))
    if not numbers:
        sys.exit(f"render_social_cards: {poster_path.relative_to(ROOT)} has no drawing; run node scripts/render_page_posters.mjs")
    xs, ys = [x for x, _ in numbers], [y for _, y in numbers]
    margin = 16
    x0, y0 = min(xs) - margin, min(ys) - margin
    width, height = max(xs) - min(xs) + 2 * margin, max(ys) - min(ys) + 2 * margin
    svg = re.sub(r'width="\d+" height="\d+" viewBox="[^"]+"',
                 f'width="{width:.0f}" height="{height:.0f}" viewBox="{x0:.1f} {y0:.1f} {width:.1f} {height:.1f}"', svg, count=1)
    return svg.encode("utf-8"), width, height


def card_html(card_id: str) -> str:
    page, eyebrow, title, summary, caption = CARDS[card_id]
    poster, width, height = tight_poster(POSTER.get(card_id, card_id))
    wide = width / height > 1.9
    image = "data:image/svg+xml;base64," + base64.b64encode(poster).decode("ascii")
    title_size = (50 if wide else 58) if len(title) < 34 else 46 if len(title) < 52 else 42
    esc = html.escape
    return f"""<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="{FONT_LINK}">
<style>
*{{box-sizing:border-box;margin:0}}
body{{width:{WIDTH}px;height:{HEIGHT}px;background:#f5f3ee;color:#1c211f;font-family:"DM Sans",system-ui,sans-serif;overflow:hidden}}
.card{{position:absolute;inset:0;display:grid;padding:{'44px 60px 40px' if wide else '52px 60px 46px'};gap:{22 if wide else 28}px;
  grid-template:{'"copy" auto "plate" 1fr "foot" auto / 1fr' if wide else '"copy plate" 1fr "foot foot" auto / 1fr 1.05fr'}}}
.copy{{grid-area:copy;align-self:{'start' if wide else 'center'};max-width:{1080 if wide else 470}px}}
.eyebrow{{color:#344b3d;font:700 15px/1.4 "DM Sans",sans-serif;letter-spacing:.16em;text-transform:uppercase;margin-bottom:{14 if wide else 18}px}}
h1{{font-size:{title_size}px;font-weight:600;letter-spacing:-.055em;line-height:1.02;margin-bottom:{14 if wide else 20}px;text-wrap:balance}}
p{{color:#59615b;font-size:{20 if wide else 22}px;line-height:1.5;max-width:{1060 if wide else 460}px}}
.plate{{grid-area:plate;min-height:0;display:flex;flex-direction:column;border:1px solid #d9d8d0;background:#fbfaf7;
  box-shadow:0 30px 60px -40px rgba(28,33,31,.45)}}
.plate b{{display:block;padding:11px 16px;border-bottom:1px solid #d9d8d0;font:700 12px/1.3 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase}}
.plate div{{flex:1;min-height:0;padding:10px 14px;background-image:radial-gradient(circle at 1px 1px,rgba(28,33,31,.08) 1px,transparent 0);background-size:20px 20px}}
.plate img{{display:block;width:100%;height:100%;object-fit:contain}}
.foot{{grid-area:foot;display:flex;justify-content:space-between;align-items:center;padding-top:16px;border-top:1px solid #d9d8d0;
  color:#59615b;font:600 15px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em}}
.foot strong{{color:#1c211f;font:700 19px/1 "DM Sans",sans-serif;letter-spacing:-.02em}}
.foot strong span{{display:inline-block;margin-right:12px;padding-bottom:2px;border-bottom:2px solid #1c211f;letter-spacing:-.06em}}
</style></head><body><div class="card">
<div class="copy"><div class="eyebrow">{esc(eyebrow)}</div><h1>{esc(title)}</h1><p>{esc(summary)}</p></div>
<figure class="plate"><b>{esc(caption)}</b><div><img src="{image}" alt=""></div></figure>
<div class="foot"><strong><span>AG.</span>Aviral Goyal</strong><span>aviral-goyal.netlify.app{esc(canonical_path(page))}</span></div>
</div></body></html>"""


async def main(selected):
    try:
        from playwright.async_api import async_playwright
    except ImportError:
        sys.exit("render_social_cards: needs Playwright (pip install playwright && playwright install chromium)")
    try:
        OUTPUT.mkdir(parents=True, exist_ok=True)
    except OSError as error:
        fail("create", OUTPUT, error)
    async with async_playwright() as playwright:
        # CHROME_PATH lets the script use an installed Chrome instead of Playwright's download.
        browser = await playwright.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None)
        page = await browser.new_page(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1)
        for card_id in selected:
            await page.set_content(card_html(card_id), wait_until="networkidle")
            await page.evaluate("document.fonts.ready")
            target = OUTPUT / f"{card_id}.jpg"
            try:
                await page.screenshot(path=str(target), type="jpeg", quality=84)
            except Exception as error:  # Playwright wraps OS errors in its own type.
                await browser.close()
                fail("write", target, error)
            print(f"wrote {target.relative_to(ROOT)} ({target.stat().st_size // 1024} KB)")
        await browser.close()


if __name__ == "__main__":
    wanted = sys.argv[1:] or list(CARDS)
    unknown = [name for name in wanted if name not in CARDS]
    if unknown:
        sys.exit(f"render_social_cards: unknown card(s) {', '.join(unknown)}; choose from {', '.join(CARDS)}")
    asyncio.run(main(wanted))
