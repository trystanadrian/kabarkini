# KabarKini Backend 🗞️

Backend aggregator berita real-time menggunakan RSS Feed (Kompas, Tempo, BBC Indonesia, dll) + NewsAPI.org. Dibangun dengan Node.js + Express + SQLite.

---

## 📋 Fitur

- ✅ **RSS Feed** dari 28 sumber media terpercaya Indonesia & internasional
- ✅ **NewsAPI.org** sebagai pelengkap (opsional, gratis 100 req/hari)
- ✅ **Auto-fetch** setiap 15 menit via cron job
- ✅ **SQLite** untuk caching & penyimpanan lokal
- ✅ **REST API** siap pakai untuk frontend
- ✅ **Rate limiting** & keamanan bawaan
- ✅ Siap deploy ke **Railway** / **Render**

---

## 🚀 Quick Start (Lokal)

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/kabarkini-backend
cd kabarkini-backend
npm install
```

### 2. Setup Environment

```bash
cp .env.example .env
```

Edit file `.env`:

```env
PORT=3001
NODE_ENV=development

# Opsional - daftar gratis di https://newsapi.org/register
NEWSAPI_KEY=your_key_here

# URL frontend kamu (untuk CORS)
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5500
```

### 3. Jalankan

```bash
npm run dev     # development (auto-restart)
npm start       # production
```

Server berjalan di `http://localhost:3001`

---

## 🌐 Deploy ke Railway (Gratis)

### Langkah 1 — Push ke GitHub

```bash
git init
git add .
git commit -m "feat: kabarkini backend"
git remote add origin https://github.com/username/kabarkini-backend
git push -u origin main
```

### Langkah 2 — Connect Railway

1. Buka [railway.app](https://railway.app) → Login dengan GitHub
2. Klik **New Project** → **Deploy from GitHub repo**
3. Pilih repo `kabarkini-backend`
4. Railway otomatis detect `railway.json` dan Dockerfile

### Langkah 3 — Set Environment Variables

Di Railway dashboard → **Variables** → tambahkan:

```
NODE_ENV=production
NEWSAPI_KEY=your_key_here         ← dari newsapi.org
ALLOWED_ORIGINS=https://your-frontend.vercel.app
FETCH_INTERVAL_MINUTES=15
DB_PATH=/app/data/news.db
```

> ⚠️ **Penting**: Railway free tier tidak punya persistent disk.
> Gunakan volume atau upgrade ke $5/bulan untuk data persisten.
> Atau deploy ke **Render** yang punya disk gratis.

### Railway dengan Persistent Volume

Di Railway dashboard → **Add Volume** → mount ke `/app/data`

---

## 🌐 Deploy ke Render (Disarankan — Disk Gratis)

### Langkah 1 — Push ke GitHub (sama seperti di atas)

### Langkah 2 — Deploy via render.yaml

1. Buka [render.com](https://render.com) → Login
2. Klik **New** → **Blueprint**
3. Connect repo GitHub kamu
4. Render baca `render.yaml` otomatis

### Langkah 3 — Set Secret Variables

Di Render dashboard → **Environment** → tambahkan:

```
NEWSAPI_KEY=your_key_here
ALLOWED_ORIGINS=https://your-frontend.vercel.app
```

Render akan deploy otomatis setiap kamu push ke `main`.

---

## 📡 API Endpoints

### `GET /health`
Cek status server.

### `GET /api/news/all-categories`
Ambil berita dari semua kategori sekaligus (untuk load awal dashboard).

```
?per_category=8    # jumlah artikel per kategori (default 8, max 20)
```

**Response:**
```json
{
  "success": true,
  "data": {
    "nasional": [...],
    "ekonomi": [...],
    "teknologi": [...],
    "dunia": [...],
    "olahraga": [...],
    "kesehatan": [...]
  },
  "meta": {
    "total_articles": 48,
    "total_sources": 12,
    "last_fetch": "2025-05-26T10:00:00Z"
  }
}
```

### `GET /api/news`
Ambil daftar berita dengan filter.

```
?category=nasional    # filter kategori
?limit=20             # jumlah artikel (max 100)
?offset=0             # untuk paginasi
?source=Kompas        # filter sumber
```

### `GET /api/news/ticker`
12 headline terbaru untuk ticker berjalan.

### `GET /api/news/stats`
Statistik lengkap: total artikel, per kategori, sumber, status fetch.

### `POST /api/news/refresh`
Trigger fetch manual. Rate limited: 3x per 5 menit.

### `GET /api/news/logs`
Log 50 fetch terakhir untuk debugging.

---

## 🔗 Menghubungkan ke Frontend Dashboard

Ganti URL di frontend dashboard:

```javascript
const API_BASE = 'https://your-backend.railway.app'; // atau render.com

// Load semua berita
const resp = await fetch(`${API_BASE}/api/news/all-categories?per_category=8`);
const data = await resp.json();
```

---

## 📰 Sumber Berita

### Media Indonesia
| Media | Kategori | URL RSS |
|-------|----------|---------|
| Kompas | Nasional, Ekonomi, Tekno, Olahraga, Kesehatan | rss.kompas.com |
| Tempo | Nasional | rss.tempo.co |
| CNN Indonesia | Semua | cnnindonesia.com |
| Antara | Nasional | antaranews.com |
| Republika | Nasional | republika.co.id |
| Detik | Nasional, Finance, Inet, Sport, Health | detik.com |
| Bisnis.com | Ekonomi | bisnis.com |
| Kontan | Ekonomi | kontan.co.id |
| Bola.net | Olahraga | bola.net |

### Media Internasional
| Media | Kategori |
|-------|----------|
| BBC Indonesia | Dunia |
| Reuters | Dunia |
| Al Jazeera | Dunia |
| TechCrunch | Teknologi |
| The Verge | Teknologi |
| WHO News | Kesehatan |

---

## ⚙️ Konfigurasi Lengkap

| Variable | Default | Keterangan |
|----------|---------|------------|
| `PORT` | 3001 | Port server |
| `NODE_ENV` | development | production/development |
| `NEWSAPI_KEY` | — | API key dari newsapi.org |
| `FETCH_INTERVAL_MINUTES` | 15 | Interval auto-fetch |
| `CACHE_TTL_MINUTES` | 10 | TTL cache |
| `ALLOWED_ORIGINS` | * | CORS whitelist |
| `DB_PATH` | ./data/news.db | Path database SQLite |
| `MAX_ARTICLES_PER_CATEGORY` | 50 | Batas artikel per kategori |

---

## 🛠️ Troubleshooting

**RSS tidak bisa diakses**
Beberapa RSS mungkin memerlukan User-Agent atau memblokir request dari server. Ini normal — sistem akan tetap berjalan dengan sumber lain yang berhasil.

**NewsAPI mengembalikan error 426**
Kamu menggunakan API key gratis dari IP yang sama terlalu sering. Tunggu beberapa saat.

**Database error di Railway**
Railway free tier tidak punya persistent disk. Tambahkan Volume di dashboard Railway atau gunakan Render.

---

## 📄 Lisensi

MIT — bebas digunakan dan dimodifikasi.
