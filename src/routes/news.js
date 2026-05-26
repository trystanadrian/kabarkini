// src/routes/news.js
// Endpoint API untuk mengakses berita

const express = require('express');
const router = express.Router();
const {
  getArticles,
  getLatestByCategory,
  getTotalCount,
  getSources,
  getRecentLogs,
  getMeta,
} = require('../utils/database');
const { getStatus, triggerManualFetch } = require('../services/scheduler');

// ── Validasi helper ────────────────────────────────────────────────────────

const VALID_CATS = ['semua', 'nasional', 'ekonomi', 'teknologi', 'dunia', 'olahraga', 'kesehatan'];

function validateCategory(cat) {
  return VALID_CATS.includes(cat) ? cat : 'semua';
}

function formatArticle(a) {
  // Hitung "berapa menit/jam lalu" dari published_at
  const pub = new Date(a.published_at);
  const now = new Date();
  const diffMs = now - pub;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  let timeAgo;
  if (diffMin < 1) timeAgo = 'Baru saja';
  else if (diffMin < 60) timeAgo = `${diffMin} menit lalu`;
  else if (diffHr < 24) timeAgo = `${diffHr} jam lalu`;
  else timeAgo = `${diffDay} hari lalu`;

  return {
    id: a.id,
    title: a.title,
    summary: a.summary,
    url: a.url,
    source: a.source,
    source_type: a.source_type,
    category: a.category,
    image_url: a.image_url,
    published_at: a.published_at,
    time_ago: timeAgo,
  };
}

// ── GET /api/news ──────────────────────────────────────────────────────────
// Ambil daftar berita dengan filter & paginasi
// Query params: category, limit, offset, source
router.get('/', (req, res) => {
  try {
    const category = validateCategory(req.query.category);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const offset = parseInt(req.query.offset || '0', 10);
    const source = req.query.source;

    const articles = getArticles({ category, limit, offset, source });
    const total = getTotalCount(category);

    res.json({
      success: true,
      data: articles.map(formatArticle),
      meta: {
        total,
        limit,
        offset,
        category,
        has_more: offset + limit < total,
      },
    });
  } catch (err) {
    console.error('[GET /news]', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /api/news/all-categories ───────────────────────────────────────────
// Ambil berita terbaru dari SEMUA kategori sekaligus (untuk load awal dashboard)
// Query param: per_category (default 8)
router.get('/all-categories', (req, res) => {
  try {
    const perCat = Math.min(parseInt(req.query.per_category || '8', 10), 20);
    const byCategory = getLatestByCategory(perCat);

    const result = {};
    for (const [cat, articles] of Object.entries(byCategory)) {
      result[cat] = articles.map(formatArticle);
    }

    const totalCount = Object.values(result).reduce((s, arr) => s + arr.length, 0);

    const sources = new Set(
      Object.values(result).flat().map(a => a.source)
    );

    res.json({
      success: true,
      data: result,
      meta: {
        total_articles: totalCount,
        total_sources: sources.size,
        last_fetch: getMeta('last_fetch'),
        last_fetch_added: getMeta('last_fetch_added'),
        per_category: perCat,
      },
    });
  } catch (err) {
    console.error('[GET /news/all-categories]', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /api/news/ticker ───────────────────────────────────────────────────
// Ambil headline untuk ticker (10 artikel terbaru dari semua kategori)
router.get('/ticker', (req, res) => {
  try {
    const articles = getArticles({ limit: 12 });
    res.json({
      success: true,
      data: articles.map(a => ({
        id: a.id,
        title: a.title,
        category: a.category,
        source: a.source,
        time_ago: formatArticle(a).time_ago,
      })),
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /api/news/stats ────────────────────────────────────────────────────
// Statistik dashboard
router.get('/stats', (req, res) => {
  try {
    const categories = ['nasional', 'ekonomi', 'teknologi', 'dunia', 'olahraga', 'kesehatan'];
    const stats = {};
    for (const cat of categories) {
      stats[cat] = getTotalCount(cat);
    }

    const sources = getSources();
    const schedulerStatus = getStatus();

    res.json({
      success: true,
      data: {
        total_articles: getTotalCount(),
        by_category: stats,
        total_sources: sources.length,
        top_sources: sources.slice(0, 10),
        last_fetch: getMeta('last_fetch'),
        last_fetch_added: getMeta('last_fetch_added'),
        scheduler: schedulerStatus,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── POST /api/news/refresh ─────────────────────────────────────────────────
// Trigger manual fetch (bisa dilindungi API key jika perlu)
router.post('/refresh', async (req, res) => {
  try {
    const result = await triggerManualFetch();
    res.json({ success: result.success, message: result.message });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET /api/news/logs ─────────────────────────────────────────────────────
// Log fetch terakhir (untuk debugging)
router.get('/logs', (req, res) => {
  try {
    const logs = getRecentLogs(50);
    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
