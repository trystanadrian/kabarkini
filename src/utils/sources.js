// src/utils/sources.js
// Daftar semua sumber RSS dari media terpercaya Indonesia & internasional

const RSS_SOURCES = [

  // ── NASIONAL ──────────────────────────────────────────────────────────────
  {
    name: 'Kompas',
    url: 'https://rss.kompas.com/nasional',
    category: 'nasional',
    type: 'rss',
    logo: 'https://kompas.com/favicon.ico',
  },
  {
    name: 'Tempo',
    url: 'https://rss.tempo.co/nasional',
    category: 'nasional',
    type: 'rss',
  },
  {
    name: 'CNN Indonesia',
    url: 'https://www.cnnindonesia.com/nasional/rss',
    category: 'nasional',
    type: 'rss',
  },
  {
    name: 'Antara',
    url: 'https://www.antaranews.com/rss/terkini.xml',
    category: 'nasional',
    type: 'rss',
  },
  {
    name: 'Republika',
    url: 'https://www.republika.co.id/rss',
    category: 'nasional',
    type: 'rss',
  },
  {
    name: 'Detik',
    url: 'https://news.detik.com/berita/rss',
    category: 'nasional',
    type: 'rss',
  },

  // ── EKONOMI ───────────────────────────────────────────────────────────────
  {
    name: 'Kompas Ekonomi',
    url: 'https://money.kompas.com/rss',
    category: 'ekonomi',
    type: 'rss',
  },
  {
    name: 'CNN Indonesia Ekonomi',
    url: 'https://www.cnnindonesia.com/ekonomi/rss',
    category: 'ekonomi',
    type: 'rss',
  },
  {
    name: 'Bisnis.com',
    url: 'https://ekonomi.bisnis.com/rss',
    category: 'ekonomi',
    type: 'rss',
  },
  {
    name: 'Kontan',
    url: 'https://rss.kontan.co.id/index.php/rss/pasar-modal',
    category: 'ekonomi',
    type: 'rss',
  },
  {
    name: 'Detik Finance',
    url: 'https://finance.detik.com/rss',
    category: 'ekonomi',
    type: 'rss',
  },

  // ── TEKNOLOGI ─────────────────────────────────────────────────────────────
  {
    name: 'Kompas Tekno',
    url: 'https://tekno.kompas.com/rss',
    category: 'teknologi',
    type: 'rss',
  },
  {
    name: 'CNN Indonesia Teknologi',
    url: 'https://www.cnnindonesia.com/teknologi/rss',
    category: 'teknologi',
    type: 'rss',
  },
  {
    name: 'Detik Inet',
    url: 'https://inet.detik.com/rss',
    category: 'teknologi',
    type: 'rss',
  },
  {
    name: 'TechCrunch',
    url: 'https://techcrunch.com/feed/',
    category: 'teknologi',
    type: 'rss',
  },
  {
    name: 'The Verge',
    url: 'https://www.theverge.com/rss/index.xml',
    category: 'teknologi',
    type: 'rss',
  },

  // ── DUNIA ─────────────────────────────────────────────────────────────────
  {
    name: 'BBC Indonesia',
    url: 'https://feeds.bbci.co.uk/indonesia/rss.xml',
    category: 'dunia',
    type: 'rss',
  },
  {
    name: 'Kompas Internasional',
    url: 'https://internasional.kompas.com/rss',
    category: 'dunia',
    type: 'rss',
  },
  {
    name: 'CNN Indonesia Internasional',
    url: 'https://www.cnnindonesia.com/internasional/rss',
    category: 'dunia',
    type: 'rss',
  },
  {
    name: 'Reuters',
    url: 'https://feeds.reuters.com/reuters/topNews',
    category: 'dunia',
    type: 'rss',
  },
  {
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    category: 'dunia',
    type: 'rss',
  },

  // ── OLAHRAGA ──────────────────────────────────────────────────────────────
  {
    name: 'Kompas Olahraga',
    url: 'https://bola.kompas.com/rss',
    category: 'olahraga',
    type: 'rss',
  },
  {
    name: 'CNN Indonesia Olahraga',
    url: 'https://www.cnnindonesia.com/olahraga/rss',
    category: 'olahraga',
    type: 'rss',
  },
  {
    name: 'Detik Sport',
    url: 'https://sport.detik.com/rss',
    category: 'olahraga',
    type: 'rss',
  },
  {
    name: 'Bola.net',
    url: 'https://www.bola.net/rss/news.xml',
    category: 'olahraga',
    type: 'rss',
  },

  // ── KESEHATAN ─────────────────────────────────────────────────────────────
  {
    name: 'CNN Indonesia Gaya Hidup',
    url: 'https://www.cnnindonesia.com/gaya-hidup/rss',
    category: 'kesehatan',
    type: 'rss',
  },
  {
    name: 'Kompas Health',
    url: 'https://health.kompas.com/rss',
    category: 'kesehatan',
    type: 'rss',
  },
  {
    name: 'Detik Health',
    url: 'https://health.detik.com/rss',
    category: 'kesehatan',
    type: 'rss',
  },
  {
    name: 'WHO News',
    url: 'https://www.who.int/rss-feeds/news-english.xml',
    category: 'kesehatan',
    type: 'rss',
  },
];

// NewsAPI query per kategori
// Key didapat dari https://newsapi.org/register (gratis)
const NEWSAPI_QUERIES = [
  {
    category: 'nasional',
    q: 'Indonesia politik pemerintah hukum',
    language: 'id',
    sortBy: 'publishedAt',
  },
  {
    category: 'ekonomi',
    q: 'ekonomi Indonesia rupiah IHSG investasi',
    language: 'id',
    sortBy: 'publishedAt',
  },
  {
    category: 'teknologi',
    q: 'teknologi startup Indonesia AI digital',
    language: 'id',
    sortBy: 'publishedAt',
  },
  {
    category: 'dunia',
    q: 'internasional geopolitik konflik diplomasi',
    language: 'id',
    sortBy: 'publishedAt',
  },
  {
    category: 'olahraga',
    q: 'olahraga Indonesia sepak bola badminton liga',
    language: 'id',
    sortBy: 'publishedAt',
  },
  {
    category: 'kesehatan',
    q: 'kesehatan medis penyakit Indonesia BPJS',
    language: 'id',
    sortBy: 'publishedAt',
  },
];

module.exports = { RSS_SOURCES, NEWSAPI_QUERIES };
