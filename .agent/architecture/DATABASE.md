# Build-Time SQLite & FTS5 Schema — `joycemeyer-en.github.io`

Uses Node.js native `node:sqlite` (`DatabaseSync`) with `PRAGMA foreign_keys = ON` and `WAL` mode.

## Core Tables
- `content_sources` — Attribution records for `joycemeyer_en_web` (`joycemeyer.org`) and `joycemeyer_en_youtube` (`@joycemeyer`).
- `copyright_permissions` — Approved reference/embed scopes (`jm_devotional_archive`, `jm_youtube_embed`).
- `contents` — Unified table for `devotional`, `post`, `article`, `video`, `short`, and `impulse` with SHA-256 `source_hash` deduplication (incorporating optional `JoyceMeyerAPI` AI autocorrect caches and merged `*_autocorrect_words.json` before `INSERT`/`UPDATE`).
- `video_metadata` — YouTube video ID, kind (`Video`/`Short`), duration, `ai_summary` (from `002_video_ai_summary.sql`, populated via optional `JoyceMeyerAPI` enrichment), and channel (`Joyce Meyer Ministries`).
- `categories` & `content_categories` — 9 thematic English categories with `metadata` or `rule_based` confidence scores.
- `bible_translations`, `bible_permissions`, `bible_references`, `content_bible_references` — Tracks `NIV`, `AMPC`, `ESV`, `NLT` and extracted scripture references (`licensed_text_local` remains `NULL` unless explicitly licensed).
- `daily_highlights` & `daily_bible_verses` — Deterministic 7-day rolling selection windows (`Europe/Berlin`).
- `content_fts` — FTS5 virtual table indexing normalized English tokens.
- `short_links` — Deterministic 5-character Base62 short links (`/s/<code>/`) with `active`/`archived` fallback paths and Open Graph metadata.
- `sync_history` — Audit log of sync runs, counts, and errors.
