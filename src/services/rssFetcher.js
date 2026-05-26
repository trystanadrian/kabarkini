// src/services/rssFetcher.js
// Mengambil berita dari RSS feed media-media terpercaya

const Parser = require('rss-parser');
const { insertArticlesBatch, logFetch } = require('../utils/database');
const { RSS_SOURCES } = require('../utils/sources');

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'KabarKini-Bot/1.0 (+https://kabarkini.app)',
    'Accept': 'application/rss+xml, application/xml, text/xml, */*',
  },
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
      ['enclosure', 'enclosure'],
      ['description', 'description'],
    ],
  },
});

// Bersihkan HTML tags dari teks
function stripHtml(html = '') {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500);
}

// Ekstrak gambar dari item RSS
function extractImage(item) {
  if (item.mediaContent?.['$']?.url) return item.mediaContent['$'].url;
  if (item.mediaThumbnail?.['$']?.url) return item.mediaThumbnail['$'].url;
  if (item.enclosure?.url) return item.enclosure.url;

  // Cari img tag di content
  const content = item['content:encoded'] || item.content || item.description || '';
  const match = content.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match) return match[1];

  return null;
}

// Buat GUID unik dari URL atau judul
function makeGuid(item, sourceName) {
  return item.guid || item.link || `${sourceName}-${item.title?.slice(0, 50)}-${item.pubDate}`;
}

// Format tanggal ISO dari berbagai format RSS
function parseDate(dateStr) {
  if (!dateStr) return new Date().toISOString();
  try {
    return new Date(dateStr).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

// Fetch satu RSS source
async function fetchOneRss(source) {
  try {
    const feed = await parser.parseURL(source.url);
    const articles = [];

    for (const item of (feed.items || []).slice(0, 15)) {
      const title = item.title?.trim();
      if (!title || title.length < 10) continue;

      const summary = stripHtml(
        item['content:encoded'] ||
        item.contentSnippet ||
        item.description ||
        item.summary ||
        ''
      ) || 'Klik untuk membaca berita selengkapnya.';

      articles.push({
        guid: makeGuid(item, source.name),
        title,
        summary: summary.slice(0, 500),
        url: item.link || item.url || '#',
        source: source.name,
        source_type: 'rss',
        category: source.category,
        image_url: extractImage(item),
        published_at: parseDate(item.pubDate || item.isoDate),
      });
    }

    const added = insertArticlesBatch(articles);
    logFetch(source.name, source.category, 'success', added);
    console.log(`  ✓ ${source.name}: ${articles.length} artikel diparsing, ${added} baru disimpan`);
    return { source: source.name, total: articles.length, added };
  } catch (err) {
    logFetch(source.name, source.category, 'error', 0, err.message);
    console.error(`  ✗ ${source.name}: ${err.message}`);
    return { source: source.name, total: 0, added: 0, error: err.message };
  }
}

// Fetch semua RSS sources (paralel, dibatasi 5 concurrent)
async function fetchAllRss() {
  console.log(`\n[RSS] Mulai fetch ${RSS_SOURCES.length} sumber RSS...`);
  const startTime = Date.now();

  // Bagi menjadi batch 5 concurrent requests
  const CONCURRENCY = 5;
  const results = [];

  for (let i = 0; i < RSS_SOURCES.length; i += CONCURRENCY) {
    const batch = RSS_SOURCES.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.allSettled(batch.map(fetchOneRss));
    results.push(...batchResults.map(r => r.value || r.reason));
    // Jeda kecil antar batch agar tidak overload
    if (i + CONCURRENCY < RSS_SOURCES.length) {
      await new Promise(r => setTimeout(r, 500));
    }
  }

  const totalAdded = results.reduce((sum, r) => sum + (r?.added || 0), 0);
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`[RSS] Selesai dalam ${elapsed}s — ${totalAdded} artikel baru ditambahkan\n`);

  return results;
}

// Fetch hanya satu kategori (untuk manual refresh per kategori)
async function fetchRssByCategory(category) {
  const sources = RSS_SOURCES.filter(s => s.category === category);
  console.log(`[RSS] Fetch kategori "${category}" - ${sources.length} sumber`);
  const results = await Promise.allSettled(sources.map(fetchOneRss));
  return results.map(r => r.value || r.reason);
}

module.exports = { fetchAllRss, fetchRssByCategory };
