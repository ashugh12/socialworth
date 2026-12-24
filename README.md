# Socialworth

Create an animated card that estimates monthly sponsorship value from social activity. Compare accounts in Insights and track estimates over time.

## Try it locally

The live product is the creator studio. Build it with Node 22 or newer:

```sh
npm install
node scripts/build-worker.mjs --creator --vercel
```

Then serve `dist-creator/client` together with the API handler. The older `web/` dashboard remains in the repo for the leaderboard and local experiments.

1. Paste a public X profile link into Card. Socialworth automatically requests a public screenshot from Thum.io and reads it locally with Tesseract.
2. Open Insights to see sampled post views, likes, replies and reposts. If the capture is blocked or no recent posts are readable, the app reports the gap and preserves any previous estimate.
3. Choose a style and save a PNG or animated SVG in Studio.

Public URLs can be sent to platform APIs, Thum.io and Jina Reader. Profile screenshots and estimates may be cached locally. The screenshot provider may cache public pages. The X card needs no account credentials or file upload.

## How estimates work

The scanner checks the handle and publication date for visible posts from the last seven days. The X model gives 70% weight to interactions per post and 30% to views per post. Replies and reposts count twice as much as likes. The model scales the $76 starting rate by the performance factor, audience and active days. Additional accounts contribute a discounted amount to account for overlap. The coefficients are assumptions. See [the model](web/market.js).

Visible counts are snapshots, not complete account analytics or verified income. The leaderboard measures public profile URLs independently. Public capture availability depends on the provider and X layout.

## Standalone public creator

Run `pnpm install --frozen-lockfile` and `node scripts/build-worker.mjs --creator` using Node 24. Deploy only `dist-creator/client` and its matching `dist-creator/server/index.js` Worker with the ASSETS binding on a separate origin. This build omits the dashboard, leaderboard database and account management. To show your own leaderboard link, update the hidden leader anchor in creator/index.html before building.

Paste up to 12 public links together or one at a time. The Worker reads public metrics through APIs or Jina Reader. X may fall back to a Thum.io snapshot and in-browser OCR. Unpriced profiles are included on the back. The estimate uses the highest value plus a quarter of other estimates, capped at half the highest value in additional credit. The creator does not verify account ownership. Create link stores an unverified snapshot of the profile links, estimates, inspiration and settings. Anyone with the URL can open it. No leaderboard submission occurs.

Choose a character or type an inspiration, including a mood or weather cue. The card shows your total and platform logos. Tap to see the handles and save either side as a PNG. Create video records a 360° turn in 7, 9 or 12 seconds depending on profile count. Tech inspirations with a GitHub profile add a seven-second introduction built from the public contribution calendar, recent public repositories and a short source excerpt. X, LinkedIn, Instagram and Reddit can show public post excerpts, images, visible comment excerpts and measured engagement. Each included platform receives a short cinematic montage with the rotating worth card still visible. Instagram uses the provider’s public profile embed when enabled, with visible recent posts, captions, images, likes and comment counts. Reddit first checks public listings and then the Arctic Shift or PullPush historical archive. Archived observations are explicitly dated and never included in the current seven-day valuation. Public access restrictions and archive coverage may leave activity unavailable. Keep the tab active during export. The bundled word association index derives from word2vec-wordlist 1.0.13 under Apache 2.0. To rebuild it, run `node scripts/project-words.cjs /absolute/path/to/vec.json` from the repository root with the extracted hex-encoded word vectors.

### Wan 2.2 cinematic generation

The creator supports an optional same-origin Wan 2.2 generation worker. Generated portrait footage animates the card and its background. The existing canvas still draws the two faces, amount, platform marks and real social evidence. The model receives the inspiration prompt alone.

