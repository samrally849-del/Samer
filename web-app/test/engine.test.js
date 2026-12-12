'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { createAppServer, findInstrumentBySymbol, findTimeframe } = require('../server');
const {
  SignalDirection,
  MarketSentimentLevel,
  MAX_BROKER_DIFF_PERCENT,
  PRICE_MISMATCH_WARNING_ARABIC,
  evaluatePriceAccuracy,
  analyzeCandles,
  analyzeManualPrice,
  syncWithBrokerPrice,
  calculateRecommendedLotSize,
  computeMarketSentiment
} = require('../server/indicatorEngine');

function generateCandles({ count = 120, startPrice = 3000, step = 1.8, spikeLast = 0 }) {
  const out = [];
  let price = startPrice;
  for (let i = 0; i < count; i++) {
    const isSpike = spikeLast !== 0 && i === count - 1;
    const delta = isSpike ? spikeLast : step + ((i % 3) - 1) * 0.25;
    const open = price;
    const close = open + delta;
    const wick = isSpike ? Math.abs(spikeLast) * 0.15 : 0.9;
    const high = Math.max(open, close) + wick;
    const low = Math.min(open, close) - wick;
    out.push({
      datetime: `2026-12-06 ${String(Math.floor(i / 4) % 24).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}:00`,
      open,
      high,
      low,
      close,
      volume: isSpike ? 9500 : 1200 + i * 5
    });
    price = close;
  }
  return out;
}

test('analyzeCandles returns 7 safety filters and detects uptrend + downtrend', () => {
  const gold = findInstrumentBySymbol('XAU/USD');
  const h1 = findTimeframe('1h');

  const bullCandles = generateCandles({ count: 120, startPrice: 3000, step: 2.2 });
  const bullRes = analyzeCandles({
    instrument: gold,
    timeframe: h1,
    candles: bullCandles,
    utcHourOverride: 13
  });
  assert.equal(bullRes.safetyFilters.length, 7);
  assert.equal(bullRes.direction, SignalDirection.BULLISH);
  assert.ok(bullRes.confidencePercent >= 50);
  assert.ok(bullRes.takeProfit > bullRes.entryPrice);
  assert.ok(bullRes.stopLoss < bullRes.entryPrice);

  const bearCandles = [];
  let bp = 3250;
  for (let i = 0; i < 120; i++) {
    // Realistic downtrend with periodic bounces so RSI remains in bearish trend zone (35..48), not oversold bounce
    const delta = i % 5 === 1 ? 2.4 : -1.5;
    const open = bp;
    const close = open + delta;
    bearCandles.push({
      datetime: `2026-12-06 ${String(Math.floor(i / 4) % 24).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}:00`,
      open,
      high: Math.max(open, close) + 0.6,
      low: Math.min(open, close) - 0.6,
      close,
      volume: 1400
    });
    bp = close;
  }
  const bearRes = analyzeCandles({
    instrument: gold,
    timeframe: h1,
    candles: bearCandles,
    utcHourOverride: 13
  });
  assert.equal(bearRes.safetyFilters.length, 7);
  assert.equal(bearRes.direction, SignalDirection.BEARISH);
  assert.ok(bearRes.takeProfit < bearRes.entryPrice);
  assert.ok(bearRes.stopLoss > bearRes.entryPrice);
});

test('detects 5x whale spike on H1 and kill candle neutral lock on M15', () => {
  const gold = findInstrumentBySymbol('XAU/USD');
  const h1 = findTimeframe('1h');
  const m15 = findTimeframe('15m');

  const spikeCandles = generateCandles({ count: 60, startPrice: 3000, step: 0.6, spikeLast: 26.0 });
  const h1Spike = analyzeCandles({
    instrument: gold,
    timeframe: h1,
    candles: spikeCandles,
    utcHourOverride: 14
  });
  assert.equal(h1Spike.indicators.whaleDetected, true);

  const m15Kill = analyzeCandles({
    instrument: gold,
    timeframe: m15,
    candles: spikeCandles,
    utcHourOverride: 14
  });
  assert.equal(m15Kill.direction, SignalDirection.NEUTRAL);
  assert.equal(m15Kill.confidencePercent, 45);
});

