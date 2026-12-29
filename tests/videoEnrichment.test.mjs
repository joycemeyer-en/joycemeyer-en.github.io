import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, runMigrations } from '../db/database.mjs';
import { loadVideoEnrichmentMap } from '../scripts/sync/sourceAdapter.mjs';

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
  } finally {
    if (prev === undefined) delete process.env.ENRICHMENT_SOURCE_DIR;
    else process.env.ENRICHMENT_SOURCE_DIR = prev;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
