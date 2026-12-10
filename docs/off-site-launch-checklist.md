# Off-site launch checklist

Work that happens outside this repository. Nothing here was done from the implementation session: it needs your accounts and your sign-in. Only add a profile URL to `sameAs` in `entitymap.json` (and the Person structured data that must match it) after the profile is live and you control it.

## 1. Bing Webmaster Tools

- Sign in at Bing Webmaster Tools with the account you will keep.
- Add `https://aviral-goyal.netlify.app/` and submit `https://aviral-goyal.netlify.app/sitemap.xml`.

## 2. Import from Google Search Console

- In Bing Webmaster Tools choose the import option for Google Search Console. It brings over the verified property and its sitemaps in one step.
- In Google Search Console, resubmit the sitemap after this branch is merged so the five new URLs are discovered.

## 3. IndexNow

- Generate a key in Bing Webmaster Tools, save it as a text file at the site root (for example `/<key>.txt`), commit it and deploy.
- After each deploy that changes pages, submit the changed URLs (Bing Webmaster Tools has a manual submission form; a small script calling the IndexNow API can come later).

## 4. AI-related reporting in Google Search Console

- Watch the Performance report for the new pages (factory camera counting, the four articles). Where Search Console shows AI features separately, compare them with ordinary results; do not change pages only to chase a single report.

## 5. GA4 referrals from ChatGPT and other assistants

- In GA4 → Explore, build a free-form exploration with **Session source** as a dimension and a filter on the regular expression `chatgpt\.com|chat\.openai\.com|perplexity|copilot|gemini\.google`.
- ChatGPT links usually carry `utm_source=chatgpt.com`; keep that value as its own row rather than merging it with organic search.
- Save it as a comparison so referrals from assistants are tracked over time.
- The site already sends `whatsapp_click` and `scoping_estimate` events; mark them as key events in GA4 if you want them counted as leads.

## 6. OAI-SearchBot and PerplexityBot

- `robots.txt` allows every crawler, so nothing is blocked.
- To confirm visits are genuine, compare the IP addresses in Netlify's logs (or your analytics) with the IP ranges OpenAI and Perplexity publish for their crawlers. User-agent strings alone can be faked.

## 7. YouTube channel and videos

- Use your own Google account; do not create a separate persona.
- When the three walkthroughs exist, upload them with the label "AI-generated illustrative walkthrough. Visuals and demonstration data are simulated." in the description, and turn on YouTube's disclosure for altered or synthetic content.
- Prefer the self-hosted files on the site (see `docs/video-production-notes.md`). If you embed YouTube instead, use `youtube-nocookie.com` and add it to `frame-src` in `_headers`.

## 8. GitHub profile README and pinned repositories

- Pin the repositories the case studies cite: `Personal_Wealth_Monitoring_System`, `bgliin.ai` (after the security fix), `visioncount-multi-model`, `TCS-Stock-Market-Analysis-PowerBI`, `AI-Data-Analyst-Agent_v1` and `portfolio`.
- **Review `bgliin.ai` first:** apply the security fix reported privately in the implementation summary before pinning it.
- **Clean `visioncount-multi-model`:** it contains 62 `auto_*.txt` files with automatic "Auto commit" messages. Recruiters who open the repository will read that as padding the contribution graph. Delete the files, and stop the automatic-commit job.
- In the profile README, link the portfolio, the three role-specific resumes and the case studies; avoid statistic badges.

## 9. Consistent LinkedIn and GitHub profiles

- Use the same name spelling (Aviral Goyal), location (Indore, India), current role and headline on LinkedIn, GitHub and the site.
- Match the LinkedIn experience section to the dates on `/resume/` (Bagla Industries since August 2026; BG Electricals & Electronics December 2025 to August 2026).

## 10. LinkedIn recommendations

- Ask people who saw the work directly: a manager or colleague from each management-trainee role, and any freelance client.
- Ask for specifics: what you built, what changed for them, what you were like to work with. Never draft the recommendation for them.
- Ask each person, in writing, whether the text may be quoted on the portfolio with their name and role. Publish testimonials on the site only when at least three such approvals exist.

## 11. Razorpay

- Complete Razorpay sign-up and KYC with your real business details.
- Create payment links per invoice, not public fixed-price links.
- Once live, add Razorpay to the billing section on `/services/` and to the third-party list in `privacy/index.html`, and update the privacy notice's dates.

## 12. Upwork or Contra

- Create one genuine profile with the same photo, headline and portfolio links. Add it to `sameAs` only after it is live.
- Reuse the case studies as portfolio items; do not import ratings or reviews from elsewhere.

## 13. Streamlit demos

- **AI Data Analyst Agent:** deploy on Streamlit Community Cloud with a small public sample dataset. Keep any AI provider key in Streamlit's secrets, never in the repository, and say on the page which provider receives uploaded data.
- **VisionCount:** a public demo needs sample video you own or that is openly licensed, and model weights whose licence allows public use (Ultralytics YOLOv8 is AGPL-3.0; see Phase 8 in `docs/portfolio-2026-implementation.md`). Never use factory footage without written permission.

## 14. Community participation

- Answer questions you can answer from real experience: Django REST Framework permissions, Power BI data preparation, YOLOv8 counting.
- Link to an article only when it answers the question better than a short reply; disclose that it is yours.

## Not to do

- No fake YouTube channels, LinkedIn pages, business or marketplace accounts.
- No Google Business Profile while the work is remote-only.
- No AI-written testimonials, ratings or client logos.