test('manual price analysis, MT5 sync, lot sizing, and market sentiment states work accurately', () => {
  const gold = findInstrumentBySymbol('XAU/USD');
  const h1 = findTimeframe('1h');

  const manual = analyzeManualPrice({
    instrument: gold,
    timeframe: h1,
    manualPrice: 3120,
    optionalHigh: 3130,
    optionalLow: 3090,
    optionalPrevClose: 3100
  });
  assert.equal(manual.safetyFilters.length, 7);
  assert.equal(manual.direction, SignalDirection.BULLISH);

  const synced = syncWithBrokerPrice(manual, 3125);
  assert.equal(synced.isMt5Synced, true);
  assert.equal(synced.entryPrice, 3125);

  const lot = calculateRecommendedLotSize({
    accountBalanceUsd: 1000,
    riskPercent: 1.0,
    entryPrice: 3125,
    stopLoss: 3115,
    instrument: gold
  });
  assert.ok(lot >= 0.01);

  const explosive = computeMarketSentiment({
    ...manual,
    confidencePercent: 92
  });
  assert.equal(explosive.key, MarketSentimentLevel.EXPLOSIVE.key);

  const choppy = computeMarketSentiment({
    ...manual,
    confidencePercent: 55,
    direction: SignalDirection.NEUTRAL,
    indicators: { ...manual.indicators, atr14: 8.0, adx14: 15.0, fearGreedScore: 50 }
  });
  assert.equal(choppy.key, MarketSentimentLevel.CHOPPY.key);
});

function httpRequest(port, method, reqPath, bodyObj = null) {
  return new Promise((resolve, reject) => {
    const body = bodyObj ? JSON.stringify(bodyObj) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers: body
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(body)
            }
          : {}
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            text: Buffer.concat(chunks).toString('utf8')
          });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

