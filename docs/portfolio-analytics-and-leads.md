# Portfolio analytics and freelance lead workflow

This guide covers the website's Google Tag Manager integration and the separate Netlify form/lead workflow. The container snippet is loaded on site pages; GA4 measurement and event collection still depend on tags being configured and published inside GTM.

## 1. Configure Google Tag Manager and GA4

The site uses the existing Google Tag Manager web container `GTM-TT9Q7MHF`. Its install snippet is included once in the `<head>` of every HTML page, including project notes and the enquiry confirmation page. To keep the page fast, the snippet loads `gtm.js` on the first scroll, tap or key press, or 3 seconds after the page loads, whichever comes first; events pushed to `dataLayer` before then are queued, but visits that leave within those first seconds without interacting are not recorded. The public container ID is not a secret.

1. In Google Tag Manager, open the `GTM-TT9Q7MHF` container and create or select the GA4 Google tag.
2. Set that tag's Measurement ID (format: `G-XXXXXXXXXX`) and use an **All Pages** trigger. The Measurement ID belongs in the GTM workspace; do not add a second Google snippet to the website.
3. To collect the portfolio's existing custom events, create GA4 Event tags and Custom Event triggers for `contact_cta_click` and `outbound_contact_or_project_click`. The 3D plates, case-study enquiry bar and contact form add five more (parameters contain no personal data):
   - `plate_interaction`: the first time a visitor picks a station on a page's 3D plate (`plate`, `interaction` = `key` or `model`, `mode` = `webgl` or `static`).
   - `plate_cta_click`: the plate's "Get a 3D experience for your product" link (`plate`).
   - `enquiry_bar_click`: the sticky "Discuss a similar project" bar on a case study (`topic`). Compared with `enquiry_context`, it shows how many contact-page visits came from the bar rather than the page's closing link.
   - `enquiry_bar_dismiss`: a visitor closed that bar; it then stays hidden for the rest of the visit (`topic`).
   - `enquiry_context`: the contact page was opened from a topic link such as a case study's "Discuss a similar project" (`topic`).

   The homepage adds `agent_navigate_section` when a browser agent uses its WebMCP `navigateToSection` tool (`section`); it only fires in browsers that support the experimental WebMCP API. The site's `gtag()` helper pushes all of these events to `dataLayer`; GTM must have matching tags/triggers and the container changes must be published.
4. Use GTM Preview / Tag Assistant, then confirm page views and test events in GA4 Realtime. Check the browser console and Network panel for blocked requests.
5. Review the consent and privacy obligations for the audiences you serve before enabling analytics. Do not send contact-form field values, message contents, or other personal information as event parameters.

### Content-Security-Policy

Netlify injects its Real User Monitoring (RUM) script on production pages. The CSP allows Netlify's documented script host and the collection endpoint visible in the browser console. Google Tag Manager and GA4 have a separate, limited allowlist.

The `_headers` policy permits:

- `script-src`: `https://www.googletagmanager.com` and `https://netlify-rum.netlify.app`
- `img-src`: `https://www.googletagmanager.com` and `https://*.google-analytics.com`
- `connect-src`: `https://www.googletagmanager.com`, `https://*.google-analytics.com`, `https://*.google.com`, and `https://ingesteer.services-prod.nsvcs.net`
- `frame-src`: `https://www.googletagmanager.com`

The policy does not add `unsafe-eval`, a blanket `*` source permission, or advertising domains. If you later add Google Ads or other GTM tags, extend the relevant CSP directives only for the hosts those tags actually require. Netlify RUM is production-only; validate its requests on the live deployment, not only on a local preview.

## 2. Configure Google Search Console

1. Add the deployed site as a URL-prefix property: `https://aviral-goyal.netlify.app/`.
2. Complete ownership verification using the method Google provides (HTML file, HTML meta tag, or DNS).
3. Submit `https://aviral-goyal.netlify.app/sitemap.xml`.
4. Inspect the homepage and case-study URLs after deployment. Review indexing, impressions, clicks, and queries over time; results may take days or weeks to appear.

## 3. Test the contact form after deployment

- Submit a test enquiry and confirm it appears in Netlify Forms.
- Confirm the success redirect reaches `/thank-you.html`.
- Confirm notification delivery is configured in Netlify and the notification email arrives.
- Check spam protection and test the form on a phone.
- Do not assume a successful browser redirect means the notification email was delivered; verify both.

### Which page started an enquiry

Calls to action on case studies, articles and service cards link to `/contact/?topic=<id>` (for example `bgliin`, `pwms`, `analyst`, `multicam`, `audit`, `web`, `dashboards`, `ai`, `3d`). The contact page then pre-selects the project type, suggests a subject and stores the topic in the hidden `enquiry-context` field, so each Netlify Forms submission shows where the conversation began. Unknown topics are ignored. Add a new topic in `assets/js/enquiry-context.js` before linking to it.

## 4. Use the lead tracker safely

Copy `docs/freelance-lead-tracker-template.csv` to a private location (for example, a local spreadsheet or private drive) before entering real prospect information. Do **not** commit a populated tracker to this public repository.

Suggested stages: New, Replied, Discovery, Proposal, Won, Lost, Follow-up. Set a next-follow-up date for every active lead and review it weekly.

## 5. Measure outcomes

Track a small funnel rather than vanity metrics:

- Qualified portfolio visits
- Project/contact CTA clicks
- Completed enquiries
- Discovery conversations booked
- Proposals sent
- Projects won

Compare trends over several weeks before making major design changes. Do not add fabricated testimonials, client logos, conversion rates, or project results.
