# Changelog

All notable changes to `joycemeyer-en.github.io` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

<!-- AUTO-CHANGELOG-ABOVE -->
## [Commits] - 2027-01-02

- `1973597` – Merge pull request #375 from joycemeyer-en/docs/database-ai-autocorrect-hash
- `04d5f0d` – docs: document AI autocorrect hash integration in DATABASE.md
- `3032944` – Merge pull request #374 from joycemeyer-en/fix/video-autocorrect-before-db-write
- `61adbc2` – Apply AI video autocorrect before SQLite hash and insert/update
- `3c00ac4` – Merge pull request #373 from joycemeyer-en/docs/english-only-comments-rule
- `14e2de2` – docs: add English-only code comments rule
- `df45006` – Merge pull request #372 from joycemeyer-en/fix/audit-yoy-duplicates-and-bibleparser
- `5667023` – Fix YoY comparison year, remove duplicate code, and align bibleParser keys
- `a707478` – Merge pull request #371 from joycemeyer-en/docs/ai-autocorrect-readme-and-ops
- `07fddab` – docs: document AI content autocorrect cache and word fixes in README and ops docs
- `ad6ca29` – Merge pull request #370 from joycemeyer-en/feat/ai-autocorrect-sync
- `ce0473a` – Integrate JoyceMeyerAPI AI content autocorrect cache and word fixes
- `0f7ed23` – Merge pull request #369 from joycemeyer-en/docs/votd-scraping-and-cron-update
- `e74e8b5` – docs: document VOTD HTML hero scraping fallback and updated cron schedule
- `ec67005` – Merge pull request #368 from joycemeyer-en/feat/votd-html-hero-scraping
- `d8dfaf3` – Add link-independent HTML hero scraping fallback for Bible.com VOTD
- `8064221` – Merge pull request #367 from joycemeyer-en/fix/votd-chapter-link-fallback
- `eebcdf4` – Fix VOTD HTML/Markdown verse link extraction and add 2027-01-02 entry

## [Commits] - 2027-01-01

