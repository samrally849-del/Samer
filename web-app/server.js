'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const {
  INSTRUMENTS,
  TIMEFRAMES,
  InstrumentCategory,
  findInstrumentBySymbol,
  findTimeframe,
  formatPrice
} = require('./server/instruments');
const {
  syncWithBrokerPrice,
  calculateRecommendedLotSize,
  computeMarketSentiment
} = require('./server/indicatorEngine');
const {
  analyzeLiveSignal,
  analyzeManualSignal,
  fetchCurrencyStrengthDashboard,
  evaluateNewsAndImpact,
  testProviderConnection,
  sendTelegramMessage,
  analyzeChartScreenshot,
  recordTradeOutcome,
  fetchMarketHeatmap,
  fetchTradingFloorFeeds,
  scanNewsHunterEvents
} = require('./server/marketDataService');
const {
  detectDarkPoolLiquidityZones,
  buildOracleScenario,
  buildRoyalDecree,
  buildMultiDimensionalPrediction,
  captureHistoricalKineticSnapshot,
  findKineticMemoryMatch,
  calculateSmartMoneyPulse
} = require('./server/sciFiEngine');

function loadEnvFile(envPath) {
  try {
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch (_) {
    // Ignore optional .env read errors
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('حجم الطلب يتجاوز الحد المسموح به.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch (_) {
        reject(new Error('صيغة JSON غير صالحة.'));
      }
    });
    req.on('error', () => reject(new Error('تعذر قراءة بيانات الطلب.')));
  });
}

function serveStaticAsset(res, reqPathname) {
  const safePath = path.normalize(reqPathname === '/' ? '/index.html' : reqPathname).replace(/^(\.\.(\/|\\|$))+/, '');
  let targetFile = path.join(PUBLIC_DIR, safePath);
  if (!targetFile.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { ok: false, error: 'Forbidden' });
    return;
  }
  if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
    targetFile = path.join(PUBLIC_DIR, 'index.html');
  }
  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const data = fs.readFileSync(targetFile);
  res.writeHead(200, {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN'
  });
  res.end(data);
}