test('HTTP server serves Chrome UI and REST endpoints cleanly', async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const health = await httpRequest(port, 'GET', '/api/health');
    assert.equal(health.status, 200);
    const healthJson = JSON.parse(health.text);
    assert.equal(healthJson.ok, true);

    const catalog = await httpRequest(port, 'GET', '/api/catalog');
    assert.equal(catalog.status, 200);
    const catalogJson = JSON.parse(catalog.text);
    assert.ok(catalogJson.instruments.length >= 25);
    assert.equal(catalogJson.timeframes.length, 12);

    const html = await httpRequest(port, 'GET', '/');
    assert.equal(html.status, 200);
    assert.match(html.text, /BEAST STARK HUD/);
    assert.match(html.text, /Orbitron/);
    assert.match(html.text, /id="holo-grid-bg"/);
    assert.match(html.text, /id="holo-scanline"/);
    assert.match(html.text, /id="view-holographic_desk"/);
    assert.match(html.text, /id="view-chat"/);
    assert.match(html.text, /الدردشة الذكية/);
    assert.match(html.text, /قاعة العرش/);
    assert.match(html.text, /id="sentiment-bar"/);

    const manualResp = await httpRequest(port, 'POST', '/api/signal/manual', {
      symbol: 'XAU/USD',
      timeframe: '1h',
      manualPrice: 3115,
      optionalHigh: 3125,
      optionalLow: 3090,
      accountBalanceUsd: 500,
      riskPercent: 1.0
    });
    assert.equal(manualResp.status, 200);
    const manualJson = JSON.parse(manualResp.text);
    assert.equal(manualJson.ok, true);
    assert.equal(manualJson.signal.safetyFilters.length, 7);
    assert.ok(manualJson.sentiment?.key);
    assert.ok(manualJson.royalDecree && typeof manualJson.royalDecree.headlineArabic === 'string');

    const syncResp = await httpRequest(port, 'POST', '/api/signal/sync-mt5', {
      signal: manualJson.signal,
      brokerPrice: 3118.5,
      accountBalanceUsd: 500,
      riskPercent: 1.0
    });
    assert.equal(syncResp.status, 200);
    const syncJson = JSON.parse(syncResp.text);
    assert.equal(syncJson.signal.entryPrice, 3118.5);
    assert.equal(syncJson.signal.isMt5Synced, true);
    assert.ok(Array.isArray(manualJson.darkPoolZones));
    assert.ok(manualJson.oracleScenario && manualJson.oracleScenario.upProbabilityPercent + manualJson.oracleScenario.downProbabilityPercent === 100);
    assert.ok(manualJson.multiDimPrediction && manualJson.multiDimPrediction.expectedCandles >= 2 && manualJson.multiDimPrediction.pullbackProbabilityPercent >= 12);
    assert.ok(manualJson.kineticMemoryMatch && manualJson.kineticMemoryMatch.summaryMessageArabic.includes('هذا النمط مشابه لتاريخ'));
    assert.ok(manualJson.smartMoneyPulse && manualJson.smartMoneyPulse.pulseScore >= 0 && manualJson.smartMoneyPulse.pulseScore <= 100);

    const hunterResp = await httpRequest(port, 'POST', '/api/scifi/news-hunter', {
      customHeadline: 'Urgent Fed emergency decision during War escalation'
    });
    assert.equal(hunterResp.status, 200);
    const hunterJson = JSON.parse(hunterResp.text);
    assert.equal(hunterJson.alert.hasDanger, true);
    assert.equal(hunterJson.alert.voiceWarningArabic, 'بيست يحذرك: هناك خبر خطير الآن، لا تتداول!');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

const {
  buildHeatmapTile,
  detectDarkPoolLiquidityZones,
  scanNewsForDanger,
  evaluateMonitoredTradeReversal,
  buildOracleScenario,
  calculateDreamProjection,
  buildDigitalTwinProfile,
  buildRoyalDecree,
  buildBeastThroneWisdom,
  buildMultiDimensionalPrediction,
  captureHistoricalKineticSnapshot,
  findKineticMemoryMatch,
  calculateSmartMoneyPulse
} = require('../server/sciFiEngine');

test('sciFiEngine computes heatmap, dark pools, news hunter, twin, oracle, throne decree, and dream math', () => {
  const gold = findInstrumentBySymbol('XAU/USD');
  const h1 = findTimeframe('1h');
  const candles = generateCandles({ count: 50, startPrice: 3000, step: 1.9, spikeLast: 18.0 });

  const tile = buildHeatmapTile(gold, candles);
  assert.equal(tile.direction, SignalDirection.BULLISH);
  assert.ok(tile.strengthScore > 20);

  const pools = detectDarkPoolLiquidityZones(candles, 3120);
  assert.ok(pools.length >= 1);

  const newsAlert = scanNewsForDanger([], 'Market Crash warning after Fed speech');
  assert.equal(newsAlert.hasDanger, true);

  const bullSignal = analyzeCandles({ instrument: gold, timeframe: h1, candles, utcHourOverride: 13 });
  const oracle = buildOracleScenario(bullSignal);
  assert.equal(oracle.upProbabilityPercent + oracle.downProbabilityPercent, 100);

  const decree = buildRoyalDecree({ ...bullSignal, confidencePercent: 90, direction: 'BULLISH' });
  assert.equal(decree.isActive, true);
  assert.equal(decree.headlineArabic, 'مرسوم ملكي: الحيتان تشتري الآن، استعد للهجوم');

  const wisdom = buildBeastThroneWisdom({ winCount: 4, lossCount: 1, consecutiveLosses: 0, riskPercent: 1.0 });
  assert.ok(wisdom.adviceArabic.includes('4 صفقات رابحة'));

  const flagged = evaluateMonitoredTradeReversal(
    { symbol: 'XAU/USD', direction: 'BEARISH', entryPrice: 3090, stopLoss: 3095 },
    bullSignal
  );
  assert.equal(flagged.isReversingAgainstUser, true);

  const dream = calculateDreamProjection({ startingBalanceUsd: 1000, winRatePercent: 68, riskPercent: 1.5, riskReward: 2.2 });
  assert.equal(dream.curvePoints.length, 13);
  assert.ok(dream.oneYearBalanceUsd > 1000);

  const twin = buildDigitalTwinProfile({ winCount: 2, lossCount: 4, consecutiveLosses: 2, riskPercent: 2.0 });
  assert.equal(twin.stateKey, 'EMOTIONAL');

  const multiDim = buildMultiDimensionalPrediction(bullSignal, candles);
  assert.ok(multiDim.expectedCandles >= 2 && multiDim.expectedCandles <= 28);
  assert.ok(multiDim.pullbackProbabilityPercent >= 12 && multiDim.pullbackProbabilityPercent <= 89);

  const snap = captureHistoricalKineticSnapshot(candles, gold, '1h');
  assert.ok(snap && snap.pipMove >= 1);
  const kMatch = findKineticMemoryMatch(candles, gold, [snap]);
  assert.ok(kMatch.summaryMessageArabic.includes('هذا النمط مشابه لتاريخ'));

  const pulse = calculateSmartMoneyPulse(bullSignal, candles);
  assert.ok(pulse.pulseScore >= 55 && pulse.pulseScore <= 97);
  assert.equal(pulse.buyingPressurePercent + pulse.sellingPressurePercent, 100);
});

test('price accuracy guard blocks >0.1% broker diff (3806.60 vs 3781.65) and MT5 sync clears it', () => {
  assert.equal(MAX_BROKER_DIFF_PERCENT, 0.1);
  assert.equal(PRICE_MISMATCH_WARNING_ARABIC, '⚠️ فرق السعر كبير! تحقق من المزامنة');

  const blocked = evaluatePriceAccuracy(3806.60, 3781.65);
  assert.equal(blocked.isBlocked, true);
  assert.ok(blocked.diffPercent > 0.1);
  assert.equal(blocked.warningMessage, '⚠️ فرق السعر كبير! تحقق من المزامنة');

  const allowed = evaluatePriceAccuracy(3781.80, 3781.65);
  assert.equal(allowed.isBlocked, false);
  assert.ok(allowed.diffPercent <= 0.1);
  assert.equal(allowed.warningMessage, null);

  const gold = findInstrumentBySymbol('XAU/USD');
  const m15 = findTimeframe('15m');
  const candles = generateCandles({ count: 60, startPrice: 3740, step: 1.1 });
  const sig = analyzeCandles({ instrument: gold, timeframe: m15, candles, sourceBadge: 'Live Price from: Deriv' });
  assert.equal(sig.sourceBadge, 'Live Price from: Deriv');

  const slDist = Math.abs(sig.entryPrice - sig.stopLoss);
  const tpDist = Math.abs(sig.takeProfit - sig.entryPrice);
  const synced = syncWithBrokerPrice(sig, 3781.65);
  assert.equal(synced.currentPrice, 3781.65);
  assert.equal(synced.entryPrice, 3781.65);
  assert.ok(Math.abs(Math.abs(synced.entryPrice - synced.stopLoss) - slDist) < 0.05);
  assert.ok(Math.abs(Math.abs(synced.takeProfit - synced.entryPrice) - tpDist) < 0.05);
  assert.equal(synced.sourceBadge, 'MT5 مُزامَن • Live Price from: MT5');

  const postSyncCheck = evaluatePriceAccuracy(synced.currentPrice, 3781.65);
  assert.equal(postSyncCheck.isBlocked, false);
  assert.equal(postSyncCheck.diffPercent, 0);
});

