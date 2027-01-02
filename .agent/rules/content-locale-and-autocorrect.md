---
description: Rules for joycemeyer-en.github.io to enforce English source parity (hl=en&gl=US) and English autocorrect normalization.
---

# English Content Locale & Autocorrect Rules (`joycemeyer-en.github.io`)

1. **Enforce English Upstream Requests (`scripts/sync/sourceAdapter.mjs`)**:
   - Always send `hl: 'en', gl: 'US'` in `youtubei/v1/player` JSON payloads and `Accept-Language: en-US,en;q=0.9` / `PREF=hl=en&gl=US` in YouTube HTTP requests so runner IP geolocation never injects German or other localized titles/descriptions into English archives.
   - Keep `isLikelyGermanText()` active in the YouTube backfill step to automatically detect and replace any localized German titles or descriptions with official English metadata.

2. **English Autocorrect Safeguards (`scripts/sync/textNormalizer.mjs`)**:
   - Run `autoCorrectEnglishText()` on all ingested English titles, devotionals, posts, and video descriptions.
   - Format all Bible citations in `scripts/sync/bibleParser.mjs` using the canonical `nameLocal` from `config/bible-books.json` (e.g., **`Psalms`**).
   - Maintain curated whole-word replacements in `config/autocorrect-words.json` (merged with optional AI-learned `data/en_autocorrect_words.json` from `JoyceMeyerAPI`, keeping local entries in priority), optional AI content autocorrect (`loadContentAutocorrectMap('en')` in `sourceAdapter.mjs`), and safe new-content checks in `scripts/sync/languageToolChecker.mjs` (`config/languagetool-ignore.json` protects `AMPC`, `AMP`, `NASB`, `unforgiveness`, `Epaphroditus`, `Mephibosheth`, `Goliath`, `Gideon`, `Devo`, etc., plus all 66 Bible books/aliases via `getBibleIgnoreWords()` in `bibleParser.mjs`).

3. **Verification Before Merging**:
   - After modifying `sourceAdapter.mjs` or `textNormalizer.mjs`, run `npm run sync`, `npm run build`, and `npm test`, and verify `dist/` contains no localized non-English video titles or descriptions.