- `a18aabd` – Merge pull request #366 from joycemeyer-en/docs/live-search-and-filterkit-rules
- `9ef6257` – docs: document scoped live search, footer wrapping, and drpApi scope rules
- `4de1b5f` – Merge pull request #365 from joycemeyer-en/fix/live-search-footer-wrap
- `b0e4759` – Prevent live-search footer count from splitting across lines
- `a35eda9` – Merge pull request #364 from joycemeyer-en/fix/en-bible-section-drpapi
- `f3d9c3d` – Fix swapped drpApi.resolveCompareRange and drpApi.formatShortRange calls in Bible/Section filters
- `f6c6e47` – Merge pull request #363 from joycemeyer-en/fix/search-live-filter-scope
- `5afce65` – Fix live search dropdown filter scope and remove stray drpApi call
- `38d4676` – Merge pull request #362 from joycemeyer-en/fix/live-search-and-search-drp-years
- `1700fd9` – fix: replace stale syncSectionMinYear in section filter and destructure undatedMatched item in search.js
- `18c6cc4` – Merge pull request #361 from joycemeyer-en/docs/sync-filterkit-and-automation
- `f13e87c` – docs: document filterKit.js, scoped DRP years, and SHA-pinned workflows
- `090456c` – Merge pull request #360 from joycemeyer-en/feat/shared-filter-kit-component
- `40a63fa` – feat: extract reusable filterKit.js component library and refactor section filter
- `f3a723d` – Merge pull request #359 from joycemeyer-en/fix/bible-and-search-drp-scoped-years
- `ddb15cb` – fix: scope /bible/ and /search/ date picker years and calendar dots to active filters
- `0dcfdb3` – Merge pull request #358 from joycemeyer-en/fix/section-drp-scoped-years-and-dots
- `f1e3dc7` – fix: scope section date picker years and calendar dots to active filters
- `46d5be3` – Merge pull request #357 from joycemeyer-en/fix/section-drp-custom-selects-and-years
- `8a45c3f` – fix: initialize custom selects and full year range in section date picker
- `9590267` – Merge pull request #356 from joycemeyer-en/fix/section-filter-dropdowns-and-reset
- `06b0d09` – fix: restore resolveCompareRange in initSectionFilter, fix category reset, add section select icons
- `53f1938` – Merge pull request #350 from joycemeyer-en/ci/pin-github-actions-sha
- `9ef8b73` – ci: pin GitHub Actions to verified commit SHAs and add Dependabot
- `2192d98` – Merge pull request #349 from joycemeyer-en/fix/audit-search-drp-tz-and-worker
- `bb94b25` – fix: preserve book filter, remove duplicate DRP compare handler, use SITE_TIMEZONE, clean up worker errors
- `8172698` – Merge pull request #348 from joycemeyer-en/docs/sync-test-counts-and-rules-index
- `4f2ac7d` – docs: update test counts and .agent rules index in README and TESTING
- `3e8f201` – Merge pull request #347 from joycemeyer-en/docs/update-ui-animation-docs
- `aa63950` – docs: document Lordicon-style icon-only button animations and portal UI polish
- `7b4fa1f` – Merge pull request #346 from joycemeyer-en/feat/lordicon-icon-only-animations
- `71bfe0e` – Use Lordicon-style icon-only button animations without button box effects
- `5c429c6` – Merge pull request #345 from joycemeyer-en/fix/copy-btn-hover-jump-and-card-dropdown-zindex
- `42149a3` – Prevent .code-copy-btn position jump on hover and lift .prose-card/.card with open dropdowns
- `425d7eb` – Merge pull request #344 from joycemeyer-en/fix/api-label-copy-tooltip-uniform-buttons
- `10d019f` – Rename API v1 tab/breadcrumb to API, shorten Copy tooltip, fix .code-tab tooltip z-index, and unify button press animation
- `147480b` – Merge pull request #343 from joycemeyer-en/feat/tab-and-panel-animations
- `270bc78` – Add smooth tab press, icon micro-animations, and below-tab panel entrance transitions
- `579d9b2` – Merge pull request #342 from joycemeyer-en/feat/button-icons-and-micro-animations
- `10b2cfa` – Add fitting icons to all buttons and tailored per-icon micro-animations
- `f5b5b0d` – Merge pull request #341 from joycemeyer-en/docs/update-design-system-and-ui-rules
- `a095b64` – Update DESIGN_SYSTEM.md and theme-and-ui-animations.md for Reading Mode and UI animations
- `f73af37` – Merge pull request #340 from joycemeyer-en/feat/universal-button-press-animation
- `a3eaaaf` – Add tactile button press and hover animations for Desktop, Tablet, and Mobile
- `9cfbf46` – Merge pull request #339 from joycemeyer-en/fix/reset-button-default-sort-and-clear
- `9c859c1` – Hide reset button when search input is cleared and default sort is active
- `c1c5c11` – Merge pull request #338 from joycemeyer-en/fix/bible-hide-empty-testament-headings
- `ed6f139` – Hide empty Testament headings when filtering Bible books on /bible/
- `61d1731` – Merge pull request #337 from joycemeyer-en/fix/auto-close-sibling-dropdowns
- `9cfbcdd` – Auto-close sibling dropdowns and popovers when opening another
- `d778a62` – Merge pull request #336 from joycemeyer-en/fix/section-filter-fulltext-and-live-count
- `3bc2e26` – Fix section filter full-text matching (dNorm) and live dropdown result counts
- `c50c3b8` – Merge pull request #335 from joycemeyer-en/feat/unify-smooth-theme-easing
- `9966aac` – Unify all UI animations with theme-toggle easing and spring micro-interactions
- `be96a56` – Merge pull request #334 from joycemeyer-en/fix/smooth-filter-and-reset-animations
- `fa58f97` – Improve exact-height filter collapse animation and reset button transitions
- `6acdf62` – Merge pull request #333 from joycemeyer-en/fix/filter-animations-dropdown-zindex
- `8af5a43` – Fix dropdown stacking over cards, animate filter/reset buttons, sync VOTD ROM.12.2
- `1700eaf` – Merge pull request #332 from joycemeyer-en/feat/reading-mode-theme
- `9394cc6` – Add Reading Mode (pure black #000000) theme, rules, and docs
- `defc705` – Merge pull request #331 from joycemeyer-en/feat/cookie-theme-animations
- `b7323ab` – Add bottom-to-top cookie banner animation and circular wave theme toggle
- `e69e8aa` – Merge pull request #330 from joycemeyer-en/feat/smooth-ui-animations
- `40ec43b` – Add centralized smooth open/close UI animations for modals, popovers, dropdowns, filter panels, and drawer
- `439ba2d` – Merge pull request #329 from joycemeyer-en/docs/readme-book-dropdown-empty-state
- `ae7a132` – Document Bible book dropdowns, empty-book states, and placeholder sync in README
- `9f89459` – Merge pull request #328 from joycemeyer-en/feat/bible-filter-placeholder-sync
- `0ce19ad` – Sync /bible/ search placeholder book names with selected translation
- `379e73b` – chore(audit): update quarterly LanguageTool cache [skip ci]
- `2cabaa3` – Merge pull request #327 from joycemeyer-en/fix/empty-bible-books-and-search-type
- `6ac7e34` – Disable empty Bible books across sections/bible and keep book picker visible on /search/ without Bible type
- `bacaea4` – Merge pull request #326 from joycemeyer-en/feat/section-book-picker-devotionals-posts
- `d2b35f4` – Enable Bible book dropdown on /devotionals/ and /posts/ like /videos/
- `14844b0` – Merge pull request #325 from joycemeyer-en/fix/videos-remove-bible-type-keep-books
- `a7e0d14` – Remove Bible from /videos/ type dropdown while keeping Bible books dropdown visible
- `85065ad` – Merge pull request #324 from joycemeyer-en/docs/sync-readme-bible-spec
- `e162b61` – Update README and BIBLE_AND_COPYRIGHT.md for AMPC default and VOTD parser
- `ce7a514` – Merge pull request #323 from joycemeyer-en/docs/strengthen-votd-agent-rules
- `c704efe` – Strengthen .agent rules for Bible.com VOTD parsing and regression tests
- `c556f83` – Merge pull request #322 from joycemeyer-en/fix/biblecom-primary-votd-parser
- `e3287d8` – Parse primary Bible.com VOTD hero link first (fix ISA.43.18-19)
- `453b603` – Merge pull request #321 from joycemeyer-en/fix/center-tooltips-overflow
- `6629d70` – Center all tooltips and allow popover overflow for edge buttons
- `be99e31` – Merge pull request #320 from joycemeyer-en/docs/agent-bible-votd-tooltip-rules
- `42e80a7` – Add .agent rules for AMPC default, VOTD integrity, and tooltip alignment
- `52b6961` – Merge pull request #319 from joycemeyer-en/fix/tooltips-votd-default-ampc
- `8af9355` – Fix tooltip clipping, daily verse date/cache logic, and set AMPC default
- `4506782` – Merge pull request #317 from joycemeyer-en/fix/book-tr-btn-center
- `a34ad53` – Center text inside .book-tr-btn translation pills
- `88f8732` – Merge pull request #315 from joycemeyer-en/fix/book-popover-translation-click
- `10fd1b6` – Fix translation pill clicks inside book popovers (capture phase)
- `5ebccd4` – Merge pull request #313 from joycemeyer-en/feat/book-popover-translation-switcher
- `a6db8bd` – Add translation selector pills inside book popovers and sync bible-books.json aliases
- `43d341b` – Merge pull request #311 from joycemeyer-en/feat/bible-translation-book-names
- `bb65896` – Update /bible/ book names dynamically per selected Bible.com translation

## [Commits] - 2026-12-31

- `01b9d98` – Merge pull request #309 from joycemeyer-en/fix/bible-books-json-parity
- `1077855` – Use canonical bible-books.json name (Psalms) for all PSA citations
- `3949589` – Merge pull request #307 from joycemeyer-en/docs/update-section-filters-readme
- `8881273` – Document collapsible section filters and faceted Bible picker in README.md
- `edfb408` – Merge pull request #305 from joycemeyer-en/fix/bible-psalm-citation-autocorrect
- `68c6077` – Use singular Psalm for PSA citations and autocorrect
- `da18903` – Merge pull request #303 from joycemeyer-en/feat/faceted-bible-book-availability
- `e555f81` – Dynamically disable empty Bible books and chapters based on active filters
- `0de3f0e` – Merge pull request #301 from joycemeyer-en/fix/sync-all-live-search-filters
- `3b8e2aa` – Sync live-search dropdown with active filters on /search/ and /bible/&lt;usfm&gt;/
- `750fb7b` – Merge pull request #299 from joycemeyer-en/fix/section-live-search-count
- `8f0ec25` – Sync section live-search dropdown count and items with active filters
- `1107ae5` – Merge pull request #297 from joycemeyer-en/feat/section-date-compare
- `99f5f8c` – Add comparison mode to section date range picker
- `829f5da` – Merge pull request #295 from joycemeyer-en/feat/section-bible-live-search
- `34bd3a0` – Align section filter button right, add Bible book picker and scoped live search
- `3e9dda5` – Merge pull request #293 from joycemeyer-en/fix/section-filter-date-popover
- `86bb6b2` – Fix section filter date picker alignment and hidden count badge
- `2a486a3` – Merge pull request #291 from joycemeyer-en/feat/section-collapsible-filters
- `9545ab5` – Add collapsible section filters on /devotionals/, /videos/, and /posts/
- `ad9486c` – Merge pull request #289 from joycemeyer-en/feat/bible-pagination
- `0170549` – feat(bible): add 12-per-page pagination to /bible/&lt;usfm&gt;/ matching /videos/
- `b01a3c7` – Merge pull request #287 from joycemeyer-en/fix/search-shorts-and-cards
- `cd8f160` – fix(search): classify #shorts as short only and align /search/ cards with /bible/&lt;usfm&gt;/
- `42042ad` – Merge pull request #285 from joycemeyer-en/fix/bible-search-count-and-stay
- `c65059f` – fix(bible): include ai_summary in search-index and keep /bible/&lt;usfm&gt;/ live-search footer on page
- `6220f16` – Merge pull request #283 from joycemeyer-en/docs/sync-agent-docs
- `e3a4e42` – docs: sync SECURITY_AND_PRIVACY, AUTOMATION, and DESIGN_SYSTEM with latest changes
- `6fdceba` – Merge pull request #282 from joycemeyer-en/feat/dynamic-theme-tooltip
- `bea0b2a` – feat(ui): show dynamic Light mode/Dark mode tooltip on theme toggle
- `382efd6` – Merge pull request #280 from joycemeyer-en/fix/center-all-tooltips
- `9fc4471` – fix(css): center all desktop tooltips on their trigger elements
- `98e262d` – Merge pull request #278 from joycemeyer-en/feat/modal-intro-subtitle
- `fddd97c` – feat(ui): move intro text into developer modal subtitle
- `1e130ec` – Merge pull request #276 from joycemeyer-en/feat/modal-subtitle
- `0e4aaab` – feat(ui): add API & MCP & DOC subtitle to developer modal header
- `a302800` – Merge pull request #274 from joycemeyer-en/feat/developer-modal-copy
- `4cad0e6` – feat(ui): update developer modal title, intro, and card copy
- `4a8325c` – Merge pull request #272 from joycemeyer-en/feat/portal-labels-and-modal-layout
- `e06be73` – feat(ui): update developer footer labels and make modal cards full-width
- `c6ca490` – Merge pull request #270 from joycemeyer-en/fix/security-and-code-quality
- `1cc55a0` – fix: harden security, validation, and workflow reliability
- `647cc95` – Merge pull request #268 from joycemeyer-en/fix/center-tag-badges
- `a925046` – fix(css): center numbers inside .book-group-count badges
- `52c388d` – Merge pull request #267 from joycemeyer-en/fix/bible-card-search-parity
- `54ed59c` – fix(bible): align /bible/&lt;usfm&gt;/ data-search index and query normalization with live search
- `5f90207` – Merge pull request #266 from joycemeyer-en/fix/pin-languagetool-and-mcp-cors
- `9810a3d` – fix(security): pin LanguageTool Docker digest and restrict authenticated MCP CORS
- `3f6c895` – Merge pull request #265 from joycemeyer-en/fix/security-audit-and-docs-sync
- `69ba60c` – fix: align EN Bible filter timezone, harden MCP validation, and sync *.md docs
- `a1ca083` – Merge pull request #264 from joycemeyer-en/docs/sync-agent-specs-and-design
- `5ad16ef` – Sync SECURITY_AND_PRIVACY.md and DESIGN_SYSTEM.md with latest CSP and UI updates
- `0913a0a` – Merge pull request #262 from joycemeyer-en/docs/back-to-top-smooth-rule
- `b49b223` – Include smooth Back-to-Top button scroll in .agent rule
- `2bb3d6a` – Merge pull request #260 from joycemeyer-en/docs/smooth-progress-bar-rule
- `3e87d6d` – Include smooth reading progress bar transition in .agent rule
- `f6ee4fb` – Merge pull request #258 from joycemeyer-en/docs/smooth-scroll-rule
- `e322458` – Add smooth in-page anchor scrolling and progress sync rule to .agent
- `46be46b` – Merge pull request #256 from joycemeyer-en/fix/smooth-anchor-scroll-and-progress
- `dc4fee7` – Enable smooth anchor scrolling on click and sync reading progress on Docs filter
- `a2fd6b7` – Merge pull request #254 from joycemeyer-en/fix/docs-search-tag-spacing
- `ba0b5ae` – Add spacing between Docs search input and count badge
- `e8ce03f` – Merge pull request #252 from joycemeyer-en/feat/library-plugzap-icons-everywhere
- `26c4e12` – Use library icon for Docs, plugZap for API everywhere, and widen Docs sidebar
- `d37d43f` – Merge pull request #250 from joycemeyer-en/feat/docs-sidebar-circular-icons-subtitles
- `94be71d` – Use circular icon badges and 2-line title/subtitle layout in Docs sidebar
- `86bbcef` – Merge pull request #248 from joycemeyer-en/feat/portal-braces-plugzap-and-docs-icons
- `c84ebe9` – Use braces for API/Docs dropdowns, plugZap for API v1 tab, and match Docs sidebar icons
- `dc1ad1a` – Merge pull request #246 from joycemeyer-en/feat/docs-lucide-sidebar-icons
- `c9ca58d` – Use Lucide-style chapter icons in Docs sidebar
- `1c7f314` – Merge pull request #244 from joycemeyer-en/feat/docs-sidebar-icons-and-count-tag
- `3598c30` – Use bible icon for daily.json, add Docs sidebar icons, and style search count as tag
- `b7b7415` – Merge pull request #242 from joycemeyer-en/fix/mobile-codeblock-scroll-and-daily-verse-icon
- `5fd721c` – Improve mobile/tablet codeblock inner scroll, update rules, and use bible icon for daily verse
- `4db4e50` – Merge pull request #240 from joycemeyer-en/feat/api-docs-dropdown-option-icons
- `68aaa74` – Add per-option icons to API endpoint and Docs example dropdowns
- `e7cf871` – Merge pull request #238 from joycemeyer-en/fix/csp-codeblock-scroll-and-api-dropdown-icons
- `59f8f29` – Harden CSP style-src, add codeblock inner scroll, and add API/Docs dropdown icons
- `42c8b7b` – Merge pull request #236 from joycemeyer-en/fix/security-and-error-handling
- `55be2c6` – Harden MCP date validation, previewServer error handling, URL sanitization, and JAR checksum
- `ec604dd` – Merge pull request #234 from joycemeyer-en/fix/chapter-button-hidden-css
- `2543b34` – Ensure hidden chapter buttons respect [hidden] display:none
- `37b264e` – Merge pull request #232 from joycemeyer-en/docs/inner-scroll-and-tooltip-rules
- `da432eb` – Add inner scroll, modal, cookie toast, and tooltip rules to .agent
- `5322126` – Merge pull request #230 from joycemeyer-en/fix/tooltip-font-and-bible-live-search
- `40f2d78` – Ensure tooltip font consistency and scope Bible live search to current book
- `5766541` – Merge pull request #228 from joycemeyer-en/docs/cls-prevention-rule
- `8f2c9e0` – Add CLS and scroll stability rule to .agent/rules
- `b61c63a` – Merge pull request #226 from joycemeyer-en/fix/layout-shift-stability
- `9173586` – Prevent layout shifts on load and update design/performance docs
- `4fc7194` – Merge pull request #224 from joycemeyer-en/feat/vazirmatn-fa-tooltip-font
- `e3d8b88` – Use self-hosted Vazirmatn font for FA language tooltip
- `15cb0b5` – Merge pull request #222 from joycemeyer-en/fix/tooltip-downward-position
- `3100472` – Open close and copy button tooltips downward to avoid container clipping
- `27d4082` – Merge pull request #220 from joycemeyer-en/feat/icon-button-desktop-tooltips
- `70867b2` – Add desktop-only CSS tooltips to header, modal, back-to-top, and popover close buttons
- `4191f66` – Merge pull request #218 from joycemeyer-en/fix/mobile-tablet-filter-buttons-inline
- `ae0ab03` – Keep Search and Reset buttons side-by-side on mobile and tablet
- `333bd04` – Merge pull request #216 from joycemeyer-en/feat/desktop-only-css-tooltips
- `56ec65e` – Use desktop-only CSS tooltips across all title elements
- `0201c06` – Merge pull request #214 from joycemeyer-en/feat/reset-icon-tooltip
- `7badd65` – Add styled hover/focus tooltip to icon-only reset buttons
- `444ef8c` – Merge pull request #212 from joycemeyer-en/docs/no-asset-version-query-rule
- `0760dec` – Document rule against ?v= cache-busting query strings on static assets
- `ac4f5d4` – Merge pull request #210 from joycemeyer-en/feat/live-search-gray-clear-and-icon-reset
- `361c0aa` – Add live search dropdown on Bible pages, gray search cancel icon, and icon-only reset button
- `f5c3e32` – Merge pull request #208 from joycemeyer-en/fix/remove-asset-version-query
- `80f497d` – Remove ?v= cache-busting query strings from CSS and JS asset URLs
- `8731e81` – Merge pull request #206 from joycemeyer-en/feat/mobile-two-col-books-and-sticky-headings
- `48665ec` – Use 2-column mobile grid for Bible books and restore sticky OT/NT headings
- `957e746` – Merge pull request #204 from joycemeyer-en/fix/css-cache-bust-and-heading-overlap
- `9f638b8` – Bump styles.css cache version and fix sticky heading overlap in book popover
- `c90639a` – Merge pull request #202 from joycemeyer-en/fix/mobile-popover-modal-scroll
- `39046ea` – Improve mobile modal layout and inner scrolling for date and book popovers
- `16c342c` – Merge pull request #200 from joycemeyer-en/feat/bible-compare-mode
- `55ca731` – Add compare mode and compare banner to Bible book date range picker
- `6fef2e1` – Merge pull request #198 from joycemeyer-en/feat/bible-chapter-grid-popover
- `ece75bb` – Use chapter tile grid in right pane of Bible book popover
- `4fcbbff` – Merge pull request #196 from joycemeyer-en/feat/bible-two-col-verse-popover
- `b757e62` – Use two-column book-popover layout for Bible verse picker with inactive other books
- `a053ba9` – Merge pull request #194 from joycemeyer-en/feat/search-drp-and-title-sort
- `b0f8f91` – Use shared date range picker on Bible pages and add Title A-Z/Z-A sort
- `001fa10` – Merge pull request #192 from joycemeyer-en/fix/btn-css-brace-syntax
- `331bcc9` – Fix stray closing brace inside .btn CSS rule
- `00a1a9d` – Merge pull request #190 from joycemeyer-en/feat/bible-book-search-parity
- `2039cab` – Align Bible book filter UI and controls with global search
- `a2f694d` – Merge pull request #188 from joycemeyer-en/fix/search-custom-select-sync-on-load
- `10e6010` – fix(search): sync custom-select triggers and icons on page load with URL params
- `4cba2b3` – Merge pull request #186 from joycemeyer-en/feat/bible-book-topic-filter-and-search-style
- `cd33fce` – feat(bible): add topic filter and match /search/ filter bar style on /bible/&lt;book&gt;/
- `5fec510` – Merge pull request #184 from joycemeyer-en/feat/lucide-list-filter-and-sort-icons
- `71650b6` – feat(ui): use Lucide list-filter for Relevance and arrow-down-wide-narrow for general sort
- `e7b3338` – Merge pull request #182 from joycemeyer-en/feat/relevance-arrow-up-down-icon
- `cf4c457` – feat(ui): use arrow-up-down icon for Relevance sort option
- `189c872` – Merge pull request #180 from joycemeyer-en/feat/shorts-and-relevance-icons
- `726c581` – feat(ui): use YouTube Shorts and target Relevance icons in dropdowns
- `913a764` – Merge pull request #178 from joycemeyer-en/fix/custom-select-trigger-icon-sync
- `4d98ce4` – fix(ui): sync .select-icon-wrap trigger icon with selected option
- `52bafb6` – Merge pull request #176 from joycemeyer-en/feat/category-and-sort-option-icons
- `23d18b5` – feat(ui): use /categories/ icons for topic options and distinct sort icons
- `55310f0` – Merge pull request #174 from joycemeyer-en/feat/custom-select-option-icons
- `f5e43e0` – feat(ui): add contextual icons to custom-select dropdown options
- `4b11914` – Merge pull request #172 from joycemeyer-en/fix/custom-select-icon-padding
- `0857933` – fix(css): apply icon padding and flex sizing to .custom-select-trigger
- `244d0dc` – Merge pull request #170 from joycemeyer-en/fix/select-icon-padding-and-bible-layout
- `562cba6` – fix(search,bible): fix select icon padding and match /search/ layout on /bible/
- `2c7f941` – Merge pull request #168 from joycemeyer-en/feat/filter-icons-and-verse-popover
- `50562f5` – feat(search,bible): add filter icons, dropdown spacing, and searchable verse popover
- `422c0fa` – Merge pull request #166 from joycemeyer-en/style/book-popover-ot-nt-headers
- `0c4090d` – style(search): redesign OT/NT group headers as sticky accent pills
- `c23d5d0` – Merge pull request #164 from joycemeyer-en/feat/book-popover-ot-nt-divider
- `72c60fe` – feat(search): separate Old Testament (39) and New Testament (27) with divider line
- `c79e506` – Merge pull request #162 from joycemeyer-en/feat/book-chapter-count-badges
- `e46d194` – feat(search): show content count badges on Bible chapter buttons
- `b8f1ed5` – Merge pull request #160 from joycemeyer-en/fix/book-popover-two-column-chapters
- `b609170` – fix(search): two-column Bible book + chapter popover with top search bar
- `93b7847` – Merge pull request #158 from joycemeyer-en/feat/search-bible-book-popover
- `ef91f42` – feat(search): move Bible book picker next to date picker with searchable popover
- `5587201` – Merge pull request #156 from joycemeyer-en/fix/search-type-bible-linked-content
- `4d6b4f1` – fix(search): filter verse-linked content when type=bible is selected
- `ae220ef` – Merge pull request #154 from joycemeyer-en/feat/search-type-bible
- `c013b02` – feat(search): include Bible books as searchable type (bible) on /search/
- `4231585` – Merge pull request #152 from joycemeyer-en/feat/search-bible-book-filter-and-input-fix
- `3a7a2ed` – feat(search,bible): add Bible book filter to /search/ and fix /bible/ filter input styling
- `c71c394` – Merge pull request #150 from joycemeyer-en/feat/bible-book-verse-filter
- `9619adf` – feat(bible): add verse, type, keyword filter and sort bar to /bible/&lt;book&gt;/ pages
- `9e2d671` – Merge pull request #148 from joycemeyer-en/fix/badge-centering
- `2969611` – fix(css): center .badge and .badge-accent text vertically and horizontally

## [Commits] - 2026-12-30

- `6bdaf5e` – Merge pull request #146 from joycemeyer-en/fix/hero-video-button-no-count
- `fc43ee5` – ui: remove video count from hero Watch Videos button
- `b56dab1` – Merge pull request #144 from joycemeyer-en/fix/verify-docs-max-buffer
- `c6ff2a9` – fix(ci): raise execFileAsync maxBuffer to 32MB for large search-index output
- `72223ff` – Merge pull request #142 from joycemeyer-en/fix/swift-tuple-return
- `18bc05a` – fix(ci): return (Data, Int) from Linux Swift syncFetch instead of URLResponse()
- `621d949` – Merge pull request #140 from joycemeyer-en/fix/swift-sendable-box
- `21403b5` – fix(ci): use Sendable SyncBox and global URLSession replacement for Linux Swift 6
- `b95fbcf` – Merge pull request #138 from joycemeyer-en/fix/verify-docs-swift-dart
- `d5ff20c` – fix(ci): use FoundationNetworking dataTask on Linux Swift, close Dart HttpClient, and sync FA content in verify-docs-examples
- `fa58fc8` – Merge pull request #136 from joycemeyer-en/fix/verify-docs-linux-swift
- `9445ed5` – fix(ci): fix Swift Linux runner and FA build step in verify-docs-examples
- `aec4df6` – Merge pull request #134 from joycemeyer-en/fix/csp-script-src-strict
- `2f3435a` – security(csp): remove unsafe-inline from script-src using theme-init.js
- `e849b14` – Merge pull request #132 from joycemeyer-en/fix/full-audit-and-docs-sync
- `14c12a3` – fix: resolve code/security audit findings and sync *.md docs
- `9c4fac0` – Merge pull request #130 from joycemeyer-en/feat/lang-name-badge
- `981dbf8` – feat(ui): display language name pill badge above code explorer blocks
- `700341c` – Merge pull request #128 from joycemeyer-en/docs/sync-devicon-and-ci-docs
- `f5ae4a9` – docs: document Devicon language icons, icon-only copy buttons, and ubuntu-24.04 CI runner
- `527e75e` – Merge pull request #126 from joycemeyer-en/feat/devicon-lang-tabs
- `537abef` – feat(ui): use official flat Devicon SVGs for programming language tabs
- `31dc6a2` – Merge pull request #124 from joycemeyer-en/fix/ci-verify-docs-ubuntu-24
- `f54d417` – ci: pin ubuntu-24.04 for verify-docs-examples (setup-swift compatibility)
- `32338db` – Merge pull request #122 from joycemeyer-en/feat/icon-only-copy-buttons
- `afa35dc` – feat(ui): place icon-only copy button inside code blocks
- `b351645` – Merge pull request #120 from joycemeyer-en/feat/icon-only-lang-tabs
- `e5218b2` – feat(ui): switch language tabs to compact icon-only buttons with tooltips
- `b712a3a` – Merge pull request #118 from joycemeyer-en/feat/flat-lang-tab-icons
- `106a5aa` – feat(ui): add flat monochrome SVG logos to the 14 language tabs
- `02369b6` – Merge pull request #116 from joycemeyer-en/docs/sync-design-system-portal-ui
- `8fe37b7` – docs: document unified developer portal and custom-select date picker in DESIGN_SYSTEM
- `a6f97fb` – Merge pull request #114 from joycemeyer-en/style/custom-drp-select-dropdowns
- `8d88909` – style: use custom-select dropdowns for month and year in Date Range Picker
- `5b03da4` – Merge pull request #112 from joycemeyer-en/feat/sync-all-playlists-and-history
- `1709817` – feat: sync all YouTube playlists and full devotionals/posts history
- `7221e3d` – Merge pull request #110 from joycemeyer-en/style/full-width-portal-cards
- `9508e6f` – style: render developer portal cards full-width on /api/, /mcp/, and /docs/
- `88f79d2` – Merge pull request #108 from joycemeyer-en/style/docs-search-font-and-portal-cards
- `66e2e94` – style: inherit font-family on docs search input and replace dense notice boxes with cards on /api/ and /mcp/
- `caebd36` – Merge pull request #106 from joycemeyer-en/fix/full-audit-code-security-docs
- `c6bba00` – fix: resolve full code/security audit findings and sync all markdown docs
- `b7d61ec` – Merge pull request #104 from joycemeyer-en/feat/unified-developer-portal
- `382cb4b` – feat: unify /api/, /mcp/, and /docs/ developer portal with sidebar search, TOC, breadcrumbs, and exact MCP specs
- `36c8031` – Merge pull request #102 from joycemeyer-en/docs/sync-automation-testing-real-langs
- `a5638dd` – docs: document test:docs-real and verify-docs-examples.yml in AUTOMATION.md and TESTING.md
- `7212093` – Merge pull request #100 from joycemeyer-en/ci/verify-docs-examples-real-languages
- `d06c850` – ci: add real-language docs verification runner and GitHub Actions workflow
- `c8ea3da` – Merge pull request #98 from joycemeyer-en/docs/clarify-date-limit-offset-pages
- `7fb039e` – docs: clarify date, limit, and offset on /api/, /mcp/, and /docs/ and expand /docs/ reference
- `5713df0` – Merge pull request #96 from joycemeyer-en/docs/sync-api-mcp-testing-specs
- `a64365a` – docs: sync PUBLIC_API, MCP_INTEGRATION, and TESTING specs with latest filters and tests
- `479129a` – Merge pull request #94 from joycemeyer-en/fix/docs-examples-real-language-tests
- `94e7a56` – fix(en): fix binary QR PNG handling across all languages in docsExamples
- `5a9b37a` – Merge pull request #92 from joycemeyer-en/fix/api-keep-clean-url
- `0c662e6` – fix(en): keep browser URL clean on /api/ when changing endpoint or filters
- `81f737b` – Merge pull request #90 from joycemeyer-en/style/api-single-row-actions
- `1323820` – style(en): keep /api/ filters and action buttons on one row on desktop
- `56c5eac` – Merge pull request #88 from joycemeyer-en/style/api-controls-36px-inline-labels
- `8be2096` – style(en): match 36px height across /api/ controls and embed Limit/Offset labels
- `6762ab2` – Merge pull request #86 from joycemeyer-en/style/api-console-two-row-actions
- `a4a5722` – style(en): place /api/ action buttons on second row alongside filters
- `df6eed9` – Merge pull request #84 from joycemeyer-en/fix/scope-api-filters-by-endpoint
- `f9f6d8e` – fix(en): scope /api/ date and limit/offset filters to supporting endpoints, update docs & MCP
- `42391a9` – Merge pull request #82 from joycemeyer-en/fix/jq-slice-stepper-limit-500
- `18b3357` – fix(en): fix jq slice on object endpoints, add stepper arrows, raise limit to 1-500, update docs
- `eea0fdd` – Merge pull request #80 from joycemeyer-en/style/api-number-inputs
- `4b14359` – style(en): hide native number spinners and polish focus ring on /api/ inputs
- `9782778` – Merge pull request #78 from joycemeyer-en/feat/rest-search-url-and-14-lang-docs
- `e286580` – feat(en): add GET /api/v1/search URL query endpoint, filtered cURL/URL in explorer, and 14-lang date/limit docs
- `959a339` – Merge pull request #76 from joycemeyer-en/feat/api-custom-date-picker
- `e9a1a9a` – feat(en): use custom Date Range Picker UI on /api/ instead of native date inputs
- `01187e3` – Merge pull request #74 from joycemeyer-en/feat/drp-top-right-and-close-btn
- `6b40bcd` – feat(en): move date picker to top-right bar and add popover close button
- `9f23739` – Merge pull request #72 from joycemeyer-en/feat/api-mcp-limits-and-date-docs
- `f538fef` – feat(en): add min/max limits (1-100) and offset to MCP/API, dateRange in meta.json, and update /docs/
- `b1859a8` – Merge pull request #70 from joycemeyer-en/fix/drp-popover-clear-ui
- `adf6825` – fix(en): keep date picker open while selecting range, add clear button, align trigger UI
- `8ad9cbf` – docs(en): document Date Range Picker in README and MCP search_content params
- `c814dc3` – Merge pull request #68 from joycemeyer-en/fix/compare-banner-hidden
- `85469d7` – fix(en): hide .search-compare-banner when [hidden] is set
- `0b2de59` – Merge pull request #66 from joycemeyer-en/feat/mcp-search-date-range
- `4a20b2a` – feat(en): add date range, preset, and compare mode to MCP search_content
- `71a0c03` – Merge pull request #64 from joycemeyer-en/feat/search-date-range-picker
- `331fee2` – feat(en): add Date Range Picker with Quick Select and Compare Mode to /search/
- `7daef19` – Merge pull request #62 from joycemeyer-en/style/no-justify-headings
- `534c290` – style(en): keep headings start-aligned inside .text-justify
- `c6e8af7` – Merge pull request #60 from joycemeyer-en/style/justify-card-excerpt
- `f0233d5` – style(en): justify .card-excerpt text
- `869720a` – Merge pull request #58 from joycemeyer-en/docs/votd-automation-update
- `13d710a` – docs(en): update AUTOMATION.md for VOTD no-future-fallback
- `a4c90fb` – Merge pull request #56 from joycemeyer-en/fix/votd-no-future-fallback
- `b0b30ff` – fix(en): stop pre-calculating future VOTD and fix 2026-12-19 to ISA.7.14
- `e2a1a92` – Merge pull request #54 from joycemeyer-en/docs/agent-lt-updates
- `f164544` – docs(en): document Bible-book LT protection and audit logging in .agent
- `11e93ed` – Merge pull request #52 from joycemeyer-en/chore/lt-ignore-bible-names
- `0596b4c` – chore(en): add Bible translations and biblical names to LT ignore list
- `b466566` – Merge pull request #50 from joycemeyer-en/fix/lt-ignore-and-cache-cleanup
- `288f65a` – fix(en): remove false-positive German/context entries from LT cache
- `9b04dbc` – Merge pull request #48 from joycemeyer-en/feat/lt-bible-ignore-and-audit-log
- `e55d840` – feat(en): auto-protect Bible books in LanguageTool and log candidates
- `40ffbb4` – Merge pull request #46 from joycemeyer-en/fix/lt-bodytext-and-dash-spacing
- `9ef8dc5` – fix(en): allow bodyText/bodyHtml update from LanguageTool cache
- `47f8534` – chore(audit): update quarterly LanguageTool cache [skip ci]
- `89e6b44` – Merge pull request #44 from joycemeyer-en/docs/languagetool-audit-badge
- `a4fe77c` – docs(en): add LanguageTool Audit badge to README.md
- `7d58405` – Merge pull request #42 from joycemeyer-en/fix/security-and-code-audit
- `1cc9a91` – fix(security): harden workflows, MCP tools, modal URLs, and sync
- `47c706f` – Merge pull request #40 from joycemeyer-en/docs/languagetool-attribution
- `d349f9e` – docs(en): add LanguageTool GitHub attribution to /copyright/ and *.md docs
- `375359d` – Merge pull request #38 from joycemeyer-en/feat/quarterly-languagetool-docker
- `20e1e08` – feat(en): add quarterly self-hosted LanguageTool Docker audit workflow
- `c492cfe` – Merge pull request #36 from joycemeyer-en/fix/languagetool-manual-opt-in
- `336aaaa` – fix(en): gate LanguageTool behind ENABLE_LANGUATOOL_CHECK=1 and update README Key Features
- `f09cdf9` – docs(ops): document LanguageTool free-tier API endpoint and rate limits
- `b750360` – docs: document autocorrect-words.json, languageToolChecker, and 16/16 tests
- `6026ca0` – Merge pull request #34 from joycemeyer-en/feat/languagetool-new-content-check
- `90e3ec3` – feat(en): add safe LanguageTool check for new content
- `4a21e0f` – Merge pull request #32 from joycemeyer-en/feat/autocorrect-words-json
- `586e7f7` – feat(en): load whole-word autocorrect fixes from config/autocorrect-words.json

## [Commits] - 2026-12-29

- `3da2b91` – docs: document daily_highlights_history.json and 14/14 tests
- `9686baf` – Merge pull request #30 from joycemeyer-en/feat/daily-highlights-history
- `19dc1be` – feat: persist daily_highlights_history.json for Daily Inspiration stability
- `f58fb14` – fix(bible): normalize Unicode thin spaces in English Bible references
- `2221d23` – docs: update README and TESTING.md for JoyceMeyerAPI and 13/13 tests
- `3ce63a4` – fix(sync): apply English auto-correction to AI video summaries
- `12d1405` – fix(bible): parse English multi-verse comma lists (e.g. John 17:11, 14-16)
- `002efb8` – docs: add English JSDoc comment for loadVideoEnrichmentMap
- `ffbaecd` – Merge pull request #28 from joycemeyer-en/feat/video-enrichment-sync
- `4aec83a` – feat: integrate JoyceMeyerAPI video summary and Bible references
- `4d0624a` – Merge pull request #26 from joycemeyer-en/docs/update-votd-cron-md
- `708e415` – docs: document 5-tier VOTD sync and morning cron schedule
- `38462a3` – Merge pull request #25 from joycemeyer-en/fix/mobile-back-to-top-sticky-hover
- `c41ceb2` – fix(mobile): prevent sticky hover/focus on back-to-top button
- `8fc6bc0` – Merge pull request #23 from joycemeyer-en/fix/votd-morning-cron-and-de-fallback
- `33c0575` – fix(votd): add morning cron checks and bible.com/de fallback

## [Commits] - 2026-12-28

- `6dd7ab7` – Merge pull request #21 from joycemeyer-en/docs/update-mcp-zod-badge
- `0c1d263` – docs(mcp): update Zod badge to 4.6.7
- `621133f` – Merge pull request #20 from joycemeyer-en/fix/security-and-code-hardening
- `1d9f93b` – security: harden URL sanitization, MCP auth/error handling, previewServer, and zod
- `cb6d480` – Merge pull request #18 from joycemeyer-en/fix/en-remaining-german-desc
- `fe24b11` – fix(sync): expand isLikelyGermanText to clean remaining 4 German video descriptions
- `7dfc593` – Merge pull request #16 from joycemeyer-en/docs/add-locale-autocorrect-rule
- `923b92a` – docs(agent): add EN-specific content locale and autocorrect rules
- `eb11565` – Merge pull request #15 from joycemeyer-en/fix/en-youtube-locale-cleanup
- `ce674cf` – fix(sync): enforce hl=en&gl=US on YouTube player API and replace German video metadata
- `c255090` – Merge pull request #13 from joycemeyer-en/feat/css-text-justify
- `5150089` – feat(ui): add reusable .text-justify class for prose and daily spotlight
- `a8ac2d6` – Merge pull request #11 from joycemeyer-en/docs/update-votd-and-sync-docs
- `a21073b` – docs: update VOTD 4-tier peer fallback, YouTube date API, and 404 docs
- `8b04fde` – Merge pull request #10 from joycemeyer-en/fix/votd-date-and-peer-sync
- `a974deb` – fix(votd): reject stale Bible.com dates, add peer fallback, and sync 2026-12-28 VOTD

## [Commits] - 2026-12-27

- `20e7e8b` – Merge pull request #9 from joycemeyer-en/fix/responsive-404
- `83195fb` – fix(ui): make 404 page responsive across mobile, tablet, and desktop
- `747daff` – Merge pull request #8 from joycemeyer-en/fix/en-youtube-exact-dates
- `a26e730` – fix(sync): resolve exact YouTube publishDate via player JSON API
- `547cae9` – Merge pull request #7 from joycemeyer-en/fix/youtube-exact-dates
- `b840d55` – fix(sync): fetch exact YouTube publishDate instead of placeholder dates
- `80027d3` – Merge pull request #6 from joycemeyer-en/docs/update-tap-highlight-md
- `4e727d2` – docs(.agent): document tap-highlight removal and deduplicated source buttons
- `aa57c3a` – Merge pull request #5 from joycemeyer-en/fix/mobile-tap-highlight
- `4784a4e` – style(mobile): disable rectangular webkit tap highlight on buttons and links
- `c8168f0` – Merge pull request #4 from joycemeyer-en/fix/dedupe-source-buttons
- `e4db116` – fix(ui): deduplicate source action button when devotional and external URLs match
- `dbc9e2b` – Merge pull request #3 from joycemeyer-en/docs/update-agent-md
- `4886f6e` – docs(.agent): document CI db:migrate/sync step and mobile pagination rule
- `ab2d424` – Merge pull request #2 from joycemeyer-en/fix/ci-db-migrate
- `8ac6246` – fix(ci): run db:migrate and sync before build in pull_request CI
- `8a9e92d` – Merge pull request #1 from joycemeyer-en/fix/mobile-pagination-wrap
- `e7a0348` – fix(mobile): keep pagination buttons in one row on mobile
- `183d94b` – docs(.agent): add English Desktop/Tablet/Mobile responsive CSS rules
- `d39e400` – style(tablet): widen toast max-width and compact padding for landscape tablets
- `25c57b0` – style(pagination): inherit font-family and pointer cursor on .page-link buttons
- `72abfb5` – feat(search): match static pagination with sliding window and prev/next buttons
- `35a0651` – docs(.agent): document 3-tier VOTD scraping, 00:00 fallback parity, and MCP timezone
- `643ffcc` – fix(votd): prefer date near Verse of the Day in full HTML parsing
- `733b39c` – docs: document 3-tier Bible.com scraping, shared 00:00 fallback, and MCP timezone
- `72adf00` – fix(mcp): use Europe/Berlin date instead of UTC in get_daily_verse_and_inspiration
- `d6c6129` – feat(votd): add full HTML web-scraping layer before markdown fallback
- `ec72ab2` – fix(votd): bypass Jina cache, verify Bible.com date, and unify fallback pool across FA/DE/EN
- `0be8619` – style(mobile,tablet): refine toast text size and safe-area bottom spacing

## [Commits] - 2026-12-26

- `0e1a30a` – style(tablet): adapt toast notification text and spacing for tablet viewports
- `15929b9` – fix(mobile): scope display:contents to .share-actions-row so Official Channels stays horizontal
- `62cb50e` – style(shortlink): increase shortlink URL font-size for better readability
- `1d00b68` – style(mobile): enlarge and evenly span share buttons full-width
- `b67d095` – fix(mobile): reset min-height so copy and share buttons are exact circles
- `68af7ec` – fix(mobile): move share @media(max-width:640px) after base rules so all 9 buttons stay in one row
- `46dcfde` – style(mobile): make copy and share buttons icon-only beside social icons
- `02e01d5` – style(tablet): keep share actions and social icons in single row on iPad mini
- `bb22a54` – style(share): place social icons beside action buttons on desktop
- `bdbd19f` – style(ui): shrink shortlink URL font-size and keep card action buttons single-line
- `cedf342` – style(share): use stacked Share & ShortLink card layout across all viewports
- `2926973` – style(share): split ShortLink and Share into two separate cards
- `80946f0` – chore(ui): shorten official channels label to Official Channels
- `ca3bdf3` – style(share): restore 2.35rem/0.5rem icon sizing and only compact below 420px
- `f4bd0c0` – style(mobile,tablet): keep share icons single-row, full-width source buttons, normalize em-dash
- `ce41c42` – style(tablet): stack hero action buttons vertically like mobile
- `5807365` – style(mobile): keep shortlink URL on one line and reduce tag font size globally
- `1e0b1aa` – feat(search): make category tags clickable links to /categories/&lt;slug&gt;/
- `9141241` – style(video): render yellow series badge on dedicated row below category tags
- `1c4e7f6` – style(search): place search input full-width above filter dropdowns on desktop
- `29c2a72` – style(ui): stack tablet card/verse buttons, place yellow series tag below categories, tighten dropdown font
- `5f7748f` – style(cards): place category badge-neutral consistently on second row in card-meta
- `40d100a` – fix: replace em-dash (—) with hyphen (-) in UI and English auto-correction
- `a070bbe` – fix(api): sync custom select on quick endpoint click
- `753fb6e` – style(search): move category tag to card-meta and make View button full-width
- `e307caa` – feat(ui): style all select dropdowns with themed custom select and inner scroll
- `0581b48` – style(search): move live-search scrollbar into inner wrapper like modals
- `6979241` – style(mobile): widen mobile drawer to 352px and tighten live-search meta
- `9ff3e94` – docs: sync Directory Structure in ARCHITECTURE.md with actual files
- `9efe159` – style(mobile): prevent badge/date wrapping inside live-search dropdown
- `3f104c9` – ci: add 7-day automatic workflow run cleanup and update retention/docs
- `3ec50d3` – fix(sync): normalize glued em-dashes, &hellip; entities, and double periods in EN
- `9e5a87e` – style(mobile): stack .card-actions and .verse-actions full-width with equal height
- `83a174b` – docs: polish PLAN.md, ARCHITECTURE.md, and PUBLIC_API.md formatting and MCP/docs refs
- `cb22989` – docs: remove duplicate bullet point below README documentation table
- `a1deba2` – docs: polish README and mcp/README layout, tables, and quick navigation
- `2426e99` – docs: update TESTING.md, DEPLOYMENT.md, and TASKS.md for Phase 16 and 4/4 MCP tests
- `c9c09ac` – docs: link mcp/README.md and MCP_INTEGRATION.md in README
- `11d3309` – fix(mcp): use stateless StreamableHTTP in httpHandler and test initialize flow
- `ff809c5` – docs(mcp): add cloud platform table with official URLs to mcp/README
- `ae227ac` – feat(mcp): add Cloudflare Workers WebStandard adapter, wrangler.toml, and docs
- `d0c65e0` – docs: add Vercel and Cloud PaaS badges to README and mcp/README
- `029b027` – feat(mcp): add Vercel serverless handler and PaaS HTTP deployment support
- `df7777b` – chore(resources): omit subtitles from resource cards
- `23d1a55` – chore(resources): remove repeated boilerplate subtitles from resource cards
- `ec33ef1` – fix(ui,mobile): span full width for single-button .card-actions and prevent button text overflow
- `15fdfb1` – feat(seo): add noindex, nofollow to 404.html and document in SEO spec
- `038a53b` – feat(seo): shorten EN meta description for Google snippets and label hero badge as independent archive
- `2ef2473` – fix(i18n,sync): unify EN timezone to Europe/Berlin for consistent daily VOTD

## [Commits] - 2026-12-25

- `12f5474` – fix(ui,mobile): polish .cookie-toast spacing and font-size on mobile
- `199bb79` – fix(ui,cookie): isolate cookie-banner scroll inside .cookie-banner-inner
- `0366862` – docs(agent): update TASKS, PUBLIC_API, and TESTING for Phase 15 (/docs/, 9 MCP tools, mobile polish)
- `53c69fb` – fix(api,mobile): icon-only quick-test button on mobile
- `276790f` – fix(ui,mobile): hide modal-footer caption text on mobile
- `14bdf5b` – fix(ui,modal): restore mobile modal-body touch scrolling and polish modal-footer layout
- `875e0d7` – fix(ui): contain modal and cookie-banner scroll within viewport across desktop/tablet/mobile
- `b2c40bd` – feat(i18n): include weekday name in English shortDate everywhere
- `ab7f608` – fix(ui): enforce 2-col grid and equal button widths across cards, verse, and share bar
- `eba83f7` – fix(ui,mobile): polish .badge-accent and .card-meta .badge wrapping
- `692c07e` – fix(ui): equalize paired button widths in cards, verse box, and share bar
- `001a43d` – ui(docs): simplify Swift, Kotlin, Dart, and C# language labels
- `1a90c6f` – fix(ui,mobile): pin YouTube iframe to full 16:9 .yt-embed-box on mobile/tablet
- `23e916b` – fix(mobile): bust CSS/JS cache, prevent li/code overflow, polish badge wrapping
- `0241f46` – fix(ui,mobile): remove duplicate JSON copy btn, move code copy btn, fix mobile/RTL polish
- `e3fcd01` – feat(docs,mcp): match QR PNG parameters to site style (512x512, qzone=2, #0b1324)
- `6b30082` – feat(ui,docs): use layers icon for API & MCP & DOC pill and sync *.md docs
- `2a9c985` – feat(ui): use official T3 Code SVG icon from pingdotgg/t3code
- `9dd66e4` – feat(ui): use official OpenCode SVG icon
- `aa4b092` – feat(ui): use Windows icon for Windows PowerShell block on /mcp/
- `79d0359` – feat(mcp,docs): add OpenCode and T3 Code icons and MCP configurations
- `44fd7db` – fix(ui): unify .btn/.btn-sm heights and keep hero buttons aligned
- `12f3412` – fix(ui): restore original .cards-grid sizing on content/home/listing pages
- `7de4f47` – docs: format REST JSON API quickstart with URL bar and endpoint cards
- `81218b8` – feat(ui): add dedicated MCP plug icon across footer, /api/, and /docs/
- `0bc4967` – docs(api,docs,mcp): use clean bullet lists in all feature cards
- `5265a92` – docs(mcp): improve OS compatibility cards and add PowerShell code block
- `de2e939` – feat(mcp,docs): add get_archive_stats, list_categories_and_filter, and get_share_and_qr_links tools
- `047d4b1` – docs(mcp): add macOS, Linux, and Windows setup notes on /mcp/
- `36a8228` – feat(docs,api,mcp): add English comment headers to Batch and Quickstart bash blocks
- `9335c82` – feat(docs): add English comment header to multi-endpoint cURL examples
- `d80038a` – fix(docs): actually return mapped cases with English comment headers
- `8e16ed1` – feat(docs,mcp): add English comments to 14-language examples and upgrade /mcp/ page
- `a853487` – style(docs,api): make card grids full-width and wrap AI sample prompt in notice-box
- `a450b81` – fix(docs): strip bash comments on copy
- `9f3d668` – fix(syntax): highlight unquoted URLs cleanly and add client Best Practices cards
- `0a59f5b` – docs: add ready-to-copy MCP client setup configs on /docs/
- `c6671db` – feat(docs,api): add 14-language Batch & Parallel reference table to /api/ and /docs/
- `2706d2d` – feat(api): upgrade Batch & Parallel section on /api/ to match /docs/ cards and code block
- `42882a6` – feat(docs): redesign /docs/ with quick-nav, cards, schema tables, and code blocks
- `f971b44` – fix(ui): keep Docs modal badge on a single line
- `455f3ff` – feat(footer): add /docs/ link under Information & Legal
- `5e8103c` – docs: add data schemas, caching, status codes, MCP tools, and test commands to /docs/
- `88065f9` – feat(ui,docs): update footer pill to API & MCP & DOC and improve Docs tags for 14 languages
- `c333491` – feat(docs,api): add multi-item and batch request examples across 14 languages
- `4f5bf12` – feat(docs): include all share channels in share code examples
- `2cf5ef0` – fix(css): scope fixed 460px height to #api-response-output only
- `9224ec8` – test(docs): validate all 14 languages across all 8 API scenarios
- `184bc6c` – fix(api): prevent layout shift and scroll jump in API live tester
- `7a09a7e` – docs: keep Developer Notes exclusively on /docs/
- `2faa1c9` – docs/test: add Share scenario, fix QR cURL, and add docsExamples unit tests
- `a39580a` – docs/api: match case dropdown to .filter-bar select and bust app.js cache
- `c3653d7` – docs/api: add ShortLinks, Resources, and QR scenarios across all 14 languages
- `ba97367` – docs/api: add 4 selectable API scenarios across all 14 languages
- `b2b67e5` – api/docs: align meta.json with FA and fix EN jq/Python examples
- `66fe1ac` – api/docs: add multi-endpoint cURL examples and copy cURL without comments
- `7aa55f2` – api/docs: fix C++ tab bdi and add VS Code JSON highlighting + 14-lang explorer to /api/
- `0633356` – docs: fix daily.json fields, code-tabs dir=ltr, and cache-bust CSS/JS
- `9b7ea4b` – docs: add VS Code syntax highlighting and 14-language code explorer (Web/Mobile/Desktop)
- `8ba022a` – docs: add /docs/ page for API v1 & MCP usage and examples
- `175dc4e` – docs: update .agent/ docs for standalone mcp/ folder
- `c2d7600` – docs: remove sibling repo badges from README and fix CSS icon
- `52fc65b` – docs: expand tech/language badges and remove status badge
- `167902f` – docs: add for-the-badge Shields.io badges to README and mcp/README
- `43c5d80` – ci/mcp: add mcp/CHANGELOG.md auto-update workflow and MCP CI tests
- `766e96a` – mcp: add standalone per-project mcp/ server, developer notes, and README
- `1576906` – docs: update TASKS.md Phase 14 UI details
- `e9d50d9` – ui: remove redundant footer buttons from API & MCP modal
- `3e383cd` – icons: render Antigravity SVG in currentColor to match other icons
- `3848341` – ui: add API & MCP selector modal in footer and multi-icon MCP config header
- `764d3c0` – api/mcp: use official Antigravity SVG and add inline JSON copy button with toast
- `68e8b3d` – ui: use contextual toast icons and MCP config copy message
- `1c6b01b` – mcp: label manifest button as MCP Manifest JSON
- `fd181dd` – icons: sharpen Antigravity arch SVG path
- `72bb05b` – api/mcp: add MCP button on /api/ and scope search_content description to EN
- `dabe753` – mcp: use original brand SVG icons for AI platform cards
- `662c2c1` – style(mcp): upgrade /mcp/ page with platform icon cards, .api-console blocks, and copy buttons
- `13e81b7` – docs(mcp): mark MCP integration implemented in PLAN, PUBLIC_API, and MCP_INTEGRATION
- `09ae703` – feat(mcp): add static /mcp/ setup hub and /mcp/manifest.json
- `4262934` – docs(mcp): add MCP_INTEGRATION.md plan and Phase 14 tasks
- `cc55b55` – docs(tasks): document parenthesis and punctuation normalization
- `67f13ea` – fix(text): normalize parentheses, guillemets, and punctuation spacing
- `ff4e137` – docs: document QR code, VOTD history, staggered cron, and content cleanup
- `b890287` – feat(votd): persist daily Bible.com verses in data/archive/votd_history.json
- `6e0fdf9` – fix(votd): remove custom User-Agent header on r.jina.ai to avoid Cloudflare 403
- `3322cbf` – fix(ui,votd): wrap RTL URLs in bdi, stagger VOTD cron with retry, and use live EN books count

## [Commits] - 2026-12-24

- `c882c14` – fix(qr): render PNG directly on canvas to avoid CSP blob block
- `11de6e6` – fix(share): move icon-only QR button next to email and cache-bust app.js
- `ccaedde` – feat(share): add offline SVG QR code button, modal, and PNG download to share bar
- `456ec67` – fix(videos): replace repeated/short YouTube descriptions with contextual summaries
- `bcf7363` – docs(agent): update test counts, page counts, and resource routes
- `a9ba523` – docs(automation): document full r.jina.ai Bible.com VOTD fallback URL
- `2f05926` – docs: update cron schedule (15 0,6,12,18 * * *) and Bible.com VOTD fallback
- `624aa4d` – fix(votd): add Jina reader fallback for Bible.com 403 and shift cron to 00:15/06:15 UTC

## [Commits] - 2026-12-23

- `19a89b2` – docs(agent): update PLAN, PUBLIC_API, and TASKS for 9 Shop categories, /study, and icons
- `e258212` – fix(ui): give every /resources/ category card a distinct icon
- `3505491` – fix(resources): sync studyLibrary from joycemeyer.org/study instead of articles
- `63de1c2` – feat(resources): sync all 9 joycemeyer.org/Shop categories into separate pages
- `9590c59` – fix(resources,footer): separate Books and Study Guides from /Shop and update EN footer labels
- `8410a3f` – feat(resources): separate Books, Study Guides/Alltagsratgeber, Podcasts, and Zeugnisse
- `45f9b78` – fix(resources): use geo-safe curated book links so non-US visitors never hit /404
- `c90d97d` – fix(resources): fix FA PDF URLs, DE podcast/ratgeber links, and EN 404 resource links
- `6ba42f7` – docs(agent): document short_links table, Google verification, and 48x48 favicon in DATABASE.md & SEO_AND_PERFORMANCE.md
- `bc7f3de` – docs(architecture): document playlist-aware categorizer, series chips, and chapter-only Bible parsing
- `e1cf7fd` – docs(agent): record SEO favicon, chapter-only Bible parser, and playlist tagging updates
- `6e00297` – feat(tags): improve multi-tag consistency via playlistTitle, deduplicated scoring, and series chips
- `c0ccb39` – fix(bible): extract chapter-only Bible references across videos, devotionals, and posts
- `e205b5e` – chore(assets): update editorial image (1152x864) and matching favicons
- `4f41dcd` – feat(seo): add root /favicon.ico and 48x48 PNG icon for Google Search Console
- `5d4982c` – chore(seo): add Google Search Console verification file
- `0dcc53b` – docs: update scheduled sync cron to 30 1,7,13,19 * * *
- `0aa56d7` – fix(sync,ui): shift cron to :30 UTC after Bible.com rollover and prevent horizontal overflow

## [Commits] - 2026-12-22

- `b8b78ad` – fix(sync): bypass Bible.com CDN cache on VOTD fetch and shift cron to 01:10/07:10/13:10/19:10 UTC

## [Commits] - 2026-12-21

- `9c76166` – style(ui): wrap official channels in share-bar card matching share bar design
- `885fb05` – style(ui): render official channel and inline source links as icon-only circular buttons
- `a1d5df6` – chore(share): remove Instagram button from share bar
- `50ebd86` – fix(og): move meta refresh inside noscript so WhatsApp/social crawlers render preview
- `e16865d` – fix(og): optimize preview image under 300KB and add image dimensions/refresh delay for WhatsApp
- `3cb0bd9` – feat(share): add Instagram icon button to social share bar
- `848990d` – style(share): switch social share buttons to icon-only circles
- `dde3645` – fix(changelog): escape HTML angle brackets in commit subjects
- `ee8e98b` – feat: add automatic ShortLinks (/s/&lt;code&gt;/), Open Graph/Twitter Cards, and social share bar
- `8735f91` – feat(i18n): add automatic orthography normalization in sync pipeline
- `998e128` – feat(changelog): add English Auto-Sync entries to CHANGELOG.md
- `bbe6bdc` – docs(agent): document 6h cron, rebase autostash, daily filter, and progress bar fix
- `abf0483` – ci: use git pull --rebase --autostash and stage farsi_resources.json
- `b9d5a4d` – fix(ui): snap reading progress bar to 100% at bottom across all viewports
- `2384ec3` – fix(build): exclude future-dated devotionals from Featured Devotional
- `96c5853` – ci(sync): switch scheduled sync to every 6 hours and bypass daily JSON cache

<!-- AUTO-SYNC-START -->
## [Auto-Sync 2027-01-02] - 2027-01-02

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**4923** HTML pages, **2300** search index entries).
- Content snapshot: **83** devotionals, **530** study articles, **1687** videos & Shorts (**1627** videos + **60** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2027-01-02`.

## [Auto-Sync 2027-01-01] - 2027-01-01

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**4917** HTML pages, **2297** search index entries).
- Content snapshot: **82** devotionals, **530** study articles, **1685** videos & Shorts (**1627** videos + **58** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2027-01-01`.

## [Auto-Sync 2026-12-31] - 2026-12-31

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**4904** HTML pages, **2291** search index entries).
- Content snapshot: **81** devotionals, **530** study articles, **1680** videos & Shorts (**1624** videos + **56** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-31`.

## [Auto-Sync 2026-12-30] - 2026-12-30

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1279** HTML pages, **551** search index entries).
- Content snapshot: **21** devotionals, **80** study articles, **450** videos & Shorts (**397** videos + **53** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-30`.

## [Auto-Sync 2026-12-29] - 2026-12-29

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1267** HTML pages, **545** search index entries).
- Content snapshot: **20** devotionals, **80** study articles, **445** videos & Shorts (**394** videos + **51** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-29`.

## [Auto-Sync 2026-12-28] - 2026-12-28

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1260** HTML pages, **542** search index entries).
- Content snapshot: **19** devotionals, **80** study articles, **443** videos & Shorts (**392** videos + **51** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-28`.

## [Auto-Sync 2026-12-27] - 2026-12-27

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1248** HTML pages, **536** search index entries).
- Content snapshot: **18** devotionals, **80** study articles, **438** videos & Shorts (**389** videos + **49** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-27`.

## [Auto-Sync 2026-12-26] - 2026-12-26

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1233** HTML pages, **529** search index entries).
- Content snapshot: **17** devotionals, **80** study articles, **432** videos & Shorts (**386** videos + **46** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-26`.

## [Auto-Sync 2026-12-25] - 2026-12-25

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1225** HTML pages, **525** search index entries).
- Content snapshot: **17** devotionals, **80** study articles, **428** videos & Shorts (**383** videos + **45** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-25`.

## [Auto-Sync 2026-12-24] - 2026-12-24

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1207** HTML pages, **517** search index entries).
- Content snapshot: **15** devotionals, **80** study articles, **422** videos & Shorts (**380** videos + **42** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-24`.

## [Auto-Sync 2026-12-23] - 2026-12-23

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1196** HTML pages, **512** search index entries).
- Content snapshot: **14** devotionals, **80** study articles, **418** videos & Shorts (**378** videos + **40** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-23`.

## [Auto-Sync 2026-12-22] - 2026-12-22

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1168** HTML pages, **506** search index entries).
- Content snapshot: **13** devotionals, **80** study articles, **413** videos & Shorts (**375** videos + **38** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-22`.

## [Auto-Sync 2026-12-21] - 2026-12-21

### Automatically Updated (`github-actions[bot]`)
- Static site rebuilt (**1154** HTML pages, **500** search index entries).
- Content snapshot: **12** devotionals, **80** study articles, **408** videos & Shorts (**372** videos + **36** Shorts).
- `README.md` snapshot metrics and cached archives updated to `2026-12-21`.
<!-- AUTO-SYNC-END -->

## [1.0.0] - 2026-12-20

### Added
- **Documentation Suite (`.agent/` & `README.md`):** Added comprehensive English `README.md` with automated snapshot metrics (`scripts/ops/updateReadme.mjs`) and technical `.agent/` documentation across `.agent/architecture/` (`ARCHITECTURE.md`, `DATABASE.md`, `DESIGN_SYSTEM.md`), `.agent/specs/` (`BIBLE_AND_COPYRIGHT.md`, `PUBLIC_API.md`, `SECURITY_AND_PRIVACY.md`, `SEO_AND_PERFORMANCE.md`), `.agent/ops/` (`AUTOMATION.md`, `TESTING.md`, `DEPLOYMENT.md`), `PLAN.md`, and `TASKS.md`.
- **Build-Time SQLite & FTS5 (`db/`):** Implemented 16-table normalized SQLite schema (`001_initial.sql`) with idempotent migrations, foreign keys, `content_fts`, and parameterized queries using Node.js native `node:sqlite`.
- **Automated Official English Content Sync (`scripts/sync/`):** Built live source adapter (`sourceAdapter.mjs`) fetching directly from `joycemeyer.org` (`/dailydevo`, `/DailyDevo/...`, `/Grow-Your-Faith/...`), `@joycemeyer` YouTube RSS, `/videos`, `/shorts`, and `/playlists` (491 total items: 11 devotionals, 80 study articles, 400 videos & Shorts), plus `resourcesSync.mjs` (study library, podcasts, curated books & study guides, TV schedule), English text normalizer (`textNormalizer.mjs`), English Bible reference extractor (`bibleParser.mjs`), weighted 9-category auto-categorizer, and 7-day rolling Daily Inspiration + official Bible.com Verse of the Day sync (`dailySelector.mjs`, `America/Chicago`).
- **English Static Site Generator (`scripts/build/` & `public/`):** Generated **629** static LTR HTML pages (`/` with Hero Grid & KPI tiles, `/devotionals/`, `/posts/`, `/videos/`, `/bible/` + 66 per-book pages, `/resources/`, `/study-library/`, `/podcasts/`, `/ebooks/`, `/audiobooks/`, `/audio/`, `/tv-schedule/`, `/airing-schedule/`, `/categories/`, `/search/`, `/about-joyce-meyer/` with editorial portrait & official English social links, `/about/`, `/copyright/`, `/privacy/`, `/cookies/`, `/imprint/`, `/contact/`, `404.html`, `sitemap.xml`, `robots.txt`, `.nojekyll`) with Light/Dark Mode, self-hosted `Inter-Variable.woff2` (`font-src 'self'`), inline SVG icons (`icons.mjs`, including `arrowRight`), accessible Video/Content/Bible Modals (16:9 YouTube player), Cookie Consent Banner, and Two-Click YouTube privacy wall.
- **Footer Language Switcher:** Added compact 3-column language switcher pills (`EN`, `DE`, `FA`) in `scripts/build/templates.mjs` and `public/assets/css/styles.css` linking between `joycemeyer-en.github.io`, `joycemeyer-de.github.io`, and `joycemeyer-fa.github.io`.
- **Official Social Channel Buttons & Drawer Live Search:** Added official English Joyce Meyer social channel links on video detail pages and enabled live-search autocomplete dropdown inside the mobile and tablet navigation drawer.
- **Public Read-Only Static JSON API (`v1.0.0`):** Added 11 versioned static JSON endpoints (`/api/v1/meta.json`, `daily.json`, `devotionals.json`, `posts.json`, `videos.json`, `categories.json`, `bible/translations.json`, `bible/books.json`, `resources.json`, `search-index.json`, `openapi.json`) and interactive Live API Explorer at `/api/`.
- **GitHub Actions CI/CD & Testing (`.github/workflows/`, `tests/`, `scripts/dev/`):** Added self-contained `sync-and-deploy.yml`, `ci.yml`, `auto-changelog.yml`, `scripts/ops/updateChangelog.mjs` (`npm run changelog`), `scripts/ops/updateReadme.mjs` (`npm run readme`), native `node:test` verification suite (`5/5` passing), and local preview server (`npm run preview`).

### Changed
- **100% Design & Component Parity with `joycemeyer-fa.github.io`:** Aligned `public/assets/css/styles.css`, `public/assets/js/app.js`, `public/assets/js/search.js`, and `scripts/build/buildSite.mjs` (section headers, Bible book grid with live `#bible-book-filter` and chapter buttons, resource subpages with breadcrumbs, unified modals, Two-Click YouTube privacy wall, and live `[data-live-stat]` counters).
- **Responsive Header & Navigation Breakpoints:** Standardized header container width to `1400px`, equalized primary navigation link sizing, set tablet header switch to `1280px`, and raised inline desktop search breakpoint to `1500px`.
- **English Books & Study Guides:** Replaced numeric shop SKUs in `data/en_resources.json` and `scripts/sync/resourcesSync.mjs` with 12 curated English book titles/descriptions and live page-title extraction (`og:title` / `<h1>`), plus fixed missing apostrophes in `studyLibrary` titles.
- **CI/CD Concurrency & Automated Archive Persistence:** Moved GitHub Actions concurrency to the job level and configured `contents: write` in `.github/workflows/sync-and-deploy.yml` to automatically commit and push updated `data/archive/*.json`, `data/en_resources.json`, and `README.md` snapshots on scheduled/manual runs (`[skip ci]`).

### Fixed
- **LTR Layout & Dropdowns:** Fixed `.filter-bar select` arrow positioning (`right 0.75rem center`), `.header-search-form .live-search-dropdown` alignment (`inset-inline-end: 0`), always-visible header search icon button, and `.books-grid` / `.book-tile` sizing (`minmax(195px, 1fr)`) to prevent text/badge overflow.
- **Mobile Modal & Cookie Banner Scrolling:** Fixed mobile modal and cookie banner scroll behavior using `dvh` viewport units and `touch-action: pan-y`.
- **Mobile & Safari Search Input Appearance:** Matched mobile and tablet search bar styling with desktop header search across Safari and Chrome.
- **YouTube Language Headers & Sitemap Coverage:** Enforced `Accept-Language: en-US,en;q=0.9` and `hl=en&gl=US` for YouTube fetches and expanded `/DailyDevo/` sitemap coverage.

### Updated
- **Project Documentation (`.agent/` & `README.md`):** Updated `.agent/architecture/DESIGN_SYSTEM.md`, `.agent/ops/AUTOMATION.md`, `.agent/TASKS.md`, and `README.md` to reflect all responsive UI, Bible.com sync, and CI/CD updates.

### Improved
- **Unified Custom Scrollbars:** Applied consistent custom thin scrollbars with rounded-corner track inset (`margin-block: 8px`, `scrollbar-gutter: stable`) and smooth touch scrolling (`touch-action: pan-y`) across `.live-search-dropdown`, `.mobile-drawer`, `.modal-body`, and `.cookie-banner`.

### Removed
- **Shop SKUs, Video Boilerplate & Native Button Background:** Removed raw shop SKU identifiers from book titles, stripped `INSERT DESCRIPTION HERE`, social link blocks, and hashtags from YouTube video descriptions via `cleanVideoTitle()` / `cleanVideoDescription()`, and removed native browser button background artifacts on the mobile search submit button.

### Security
- **Zero-Tracking & Strict CSP Controls:** Enforced self-hosted fonts (`font-src 'self'`), XSS sanitization, parameterized SQLite queries, SHA-256 content deduplication, Bible publisher copyright gating (`NIV`, `AMPC`, `ESV`, `NLT`), and Two-Click YouTube privacy wall (`youtube-nocookie.com` loaded only after consent).
