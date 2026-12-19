# Socialworth

Create an animated card that estimates monthly sponsorship value from social activity. Compare accounts in Insights and track estimates over time.

## Try it locally

Serve the web folder at the root of a local HTTP server.

```sh
python3 -m http.server 8080 --directory web
```

Open [localhost](http://localhost:8080/). The card, screenshot reader, Insights and Studio run in your browser. A separate Worker and D1 database power the optional leaderboard.

1. Paste a public X profile link into Card. Socialworth automatically requests a public screenshot from Thum.io and reads it locally with Tesseract.
2. Open Insights to see sampled post views, likes, replies and reposts. If the capture is blocked or no recent posts are readable, the app reports the gap and preserves any previous estimate.
3. Choose a style and save a PNG or animated SVG in Studio.

Public URLs can be sent to platform APIs, Thum.io and Jina Reader. Profile screenshots and estimates may be cached locally. The screenshot provider may cache public pages. The X card needs no account credentials or file upload.

## How estimates work

The scanner checks the handle and publication date for visible posts from the last seven days. The X model gives 70% weight to interactions per post and 30% to views per post. Replies and reposts count twice as much as likes. The model scales the $76 starting rate by the performance factor, audience and active days. Additional accounts contribute a discounted amount to account for overlap. The coefficients are assumptions. See [the model](web/market.js).

Visible counts are snapshots, not complete account analytics or verified income. The leaderboard measures public profile URLs independently. Public capture availability depends on the provider and X layout.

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
