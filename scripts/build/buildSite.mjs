import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase } from '../../db/database.mjs';
import { escapeHtml } from '../sync/sourceAdapter.mjs';
import { buildSearchableEnglish, formatEnglishDate } from '../sync/textNormalizer.mjs';
import { buildBibleComUrl } from '../sync/bibleParser.mjs';
import { formatDateInTimezone } from '../sync/dailySelector.mjs';
import { loadCachedResources } from '../sync/resourcesSync.mjs';
import { highlightCode } from './syntaxHighlight.mjs';
import { buildMultiLangExamples, buildMultiEndpointCurlExamples, renderMultiLangExplorer } from './docsExamples.mjs';
import {
  renderLayout,
  renderContentCard,
  renderTranslationSelector,
  renderPagination,
  renderDateBadge,
  renderShareBar,
  withBase,
  contentUrl,
  CONTENT_TYPE_LABELS,
} from './templates.mjs';
import {
  syncShortLinks,
  renderShortLinkRedirectHtml,
  resolvePreviewImage,
} from './shortLinks.mjs';
import { renderIcon } from './icons.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function sanitizeSafeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '#';
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return s;
  } catch {
    return '#';
  }
  return '#';
}
const ROOT_DIR = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const CONFIG_DIR = path.join(ROOT_DIR, 'config');

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === '.DS_Store') continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function renderBibleRefsChips(refs) {
  if (!refs || refs.length === 0) return '';
  return `
    <div style="margin-top:1.5rem;">
      <h2 style="font-size:1rem;margin:0 0 0.6rem;">Referenced Scriptures:</h2>
      <div class="bible-ref-chips">
        ${refs
          .map(
            (r) => `
          <button type="button" class="bible-ref-chip"
            data-open-bible-modal
            data-ref-display="${escapeHtml(r.display_local)}"
            data-ref-path="${escapeHtml(r.bible_com_path)}">
            ${renderIcon('bible', 14)} ${escapeHtml(r.display_local)}
          </button>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

export function buildStaticSite(options = {}) {
  const siteConfigBase = JSON.parse(fs.readFileSync(path.join(CONFIG_DIR, 'site.json'), 'utf8'));
  const siteConfig = {
    ...siteConfigBase,
    basePath: options.basePath ?? process.env.BASE_PATH ?? siteConfigBase.basePath ?? '',
    siteUrl: options.siteUrl ?? process.env.SITE_URL ?? siteConfigBase.siteUrl,
  };

  const outDir = options.distDir || DIST_DIR;
  const db = openDatabase(options.dbPath);
  const basePath = siteConfig.basePath || '';

  try {
    const categories = db
      .prepare(`
        SELECT cat.*, COUNT(DISTINCT c.id) AS item_count
        FROM categories cat
        LEFT JOIN content_categories cc ON cc.category_id = cat.id
        LEFT JOIN contents c ON c.id = cc.content_id AND c.status = 'published'
        GROUP BY cat.id
        ORDER BY cat.sort_order ASC
      `)
      .all();
    const translations = db
      .prepare(`
        SELECT bt.*, bp.status, bp.allow_full_text_display, bp.copyright_text_local, bp.required_copyright_text, bp.license_type
        FROM bible_translations bt
        LEFT JOIN bible_permissions bp ON bp.translation_code = bt.code
        WHERE bt.is_active = 1
        ORDER BY bt.is_default DESC, bt.code ASC
      `)
      .all();

    const defaultTranslation = translations.find((t) => t.is_default) || translations[0];
    const versionIdMap = Object.fromEntries(translations.map((t) => [t.code, t.youversion_version_id]));
    const versionIdMapJson = JSON.stringify(versionIdMap);

    const allContents = db
      .prepare(`
        SELECT
          c.*,
          vm.youtube_video_id, vm.kind AS video_kind, vm.duration_seconds, vm.duration_text,
          vm.view_count, vm.playlist_title, vm.playlist_id, vm.ai_summary,
          cp.copyright_notice_local, cp.source_url AS copyright_source_url
        FROM contents c
        LEFT JOIN video_metadata vm ON vm.content_id = c.id
        LEFT JOIN copyright_permissions cp ON cp.id = c.copyright_permission_id
        WHERE c.status = 'published'
        ORDER BY c.published_at DESC, c.id DESC
      `)
      .all();

    const catsByContentId = new Map();
    for (const row of db
      .prepare(`
        SELECT cc.content_id, cat.id, cat.slug, cat.name_local, cat.icon
        FROM content_categories cc
        INNER JOIN categories cat ON cat.id = cc.category_id
        ORDER BY cc.confidence DESC
      `)
      .all()) {
      if (!catsByContentId.has(row.content_id)) catsByContentId.set(row.content_id, []);
      catsByContentId.get(row.content_id).push(row);
    }

    const refsByContentId = new Map();
    for (const row of db
      .prepare(`
        SELECT cbr.content_id, br.*
        FROM content_bible_references cbr
        INNER JOIN bible_references br ON br.id = cbr.bible_reference_id
        ORDER BY br.id ASC
      `)
      .all()) {
      if (!refsByContentId.has(row.content_id)) refsByContentId.set(row.content_id, []);
      refsByContentId.get(row.content_id).push(row);
    }

    for (const item of allContents) {
      item.categories = catsByContentId.get(item.id) || [];
      item.bibleRefs = refsByContentId.get(item.id) || [];
    }

    const contentById = new Map(allContents.map((c) => [c.id, c]));
    const devotionals = allContents.filter((c) => c.content_type === 'devotional');
    const posts = allContents.filter((c) => c.content_type === 'post' || c.content_type === 'article');
    const videos = allContents.filter((c) => c.content_type === 'video' || c.content_type === 'short');

    const dailyHighlightsRows = db.prepare('SELECT * FROM daily_highlights ORDER BY highlight_date ASC').all();
    const dailyVersesRows = db
      .prepare(`
        SELECT dv.*, br.ref_key, br.book_code, br.book_name_local, br.chapter, br.verse_start, br.verse_end, br.display_local, br.bible_com_path
        FROM daily_bible_verses dv
        INNER JOIN bible_references br ON br.id = dv.bible_reference_id
        ORDER BY dv.verse_date ASC
      `)
      .all();

    const todayIso = formatDateInTimezone(new Date(), siteConfig.timezone);
    const todayHighlightRow =
      dailyHighlightsRows.find((r) => r.highlight_date === todayIso) || dailyHighlightsRows[0];
    const todayHighlight = todayHighlightRow
      ? contentById.get(todayHighlightRow.content_id) || devotionals[0] || allContents[0]
      : devotionals[0] || allContents[0];

    const todayVerseRow =
      dailyVersesRows.find((r) => r.verse_date === todayIso) || null;

    const bibleBooks = JSON.parse(fs.readFileSync(path.join(CONFIG_DIR, 'bible-books.json'), 'utf8'));
    const allRefs = db.prepare('SELECT * FROM bible_references ORDER BY book_code ASC, chapter ASC').all();
    const refsByBook = new Map();
    for (const r of allRefs) {
      if (!refsByBook.has(r.book_code)) refsByBook.set(r.book_code, []);
      refsByBook.get(r.book_code).push(r);
    }

    const resourcesData = loadCachedResources();

    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });
    copyDirRecursive(PUBLIC_DIR, outDir);

    const sitemapRoutes = [];
    let totalPages = 0;

    function writePage(route, html) {
      const cleanRoute = route.startsWith('/') ? route : `/${route}`;
      const filePath =
        cleanRoute === '/'
          ? path.join(outDir, 'index.html')
          : cleanRoute.endsWith('.html')
          ? path.join(outDir, cleanRoute.slice(1))
          : path.join(outDir, cleanRoute.slice(1), 'index.html');
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, html, 'utf8');
      if (!cleanRoute.endsWith('404.html')) {
        sitemapRoutes.push(cleanRoute);
      }
      totalPages += 1;
    }

    function writeJson(relPath, data) {
      const filePath = path.join(outDir, relPath.replace(/^\/+/, ''));
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
    }

    function writeFileEnsuringDir(filePath, content) {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, content, 'utf8');
    }

    const dailyHighlightsMap = {};
    for (const row of dailyHighlightsRows) {
      const item = contentById.get(row.content_id);
      if (!item) continue;
      dailyHighlightsMap[row.highlight_date] = {
        slug: item.slug,
        title: item.title,
        description: item.description,
        url: contentUrl('', item),
      durationText: item.duration_text || '',
      youtubeId: item.youtube_video_id || '',
      sourceUrl: item.devotional_url || item.external_url || '',
        dateDisplay: formatEnglishDate(item.published_at).formatted,
      };
    }
    if (todayHighlight) {
      dailyHighlightsMap._fallback = {
        slug: todayHighlight.slug,
        title: todayHighlight.title,
        description: todayHighlight.description,
        url: contentUrl('', todayHighlight),
        dateDisplay: formatEnglishDate(todayHighlight.published_at).formatted,
      };
    }
    writeJson('/data/daily-highlights.json', dailyHighlightsMap);

    const dailyVersesMap = {};
    for (const row of dailyVersesRows) {
      dailyVersesMap[row.verse_date] = {
        refKey: row.ref_key,
        displayLocal: row.display_local,
        bibleComPath: row.bible_com_path,
        bibleComUrl: buildBibleComUrl(
          defaultTranslation.youversion_version_id,
          row.book_code,
          row.chapter,
          row.verse_start,
          row.verse_end
        ),
      };
    }
    writeJson('/data/daily-verses.json', dailyVersesMap);
    writeJson('/data/bible-translations.json', translations);

    const searchIndex = allContents.map((item) => ({
      id: item.id,
      type: item.content_type,
      title: item.title,
      description: item.description,
      date: item.published_at,
      dateDisplay: formatEnglishDate(item.published_at).shortDate,
      url: contentUrl('', item),
      durationText: item.duration_text || '',
      youtubeId: item.youtube_video_id || '',
      sourceUrl: item.devotional_url || item.external_url || '',
      categories: item.categories.map((c) => c.slug),
      categoryNames: item.categories.map((c) => c.name_local),
      tNorm: buildSearchableEnglish(item.title),
      dNorm: buildSearchableEnglish(`${item.description} ${item.playlist_title || ''} ${item.body_markdown} ${item.ai_summary || ''}`),
      cNorm: buildSearchableEnglish(item.categories.map((c) => c.name_local).join(' ')),
      rNorm: buildSearchableEnglish(item.bibleRefs.map((r) => r.display_local).join(' ')),
      bibleBooks: Array.from(new Set(item.bibleRefs.map((r) => r.book_code).filter(Boolean))),
      bibleChapters: Array.from(new Set(item.bibleRefs.filter((r) => r.book_code && r.chapter).map((r) => `${r.book_code}.${r.chapter}`))),
    }));
    writeJson('/data/search-index.json', searchIndex);

    const { map: shortLinkMap, allLinks: shortLinksAll } = syncShortLinks(db, {
      siteConfig,
      basePath,
      contents: allContents,
      categories,
      resourcePages: [
        { key: 'resources', route: '/resources/', title: 'Official English Resources', description: 'Study library, podcasts, books, study guides, and TV schedule' },
        { key: 'study-library', route: '/study-library/', title: 'Study Guides', description: 'English Bible study guides and teaching resources' },
        { key: 'podcasts', route: '/podcasts/', title: 'Podcasts & Audio', description: 'Enjoying Everyday Life audio teachings and podcasts' },
        { key: 'ebooks', route: '/ebooks/', title: 'Books', description: 'Official English books by Joyce Meyer' },
        { key: 'audiobooks', route: '/audiobooks/', title: 'Audiobooks', description: 'Official English audiobooks by Joyce Meyer' },
        { key: 'digital-resources', route: '/digital-resources/', title: 'Digital Resources', description: 'Official English digital resources by Joyce Meyer' },
        { key: 'teachings', route: '/teachings/', title: 'Teachings', description: 'Official English teaching series by Joyce Meyer' },
        { key: 'shop-bibles', route: '/shop-bibles/', title: 'Bibles (Shop)', description: 'Official Bible editions on joycemeyer.org/Shop' },
        { key: 'featured-resources', route: '/featured-resources/', title: 'Featured Resources', description: 'Featured English resources on joycemeyer.org/Shop' },
        { key: 'catalog', route: '/catalog/', title: 'Catalog', description: 'Official English resource catalog on joycemeyer.org/Shop' },
        { key: 'gifts', route: '/gifts/', title: 'Gifts', description: 'Official English gift resources on joycemeyer.org/Shop' },
        { key: 'sale', route: '/sale/', title: 'Sale', description: 'Special resource offers on joycemeyer.org/Shop' },
        { key: 'tv-schedule', route: '/tv-schedule/', title: 'TV & Broadcasts', description: 'Official Joyce Meyer Ministries English broadcast schedule' },
      ],
      staticPages: [
        { key: 'bible', route: '/bible/', title: 'English Bible Index', description: 'Browse all 66 Bible books with direct links to Bible.com' },
        { key: 'about-jm', route: '/about-joyce-meyer/', title: 'About Joyce Meyer', description: 'Biography and official English channels of Joyce Meyer' },
      ],
    });

    const siteRootUrl = siteConfig.siteUrl.replace(/\/+$/, '');
    function shortInfoForKey(entityKey) {
      const link = shortLinkMap.get(entityKey);
      if (!link) return { shortCode: null, shortUrl: null };
      return {
        shortCode: link.code,
        shortUrl: `${siteRootUrl}${withBase(basePath, `/s/${link.code}/`)}`,
      };
    }

    for (const link of shortLinksAll) {
      writeFileEnsuringDir(
        path.join(outDir, 's', link.code, 'index.html'),
        renderShortLinkRedirectHtml({ siteConfig, basePath, link })
      );
    }

    // 1. HOME PAGE (/)
    const currentDevotionals = devotionals.filter(
      (d) => String(d.published_at || '').slice(0, 10) <= todayIso
    );
    const featuredDevotionals = (currentDevotionals.length > 0 ? currentDevotionals : devotionals).slice(0, 6);
    const latestVideos = videos.slice(0, 6);
    const heroFeatured = currentDevotionals[0] || devotionals[0] || allContents[0] || null;
    const homeHtml = renderLayout({
      siteConfig,
      title: '',
      canonicalPath: '/',
      activeNav: 'home',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: siteConfig.siteName,
        url: siteConfig.siteUrl,
        inLanguage: 'en-US',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteConfig.siteUrl}/search/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      bodyHtml: `
        <section class="hero-section">
          <div class="container hero-grid">
            <div>
              <span class="badge badge-accent">${renderIcon('sparkles', 14)} Independent Archive · Joyce Meyer English</span>
              <h1 class="hero-title"><span class="gradient-text">Daily Devotionals, Videos</span> &amp; Biblical Encouragement</h1>
              <p class="hero-lead">${escapeHtml(siteConfig.siteDescription)}</p>
              <div class="hero-actions">
                <a class="btn btn-primary" href="${withBase(basePath, '/devotionals/')}">${renderIcon('devotional', 16)} Read Daily Devotionals</a>
                <a class="btn btn-secondary" href="${withBase(basePath, '/videos/')}">${renderIcon('video', 16)} Watch Videos</a>
                <a class="btn btn-ghost" href="${withBase(basePath, '/bible/')}">${renderIcon('bible', 16)} Scripture Index</a>
              </div>
              <div class="hero-kpis" aria-label="Site statistics">
                <div class="kpi-tile"><span class="kpi-value" data-live-stat="devotionals">${devotionals.length}</span><span class="kpi-label">Daily Devotionals</span></div>
                <div class="kpi-tile"><span class="kpi-value" data-live-stat="videos">${videos.length}</span><span class="kpi-label">Videos &amp; Shorts</span></div>
                <div class="kpi-tile"><span class="kpi-value" data-live-stat="categories">${categories.length}</span><span class="kpi-label">Topics</span></div>
                <div class="kpi-tile"><span class="kpi-value" data-live-stat="bibleBooks">${bibleBooks.length}</span><span class="kpi-label">Bible Books</span></div>
              </div>
            </div>
            ${
              heroFeatured
                ? `
              <article class="hero-featured-card">
                <div class="card-meta" style="margin-bottom:0.5rem;">
                  <span class="badge">Featured Devotional</span>
                  ${renderDateBadge(heroFeatured.published_at)}
                </div>
                <h2 style="margin:0 0 0.6rem;font-size:1.25rem;">
                  <a href="${escapeHtml(contentUrl(basePath, heroFeatured))}" style="color:var(--text-primary);">${escapeHtml(heroFeatured.title)}</a>
                </h2>
                <p style="margin:0 0 1.1rem;color:var(--text-secondary);font-size:0.95rem;">${escapeHtml(heroFeatured.description)}</p>
                <a class="btn btn-primary btn-sm" href="${escapeHtml(contentUrl(basePath, heroFeatured))}">${renderIcon('book-open', 15)} Continue Reading</a>
              </article>
            `
                : ''
            }
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="daily-grid">
              ${
                todayHighlight
                  ? `
                <article id="daily-highlight-card" class="daily-card daily-card-primary" data-date="${escapeHtml(todayIso)}">
                  <div class="card-meta">
                    <span class="badge">${renderIcon('sparkles', 14)} Daily Inspiration</span>
                    ${renderDateBadge(todayHighlight.published_at)}
                    <span class="badge badge-neutral">${escapeHtml(CONTENT_TYPE_LABELS[todayHighlight.content_type] || todayHighlight.content_type)}</span>
                  </div>
                  <h2 style="margin:0;font-size:1.25rem;">
                    <a data-daily-title href="${escapeHtml(contentUrl(basePath, todayHighlight))}" style="color:var(--text-primary);">${escapeHtml(todayHighlight.title)}</a>
                  </h2>
                  <p class="text-justify" data-daily-excerpt style="margin:0;color:var(--text-secondary);">${escapeHtml(todayHighlight.description)}</p>
                  <div style="margin-top:auto;">
                    <a data-daily-cta class="btn btn-primary btn-sm" href="${escapeHtml(contentUrl(basePath, todayHighlight))}">${renderIcon('sparkles', 15)} Read Today's Inspiration</a>
                  </div>
                </article>
              `
                  : ''
              }
                <article id="daily-verse-card" class="daily-card daily-card-accent" data-date="${todayVerseRow ? escapeHtml(todayVerseRow.verse_date) : ''}">
                  <div class="card-meta">
                    <span class="badge badge-accent">Verse of the Day</span>
                    <span data-active-translation-label>${escapeHtml(defaultTranslation.name_local)} (${escapeHtml(defaultTranslation.code)})</span>
                  </div>
                  <h2 data-verse-display style="margin:0;font-size:1.35rem;color:var(--brand-accent);">${todayVerseRow ? escapeHtml(todayVerseRow.display_local) : 'Currently unavailable'}</h2>
                  <p style="margin:0;font-size:0.88rem;color:var(--text-secondary);">
                    To respect Bible translation copyrights, full scripture text is read directly via official Bible.com links.
                  </p>
                  <div class="verse-actions" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:auto;">
                    <button type="button" class="btn btn-primary btn-sm"
                      ${todayVerseRow ? '' : 'hidden '}data-open-bible-modal
                      data-default-ref-display="${todayVerseRow ? escapeHtml(todayVerseRow.display_local) : ''}"
                      data-ref-display="${todayVerseRow ? escapeHtml(todayVerseRow.display_local) : ''}"
                      data-ref-path="${todayVerseRow ? escapeHtml(todayVerseRow.bible_com_path) : ''}">${renderIcon('bible', 15)} Open in Scripture Modal</button>
                    <a class="btn btn-secondary btn-sm"
                      ${todayVerseRow ? '' : 'hidden '}data-bible-path="${todayVerseRow ? escapeHtml(todayVerseRow.bible_com_path) : ''}"
                      href="${todayVerseRow ? escapeHtml(
                        buildBibleComUrl(defaultTranslation.youversion_version_id, todayVerseRow.book_code, todayVerseRow.chapter, todayVerseRow.verse_start, todayVerseRow.verse_end)
                      ) : '#'}" target="_blank" rel="noopener noreferrer">${renderIcon('external', 14)} Read on Bible.com</a>
                  </div>
                </article>
            </div>
          </div>
        </section>

        <section class="section section-alt">
          <div class="container">
            <div class="section-header">
              <div>
                <h2 class="section-title">Latest Daily Devotionals</h2>
                <p class="section-subtitle">Automatically synchronized daily devotionals from Joyce Meyer Ministries</p>
              </div>
              <a class="btn btn-ghost btn-sm" href="${withBase(basePath, '/devotionals/')}">View All (${devotionals.length}) ${renderIcon('arrowRight', 15)}</a>
            </div>
            <div class="cards-grid">
              ${featuredDevotionals.map((d) => renderContentCard(basePath, d)).join('')}
            </div>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="section-header">
              <div>
                <h2 class="section-title">Latest YouTube Videos</h2>
                <p class="section-subtitle">Enjoying Everyday Life broadcasts and Shorts with two-click privacy protection</p>
              </div>
              <a class="btn btn-ghost btn-sm" href="${withBase(basePath, '/videos/')}">View All (${videos.length}) ${renderIcon('arrowRight', 15)}</a>
            </div>
            <div class="cards-grid">
              ${latestVideos.map((v) => renderContentCard(basePath, v)).join('')}
            </div>
          </div>
        </section>

        <section class="section section-alt">
          <div class="container">
            <div class="section-header">
              <div>
                <h2 class="section-title">Popular Topics</h2>
                <p class="section-subtitle">Unified categories across all devotionals, articles, and videos</p>
              </div>
              <a class="btn btn-ghost btn-sm" href="${withBase(basePath, '/categories/')}">All Topics ${renderIcon('arrowRight', 15)}</a>
            </div>
            <div class="categories-grid">
              ${categories
                .map(
                  (c) => `
                <a class="card" href="${withBase(basePath, `/categories/${c.slug}/`)}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon(c.icon, 19)}</span>
                    <span class="badge">${c.item_count} items</span>
                  </div>
                  <h3 class="card-title">${escapeHtml(c.name_local)}</h3>
                  <p class="card-excerpt" style="font-size:0.86rem;">${escapeHtml(c.description_local)}</p>
                </a>
              `
                )
                .join('')}
            </div>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="section-header">
              <div>
                <h2 class="section-title">Latest Articles &amp; Studies</h2>
                <p class="section-subtitle">Biblical encouragements and practical teaching articles</p>
              </div>
              <a class="btn btn-ghost btn-sm" href="${withBase(basePath, '/posts/')}">View All (${posts.length}) ${renderIcon('arrowRight', 15)}</a>
            </div>
            <div class="cards-grid">
              ${posts.slice(0, 3).map((p) => renderContentCard(basePath, p)).join('')}
            </div>
          </div>
        </section>
      `,
    });
    writePage('/', homeHtml);

    // 2. LISTING & DETAIL PAGES
    function buildPaginatedSection({ items, perPage, sectionRoot, title, subtitle, navKey }) {
      const totalPages = Math.max(1, Math.ceil(items.length / perPage));
      const filterPanelHtml = `
        <div id="section-filter-panel" class="section-filter-collapse" data-section-filter-root data-section-scope="${escapeHtml(navKey)}" data-section-total="${items.length}" data-count-tpl="{n} of ${items.length} items" hidden>
          <div class="section-filter-top">
            <span class="badge" data-section-count hidden></span>
            <div class="drp-wrap" data-section-book-picker>
              <button type="button" class="drp-trigger" data-section-book-trigger aria-haspopup="dialog" aria-expanded="false">
                ${renderIcon('bible', 16)}
                <span class="drp-trigger-text">
                  <span class="drp-trigger-preset" data-section-book-label>All Bible Books</span>
                </span>
                <span class="drp-trigger-chevron" aria-hidden="true">${renderIcon('chevronDown', 14)}</span>
              </button>
              <button type="button" class="drp-clear" data-section-book-clear aria-label="Clear Bible book filter" title="Clear Bible book filter" hidden>${renderIcon('x', 14)}</button>
              <div class="drp-popover book-popover" data-section-book-popover role="dialog" aria-label="Select Bible book" hidden>
                <div class="book-popover-head">
                  <div class="book-popover-search-wrap">
                    ${renderIcon('search', 15)}
                    <input type="search" class="book-popover-search" data-section-book-search placeholder="Search Bible book..." aria-label="Search Bible book" autocomplete="off">
                  </div>
                  <button type="button" class="drp-close-btn" data-section-book-close aria-label="Close" data-tooltip="Close">${renderIcon('x', 14)}</button>
                </div>
                <div class="book-popover-translations" role="group" aria-label="Select translation">
                  ${translations.map((t) => `<button type="button" class="book-tr-btn" data-translation-code="${escapeHtml(t.code)}" aria-pressed="false">${escapeHtml(t.code)}</button>`).join('')}
                </div>
                <div class="book-popover-list" data-section-book-list>
                  <button type="button" class="drp-preset-btn is-active" data-book="all" data-book-label="All Bible Books">All Bible Books</button>
                  <div class="book-group-heading" data-book-group="OT"><span>Old Testament</span><span class="book-group-count">39</span></div>
                  ${bibleBooks.filter((b) => b.testament === 'OT').map((b) => `<button type="button" class="drp-preset-btn" data-book="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}" data-book-testament="OT" data-book-label="${escapeHtml(b.nameLocal)}" data-book-chapters="${escapeHtml(String(b.chapters))}" data-book-search="${escapeHtml([b.nameLocal, b.usfm, ...(b.aliases || [])].join(' ').toLowerCase())}">${escapeHtml(b.nameLocal)}</button>`).join('')}
                  <div class="book-group-heading book-group-nt" data-book-group="NT"><span>New Testament</span><span class="book-group-count">27</span></div>
                  ${bibleBooks.filter((b) => b.testament === 'NT').map((b) => `<button type="button" class="drp-preset-btn" data-book="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}" data-book-testament="NT" data-book-label="${escapeHtml(b.nameLocal)}" data-book-chapters="${escapeHtml(String(b.chapters))}" data-book-search="${escapeHtml([b.nameLocal, b.usfm, ...(b.aliases || [])].join(' ').toLowerCase())}">${escapeHtml(b.nameLocal)}</button>`).join('')}
                  <p class="book-popover-empty" data-section-book-empty hidden>No Bible book found.</p>
                </div>
                <div class="book-popover-chapters" data-section-book-chapters></div>
              </div>
            </div>
            <div class="drp-wrap" data-section-date-picker>
              <button type="button" class="drp-trigger" data-section-date-trigger aria-haspopup="dialog" aria-expanded="false">
                ${renderIcon('calendar', 16)}
                <span class="drp-trigger-text">
                  <span class="drp-trigger-preset" data-section-date-label>All Time</span>
                  <span class="drp-trigger-range" data-section-date-range hidden></span>
                </span>
                <span class="drp-trigger-chevron" aria-hidden="true">${renderIcon('chevronDown', 14)}</span>
              </button>
              <button type="button" class="drp-clear" data-section-date-clear aria-label="Clear date filter" title="Clear date filter" hidden>${renderIcon('x', 14)}</button>
              <div class="drp-popover" data-section-date-popover role="dialog" aria-label="Select date range" hidden></div>
            </div>
          </div>
          <div class="filter-bar bible-filter-bar" role="region" aria-label="Filter items">
            <div class="search-input-wrap">
              ${renderIcon('search', 16)}
              <input type="search" data-section-q data-live-search-input placeholder="Filter by title or keyword..." aria-label="Filter items" autocomplete="off">
              <div class="live-search-dropdown" data-live-search-dropdown role="listbox" hidden></div>
            </div>
            ${
              navKey === 'videos'
                ? `<div class="select-icon-wrap">
              ${renderIcon('layers', 15)}
              <select data-section-type aria-label="Video type">
                <option value="">All Videos &amp; Shorts</option>
                <option value="video" data-icon="video">Videos</option>
                <option value="short" data-icon="short">Shorts</option>
              </select>
            </div>`
                : ''
            }
            <div class="select-icon-wrap">
              ${renderIcon('tag', 15)}
              <select data-section-category aria-label="Topic">
                <option value="" data-icon="categories">All Topics</option>
                ${categories.map((c) => `<option value="${escapeHtml(c.slug)}" data-icon="${escapeHtml(c.icon || 'tag')}">${escapeHtml(c.name_local)}</option>`).join('')}
              </select>
            </div>
            <div class="select-icon-wrap">
              ${renderIcon('sliders', 15)}
              <select data-section-sort aria-label="Sort by">
                <option value="relevance">Relevance</option>
                <option value="date_desc">Newest</option>
                <option value="date_asc">Oldest</option>
                <option value="title_asc">Title A–Z</option>
                <option value="title_desc">Title Z–A</option>
              </select>
            </div>
            <div class="filter-bar-actions">
              <button type="button" class="btn btn-primary" data-section-submit>${renderIcon('search', 15)} Search</button>
              <button type="button" class="btn btn-icon-reset" data-section-reset aria-label="Reset" data-tooltip="Reset" hidden>${renderIcon('trash', 15)}</button>
            </div>
          </div>
          <div class="search-compare-banner" data-section-compare-banner hidden></div>
        </div>
      `;
      for (let page = 1; page <= totalPages; page += 1) {
        const slice = items.slice((page - 1) * perPage, page * perPage);
        const route = page === 1 ? sectionRoot : `${sectionRoot}page/${page}/`;
        writePage(
          route,
          renderLayout({
            siteConfig,
            title: page === 1 ? title : `${title} – Page ${page}`,
            description: subtitle,
            canonicalPath: route,
            activeNav: navKey,
            bodyHtml: `
              <section class="section">
                <div class="container">
                  <div class="section-header">
                    <div>
                      <h1 class="section-title">${escapeHtml(title)}</h1>
                      <p class="section-subtitle">${escapeHtml(subtitle)} - ${items.length} items total (Page ${page} of ${totalPages})</p>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm section-filter-toggle" data-section-filter-toggle aria-expanded="false" aria-controls="section-filter-panel">
                      ${renderIcon('sliders', 15)} <span>Filters</span>
                    </button>
                  </div>
                  ${filterPanelHtml}
                  ${
                    slice.length > 0
                      ? `<div class="cards-grid" data-section-grid>${slice.map((item) => renderContentCard(basePath, item)).join('')}</div>`
                      : `<div class="empty-state" data-section-grid>No entries available yet.</div>`
                  }
                  <div class="empty-state" data-section-empty hidden>
                    <p style="margin:0 0 0.75rem;">No matching items found for these filters.</p>
                    <button type="button" class="btn btn-secondary btn-sm" data-section-reset>${renderIcon('trash', 14)} Reset Filters</button>
                  </div>
                  <div data-section-pagination>${renderPagination(basePath, sectionRoot, page, totalPages)}</div>
                </div>
              </section>
            `,
          })
        );
      }
    }

    buildPaginatedSection({
      items: devotionals,
      perPage: siteConfig.pagination.devotionalsPerPage,
      sectionRoot: '/devotionals/',
      title: 'Daily Devotionals',
      subtitle: 'Official English daily devotionals from Joyce Meyer Ministries with scripture links',
      navKey: 'devotionals',
    });

    buildPaginatedSection({
      items: posts,
      perPage: siteConfig.pagination.postsPerPage,
      sectionRoot: '/posts/',
      title: 'Articles & Studies',
      subtitle: 'Biblical teachings, study notes, and encouragements in English',
      navKey: 'posts',
    });

    buildPaginatedSection({
      items: videos,
      perPage: siteConfig.pagination.videosPerPage,
      sectionRoot: '/videos/',
      title: 'YouTube Videos & Shorts',
      subtitle: 'Official English teachings, Enjoying Everyday Life clips, and Shorts from @joycemeyer',
      navKey: 'videos',
    });

    for (const item of allContents) {
      const route = contentUrl('', item);
      const isVideo = item.content_type === 'video' || item.content_type === 'short';
      const activeNav = item.content_type === 'devotional' ? 'devotionals' : isVideo ? 'videos' : 'posts';
      const typeLabel = CONTENT_TYPE_LABELS[item.content_type] || item.content_type;
      const primaryCatSlug = item.categories[0]?.slug;
      const relatedItems = primaryCatSlug
        ? allContents
            .filter((other) => other.id !== item.id && other.categories.some((c) => c.slug === primaryCatSlug))
            .slice(0, 3)
        : [];

      const sectionRoute =
        item.content_type === 'devotional'
          ? '/devotionals/'
          : isVideo
          ? '/videos/'
          : '/posts/';
      const sectionLabel =
        item.content_type === 'devotional'
          ? 'Daily Devotionals'
          : isVideo
          ? 'Videos'
          : 'Articles';

      const itemShort = shortInfoForKey(
        item.source_id ? `content:${item.source_id}` : `content:slug:${item.slug}`
      );
      writePage(
        route,
        renderLayout({
          siteConfig,
          title: item.title,
          description: item.description,
          canonicalPath: route,
          activeNav,
          ogImage: resolvePreviewImage(siteConfig, basePath, item),
          ogType: isVideo ? 'video.other' : 'article',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': isVideo ? 'VideoObject' : 'Article',
            headline: item.title,
            name: item.title,
            description: item.description,
            datePublished: item.published_at,
            inLanguage: 'en-US',
            author: { '@type': 'Person', name: 'Joyce Meyer' },
          },
          bodyHtml: `
            <section class="section">
              <div class="container prose-container">
                <nav class="breadcrumb" aria-label="Breadcrumb">
                  <a href="${withBase(basePath, '/')}">Home</a>
                  <span class="breadcrumb-sep" aria-hidden="true">/</span>
                  <a href="${withBase(basePath, sectionRoute)}">${escapeHtml(sectionLabel)}</a>
                  <span class="breadcrumb-sep" aria-hidden="true">/</span>
                  <span aria-current="page">${escapeHtml(item.title)}</span>
                </nav>
                <article class="prose-card">
                  <div class="card-meta" style="margin-bottom:0.8rem;">
                    <span class="badge">${escapeHtml(typeLabel)}</span>
                    ${renderDateBadge(item.published_at)}
                    ${item.categories
                      .map(
                        (c) =>
                          `<a class="badge badge-neutral" href="${withBase(basePath, `/categories/${c.slug}/`)}">${escapeHtml(c.name_local)}</a>`
                      )
                      .join('')}
                  </div>
                  ${
                    isVideo && item.playlist_title
                      ? `<div style="margin:-0.25rem 0 0.9rem;display:flex;flex-wrap:wrap;gap:0.45rem;"><a class="badge badge-accent" href="${withBase(basePath, `/search/?q=${encodeURIComponent(item.playlist_title)}`)}" title="Series / Playlist">${renderIcon('video', 13)} ${escapeHtml(item.playlist_title)}</a></div>`
                      : ''
                  }
                  <h1 style="margin:0 0 1.2rem;font-size:clamp(1.45rem,2.5vw,1.95rem);line-height:1.4;">${escapeHtml(item.title)}</h1>
                  ${
                    isVideo && item.youtube_video_id
                      ? `<div class="yt-embed-box" data-yt-embed="${escapeHtml(item.youtube_video_id)}" data-yt-title="${escapeHtml(item.title)}" style="margin-bottom:1.35rem;"></div>`
                      : ''
                  }
                  <div class="prose-body text-justify">
                    ${item.body_html || `<p>${escapeHtml(item.description)}</p>`}
                  </div>
                  ${
                    isVideo && item.ai_summary
                      ? `<div class="notice-box" style="margin:1.25rem 0;">
                          <strong>AI Video Summary:</strong>
                          <p class="text-justify" style="margin:0.35rem 0 0;">${escapeHtml(item.ai_summary)}</p>
                        </div>`
                      : ''
                  }
                  ${
                    isVideo
                      ? `
                    <section class="share-bar" aria-label="Official Channels">
                      <div class="share-bar-header">
                        <span class="share-bar-label">${renderIcon('globe', 16)} <span>Official Channels</span></span>
                      </div>
                      <div class="share-buttons">
                        <a class="share-btn" href="${escapeHtml(siteConfig.officialSiteUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Official Website (joycemeyer.org)" title="Official Website (joycemeyer.org)">${renderIcon('globe', 18)}</a>
                        <a class="share-btn" href="${escapeHtml(siteConfig.facebookUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">${renderIcon('facebook', 18)}</a>
                        <a class="share-btn" href="${escapeHtml(siteConfig.instagramUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">${renderIcon('instagram', 18)}</a>
                        <a class="share-btn" href="${escapeHtml(siteConfig.xUrl)}" target="_blank" rel="noopener noreferrer" aria-label="X (Twitter)" title="X (Twitter)">${renderIcon('x', 18)}</a>
                      </div>
                    </section>
                  `
                      : ''
                  }
                  ${renderBibleRefsChips(item.bibleRefs)}
                  ${renderShareBar({ title: item.title, shortUrl: itemShort.shortUrl })}
                  <div class="notice-box" style="margin-top:1.75rem;">
                    <strong>Source &amp; Copyright:</strong>
                    <p style="margin:0.35rem 0 0.65rem;">
                      ${escapeHtml(item.copyright_notice_local || 'Original source: Joyce Meyer Ministries')}
                    </p>
                    <div class="source-actions">
                      ${item.devotional_url && item.devotional_url.trim() !== (item.external_url || '').trim() ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(sanitizeSafeUrl(item.devotional_url))}" target="_blank" rel="noopener noreferrer">${renderIcon('external', 14)} Read on joycemeyer.org</a>` : ''}
                      ${item.external_url ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(sanitizeSafeUrl(item.external_url))}" target="_blank" rel="noopener noreferrer">${renderIcon('external', 14)} ${isVideo ? 'Watch on YouTube' : 'Open Original Source'}</a>` : item.devotional_url ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(sanitizeSafeUrl(item.devotional_url))}" target="_blank" rel="noopener noreferrer">${renderIcon('external', 14)} Open Original Source</a>` : ''}
                    </div>
                  </div>
                </article>
              </div>
              ${
                relatedItems.length > 0
                  ? `
                <div class="container" style="margin-top:2.5rem;">
                  <div class="section-header">
                    <h2 class="section-title" style="font-size:1.22rem;">Related Articles &amp; Videos</h2>
                  </div>
                  <div class="cards-grid">
                    ${relatedItems.map((rel) => renderContentCard(basePath, rel)).join('')}
                  </div>
                </div>
              `
                  : ''
              }
            </section>
          `,
        })
      );
    }

    // 3. BIBLE PAGE (/bible/)
    const otBooks = bibleBooks.filter((b) => b.testament === 'OT');
    const ntBooks = bibleBooks.filter((b) => b.testament === 'NT');
    writePage(
      '/bible/',
      renderLayout({
        siteConfig,
        title: 'Scripture Index & English Bible Translations',
        description: 'English Bible translations (NIV, AMPC, ESV, NLT) and all 66 books of the Bible.',
        canonicalPath: '/bible/',
        activeNav: 'bible',
        bodyHtml: `
          <section class="section">
            <div class="container">
              <div class="section-header">
                <div>
                  <h1 class="section-title">English Bible &amp; Bible.com Integration</h1>
                  <p class="section-subtitle">Choose your English Bible translation, browse all 66 books of Scripture, and explore linked devotionals</p>
                </div>
              </div>

              <div style="margin-bottom:1.75rem;">
                <h2 style="font-size:1.1rem;margin:0 0 0.75rem;">Select English Translation (NIV · AMPC · ESV · NLT)</h2>
                ${renderTranslationSelector(translations)}
              </div>

              <div class="notice-box notice-box-warning" style="margin-bottom:1.5rem;">
                <strong>Respecting Scripture Copyrights:</strong>
                Full scripture text is never stored or displayed without publisher permission. Selecting any book or verse opens a direct link to your chosen translation on <a href="https://www.bible.com/bible/" target="_blank" rel="noopener noreferrer">Bible.com</a> alongside matching devotionals.
              </div>

              <div class="filter-bar" style="margin-bottom:1.75rem;">
                <label class="sr-only" for="bible-book-filter">Quick filter Bible books</label>
                <input id="bible-book-filter" type="search" placeholder="Quick filter Bible book (e.g. John, Psalm, Romans, Philippians)..." autocomplete="off" style="width:100%;">
              </div>

              <h2 style="font-size:1.2rem;margin:0 0 0.9rem;">New Testament (${ntBooks.length} Books)</h2>
              <div class="books-grid" style="margin-bottom:2rem;">
                ${ntBooks
                  .map((b) => {
                    const count = (refsByBook.get(b.usfm) || []).length;
                    const tag = count > 0 ? 'a' : 'span';
                    const attrs = count > 0
                      ? `href="${withBase(basePath, `/bible/${b.usfm.toLowerCase()}/`)}"`
                      : 'aria-disabled="true"';
                    return `<${tag} class="book-tile${count === 0 ? ' is-empty' : ''}" data-book-usfm="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}" data-book-name="${escapeHtml(b.nameLocal)}" ${attrs}>
                      <span>${escapeHtml(b.nameLocal)}</span>
                      <span class="badge ${count > 0 ? 'badge-accent' : 'badge-neutral'}">${count > 0 ? count : b.chapters}</span>
                    </${tag}>`;
                  })
                  .join('')}
              </div>

              <h2 style="font-size:1.2rem;margin:0 0 0.9rem;">Old Testament (${otBooks.length} Books)</h2>
              <div class="books-grid">
                ${otBooks
                  .map((b) => {
                    const count = (refsByBook.get(b.usfm) || []).length;
                    const tag = count > 0 ? 'a' : 'span';
                    const attrs = count > 0
                      ? `href="${withBase(basePath, `/bible/${b.usfm.toLowerCase()}/`)}"`
                      : 'aria-disabled="true"';
                    return `<${tag} class="book-tile${count === 0 ? ' is-empty' : ''}" data-book-usfm="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}" data-book-name="${escapeHtml(b.nameLocal)}" ${attrs}>
                      <span>${escapeHtml(b.nameLocal)}</span>
                      <span class="badge ${count > 0 ? 'badge-accent' : 'badge-neutral'}">${count > 0 ? count : b.chapters}</span>
                    </${tag}>`;
                  })
                  .join('')}
              </div>
            </div>
          </section>
        `,
      })
    );

    // Per-book Bible pages (/bible/<usfm>/)
    for (const book of bibleBooks) {
      const bookRefs = refsByBook.get(book.usfm) || [];
      const matchingItems = allContents.filter((c) =>
        c.bibleRefs.some((r) => r.book_code === book.usfm)
      );
      const chaptersHtml = Array.from({ length: book.chapters }, (_, i) => i + 1)
        .map(
          (ch) => `
          <a class="page-link"
            data-bible-path="${escapeHtml(book.usfm)}.${ch}"
            href="${escapeHtml(buildBibleComUrl(defaultTranslation.youversion_version_id, book.usfm, ch))}"
            target="_blank" rel="noopener noreferrer"
            title="Read chapter ${ch} on Bible.com">${ch}</a>
        `
        )
        .join('');

      writePage(
        `/bible/${book.usfm.toLowerCase()}/`,
        renderLayout({
          siteConfig,
          title: `Book of ${book.nameLocal}`,
          description: `Scripture references and matching devotionals for ${book.nameLocal}.`,
          canonicalPath: `/bible/${book.usfm.toLowerCase()}/`,
          activeNav: 'bible',
          bodyHtml: `
            <section class="section">
              <div class="container">
                <div class="section-header">
                  <div>
                    <h1 class="section-title">${escapeHtml(book.nameLocal)}</h1>
                    <p class="section-subtitle">${book.chapters} chapters · ${bookRefs.length} referenced verses in devotionals &amp; videos</p>
                  </div>
                  <a class="btn btn-secondary btn-sm" href="${withBase(basePath, '/bible/')}">${renderIcon('arrowLeft', 14)} Back to All Books</a>
                </div>

                <div style="margin-bottom:1.5rem;">
                  ${renderTranslationSelector(translations)}
                </div>

                <h2 style="font-size:1.1rem;margin:0 0 0.75rem;">Read Chapters on Bible.com</h2>
                <div style="display:flex;flex-wrap:wrap;gap:0.45rem;margin-bottom:2rem;">
                  ${chaptersHtml}
                </div>

                ${
                  bookRefs.length > 0
                    ? `
                  <h2 style="font-size:1.1rem;margin:0 0 0.75rem;">Referenced Verses from ${escapeHtml(book.nameLocal)}</h2>
                  <div class="bible-ref-chips" style="margin-bottom:2rem;">
                    ${bookRefs
                      .map(
                        (r) => `
                      <button type="button" class="bible-ref-chip"
                        data-open-bible-modal
                        data-ref-display="${escapeHtml(r.display_local)}"
                        data-ref-path="${escapeHtml(r.bible_com_path)}">
                        ${renderIcon('bible', 14)} ${escapeHtml(r.display_local)}
                      </button>
                    `
                      )
                      .join('')}
                  </div>
                `
                    : ''
                }

                ${
                  matchingItems.length > 0
                    ? (() => {
                        const sortedRefs = [...bookRefs].sort(
                          (a, b) =>
                            (a.chapter - b.chapter) ||
                            ((a.verse_start || 0) - (b.verse_start || 0)) ||
                            ((a.verse_end || 0) - (b.verse_end || 0))
                        );
                        const refCounts = new Map();
                        const chapterCounts = new Map();
                        for (const m of matchingItems) {
                          const seen = new Set();
                          const seenCh = new Set();
                          for (const r of m.bibleRefs) {
                            if (r.book_code === book.usfm && r.ref_key && !seen.has(r.ref_key)) {
                              seen.add(r.ref_key);
                              refCounts.set(r.ref_key, (refCounts.get(r.ref_key) || 0) + 1);
                            }
                            if (r.book_code === book.usfm && r.chapter && !seenCh.has(r.chapter)) {
                              seenCh.add(r.chapter);
                              chapterCounts.set(r.chapter, (chapterCounts.get(r.chapter) || 0) + 1);
                            }
                          }
                        }
                        const chaptersTotal = Number(book.chapters || 0);
                        return `
                  <div data-bible-filter-root data-book-usfm="${escapeHtml(book.usfm)}" data-total="${matchingItems.length}" data-count-tpl="{n} of ${matchingItems.length} items">
                    <div class="bible-results-header">
                      <h2 style="font-size:1.15rem;margin:0;">Devotionals &amp; Videos Referencing ${escapeHtml(book.nameLocal)}</h2>
                      <span class="badge" data-bible-count>${matchingItems.length} of ${matchingItems.length} items</span>
                    </div>
                    <div class="search-date-bar">
                      <div class="drp-wrap" data-bible-verse-picker>
                        <button type="button" class="drp-trigger" data-verse-trigger aria-haspopup="dialog" aria-expanded="false">
                          ${renderIcon('bible', 16)}
                          <span class="drp-trigger-text">
                            <span class="drp-trigger-preset" data-verse-label>All Chapters</span>
                          </span>
                          <span class="drp-trigger-chevron" aria-hidden="true">${renderIcon('chevronDown', 14)}</span>
                        </button>
                        <button type="button" class="drp-clear" data-verse-clear aria-label="Clear chapter filter" title="Clear chapter filter" hidden>${renderIcon('x', 14)}</button>
                        <div class="drp-popover book-popover" data-verse-popover role="dialog" aria-label="Select chapter" hidden>
                          <div class="book-popover-head">
                            <div class="book-popover-search-wrap">
                              ${renderIcon('search', 15)}
                              <input type="search" class="book-popover-search" data-verse-search placeholder="Search chapter..." aria-label="Search chapter" autocomplete="off">
                            </div>
                            <button type="button" class="drp-close-btn" data-verse-close aria-label="Close" data-tooltip="Close">${renderIcon('x', 14)}</button>
                          </div>
                          <div class="book-popover-translations" role="group" aria-label="Select translation">
                            ${translations.map((t) => `<button type="button" class="book-tr-btn" data-translation-code="${escapeHtml(t.code)}" aria-pressed="false">${escapeHtml(t.code)}</button>`).join('')}
                          </div>
                          <div class="book-popover-list">
                            <div class="book-group-heading"><span>Old Testament</span><span class="book-group-count">39</span></div>
                            ${otBooks.map((b) => b.usfm === book.usfm
                              ? `<button type="button" class="drp-preset-btn is-active" data-book-active="1" data-book-usfm="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}">${escapeHtml(b.nameLocal)}</button>`
                              : `<button type="button" class="drp-preset-btn is-disabled" data-book-usfm="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}" disabled aria-disabled="true">${escapeHtml(b.nameLocal)}</button>`).join('')}
                            <div class="book-group-heading book-group-nt"><span>New Testament</span><span class="book-group-count">27</span></div>
                            ${ntBooks.map((b) => b.usfm === book.usfm
                              ? `<button type="button" class="drp-preset-btn is-active" data-book-active="1" data-book-usfm="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}">${escapeHtml(b.nameLocal)}</button>`
                              : `<button type="button" class="drp-preset-btn is-disabled" data-book-usfm="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}" disabled aria-disabled="true">${escapeHtml(b.nameLocal)}</button>`).join('')}
                          </div>
                          <div class="book-popover-chapters" data-verse-list>
                            <div class="book-chapters-head">
                              <h4 class="book-chapters-title">${escapeHtml(book.nameLocal)} · ${chaptersTotal} Chapters</h4>
                              <button type="button" class="book-chapters-all is-active" data-verse-value="" data-verse-text="All Chapters">All Chapters</button>
                            </div>
                            <div class="book-chapters-grid">
                              ${Array.from({ length: chaptersTotal }, (_, i) => {
                                const ch = i + 1;
                                const cnt = chapterCounts.get(ch) || 0;
                                const badgeHtml = cnt > 0 ? `<span class="book-chapter-badge">${cnt}</span>` : '';
                                return `<button type="button" class="book-chapter-btn${cnt === 0 ? ' is-empty' : ''}" data-verse-value="${ch}" data-verse-text="${escapeHtml(book.nameLocal)} ${ch}${cnt ? ` (${cnt})` : ''}" data-verse-search="${ch}">${ch}${badgeHtml}</button>`;
                              }).join('')}
                            </div>
                            <p class="book-popover-empty" data-verse-empty hidden>No chapter found.</p>
                          </div>
                        </div>
                      </div>
                      <div class="drp-wrap" data-bible-date-picker>
                        <button type="button" class="drp-trigger" data-bible-date-trigger aria-haspopup="dialog" aria-expanded="false">
                          ${renderIcon('calendar', 16)}
                          <span class="drp-trigger-text">
                            <span class="drp-trigger-preset" data-bible-date-label>All time</span>
                            <span class="drp-trigger-range" data-bible-date-range hidden></span>
                          </span>
                          <span class="drp-trigger-chevron" aria-hidden="true">${renderIcon('chevronDown', 14)}</span>
                        </button>
                        <button type="button" class="drp-clear" data-bible-date-clear aria-label="Clear date filter" title="Clear date filter" hidden>${renderIcon('x', 14)}</button>
                        <div class="drp-popover" data-bible-date-popover role="dialog" aria-label="Select date range" hidden></div>
                      </div>
                    </div>
                    <div class="filter-bar bible-filter-bar" role="region" aria-label="Filter items by verse, type, and sort order">
                      <div class="search-input-wrap">
                        ${renderIcon('search', 16)}
                        <input type="search" data-bible-q placeholder="Filter by title or keyword..." aria-label="Filter results" autocomplete="off" data-live-search-input>
                        <div class="live-search-dropdown" data-live-search-dropdown role="listbox" hidden></div>
                      </div>
                      <div class="select-icon-wrap">
                        ${renderIcon('layers', 15)}
                        <select data-bible-type aria-label="Filter by content type">
                          <option value="">All Types</option>
                          <option value="devotional">Daily Devotionals</option>
                          <option value="video">Videos</option>
                          <option value="short">Shorts</option>
                          <option value="post">Articles</option>
                        </select>
                      </div>
                      <div class="select-icon-wrap">
                        ${renderIcon('tag', 15)}
                        <select data-bible-category aria-label="Topic">
                          <option value="" data-icon="categories">All Topics</option>
                          ${categories.map((c) => `<option value="${escapeHtml(c.slug)}" data-icon="${escapeHtml(c.icon || 'tag')}">${escapeHtml(c.name_local)}</option>`).join('')}
                        </select>
                      </div>
                      <div class="select-icon-wrap">
                        ${renderIcon('sliders', 15)}
                        <select data-bible-sort aria-label="Sort order">
                          <option value="relevance">Relevance</option>
                          <option value="date_desc">Newest</option>
                          <option value="date_asc">Oldest</option>
                          <option value="title_asc">Title A–Z</option>
                          <option value="title_desc">Title Z–A</option>
                        </select>
                      </div>
                      <div class="filter-bar-actions">
                        <button type="button" class="btn btn-primary" data-bible-submit>${renderIcon('search', 16)} Search</button>
                        <button type="button" class="btn btn-icon-reset" data-bible-reset aria-label="Reset filters" data-tooltip="Reset filters" hidden>${renderIcon('trash', 16)}</button>
                      </div>
                    </div>
                    <div class="search-compare-banner" data-bible-compare-banner hidden></div>
                    <div class="cards-grid" data-bible-grid>
                      ${matchingItems
                        .map((m, idx) => {
                          const refKeys = Array.from(
                            new Set(m.bibleRefs.filter((r) => r.book_code === book.usfm && r.ref_key).map((r) => r.ref_key))
                          );
                          const refTexts = m.bibleRefs.filter((r) => r.book_code === book.usfm).map((r) => r.display_local).join(' ');
                          const catSlugs = (m.categories || []).map((c) => c.slug).filter(Boolean);
                          const searchHay = buildSearchableEnglish(
                            `${m.title || ''} ${m.description || ''} ${m.playlist_title || ''} ${(m.body_markdown || '').slice(0, 600)} ${m.ai_summary || ''} ${refTexts}`
                          );
                          return `<div class="bible-card-slot" data-bible-card data-type="${escapeHtml(m.content_type || '')}" data-date="${escapeHtml(m.published_at || '')}" data-title="${escapeHtml((m.title || '').toLowerCase())}" data-refs="|${escapeHtml(refKeys.join('|'))}|" data-categories="|${escapeHtml(catSlugs.join('|'))}|" data-search="${escapeHtml(searchHay)}"${idx >= 12 ? ' hidden' : ''}>${renderContentCard(basePath, m)}</div>`;
                        })
                        .join('')}
                    </div>
                    <div class="empty-state" data-bible-empty hidden>
                      <p style="margin:0 0 0.75rem;">No matching items found for these filters.</p>
                      <button type="button" class="btn btn-secondary btn-sm" data-bible-reset>${renderIcon('trash', 14)} Reset Filters</button>
                    </div>
                    <nav class="pagination" data-bible-pagination aria-label="Pagination"></nav>
                  </div>
                `;
                      })()
                    : `<div class="empty-state">No linked devotionals found for ${escapeHtml(book.nameLocal)} yet.</div>`
                }
              </div>
            </section>
          `,
        })
      );
    }

    // 4. CATEGORIES
    writePage(
      '/categories/',
      renderLayout({
        siteConfig,
        title: 'Topics',
        description: 'All 9 thematic categories for devotionals, videos, and teachings.',
        canonicalPath: '/categories/',
        activeNav: 'categories',
        bodyHtml: `
          <section class="section">
            <div class="container">
              <div class="section-header">
                <div>
                  <h1 class="section-title">Topics &amp; Categories</h1>
                  <p class="section-subtitle">Unified categories for daily devotionals, articles, and YouTube videos</p>
                </div>
              </div>
              <div class="categories-grid">
                ${categories
                  .map(
                    (c) => `
                  <a class="card" href="${withBase(basePath, `/categories/${c.slug}/`)}" style="text-decoration:none;">
                    <div class="card-meta" style="justify-content:space-between;">
                      <span class="cat-icon-box">${renderIcon(c.icon, 19)}</span>
                      <span class="badge">${c.item_count} items</span>
                    </div>
                    <h2 class="card-title">${escapeHtml(c.name_local)}</h2>
                    <p class="card-excerpt">${escapeHtml(c.description_local)}</p>
                  </a>
                `
                  )
                  .join('')}
              </div>
            </div>
          </section>
        `,
      })
    );

    for (const cat of categories) {
      const catItems = allContents.filter((item) =>
        item.categories.some((ic) => ic.slug === cat.slug)
      );
      const catShort = shortInfoForKey(`category:${cat.slug}`);
      writePage(
        `/categories/${cat.slug}/`,
        renderLayout({
          siteConfig,
          title: cat.name_local,
          description: cat.description_local,
          canonicalPath: `/categories/${cat.slug}/`,
          activeNav: 'categories',
          bodyHtml: `
            <section class="section">
              <div class="container">
                <div class="section-header">
                  <div>
                    <h1 class="section-title">${escapeHtml(cat.name_local)}</h1>
                    <p class="section-subtitle">${escapeHtml(cat.description_local)} (${catItems.length} items)</p>
                  </div>
                  <a class="btn btn-secondary btn-sm" href="${withBase(basePath, `/search/?category=${cat.slug}`)}">${renderIcon('search', 14)} Advanced Filter in Search</a>
                </div>
                ${renderShareBar({ title: cat.name_local, shortUrl: catShort.shortUrl })}
                ${
                  catItems.length > 0
                    ? `<div class="cards-grid">${catItems.slice(0, 36).map((item) => renderContentCard(basePath, item)).join('')}</div>`
                    : '<div class="empty-state">No entries are currently in this category.</div>'
                }
              </div>
            </section>
          `,
        })
      );
    }

    // 5. RESOURCES & SUBPAGES
    const renderResourceSubpage = ({ route, title, subtitle, sourceUrl, icon, items }) => {
      writePage(
        route,
        renderLayout({
          siteConfig,
          title,
          description: subtitle,
          canonicalPath: route,
          activeNav: 'resources',
          bodyHtml: `
            <section class="section">
              <div class="container">
                <nav class="breadcrumb" aria-label="Breadcrumb">
                  <a href="${withBase(basePath, '/')}">Home</a>
                  <span class="breadcrumb-sep" aria-hidden="true">/</span>
                  <a href="${withBase(basePath, '/resources/')}">Resources</a>
                  <span class="breadcrumb-sep" aria-hidden="true">/</span>
                  <span aria-current="page">${escapeHtml(title)}</span>
                </nav>

                <div class="section-header">
                  <div>
                    <h1 class="section-title">${escapeHtml(title)}</h1>
                    <p class="section-subtitle">${escapeHtml(subtitle)} (${items.length} items)</p>
                  </div>
                  <a class="btn btn-secondary btn-sm" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${renderIcon('external', 14)} Official Page on joycemeyer.org</a>
                </div>

                ${
                  items.length > 0
                    ? `<div class="cards-grid">${items
                        .map(
                          (r) => `
                      <article class="card">
                        <div class="card-meta">
                          <span class="cat-icon-box">${renderIcon(icon, 17)}</span>
                          <span class="badge">Official Resource</span>
                        </div>
                        <h2 class="card-title">${escapeHtml(r.title)}</h2>
                        <div class="card-actions">
                          <a class="btn btn-primary btn-sm" href="${escapeHtml(sanitizeSafeUrl(r.url))}" target="_blank" rel="noopener noreferrer">${renderIcon('external', 14)} Open Official Resource</a>
                        </div>
                      </article>
                    `
                        )
                        .join('')}</div>`
                    : `<div class="empty-state">Resource list will be updated on the next sync from <a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">joycemeyer.org</a>.</div>`
                }
              </div>
            </section>
          `,
        })
      );
    };

    writePage(
      '/resources/',
      renderLayout({
        siteConfig,
        title: 'Official English Resources',
        description: 'Official English study library, podcasts, books, and Enjoying Everyday Life broadcasts from Joyce Meyer Ministries.',
        canonicalPath: '/resources/',
        activeNav: 'resources',
        bodyHtml: `
          <section class="section">
            <div class="container">
              <div class="section-header">
                <div>
                  <h1 class="section-title">Official English Resources</h1>
                  <p class="section-subtitle">Direct links to official study guides, podcasts, books, and broadcasts from joycemeyer.org</p>
                </div>
              </div>
              <div class="categories-grid" style="margin-bottom:2rem;">
                <a class="card" href="${withBase(basePath, '/study-library/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('calendar', 19)}</span>
                    <span class="badge">${resourcesData.studyLibrary.length} items</span>
                  </div>
                  <h2 class="card-title">Study Guides</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Topical Bible studies and study guides on joycemeyer.org.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/podcasts/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('mic', 19)}</span>
                    <span class="badge">${resourcesData.podcasts.length} items</span>
                  </div>
                  <h2 class="card-title">Podcasts &amp; Audio</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Listen to Enjoying Everyday Life audio teachings and podcasts.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/ebooks/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('devotional', 19)}</span>
                    <span class="badge">${(resourcesData.ebooks || []).length} books</span>
                  </div>
                  <h2 class="card-title">Books</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Official books by Joyce Meyer on joycemeyer.org/Shop.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/audiobooks/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('headphones', 19)}</span>
                    <span class="badge">${(resourcesData.audiobooks || []).length} items</span>
                  </div>
                  <h2 class="card-title">Audiobooks</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Official English audiobooks on joycemeyer.org/Shop.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/digital-resources/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('folder', 19)}</span>
                    <span class="badge">${(resourcesData.digitalResources || []).length} items</span>
                  </div>
                  <h2 class="card-title">Digital Resources</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Downloadable digital teachings and guides.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/teachings/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('video', 19)}</span>
                    <span class="badge">${(resourcesData.teachings || []).length} items</span>
                  </div>
                  <h2 class="card-title">Teachings</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Audio &amp; video teaching series from Joyce Meyer.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/shop-bibles/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('bible', 19)}</span>
                    <span class="badge">${(resourcesData.shopBibles || []).length} items</span>
                  </div>
                  <h2 class="card-title">Bibles</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Everyday Life Bible editions on joycemeyer.org/Shop.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/featured-resources/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('sparkles', 19)}</span>
                    <span class="badge">${(resourcesData.featuredResources || []).length} items</span>
                  </div>
                  <h2 class="card-title">Featured Resources</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Featured books and study resources.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/catalog/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('fileText', 19)}</span>
                    <span class="badge">${(resourcesData.catalog || []).length} items</span>
                  </div>
                  <h2 class="card-title">Catalog</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Official Joyce Meyer Ministries resource catalog.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/gifts/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('gift', 19)}</span>
                    <span class="badge">${(resourcesData.gifts || []).length} items</span>
                  </div>
                  <h2 class="card-title">Gifts</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Encouraging Christian gifts and keepsakes.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/sale/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('tag', 19)}</span>
                    <span class="badge">${(resourcesData.sale || []).length} items</span>
                  </div>
                  <h2 class="card-title">Sale</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Special resource offers on joycemeyer.org/Shop.</p>
                </a>
                <a class="card" href="${withBase(basePath, '/tv-schedule/')}" style="text-decoration:none;">
                  <div class="card-meta" style="justify-content:space-between;">
                    <span class="cat-icon-box">${renderIcon('tv', 19)}</span>
                    <span class="badge">${resourcesData.tvSchedule.channels.length} channels</span>
                  </div>
                  <h2 class="card-title">TV &amp; Broadcasts</h2>
                  <p class="card-excerpt" style="font-size:0.86rem;">Watch Enjoying Everyday Life episodes online and on YouTube.</p>
                </a>
              </div>
              <div class="notice-box notice-box-warning">
                <strong>Respecting Copyright:</strong>
                No audio files or books are re-hosted on this website; all links connect directly to official pages on <bdi dir="ltr">joycemeyer.org</bdi>.
              </div>
            </div>
          </section>
        `,
      })
    );

    renderResourceSubpage({
      route: '/study-library/',
      title: 'Study Guides',
      subtitle: 'Official English study library and topical study guides from joycemeyer.org',
      sourceUrl: 'https://joycemeyer.org/study',
      icon: 'calendar',
      items: resourcesData.studyLibrary || [],
    });

    renderResourceSubpage({
      route: '/podcasts/',
      title: 'Podcasts & Audio',
      subtitle: 'Official English podcasts and Enjoying Everyday Life audio teachings',
      sourceUrl: 'https://joycemeyer.org/Shows/podcast',
      icon: 'mic',
      items: resourcesData.podcasts || [],
    });

    renderResourceSubpage({
      route: '/ebooks/',
      title: 'Books',
      subtitle: 'Official books by Joyce Meyer on joycemeyer.org/Shop',
      sourceUrl: 'https://joycemeyer.org/Shop?l=en-GB&s=%7B57EB6FE7-17E9-4BB7-AFB6-AA448E1411CE%7D&e=0&p=20&o=title,Relevance&RootParentCategories=Books',
      icon: 'devotional',
      items: resourcesData.ebooks || [],
    });

    renderResourceSubpage({
      route: '/audiobooks/',
      title: 'Audiobooks',
      subtitle: 'Official English audiobooks by Joyce Meyer on joycemeyer.org/Shop',
      sourceUrl: 'https://joycemeyer.org/Shop?l=en-GB&s=%7B57EB6FE7-17E9-4BB7-AFB6-AA448E1411CE%7D&e=0&p=20&o=title,Relevance&RootParentCategories=Audiobooks',
      icon: 'headphones',
      items: resourcesData.audiobooks || [],
    });

    renderResourceSubpage({
      route: '/digital-resources/',
      title: 'Digital Resources',
      subtitle: 'Official digital resources on joycemeyer.org/Shop',
      sourceUrl: 'https://joycemeyer.org/Shop?l=en-GB&s=%7B57EB6FE7-17E9-4BB7-AFB6-AA448E1411CE%7D&e=0&p=20&o=title,Relevance&RootParentCategories=Digital%20Resources',
      icon: 'folder',
      items: resourcesData.digitalResources || [],
    });

    renderResourceSubpage({
      route: '/teachings/',
      title: 'Teachings',
      subtitle: 'Official English teaching series on joycemeyer.org/Shop',
      sourceUrl: 'https://joycemeyer.org/Shop?l=en-GB&s=%7B57EB6FE7-17E9-4BB7-AFB6-AA448E1411CE%7D&e=0&p=20&o=title,Relevance&RootParentCategories=Teachings',
      icon: 'video',
      items: resourcesData.teachings || [],
    });

    renderResourceSubpage({
      route: '/shop-bibles/',
      title: 'Bibles',
      subtitle: 'Official Bible editions on joycemeyer.org/Shop',
      sourceUrl: 'https://joycemeyer.org/Shop?l=en-GB&s=%7B57EB6FE7-17E9-4BB7-AFB6-AA448E1411CE%7D&e=0&p=20&o=title,Relevance&RootParentCategories=Bibles',
      icon: 'bible',
      items: resourcesData.shopBibles || [],
    });

    renderResourceSubpage({
      route: '/featured-resources/',
      title: 'Featured Resources',
      subtitle: 'Featured English resources on joycemeyer.org/Shop',
      sourceUrl: 'https://joycemeyer.org/Shop?l=en-GB&s=%7B57EB6FE7-17E9-4BB7-AFB6-AA448E1411CE%7D&e=0&p=20&o=title,Relevance&RootParentCategories=Featured%20Resources',
      icon: 'sparkles',
      items: resourcesData.featuredResources || [],
    });

    renderResourceSubpage({
      route: '/catalog/',
      title: 'Catalog',
      subtitle: 'Official Joyce Meyer Ministries catalog on joycemeyer.org/Shop',
      sourceUrl: 'https://joycemeyer.org/Shop?l=en-GB&s=%7B57EB6FE7-17E9-4BB7-AFB6-AA448E1411CE%7D&e=0&p=20&o=title,Relevance&RootParentCategories=Catalog',
      icon: 'fileText',
      items: resourcesData.catalog || [],
    });

    renderResourceSubpage({
      route: '/gifts/',
      title: 'Gifts',
      subtitle: 'Official gift resources on joycemeyer.org/Shop',
      sourceUrl: 'https://joycemeyer.org/Shop?l=en-GB&s=%7B57EB6FE7-17E9-4BB7-AFB6-AA448E1411CE%7D&e=0&p=20&o=title,Relevance&RootParentCategories=Gifts',
      icon: 'gift',
      items: resourcesData.gifts || [],
    });

    renderResourceSubpage({
      route: '/sale/',
      title: 'Sale',
      subtitle: 'Special resource offers on joycemeyer.org/Shop',
      sourceUrl: 'https://joycemeyer.org/Shop?l=en-GB&s=%7B57EB6FE7-17E9-4BB7-AFB6-AA448E1411CE%7D&e=0&p=20&o=title,Relevance&RootParentCategories=Sale',
      icon: 'tag',
      items: resourcesData.sale || [],
    });

    const tvScheduleChannels = resourcesData.tvSchedule?.channels || [];
    const tvScheduleBody = `
      <section class="section">
        <div class="container prose-container">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="${withBase(basePath, '/')}">Home</a>
            <span class="breadcrumb-sep" aria-hidden="true">/</span>
            <a href="${withBase(basePath, '/resources/')}">Resources</a>
            <span class="breadcrumb-sep" aria-hidden="true">/</span>
            <span aria-current="page">TV &amp; Broadcasts</span>
          </nav>

          <article class="prose-card">
            <div class="section-header" style="margin-bottom:1rem;">
              <div>
                <h1 class="section-title">${renderIcon('tv', 22)} TV &amp; Broadcasts</h1>
                <p class="section-subtitle">${escapeHtml(resourcesData.tvSchedule?.intro || 'Watch Enjoying Everyday Life with Joyce Meyer online and on television.')}</p>
              </div>
              <a class="btn btn-secondary btn-sm" href="${escapeHtml(sanitizeSafeUrl(resourcesData.tvSchedule?.url || 'https://joycemeyer.org/watch'))}" target="_blank" rel="noopener noreferrer">${renderIcon('external', 14)} Official Source</a>
            </div>

            ${
              tvScheduleChannels.length > 0
                ? `<div class="info-pillars-grid">${tvScheduleChannels
                    .map(
                      (ch) => `
                  <div class="pillar-card">
                    <h3>${renderIcon('tv', 17)} ${escapeHtml(ch.name)}</h3>
                    <p style="margin:0 0 0.5rem;font-size:0.88rem;color:var(--text-primary);">${escapeHtml(ch.schedule)}</p>
                    ${ch.details ? `<p style="margin:0;font-size:0.8rem;color:var(--text-muted);">${escapeHtml(ch.details)}</p>` : ''}
                  </div>
                `
                    )
                    .join('')}</div>`
                : `<div class="empty-state">Broadcast schedule information will be updated on the next sync.</div>`
            }

            <div class="notice-box" style="margin-top:1rem;">
              Broadcast information links directly to <a href="${escapeHtml(sanitizeSafeUrl(resourcesData.tvSchedule?.url || 'https://joycemeyer.org/watch'))}" target="_blank" rel="noopener noreferrer">joycemeyer.org/watch</a>.
            </div>
          </article>
        </div>
      </section>
    `;

    writePage(
      '/tv-schedule/',
      renderLayout({
        siteConfig,
        title: 'TV & Broadcasts',
        description: 'Watch Enjoying Everyday Life with Joyce Meyer.',
        canonicalPath: '/tv-schedule/',
        activeNav: 'resources',
        bodyHtml: tvScheduleBody,
      })
    );

    writePage(
      '/airing-schedule/',
      renderLayout({
        siteConfig,
        title: 'Airing Schedule',
        description: 'Watch Enjoying Everyday Life with Joyce Meyer.',
        canonicalPath: '/airing-schedule/',
        activeNav: 'resources',
        bodyHtml: tvScheduleBody,
      })
    );

    renderResourceSubpage({
      route: '/audio/',
      title: 'Audio Archive',
      subtitle: 'Official English audio teachings and podcasts from joycemeyer.org',
      sourceUrl: 'https://joycemeyer.org/Shows/podcast',
      icon: 'headphones',
      items: resourcesData.podcasts || [],
    });

    // 6. GLOBAL SEARCH PAGE (/search/)
    writePage(
      '/search/',
      renderLayout({
        siteConfig,
        title: 'Search',
        description: 'Search all English devotionals, videos, articles, and scripture references.',
        canonicalPath: '/search/',
        extraScripts: ['/assets/js/search.js'],
        bodyHtml: `
          <section class="section">
            <div class="container">
              <div class="section-header">
                <div>
                  <h1 class="section-title">Global Search</h1>
                  <p class="section-subtitle">Search across all English devotionals, videos, articles, topics, and scripture references</p>
                </div>
              </div>
              <div class="search-date-bar">
                <div id="bible-book-picker" class="drp-wrap">
                  <button type="button" id="book-trigger" class="drp-trigger" aria-haspopup="dialog" aria-expanded="false">
                    ${renderIcon('bible', 16)}
                    <span class="drp-trigger-text">
                      <span class="drp-trigger-preset" id="book-trigger-label">All Bible Books</span>
                    </span>
                    <span class="drp-trigger-chevron" aria-hidden="true">${renderIcon('chevronDown', 14)}</span>
                  </button>
                  <button type="button" id="book-clear" class="drp-clear" aria-label="Clear Bible book filter" title="Clear Bible book filter" hidden>${renderIcon('x', 14)}</button>
                  <div id="book-popover" class="drp-popover book-popover" role="dialog" aria-label="Select Bible book" hidden>
                    <div class="book-popover-head">
                      <div class="book-popover-search-wrap">
                        ${renderIcon('search', 15)}
                        <input id="book-popover-search" type="search" class="book-popover-search" placeholder="Search Bible books..." aria-label="Search Bible books" autocomplete="off">
                      </div>
                      <button type="button" id="book-popover-close" class="drp-close-btn" aria-label="Close" data-tooltip="Close">${renderIcon('x', 14)}</button>
                    </div>
                    <div class="book-popover-translations" role="group" aria-label="Select translation">
                      ${translations.map((t) => `<button type="button" class="book-tr-btn" data-translation-code="${escapeHtml(t.code)}" aria-pressed="false">${escapeHtml(t.code)}</button>`).join('')}
                    </div>
                    <div id="book-popover-list" class="book-popover-list">
                      <button type="button" class="drp-preset-btn is-active" data-book="all" data-book-label="All Bible Books">All Bible Books</button>
                      <div class="book-group-heading" data-book-group="OT"><span>Old Testament</span><span class="book-group-count">39</span></div>
                      ${bibleBooks.filter((b) => b.testament === 'OT').map((b) => `<button type="button" class="drp-preset-btn" data-book="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}" data-book-testament="OT" data-book-label="${escapeHtml(b.nameLocal)}" data-book-chapters="${escapeHtml(String(b.chapters))}" data-book-search="${escapeHtml([b.nameLocal, b.usfm, ...(b.aliases || [])].join(' ').toLowerCase())}">${escapeHtml(b.nameLocal)}</button>`).join('')}
                      <div class="book-group-heading book-group-nt" data-book-group="NT"><span>New Testament</span><span class="book-group-count">27</span></div>
                      ${bibleBooks.filter((b) => b.testament === 'NT').map((b) => `<button type="button" class="drp-preset-btn" data-book="${escapeHtml(b.usfm)}" data-default-book-name="${escapeHtml(b.nameLocal)}" data-book-testament="NT" data-book-label="${escapeHtml(b.nameLocal)}" data-book-chapters="${escapeHtml(String(b.chapters))}" data-book-search="${escapeHtml([b.nameLocal, b.usfm, ...(b.aliases || [])].join(' ').toLowerCase())}">${escapeHtml(b.nameLocal)}</button>`).join('')}
                      <p id="book-popover-empty" class="book-popover-empty" hidden>No Bible book found.</p>
                    </div>
                    <div id="book-popover-chapters" class="book-popover-chapters"></div>
                  </div>
                </div>
                <div id="date-range-picker" class="drp-wrap">
                  <button type="button" id="drp-trigger" class="drp-trigger" aria-haspopup="dialog" aria-expanded="false">
                    ${renderIcon('calendar', 16)}
                    <span class="drp-trigger-text">
                      <span class="drp-trigger-preset" id="drp-preset-label">All time</span>
                      <span class="drp-trigger-range" id="drp-range-label" hidden></span>
                    </span>
                    <span class="drp-trigger-chevron" aria-hidden="true">${renderIcon('chevronDown', 14)}</span>
                  </button>
                  <button type="button" id="drp-clear" class="drp-clear" aria-label="Clear date filter" title="Clear date filter" hidden>${renderIcon('x', 14)}</button>
                  <div id="drp-popover" class="drp-popover" role="dialog" aria-label="Select date range" hidden></div>
                </div>
              </div>
              <form id="global-search-form" class="filter-bar" role="search">
                <label class="sr-only" for="search-q">Search query</label>
                <div class="search-input-wrap">
                  ${renderIcon('search', 16)}
                  <input id="search-q" type="search" name="q" placeholder="e.g. peace, forgiveness, John, faith..." autocomplete="off" data-live-search-input>
                  <div class="live-search-dropdown" data-live-search-dropdown role="listbox" hidden></div>
                </div>
                <div class="select-icon-wrap">
                  ${renderIcon('layers', 15)}
                  <select id="search-type" name="type" aria-label="Content type">
                    <option value="all">All Types</option>
                    <option value="devotional">Daily Devotionals</option>
                    <option value="video">Videos</option>
                    <option value="short">Shorts</option>
                    <option value="post">Articles</option>
                  </select>
                </div>
                <div class="select-icon-wrap">
                  ${renderIcon('tag', 15)}
                  <select id="search-category" name="category" aria-label="Topic">
                    <option value="all" data-icon="categories">All Topics</option>
                    ${categories.map((c) => `<option value="${escapeHtml(c.slug)}" data-icon="${escapeHtml(c.icon || 'tag')}">${escapeHtml(c.name_local)}</option>`).join('')}
                  </select>
                </div>
                <div class="select-icon-wrap">
                  ${renderIcon('sliders', 15)}
                  <select id="search-sort" name="sort" aria-label="Sort order">
                    <option value="relevance">Relevance</option>
                    <option value="date_desc">Newest</option>
                    <option value="date_asc">Oldest</option>
                    <option value="title_asc">Title A–Z</option>
                    <option value="title_desc">Title Z–A</option>
                  </select>
                </div>
                <div class="filter-bar-actions">
                  <button type="submit" class="btn btn-primary">${renderIcon('search', 16)} Search</button>
                  <button type="button" id="search-reset" class="btn btn-icon-reset" aria-label="Reset filters" data-tooltip="Reset filters" hidden>${renderIcon('trash', 16)}</button>
                </div>
              </form>
              <p id="search-summary" style="color:var(--text-secondary);margin-bottom:1rem;font-weight:600;"></p>
              <div id="search-compare-banner" class="search-compare-banner" hidden></div>
              <div id="search-results"></div>
              <div id="search-pagination" class="pagination"></div>
            </div>
          </section>
        `,
      })
    );

    // 7. PUBLIC READ-ONLY JSON API v1 & LIVE EXPLORER
    const apiSiteBase = siteConfig.siteUrl.replace(/\/+$/, '');
    const apiMeta = {
      name: `${siteConfig.siteName} Public Static API`,
      version: '1.0.0',
      language: 'en',
      apiPrefix: '/api/v1',
      baseUrl: `${apiSiteBase}/api/v1`,
      generatedAt: new Date().toISOString(),
      timezone: siteConfig.timezone || 'Europe/Berlin',
      readOnly: true,
      cors: '*',
      counts: {
        total: allContents.length,
        devotionals: devotionals.length,
        posts: posts.length,
        videos: videos.length,
        categories: categories.length,
        bibleBooks: bibleBooks.length,
      },
      dateRange: (() => {
        const dates = allContents.map((c) => String(c.published_at || '').slice(0, 10)).filter(Boolean).sort();
        return { earliest: dates[0] || null, latest: dates[dates.length - 1] || null };
      })(),
      limits: {
        min: 1,
        max: 500,
        default: 10,
        offsetMin: 0,
        note: 'MCP tools and /api/v1/search enforce limit 1–500 with offset (0+); static JSON arrays can be filtered by date and sliced client-side.',
      },
      attribution: {
        independentProject: true,
        joyceMeyerRights: 'All original devotional and teaching rights belong to Joyce Meyer Ministries.',
        bibleRights: 'No unlicensed Bible full text is served; references link to official Bible.com pages.',
      },
      endpoints: [
        `${apiSiteBase}/api/v1/meta.json`,
        `${apiSiteBase}/api/v1/daily.json`,
        `${apiSiteBase}/api/v1/devotionals.json`,
        `${apiSiteBase}/api/v1/posts.json`,
        `${apiSiteBase}/api/v1/videos.json`,
        `${apiSiteBase}/api/v1/categories.json`,
        `${apiSiteBase}/api/v1/bible/translations.json`,
        `${apiSiteBase}/api/v1/bible/books.json`,
        `${apiSiteBase}/api/v1/resources.json`,
        `${apiSiteBase}/api/v1/shortlinks.json`,
        `${apiSiteBase}/api/v1/search-index.json`,
        `${apiSiteBase}/api/v1/openapi.json`,
      ],
    };
    writeJson('/api/v1/meta.json', apiMeta);
    writeJson('/api/v1/daily.json', { highlights: dailyHighlightsMap, verses: dailyVersesMap });
    writeJson('/api/v1/devotionals.json', devotionals.map((d) => ({ id: d.id, slug: d.slug, title: d.title, date: d.published_at, description: d.description, url: contentUrl('', d), ...shortInfoForKey(d.source_id ? `content:${d.source_id}` : `content:slug:${d.slug}`), externalUrl: d.devotional_url })));
    writeJson('/api/v1/posts.json', posts.map((p) => ({ id: p.id, slug: p.slug, title: p.title, date: p.published_at, description: p.description, url: contentUrl('', p), ...shortInfoForKey(p.source_id ? `content:${p.source_id}` : `content:slug:${p.slug}`), externalUrl: p.external_url })));
    writeJson('/api/v1/videos.json', videos.map((v) => ({ id: v.id, slug: v.slug, title: v.title, date: v.published_at, youtubeVideoId: v.youtube_video_id, kind: v.video_kind, url: contentUrl('', v), ...shortInfoForKey(v.source_id ? `content:${v.source_id}` : `content:slug:${v.slug}`), externalUrl: v.external_url })));
    writeJson('/api/v1/categories.json', categories.map((c) => ({ ...c, ...shortInfoForKey(`category:${c.slug}`) })));
    writeJson('/api/v1/resources.json', resourcesData);
    writeJson('/api/v1/shortlinks.json', {
      version: '1.0.0',
      count: shortLinksAll.length,
      items: shortLinksAll.map((l) => ({
        code: l.code,
        shortUrl: `${siteRootUrl}${withBase(basePath, `/s/${l.code}/`)}`,
        targetUrl: `${siteRootUrl}${withBase(basePath, l.target_path)}`,
        entityType: l.entity_type,
        title: l.title,
        status: l.status,
      })),
    });
    writeJson('/api/v1/bible/translations.json', translations);
    writeJson('/api/v1/bible/books.json', bibleBooks);
    writeJson('/api/v1/search-index.json', searchIndex);
    writeJson('/api/v1/openapi.json', {
      openapi: '3.1.0',
      info: { title: 'Joyce Meyer English Static JSON API', version: '1.0.0' },
      servers: [{ url: siteConfig.siteUrl }],
      paths: {
        '/api/v1/meta.json': { get: { summary: 'API metadata and counts' } },
        '/api/v1/daily.json': { get: { summary: 'Daily inspiration & verse of the day (7-day window)' } },
        '/api/v1/devotionals.json': { get: { summary: 'List of daily devotionals' } },
        '/api/v1/posts.json': { get: { summary: 'List of articles' } },
        '/api/v1/videos.json': { get: { summary: 'List of YouTube videos' } },
        '/api/v1/categories.json': { get: { summary: '9 thematic categories' } },
        '/api/v1/resources.json': { get: { summary: 'Official English resources' } },
        '/api/v1/shortlinks.json': { get: { summary: 'ShortLink directory' } },
        '/api/v1/bible/translations.json': { get: { summary: 'English Bible translations' } },
        '/api/v1/bible/books.json': { get: { summary: '66 Bible books' } },
        '/api/v1/search-index.json': { get: { summary: 'Full client search index' } },
      },
    });

    const apiEndpoints = [
      { path: '/api/v1/meta.json', label: 'API metadata & content counts', filters: '—' },
      { path: '/api/v1/daily.json', label: 'Daily Inspiration & Verse of the Day (7-day window)', filters: '—' },
      { path: '/api/v1/devotionals.json', label: 'All daily devotionals', filters: 'Date + Limit/Offset' },
      { path: '/api/v1/posts.json', label: 'Articles & study notes', filters: 'Date + Limit/Offset' },
      { path: '/api/v1/videos.json', label: 'YouTube videos & Shorts (@joycemeyer)', filters: 'Date + Limit/Offset' },
      { path: '/api/v1/categories.json', label: '9 thematic topics', filters: 'Limit/Offset' },
      { path: '/api/v1/resources.json', label: 'Official English resources', filters: '—' },
      { path: '/api/v1/shortlinks.json', label: `ShortLink directory (/s/...) (${shortLinksAll.length})`, filters: 'Limit/Offset' },
      { path: '/api/v1/bible/translations.json', label: 'English Bible translations & license status', filters: '—' },
      { path: '/api/v1/bible/books.json', label: '66 Bible books', filters: 'Limit/Offset' },
      { path: '/api/v1/search-index.json', label: 'Full client search index', filters: 'Date + Limit/Offset' },
      { path: '/api/v1/openapi.json', label: 'OpenAPI 3.1.0 specification', filters: '—' },
    ];

    const renderDevPortalNav = (activeKey, crumbLabel) => `
      <nav class="dev-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li><a href="${withBase(basePath, '/')}">Home</a></li>
          <li><a href="${withBase(basePath, '/docs/')}">Developer Portal</a></li>
          <li aria-current="page">${escapeHtml(crumbLabel)}</li>
        </ol>
      </nav>
      <div class="dev-portal-tabs" role="navigation" aria-label="Developer Portal">
        <div class="dev-portal-tab-group">
          <a class="dev-portal-tab${activeKey === 'api' ? ' is-active' : ''}" href="${withBase(basePath, '/api/')}"${activeKey === 'api' ? ' aria-current="page"' : ''}>${renderIcon('plugZap', 15)} API v1</a>
          <a class="dev-portal-tab${activeKey === 'mcp' ? ' is-active' : ''}" href="${withBase(basePath, '/mcp/')}"${activeKey === 'mcp' ? ' aria-current="page"' : ''}>${renderIcon('mcp', 15)} MCP</a>
          <a class="dev-portal-tab${activeKey === 'docs' ? ' is-active' : ''}" href="${withBase(basePath, '/docs/')}"${activeKey === 'docs' ? ' aria-current="page"' : ''}>${renderIcon('library', 15)} Docs</a>
        </div>
        <div class="dev-portal-tab-group">
          <a class="btn btn-secondary btn-sm" href="${withBase(basePath, '/api/v1/openapi.json')}" target="_blank" rel="noopener noreferrer">${renderIcon('external', 14)} OpenAPI 3.1 JSON</a>
          <a class="btn btn-secondary btn-sm" href="${withBase(basePath, '/mcp/manifest.json')}" target="_blank" rel="noopener noreferrer">${renderIcon('external', 14)} MCP Manifest JSON</a>
        </div>
      </div>
    `;

    writePage(
      '/api/',
      renderLayout({
        siteConfig,
        title: 'Developers & Public API (v1)',
        description: 'Static, read-only JSON API v1 with OpenAPI 3.1 spec and interactive Live API Tester.',
        canonicalPath: '/api/',
        extraScripts: ['/assets/js/apiExplorer.js'],
        bodyHtml: `
          <section class="section">
            <div class="container">
              ${renderDevPortalNav('api', 'API v1')}
              <div class="section-header">
                <div>
                  <span class="badge">REST JSON API · v1.0.0</span>
                  <h1 class="section-title" style="margin-top:0.5rem;">Public JSON API (v1) &amp; Live Tester</h1>
                  <p class="section-subtitle">Free, read-only static JSON endpoints requiring no API key via GitHub Pages CDN</p>
                </div>
              </div>

              <div class="api-console" style="margin-bottom:2rem;">
                <div class="filter-bar" style="margin:0;padding:0.75rem;">
                  <label class="sr-only" for="api-endpoint-select">Select endpoint</label>
                  <div class="select-icon-wrap" style="flex:1 1 100%;min-width:240px;">
                    ${renderIcon('braces', 15)}
                    <select id="api-endpoint-select">
                      ${apiEndpoints.map((e) => `<option value="${escapeHtml(e.path)}">${escapeHtml(e.path)} - ${escapeHtml(e.label)}</option>`).join('')}
                    </select>
                  </div>
                </div>

                <div id="api-filter-bar" class="filter-bar api-actions-bar" style="margin:0.5rem 0 0;padding:0.65rem 0.75rem;gap:0.6rem;align-items:center;">
                  <div id="api-filter-controls" class="api-filter-controls">
                    <input id="api-filter-from" type="hidden">
                    <input id="api-filter-to" type="hidden">
                    <div id="api-drp" class="drp-wrap">
                      <button type="button" id="api-drp-trigger" class="drp-trigger" aria-haspopup="dialog" aria-expanded="false">
                        ${renderIcon('calendar', 16)}
                        <span class="drp-trigger-text">
                          <span class="drp-trigger-preset" id="api-drp-preset-label">All time</span>
                          <span class="drp-trigger-range" id="api-drp-range-label" hidden></span>
                        </span>
                        <span class="drp-trigger-chevron" aria-hidden="true">${renderIcon('chevronDown', 14)}</span>
                      </button>
                      <button type="button" id="api-drp-clear" class="drp-clear" aria-label="Clear date filter" title="Clear date filter" hidden>${renderIcon('x', 14)}</button>
                      <div id="api-drp-popover" class="drp-popover" role="dialog" aria-label="Select date range" hidden></div>
                    </div>
                    <span class="api-stepper">
                      <label class="api-stepper-label" for="api-filter-limit">Limit</label>
                      <input id="api-filter-limit" type="number" min="1" max="500" placeholder="1–500" style="width:62px;">
                      <span class="api-stepper-btns">
                        <button type="button" class="api-step-btn" data-step-target="api-filter-limit" data-step-delta="1" aria-label="Increase limit">▲</button>
                        <button type="button" class="api-step-btn" data-step-target="api-filter-limit" data-step-delta="-1" aria-label="Decrease limit">▼</button>
                      </span>
                    </span>
                    <span class="api-stepper">
                      <label class="api-stepper-label" for="api-filter-offset">Offset</label>
                      <input id="api-filter-offset" type="number" min="0" placeholder="0" style="width:54px;">
                      <span class="api-stepper-btns">
                        <button type="button" class="api-step-btn" data-step-target="api-filter-offset" data-step-delta="10" aria-label="Increase offset by 10">▲</button>
                        <button type="button" class="api-step-btn" data-step-target="api-filter-offset" data-step-delta="-10" aria-label="Decrease offset by 10">▼</button>
                      </span>
                    </span>
                  </div>
                  <div class="api-action-btns">
                    <button id="api-run-btn" type="button" class="btn btn-primary btn-sm">${renderIcon('send', 14)} Run Request</button>
                    <button id="api-copy-url-btn" type="button" class="btn btn-secondary btn-sm">${renderIcon('copy', 14)} Copy URL</button>
                    <button id="api-copy-curl-btn" type="button" class="btn btn-secondary btn-sm">${renderIcon('code', 14)} Copy cURL</button>
                    <button id="api-copy-json-btn" type="button" class="btn btn-secondary btn-sm">${renderIcon('copy', 14)} Copy JSON</button>
                  </div>
                </div>

                <div class="api-url-bar">
                  <span class="api-method-pill">GET</span>
                  <span id="api-url-preview"></span>
                </div>

                <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;">
                  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;">
                    <span id="api-status-badge" class="badge badge-neutral" aria-live="polite">Ready</span>
                    <span id="api-response-meta" style="font-size:0.82rem;color:var(--text-muted);"></span>
                  </div>

                </div>

                <pre id="api-response-output" class="api-output-pre">Loading...</pre>
              </div>

              <div class="cards-grid" style="grid-template-columns:1fr;margin-bottom:1.75rem;">
                <div class="card" style="padding:0.95rem;">
                  <div class="card-meta"><span class="badge">Date · from / to</span></div>
                  <p class="card-excerpt" style="font-size:0.84rem;margin:0;">Filters <code>search-index.json</code>, <code>devotionals.json</code>, <code>posts.json</code> &amp; <code>videos.json</code> by <code>YYYY-MM-DD</code>.</p>
                </div>
                <div class="card" style="padding:0.95rem;">
                  <div class="card-meta"><span class="badge">Limit (1–500) &amp; Offset (0+)</span></div>
                  <p class="card-excerpt" style="font-size:0.84rem;margin:0;"><strong>Limit</strong> caps items per page, <strong>Offset</strong> skips leading items (e.g., Page 2: <code>limit=50, offset=50</code>).</p>
                </div>
                <div class="card" style="padding:0.95rem;">
                  <div class="card-meta"><span class="badge">Static vs. REST</span></div>
                  <p class="card-excerpt" style="font-size:0.84rem;margin:0;">Live Tester filters in-browser &amp; builds <code>jq</code> cURL; URL query params work via <code>GET /api/v1/search</code> (<a href="${withBase(basePath, '/docs/#date-limit-offset')}">Docs</a>).</p>
                </div>
              </div>

              <div class="prose-card" style="margin-bottom:2rem;overflow-x:auto;">
                <h2 style="margin:0 0 1rem;font-size:1.2rem;">Endpoints in Version v1</h2>
                <table class="api-endpoint-table">
                  <thead>
                    <tr>
                      <th>Method</th>
                      <th>Endpoint</th>
                      <th>Description</th>
                      <th>Filters</th>
                      <th>Test</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${apiEndpoints
                      .map(
                        (e) => `
                      <tr>
                        <td><span class="api-method-pill">GET</span></td>
                        <td><code>${escapeHtml(e.path)}</code></td>
                        <td>${escapeHtml(e.label)}</td>
                        <td><span class="badge badge-neutral" style="white-space:nowrap;">${escapeHtml(e.filters)}</span></td>
                        <td><button type="button" class="btn btn-secondary btn-sm" data-api-quick-endpoint="${escapeHtml(e.path)}" aria-label="Live Test">${renderIcon('play', 13)} <span class="api-quick-label">Live Test</span></button></td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>

              <div class="prose-card" style="margin-bottom:2rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">Authentication, Caching &amp; Versioning</h2>
                <div class="cards-grid" style="grid-template-columns:1fr;">
                  <div class="card" style="padding:0.95rem;">
                    <div class="card-meta"><span class="badge">Auth &amp; Permissions</span></div>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;"><strong>Read-Only, No API Key:</strong> All <code>/api/v1/*.json</code> endpoints are publicly readable via <code>GET</code> (<code>CORS: *</code>).</p>
                  </div>
                  <div class="card" style="padding:0.95rem;">
                    <div class="card-meta"><span class="badge">Rate Limits &amp; Cache</span></div>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">Served via GitHub Pages CDN with <code>ETag</code>/<code>304</code> caching. Cache large payloads locally.</p>
                  </div>
                  <div class="card" style="padding:0.95rem;">
                    <div class="card-meta"><span class="badge">Versioning</span></div>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">Stable <code>v1</code> (<code>1.0.0</code>) OpenAPI 3.1.0 schema; new fields are added backward-compatibly.</p>
                  </div>
                  <div class="card" style="padding:0.95rem;">
                    <div class="card-meta"><span class="badge">Status Codes</span></div>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;"><code>200 OK</code> for valid JSON, <code>404</code> for unknown paths; Live Tester reports network errors as <code>Connection error</code>.</p>
                  </div>
                </div>
              </div>

              ${renderMultiLangExplorer({
                title: 'Code Examples in 14 Top Languages (Web, Mobile iOS/Android & Desktop)',
                subtitle: 'Select a language to view VS Code-style highlighted code and copy with one click',
                copyLabel: 'Copy Code',
                copyMsg: 'Code example copied to clipboard.',
                copyErr: 'Could not copy code.',
                examples: buildMultiLangExamples('https://joycemeyer-en.github.io'),
              })}

              ${renderMcpBlock('cURL - Examples for All API Endpoints', 'meta · daily · devotionals · posts · videos · search · resources · shortlinks · bible', 'code', buildMultiEndpointCurlExamples('https://joycemeyer-en.github.io'), 'bash')}

              <div class="prose-card" style="margin-bottom:1.5rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">Fetching Multiple Items or Multiple Endpoints in Parallel</h2>
                <div class="cards-grid" style="grid-template-columns:1fr;margin-bottom:1rem;">
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">Slice &amp; Filter</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Multiple items from one endpoint</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>jq / Python / Go:</strong> Use <code>[:5]</code> or <code>[]</code> instead of <code>[0]</code>.</li>
                      <li><strong>JS / Mobile / Rust / C#:</strong> <code>slice(0, 5)</code>, <code>take(5)</code>, or <code>first(5)</code>.</li>
                    </ul>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">Parallel Requests</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Multiple endpoints across all 14 languages</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Web &amp; Scripts:</strong> <code>curl ... | jq -s</code>, <code>Promise.all</code>, or <code>ThreadPoolExecutor</code>.</li>
                      <li><strong>Mobile &amp; Backend:</strong> <code>async let</code>, <code>Future.wait</code>, <code>tokio::join!</code>, or <code>Task.WhenAll</code>.</li>
                    </ul>
                  </div>
                </div>
                <div style="overflow-x:auto;">
                  <table class="api-endpoint-table">
                    <thead>
                      <tr>
                        <th>Language</th>
                        <th>Multiple Items (Slice)</th>
                        <th>Multiple Endpoints in Parallel</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td>cURL + jq</td><td><code>.items[:5]</code> / <code>.items[]</code></td><td><code>curl url1 url2 | jq -s '.'</code></td></tr>
                      <tr><td>JavaScript / TS</td><td><code>items.slice(0, 5)</code></td><td><code>await Promise.all([fetch(u1), fetch(u2)])</code></td></tr>
                      <tr><td>Python 3</td><td><code>data['items'][:5]</code></td><td><code>ThreadPoolExecutor().map(load, urls)</code></td></tr>
                      <tr><td>Swift</td><td><code>items.prefix(5)</code></td><td><code>async let a = ...; async let b = ...</code></td></tr>
                      <tr><td>Kotlin / Java</td><td><code>items.take(5)</code> / <code>subList(0, 5)</code></td><td><code>async { ... }.await()</code> / <code>CompletableFuture.allOf(...)</code></td></tr>
                      <tr><td>Dart</td><td><code>items.take(5).toList()</code></td><td><code>await Future.wait([get(u1), get(u2)])</code></td></tr>
                      <tr><td>Rust</td><td><code>items.iter().take(5)</code></td><td><code>tokio::join!(get(u1), get(u2))</code></td></tr>
                      <tr><td>Go</td><td><code>items[:5]</code></td><td><code>sync.WaitGroup</code> + goroutines</td></tr>
                      <tr><td>C#</td><td><code>items.EnumerateArray().Take(5)</code></td><td><code>await Task.WhenAll(t1, t2)</code></td></tr>
                      <tr><td>PHP / Ruby / C++</td><td><code>array_slice($a,0,5)</code> / <code>first(5)</code> / <code>std::min</code></td><td><code>curl_multi_exec</code> / <code>Threads</code> / <code>std::async</code></td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              ${renderMcpBlock('Batch & Parallel - Multiple Endpoints & Slices in cURL', 'meta + daily + shortlinks[:5]', 'code', '# Fetch multiple endpoints and slice items in parallel\ncurl -s \\\n  "https://joycemeyer-en.github.io/api/v1/meta.json" \\\n  "https://joycemeyer-en.github.io/api/v1/daily.json" \\\n  "https://joycemeyer-en.github.io/api/v1/shortlinks.json" \\\n| jq -s \'{counts: .[0].counts, today: .[1].verses._fallback.displayLocal, links: .[2].items[:5]}\'', 'bash')}

              <div class="prose-card" style="margin-bottom:1.5rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">Client Best Practices (Search, Daily Verse &amp; Caching)</h2>
                <div class="cards-grid" style="grid-template-columns:1fr;">
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">search-index.json</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Client-side Search &amp; Filtering</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Fetch once:</strong> Load and cache <code>search-index.json</code> locally.</li>
                      <li><strong>Endpoint support:</strong> Date range (<code>from</code>–<code>to</code>) + <code>limit</code>/<code>offset</code> apply to <code>search-index.json</code>, <code>devotionals.json</code>, <code>posts.json</code>, <code>videos.json</code>; <code>limit</code>/<code>offset</code> only for <code>shortlinks.json</code>, <code>categories.json</code>, <code>bible/books.json</code>.</li>
                    </ul>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">daily.json · ETag</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Today’s Date (_fallback) &amp; Caching</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Avoid <code>null</code>:</strong> Always read <code>verses[today] ?? verses._fallback</code>.</li>
                      <li><strong>Client cache:</strong> Cache large payloads via <code>localStorage</code> or <code>ETag</code>.</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div class="notice-box notice-box-warning">
                <strong>API Terms of Use &amp; Copyright:</strong>
                This read-only API is free for non-commercial projects with attribution to the original sources (<bdi dir="ltr">Joyce Meyer Ministries</bdi> and Bible publishers). No unlicensed full scripture text is served, and videos include only official YouTube metadata.
              </div>
            </div>
          </section>
        `,
      })
    );

    // 8. STATIC INFO & LEGAL PAGES (1:1 Parity with FA)
    const staticPages = [
      {
        route: '/about-joyce-meyer/',
        nav: 'about-jm',
        title: 'About Joyce Meyer',
        body: `
          <div class="about-jm-hero">
            <figure class="about-jm-portrait" style="margin:0;">
              <img src="${withBase(basePath, '/assets/images/joyce-meyer-editorial.jpg')}" alt="Joyce Meyer studying the Bible" width="1152" height="864" loading="eager">
            </figure>
            <div>
              <span class="badge badge-accent">${renderIcon('user', 14)} Bible Teacher &amp; Bestselling Author</span>
              <h1 style="margin:0.6rem 0 0.75rem;font-size:clamp(1.45rem,2.6vw,1.95rem);line-height:1.35;">About Joyce Meyer</h1>
              <p style="margin:0;color:var(--text-secondary);">
                Joyce Meyer (born June 4, 1943, in St. Louis, Missouri) is one of the world's leading practical Bible teachers and a New York Times bestselling author. Her clear, practical teachings help people apply biblical principles to everyday life challenges.
              </p>
            </div>
          </div>

          <h2>Life Story &amp; Ministry</h2>
          <p>
            Having overcome a very difficult childhood, Joyce Meyer experienced deep inner healing and freedom through faith in Jesus Christ. That transformation became the heart of her message: your past does not determine your future in God.
          </p>
          <p>
            In 1985 she founded <strong>Joyce Meyer Ministries</strong>. Today her broadcasts, daily devotionals, and books reach millions worldwide via <a href="${escapeHtml(siteConfig.officialSiteUrl)}" target="_blank" rel="noopener noreferrer">joycemeyer.org</a> and <a href="${escapeHtml(siteConfig.youtubeChannelUrl)}" target="_blank" rel="noopener noreferrer">@joycemeyer</a>.
          </p>

          <div class="info-pillars-grid">
            <div class="pillar-card">
              <h3>${renderIcon('video', 18)} Enjoying Everyday Life</h3>
              <p style="margin:0;font-size:0.88rem;color:var(--text-secondary);">
                Her international television and online program featuring <span data-live-stat="videos">${videos.length}</span> indexed YouTube teachings, daily devotionals, and Shorts on faith, peace, and purpose.
              </p>
            </div>
            <div class="pillar-card">
              <h3>${renderIcon('heart', 18)} Hand of Hope</h3>
              <p style="margin:0;font-size:0.88rem;color:var(--text-secondary);">
                The humanitarian missions arm of Joyce Meyer Ministries providing food, clean water, medical care, and disaster relief around the world.
              </p>
            </div>
            <div class="pillar-card">
              <h3>${renderIcon('devotional', 18)} Books &amp; Daily Devotionals</h3>
              <p style="margin:0;font-size:0.88rem;color:var(--text-secondary);">
                <span data-live-stat="en-books">${(resourcesData.ebooks || []).length}</span> books in the official <bdi dir="ltr">joycemeyer.org/Shop</bdi> catalog - including the bestseller <em>Battlefield of the Mind</em> - translated into dozens of languages worldwide.
              </p>
            </div>
          </div>

          <h2>Core Themes of Joyce Meyer's Teaching</h2>
          <ul>
            <li><strong>Renewing the Mind:</strong> Overcoming worry, discouragement, and negative thought patterns with God's Word.</li>
            <li><strong>Forgiveness &amp; Inner Healing:</strong> Finding freedom from bitterness, shame, and past wounds through God's grace.</li>
            <li><strong>Identity in Christ:</strong> Discovering your true worth in God's eyes and building healthy confidence.</li>
            <li><strong>Practical Faith for Everyday Life:</strong> Prayer, gratitude, self-control, and healthy relationships in marriage, family, and work.</li>
          </ul>

          <h2>Official English Channels</h2>
          <div class="social-icon-row" role="group" aria-label="Official English Channels">
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.officialSiteUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Official English Website" title="joycemeyer.org">${renderIcon('globe', 20)}</a>
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.facebookUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook Joyce Meyer Ministries" title="Facebook">${renderIcon('facebook', 20)}</a>
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.xUrl)}" target="_blank" rel="noopener noreferrer" aria-label="X (Twitter) @JoyceMeyer" title="X">${renderIcon('x', 20)}</a>
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.instagramUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram @joycemeyerministries" title="Instagram">${renderIcon('instagram', 20)}</a>
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.youtubeChannelUrl)}" target="_blank" rel="noopener noreferrer" aria-label="YouTube @joycemeyer" title="YouTube">${renderIcon('video', 20)}</a>
          </div>

          <div class="notice-box notice-box-warning" style="margin-top:1.5rem;">
            <strong>Transparency &amp; Independence Notice:</strong> This website is an independent, non-commercial archive project and is not officially affiliated with <bdi dir="ltr">Joyce Meyer Ministries</bdi>.
          </div>
        `,
      },
      {
        route: '/about/',
        nav: '',
        title: 'About This Website',
        body: `
          <h1>About <bdi dir="ltr" style="display:inline-block;white-space:nowrap;">joycemeyer-en.github.io</bdi></h1>
          <p>This website is a fast, fully automated static web platform hosted on <bdi dir="ltr">GitHub Pages</bdi> that organizes English daily devotionals, study articles, YouTube videos, and scripture references into a clean, searchable archive.</p>
          <div class="info-pillars-grid">
            <div class="pillar-card">
              <h3>${renderIcon('sparkles', 18)} Automated Sync</h3>
              <p style="margin:0;font-size:0.88rem;color:var(--text-secondary);">Content is automatically synchronized, sanitized, and categorized from official English sources (<bdi dir="ltr">joycemeyer.org</bdi> &amp; <bdi dir="ltr">@joycemeyer</bdi>).</p>
            </div>
            <div class="pillar-card">
              <h3>${renderIcon('bible', 18)} Scripture &amp; Smart Search</h3>
              <p style="margin:0;font-size:0.88rem;color:var(--text-secondary);">Indexes all 66 books of the Bible with direct <bdi dir="ltr">Bible.com</bdi> links and fast client-side full-text search.</p>
            </div>
            <div class="pillar-card">
              <h3>${renderIcon('shield', 18)} Privacy &amp; Transparency</h3>
              <p style="margin:0;font-size:0.88rem;color:var(--text-secondary);">Zero ads, zero user tracking, no admin dashboard, and a two-click privacy wall for embedded YouTube videos.</p>
            </div>
          </div>
          <p>Currently, this archive includes <strong data-live-stat="devotionals">${devotionals.length}</strong> daily devotionals, <strong data-live-stat="posts">${posts.length}</strong> study articles, and <strong data-live-stat="videos">${videos.length}</strong> YouTube videos and Shorts (<strong data-live-stat="total">${allContents.length}</strong> total items).</p>
          <h2>Official Channels &amp; Sources</h2>
          <div class="social-icon-row" role="group" aria-label="Official Channels">
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.officialSiteUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Official Website joycemeyer.org" title="joycemeyer.org">${renderIcon('globe', 20)}</a>
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.facebookUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">${renderIcon('facebook', 20)}</a>
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.xUrl)}" target="_blank" rel="noopener noreferrer" aria-label="X (Twitter)" title="X">${renderIcon('x', 20)}</a>
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.instagramUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">${renderIcon('instagram', 20)}</a>
            <a class="social-icon-btn" href="${escapeHtml(siteConfig.youtubeChannelUrl)}" target="_blank" rel="noopener noreferrer" aria-label="YouTube @joycemeyer" title="YouTube">${renderIcon('video', 20)}</a>
          </div>
        `,
      },
      {
        route: '/copyright/',
        nav: '',
        title: 'Copyright & Licenses',
        body: `
          <h1>Copyright, Sources &amp; Licenses</h1>
          <div class="notice-box notice-box-warning" style="margin-bottom:1.25rem;">
            <strong>Independence Notice:</strong> This website is an independent, non-commercial project and has no official affiliation with <bdi dir="ltr">Joyce Meyer Ministries</bdi>.
          </div>
          <h2>1. Website Platform &amp; Source Code</h2>
          <p>Code, technical architecture, and design belong to the open-source project <bdi dir="ltr">joycemeyer-en.github.io</bdi>. Build-time text quality checks are supported by the open-source <a href="https://github.com/languagetool-org/languagetool" target="_blank" rel="noopener noreferrer"><bdi dir="ltr">LanguageTool</bdi></a> project (LGPL-2.1).</p>
          <h2>2. Joyce Meyer Content</h2>
          <p>All intellectual property rights to original devotionals, articles, and teachings belong to <strong>Joyce Meyer Ministries</strong> (<bdi dir="ltr">joycemeyer.org</bdi>). Every item links directly to its original source.</p>
          <h2>3. YouTube Videos</h2>
          <p>No videos are downloaded or re-hosted. All videos play exclusively via the official YouTube embed player (<bdi dir="ltr">youtube-nocookie.com</bdi>) after user consent.</p>
          <h2>4. English Bible Translations</h2>
          <div class="info-pillars-grid">
            ${translations
              .map(
                (t) => `
              <div class="pillar-card">
                <h3 style="justify-content:space-between;">
                  <span>${escapeHtml(t.name_local)}</span>
                  <span class="badge">${escapeHtml(t.code)}</span>
                </h3>
                <p style="margin:0 0 0.45rem;font-size:0.84rem;color:var(--text-secondary);"><strong>Publisher:</strong> ${escapeHtml(t.publisher)}</p>
                <p style="margin:0 0 0.45rem;font-size:0.82rem;color:var(--text-secondary);">${escapeHtml(t.copyright_text_local || '')}</p>
                <p style="margin:0;font-size:0.76rem;color:var(--text-muted);">${escapeHtml(t.required_copyright_text || '')}</p>
              </div>
            `
              )
              .join('')}
          </div>
          <h2>5. Legal &amp; Takedown Inquiries</h2>
          <p>For any copyright questions or content removal requests, please reach out via the <a href="${withBase(basePath, '/contact/')}">Contact</a> page.</p>
        `,
      },
      {
        route: '/privacy/',
        nav: '',
        title: 'Privacy Policy',
        body: `
          <h1>Privacy Policy</h1>
          <p>This website is built with Privacy by Design - with no admin panel, user accounts, or advertising trackers:</p>
          <ul>
            <li><strong>Static Hosting (GitHub Pages):</strong> All pages are served statically with no server-side user database.</li>
            <li>
              <strong>Two-Click YouTube Privacy Wall:</strong>
              To prevent unwanted IP address transmission or third-party cookies by YouTube/Google, no video player loads automatically on page open. The privacy-enhanced player (<bdi dir="ltr">youtube-nocookie.com</bdi>) loads only when you click <strong>"Consent &amp; Load Video"</strong> or enable External Media in Cookie Settings.
            </li>
            <li><strong>Self-Hosted Local Font (<bdi dir="ltr">Inter-Variable.woff2</bdi>):</strong> Fonts are hosted locally on this domain - zero requests are sent to Google Fonts.</li>
            <li><strong>Browser Storage (<bdi dir="ltr">localStorage</bdi>):</strong> Your cookie consent state (necessary) and optional theme/Bible translation preferences are stored solely in your own browser.</li>
            <li><strong>Bible.com Links:</strong> Scripture links point directly to <bdi dir="ltr">Bible.com</bdi>; no data is transmitted before you click.</li>
          </ul>
          <p style="margin-top:1.25rem;"><a class="btn btn-primary btn-sm" href="${withBase(basePath, '/cookies/')}">${renderIcon('shield', 14)} Manage Cookie Settings</a></p>
        `,
      },
      {
        route: '/cookies/',
        nav: '',
        title: 'Cookie Settings',
        body: `
          <h1>Cookie &amp; Privacy Preferences</h1>
          <p>You can update your functional preferences and external media consent at any time.</p>
          <div id="cookie-page-form" class="cookie-options-panel" style="border:0;margin-top:1rem;">
            <label class="cookie-option-row is-disabled">
              <span><strong>Necessary (always active)</strong><br><small>Stores your current privacy consent status.</small></span>
              <input type="checkbox" class="toggle-switch" role="switch" checked disabled>
            </label>
            <label class="cookie-option-row">
              <span><strong>Functional</strong><br><small>Saves Light/Dark theme and your preferred Bible translation.</small></span>
              <input type="checkbox" class="toggle-switch" role="switch" data-consent-toggle="functional">
            </label>
            <label class="cookie-option-row is-disabled">
              <span><strong>Analytics (disabled)</strong><br><small>No tracking services are currently active.</small></span>
              <input type="checkbox" class="toggle-switch" role="switch" data-consent-toggle="analytics" disabled>
            </label>
            <label class="cookie-option-row">
              <span><strong>External Media (YouTube)</strong><br><small>Allows loading the official YouTube player directly.</small></span>
              <input type="checkbox" class="toggle-switch" role="switch" data-consent-toggle="external_media">
            </label>
            <div class="cookie-actions">
              <button type="button" class="btn btn-primary btn-sm" data-cookie-action="accept-all">Accept All</button>
              <button type="button" class="btn btn-secondary btn-sm" data-cookie-action="save-custom">Save Preferences</button>
              <button type="button" class="btn btn-secondary btn-sm" data-cookie-action="reject-optional">Reject Optional</button>
            </div>
          </div>
        `,
      },
      {
        route: '/imprint/',
        nav: '',
        title: 'Imprint & Legal Information',
        body: `
          <h1>Imprint &amp; Legal Information</h1>
          <p><bdi dir="ltr">joycemeyer-en.github.io</bdi> is a non-commercial, independent English archive project served statically via <bdi dir="ltr">GitHub Pages</bdi>.</p>
          <h2>Data Sources &amp; Independence</h2>
          <ul>
            <li>All devotionals, articles, and videos are automatically synchronized from official English sources (<bdi dir="ltr">joycemeyer.org</bdi> and <bdi dir="ltr">@joycemeyer</bdi>).</li>
            <li>This website has no official affiliation with <bdi dir="ltr">Joyce Meyer Ministries</bdi>, YouTube, or Bible publishers.</li>
          </ul>
          <h2>External Links Liability</h2>
          <p>Pages on this site contain links to external resources (<bdi dir="ltr">joycemeyer.org</bdi>, <bdi dir="ltr">youtube.com</bdi>, <bdi dir="ltr">bible.com</bdi>). Responsibility for external content lies solely with their respective providers.</p>
          <p>For technical or legal inquiries, please use the <a href="${withBase(basePath, '/contact/')}">Contact</a> page.</p>
        `,
      },
      {
        route: '/contact/',
        nav: '',
        title: 'Contact & About the Creator',
        body: `
          <h1>Contact &amp; About the Creator</h1>

          <div class="notice-box" style="margin-bottom:1.5rem;">
            <h2 style="margin:0 0 0.5rem;font-size:1.1rem;color:var(--text-primary);">About Me &amp; Why I Built This Website</h2>
            <p style="margin:0 0 0.65rem;">
              I am <strong>Amir Argani</strong>, a Software Engineer and Data Science &amp; AI specialist based in Germany. My passion for building automated, clean, and reliable systems inspired me to design this platform as a completely independent, non-commercial project.
            </p>
            <p style="margin:0 0 0.85rem;">
              <strong>My goal with this website</strong> is to make English daily devotionals, teachings, videos, and scripture references accessible in a modern, fast, ad-free, and privacy-respecting environment.
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:0.6rem;">
              <a class="btn btn-primary btn-sm" href="https://linkedin.com/in/amir-argani" target="_blank" rel="noopener noreferrer">${renderIcon('linkedin', 15)} Connect on LinkedIn</a>
              <a class="btn btn-secondary btn-sm" href="https://github.com/amirargani" target="_blank" rel="noopener noreferrer">${renderIcon('github', 15)} GitHub</a>
              <a class="btn btn-secondary btn-sm" href="https://amirargani.github.io/" target="_blank" rel="noopener noreferrer">${renderIcon('globe', 15)} Personal Website (<bdi dir="ltr">amirargani.github.io</bdi>)</a>
            </div>
          </div>

          <p>For suggestions, bug reports, or copyright and takedown inquiries, please use the channels below:</p>
          <div class="info-pillars-grid">
            <div class="pillar-card">
              <h3>${renderIcon('code', 18)} Website GitHub</h3>
              <p style="margin:0 0 0.75rem;font-size:0.88rem;color:var(--text-secondary);">Submit bug reports, feature suggestions, or legal notices through the public website repository.</p>
              <a class="btn btn-primary btn-sm" href="${escapeHtml(siteConfig.websiteRepo)}/issues" target="_blank" rel="noopener noreferrer">Open Issue on GitHub ${renderIcon('external', 13)}</a>
            </div>
            <div class="pillar-card">
              <h3>${renderIcon('shield', 18)} Official Ministry</h3>
              <p style="margin:0 0 0.75rem;font-size:0.88rem;color:var(--text-secondary);">To contact Joyce Meyer Ministries directly, please visit their official website.</p>
              <a class="btn btn-secondary btn-sm" href="${escapeHtml(siteConfig.officialSiteUrl)}" target="_blank" rel="noopener noreferrer">Official English Website ${renderIcon('external', 13)}</a>
            </div>
          </div>
        `,
      },
    ];

    for (const p of staticPages) {
      writePage(
        p.route,
        renderLayout({
          siteConfig,
          title: p.title,
          canonicalPath: p.route,
          activeNav: p.nav,
          bodyHtml: `<section class="section"><div class="container prose-container"><article class="prose-card prose-body text-justify">${p.body}</article></div></section>`,
        })
      );
    }

    // 9. 404, SITEMAP, ROBOTS, .nojekyll
    writePage(
      '/404.html',
      renderLayout({
        siteConfig,
        title: 'Page Not Found (404)',
        canonicalPath: '/404.html',
        robots: 'noindex, nofollow',
        bodyHtml: `
          <section class="section">
            <div class="container prose-container">
              <div class="empty-state error-404-state">
                <h1 class="error-404-title">404 - Page Not Found</h1>
                <p class="error-404-desc">The requested address may have moved or no longer exists.</p>
                <div class="error-404-actions">
                  <a class="btn btn-primary" href="${withBase(basePath, '/')}">${renderIcon('home', 15)} Back to Home</a>
                  <a class="btn btn-secondary" href="${withBase(basePath, '/search/')}">${renderIcon('search', 15)} Search Website</a>
                </div>
              </div>
            </div>
          </section>
        `,
      })
    );

    const baseRoot = siteConfig.siteUrl.replace(/\/+$/, '');
    const mcpManifest = {
      name: 'joycemeyer-mcp',
      version: '1.0.0',
      language: 'en',
      siteUrl: baseRoot,
      apiBaseUrl: `${baseRoot}/api/v1`,
      transports: ['stdio', 'streamable-http'],
      tools: [
        { name: 'search_content', description: 'Search devotionals, articles, and videos across EN' },
        { name: 'get_daily_verse_and_inspiration', description: 'Get Verse of the Day & Daily Inspiration' },
        { name: 'get_latest_items', description: 'List latest devotionals, articles, or videos' },
        { name: 'get_resources', description: 'List official books, audiobooks, study guides, and Shop categories' },
        { name: 'lookup_shortlink', description: 'Resolve /s/<code>/ ShortLink metadata' },
        { name: 'list_bible_books', description: 'List all 66 Bible books with Bible.com links' },
        { name: 'get_archive_stats', description: 'Get archive statistics (devotionals, posts, videos, categories)' },
        { name: 'list_categories_and_filter', description: 'List all categories with counts and filter content by category' },
        { name: 'get_share_and_qr_links', description: 'Generate social share links (Telegram/WhatsApp/X/...) and QR PNG URL' },
      ],
    };
    writeJson('/mcp/manifest.json', mcpManifest);

    const mcpToolParams = {
      search_content: 'query?, type?, preset?, from?, to?, compare?, limit? (1–500), offset? (0+)',
      get_daily_verse_and_inspiration: 'date? (YYYY-MM-DD, Europe/Berlin)',
      get_latest_items: 'kind, limit? (1–500), offset? (0+)',
      get_resources: 'category?',
      lookup_shortlink: 'code',
      list_bible_books: '—',
      get_archive_stats: '—',
      list_categories_and_filter: 'category?, limit? (1–500), offset? (0+)',
      get_share_and_qr_links: 'input',
    };
    const mcpStdioConfig = JSON.stringify(
      { mcpServers: { 'joycemeyer-en': { command: 'node', args: ['/path/to/joycemeyer-en.github.io/mcp/src/transports/stdio.mjs'] } } },
      null,
      2
    );
    const mcpVsCodeConfig = JSON.stringify(
      { servers: { 'joycemeyer-en': { command: 'node', args: ['/path/to/joycemeyer-en.github.io/mcp/src/transports/stdio.mjs'] } } },
      null,
      2
    );
    const mcpCodexConfig = `[mcp_servers.joycemeyer-en]\ncommand = "node"\nargs = ["/path/to/joycemeyer-en.github.io/mcp/src/transports/stdio.mjs"]`;
    const mcpOpenCodeConfig = JSON.stringify(
      {
        $schema: 'https://opencode.ai/config.json',
        mcp: {
          'joycemeyer-en': {
            type: 'local',
            command: ['node', '/path/to/joycemeyer-en.github.io/mcp/src/transports/stdio.mjs'],
            enabled: true,
          },
        },
      },
      null,
      2
    );

    const mcpClients = [
      { name: 'Google Antigravity', file: '~/.gemini/config/mcp_config.json', icon: 'antigravity', transport: 'stdio / HTTP' },
      { name: 'Claude Code', file: '.mcp.json / ~/.claude.json', icon: 'claude', transport: 'stdio / HTTP' },
      { name: 'VS Code & Copilot', file: '.vscode/mcp.json', icon: 'vscode', transport: 'stdio / HTTP' },
      { name: 'Cursor', file: '.cursor/mcp.json', icon: 'cursor', transport: 'stdio / HTTP' },
      { name: 'Gemini CLI', file: '.gemini/settings.json', icon: 'gemini', transport: 'stdio / HTTP' },
      { name: 'OpenAI Codex CLI', file: '.codex/config.toml', icon: 'openai', transport: 'stdio / HTTP' },
      { name: 'OpenCode', file: 'opencode.json / ~/.config/opencode/opencode.json', icon: 'opencode', transport: 'stdio / HTTP' },
      { name: 'T3 Code', file: '~/.t3/userdata/settings.json', icon: 't3code', transport: 'stdio / HTTP' },
      { name: 'ChatGPT & Claude Web', file: 'Remote Connectors', icons: ['openai', 'claude'], transport: 'Streamable HTTP' },
    ];
    function renderMcpBlock(title, fileLabel, icons, codeText, lang = 'json') {
      const iconList = Array.isArray(icons) ? icons : [icons];
      const copyText =
        lang === 'bash'
          ? String(codeText)
              .split('\n')
              .filter((line) => !line.trimStart().startsWith('#'))
              .join('\n')
              .replace(/\n{3,}/g, '\n\n')
              .trim()
          : codeText;
      return `
      <div class="api-console" style="margin-bottom:1.25rem;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;">
          <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
            <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
              ${iconList.map((ic) => `<span class="cat-icon-box">${renderIcon(ic, 18)}</span>`).join('')}
            </div>
            <div>
              <strong style="display:block;font-size:0.98rem;">${escapeHtml(title)}</strong>
              <code style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(fileLabel)}</code>
            </div>
          </div>
        </div>
        <div class="code-block-wrap" dir="ltr">
          <button type="button" class="code-copy-btn" data-copy-shortlink="${escapeHtml(copyText)}" data-copy-message="Configuration copied to clipboard." data-copy-error="Could not copy configuration." aria-label="Copy" title="Copy">${renderIcon('copy', 15)}</button>
          <pre class="api-output-pre"><code>${highlightCode(codeText, lang)}</code></pre>
        </div>
      </div>
    `;
    };

    writePage(
      '/mcp/',
      renderLayout({
        siteConfig,
        title: 'MCP Integration (Model Context Protocol)',
        description: 'Setup guide and static discovery manifest for AI agents via the Model Context Protocol.',
        canonicalPath: '/mcp/',
        bodyHtml: `
          <section class="section">
            <div class="container">
              ${renderDevPortalNav('mcp', 'MCP')}
              <div class="section-header">
                <div>
                  <span class="badge">MCP · Model Context Protocol</span>
                  <h1 class="section-title" style="margin-top:0.5rem;">Connect AI Agents via MCP</h1>
                  <p class="section-subtitle">Ready-to-use configurations for Antigravity, Claude Code, VS Code / Copilot, Cursor, Gemini CLI, and Codex CLI</p>
                </div>
              </div>

              <div class="categories-grid" style="margin-bottom:1.75rem;">
                ${mcpClients.map((c) => `
                  <div class="card">
                    <div class="card-meta" style="justify-content:space-between;">
                      ${c.icons ? `<div style="display:flex;gap:0.4rem;">${c.icons.map((ic) => `<span class="cat-icon-box">${renderIcon(ic, 18)}</span>`).join('')}</div>` : `<span class="cat-icon-box">${renderIcon(c.icon, 19)}</span>`}
                      <span class="badge">${escapeHtml(c.transport)}</span>
                    </div>
                    <h2 class="card-title" style="font-size:1rem;">${escapeHtml(c.name)}</h2>
                    <p class="card-excerpt" style="font-size:0.82rem;"><code>${escapeHtml(c.file)}</code></p>
                  </div>
                `).join('')}
              </div>

              <div class="prose-card" style="margin-bottom:1.75rem;overflow-x:auto;">
                <h2 style="margin:0 0 1rem;font-size:1.15rem;">Available MCP Tools</h2>
                <table class="api-endpoint-table">
                  <thead><tr><th>Tool</th><th>Parameters</th><th>Description</th></tr></thead>
                  <tbody>
                    ${mcpManifest.tools.map((t) => `<tr><td><code>${escapeHtml(t.name)}</code></td><td><code>${escapeHtml(mcpToolParams[t.name] || '—')}</code></td><td>${escapeHtml(t.description)}</td></tr>`).join('')}
                  </tbody>
                </table>
                <div class="cards-grid" style="grid-template-columns:1fr;margin-top:1rem;">
                  <div class="card" style="padding:0.95rem;">
                    <div class="card-meta"><span class="badge">Date &amp; Compare</span></div>
                    <p class="card-excerpt" style="font-size:0.84rem;margin:0;"><code>search_content</code> accepts <code>from</code>/<code>to</code> (<code>YYYY-MM-DD</code>), presets (<code>today</code>, <code>last7</code>, <code>last30</code>, …) &amp; <code>compare</code> (<code>none</code> | <code>prev</code> | <code>yoy</code>). Daily verse default: <code>Europe/Berlin</code>.</p>
                  </div>
                  <div class="card" style="padding:0.95rem;">
                    <div class="card-meta"><span class="badge">Limit (1–500) &amp; Offset</span></div>
                    <p class="card-excerpt" style="font-size:0.84rem;margin:0;"><code>search_content</code>, <code>get_latest_items</code> &amp; <code>list_categories_and_filter</code> support <code>limit</code> (<code>1–500</code>) &amp; <code>offset</code> (<code>0+</code>), as does REST <code>GET /api/v1/search</code> (<a href="${withBase(basePath, '/docs/#date-limit-offset')}">Docs</a>).</p>
                  </div>
                  <div class="card" style="padding:0.95rem;">
                    <div class="card-meta"><span class="badge">Protocol &amp; Scope</span></div>
                    <p class="card-excerpt" style="font-size:0.84rem;margin:0;">Implements <strong>9 read-only Tools</strong> with Zod validation (no MCP Resources or Prompts). Built on <code>@modelcontextprotocol/sdk</code> using <code>stdio</code> and stateless <code>Streamable HTTP</code>.</p>
                  </div>
                  <div class="card" style="padding:0.95rem;">
                    <div class="card-meta"><span class="badge">Security &amp; Errors</span></div>
                    <p class="card-excerpt" style="font-size:0.84rem;margin:0;">Optional <code>MCP_BEARER_TOKEN</code> for HTTP (<code>401 Unauthorized</code> on mismatch). Invalid tool args return <code>isError: true</code>; never log to <code>stdout</code> in <code>stdio</code> mode.</p>
                  </div>
                </div>
              </div>

              ${renderMcpBlock('Antigravity · Claude Code · Cursor · Gemini CLI · T3 Code', 'mcp_config.json / .mcp.json / .cursor/mcp.json / .gemini/settings.json / settings.json', ['antigravity', 'claude', 'cursor', 'gemini', 't3code'], mcpStdioConfig)}
              ${renderMcpBlock('VS Code & GitHub Copilot', '.vscode/mcp.json', 'vscode', mcpVsCodeConfig)}
              ${renderMcpBlock('OpenCode (opencode.ai)', 'opencode.json / ~/.config/opencode/opencode.json', 'opencode', mcpOpenCodeConfig)}
              ${renderMcpBlock('OpenAI Codex CLI', '.codex/config.toml', 'openai', mcpCodexConfig, 'toml')}
              ${renderMcpBlock('MCP Quickstart - Clone, Install & Local Test', 'cd mcp && npm install && npm test', ['antigravity', 'claude', 'cursor', 'gemini'], '# Clone repository, install MCP dependencies, run tests, and start server\ngit clone https://github.com/joycemeyer-en/joycemeyer-en.github.io.git\ncd joycemeyer-en.github.io/mcp\nnpm install\nnpm test\nnpm start', 'bash')}
              ${renderMcpBlock('Streamable HTTP - Remote Host for ChatGPT / Claude Web', 'mcp/src/transports/http.mjs', 'openai', 'PORT=8787 MCP_BEARER_TOKEN="your-secret-token" npm --prefix mcp run start:http\n\n# Endpoint: http://127.0.0.1:8787/mcp\n# Header:   Authorization: Bearer your-secret-token', 'bash')}

              <div class="notice-box" style="margin-bottom:1.25rem;">
                <strong>Sample AI Prompt:</strong> “Use <code>get_daily_verse_and_inspiration</code> to get today’s English Verse of the Day and call <code>search_content</code> to find three teachings about peace.”
              </div>

              <div class="prose-card" style="margin-bottom:1.25rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.1rem;">macOS, Linux &amp; Windows Notes</h2>
                <div class="cards-grid" style="grid-template-columns:1fr;">
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">macOS &amp; Linux</span></div>
                    <h3 class="card-title" style="font-size:0.98rem;margin-bottom:0.45rem;">Terminal (<code>bash / zsh</code>)</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.35rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Home folder:</strong> <code>~/</code> maps to <code>/Users/&lt;Name&gt;/</code> (macOS) or <code>/home/&lt;Name&gt;/</code> (Linux).</li>
                      <li><strong>Path in <code>args</code>:</strong> <code>"/Users/&lt;Name&gt;/.../mcp/src/transports/stdio.mjs"</code></li>
                      <li><strong>HTTP start:</strong> Works directly with <code>PORT=8787 MCP_BEARER_TOKEN="..."</code>.</li>
                    </ul>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">Windows · PowerShell</span></div>
                    <h3 class="card-title" style="font-size:0.98rem;margin-bottom:0.45rem;">Windows (<code>PowerShell</code>)</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.35rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Home folder:</strong> <code>~/</code> maps to <code>C:\\Users\\&lt;Name&gt;\\</code> (<code>%USERPROFILE%\\</code>).</li>
                      <li><strong>Path in <code>args</code>:</strong> Use forward slashes: <code>"C:/Users/&lt;Name&gt;/.../stdio.mjs"</code></li>
                      <li><strong>HTTP start:</strong> In PowerShell use <code>$env:PORT</code> and <code>$env:MCP_BEARER_TOKEN</code> (see block below).</li>
                    </ul>
                  </div>
                </div>
              </div>
              ${renderMcpBlock('Windows PowerShell · Streamable HTTP', 'mcp/src/transports/http.mjs', 'windows', '# Start MCP Streamable HTTP server in Windows PowerShell\n$env:PORT="8787"; $env:MCP_BEARER_TOKEN="your-secret-token"; npm --prefix mcp run start:http', 'bash')}

              <div class="notice-box notice-box-warning">
                <strong>GitHub Pages Note:</strong>
                <code>*.github.io</code> statically hosts <code>/api/v1/*.json</code> and <code>/mcp/manifest.json</code>; the executable <code>joycemeyer-en-mcp</code> server runs locally via <code>stdio</code> or on a cloud host via <code>Streamable HTTP</code> (for ChatGPT / Claude Web).
              </div>
            </div>
          </section>
        `,
      })
    );

    const docExamples = buildMultiLangExamples('https://joycemeyer-en.github.io');
    const docMcpHttpExample = `PORT=8787 MCP_BEARER_TOKEN="your-secret-token" npm --prefix mcp run start:http\n\n# Endpoint: http://127.0.0.1:8787/mcp\n# Header:   Authorization: Bearer your-secret-token`;
    const docMcpToolExample = JSON.stringify(
      {
        tool: 'search_content',
        arguments: {
          query: 'hope',
          type: 'all',
          from: '2026-01-01',
          to: '2026-12-31',
          compare: 'prev',
          limit: 10,
          offset: 0,
        },
      },
      null,
      2
    );

    writePage(
      '/docs/',
      renderLayout({
        siteConfig,
        title: 'API & MCP Documentation - Usage & Examples',
        description: 'Complete documentation and code examples for the static JSON API v1 and joycemeyer-en-mcp server.',
        canonicalPath: '/docs/',
        bodyHtml: `
          <section class="section">
            <div class="container">
              ${renderDevPortalNav('docs', 'Docs')}
              <div class="section-header">
                <div>
                  <span class="badge">Docs · API v1 &amp; MCP</span>
                  <h1 class="section-title" style="margin-top:0.5rem;">API &amp; MCP Documentation</h1>
                  <p class="section-subtitle">Step-by-step guide, code examples across 14 languages (Web, Mobile iOS/Android &amp; Desktop), and AI assistant workflows with joycemeyer-en-mcp</p>
                </div>
              </div>

              <div class="docs-layout" data-docs-portal>
                <aside class="docs-sidebar" aria-label="Documentation Navigation">
                  <div class="docs-search-box">
                    <label class="sr-only" for="docs-search-input">Search documentation</label>
                    <input id="docs-search-input" type="search" placeholder="Search docs..." data-count-label="{n} of {total} chapters">
                    <div id="docs-search-status" class="docs-search-status" aria-live="polite"></div>
                  </div>
                  <nav aria-label="Table of Contents">
                    <ul class="docs-toc-list">
                      <li><a class="docs-toc-link" data-docs-toc-link href="#api-quickstart"><span class="docs-toc-icon">${renderIcon('zap', 15)}</span><span class="docs-toc-text"><span class="docs-toc-title">1. API Quick Start</span><span class="docs-toc-sub">Fast onboarding</span></span></a></li>
                      <li><a class="docs-toc-link" data-docs-toc-link href="#date-limit-offset"><span class="docs-toc-icon">${renderIcon('calendarRange', 15)}</span><span class="docs-toc-text"><span class="docs-toc-title">2. Date, Limit &amp; Offset</span><span class="docs-toc-sub">Range and pagination</span></span></a></li>
                      <li><a class="docs-toc-link" data-docs-toc-link href="#code-examples"><span class="docs-toc-icon">${renderIcon('globe', 15)}</span><span class="docs-toc-text"><span class="docs-toc-title">3. 14 Languages</span><span class="docs-toc-sub">Multilingual support</span></span></a></li>
                      <li><a class="docs-toc-link" data-docs-toc-link href="#batch-parallel"><span class="docs-toc-icon">${renderIcon('batchCards', 15)}</span><span class="docs-toc-text"><span class="docs-toc-title">4. Batch &amp; Parallel</span><span class="docs-toc-sub">Multiple requests</span></span></a></li>
                      <li><a class="docs-toc-link" data-docs-toc-link href="#mcp-usage"><span class="docs-toc-icon">${renderIcon('mcp', 15)}</span><span class="docs-toc-text"><span class="docs-toc-title">5. MCP Server</span><span class="docs-toc-sub">Connections and integration</span></span></a></li>
                      <li><a class="docs-toc-link" data-docs-toc-link href="#schemas-caching"><span class="docs-toc-icon">${renderIcon('database', 15)}</span><span class="docs-toc-text"><span class="docs-toc-title">6. Schemas &amp; Caching</span><span class="docs-toc-sub">Data structure and storage</span></span></a></li>
                      <li><a class="docs-toc-link" data-docs-toc-link href="#mcp-tools-tests"><span class="docs-toc-icon">${renderIcon('flaskConical', 15)}</span><span class="docs-toc-text"><span class="docs-toc-title">7. MCP Tools &amp; Tests</span><span class="docs-toc-sub">Testing and validation</span></span></a></li>
                      <li><a class="docs-toc-link" data-docs-toc-link href="#dev-notes"><span class="docs-toc-icon">${renderIcon('shieldCheck', 15)}</span><span class="docs-toc-text"><span class="docs-toc-title">8. Architecture, Security &amp; FAQ</span><span class="docs-toc-sub">Security and reliability</span></span></a></li>
                    </ul>
                  </nav>
                </aside>
                <div class="docs-main">

              <div id="api-quickstart" data-docs-section data-docs-title="1. Quick Start with REST JSON API v1" class="prose-card" style="margin-bottom:1.75rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">1. Quick Start with REST JSON API v1</h2>
                <div class="api-url-bar" style="margin-bottom:0.85rem;justify-content:space-between;">
                  <div style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
                    <span class="api-method-pill">GET</span>
                    <code>https://joycemeyer-en.github.io/api/v1/</code>
                  </div>
                  <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
                    <span class="badge">Read-Only</span>
                    <span class="badge badge-neutral">No API Key</span>
                    <span class="badge badge-neutral">CORS: *</span>
                  </div>
                </div>
                <div class="cards-grid" style="grid-template-columns:1fr;">
                  <div class="card" style="padding:0.9rem;">
                    <div class="card-meta"><span class="badge">daily.json</span></div>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">Verse of the Day (Bible.com) &amp; Daily Inspiration.</p>
                  </div>
                  <div class="card" style="padding:0.9rem;">
                    <div class="card-meta"><span class="badge">devotionals · posts · videos</span></div>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">All devotionals, articles &amp; official YouTube videos.</p>
                  </div>
                  <div class="card" style="padding:0.9rem;">
                    <div class="card-meta"><span class="badge">search-index.json</span></div>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">Unified index for fast client-side search &amp; filtering.</p>
                  </div>
                  <div class="card" style="padding:0.9rem;">
                    <div class="card-meta"><span class="badge">resources · shortlinks · bible</span></div>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">Books, study guides, ShortLinks &amp; all 66 Bible books.</p>
                  </div>
                </div>
              </div>

              <div id="date-limit-offset" data-docs-section data-docs-title="2. Date, Limit & Offset (Filtering & Pagination)" class="prose-card" style="margin-bottom:1.75rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">2. Date, Limit &amp; Offset (Filtering &amp; Pagination)</h2>
                <div class="cards-grid" style="grid-template-columns:1fr;margin-bottom:1rem;">
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">Date · from / to / preset</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Date Filtering &amp; Compare Mode</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.35rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Format:</strong> ISO date <code>YYYY-MM-DD</code> (e.g., <code>2026-01-01</code> to <code>2026-12-31</code>).</li>
                      <li><strong>11 Presets (MCP &amp; REST):</strong> <code>today</code>, <code>yesterday</code>, <code>last7</code>, <code>last30</code>, <code>last90</code>, <code>lastMonth</code>, <code>lastYear</code>, <code>weekToDate</code>, <code>monthToDate</code>, <code>yearToDate</code>, <code>allTime</code>.</li>
                      <li><strong>Compare (<code>compare</code>):</strong> <code>none</code>, <code>prev</code> (previous period), or <code>yoy</code> (year over year) in <code>/search/</code> UI &amp; MCP <code>search_content</code>.</li>
                      <li><strong>Bounds (<code>meta.json</code>):</strong> <code>dateRange.earliest</code> and <code>dateRange.latest</code> report the available date span.</li>
                    </ul>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">Pagination · limit &amp; offset</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Limit (<code>1–500</code>) &amp; Offset (<code>0+</code>)</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.35rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong><code>limit</code> (1–500):</strong> Maximum number of items returned per request.</li>
                      <li><strong><code>offset</code> (0+):</strong> Number of leading items skipped before slicing.</li>
                      <li><strong>Page formula:</strong> <code>offset = (page - 1) × limit</code> (Page 1: <code>limit=50, offset=0</code>; Page 2: <code>limit=50, offset=50</code>).</li>
                      <li><strong>Static JSON vs. REST:</strong> GitHub Pages serves static JSON files (sliced client-side or via <code>jq</code>); the MCP HTTP server exposes <code>GET /api/v1/search</code> with live URL query parameters.</li>
                    </ul>
                  </div>
                </div>
                <div style="overflow-x:auto;">
                  <table class="api-endpoint-table">
                    <thead>
                      <tr>
                        <th>Surface / Endpoint</th>
                        <th>Date (<code>preset</code>, <code>from</code>, <code>to</code>)</th>
                        <th><code>limit</code> (<code>1–500</code>) &amp; <code>offset</code> (<code>0+</code>)</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td><code>search-index.json</code>, <code>devotionals.json</code>, <code>posts.json</code>, <code>videos.json</code></td><td>Yes</td><td>Yes</td><td>Filterable &amp; pageable in <code>/api/</code> Live Tester and via <code>jq</code> / client code</td></tr>
                      <tr><td><code>shortlinks.json</code>, <code>categories.json</code>, <code>bible/books.json</code></td><td>No</td><td>Yes</td><td>Supports <code>limit</code> &amp; <code>offset</code> slicing only (no date field)</td></tr>
                      <tr><td><code>meta.json</code>, <code>daily.json</code>, <code>resources.json</code>, <code>bible/translations.json</code></td><td>No</td><td>No</td><td>Singleton / metadata objects without list pagination</td></tr>
                      <tr><td>MCP: <code>search_content</code> &amp; <code>GET /api/v1/search</code></td><td>Yes (+ <code>compare</code>)</td><td>Yes</td><td>Server-side filtering &amp; pagination in MCP / HTTP / Vercel / Worker</td></tr>
                      <tr><td>MCP: <code>get_latest_items</code> &amp; <code>list_categories_and_filter</code></td><td>No</td><td>Yes</td><td>Direct slicing via <code>limit</code> &amp; <code>offset</code></td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div id="code-examples" data-docs-section data-docs-title="3. Code Examples in 14 Languages">
              ${renderMultiLangExplorer({
                title: '3. Code Examples in 14 Top Languages (Web, Mobile iOS/Android & Desktop)',
                subtitle: 'Select a language to view VS Code-style highlighted code and copy with one click',
                copyLabel: 'Copy Code',
                copyMsg: 'Code example copied to clipboard.',
                copyErr: 'Could not copy code.',
                examples: docExamples,
              })}
              ${renderMcpBlock('cURL - Examples for All API Endpoints', 'meta · daily · devotionals · posts · videos · search · resources · shortlinks · bible', 'code', buildMultiEndpointCurlExamples('https://joycemeyer-en.github.io'), 'bash')}
              </div>

              <div id="batch-parallel" data-docs-section data-docs-title="4. Batch & Parallel Requests" class="prose-card" style="margin-bottom:1.5rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">Fetching Multiple Items or Multiple Endpoints in Parallel</h2>
                <div class="cards-grid" style="grid-template-columns:1fr;margin-bottom:1rem;">
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">Slice &amp; Filter</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Multiple items from one endpoint</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>jq / Python / Go:</strong> Use <code>[:5]</code> or <code>[]</code> instead of <code>[0]</code>.</li>
                      <li><strong>JS / Mobile / Rust / C#:</strong> <code>slice(0, 5)</code>, <code>take(5)</code>, or <code>first(5)</code>.</li>
                    </ul>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">Parallel Requests</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Multiple endpoints across all 14 languages</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Web &amp; Scripts:</strong> <code>curl ... | jq -s</code>, <code>Promise.all</code>, or <code>ThreadPoolExecutor</code>.</li>
                      <li><strong>Mobile &amp; Backend:</strong> <code>async let</code>, <code>Future.wait</code>, <code>tokio::join!</code>, or <code>Task.WhenAll</code>.</li>
                    </ul>
                  </div>
                </div>
                <div style="overflow-x:auto;">
                  <table class="api-endpoint-table">
                    <thead>
                      <tr>
                        <th>Language</th>
                        <th>Multiple Items (Slice)</th>
                        <th>Multiple Endpoints in Parallel</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td>cURL + jq</td><td><code>.items[:5]</code> / <code>.items[]</code></td><td><code>curl url1 url2 | jq -s '.'</code></td></tr>
                      <tr><td>JavaScript / TS</td><td><code>items.slice(0, 5)</code></td><td><code>await Promise.all([fetch(u1), fetch(u2)])</code></td></tr>
                      <tr><td>Python 3</td><td><code>data['items'][:5]</code></td><td><code>ThreadPoolExecutor().map(load, urls)</code></td></tr>
                      <tr><td>Swift</td><td><code>items.prefix(5)</code></td><td><code>async let a = ...; async let b = ...</code></td></tr>
                      <tr><td>Kotlin / Java</td><td><code>items.take(5)</code> / <code>subList(0, 5)</code></td><td><code>async { ... }.await()</code> / <code>CompletableFuture.allOf(...)</code></td></tr>
                      <tr><td>Dart</td><td><code>items.take(5).toList()</code></td><td><code>await Future.wait([get(u1), get(u2)])</code></td></tr>
                      <tr><td>Rust</td><td><code>items.iter().take(5)</code></td><td><code>tokio::join!(get(u1), get(u2))</code></td></tr>
                      <tr><td>Go</td><td><code>items[:5]</code></td><td><code>sync.WaitGroup</code> + goroutines</td></tr>
                      <tr><td>C#</td><td><code>items.EnumerateArray().Take(5)</code></td><td><code>await Task.WhenAll(t1, t2)</code></td></tr>
                      <tr><td>PHP / Ruby / C++</td><td><code>array_slice($a,0,5)</code> / <code>first(5)</code> / <code>std::min</code></td><td><code>curl_multi_exec</code> / <code>Threads</code> / <code>std::async</code></td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              ${renderMcpBlock('Batch & Parallel - Multiple Endpoints & Slices in cURL', 'meta + daily + shortlinks[:5]', 'code', '# Fetch multiple endpoints and slice items in parallel\ncurl -s \\\n  "https://joycemeyer-en.github.io/api/v1/meta.json" \\\n  "https://joycemeyer-en.github.io/api/v1/daily.json" \\\n  "https://joycemeyer-en.github.io/api/v1/shortlinks.json" \\\n| jq -s \'{counts: .[0].counts, today: .[1].verses._fallback.displayLocal, links: .[2].items[:5]}\'', 'bash')}

              <div class="prose-card" style="margin-bottom:1.5rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">Client Best Practices (Search, Daily Verse &amp; Caching)</h2>
                <div class="cards-grid" style="grid-template-columns:1fr;">
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">search-index.json</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Client-side Search &amp; Filtering</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Fetch once:</strong> Load and cache <code>search-index.json</code> locally.</li>
                      <li><strong>Endpoint support:</strong> Date range (<code>from</code>–<code>to</code>) + <code>limit</code>/<code>offset</code> apply to <code>search-index.json</code>, <code>devotionals.json</code>, <code>posts.json</code>, <code>videos.json</code>; <code>limit</code>/<code>offset</code> only for <code>shortlinks.json</code>, <code>categories.json</code>, <code>bible/books.json</code>.</li>
                    </ul>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">daily.json · ETag</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Today’s Date (_fallback) &amp; Caching</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Avoid <code>null</code>:</strong> Always read <code>verses[today] ?? verses._fallback</code>.</li>
                      <li><strong>Client cache:</strong> Cache large payloads via <code>localStorage</code> or <code>ETag</code>.</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div id="mcp-usage" data-docs-section data-docs-title="5. Using the MCP Server (joycemeyer-en-mcp)" class="prose-card" style="margin-bottom:1.5rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">5. Using the MCP Server (<code>joycemeyer-en-mcp</code>)</h2>
                <div class="cards-grid" style="grid-template-columns:1fr;margin-bottom:1rem;">
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">Local · stdio</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Local IDE &amp; CLI Mode</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Clients:</strong> Antigravity, Claude Code, Cursor &amp; VS Code.</li>
                      <li><strong>Entrypoint:</strong> <code>node mcp/src/transports/stdio.mjs</code></li>
                    </ul>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <div class="card-meta"><span class="badge">Remote · Streamable HTTP</span></div>
                    <h3 class="card-title" style="font-size:1rem;margin-bottom:0.45rem;">Remote Host with Bearer Token</h3>
                    <ul style="margin:0;padding-inline-start:1.15rem;display:grid;gap:0.3rem;font-size:0.85rem;color:var(--text-secondary);">
                      <li><strong>Security:</strong> Set <code>MCP_BEARER_TOKEN</code> behind HTTPS.</li>
                      <li><strong>Endpoint:</strong> <code>/mcp</code> &amp; <code>/health</code> (9 Tools, 0 Resources/Prompts).</li>
                    </ul>
                  </div>
                </div>
                <div class="notice-box" style="margin:0 0 1rem;"><strong>Sample AI Prompt:</strong> “Use <code>get_daily_verse_and_inspiration</code> to get today’s English Verse of the Day and call <code>search_content</code> to find three teachings about peace.”</div>
              ${renderMcpBlock('MCP Quickstart - Clone, Install & Local Test', 'cd mcp && npm install && npm test', ['antigravity', 'claude', 'cursor', 'gemini'], '# Clone repository, install MCP dependencies, run tests, and start server\ngit clone https://github.com/joycemeyer-en/joycemeyer-en.github.io.git\ncd joycemeyer-en.github.io/mcp\nnpm install\nnpm test\nnpm start', 'bash')}
              ${renderMcpBlock('Client Setup · Antigravity · Claude Code · Cursor · Gemini CLI · T3 Code', 'mcp_config.json / .mcp.json / .cursor/mcp.json / settings.json', ['antigravity', 'claude', 'cursor', 'gemini', 't3code'], mcpStdioConfig)}
              ${renderMcpBlock('Client Setup · OpenCode (opencode.ai)', 'opencode.json', 'opencode', mcpOpenCodeConfig)}
              ${renderMcpBlock('Client Setup · VS Code & GitHub Copilot', '.vscode/mcp.json', 'vscode', mcpVsCodeConfig)}
              ${renderMcpBlock('MCP Tool Call - Example Payload', 'search_content', ['antigravity', 'claude', 'cursor', 'gemini'], docMcpToolExample, 'json')}
              ${renderMcpBlock('Streamable HTTP - Remote Host with Bearer Token', 'mcp/src/transports/http.mjs', 'openai', docMcpHttpExample, 'bash')}
              ${renderMcpBlock('REST Query Endpoint (MCP HTTP / Vercel / Cloudflare Workers)', 'GET /api/v1/search?from=YYYY-MM-DD&to=YYYY-MM-DD&limit=50&offset=0', 'code', 'curl -s "http://127.0.0.1:8787/api/v1/search?q=hope&from=2026-01-01&to=2026-12-31&limit=50&offset=0" | jq \'.\'\n# Pagination (Page 2: offset=50, limit=50):\ncurl -s "http://127.0.0.1:8787/api/v1/search?from=2026-01-01&to=2026-12-31&limit=50&offset=50" | jq \'.\'\n# Static JSON (GitHub Pages) filter & slice with jq:\ncurl -s "https://joycemeyer-en.github.io/api/v1/search-index.json" | jq \'[.[] | select(.date >= "2026-01-01" and .date <= "2026-12-31")][0:50]\'', 'bash')}
              </div>

              <div id="schemas-caching" data-docs-section data-docs-title="6. Data Schemas, Caching & Error Handling" class="prose-card" style="margin-bottom:1.5rem;overflow-x:auto;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">6. Data Schemas, Caching &amp; Error Handling</h2>
                <table class="api-endpoint-table" style="margin-bottom:1rem;">
                  <thead>
                    <tr>
                      <th>Endpoint</th>
                      <th>Root / Key</th>
                      <th>Main Fields</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td><code>/api/v1/meta.json</code></td><td>Metadata Object</td><td><code>version</code>, <code>language</code>, <code>generatedAt</code>, <code>counts</code>, <code>dateRange</code></td></tr>
                    <tr><td><code>/api/v1/daily.json</code></td><td><code>verses[YYYY-MM-DD]</code>, <code>_fallback</code></td><td><code>refKey</code>, <code>displayLocal</code>, <code>bibleComPath</code>, <code>bibleComUrl</code></td></tr>
                    <tr><td><code>/api/v1/devotionals.json</code></td><td>Array of items</td><td><code>id</code>, <code>title</code>, <code>date</code>, <code>url</code>, <code>shortUrl</code></td></tr>
                    <tr><td><code>/api/v1/posts.json</code> &amp; <code>videos.json</code></td><td>Array of items</td><td><code>id</code>, <code>title</code>, <code>date</code>, <code>youtubeVideoId</code>, <code>shortUrl</code></td></tr>
                    <tr><td><code>/api/v1/search-index.json</code></td><td>Array (EN/DE) · <code>items[]</code> (FA)</td><td><code>id</code>, <code>type</code>, <code>title</code>, <code>date</code>, <code>categories</code>, <code>url</code></td></tr>
                    <tr><td><code>/api/v1/categories.json</code> &amp; <code>resources.json</code></td><td>Array / Object</td><td><code>slug</code>, <code>name_local</code>, <code>item_count</code>, <code>shortUrl</code></td></tr>
                    <tr><td><code>/api/v1/shortlinks.json</code></td><td><code>items[]</code></td><td><code>code</code>, <code>shortUrl</code>, <code>targetUrl</code></td></tr>
                    <tr><td><code>/api/v1/bible/books.json</code> &amp; <code>translations.json</code></td><td>Array of items</td><td><code>usfm</code>, <code>nameLocal</code>, <code>chapters</code>, <code>status</code>, <code>bible_com_url</code></td></tr>
                    <tr><td>QR PNG Helper (<code>api.qrserver.com</code>)</td><td>Binary PNG (<code>512×512</code>)</td><td><code>qzone=2</code>, <code>color=0b1324</code>, <code>bgcolor=ffffff</code> (do not parse as JSON)</td></tr>
                  </tbody>
                </table>
                <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
                  <span class="badge">200 OK · Valid response</span>
                  <span class="badge badge-neutral">304 / ETag · 5–15 min CDN cache</span>
                  <span class="badge badge-neutral">No API Keys · Free CDN</span>
                  <span class="badge badge-neutral">404 Not Found · Unknown path</span>
                  <span class="badge badge-accent">401 Unauthorized · Invalid MCP_BEARER_TOKEN</span>
                </div>
              </div>

              ${renderMcpBlock('Response Schema - Sample daily.json Payload', '/api/v1/daily.json', 'code', '{\n  "verses": {\n    "_fallback": {\n      "refKey": "JHN.3.16",\n      "displayLocal": "John 3:16",\n      "bibleComUrl": "https://www.bible.com/bible/..."\n    }\n  }\n}', 'json')}

              <div id="mcp-tools-tests" data-docs-section data-docs-title="7. MCP Tools & Automated Tests" class="prose-card" style="margin-bottom:1.5rem;overflow-x:auto;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">7. MCP Tools &amp; Automated Tests</h2>
                <table class="api-endpoint-table">
                  <thead>
                    <tr>
                      <th>Tool Name</th>
                      <th>Parameters</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${mcpManifest.tools.map((t) => `<tr><td><code>${escapeHtml(t.name)}</code></td><td><code>${escapeHtml(mcpToolParams[t.name] || '—')}</code></td><td>${escapeHtml(t.description)}</td></tr>`).join('')}
                  </tbody>
                </table>
              ${renderMcpBlock('Tests & Build - Verify 14-Language Examples & MCP Server', 'npm test && npm run test:docs-real', 'code', '# Full suite including 126 code examples (14 languages × 9 scenarios)\nnpm test\n\n# Execute docs examples in real locally installed runtimes\nnpm run test:docs-real\n\n# Test MCP server & rebuild static site\ncd mcp && npm test && cd .. && npm run build', 'bash')}
              </div>

              <div id="dev-notes" data-docs-section data-docs-title="8. Architecture, Security & FAQ" class="prose-card" style="margin-bottom:1.25rem;">
                <h2 style="margin:0 0 0.75rem;font-size:1.15rem;">8. Architecture, Security, Troubleshooting &amp; Contributing</h2>
                <div class="cards-grid" style="grid-template-columns:1fr;margin-bottom:1rem;">
                  <div class="card" style="padding:1rem;">
                    <h3 class="card-title" style="font-size:0.98rem;margin-bottom:0.3rem;">Node.js &gt;= 22 &amp; Architecture</h3>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">Zero-dependency static site generator backed by build-time SQLite (<code>node:sqlite</code> + FTS5) for EN, DE &amp; FA. Run <code>cd mcp &amp;&amp; npm install &amp;&amp; npm test</code> before starting MCP.</p>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <h3 class="card-title" style="font-size:0.98rem;margin-bottom:0.3rem;">Local-first &amp; Deployment</h3>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">Reads <code>dist/api/v1/*.json</code> locally first and falls back to GitHub Pages CDN (5-minute cache). MCP deploys to Vercel, Cloudflare Workers, or Node PaaS.</p>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <h3 class="card-title" style="font-size:0.98rem;margin-bottom:0.3rem;"><code>stdio</code> &amp; HTTP Security</h3>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">Never write logs to <code>stdout</code> in <code>stdio</code> mode (<code>console.error</code>). Always set <code>MCP_BEARER_TOKEN</code> for HTTP (<code>401</code> on mismatch).</p>
                  </div>
                  <div class="card" style="padding:1rem;">
                    <h3 class="card-title" style="font-size:0.98rem;margin-bottom:0.3rem;">FAQ, Changelog &amp; Contributing</h3>
                    <p class="card-excerpt" style="font-size:0.85rem;margin:0;">No unlicensed Bible full text is served (links go to Bible.com); Joyce Meyer Ministries retains original content rights. Submit changes via feature branch, <code>npm test</code>, and PR.</p>
                  </div>
                </div>
              </div>

              <div id="docs-search-empty" class="notice-box" hidden>
                No matching chapters found. Press <code>Escape</code> to clear the search.
              </div>

              <nav class="docs-prev-next" aria-label="Chapter Navigation">
                <a id="docs-prev-link" href="#api-quickstart" hidden>
                  <span class="docs-prev-next-label">← Previous Chapter</span>
                  <span class="docs-prev-next-title"></span>
                </a>
                <a id="docs-next-link" href="#date-limit-offset" hidden>
                  <span class="docs-prev-next-label">Next Chapter →</span>
                  <span class="docs-prev-next-title"></span>
                </a>
              </nav>

                </div>
              </div>
            </div>
          </section>
        `,
      })
    );

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Array.from(
      new Set(sitemapRoutes)
    )
      .map((r) => `  <url><loc>${escapeHtml(baseRoot + r)}</loc></url>`)
      .join('\n')}\n</urlset>\n`;
    fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapXml, 'utf8');
    fs.writeFileSync(
      path.join(outDir, 'robots.txt'),
      `User-agent: *\nAllow: /\nSitemap: ${baseRoot}/sitemap.xml\n`,
      'utf8'
    );
    fs.writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf8');

    return { totalPages };
  } finally {
    db.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = buildStaticSite();
  console.log(`Static English site built successfully: ${result.totalPages} HTML pages generated in dist/.`);
}