function createAppServer() {
  return http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname;

    // Basic CORS headers for Chrome & cross-origin local testing
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    try {
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          app: 'Samer AI Signal Radar',
          timestamp: new Date().toISOString()
        });
      }

      if (pathname === '/api/catalog' && req.method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          instruments: INSTRUMENTS,
          timeframes: TIMEFRAMES,
          categories: Object.values(InstrumentCategory)
        });
      }

      if (pathname === '/api/signal/live' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const analysis = await analyzeLiveSignal(body);
        const lotSize = calculateRecommendedLotSize({
          accountBalanceUsd: Number(body.accountBalanceUsd ?? 200),
          riskPercent: Number(body.riskPercent ?? 1.0),
          entryPrice: analysis.signal.entryPrice,
          stopLoss: analysis.signal.stopLoss,
          instrument: analysis.signal.instrument
        });
        return sendJson(res, 200, {
          ok: true,
          signal: analysis.signal,
          candles: analysis.candles,
          recommendedLotSize: lotSize,
          sentiment: analysis.sentiment,
          darkPoolZones: detectDarkPoolLiquidityZones(analysis.candles, analysis.signal.currentPrice),
          oracleScenario: buildOracleScenario(analysis.signal),
          royalDecree: buildRoyalDecree(analysis.signal),
          multiDimPrediction: buildMultiDimensionalPrediction(analysis.signal, analysis.candles),
          kineticMemoryMatch: findKineticMemoryMatch(analysis.candles, analysis.signal.instrument, body.storedPatterns || []),
          kineticSnapshot: captureHistoricalKineticSnapshot(analysis.candles, analysis.signal.instrument, analysis.signal.timeframe.shortLabel),
          smartMoneyPulse: calculateSmartMoneyPulse(analysis.signal, analysis.candles),
          brokerReferencePrice: analysis.brokerReferencePrice ?? null
        });
      }

      if (pathname === '/api/signal/manual' && req.method === 'POST') {
        const body = await readJsonBody(req, 1024 * 1024);
        const analysis = await analyzeManualSignal(body);
        const lotSize = calculateRecommendedLotSize({
          accountBalanceUsd: Number(body.accountBalanceUsd ?? 200),
          riskPercent: Number(body.riskPercent ?? 1.0),
          entryPrice: analysis.signal.entryPrice,
          stopLoss: analysis.signal.stopLoss,
          instrument: analysis.signal.instrument
        });
        return sendJson(res, 200, {
          ok: true,
          signal: analysis.signal,
          candles: analysis.candles,
          recommendedLotSize: lotSize,
          sentiment: analysis.sentiment,
          darkPoolZones: detectDarkPoolLiquidityZones(analysis.candles, analysis.signal.currentPrice),
          oracleScenario: buildOracleScenario(analysis.signal),
          royalDecree: buildRoyalDecree(analysis.signal),
          multiDimPrediction: buildMultiDimensionalPrediction(analysis.signal, analysis.candles),
          kineticMemoryMatch: findKineticMemoryMatch(analysis.candles, analysis.signal.instrument, body.storedPatterns || []),
          kineticSnapshot: captureHistoricalKineticSnapshot(analysis.candles, analysis.signal.instrument, analysis.signal.timeframe.shortLabel),
          smartMoneyPulse: calculateSmartMoneyPulse(analysis.signal, analysis.candles)
        });
      }

      if (pathname === '/api/signal/sync-mt5' && req.method === 'POST') {
        const body = await readJsonBody(req, 512 * 1024);
        const synced = syncWithBrokerPrice(body.signal, Number(body.brokerPrice));
        const lotSize = calculateRecommendedLotSize({
          accountBalanceUsd: Number(body.accountBalanceUsd ?? 200),
          riskPercent: Number(body.riskPercent ?? 1.0),
          entryPrice: synced.entryPrice,
          stopLoss: synced.stopLoss,
          instrument: synced.instrument
        });
        return sendJson(res, 200, {
          ok: true,
          signal: synced,
          recommendedLotSize: lotSize,
          sentiment: computeMarketSentiment(synced)
        });
      }

      if (pathname === '/api/currency-strength' && req.method === 'GET') {
        const dashboard = await fetchCurrencyStrengthDashboard();
        return sendJson(res, 200, { ok: true, dashboard });
      }

      if (pathname === '/api/news-impact' && req.method === 'POST') {
        const body = await readJsonBody(req, 1024 * 1024);
        const newsState = await evaluateNewsAndImpact(body);
        return sendJson(res, 200, { ok: true, newsState });
      }

      if (pathname === '/api/settings/test-provider' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const message = await testProviderConnection(body);
        return sendJson(res, 200, { ok: true, message });
      }

      if (pathname === '/api/telegram/test' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const message = await sendTelegramMessage(
          body.botToken,
          body.chatId,
          '✅ تم ربط رادار الإشارات (Samer AI Web) بنجاح مع حسابك على Telegram.'
        );
        return sendJson(res, 200, { ok: true, message });
      }

      if (pathname === '/api/telegram/send' && req.method === 'POST') {
        const body = await readJsonBody(req, 512 * 1024);
        const sig = body.signal;
        if (!sig) throw new Error('لا توجد إشارة لإرسالها.');
        const dec = sig.instrument?.decimals ?? 2;
        const dirEmoji =
          sig.direction === 'BULLISH'
            ? '🟢 صاعد (شراء)'
            : sig.direction === 'BEARISH'
            ? '🔴 هابط (بيع)'
            : '🟡 محايد';
        const text = [
          '⚡ إشارة جديدة — رادار الإشارات (Web)',
          `📌 الزوج: ${sig.instrument.symbol} (${sig.timeframe.shortLabel})`,
          `📊 الاتجاه: ${dirEmoji} • الثقة: ${sig.confidencePercent}%`,
          '━━━━━━━━━━━━━━',
          `🎯 الدخول: ${formatPrice(sig.entryPrice, dec)}`,
          `🛑 وقف الخسارة: ${formatPrice(sig.stopLoss, dec)}`,
          `💰 الهدف: ${formatPrice(sig.takeProfit, dec)}`,
          `⚖️ العائد / المخاطرة: 1:${Number(sig.riskRewardRatio).toFixed(1)}`,
          `📦 حجم اللوت المقترح: ${Number(body.recommendedLotSize || 0.01).toFixed(2)}`,
          '━━━━━━━━━━━━━━',
          sig.strongForecastArabic,
          sig.invalidationArabic
        ].join('\n');

        const message = await sendTelegramMessage(body.botToken, body.chatId, text);
        return sendJson(res, 200, { ok: true, message });
      }

      if (pathname === '/api/trade/outcome' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const inst = findInstrumentBySymbol(body.symbol);
        const state = recordTradeOutcome(inst.symbol, Boolean(body.isWin));
        return sendJson(res, 200, { ok: true, weightState: state });
      }

      if (pathname === '/api/chart/analyze' && req.method === 'POST') {
        const body = await readJsonBody(req, 10 * 1024 * 1024);
        const report = await analyzeChartScreenshot(body);
        return sendJson(res, 200, { ok: true, report });
      }

      if (pathname === '/api/scifi/heatmap' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const data = await fetchMarketHeatmap(body);
        return sendJson(res, 200, { ok: true, ...data });
      }

      if (pathname === '/api/scifi/trading-floor' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const data = await fetchTradingFloorFeeds(body);
        return sendJson(res, 200, { ok: true, ...data });
      }

      if (pathname === '/api/scifi/news-hunter' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const data = await scanNewsHunterEvents(body);
        return sendJson(res, 200, { ok: true, ...data });
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { ok: false, error: 'نقطة النهاية غير موجودة.' });
      }

      if (req.method === 'GET' || req.method === 'HEAD') {
        return serveStaticAsset(res, pathname);
      }

      return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    } catch (err) {
      return sendJson(res, 400, {
        ok: false,
        error: err?.message || 'حدث خطأ أثناء معالجة الطلب.'
      });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`Samer AI Signal Radar Web Server running at http://localhost:${port}`);
  });
}

module.exports = { createAppServer, findInstrumentBySymbol, findTimeframe };
