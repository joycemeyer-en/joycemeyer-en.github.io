# MCP Changelog

> Automatically updated from Git commits touching `mcp/` via `.github/workflows/auto-changelog.yml`.

## 2027-01-01

- fix: preserve book filter, remove duplicate DRP compare handler, use SITE_TIMEZONE, clean up worker errors (`bb94b25`)

## 2026-12-31

- fix: harden security, validation, and workflow reliability (`1cc55a0`)
- fix(security): pin LanguageTool Docker digest and restrict authenticated MCP CORS (`9810a3d`)
- fix: align EN Bible filter timezone, harden MCP validation, and sync *.md docs (`69ba60c`)
- Harden MCP date validation, previewServer error handling, URL sanitization, and JAR checksum (`55be2c6`)

## 2026-12-30

- fix: resolve code/security audit findings and sync *.md docs (`14c12a3`)
- fix: resolve full code/security audit findings and sync all markdown docs (`c6bba00`)
- fix(en): scope /api/ date and limit/offset filters to supporting endpoints, update docs & MCP (`f9f6d8e`)
- fix(en): fix jq slice on object endpoints, add stepper arrows, raise limit to 1-500, update docs (`18b3357`)
- feat(en): add GET /api/v1/search URL query endpoint, filtered cURL/URL in explorer, and 14-lang date/limit docs (`e286580`)
- feat(en): add min/max limits (1-100) and offset to MCP/API, dateRange in meta.json, and update /docs/ (`f538fef`)
- docs(en): document Date Range Picker in README and MCP search_content params (`8ad9cbf`)
- feat(en): add date range, preset, and compare mode to MCP search_content (`4a20b2a`)
- fix(security): harden workflows, MCP tools, modal URLs, and sync (`1cc9a91`)

## 2026-12-28

- docs(mcp): update Zod badge to 4.6.7 (`0c1d263`)
- security: harden URL sanitization, MCP auth/error handling, previewServer, and zod (`1d9f93b`)

## 2026-12-27

- docs: document 3-tier Bible.com scraping, shared 00:00 fallback, and MCP timezone (`733b39c`)
- fix(mcp): use Europe/Berlin date instead of UTC in get_daily_verse_and_inspiration (`72adf00`)

## 2026-12-26

- docs: polish README and mcp/README layout, tables, and quick navigation (`a1deba2`)
- fix(mcp): use stateless StreamableHTTP in httpHandler and test initialize flow (`11d3309`)
- docs(mcp): add cloud platform table with official URLs to mcp/README (`ff809c5`)
- feat(mcp): add Cloudflare Workers WebStandard adapter, wrangler.toml, and docs (`ae227ac`)
- docs: add Vercel and Cloud PaaS badges to README and mcp/README (`d0c65e0`)
- feat(mcp): add Vercel serverless handler and PaaS HTTP deployment support (`029b027`)

## 2026-12-25

- feat(docs,mcp): match QR PNG parameters to site style (512x512, qzone=2, #0b1324) (`e3fcd01`)
- feat(ui,docs): use layers icon for API & MCP & DOC pill and sync *.md docs (`6b30082`)
- feat(mcp,docs): add get_archive_stats, list_categories_and_filter, and get_share_and_qr_links tools (`de2e939`)
- docs: expand tech/language badges and remove status badge (`52fc65b`)
- docs: add for-the-badge Shields.io badges to README and mcp/README (`167902f`)
- ci/mcp: add mcp/CHANGELOG.md auto-update workflow and MCP CI tests (`43c5d80`)
- mcp: add standalone per-project mcp/ server, developer notes, and README (`766e96a`)
