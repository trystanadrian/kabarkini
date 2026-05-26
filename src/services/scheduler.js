// src/services/scheduler.js
// Cron job untuk fetch berita secara otomatis setiap N menit

const cron = require('node-cron');
const { fetchAllRss } = require('./rssFetcher');
const { fetchAllNewsApi } = require('./newsApiFetcher');
const { pruneOldArticles, enforceMaxPerCategory, setMeta, getMeta } = require('../utils/database');

const INTERVAL = parseInt(process.env.FETCH_INTERVAL_MINUTES || '15', 10);
const MAX_PER_CAT = parseInt(process.env.MAX_ARTICLES_PER_CATEGORY || '50', 10);

let isRunning = false;
let lastRun = null;
let schedulerTask = null;

async function runFetchCycle() {
  if (isRunning) {
    console.log('[Scheduler] Fetch sedang berjalan, lewati...');
    return;
  }

  isRunning = true;
  const startTime = Date.now();
  console.log(`\n${'='.repeat(50)}`);
  console.log(`[Scheduler] Mulai fetch cycle — ${new Date().toLocaleString('id-ID')}`);
  console.log(`${'='.repeat(50)}`);

  try {
    // Jalankan RSS dan NewsAPI secara paralel
    const [rssResults, newsApiResults] = await Promise.all([
      fetchAllRss(),
      fetchAllNewsApi(),
    ]);

    // Bersihkan artikel lama
    const pruned = pruneOldArticles();
    if (pruned > 0) console.log(`[DB] Hapus ${pruned} artikel lama (>3 hari)`);

    // Batasi artikel per kategori
    enforceMaxPerCategory(MAX_PER_CAT);

    const totalAdded = [
      ...rssResults,
      ...newsApiResults,
    ].reduce((sum, r) => sum + (r?.added || 0), 0);

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    lastRun = new Date();

    setMeta('last_fetch', lastRun.toISOString());
    setMeta('last_fetch_added', String(totalAdded));

    console.log(`\n[Scheduler] Selesai dalam ${elapsed}s — Total ${totalAdded} artikel baru`);
    console.log(`[Scheduler] Fetch berikutnya dalam ${INTERVAL} menit\n`);
  } catch (err) {
    console.error('[Scheduler] Error:', err.message);
  } finally {
    isRunning = false;
  }
}

function startScheduler() {
  // Buat cron expression berdasarkan interval menit
  // Misal 15 menit = "*/15 * * * *"
  const cronExpr = `*/${INTERVAL} * * * *`;

  console.log(`[Scheduler] Dimulai — fetch setiap ${INTERVAL} menit (${cronExpr})`);

  schedulerTask = cron.schedule(cronExpr, runFetchCycle, {
    scheduled: true,
    timezone: 'Asia/Jakarta',
  });

  // Langsung fetch saat server pertama kali start
  console.log('[Scheduler] Fetch awal saat startup...');
  runFetchCycle();

  return schedulerTask;
}

function stopScheduler() {
  if (schedulerTask) {
    schedulerTask.stop();
    console.log('[Scheduler] Dihentikan');
  }
}

function getStatus() {
  return {
    isRunning,
    lastRun: lastRun?.toISOString() || null,
    interval: INTERVAL,
    nextRun: lastRun
      ? new Date(lastRun.getTime() + INTERVAL * 60 * 1000).toISOString()
      : null,
  };
}

// Trigger manual fetch (dipanggil dari API endpoint)
async function triggerManualFetch() {
  if (isRunning) {
    return { success: false, message: 'Fetch sedang berjalan, coba lagi sebentar' };
  }
  runFetchCycle(); // jalankan tanpa await agar response cepat
  return { success: true, message: 'Fetch dimulai di background' };
}

module.exports = { startScheduler, stopScheduler, getStatus, triggerManualFetch };
