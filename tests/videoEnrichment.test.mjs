import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, runMigrations } from '../db/database.mjs';
import { loadVideoEnrichmentMap, loadContentAutocorrectMap } from '../scripts/sync/sourceAdapter.mjs';

test('video_metadata includes ai_summary column after migrations', () => {
  const db = openDatabase(':memory:');
  try {
    runMigrations(db);
    const cols = db.prepare('PRAGMA table_info(video_metadata)').all();
    assert.ok(cols.some((c) => c.name === 'ai_summary'));
  } finally {
    db.close();
  }
});

test('loadVideoEnrichmentMap reads en_video_enrichment.json when ENRICHMENT_SOURCE_DIR is set', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jm-en-enrich-'));
  const prev = process.env.ENRICHMENT_SOURCE_DIR;
  try {
    fs.mkdirSync(path.join(tmpDir, 'data'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'data', 'en_video_enrichment.json'),
      JSON.stringify({
        xyz789: {
          videoId: 'xyz789',
          summary: 'Concise summary.',
          bibleRefs: ['John 3:16'],
          status: 'done',
        },
      }),
      'utf8'
    );
    process.env.ENRICHMENT_SOURCE_DIR = tmpDir;
    const map = loadVideoEnrichmentMap('en');
    assert.equal(map.xyz789?.summary, 'Concise summary.');
    assert.deepEqual(map.xyz789?.bibleRefs, ['John 3:16']);

    fs.writeFileSync(
      path.join(tmpDir, 'data', 'en_content_autocorrect.json'),
      JSON.stringify({
        'd-2027-01-02-1': { title: 'Fixed title', body: 'Fixed text.', status: 'done' },
      }),
      'utf8'
    );
    const acMap = loadContentAutocorrectMap('en');
    assert.equal(acMap['d-2027-01-02-1']?.title, 'Fixed title');
  } finally {
    if (prev === undefined) delete process.env.ENRICHMENT_SOURCE_DIR;
    else process.env.ENRICHMENT_SOURCE_DIR = prev;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

import { extractBibleReferences } from '../scripts/sync/bibleParser.mjs';

test('extractBibleReferences parses English multi-verse comma lists (e.g. John 17:11, 14-16)', () => {
  const refs = extractBibleReferences('Read John 17:11, 14-16 and Proverbs 11:1.');
  assert.deepEqual(
    refs.map((r) => r.displayLocal),
    ['John 17:11', 'John 17:14-16', 'Proverbs 11:1']
  );
});

import { updateDailyHighlights } from '../scripts/sync/dailySelector.mjs';

test('updateDailyHighlights pins selection in daily_highlights_history.json even when new content is added', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jm-en-hl-'));
  const histPath = path.join(tmpDir, 'daily_highlights_history.json');
  const db = openDatabase(':memory:');
  try {
    runMigrations(db);
    const ins = db.prepare(`
      INSERT INTO contents (source_id, content_type, title, slug, description, body_markdown, body_html, author, published_at, updated_at, status, source_hash, created_at)
      VALUES (?, 'post', ?, ?, 'desc', 'body', '<p>body</p>', 'Joyce Meyer', '2026-12-28', '2026-12-28', 'published', ?, '2026-12-28')
    `);
    for (let i = 1; i <= 3; i += 1) ins.run(`s${i}`, `T${i}`, `slug-${i}`, `h${i}`);
    const refDate = new Date('2026-12-29T12:00:00Z');
    updateDailyHighlights(db, 'Europe/Berlin', refDate, { historyPath: histPath, persistHistory: true });
    const saved = JSON.parse(fs.readFileSync(histPath, 'utf8'));
    const pinnedSlug = saved['2026-12-29'];
    assert.ok(pinnedSlug);

    const db2 = openDatabase(':memory:');
    try {
      runMigrations(db2);
      const ins2 = db2.prepare(`
        INSERT INTO contents (source_id, content_type, title, slug, description, body_markdown, body_html, author, published_at, updated_at, status, source_hash, created_at)
        VALUES (?, 'post', ?, ?, 'desc', 'body', '<p>body</p>', 'Joyce Meyer', '2026-12-29', '2026-12-29', 'published', ?, '2026-12-29')
      `);
      for (let i = 1; i <= 4; i += 1) ins2.run(`s${i}`, `T${i}`, `slug-${i}`, `h${i}`);
      updateDailyHighlights(db2, 'Europe/Berlin', refDate, { historyPath: histPath, persistHistory: true });
      const chosen = db2.prepare("SELECT c.slug FROM daily_highlights dh JOIN contents c ON c.id = dh.content_id WHERE dh.highlight_date = '2026-12-29'").get();
      assert.equal(chosen?.slug, pinnedSlug);
    } finally {
      db2.close();
    }
  } finally {
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

import { autoCorrectEnglishText } from '../scripts/sync/textNormalizer.mjs';

test('autoCorrectEnglishText applies whole-word fixes from config/autocorrect-words.json', () => {
  assert.equal(autoCorrectEnglishText('We definately belive this.'), 'We definitely believe this.');
});

import { applyLanguageToolMatches } from '../scripts/sync/languageToolChecker.mjs';

test('applyLanguageToolMatches protects AMPC, unforgiveness, Epaphroditus, and Devo', () => {
  const sample = 'AMPC unforgiveness Epaphroditus Devo definately';
  const matches = [
    { offset: 0, length: 4, replacements: [{ value: 'APC' }], rule: { id: 'MORFOLOGIK_RULE_EN_US', issueType: 'misspelling' } },
    { offset: 5, length: 13, replacements: [{ value: 'forgiveness' }], rule: { id: 'MORFOLOGIK_RULE_EN_US', issueType: 'misspelling' } },
    { offset: 19, length: 12, replacements: [{ value: 'Hermaphroditus' }], rule: { id: 'MORFOLOGIK_RULE_EN_US', issueType: 'misspelling' } },
    { offset: 32, length: 4, replacements: [{ value: 'Demo' }], rule: { id: 'MORFOLOGIK_RULE_EN_US', issueType: 'misspelling' } },
    { offset: 37, length: 10, replacements: [{ value: 'definitely' }], rule: { id: 'MORFOLOGIK_RULE_EN_US', issueType: 'misspelling' } },
  ];
  assert.equal(applyLanguageToolMatches(sample, matches), 'AMPC unforgiveness Epaphroditus Devo definitely');
});

import { resolveLanguageToolApiUrl, loadLanguageToolIgnoreSet } from '../scripts/sync/languageToolChecker.mjs';

test('resolveLanguageToolApiUrl allows only official public API or local Docker endpoint', () => {
  assert.equal(resolveLanguageToolApiUrl('http://127.0.0.1:8010/v2/check'), 'http://127.0.0.1:8010/v2/check');
  assert.equal(resolveLanguageToolApiUrl('https://evil.example.com/v2/check'), 'https://api.languagetool.org/v2/check');
});

test('loadLanguageToolIgnoreSet automatically includes Bible book names from bible-books.json', () => {
  const ignoreSet = loadLanguageToolIgnoreSet();
  assert.equal(ignoreSet.has('habakkuk'), true);
  assert.equal(ignoreSet.has('zephaniah'), true);
  assert.equal(ignoreSet.has('philemon'), true);
});
