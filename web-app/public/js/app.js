'use strict';

(function () {
  const STORAGE_KEY = 'samer_ai_web_settings_v1';

  function loadStoredSettings() {
    const defaults = {
      dataProvider: 'DERIV',
      twelveDataApiKey: '',
      derivAppId: '1089',
      derivApiToken: '',
      preferFreeLiveFeed: false,
      targetRiskReward: 2.4,
      atrStopMultiplier: 1.5,
      telegramBotToken: '',
      telegramChatId: '',
      accountBalanceUsd: 200,
      riskPercent: 1.0,
      newsShieldEnabled: true
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      return { ...defaults, ...JSON.parse(raw) };
    } catch (_) {
      return defaults;
    }
  }

  function persistSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (_) {}
  }

  const SCIFI_STORAGE_KEY = 'samer_ai_web_scifi_v1';

  function loadSciFiStorage() {
    const defaults = {
      prophecies: [],
      monitoredTrades: [],
      vaultEntries: [],
      kineticPatterns: [],
      vaultPinHash: '',
      winCount: 0,
      lossCount: 0,
      consecutiveLosses: 0,
      lockedUntilMs: 0
    };
    try {
      const raw = localStorage.getItem(SCIFI_STORAGE_KEY);
      if (!raw) return defaults;
      return { ...defaults, ...JSON.parse(raw) };
    } catch (_) {
      return defaults;
    }
  }

  function saveSciFiStorage(sciFi) {
    try {
      localStorage.setItem(
        SCIFI_STORAGE_KEY,
        JSON.stringify({
          prophecies: (sciFi.prophecies || []).slice(0, 20),
          monitoredTrades: (sciFi.monitoredTrades || []).slice(0, 15),
          vaultEntries: (sciFi.vaultEntries || []).slice(0, 40),
          kineticPatterns: (sciFi.kineticPatterns || []).slice(0, 60),
          vaultPinHash: sciFi.vaultPinHash || '',
          winCount: sciFi.winCount || 0,
          lossCount: sciFi.lossCount || 0,
          consecutiveLosses: sciFi.consecutiveLosses || 0,
          lockedUntilMs: sciFi.lockedUntilMs || 0
        })
      );
    } catch (_) {}
  }

  const CHAT_STORAGE_KEY = 'samer_ai_web_chat_v1';
  const MAX_CHAT_HISTORY = 10;

  function loadChatStorage() {
    try {
      const raw = localStorage.getItem(CHAT_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(-MAX_CHAT_HISTORY) : null;
    } catch (_) {
      return null;
    }
  }

  function saveChatStorage(messages) {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify((messages || []).slice(-MAX_CHAT_HISTORY)));
    } catch (_) {}
  }

  function buildInitialChatWelcome() {
    const nowTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return [
      {
        id: Date.now(),
        isUser: false,
        text: [
          'أهلاً بك في شات التحليل الداخلي (BEAST Engine) 🛡️',
          'أعمل حصرياً على محرك المؤشرات الداخلي والفلاتر السبعة الذهبية بدون أي واجهات ذكاء خارجية.',
          '',
          'جرّب كتابة أو نطق:',
          '• حلل الذهب 15 دقيقة',
          '• حلل اليورو 5 دقائق',
          '• حلل الباوند ساعة'
        ].join('\n'),
        timestampDisplay: nowTime
      }
    ];
  }

  async function sha256Hex(text) {
    const buf = new TextEncoder().encode(`BEAST_VAULT_SALT_V1:${text}`);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function computeDreamLocal(params) {
    const start = Math.max(50, Number(params.balance) || 1000);
    const wr = Math.max(0.3, Math.min(0.85, (Number(params.winRate) || 68) / 100));
    const rf = Math.max(0.0025, Math.min(0.05, (Number(params.riskPct) || 1.5) / 100));
    const rr = Math.max(1.2, Math.min(4.0, Number(params.rr) || 2.2));
    const perTrade = wr * rf * rr - (1 - wr) * rf;
    const mult = Math.max(0.75, Math.min(1.45, Math.pow(1 + perTrade, 18)));
    const curvePoints = [];
    for (let m = 0; m <= 12; m++) {
      curvePoints.push({ monthIndex: m, label: m === 0 ? 'الآن' : `ش${m}`, balanceUsd: start * Math.pow(mult, m) });
    }
    const oneYearBalanceUsd = curvePoints[curvePoints.length - 1].balanceUsd;
    const monthlyGrowthPercent = (mult - 1) * 100;
    return {
      startingBalanceUsd: start,
      oneYearBalanceUsd,
      monthlyGrowthPercent,
      curvePoints,
      summaryArabic:
        monthlyGrowthPercent > 0
          ? `إذا واصلت الانضباط بنفس نسبة النجاح (${Math.round(params.winRate)}%)، قد يصل رصيدك إلى $${Math.round(oneYearBalanceUsd).toLocaleString('en-US')} خلال سنة واحدة.`
          : 'حسّن العائد للمخاطرة لتحقيق نمو متراكم إيجابي.'
    };
  }

  function computeTwinLocal(sciFi, riskPercent) {
    const total = (sciFi.winCount || 0) + (sciFi.lossCount || 0);
    const riskScore = Math.max(
      8,
      Math.min(
        98,
        (sciFi.consecutiveLosses || 0) * 28 + (riskPercent > 2.5 ? 22 : 0) + (total >= 4 && sciFi.lossCount > sciFi.winCount ? 20 : 0)
      )
    );
    let stateKey = 'DISCIPLINED';
    let stateArabic = 'منضبط ومستقر 🟢';
    let warningArabic = 'توأمك الرقمي مطمئن: أسلوبك الحالي متزن وتنضبط لقواعد الفلاتر السبعة.';
    let coachingTipArabic = 'استمر بتوثيق أفضل صفقاتك في خزانة الأسرار.';
    if ((sciFi.consecutiveLosses || 0) >= 2 || riskScore >= 65) {
      stateKey = 'EMOTIONAL';
      stateArabic = 'تداول عاطفي خطير 🔴';
      warningArabic = `توأمك الرقمي يحذرك: لاحظت خسائر متتالية (${sciFi.consecutiveLosses}) — خطر التداول الانتقامي مرتفع!`;
      coachingTipArabic = 'القاعدة الذهبية: صفقتان خاسرتان = توقف فوري ومراجعة الشارت.';
    } else if ((sciFi.consecutiveLosses || 0) === 1 || riskPercent > 2.0 || riskScore >= 38) {
      stateKey = 'CAUTIOUS';
      stateArabic = 'متوتر قليلاً — التزم بالخطة 🟡';
      warningArabic = `توأمك الرقمي يراقبك: التزم بنسبة مخاطرة ثابتة (${Number(riskPercent).toFixed(1)}%).`;
      coachingTipArabic = 'ركز فقط على صفقات بثقة 80%+ وتوافق 5/7 فلاتر.';
    }
    return {
      stateKey,
      stateArabic,
      emotionalRiskScore: riskScore,
      winCount: sciFi.winCount || 0,
      lossCount: sciFi.lossCount || 0,
      consecutiveLosses: sciFi.consecutiveLosses || 0,
      warningArabic,
      coachingTipArabic
    };
  }

  const storedSciFi = loadSciFiStorage();

  const state = {
    route: 'holographic_desk',
    catalog: { instruments: [], timeframes: [], categories: [] },
    selectedSymbol: 'XAU/USD',
    selectedTimeframe: '1h',
    searchQuery: '',
    selectedCategory: 'ALL',
    inputMode: 'LIVE_MARKET',
    manualInputs: { price: '', high: '', low: '' },
    mt5PriceInput: '',
    brokerRefPrices: {},
    latestFeedBrokerRefPrice: null,
    signal: null,
    candles: [],
    recommendedLotSize: 0.01,
    darkPoolZones: [],
    oracleScenario: null,
    royalDecree: null,
    multiDimPrediction: null,
    kineticMemoryMatch: null,
    smartMoneyPulse: null,
    eagleEyeEnabled: false,
    sentiment: { key: 'CALM', messageArabic: 'السوق نائم... أنا أراقب' },
    lastSpokenSentimentKey: null,
    lastShockSignature: '',
    loadingSignal: false,
    errorMessage: null,
    newsState: null,
    currencyStrength: null,
    autoStream: true,
    candleCountdown: '00:00:00',
    thinkingStep: 5,
    isThinking: false,
    airplaneKey: 1,
    simulatedTrade: null,
    isSoundEnabled: true,
    beastListening: false,
    beastReplyBubble: window.SamerEffects.STARK_DESK_GREETING_ARABIC || window.SamerEffects.BEAST_GREETING_ARABIC,
    lastHeardTranscript: '',
    voiceError: null,
    selectedHoloFilterId: null,
    showDetailedWhy: false,
    chatMessages: loadChatStorage() || buildInitialChatWelcome(),
    chatAnalyzing: false,
    chatDictating: false,
    chatDraft: '',
    chatVoiceStatus: '',
    chartAnalysis: { loading: false, error: null, report: null },
    settings: loadStoredSettings(),
    testProviderMsg: null,
    testTelegramMsg: null,
    sciFi: {
      ...storedSciFi,
      hasVaultPin: Boolean(storedSciFi.vaultPinHash),
      vaultUnlocked: false,
      vaultError: '',
      heatmapTiles: [],
      whaleNodes: [],
      floorFeeds: {},
      floorNews: [],
      floorWindows: {
        'XAU/USD': { title: 'الذهب XAU/USD', x: 12, y: 12, w: 280, h: 210 },
        'EUR/USD': { title: 'اليورو EUR/USD', x: 306, y: 12, w: 280, h: 210 },
        'BTC/USD': { title: 'البيتكوين BTC/USD', x: 12, y: 236, w: 280, h: 210 },
        NEWS: { title: 'رادار الأخبار العالمي', x: 306, y: 236, w: 280, h: 210 }
      },
      newsHunterAlert: { hasDanger: false, severityArabic: 'الوضع مستقر 🟢', headline: 'جاري مسح الأخبار...' },
      newsHunterInput: '',
      dreamParams: { balance: 1000, winRate: 68, riskPct: 1.5, rr: 2.2 },
      dreamProjection: computeDreamLocal({ balance: 1000, winRate: 68, riskPct: 1.5, rr: 2.2 }),
      digitalTwin: computeTwinLocal(storedSciFi, 1.0)
    }
  };

  function showToast(msg) {
    const el = document.getElementById('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  async function apiPost(url, payload) {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || `HTTP ${resp.status}`);
    }
    return data;
  }

  async function apiGet(url) {
    const resp = await fetch(url);
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || `HTTP ${resp.status}`);
    }
    return data;
  }

  function updateTopSentimentBar() {
    const bar = document.getElementById('sentiment-bar');
    const txt = document.getElementById('sentiment-message');
    const btn = document.getElementById('sound-toggle-btn');
    if (bar && txt) {
      bar.classList.remove('sentiment-calm', 'sentiment-choppy', 'sentiment-explosive');
      const cls =
        state.sentiment.key === 'EXPLOSIVE'
          ? 'sentiment-explosive'
          : state.sentiment.key === 'CHOPPY'
          ? 'sentiment-choppy'
          : 'sentiment-calm';
      bar.classList.add(cls);
      txt.textContent = state.sentiment.messageArabic;
    }
    if (btn) {
      btn.textContent = state.isSoundEnabled ? '🔊' : '🔇';
    }
  }

  function evaluateSimTradePrice(newPrice, instrument) {
    const t = state.simulatedTrade;
    if (!t || t.status !== 'OPEN') return;
    if (t.symbol !== instrument.symbol) return;

    let nextStatus = 'OPEN';
    if (t.direction === 'BULLISH') {
      if (newPrice >= t.takeProfit) nextStatus = 'HIT_TARGET';
      else if (newPrice <= t.stopLoss) nextStatus = 'HIT_STOP_LOSS';
    } else if (t.direction === 'BEARISH') {
      if (newPrice <= t.takeProfit) nextStatus = 'HIT_TARGET';
      else if (newPrice >= t.stopLoss) nextStatus = 'HIT_STOP_LOSS';
    }

    const effPrice =
      nextStatus === 'HIT_TARGET' ? t.takeProfit : nextStatus === 'HIT_STOP_LOSS' ? t.stopLoss : newPrice;
    const signedDiff = t.direction === 'BEARISH' ? t.entryPrice - effPrice : effPrice - t.entryPrice;

    let pnlUsd;
    if (instrument.symbol.endsWith('/JPY')) {
      pnlUsd = (signedDiff / instrument.pipSize) * 6.8 * t.lotSize;
    } else if (instrument.category === 'CRYPTO' || instrument.category === 'INDICES') {
      pnlUsd = signedDiff * t.lotSize;
    } else {
      pnlUsd = signedDiff * instrument.contractSize * t.lotSize;
    }

    state.simulatedTrade = {
      ...t,
      currentPrice: effPrice,
      pnlUsd,
      status: nextStatus
    };

    if (nextStatus !== 'OPEN') {
      const isWin = nextStatus === 'HIT_TARGET';
      state.sciFi.winCount = (state.sciFi.winCount || 0) + (isWin ? 1 : 0);
      state.sciFi.lossCount = (state.sciFi.lossCount || 0) + (isWin ? 0 : 1);
      if (isWin) {
        state.sciFi.consecutiveLosses = 0;
      } else {
        state.sciFi.consecutiveLosses = (state.sciFi.consecutiveLosses || 0) + 1;
        if (state.sciFi.consecutiveLosses >= 3) {
          state.sciFi.lockedUntilMs = Date.now() + 24 * 60 * 60 * 1000;
          speakBeast('بيست يحميك: خذ استراحة، السوق لا يهرب');
        }
      }
      state.sciFi.digitalTwin = computeTwinLocal(state.sciFi, state.settings.riskPercent);
      saveSciFiStorage(state.sciFi);

      apiPost('/api/trade/outcome', {
        symbol: t.symbol,
        isWin
      }).catch(() => {});
    }
  }

  function evaluatePriceAccuracyLocal(appPrice, brokerPrice) {
    const a = Number(appPrice);
    const b = Number(brokerPrice);
    if (!Number.isFinite(a) || a <= 0 || !Number.isFinite(b) || b <= 0) {
      return { appPrice: a || 0, brokerPrice: null, diffPercent: 0, isBlocked: false, warningMessage: null };
    }
    const diffPercent = (Math.abs(a - b) / b) * 100.0;
    const isBlocked = diffPercent > 0.1;
    return {
      appPrice: a,
      brokerPrice: b,
      diffPercent,
      isBlocked,
      warningMessage: isBlocked ? '⚠️ فرق السعر كبير! تحقق من المزامنة' : null
    };
  }

  function applySignalPayload(data, { isSilent = false, announceVoice = false, brokerRefOverride = null } = {}) {
    state.signal = data.signal;
    if (brokerRefOverride != null) {
      state.latestFeedBrokerRefPrice = brokerRefOverride;
    } else if ('brokerReferencePrice' in data) {
      state.latestFeedBrokerRefPrice = data.brokerReferencePrice ?? null;
    }
    if (Array.isArray(data.candles) && data.candles.length > 0) {
      state.candles = data.candles;
    }
    state.recommendedLotSize = data.recommendedLotSize ?? 0.01;
    state.darkPoolZones = data.darkPoolZones || [];
    state.oracleScenario = data.oracleScenario || null;
    state.royalDecree = data.royalDecree || null;
    if (data.multiDimPrediction) state.multiDimPrediction = data.multiDimPrediction;
    if (data.kineticMemoryMatch) state.kineticMemoryMatch = data.kineticMemoryMatch;
    if (data.smartMoneyPulse) state.smartMoneyPulse = data.smartMoneyPulse;
    if (data.kineticSnapshot) {
      const existing = state.sciFi.kineticPatterns || [];
      if (!existing.some((p) => p.id === data.kineticSnapshot.id)) {
        state.sciFi.kineticPatterns = [data.kineticSnapshot, ...existing].slice(0, 60);
        saveSciFiStorage(state.sciFi);
      }
    }
    state.errorMessage = null;

    if (data.sentiment) {
      const prevKey = state.lastSpokenSentimentKey;
      state.sentiment = data.sentiment;
      if (prevKey && prevKey !== data.sentiment.key && state.isSoundEnabled) {
        window.SamerEffects.speakArabic(data.sentiment.messageArabic);
      }
      state.lastSpokenSentimentKey = data.sentiment.key;
    }

    const priceGuard = actions.getPriceAccuracyCheck(data.signal);

    // 90%+ Glitch & Shake Shock Effect (suppressed when blocked by > 0.1% mismatch)
    const sig = data.signal;
    const signature = `${sig.instrument.symbol}_${sig.timeframe.shortLabel}_${sig.direction}_${sig.confidencePercent}`;
    if (!priceGuard.isBlocked && sig.confidencePercent >= 90 && sig.direction !== 'NEUTRAL') {
      if (!isSilent || signature !== state.lastShockSignature) {
        state.lastShockSignature = signature;
        window.SamerEffects.triggerShockEffect();
      }
    } else {
      state.lastShockSignature = '';
    }

    // Prophecy Log auto-append & evaluation
    let propChanged = false;
    state.sciFi.prophecies = (state.sciFi.prophecies || []).map((p) => {
      if (p.status !== 'PENDING' || p.symbol !== sig.instrument.symbol) return p;
      let st = 'PENDING';
      if (p.direction === 'BULLISH') {
        if (sig.currentPrice >= p.takeProfit) st = 'CORRECT';
        else if (sig.currentPrice <= p.stopLoss) st = 'MISSED';
      } else if (p.direction === 'BEARISH') {
        if (sig.currentPrice <= p.takeProfit) st = 'CORRECT';
        else if (sig.currentPrice >= p.stopLoss) st = 'MISSED';
      }
      if (st !== p.status) propChanged = true;
      return { ...p, status: st };
    });
    if (sig.direction !== 'NEUTRAL' && signature !== state._lastPropSig) {
      state._lastPropSig = signature;
      state.sciFi.prophecies.unshift({
        id: Date.now(),
        symbol: sig.instrument.symbol,
        timeframeLabel: sig.timeframe.shortLabel,
        direction: sig.direction,
        confidencePercent: sig.confidencePercent,
        entryPrice: sig.entryPrice,
        takeProfit: sig.takeProfit,
        stopLoss: sig.stopLoss,
        decimals: sig.instrument.decimals,
        timestampDisplay: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        status: 'PENDING'
      });
      state.sciFi.prophecies = state.sciFi.prophecies.slice(0, 20);
      propChanged = true;
    }

    // All-Seeing Eye check
    let triggeredEye = false;
    state.sciFi.monitoredTrades = (state.sciFi.monitoredTrades || []).map((tr) => {
      if (tr.symbol !== sig.instrument.symbol) return tr;
      const slHit =
        tr.stopLoss != null &&
        ((tr.direction === 'BULLISH' && sig.currentPrice <= tr.stopLoss) ||
          (tr.direction === 'BEARISH' && sig.currentPrice >= tr.stopLoss));
      const revSig =
        (tr.direction === 'BULLISH' && sig.direction === 'BEARISH' && sig.confidencePercent >= 62) ||
        (tr.direction === 'BEARISH' && sig.direction === 'BULLISH' && sig.confidencePercent >= 62);
      const danger = slHit || revSig;
      if (!tr.isReversingAgainstUser && danger) triggeredEye = true;
      return {
        ...tr,
        isReversingAgainstUser: danger,
        alertReasonArabic: danger
          ? 'بيست رصد انعكاساً خطيراً ضد صفقتك المفتوحة!'
          : 'الصفقة تحت المراقبة — لا يوجد انعكاس خطر حالياً.'
      };
    });
    if (triggeredEye) {
      speakBeast('بيست ينبهك: السوق بدأ يقلب ضدك، اخرج الآن!');
      showToast('🚨 بيست ينبهك: السوق بدأ يقلب ضدك، اخرج الآن!');
    }
    if (propChanged || state.sciFi.monitoredTrades.length) {
      saveSciFiStorage(state.sciFi);
    }

    if (announceVoice && state.isSoundEnabled) {
      if (priceGuard.isBlocked) {
        speakBeast(priceGuard.warningMessage);
      } else {
        speakSignal(sig);
      }
    }

    if (!priceGuard.isBlocked) {
      evaluateSimTradePrice(sig.currentPrice, sig.instrument);
    }
    refreshNews(true);
  }

  function speakBeast(text) {
    state.beastReplyBubble = text;
    if (state.isSoundEnabled) {
      window.SamerEffects.speakArabic(text);
    }
  }

  function speakSignal(sig) {
    if (!sig || !state.isSoundEnabled) return;
    const actionSpeech =
      sig.direction === 'BULLISH' ? 'إشارة شراء' : sig.direction === 'BEARISH' ? 'إشارة بيع' : 'إشارة انتظار';
    const assetName = (sig.instrument.arabicName || sig.instrument.symbol).split('/')[0].trim();
    const tfName = sig.timeframe?.arabicLabel || sig.timeframe?.shortLabel || state.selectedTimeframe;
    const dec = sig.instrument?.decimals ?? 2;
    const entry = Number(sig.entryPrice).toFixed(dec);
    const sl = Number(sig.stopLoss).toFixed(dec);
    const tp = Number(sig.takeProfit).toFixed(dec);
    speakBeast(
      `تحليل ${assetName} على فريم ${tfName}: ${actionSpeech}، الثقة ${sig.confidencePercent} بالمئة. الدخول ${entry}، الوقف ${sl}، والهدف ${tp}.`
    );
  }

  async function fetchLiveSignal(bypassShield = false, isSilent = false, announceVoice = false) {
    if (!isSilent) {
      state.loadingSignal = true;
      state.errorMessage = null;
      renderCurrentView();
    }
    try {
      if (!bypassShield && state.newsState?.status === 'LOCKED_IMMINENT' && state.settings.newsShieldEnabled) {
        if (!isSilent) {
          state.loadingSignal = false;
          state.errorMessage = `درع الأخبار مُفعّل: يوجد خبر عالي التأثير خلال ±15 دقيقة على ${state.selectedSymbol}.`;
          renderCurrentView();
        }
        return;
      }

      const data = await apiPost('/api/signal/live', {
        symbol: state.selectedSymbol,
        timeframe: state.selectedTimeframe,
        provider: state.settings.dataProvider,
        twelveDataApiKey: state.settings.twelveDataApiKey,
        derivAppId: state.settings.derivAppId,
        derivApiToken: state.settings.derivApiToken,
        preferFreeLiveFeed: state.settings.preferFreeLiveFeed,
        targetRiskReward: state.settings.targetRiskReward,
        atrStopMultiplier: state.settings.atrStopMultiplier,
        accountBalanceUsd: state.settings.accountBalanceUsd,
        riskPercent: state.settings.riskPercent,
        storedPatterns: (state.sciFi.kineticPatterns || []).slice(0, 30)
      });
      state.loadingSignal = false;
      applySignalPayload(data, { isSilent, announceVoice });
      renderCurrentView();
    } catch (err) {
      if (!isSilent) {
        state.loadingSignal = false;
        state.errorMessage = err.message;
        renderCurrentView();
      }
    }
  }

  async function refreshNews(quiet = false) {
    try {
      const data = await apiPost('/api/news-impact', {
        symbol: state.selectedSymbol,
        shieldEnabled: state.settings.newsShieldEnabled,
        candles: state.candles,
        atr14: state.signal?.indicators?.atr14 ?? 0
      });
      state.newsState = data.newsState;
      if (!quiet || state.route === 'news_impact' || state.route === 'signal_engine') {
        renderCurrentView();
      }
    } catch (_) {}
  }

  async function loadCurrencyStrength() {
    try {
      const data = await apiGet('/api/currency-strength');
      state.currencyStrength = data.dashboard;
      if (state.route === 'currency_strength') renderCurrentView();
    } catch (err) {
      showToast(err.message);
    }
  }

  const actions = {
    navigate(route) {
      state.route = route;
      document.querySelectorAll('.nav-pill, .rail-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.route === route);
      });
      document.querySelectorAll('.view-section').forEach((sec) => {
        sec.classList.toggle('active', sec.id === `view-${route}`);
      });

      if (route === 'market_heatmap' || route === 'whale_map_3d') {
        if (!state.sciFi.heatmapTiles.length) actions.refreshHeatmap();
      } else if (route === 'trading_floor') {
        if (!Object.keys(state.sciFi.floorFeeds).length) actions.refreshTradingFloor();
      } else if (route === 'news_hunter') {
        actions.scanNewsHunter();
      }

      if (route === 'holographic_desk') {
        state.airplaneKey += 1;
        window.SamerEffects.stopMatrixRain();
        if (state.isSoundEnabled) window.SamerEffects.startAmbientHum();
        speakBeast(window.SamerEffects.STARK_DESK_GREETING_ARABIC || window.SamerEffects.BEAST_GREETING_ARABIC);
      } else if (route === 'throne_room') {
        state.airplaneKey += 1;
        window.SamerEffects.startMatrixRain();
        window.SamerEffects.stopAmbientHum();
        window.SamerEffects.stopBeastListening();
        state.beastListening = false;
      } else if (route === 'ai_command_center') {
        state.airplaneKey += 1;
        window.SamerEffects.startMatrixRain();
        if (state.isSoundEnabled) window.SamerEffects.startAmbientHum();
        speakBeast(window.SamerEffects.BEAST_GREETING_ARABIC);
        if (!state.signal) fetchLiveSignal(true, false, false);
      } else {
        window.SamerEffects.stopMatrixRain();
        window.SamerEffects.stopAmbientHum();
        window.SamerEffects.stopBeastListening();
        state.beastListening = false;
      }
      renderCurrentView();
    },
    speakBeastText(text) {
      speakBeast(text);
    },
    analyzePairVoice(symbol, timeframe, announceVoice = true) {
      if (actions.isTimeLocked()) return;
      if (symbol) state.selectedSymbol = symbol;
      if (timeframe) state.selectedTimeframe = timeframe;
      state.inputMode = 'LIVE_MARKET';
      fetchLiveSignal(true, false, announceVoice);
    },
    activateBeastHandsFree() {
      window.SamerEffects.startBeastListening({
        onCommand: (cmd, raw) => {
          state.lastHeardTranscript = raw;
          actions.executeBeastCommand(cmd);
        },
        onTranscript: (txt) => {
          state.lastHeardTranscript = txt;
          if (state.route === 'ai_command_center' || state.route === 'holographic_desk') renderCurrentView();
        },
        onListeningChange: (listening) => {
          state.beastListening = listening;
          if (state.route === 'ai_command_center' || state.route === 'holographic_desk') renderCurrentView();
        },
        onError: (err) => {
          state.voiceError = err;
          if (state.route === 'ai_command_center' || state.route === 'holographic_desk') renderCurrentView();
        }
      });
    },
    executeBeastCommand(rawCmd) {
      const cmd = typeof rawCmd === 'string' ? { type: rawCmd } : rawCmd;
      if (!cmd) return;
      switch (cmd.type) {
        case 'open_holographic_desk':
          speakBeast('بيست تحت أمرك، جاري فتح مكتب ستارك الهولوغرافي');
          actions.navigate('holographic_desk');
          break;
        case 'open_throne_room':
          speakBeast('بيست تحت أمرك، جاري فتح قاعة العرش');
          actions.navigate('throne_room');
          break;
        case 'open_scifi_hub':
          speakBeast('بيست تحت أمرك، جاري فتح غرفة المستقبل');
          actions.navigate('scifi_hub');
          break;
        case 'open_settings':
          speakBeast('بيست تحت أمرك، جاري فتح الإعدادات');
          actions.navigate('settings');
          break;
        case 'open_scanner':
          speakBeast('بيست تحت أمرك، جاري فتح الماسح');
          actions.navigate('signal_engine');
          break;
        case 'open_news':
          speakBeast('بيست تحت أمرك، جاري فتح الأخبار');
          actions.navigate('news_impact');
          break;
        case 'open_strength':
          speakBeast('بيست تحت أمرك، جاري فتح قوة العملات');
          actions.navigate('currency_strength');
          break;
        case 'open_filters':
          speakBeast('بيست تحت أمرك، جاري فتح فلاتر الأمان السبعة');
          actions.navigate('safety_filters');
          break;
        case 'open_chart':
          speakBeast('بيست تحت أمرك، جاري فتح الشارت والمؤشرات');
          actions.navigate('live_chart');
          break;
        case 'analyze_pair': {
          const targetSym = cmd.symbol || state.selectedSymbol;
          const targetTf = cmd.timeframe || state.selectedTimeframe;
          speakBeast(`بيست تحت أمرك، جاري تحليل ${targetSym} على فريم ${targetTf}`);
          actions.analyzePairVoice(targetSym, targetTf, true);
          break;
        }
        case 'scroll_down':
          speakBeast('بيست تحت أمرك، تم النزول للأسفل');
          window.scrollBy({ top: 420, behavior: 'smooth' });
          break;
        case 'scroll_up':
          speakBeast('بيست تحت أمرك، تم الصعود للأعلى');
          window.scrollBy({ top: -420, behavior: 'smooth' });
          break;
        case 'explain_why':
          state.showDetailedWhy = true;
          if (state.signal) {
            speakBeast(window.SamerScreensSecondary.buildBeastDetailedWhyExplanation(state.signal));
          } else {
            speakBeast('بيست ينتظر اكتمال التحليل الحالي لشرح السبب');
          }
          renderCurrentView();
          break;
        case 'simulate_trade':
          if (state.signal) {
            actions.openSimulatedTrade();
            speakBeast('بيست فتح لك صفقة محاكاة افتراضية الآن');
          }
          break;
      }
    },
    toggleWhyExplanation() {
      state.showDetailedWhy = !state.showDetailedWhy;
      if (state.showDetailedWhy && state.signal) {
        speakBeast(window.SamerScreensSecondary.buildBeastDetailedWhyExplanation(state.signal));
      }
      renderCurrentView();
    },
    setInputMode(mode) {
      state.inputMode = mode;
      if (mode === 'LIVE_MARKET') fetchLiveSignal(false, false, false);
      else renderCurrentView();
    },
    toggleAutoStream() {
      state.autoStream = !state.autoStream;
      renderCurrentView();
    },
    setSearchQuery(q) {
      state.searchQuery = q;
      renderCurrentView();
    },
    setCategory(cat) {
      state.selectedCategory = cat;
      renderCurrentView();
    },
    selectInstrument(sym) {
      state.selectedSymbol = sym;
      state.latestFeedBrokerRefPrice = null;
      const savedRef = state.brokerRefPrices[sym];
      const inst = state.catalog.instruments.find((i) => i.symbol === sym);
      state.mt5PriceInput = savedRef ? Number(savedRef).toFixed(inst?.decimals ?? 2) : '';
      if (state.inputMode === 'LIVE_MARKET') fetchLiveSignal(false, false, false);
      else renderCurrentView();
    },
    selectTimeframe(tf) {
      state.selectedTimeframe = tf;
      if (state.inputMode === 'LIVE_MARKET') fetchLiveSignal(false, false, false);
      else renderCurrentView();
    },
    updateManualInput(field, val) {
      state.manualInputs[field] = val;
    },
    isTimeLocked() {
      if (state.sciFi.lockedUntilMs > Date.now()) {
        const msg = '🔒 بيست يحميك: خذ استراحة، السوق لا يهرب';
        showToast(msg);
        speakBeast('بيست يحميك: خذ استراحة، السوق لا يهرب');
        return true;
      }
      return false;
    },
    async analyzeManual() {
      if (actions.isTimeLocked()) return;
      const p = Number(String(state.manualInputs.price || '').replace(',', '.'));
      if (!Number.isFinite(p) || p <= 0) {
        showToast('أدخل سعراً يدوياً صحيحاً أكبر من صفر.');
        return;
      }
      state.loadingSignal = true;
      renderCurrentView();
      try {
        const data = await apiPost('/api/signal/manual', {
          symbol: state.selectedSymbol,
          timeframe: state.selectedTimeframe,
          manualPrice: p,
          optionalHigh: state.manualInputs.high ? Number(state.manualInputs.high) : null,
          optionalLow: state.manualInputs.low ? Number(state.manualInputs.low) : null,
          baseCandles: state.candles,
          provider: state.settings.dataProvider,
          derivAppId: state.settings.derivAppId,
          derivApiToken: state.settings.derivApiToken,
          targetRiskReward: state.settings.targetRiskReward,
          atrStopMultiplier: state.settings.atrStopMultiplier,
          accountBalanceUsd: state.settings.accountBalanceUsd,
          riskPercent: state.settings.riskPercent,
          storedPatterns: (state.sciFi.kineticPatterns || []).slice(0, 30)
        });
        state.loadingSignal = false;
        applySignalPayload(data, { isSilent: false, announceVoice: false });
        renderCurrentView();
      } catch (err) {
        state.loadingSignal = false;
        state.errorMessage = err.message;
        renderCurrentView();
      }
    },
    generateSignal(bypass) {
      if (actions.isTimeLocked()) return;
      fetchLiveSignal(bypass, false, false);
    },
    generateInCommandCenter() {
      if (actions.isTimeLocked()) return;
      state.isThinking = true;
      state.thinkingStep = 1;
      renderCurrentView();
      let step = 1;
      const timer = setInterval(() => {
        step += 1;
        state.thinkingStep = step;
        if (step >= 5) {
          clearInterval(timer);
          state.isThinking = false;
        }
        if (state.route === 'ai_command_center') {
          window.SamerScreensSecondary.updateThinkingTerminal(
            document.getElementById('view-ai_command_center'),
            state
          );
        }
      }, 280);
      fetchLiveSignal(true, false, true);
    },
    speakCurrentSignal() {
      speakSignal(state.signal);
    },
    replayAirplane() {
      state.airplaneKey += 1;
      renderCurrentView();
    },
    getPriceAccuracyCheck(sig) {
      if (!sig) return { isBlocked: false, diffPercent: 0, appPrice: 0, brokerPrice: null, warningMessage: null };
      const typed = Number(String(state.mt5PriceInput || '').replace(',', '.'));
      const effectiveBroker =
        Number.isFinite(typed) && typed > 0
          ? typed
          : state.brokerRefPrices[sig.instrument.symbol] || state.latestFeedBrokerRefPrice || null;
      return evaluatePriceAccuracyLocal(sig.currentPrice, effectiveBroker);
    },
    setMt5PriceInput(val) {
      const wasBlocked = Boolean(document.querySelector('[data-price-mismatch-alert="true"]'));
      state.mt5PriceInput = val;
      const nowBlocked = Boolean(state.signal && actions.getPriceAccuracyCheck(state.signal).isBlocked);
      if (wasBlocked !== nowBlocked || nowBlocked) {
        renderCurrentView();
        const inp = document.querySelector('[data-mt5-input="true"]');
        if (inp) {
          inp.focus();
          const len = inp.value.length;
          try { inp.setSelectionRange(len, len); } catch (_) {}
        }
      }
    },
    async syncMt5() {
      const bp = Number(String(state.mt5PriceInput || '').replace(',', '.'));
      if (!Number.isFinite(bp) || bp <= 0 || !state.signal) {
        showToast('أدخل سعر MT5 صحيحاً للمزامنة.');
        return;
      }
      try {
        const sym = state.signal.instrument.symbol;
        const dec = state.signal.instrument.decimals ?? 2;
        state.brokerRefPrices[sym] = bp;
        state.latestFeedBrokerRefPrice = bp;
        state.mt5PriceInput = bp.toFixed(dec);
        const data = await apiPost('/api/signal/sync-mt5', {
          signal: state.signal,
          brokerPrice: bp,
          accountBalanceUsd: state.settings.accountBalanceUsd,
          riskPercent: state.settings.riskPercent
        });
        applySignalPayload(data, { isSilent: false, brokerRefOverride: bp });
        showToast('تمت مزامنة الدخول والهدف والوقف مع سعر MT5.');
        renderCurrentView();
      } catch (err) {
        showToast(err.message);
      }
    },
    async sendTelegram() {
      if (!state.signal) return;
      try {
        const data = await apiPost('/api/telegram/send', {
          botToken: state.settings.telegramBotToken,
          chatId: state.settings.telegramChatId,
          signal: state.signal,
          recommendedLotSize: state.recommendedLotSize
        });
        showToast(data.message);
      } catch (err) {
        showToast(err.message);
      }
    },
    openSimulatedTrade() {
      if (actions.isTimeLocked()) return;
      const sig = state.signal;
      if (!sig) return;
      const effDir =
        sig.direction === 'NEUTRAL'
          ? sig.takeProfit >= sig.entryPrice
            ? 'BULLISH'
            : 'BEARISH'
          : sig.direction;
      const entry = sig.currentPrice;
      const risk = Math.max(Math.abs(sig.entryPrice - sig.stopLoss), sig.instrument.pipSize * 4);
      const reward = Math.max(Math.abs(sig.takeProfit - sig.entryPrice), risk * 1.5);
      const sl = effDir === 'BULLISH' ? entry - risk : entry + risk;
      const tp = effDir === 'BULLISH' ? entry + reward : entry - reward;

      state.simulatedTrade = {
        id: Date.now(),
        symbol: sig.instrument.symbol,
        decimals: sig.instrument.decimals,
        direction: effDir,
        entryPrice: entry,
        currentPrice: entry,
        stopLoss: sl,
        takeProfit: tp,
        lotSize: Math.max(0.01, state.recommendedLotSize || 0.01),
        pnlUsd: 0.0,
        status: 'OPEN'
      };
      renderCurrentView();
    },
    async refreshSimulatedTradeTick() {
      const t = state.simulatedTrade;
      if (!t || t.status !== 'OPEN') return;
      if (t.symbol === state.selectedSymbol) {
        await fetchLiveSignal(true, true, false);
        return;
      }
      try {
        const data = await apiPost('/api/signal/live', {
          symbol: t.symbol,
          timeframe: state.selectedTimeframe,
          provider: state.settings.dataProvider,
          twelveDataApiKey: state.settings.twelveDataApiKey,
          derivAppId: state.settings.derivAppId,
          derivApiToken: state.settings.derivApiToken,
          preferFreeLiveFeed: state.settings.preferFreeLiveFeed,
          targetRiskReward: state.settings.targetRiskReward,
          atrStopMultiplier: state.settings.atrStopMultiplier,
          accountBalanceUsd: state.settings.accountBalanceUsd,
          riskPercent: state.settings.riskPercent
        });
        evaluateSimTradePrice(data.signal.currentPrice, data.signal.instrument);
        renderCurrentView();
      } catch (err) {
        showToast(err.message);
      }
    },
    closeSimulatedTrade() {
      state.simulatedTrade = null;
      renderCurrentView();
    },
    loadCurrencyStrength,
    refreshNews: () => refreshNews(false),
    analyzeUploadedChart(file) {
      state.chartAnalysis = { loading: true, error: null, report: null };
      renderCurrentView();
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const data = await apiPost('/api/chart/analyze', {
            imageBase64: reader.result,
            mimeType: file.type || 'image/jpeg'
          });
          state.chartAnalysis = { loading: false, error: null, report: data.report };
        } catch (err) {
          state.chartAnalysis = { loading: false, error: err.message, report: null };
        }
        renderCurrentView();
      };
      reader.readAsDataURL(file);
    },
    updateSetting(key, val) {
      state.settings[key] = val;
      if (key === 'dataProvider') {
        state.settings.preferFreeLiveFeed = val === 'FREE_LIVE';
        persistSettings(state.settings);
        renderCurrentView();
      } else if (key === 'preferFreeLiveFeed') {
        if (val === true) state.settings.dataProvider = 'FREE_LIVE';
        else if (state.settings.dataProvider === 'FREE_LIVE') state.settings.dataProvider = 'DERIV';
        persistSettings(state.settings);
        renderCurrentView();
      }
    },
    saveAllSettings() {
      persistSettings(state.settings);
      showToast('تم حفظ جميع الإعدادات في Chrome بنجاح.');
      fetchLiveSignal(false, false, false);
    },
    async saveAndTestProvider() {
      persistSettings(state.settings);
      state.testProviderMsg = { ok: true, text: '⏳ جاري اختبار الاتصال بالمزود...' };
      renderCurrentView();
      try {
        const data = await apiPost('/api/settings/test-provider', {
          provider: state.settings.dataProvider,
          twelveDataApiKey: state.settings.twelveDataApiKey,
          derivAppId: state.settings.derivAppId,
          derivApiToken: state.settings.derivApiToken
        });
        state.testProviderMsg = { ok: true, text: data.message };
        fetchLiveSignal(false, false, false);
      } catch (err) {
        state.testProviderMsg = { ok: false, text: err.message };
      }
      renderCurrentView();
    },
    async testTelegram() {
      persistSettings(state.settings);
      try {
        const data = await apiPost('/api/telegram/test', {
          botToken: state.settings.telegramBotToken,
          chatId: state.settings.telegramChatId
        });
        state.testTelegramMsg = { ok: true, text: data.message };
      } catch (err) {
        state.testTelegramMsg = { ok: false, text: err.message };
      }
      renderCurrentView();
    },
    toggleEagleEye() {
      state.eagleEyeEnabled = !state.eagleEyeEnabled;
      renderCurrentView();
    },
    addMonitoredTrade({ symbol, direction, entryPrice, stopLoss }) {
      if (!entryPrice || entryPrice <= 0) return;
      state.sciFi.monitoredTrades.unshift({
        id: Date.now(),
        symbol,
        direction,
        entryPrice,
        stopLoss,
        isReversingAgainstUser: false,
        alertReasonArabic: 'قيد المراقبة اللحظية بواسطة بيست...'
      });
      saveSciFiStorage(state.sciFi);
      renderCurrentView();
    },
    removeMonitoredTrade(id) {
      state.sciFi.monitoredTrades = state.sciFi.monitoredTrades.filter((t) => t.id !== id);
      saveSciFiStorage(state.sciFi);
      renderCurrentView();
    },
    async refreshHeatmap() {
      try {
        const data = await apiPost('/api/scifi/heatmap', state.settings);
        state.sciFi.heatmapTiles = data.tiles || [];
        state.sciFi.whaleNodes = data.whaleNodes || [];
        renderCurrentView();
      } catch (err) {
        showToast(err.message);
      }
    },
    async refreshTradingFloor() {
      try {
        const data = await apiPost('/api/scifi/trading-floor', state.settings);
        state.sciFi.floorFeeds = data.feeds || {};
        state.sciFi.floorNews = data.events || [];
        renderCurrentView();
      } catch (err) {
        showToast(err.message);
      }
    },
    async scanNewsHunter(customHeadline = '') {
      try {
        const data = await apiPost('/api/scifi/news-hunter', { customHeadline });
        state.sciFi.newsHunterAlert = data.alert;
        if (data.alert?.hasDanger && data.alert?.voiceWarningArabic) {
          speakBeast(data.alert.voiceWarningArabic);
          showToast(data.alert.voiceWarningArabic);
        }
        renderCurrentView();
      } catch (err) {
        showToast(err.message);
      }
    },
    async submitVaultPin(pin) {
      const clean = String(pin || '').trim();
      if (clean.length < 4) {
        state.sciFi.vaultError = 'يرجى إدخال رمز من 4 خانات على الأقل.';
        renderCurrentView();
        return;
      }
      const hashed = await sha256Hex(clean);
      if (!state.sciFi.hasVaultPin) {
        state.sciFi.vaultPinHash = hashed;
        state.sciFi.hasVaultPin = true;
        state.sciFi.vaultUnlocked = true;
        state.sciFi.vaultError = '';
        saveSciFiStorage(state.sciFi);
      } else if (hashed === state.sciFi.vaultPinHash) {
        state.sciFi.vaultUnlocked = true;
        state.sciFi.vaultError = '';
      } else {
        state.sciFi.vaultError = 'الرمز السري غير صحيح.';
      }
      renderCurrentView();
    },
    lockVault() {
      state.sciFi.vaultUnlocked = false;
      renderCurrentView();
    },
    addVaultEntry({ title, symbol, profitUsd, note }) {
      state.sciFi.vaultEntries.unshift({
        id: Date.now(),
        title: title || 'صفقة رابحة محفوظة',
        symbol: symbol || state.selectedSymbol,
        profitUsd: Number(profitUsd || 0),
        note: note || '',
        savedDateLabel: new Date().toLocaleDateString('ar-EG')
      });
      saveSciFiStorage(state.sciFi);
      showToast('تم الحفظ في خزانة الأسرار.');
      renderCurrentView();
    },
    saveProphecyToVault(p) {
      actions.addVaultEntry({
        title: `نبوءة ${p.symbol}`,
        symbol: p.symbol,
        profitUsd: 0,
        note: `ثقة ${p.confidencePercent}% على ${p.timeframeLabel}`
      });
    },
    deleteVaultEntry(id) {
      state.sciFi.vaultEntries = state.sciFi.vaultEntries.filter((v) => v.id !== id);
      saveSciFiStorage(state.sciFi);
      renderCurrentView();
    },
    updateDreamParam(key, val) {
      state.sciFi.dreamParams[key] = val;
      state.sciFi.dreamProjection = computeDreamLocal(state.sciFi.dreamParams);
      renderCurrentView();
    },
    updateChatDraft(val) {
      state.chatDraft = val;
    },
    speakChatReply(text) {
      if (state.isSoundEnabled) {
        window.SamerEffects.speakArabic(text);
      }
    },
    clearChatHistory() {
      state.chatMessages = buildInitialChatWelcome();
      saveChatStorage(state.chatMessages);
      renderCurrentView();
    },
    dictateChatMessage() {
      if (state.chatDictating) {
        window.SamerEffects.stopSingleArabicUtterance();
        state.chatDictating = false;
        state.chatVoiceStatus = '';
        renderCurrentView();
        return;
      }
      window.SamerEffects.recognizeSingleArabicUtterance({
        onStateChange: (listening) => {
          state.chatDictating = listening;
          if (listening) {
            state.chatVoiceStatus = '🎙️ استمع الآن... انطق مثل: حلل الذهب 15 دقيقة';
          }
          if (state.route === 'chat') renderCurrentView();
        },
        onPartial: (txt) => {
          state.chatDraft = txt;
          const inp = document.querySelector('#view-chat .chat-composer .input-field');
          if (inp) inp.value = txt;
        },
        onResult: (spokenText) => {
          state.chatVoiceStatus = '';
          actions.sendChatMessage(spokenText);
        },
        onError: (err) => {
          state.chatVoiceStatus = err;
          if (state.route === 'chat') renderCurrentView();
        }
      });
    },
    async sendChatMessage(rawText) {
      const clean = String(rawText || '').trim();
      if (!clean || state.chatAnalyzing) return;
      const nowTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      const userMsg = {
        id: Date.now(),
        isUser: true,
        text: clean,
        timestampDisplay: nowTime
      };
      state.chatMessages = [...state.chatMessages, userMsg].slice(-MAX_CHAT_HISTORY);
      saveChatStorage(state.chatMessages);
      state.chatDraft = '';
      state.chatVoiceStatus = '';

      const intent = window.SamerScreensSecondary.parseInternalChatQuery(
        clean,
        state.selectedSymbol,
        state.selectedTimeframe || '15m'
      );

      if (intent.type === 'SHOW_HELP') {
        const welcome = buildInitialChatWelcome()[0];
        state.chatMessages = [...state.chatMessages, welcome].slice(-MAX_CHAT_HISTORY);
        saveChatStorage(state.chatMessages);
        renderCurrentView();
        return;
      }

      if (intent.type === 'UNRECOGNIZED') {
        state.chatMessages = [
          ...state.chatMessages,
          {
            id: Date.now() + 1,
            isUser: false,
            text: intent.message,
            timestampDisplay: nowTime
          }
        ].slice(-MAX_CHAT_HISTORY);
        saveChatStorage(state.chatMessages);
        renderCurrentView();
        return;
      }

      state.chatAnalyzing = true;
      renderCurrentView();
      try {
        const data = await apiPost('/api/signal/live', {
          symbol: intent.symbol,
          timeframe: intent.timeframe,
          provider: state.settings.dataProvider,
          twelveDataApiKey: state.settings.twelveDataApiKey,
          derivAppId: state.settings.derivAppId,
          derivApiToken: state.settings.derivApiToken,
          preferFreeLiveFeed: state.settings.preferFreeLiveFeed,
          targetRiskReward: state.settings.targetRiskReward,
          atrStopMultiplier: state.settings.atrStopMultiplier,
          accountBalanceUsd: state.settings.accountBalanceUsd,
          riskPercent: state.settings.riskPercent,
          storedPatterns: (state.sciFi.kineticPatterns || []).slice(0, 30)
        });
        state.selectedSymbol = intent.symbol;
        state.selectedTimeframe = intent.timeframe;
        applySignalPayload(data, { isSilent: true, announceVoice: false });

        const replyTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        const replyMsg = window.SamerScreensSecondary.formatChatSignalReply(data.signal, replyTime);
        state.chatMessages = [...state.chatMessages, replyMsg].slice(-MAX_CHAT_HISTORY);
        saveChatStorage(state.chatMessages);
      } catch (err) {
        const errTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        state.chatMessages = [
          ...state.chatMessages,
          {
            id: Date.now() + 2,
            isUser: false,
            text: `تعذر تحليل ${intent.symbol} حالياً: ${err.message}`,
            timestampDisplay: errTime
          }
        ].slice(-MAX_CHAT_HISTORY);
        saveChatStorage(state.chatMessages);
      } finally {
        state.chatAnalyzing = false;
        renderCurrentView();
      }
    }
  };

  function updateTimeLockBanner() {
    const banner = document.getElementById('global-timelock-banner');
    if (!banner) return;
    const rem = state.sciFi.lockedUntilMs - Date.now();
    if (rem > 0) {
      banner.classList.remove('hidden');
      const sec = Math.floor(rem / 1000);
      const h = String(Math.floor(sec / 3600)).padStart(2, '0');
      const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      banner.textContent = `🔒 بيست يحميك: خذ استراحة، السوق لا يهرب (${h}:${m}:${s})`;
      banner.onclick = () => actions.navigate('time_lock');
    } else {
      if (state.sciFi.lockedUntilMs > 0) {
        state.sciFi.lockedUntilMs = 0;
        state.sciFi.consecutiveLosses = 0;
        saveSciFiStorage(state.sciFi);
      }
      banner.classList.add('hidden');
    }
  }

  function renderCurrentView() {
    updateTopSentimentBar();
    updateTimeLockBanner();
    window.SamerCharts.clearRadarLoops();
    const target = document.getElementById(`view-${state.route}`);
    if (!target) return;

    switch (state.route) {
      case 'holographic_desk':
        window.SamerScreensSciFi.renderHolographicDesk(target, state, actions);
        break;
      case 'throne_room':
        window.SamerScreensSciFi.renderThroneRoom(target, state, actions);
        break;
      case 'signal_engine':
        window.SamerScreensPrimary.renderSignalEngine(target, state, actions);
        break;
      case 'live_chart':
        window.SamerScreensPrimary.renderLiveChart(target, state, actions);
        break;
      case 'currency_strength':
        window.SamerScreensPrimary.renderCurrencyStrength(target, state, actions);
        break;
      case 'news_impact':
        window.SamerScreensPrimary.renderNewsImpact(target, state, actions);
        break;
      case 'safety_filters':
        window.SamerScreensSecondary.renderSafetyFilters(target, state, actions);
        break;
      case 'ai_command_center':
        window.SamerScreensSecondary.renderAiCommandCenter(target, state, actions);
        break;
      case 'chat':
        window.SamerScreensSecondary.renderChatPage(target, state, actions);
        break;
      case 'chart_analyzer':
        window.SamerScreensSecondary.renderChartAnalyzer(target, state, actions);
        break;
      case 'settings':
        window.SamerScreensSecondary.renderSettings(target, state, actions);
        break;
      case 'scifi_hub':
        window.SamerScreensSciFi.renderSciFiHub(target, state, actions);
        break;
      case 'whale_map_3d':
        window.SamerScreensSciFi.renderWhaleMap3D(target, state, actions);
        break;
      case 'market_heatmap':
        window.SamerScreensSciFi.renderMarketHeatmap(target, state, actions);
        break;
      case 'trading_floor':
        window.SamerScreensSciFi.renderTradingFloor(target, state, actions);
        break;
      case 'prophecy_log':
        window.SamerScreensSciFi.renderProphecyLog(target, state, actions);
        break;
      case 'the_vault':
        window.SamerScreensSciFi.renderVault(target, state, actions);
        break;
      case 'news_hunter':
        window.SamerScreensSciFi.renderNewsHunter(target, state, actions);
        break;
      case 'the_dream':
        window.SamerScreensSciFi.renderDream(target, state, actions);
        break;
      case 'digital_twin':
        window.SamerScreensSciFi.renderDigitalTwin(target, state, actions);
        break;
      case 'the_oracle':
        window.SamerScreensSciFi.renderOracle(target, state, actions);
        break;
      case 'time_lock':
        window.SamerScreensSciFi.renderTimeLock(target, state, actions);
        break;
    }
  }

  function startCountdownAndPolling() {
    setInterval(() => {
      const tf = state.catalog.timeframes.find((t) => t.shortLabel === state.selectedTimeframe);
      const tfSec = Math.max(60, tf?.seconds || 3600);
      const nowSec = Math.floor(Date.now() / 1000);
      const rem = Math.max(1, tfSec - (nowSec % tfSec));
      const h = Math.floor(rem / 3600);
      const m = Math.floor((rem % 3600) / 60);
      const s = rem % 60;
      state.candleCountdown =
        h >= 24
          ? `${Math.floor(h / 24)}d ${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`
          : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      const badge = document.querySelector('#view-signal_engine .badge.teal.num');
      if (badge && badge.textContent.includes('إغلاق الشمعة')) {
        badge.textContent = `⏱ إغلاق الشمعة: ${state.candleCountdown}`;
      }
      updateTimeLockBanner();
      const tlEl = document.getElementById('timelock-countdown-val');
      if (tlEl) {
        const tlRem = Math.max(0, state.sciFi.lockedUntilMs - Date.now());
        if (tlRem > 0) {
          const tSec = Math.floor(tlRem / 1000);
          const th = String(Math.floor(tSec / 3600)).padStart(2, '0');
          const tm = String(Math.floor((tSec % 3600) / 60)).padStart(2, '0');
          const ts = String(tSec % 60).padStart(2, '0');
          tlEl.textContent = `${th}:${tm}:${ts}`;
        } else {
          renderCurrentView();
        }
      }
    }, 1000);

    setInterval(() => {
      if (state.autoStream && state.inputMode === 'LIVE_MARKET' && state.signal) {
        fetchLiveSignal(false, true, false);
      }
    }, 12000);
  }

  async function init() {
    document.querySelectorAll('.nav-pill, .rail-btn').forEach((btn) => {
      btn.addEventListener('click', () => actions.navigate(btn.dataset.route));
    });

    document.getElementById('sound-toggle-btn')?.addEventListener('click', () => {
      state.isSoundEnabled = !state.isSoundEnabled;
      window.SamerEffects.setMuted(!state.isSoundEnabled);
      if (state.isSoundEnabled && (state.route === 'ai_command_center' || state.route === 'holographic_desk')) {
        window.SamerEffects.startAmbientHum();
      } else {
        window.SamerEffects.stopAmbientHum();
      }
      updateTopSentimentBar();
    });

    document.getElementById('view-holographic_desk')?.addEventListener('pointerdown', () => {
      if (state.route === 'holographic_desk') {
        actions.activateBeastHandsFree();
      }
    });

    document.getElementById('view-ai_command_center')?.addEventListener('pointerdown', () => {
      if (state.route === 'ai_command_center') {
        actions.activateBeastHandsFree();
      }
    });

    try {
      const cat = await apiGet('/api/catalog');
      state.catalog = {
        instruments: cat.instruments || [],
        timeframes: cat.timeframes || [],
        categories: cat.categories || []
      };
    } catch (_) {}

    if (state.route === 'throne_room') {
      window.SamerEffects.startMatrixRain();
    }
    renderCurrentView();
    startCountdownAndPolling();
    await fetchLiveSignal(false, false, false);
    loadCurrencyStrength();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
