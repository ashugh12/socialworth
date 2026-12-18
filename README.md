# Socialworth

Create an animated card that estimates monthly sponsorship value from social activity. Compare accounts in Insights and track estimates over time.

## Try it locally

Serve the web folder at the root of a local HTTP server.

```sh
python3 -m http.server 8080 --directory web
```

Open [localhost](http://localhost:8080/). The card, screenshot reader, Insights and Studio run in your browser. A separate Worker and D1 database power the optional leaderboard.

1. Select **Add X screenshot** and choose or paste an English X Analytics screenshot. Include the period, impressions, likes, replies and reposts.
2. Check the detected numbers, enter any missing handle or period and select **Update my card**.
3. Open **Insights** for the breakdown or **Studio** to save a PNG or animated SVG.

Uploaded screenshots are processed locally with Tesseract. Only confirmed fields are saved in local storage. Public profile links can be sent to platform APIs, Thum.io and Jina Reader. Public page screenshots may be cached locally and by the provider. Rankings use a separate public profile lookup. Never submit private credentials.

## How estimates work

The X Analytics calculation scales counts to seven days. Each reply and repost carries twice the weight of a like. The activity factor is the square root of weekly weighted actions divided by 300. The exposure factor uses the square root of weekly impressions divided by 10,000, falling back to post views if impressions are absent. With both available, the blend is 70% activity and 30% exposure. A sole factor gets full weight. Performance is capped at 2.5 times a $76 starting rate. The rate and weights are modeling assumptions. Inspect [the model](web/market.js) for package counts, overlap discounts and other platforms.

A profile link for X uses a screenshot of recent visible posts. The separate leaderboard only accepts public URLs and independently obtains activity. A single uploaded total cannot reconstruct historical days. The output estimates sponsorship potential and says nothing about assets, debts or actual income.

## Build the optional leaderboard

Use Node.js 24 and pnpm. Run from the project root.

```sh
pnpm install --frozen-lockfile
pnpm run build
```

Serve dist/client as static assets with the ASSETS binding and dist/server/index.js as the Worker entry. Bind a D1 database as DB and apply the SQL files in drizzle in numeric order. Serve the API and pages on the same origin. Open /leaderboard.html to submit a public profile. For scheduled checks, call GET /api/leaderboard?refresh=1 daily and process pending batches within your hosting limits.

## Add a connector

1. Register the hostname in web/sync.js and validate the profile path in canonical in web/capture.js. Restrict requests to supported hosts.
2. Add public API handling to readProfile in web/sync.js or a public page parser to web/socialpublic.js. Keep missing data null. For sampled posts, include a stable id, publication time in milliseconds, and available likes, replies, reposts and views.
3. Update metricLabel, platformSupport in web/market.js and the icon mapping in web/data.js. Explain the provider's time window.
4. For public ranking, validate canonical URLs in server/ranking.js and compute metrics independently. Keep uploaded data local. Check the shared source boundaries in scripts/build-worker.mjs.
5. Run the build. Test a valid profile, a blocked profile, missing counts, zero activity and duplicate imports. Use synthetic data in pull requests.

The open-source edition uses generated backgrounds and a same-origin leaderboard. Hosting configuration and production data are excluded.

## License

[MIT](LICENSE) for Socialworth code. Bundled Lucide, Simple Icons, font, word vector and Tesseract assets retain their own licenses in web, web/fonts and web/ocr. Platform marks belong to their respective owners.
