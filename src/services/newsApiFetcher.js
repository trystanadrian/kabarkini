// src/services/newsApiFetcher.js
// Mengambil berita dari NewsAPI.org sebagai pelengkap RSS

const axios = require('axios');
const { insertArticlesBatch, logFetch } = require('../utils/database');
const { NEWSAPI_QUERIES } = require('../utils/sources');

const NEWSAPI_BASE = 'https://newsapi.org/v2/everything';

function makeGuid(article) {
  return `newsapi-${article.url}`;
}

function parseNewsApiArticles(articles, category) {
  return articles
    .filter(a => a.title && a.title !== '[Removed]' && a.url)
    .map(a => ({
      guid: makeGuid(a),
      title: a.title.trim(),
      summary: (a.description || a.content || 'Baca selengkapnya di sumber asli.').slice(0, 500),
      url: a.url,
      source: a.source?.name || 'NewsAPI',
      source_type: 'newsapi',
      category,
      image_url: a.urlToImage || null,
      published_at: a.publishedAt
        ? new Date(a.publishedAt).toISOString()
        : new Date().toISOString(),
    }));
}

async function fetchNewsApiCategory(query) {
  const apiKey = process.env.NEWSAPI_KEY;
  if (!apiKey || apiKey === 'your_newsapi_key_here') {
    console.log(`  [NewsAPI] Lewati "${query.category}" - API key belum dikonfigurasi`);
    return { category: query.category, added: 0, skipped: true };
  }

  // Tanggal dari kemarin
  const from = new Date();
  from.setDate(from.getDate() - 1);
  const fromStr = from.toISOString().split('T')[0];

  try {
    const resp = await axios.get(NEWSAPI_BASE, {
      params: {
        q: query.q,
        language: query.language,
        sortBy: query.sortBy,
        from: fromStr,
        pageSize: 15,
        apiKey,
      },
      timeout: 10000,
    });

    if (resp.data.status !== 'ok') {
      throw new Error(resp.data.message || 'NewsAPI error');
    }

    const articles = parseNewsApiArticles(resp.data.articles || [], query.category);
    const added = insertArticlesBatch(articles);

    logFetch('NewsAPI', query.category, 'success', added);
    console.log(`  ✓ NewsAPI/${query.category}: ${articles.length} artikel, ${added} baru`);
    return { category: query.category, total: articles.length, added };
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    logFetch('NewsAPI', query.category, 'error', 0, msg);
    console.error(`  ✗ NewsAPI/${query.category}: ${msg}`);
    return { category: query.category, total: 0, added: 0, error: msg };
  }
}

async function fetchAllNewsApi() {
  if (!process.env.NEWSAPI_KEY || process.env.NEWSAPI_KEY === 'your_newsapi_key_here') {
    console.log('[NewsAPI] Dilewati - NEWSAPI_KEY belum diset di .env');
    return [];
  }

  console.log(`\n[NewsAPI] Mulai fetch ${NEWSAPI_QUERIES.length} kategori...`);

  // NewsAPI gratis dibatasi, jalankan satu per satu dengan jeda
  const results = [];
  for (const query of NEWSAPI_QUERIES) {
    const result = await fetchNewsApiCategory(query);
    results.push(result);
    // Jeda 1 detik antar request agar tidak rate-limited
    await new Promise(r => setTimeout(r, 1000));
  }

  const totalAdded = results.reduce((sum, r) => sum + (r?.added || 0), 0);
  console.log(`[NewsAPI] Selesai — ${totalAdded} artikel baru\n`);
  return results;
}

module.exports = { fetchAllNewsApi };