For a no-API-fee Apple Silicon installation, clone [FastVideo](https://github.com/hao-ai-lab/FastVideo) into `.wan/FastVideo`, create a Python 3.12 virtual environment at `.wan/.venv`, and install the runtime according to [its MLX installation instructions](https://github.com/hao-ai-lab/FastVideo/blob/main/docs/getting_started/installation/mlx.md). Download [FastMetal-5B-QAD](https://huggingface.co/FastVideo/FastMetal-5B-QAD) into `.wan/FastMetal-5B-QAD` with `hf download FastVideo/FastMetal-5B-QAD --local-dir .wan/FastMetal-5B-QAD`. The model files use about 20 GB of disk. Install the runtime's FFmpeg dependency. The worker runs one job at a time and reuses completed clips for identical prompts.

Build the creator (`node scripts/build-worker.mjs --creator`) and run `node scripts/wan-local.mjs`. Open `http://127.0.0.1:8789`. You can set `WAN_RUNTIME` to an absolute directory containing the runtime, environment and weights. The optional `WAN_DEMO=1` setting enables a shared public FastWan demo for evaluation while the local weights are unavailable. The demo can be rate-limited or offline. It receives only a generic cinematic prompt.

The standalone public creator uses the project-owned [Socialworth Wan 2.2 Space](https://huggingface.co/spaces/ashutosh-huggingface/socialworth-wan22) directly from the visitor's browser, running on Hugging Face ZeroGPU. The Space does not receive profile data or require the project owner's computer. Anonymous requests share the provider's stricter free GPU quota. If unavailable, the creator clearly labels its standard motion export. The local worker listens on loopback and uses the public creator's metric endpoints. Its local mode does not publish cards or count visitors. An independently hosted GPU service can provide the same `/api/wan` job routes for larger deployments.

### Optional Agent Reach X evidence for local videos

With your own dedicated [Agent Reach](https://github.com/Panniantong/Agent-Reach) browser already signed in to X, capture the public profile and timeline locally:

```sh
agent-reach twitter profile HANDLE > profile.json
agent-reach twitter tweets HANDLE --limit 80 > timeline.json
node scripts/build-worker.mjs --creator --local-metrics
node scripts/reach-video.mjs profile.json timeline.json snapshot.json
SOCIALWORTH_X_SNAPSHOT="$PWD/snapshot.json" node scripts/wan-local.mjs
```

The adapter filters the captured timeline to authored posts within seven days, excludes reposted content, deduplicates status IDs and applies the existing Socialworth model using observed engagement. The local video displays a public post and the date-stamped aggregate. Views are public per-post counts. The local snapshot stays in the local renderer; the public site does not access your signed-in browser. Increase the capture limit if the oldest returned timestamp is still within the seven-day window.

### X-first agent and MCP

The public creator automatically analyses an X profile link or `@handle`, shows observed activity, interaction-to-view rate, average views and a link to the highest-viewed captured post when available. The X monitor displays the captured evidence and an official public timeline widget, and rechecks public evidence while the panel is open. Creator Analytics opens on X in the visitor's own session.

The creator exposes `POST /mcp`, with `analyze_x_profile`, `analyze_socialworth` and `get_public_profile_activity`. The public MCP tools use public connectors and explicitly report missing metrics. No MCP tool accepts a private X session. A matching `POST /api/agent/analyze` endpoint accepts a `urls` array. The tool returns a link that pre-fills the creator.

For a trusted local agent, build with `node scripts/build-worker.mjs --creator --local-metrics`, then run `AGENT_REACH_BIN=/path/to/agent-reach FREEFALL_BIN=/path/to/freefall node scripts/wan-local.mjs`. This loopback-only worker collects the verified timeline using the operator's existing dedicated Agent Reach browser and exposes the same MCP tools. The `/api/agent/connectors` status endpoint probes Freefall's MCP tool inventory. Set `FREEFALL_SCOPED_BROWSER=1` only after configuring Freefall's scoped browser capture and granting the required screen permission; the agent can then request a read-only profile-identity decision. Freefall screen capture and live Linux hosting require separate setup and have not been validated on the public service.

### Public links and private analytics

Bind a separate D1 database as DB and apply creator/0000_cards.sql once. Run `node scripts/test-creator.mjs` after the creator build to check card sharing and analytics authorization. The gallery contains 125 distinct character illustrations with original settings, including sports, technology, fantasy, nature and cinematic portraits. Prompt matching selects relevant artwork with locally rendered atmosphere and motion. The DiceBear generator creates original seeded adventurer, robot and pixel-art characters on the device. See creator/credits.txt for licenses and attribution. Live screenshots send the selected public profile URLs to Thum.io. Encouragement overlays are original messages.

The visitor console uses /visitor-console and its protected /live endpoint. Only configure the ANALYTICS_OWNER email secret behind a trusted Sites gateway that authenticates sign-ins and removes untrusted identity headers. Leave it unset on other hosts until you have integrated a trusted identity provider. The console counts random persistent browser IDs, with a 90-second online window and UTC days. Clearing storage creates a new ID. Public counts can be affected by bots. The share endpoint limits writes and checks platform URLs but estimates are supplied by the client. Never treat these values as verified analytics or earnings.

## Build the optional leaderboard

Use Node.js 24 and pnpm. Run from the project root.

```sh
pnpm install --frozen-lockfile
pnpm run build
node scripts/test-ranking.mjs
```

Serve dist/client as static assets with the ASSETS binding and dist/server/index.js as the Worker entry. Bind a D1 database as DB and apply the SQL files in drizzle in numeric order. Serve the API and pages on the same origin. Open /leaderboard.html to submit a public profile. For scheduled checks, call GET /api/leaderboard?refresh=1 daily and process pending batches within your hosting limits.

## Share a card or claim a profile

Create a card without signing up. Choose **Create card video** to record a six-second portrait clip locally. Keep the tab active while it renders. The browser exports MP4 directly when supported and otherwise converts the recording locally with FFmpeg WebAssembly. Download the MP4 or open the X or LinkedIn composer from Share. Platform links include the card URL. Attach the downloaded MP4 in the composer to share the video. The renderer uses [Higgsfield’s geometry helpers](https://github.com/higgsfield-ai/higgsfield-video-engineer/blob/main/skills/code-based-films/engine/src/geom.mjs) under the [MIT license](web/HIGGSFIELD-LICENSE.txt).

Joining the leaderboard publishes an estimate and a shareable link. To claim a username, add the temporary code to your public bio, verify it, then remove it. If the provider hides the bio, verification cannot complete. Management access stays in that browser. On a new device use **Restore access** and verify the primary account again.

Verify each additional account separately. Each profile can link one account per platform. Global rankings count the strongest estimate in full, plus 25% of each additional estimate, capped at 50% extra to allow for audience overlap. Platform rankings use the full estimate for that account. Unclaimed accounts stay separate.

## Add a connector

1. Register the hostname in web/sync.js and validate the profile path in canonical in web/capture.js. Restrict requests to supported hosts.
2. Add public API handling to readProfile in web/sync.js or a public page parser to web/socialpublic.js. Keep missing data null. For sampled posts, include a stable id, publication time in milliseconds, and available likes, replies, reposts and views.
3. Update metricLabel, platformSupport in web/market.js and the icon mapping in web/data.js. Explain the provider's time window.
4. For public ranking, validate canonical URLs in server/ranking.js and compute metrics independently. Keep uploaded data local. Check the shared source boundaries in scripts/build-worker.mjs.
5. Run the build. Test a valid profile, a blocked profile, missing counts, zero activity and duplicate imports. Use synthetic data in pull requests.

The open-source edition uses generated backgrounds and a same-origin leaderboard. Hosting configuration and production data are excluded.

## License

[MIT](LICENSE) for Socialworth code. The optional browser encoder uses [FFmpeg core](https://github.com/ffmpegwasm/ffmpeg.wasm) under [GPL-2.0-or-later](creator/licenses/ffmpeg-gpl-2.0.txt). Its source and build instructions are available in the [upstream core repository](https://github.com/ffmpegwasm/ffmpeg.wasm-core). Bundled Lucide, Simple Icons, font, word vector and Tesseract assets retain their own licenses in web, web/fonts and web/ocr. Platform marks belong to their respective owners.

### Private browser X analytics

Paste a profile link first. Socialworth extracts whatever public content that page exposes. Connect X is optional and stays on this device: click **Connect X** only when you want your own analytics priced. On a supported desktop browser, open X Analytics and sign in, select 7D, then share the X analytics tab using the browser's own permission picker. Scroll to the account overview engagement tiles while the local scanner reads them. The browser uses an adaptation of Freefall's MIT-licensed frame-change gate with the bundled Tesseract WebAssembly OCR. Captured frames, OCR text and analytics remain in the creator’s current browser. Sharing ends as soon as the seven-day card is calculated. No screenshots, session credentials, connector installation or cloud compute are used. Browser-captured estimates are creator-provided and are not published to a public X ranking. Full card sharing remains a separate action. The browser remembers the creator’s last analytics capture and card settings in local storage. Refreshing the page restores the card and green connected status without requesting tab-sharing permission again. Choose a fresh capture to update the numbers, or remove the profile to clear its local data.

### Connected X with Freefall

The optional native connector below remains available as a direct card-opening tool. The public creator's Connect X button uses the private tab-sharing workflow above.

Use the creator's own browser to read the X account analytics. Freefall detects changed frames after the agent scrolls the visible dashboard, while Agent Reach provides the dedicated browser and retained X sign-in. The collector selects seven days and, when available, three months. It reads only the signed-in account's visible engagement metrics and opens Socialworth with the resulting card. The numeric capture is processed in the creator's browser. Only an explicitly shared card creates a public link. No browser hosting account, cookies, credentials, screenshots or private analytics uploads are required.

On the creator's device, with Python 3.12 and Git installed:

```sh
git clone https://github.com/ashugh12/socialworth.git
cd socialworth
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r scripts/freefall-x-requirements.txt
agent-reach add twitter
python scripts/freefall_x.py
```

Run `python scripts/freefall_x.py` for a direct card-opening scan. Sign into X in the Agent Reach window if prompted. X may request sign-in after its session expires. The optional loopback connector is retained for local development; the public browser workflow requires no local service. The collector is local and needs to run on each creator's device, so the website has no dependency on the Socialworth developer's Mac. The script's `--handle` option can verify an expected X account, and `--no-open` is a local test mode. The displayed estimate is creator-provided and is unverified for public ranking purposes.

Test the card flow with `node scripts/build-worker.mjs --creator --local-metrics` and `node scripts/test-connected-x.mjs`.

### Vercel production

Import this repository into Vercel and deploy with the included `vercel.json`.
Use Node.js 22 or newer. Run `npm ci`, then `npm run dev` locally.
For production run `npm run build` and `npm start`.

The Next.js App Router serves the home, editor, sharing, preview and API routes.
The existing canvas and media editor remains browser-based. Its assets and
shared worker are generated by `scripts/prepare-next.mjs` during the build.
Vercel uses the Next.js preset from `vercel.json`.

Share links contain a sanitized card snapshot in the URL. Anyone with the link
can read that snapshot. Private browser drafts remain on the device.

The existing public X leaderboard remains the destination for connected scores.
Private visitor counts use the connected private Vercel Blob store. Open
`/my-analytics` (the previous `/visitor-console` also works) using the private access link. Run `node scripts/create-analytics-link.mjs` locally with the production secret in `.env.visitor-password` to create the protected local access file. Keep this file private. The link signs the browser in for 30 days. Rotate `VISITOR_CONSOLE_SECRET` and regenerate the link to revoke access.
The console shows distinct browsers and new browsers today in UTC. A random
browser ID is hashed before storage. No profile details or IP addresses are
stored by the counter. The counter is subject to Vercel Blob usage limits.
Keep the secret out of source control. Rotate it in Vercel to end old sessions.


## X valuation methodology

Socialworth estimates monthly sponsorship potential, not personal financial net worth or guaranteed income. Connected X estimates use the last seven days of impressions projected to 30 days. The base uses $8.04 per 1,000 impressions as a proxy for sponsored views, from [Kolect's 2026 CPM benchmark](https://www.kolect.ai/reports/influencer-cpm-benchmarks-2026). The reported X benchmark range is $3.73–$15.82. X's benchmark sample is limited.

Socialworth applies an illustrative engagement adjustment of 1 + min(0.5, engagements / impressions). This adjustment is a product assumption, not a measured market rate. The insights panel shows the components and benchmark range. Public X samples use visible post views and actions when available and remain partial. Missing metrics are left unpriced. Cached connected cards are recalculated from their stored metrics when opened. Previously shared snapshots retain their original values.

Multi-platform cards count the leading estimate in full and add 25% of the rest, capped at 50% of the leading estimate, as an allowance for audience overlap. Other platforms still use their existing heuristic estimates.

## Interface components

The homepage film gallery uses a responsive CSS grid with individually cropped illustrations. The paper surfaces, card tilt and interaction styles are original CSS, informed by [Happy Hues](https://www.happyhues.co/) and the motion examples at [Osmo Supply](https://www.osmo.supply/).
