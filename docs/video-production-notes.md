# AI video production notes — three illustrative walkthroughs

Status on 10 December 2026: **no video has been generated.** No MP4, thumbnail, caption file or VideoObject markup has been added to the site, and no page mentions a video.

## Why generation stopped

The SuperCMO skill suite (v0.1.27) was installed for Claude Code and its MCP server was started and queried directly. `setup_status` reported **no provider key set** (`WAVESPEED_API_KEY`, `FAL_KEY`, `ELEVENLABS_API_KEY` and the managed `SUPERCMO_API_KEY` were all empty), so image, video and audio generation are all blocked. Generation is pay-per-use on every route, and the brief forbids starting paid generation without approval, so nothing was bought or signed up for.

## What needs approval

Prices below come from the provider's own `list_video_models` and `list_audio_models` answers on 10 December 2026. Check them again before approving; they change.

| Item | Provider / model | Length | Unit price | Estimate |
|---|---|---|---|---|
| Video, recommended | Seedance 2.0 Fast (ByteDance) via WaveSpeed or fal, 1080p, 16:9 | 3 videos × 75 s = 225 s | $0.50 per second at 1080p | $112.50 |
| Video, cheaper draft | Seedance 2.0 Mini, 1080p | 225 s | $0.30 per second | $67.50 |
| Video, 720p | Seedance 2.0 Fast, 720p | 225 s | $0.20 per second | $45.00 |
| Voiceover | ElevenLabs Multilingual v2 | about 3,300 characters | about $0.20 per 1,000 characters | about $0.70 |
| Retakes | Budget for one retake of roughly half the clips | — | — | add about 50% |

