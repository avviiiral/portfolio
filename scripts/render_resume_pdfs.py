#!/usr/bin/env python3
"""Render the three role-specific resumes (resume/<role>/index.html) to A4 PDFs.

Same browser set-up as render_social_cards.py:

    pip install playwright && playwright install chromium
    python3 scripts/render_resume_pdfs.py
    CHROME_PATH=/usr/bin/google-chrome python3 scripts/render_resume_pdfs.py   # use an installed Chrome

Output: resume/Aviral_Goyal_<Role>_Resume.pdf. Re-run after editing a resume page; the original
Aviral_Goyal_Resume.pdf in the repository root is never touched.
"""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
RESUMES = {
    "data-analyst-power-bi": "Aviral_Goyal_Data_Analyst_Power_BI_Resume.pdf",
    "ai-ml-computer-vision": "Aviral_Goyal_AI_ML_Computer_Vision_Resume.pdf",
    "full-stack-python": "Aviral_Goyal_Full_Stack_Python_Resume.pdf",
}


def main() -> int:
    with sync_playwright() as playwright:
        try:
            browser = playwright.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None)
        except Exception as error:
            sys.exit(f"render_resume_pdfs: could not start the browser; run `playwright install chromium` or set CHROME_PATH ({error})")
        page = browser.new_page()
        for folder, filename in RESUMES.items():
            source = ROOT / "resume" / folder / "index.html"
            if not source.is_file():
                sys.exit(f"render_resume_pdfs: {source.relative_to(ROOT)} not found")
            output = ROOT / "resume" / filename
            try:
                page.goto(source.as_uri(), wait_until="networkidle")
                page.evaluate("document.fonts.ready")
                page.pdf(path=str(output), format="A4", print_background=False, prefer_css_page_size=True)
            except Exception as error:  # Playwright wraps browser and OS errors in its own types.
                browser.close()
                sys.exit(f"render_resume_pdfs: could not render {source.relative_to(ROOT)} to {output.relative_to(ROOT)} ({error})")
            print(f"wrote {output.relative_to(ROOT)}")
        browser.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
