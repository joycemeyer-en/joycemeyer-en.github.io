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
- `.github/workflows/sync-and-deploy.yml` runs on schedule (`18 0,1,4,5,6,7,12,18 * * *` — across midnight/morning rollover plus `12:18` and `18:18 UTC`, staggered after FA/DE), on `workflow_dispatch`, and on every push to `main` (job-level concurrency: `build-and-verify` cancels stale builds; `deploy` never cancels mid-deploy).
- `syncBibleComVerseOfTheDay()` fetches today's official Bible.com Verse of the Day using a 5-tier chain (direct HTML -> `r.jina.ai` full-HTML with `X-Return-Format: html` & `25s` timeout -> Markdown reader fallback -> `bible.com/de` with `parseGermanMonthDate()` -> cross-repo peer `votd_history.json` fallback from DE/FA, all with `?cb=` + `X-No-Cache: true` and `parseEnglishMonthDate()` / `isAcceptableVotdDate()` stale-date rejection) and persists daily verses in `data/archive/votd_history.json`, while `updateDailyBibleVerses()` syncs only verified entries from `votd_history.json` (no future pre-calculation, so at `00:00` before sync the site keeps yesterday's latest verse via `dailyVersesRows.at(-1)` until live sync completes); `fetchYouTubeDetails()` in `sourceAdapter.mjs` resolves exact YouTube `publishDate` via the `youtubei/v1/player` JSON API (`WEB` client, with HTML fallback); `buildSite.mjs` excludes future-dated devotionals (`published_at > todayIso`) from Featured Devotional and renders responsive 404 classes (`.error-404-*`); `app.js` fetches daily JSON with `{ cache: 'no-store' }` and snaps `#reading-progress` to `100%` at the bottom; `cleanVideoTitle()`/`cleanVideoDescription()` strips YouTube boilerplate (`hl=en&gl=US`); `npm run readme` (`scripts/ops/updateReadme.mjs`) updates `README.md` snapshot counts and persists archives + `votd_history.json` + `daily_highlights_history.json` + `README.md` via `git pull --rebase --autostash origin main` (`[skip ci]`).
- `.github/workflows/ci.yml` runs on pull requests to `main` and executes `npm run db:migrate && npm run sync && npm test && npm run build` (plus MCP `npm test`).
- `.github/workflows/verify-docs-examples.yml` runs on changes to `scripts/build/docsExamples.mjs` / `scripts/ops/verifyDocsExamplesReal.mjs` (and `workflow_dispatch`) and executes `scripts/ops/verifyDocsExamplesReal.mjs --strict` against `dist/` across 13 real language runtimes (`curl`/`jq`, JS, TS, Python, Swift, Ruby, PHP, Go, Dart, Java, C#, Kotlin, Rust).
- `.github/workflows/auto-changelog.yml` updates `CHANGELOG.md` automatically on `main` pushes (`[skip ci]`).
- `.github/workflows/cleanup-runs.yml` runs daily (`30 3 * * *`) and via `workflow_dispatch` to delete completed workflow runs older than 7 days while keeping at least 5 recent runs per workflow (`actions: write`); SQLite build artifacts use `retention-days: 7`.
- Optional AI video enrichment: `.github/workflows/sync-and-deploy.yml` optionally checks out the private `amirargani/JoyceMeyerAPI` repo into `.enrichment-source` (`continue-on-error: true`, `CONTENT_REPO_TOKEN`) and passes `ENRICHMENT_SOURCE_DIR` to `sourceAdapter.mjs` (`loadVideoEnrichmentMap('en')`) to populate `video_metadata.ai_summary` and `content_bible_references`.
- `.github/workflows/quarterly-languagetool.yml` runs every 3 months (`15 4 1 */3 *`) and via `workflow_dispatch`, starting a self-hosted [LanguageTool](https://github.com/languagetool-org/languagetool) (`erikvl87/languagetool`) Docker container on `127.0.0.1:8010/v2/check` to audit the last 95 days (`scripts/ops/quarterlyLanguageToolAudit.mjs`) and persist `data/archive/languagetool_cache.json` (`[skip ci]`).
- LanguageTool new-content check (`scripts/sync/languageToolChecker.mjs`): **manual opt-in only** (`ENABLE_LANGUATOOL_CHECK=1` for public `api.languagetool.org/v2/check`; disabled in scheduled cron), or `LANGUATOOL_API_URL=http://127.0.0.1:8010/v2/check` in the quarterly Docker audit (`quarterlyLanguageToolAudit.mjs`, which logs `appliedFixes` and `properNameCandidates`), with SHA-256 caching, `config/languagetool-ignore.json`, and automatic 66-Bible-book protection from `bibleParser.mjs`.
