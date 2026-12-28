# Automation & Sync Pipeline — `joycemeyer-en.github.io`

## Sync Sources
1. **`joycemeyer.org` Official Daily Devotionals:**
   - `https://joycemeyer.org/dailydevo` and linked `/DailyDevo/YYYY/MM/...` pages (`<section id="articleBody">` + JSON-LD `datePublished`)
2. **YouTube (`@joycemeyer`):**
   - `https://www.youtube.com/feeds/videos.xml?channel_id=UCER2LBsm4hB_Kxte63RoftQ`
   - Channel `/videos` and `/shorts` tabs

## Resilience & Caching
- Live fetches merge into `data/archive/{posts_archive.json, videos_archive.json}` and `data/en_resources.json`.
- If an upstream endpoint is temporarily unreachable, existing cached items are preserved and the build continues safely.
- `SKIP_LIVE_FETCH=1 npm run sync` runs purely from local cached archives.

## GitHub Actions Schedule
- `.github/workflows/sync-and-deploy.yml` runs every 6 hours (`18 0,6,12,18 * * *` — `00:18`, `06:18`, `12:18`, `18:18 UTC`, staggered from FA/DE), on `workflow_dispatch`, and on every push to `main` (job-level concurrency: `build-and-verify` cancels stale builds; `deploy` never cancels mid-deploy).
- `syncBibleComVerseOfTheDay()` fetches today's official Bible.com Verse of the Day using a 4-tier chain (direct HTML -> `r.jina.ai` full-HTML with `X-Return-Format: html` & `25s` timeout -> Markdown reader fallback -> cross-repo peer `votd_history.json` fallback from DE/FA, all with `?cb=` + `X-No-Cache: true` and `parseEnglishMonthDate()` / `isAcceptableVotdDate()` stale-date rejection) and persists daily verses in `data/archive/votd_history.json`, while `updateDailyBibleVerses()` uses `SHARED_VOTD_FALLBACK_POOL` so FA/DE/EN stay identical even at `00:00` before sync; `fetchYouTubePublishDate()` in `sourceAdapter.mjs` resolves exact YouTube `publishDate` via the `youtubei/v1/player` JSON API (`WEB` client, with HTML fallback); `buildSite.mjs` excludes future-dated devotionals (`published_at > todayIso`) from Featured Devotional and renders responsive 404 classes (`.error-404-*`); `app.js` fetches daily JSON with `{ cache: 'no-store' }` and snaps `#reading-progress` to `100%` at the bottom; `cleanVideoTitle()`/`cleanVideoDescription()` strips YouTube boilerplate (`hl=en&gl=US`); `npm run readme` (`scripts/ops/updateReadme.mjs`) updates `README.md` snapshot counts and persists archives + `votd_history.json` + `README.md` via `git pull --rebase --autostash origin main` (`[skip ci]`).
- `.github/workflows/ci.yml` runs on pull requests to `main` and executes `npm run db:migrate && npm run sync && npm test && npm run build` (plus MCP `npm test`).
- `.github/workflows/auto-changelog.yml` updates `CHANGELOG.md` automatically on `main` pushes (`[skip ci]`).
- `.github/workflows/cleanup-runs.yml` runs daily (`30 3 * * *`) and via `workflow_dispatch` to delete completed workflow runs older than 7 days while keeping at least 5 recent runs per workflow (`actions: write`); SQLite build artifacts use `retention-days: 7`.
