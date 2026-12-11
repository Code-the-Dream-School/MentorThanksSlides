// Fetches each class's Airtable view, downloads the photos, and writes
// static files into site/ so the deployed page never needs the API token.
//
// Output:
//   site/data/<slug>.json          -> [{ name, role, photo }, ...]
//   site/images/<slug>/<n>.<ext>   -> downloaded photos

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// ── Config ───────────────────────────────────────────────────
const TOKEN   = process.env.AIRTABLE_TOKEN;
const BASE_ID = process.env.AIRTABLE_BASE_ID;
const TABLE   = process.env.AIRTABLE_TABLE;

// Must match your Airtable column names exactly (case-sensitive)
const FIELD_NAME  = 'Formatted Name';
const FIELD_ROLE  = 'Role (deprecated)';
const FIELD_PHOTO = 'Photo';

const OUT_DIR = 'site';

// Slug -> Airtable view (name or ID), supplied by repo secrets
const CLASSES = {
  'javascript-intro':     process.env.VIEW_JAVASCRIPT_INTRO,
  'python-intro':         process.env.VIEW_PYTHON_INTRO,
  'react':                process.env.VIEW_REACT,
  'python-data-analysis': process.env.VIEW_PYTHON_DATA_ANALYSIS,
  'node':                 process.env.VIEW_NODE,
  'python-ai-cloud':      process.env.VIEW_PYTHON_AI_CLOUD,
};

if (!TOKEN || !BASE_ID || !TABLE) {
  console.error('Missing AIRTABLE_TOKEN, AIRTABLE_BASE_ID, or AIRTABLE_TABLE.');
  process.exit(1);
}

// ── Airtable fetch (handles pagination) ──────────────────────
async function fetchView(viewName) {
  const records = [];
  let offset = null;

  do {
    const params = new URLSearchParams({ view: viewName });
    if (offset) params.set('offset', offset);

    const url = `https://api.airtable.com/v0/${BASE_ID}/${encodeURIComponent(TABLE)}?${params}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(`Airtable error for view "${viewName}": ${body.error?.message || res.status}`);
    }

    const data = await res.json();
    records.push(...data.records);
    offset = data.offset || null;
  } while (offset);

  return records;
}

// ── Photo download ───────────────────────────────────────────
const EXT_BY_TYPE = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

const photoCache = new Map();   // attachment id -> saved relative path

async function downloadPhoto(attachment, slug, index) {
  if (!attachment) return '';
  if (photoCache.has(attachment.id)) return photoCache.get(attachment.id);

  // Prefer the "large" thumbnail: smaller files, plenty sharp for a 220px circle
  const url = attachment.thumbnails?.large?.url || attachment.url;
  const res = await fetch(url);
  if (!res.ok) {
    console.warn(`  ! photo download failed (${res.status}) for record ${index}`);
    return '';
  }

  const type = (res.headers.get('content-type') || '').split(';')[0];
  const ext  = EXT_BY_TYPE[type] || 'jpg';
  const rel  = `images/${slug}/${index}.${ext}`;
  const abs  = path.join(OUT_DIR, rel);

  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, Buffer.from(await res.arrayBuffer()));

  photoCache.set(attachment.id, rel);
  return rel;
}

// ── Helpers ──────────────────────────────────────────────────
// Multi-select / lookup fields come back as arrays
const asText = (v) => (Array.isArray(v) ? v.join(' & ') : v || '');

// ── Main ─────────────────────────────────────────────────────
const missing = Object.entries(CLASSES).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) {
  console.error(`Missing view secret for: ${missing.join(', ')}`);
  process.exit(1);
}

await mkdir(path.join(OUT_DIR, 'data'), { recursive: true });

for (const [slug, viewName] of Object.entries(CLASSES)) {
  console.log(`\n${slug}`);
  const records = await fetchView(viewName);

  const people = [];
  for (let i = 0; i < records.length; i++) {
    const f    = records[i].fields;
    const name = f[FIELD_NAME];
    if (!name) continue;

    const attachment = Array.isArray(f[FIELD_PHOTO]) ? f[FIELD_PHOTO][0] : null;

    people.push({
      name:  String(name).trim(),
      role:  asText(f[FIELD_ROLE]),
      photo: await downloadPhoto(attachment, slug, i),
    });
  }

  await writeFile(
    path.join(OUT_DIR, 'data', `${slug}.json`),
    JSON.stringify(people, null, 2)
  );
  console.log(`  ✓ ${people.length} people saved`);
}

console.log('\nDone.');
