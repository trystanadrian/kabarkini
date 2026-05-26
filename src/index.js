// src/index.js
// Entry point — Express server KabarKini Backend

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const newsRouter = require('./routes/news');
const { startScheduler } = require('./services/scheduler');

const app = express();
const PORT = process.env.PORT || 3001;

// ── CORS ──────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '*')
  .split(',')
  .map(s => s.trim());

app.use(cors({
  origin: (origin, cb) => {
    // Izinkan jika tidak ada origin (misal curl) atau cocok dengan daftar
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      cb(null, true);
    } else {
      cb(new Error('CORS: Origin tidak diizinkan'));
    }
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
}));

// ── Security & performa ───────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json());

// ── Rate limiting ─────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 200,
  message: { success: false, error: 'Terlalu banyak request, coba lagi sebentar' },
  standardHeaders: true,
  legacyHeaders: false,
});

const refreshLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,  // 5 menit
  max: 3,
  message: { success: false, error: 'Terlalu sering refresh, tunggu beberapa menit' },
});

app.use('/api/', limiter);

// ── Health check ──────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'KabarKini Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()) + 's',
    env: process.env.NODE_ENV || 'development',
    newsapi_configured: !!(process.env.NEWSAPI_KEY && process.env.NEWSAPI_KEY !== 'your_newsapi_key_here'),
  });
});

// ── Routes ────────────────────────────────────────────────────────────────
app.use('/api/news/refresh', refreshLimiter);
app.use('/api/news', newsRouter);

// Root
app.get('/', (req, res) => {
  res.json({
    name: 'KabarKini API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /health',
      all_categories: 'GET /api/news/all-categories?per_category=8',
      news_list: 'GET /api/news?category=nasional&limit=20&offset=0',
      ticker: 'GET /api/news/ticker',
      stats: 'GET /api/news/stats',
      refresh: 'POST /api/news/refresh',
      logs: 'GET /api/news/logs',
    },
    docs: 'https://github.com/yourusername/kabarkini-backend',
  });
});

// ── 404 ───────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint tidak ditemukan' });
});

// ── Error handler ─────────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[Error]', err.message);
  res.status(500).json({ success: false, error: err.message });
});

// ── Start ─────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║        KabarKini Backend v1.0          ║
╠════════════════════════════════════════╣
║  Server   : http://localhost:${PORT}      ║
║  Mode     : ${(process.env.NODE_ENV || 'development').padEnd(28)}║
║  NewsAPI  : ${process.env.NEWSAPI_KEY && process.env.NEWSAPI_KEY !== 'your_newsapi_key_here' ? 'Aktif ✓                       ' : 'Tidak dikonfigurasi (RSS only) '}║
╚════════════════════════════════════════╝
  `);

  // Mulai scheduler
  startScheduler();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n[Server] SIGTERM diterima, shutdown graceful...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n[Server] SIGINT diterima, shutdown...');
  process.exit(0);
});

module.exports = app;