Recommended approval: **Seedance 2.0 Fast at 1080p plus ElevenLabs Multilingual v2, about $170 including retakes.** Each clip is 15 seconds (the model's limit), five clips per video.

To go ahead, either run `npx --yes @supercmo/skills@0.1.27 login` (managed key, pay per use) or put your own `WAVESPEED_API_KEY` or `FAL_KEY` and `ELEVENLABS_API_KEY` in `~/.supercmo/.env`. Never commit that file.

## Production rules for all three videos

- Original, simulated visuals only: no real plant, client, logo, person's face or account data. No TCS branding, and nothing that suggests TCS is an employer or client.
- Interface text is added in post-production as overlays; prompts ask the model for screens without readable text, because generated lettering is unreliable.
- Each video opens or closes with the label: **"AI-generated illustrative walkthrough. Visuals and demonstration data are simulated."**
- Output: H.264 MP4, 1920×1080, AAC audio, `-movflags +faststart`; target under 15 MB per video so Netlify serves it quickly.
- Captions: WebVTT made from the final voiceover timings (`assets/videos/<name>.en.vtt`), plus a plain transcript on the page.
- Thumbnails: a 1280×720 JPEG frame from each finished video with a post-production title.

## Scripts (voiceover, 75 seconds each)

Written with the `writing-video-scripts` skill: one monologue per video, cut into five 15-second segments at 2–3 words per second (ceiling 45 words per segment). The visual beats follow the brief's storylines.

### Video 1 — BGLIIN.AI industrial production dashboard

| Clip | On screen | Voiceover | Words |
|---|---|---|---|
| 1 | Wide shot of a modern, clean assembly line; operators' hands only, no faces; parts moving between stations | By the time a shift report says a station fell behind, the shift is already over. On this simulated line, every station makes parts at its own pace, and nobody sees the gap until someone counts by hand. | 40 |
| 2 | A ceiling-mounted IP camera over one station; a network cable runs to a desktop PC with a graphics card | So each station gets a camera. Its video goes to a computer on the factory network, where capture runs on its own and keeps only the newest frames, so detection never falls behind. | 34 |
| 3 | Overhead view of parts on a conveyor; in post, boxes and centre points over each part and a counting line; a counter ticks up | A YOLOv8 model finds each part and marks its centre. When that point crosses the counting line, the count goes up by one, and a short pause stops the same part counting twice. | 34 |
| 4 | Monitor on the shop floor showing an industrial dashboard: station tiles, hourly bars against target lines, status lights (all text in post) | The counts land on a dashboard. Hourly output sits next to each station's target, worked out from its cycle time, with live video and a history by day and month. | 31 |
| 5 | Slow pull-back from the dashboard to the whole line; end card with title, stack and the AI-generated label | That is the idea behind BGLIIN.AI, a ten-station production counter built with Python, OpenCV, YOLOv8, Django and Angular. These visuals and numbers are simulated. The case study shows the real design. | 33 |

### Video 2 — Power BI analytics dashboard

| Clip | On screen | Voiceover | Words |
|---|---|---|---|
| 1 | A line chart that suddenly drops, then a slow push-in on a laptop in a bright office | A trend chart can fall ninety percent while the price barely moves. Here is how a Power BI report should be built so that never happens to your numbers. | 30 |
| 2 | Report page with four KPI cards across the top (values added in post) | This simulated sales and stock report opens with four cards: revenue, units sold, stock on hand and average selling price. Each card is one named measure, defined once and reused on every page. | 34 |
| 3 | Monthly sales bars beside stock-level lines; this year against last year | Below, sales by month sit beside stock levels, and this year is compared with last year. Prices are averaged, never summed, so a short month does not look like a crash. | 31 |
| 4 | A cursor clicks a region slicer; visuals filter; drill from year to quarter to month to day; a detail table updates | Click a region and every visual filters to it. Drill from year to quarter to month to day, and the table underneath lists the rows behind each number. | 29 |
| 5 | A manager reviews the report on a large screen, seen from behind; end card with the AI-generated label | Because every measure has a written rule and a check against the source data, a manager can act on a number without asking where it came from. Visuals and data here are simulated. | 34 |

Reference only: the existing TCS screenshots in `assets/projects/` may guide layout and colour, but the video must use a fictional retail dataset and no TCS name, logo or price series.

### Video 3 — Personal Wealth Monitoring System (PWMS)

| Clip | On screen | Voiceover | Words |
|---|---|---|---|
| 1 | Papers, a phone banking app and a spreadsheet on a kitchen table, out of focus; then a clean laptop screen | Three bank statements, two brokers and a spreadsheet. That is how most families track their investments. This simulated walkthrough shows one place for all of it. | 27 |
| 2 | Dashboard with total value, invested amount and gain (fictional values in post) | The dashboard opens on the family's total value, the money invested and the gain, all from made-up holdings. Each figure states its rule, such as weighted average cost for holdings. | 31 |
| 3 | Donut and bar charts for allocation by asset class and by family member | Allocation splits the portfolio by asset class, stocks, mutual funds and deposits, and by family member, so you see where the money actually sits. | 25 |
| 4 | A transactions table scrolling; an import preview with two rows flagged as duplicates; a performance line | Every holding links back to its transactions. Imports are checked for duplicates before anything is saved, and performance is shown as XIRR, which accounts for when each rupee went in. | 30 |
| 5 | Abstract architecture diagram (browser, API, database) drawn in post; end card with the AI-generated label | Under the hood, Django REST Framework and Angular, with every request scoped to one family. It is software for tracking, not financial advice, and every name and number here is fictional. | 31 |

## Visual prompt drafts (to finalise with `writing-video-prompts` once a model is approved)

Shared style for all clips: realistic, softly lit, calm camera moves, warm neutral palette with sage green and copper accents to match the portfolio, 16:9, no on-screen text, no logos, no recognisable faces.

- **V1 C1:** slow dolly along a clean electrical-component assembly line, ten workstations, parts moving on a belt, hands working, daylight from high windows.
- **V1 C2:** low-angle shot of a white dome IP camera on a steel beam above a workstation, then a cable run to a tower PC under a desk.
- **V1 C3:** top-down shot of identical small parts passing on a conveyor at a steady pace, clean background (boxes, centre points and counting line added in post).
- **V1 C4:** a wall-mounted monitor on a factory floor showing a dark dashboard of tiles and bar charts without readable text; a supervisor walks past.
- **V1 C5:** slow crane-up from the monitor revealing the whole line.
- **V2 C1–C5:** laptop and large-screen shots of an abstract business-intelligence report without readable text; a cursor interacts; an office with plants and natural light.
- **V3 C1–C5:** home setting, laptop on a wooden table, abstract finance dashboard without readable text, a cup of tea, evening light.

## Activating a finished video on a case study

Only after the MP4, thumbnail and captions exist in the repository:

1. Add the files under `assets/videos/` and `assets/video-thumbnails/` with the names in the brief.
2. Paste this block into the case study, under the plate (BGLIIN.AI also on `/services/factory-camera-counting/`):

```html
<figure class="case-video">
  <video controls preload="none" playsinline width="1920" height="1080"
         poster="/assets/video-thumbnails/bgliin-ai-thumbnail.jpg">
    <source src="/assets/videos/bgliin-ai-walkthrough.mp4" type="video/mp4">
    <track kind="captions" src="/assets/videos/bgliin-ai-walkthrough.en.vtt" srclang="en" label="English" default>
  </video>
  <figcaption>AI-generated illustrative walkthrough. Visuals and demonstration data are simulated.</figcaption>
</figure>
<details class="case-video-transcript"><summary>Transcript</summary><p>…the final voiceover text…</p></details>
```

   `preload="none"` with a poster means nothing downloads until the visitor presses play. Add `.case-video video { width: 100%; height: auto; }` to `case-study.css`.
3. Add a `VideoObject` node to that page's JSON-LD with the real `uploadDate` (the day the file is published), `duration` (for example `PT1M15S`), `thumbnailUrl`, `contentUrl` and a `description` that includes the AI-generated label.
4. Self-hosted files need no CSP change (`default-src 'self'` covers media). A YouTube embed would need `frame-src https://www.youtube-nocookie.com` in `_headers`.
5. Add `/*.mp4` and `/*.vtt` cache rules to `_headers` and run `python3 scripts/check_site.py`.
