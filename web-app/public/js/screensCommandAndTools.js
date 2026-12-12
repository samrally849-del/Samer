'use strict';

window.SamerScreensSecondary = (function () {
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function formatP(val, dec) {
    if (!Number.isFinite(Number(val))) return '0.00';
    return Number(val).toFixed(dec ?? 2);
  }

  function renderSafetyFilters(container, state) {
    container.replaceChildren();
    const { signal } = state;

    const card = el('div', 'card glow');
    const hdr = el('div', 'row-between');
    hdr.appendChild(el('div', 'section-title', '🛡️ فلاتر الأمان الذهبية السبعة (7 Safety Filters)'));
    if (signal) {
      const passed = signal.safetyPassedCount;
      hdr.appendChild(el('span', `badge ${passed >= 5 ? 'bull' : 'amber'} num`, `${passed}/7 ناجح`));
    }
    card.appendChild(hdr);
    card.appendChild(el('p', 'muted', 'يتم فحص جميع الفلاتر السبعة تلقائياً خلف الكواليس قبل اعتماد أي إشارة تداول.'));

    if (signal?.safetyFilters?.length) {
      signal.safetyFilters.forEach((f) => {
        const row = el('div', 'filter-row');
        const left = el('div');
        left.appendChild(el('strong', '', `${f.id}. ${f.nameArabic}`));
        const right = el('span', `badge ${f.passed ? 'bull' : 'bear'}`, `${f.passed ? '✅' : '⚠️'} ${f.detailArabic}`);
        row.append(left, right);
        card.appendChild(row);
      });
    } else {
      card.appendChild(el('div', 'muted', 'قم بتوليد إشارة لعرض حالة الفلاتر السبعة.'));
    }

    container.appendChild(card);
  }

  function buildBeastDetailedWhyExplanation(signal) {
    const ind = signal.indicators;
    const d = signal.instrument.decimals;
    const act = signal.direction === 'BULLISH' ? 'شراء (BUY)' : signal.direction === 'BEARISH' ? 'بيع (SELL)' : 'انتظار (WAIT)';
    const ema200Rel = signal.currentPrice >= ind.ema200
      ? `أعلى المتوسط العام EMA 200 (${formatP(ind.ema200, d)}) مما يدعم النظرة الصاعدة`
      : `أسفل المتوسط العام EMA 200 (${formatP(ind.ema200, d)}) مما يضع ضغطاً بيعياً`;
    const emaCross = ind.ema20 >= ind.ema50
      ? 'متوسط EMA 20 يتمركز فوق EMA 50 بزخم صاعد'
      : 'متوسط EMA 20 يتمركز أسفل EMA 50 بضغط هابط';
    const rsiState = ind.rsi14 >= 70
      ? 'تشبع شرائي مرتفع'
      : ind.rsi14 <= 30
      ? 'تشبع بيعي قوي قد يدعم الارتداد'
      : ind.rsi14 >= 52
      ? 'زخم إيجابي مائل للصعود'
      : ind.rsi14 <= 48
      ? 'زخم سلبي مائل للهبوط'
      : 'نطاق متعادل';
    const macdState = ind.macdLine >= ind.macdSignal ? 'إيجابي أعلى خط الإشارة' : 'سلبي أسفل خط الإشارة';
    const failed = (signal.safetyFilters || []).filter((f) => !f.passed).map((f) => f.nameArabic);
    const filterSummary = failed.length === 0
      ? `جميع الفلاتر السبعة الذهبية متوافقة بنجاح (${signal.safetyPassedCount}/7).`
      : `نجح ${signal.safetyPassedCount}/7 فلاتر، مع تنبيه على: ${failed.join('، ')}.`;

    return [
      `بيست يوضح سبب توصية ${act} على ${signal.instrument.symbol} (${signal.timeframe.shortLabel}) بنسبة ثقة ${signal.confidencePercent}%:`,
      `• الاتجاه العام: السعر ${ema200Rel}، و${emaCross}.`,
      `• القوة والزخم: مؤشر ADX عند ${ind.adx14.toFixed(1)} (${ind.adxLabelArabic})، ومؤشر RSI عند ${ind.rsi14.toFixed(1)} (${rsiState}).`,
      `• الزخم السعري MACD: ${macdState}، مع مؤشر خوف وطمع ${ind.fearGreedScore} (${ind.fearGreedLabelArabic}).`,
      `• فلاتر الأمان: ${filterSummary}`
    ].join('\n');
  }

  function renderAiCommandCenter(container, state, actions) {
    container.replaceChildren();
    const {
      signal,
      selectedSymbol,
      selectedTimeframe,
      isThinking,
      simulatedTrade,
      isSoundEnabled,
      airplaneKey,
      beastListening,
      beastReplyBubble,
      lastHeardTranscript,
      voiceError,
      showDetailedWhy
    } = state;

    const layout = el('div', 'cc-layout');
    const mainCol = el('div', 'cc-main-col');

    // Animated Airplane Flyover
    if (airplaneKey > 0) {
      const stage = el('div', 'airplane-stage');
      const plane = el('span', 'flying-plane', '✈️');
      stage.appendChild(plane);
      mainCol.appendChild(stage);
    }

    // 1. BEAST Header + Hands-Free Voice Card + Pair/TF + Generate
    const hdrCard = el('div', 'card glow');
    const hdrTop = el('div', 'row-between');
    const titleWrap = el('div');
    const titleBadgeRow = el('div');
    titleBadgeRow.style.display = 'flex';
    titleBadgeRow.style.alignItems = 'center';
    titleBadgeRow.style.gap = '8px';
    titleBadgeRow.appendChild(el('div', 'section-title', '🧠 BEAST • بيست'));
    titleBadgeRow.appendChild(el('span', `badge ${beastListening ? 'bull' : 'teal'}`, beastListening ? 'LIVE VOICE' : 'AI'));
    titleWrap.appendChild(titleBadgeRow);
    titleWrap.appendChild(el('div', 'muted', 'المساعد الصوتي التفاعلي بدون كبس + الصوت السينمائي'));

    const actionIcons = el('div');
    actionIcons.style.display = 'flex';
    actionIcons.style.gap = '8px';
    if (signal) {
      const speakBtn = el('button', 'btn-outline', '🗣️ نطق الإشارة');
      speakBtn.onclick = () => actions.speakCurrentSignal();
      actionIcons.appendChild(speakBtn);
    }
    const planeBtn = el('button', 'btn-outline', '✈️ طائرة');
    planeBtn.onclick = () => actions.replayAirplane();
    actionIcons.appendChild(planeBtn);
    hdrTop.append(titleWrap, actionIcons);
    hdrCard.appendChild(hdrTop);

    // BEAST Voice Status & Greeting Card
    const beastCard = el('div', `card ${beastListening ? 'bullish' : ''}`);
    beastCard.style.marginTop = '10px';
    beastCard.style.cursor = 'pointer';
    beastCard.onclick = () => actions.activateBeastHandsFree();
    const micStatusText = beastListening
      ? '🎙️ بيست يستمع الآن باستمرار (بدون كبس)...'
      : voiceError
      ? '🎙️ بيست جاهز (الميكروفون غير متاح)'
      : '🎙️ اضغط في أي مكان لتفعيل الاستماع المستمر';
    const micHdr = el('div', 'section-title', micStatusText);
    micHdr.style.fontSize = '13.5px';
    micHdr.style.color = beastListening ? '#22F5A8' : '#FFD166';
    beastCard.appendChild(micHdr);
    beastCard.appendChild(el('div', '', beastReplyBubble));
    if (lastHeardTranscript) {
      beastCard.appendChild(el('div', 'muted', `آخر أمر مسموع: «${lastHeardTranscript}»`));
    }
    beastCard.appendChild(
      el(
        'div',
        'muted',
        voiceError || 'الأوامر الصوتية: «افتح الإعدادات» • «افتح الماسح» • «افتح الأخبار» • «حلل الذهب» • «انزل لتحت»'
      )
    );
    hdrCard.appendChild(beastCard);

    // Quick Pairs
    const qPairs = el('div', 'chips-scroll');
    qPairs.style.marginTop = '10px';
    ['XAU/USD', 'XAG/USD', 'EUR/USD', 'GBP/USD', 'USD/JPY', 'BTC/USD'].forEach((sym) => {
      const b = el('button', `tf-chip ${sym === selectedSymbol ? 'active' : ''}`, sym);
      b.onclick = () => actions.selectInstrument(sym);
      qPairs.appendChild(b);
    });
    hdrCard.appendChild(qPairs);

    // Quick Timeframes
    const qTfs = el('div', 'chips-scroll');
    qTfs.style.marginTop = '6px';
    ['1m', '5m', '15m', '1h', '4h', '1d'].forEach((tf) => {
      const b = el('button', `tf-chip ${tf === selectedTimeframe ? 'active' : ''}`, tf);
      b.onclick = () => actions.selectTimeframe(tf);
      qTfs.appendChild(b);
    });
    hdrCard.appendChild(qTfs);

    const genBtn = el('button', 'btn-primary', isThinking ? '⏳ بيست يحلل السوق الآن...' : '⚡ توليد إشارة وتحليل حي');
    genBtn.style.width = '100%';
    genBtn.style.marginTop = '12px';
    genBtn.onclick = () => actions.generateInCommandCenter();
    hdrCard.appendChild(genBtn);
    mainCol.appendChild(hdrCard);

    // 1B. Live Market Analysis Structured Card (التحليل الحي)
    if (signal) {
      const dirWord = signal.direction === 'BULLISH' ? 'صاعد' : signal.direction === 'BEARISH' ? 'هابط' : 'متذبذب';
      const recWord = signal.direction === 'BULLISH' ? 'شراء' : signal.direction === 'BEARISH' ? 'بيع' : 'انتظار';
      const dirCls = signal.direction === 'BULLISH' ? 'bullish' : signal.direction === 'BEARISH' ? 'bearish' : 'amber';
      const liveCard = el('div', `card ${dirCls}`);
      liveCard.appendChild(el('div', 'section-title', 'التحليل الحي للسوق — BEAST'));
      const box = el('div', 'metric-box');
      box.style.textAlign = 'right';
      box.style.marginTop = '8px';
      box.style.display = 'flex';
      box.style.flexDirection = 'column';
      box.style.gap = '6px';
      box.appendChild(el('strong', '', `📊 التحليل الحالي: ${signal.instrument.symbol} على فريم ${signal.timeframe.shortLabel}`));
      box.appendChild(el('strong', '', `📈 الاتجاه: ${dirWord}`));
      box.appendChild(el('strong', '', `🛡️ حالة الفلاتر: ${signal.safetyPassedCount}/7 ناجحة`));
      box.appendChild(el('strong', '', `🎯 التوصية: ${recWord} (${signal.confidencePercent}%)`));
      liveCard.appendChild(box);
      mainCol.appendChild(liveCard);
    }

    // 1C. Deep Market Power Cards (Pulse Meter, Multi-Dim Prediction, Kinetic Memory)
    window.SamerScreensPrimary?.renderDeepMarketPowerCards?.(mainCol, state);

    // 2. Glowing Circular Confidence Meter (Green 90%+, Yellow 70-89%) + 360° Radar
    if (signal) {
      const conf = signal.confidencePercent;
      const meterColor = conf >= 90 ? '#22F5A8' : conf >= 70 ? '#FACC15' : signal.direction === 'BEARISH' ? '#FF596B' : '#FFC145';
      const tierLabel = conf >= 90 ? 'ثقة ذهبية فائقة (90%+)' : conf >= 70 ? 'ثقة قوية (70% - 89%)' : 'ثقة حذرة (< 70%)';

      const meterCard = el('div', 'card');
      meterCard.style.borderColor = meterColor;
      const mTop = el('div', 'row-between');
      mTop.appendChild(el('div', 'section-title', 'مؤشر الثقة والرادار الحي'));
      mTop.appendChild(
        el('span', `badge ${signal.indicators?.whaleDetected ? 'bear' : 'gold'}`, signal.indicators?.whaleDetected ? 'حوت مرصود 🔴' : 'الرادار يمسح 360°')
      );
      meterCard.appendChild(mTop);

      const mWrap = el('div', 'hero-circle-wrap');
      const mCanvas = el('canvas');
      mWrap.appendChild(mCanvas);
      const mCenter = el('div', 'hero-circle-center');
      const pctEl = el('div', 'num', `${conf}%`);
      pctEl.style.fontSize = '36px';
      pctEl.style.fontWeight = '900';
      pctEl.style.color = meterColor;
      mCenter.appendChild(pctEl);
      mCenter.appendChild(el('div', 'hero-conf', signal.directionArabicTitle));
      mWrap.appendChild(mCenter);
      meterCard.appendChild(mWrap);

      const tierWrap = el('div');
      tierWrap.style.textAlign = 'center';
      const tb = el('span', 'badge', tierLabel);
      tb.style.borderColor = meterColor;
      tb.style.color = meterColor;
      tierWrap.appendChild(tb);
      meterCard.appendChild(tierWrap);
      mainCol.appendChild(meterCard);

      window.SamerCharts.startRadialGaugeWithRadar(mCanvas, {
        progressPct: conf,
        accentColor: meterColor,
        whaleDetected: Boolean(signal.indicators?.whaleDetected),
        outerGlow: true
      });
    }

    // 3. Live Thinking Process Terminal
    const termCard = el('div', 'terminal-box');
    termCard.id = 'cc-terminal-box';
    populateThinkingTerminal(termCard, state);
    mainCol.appendChild(termCard);

    // 4. Trade Simulator Card
    const simCard = el('div', 'card');
    const simHdr = el('div', 'row-between');
    simHdr.appendChild(el('div', 'section-title', '📊 محاكي الصفقات الحي (Trade Simulator)'));
    if (simulatedTrade) {
      const stCls = simulatedTrade.status === 'HIT_TARGET' ? 'bull' : simulatedTrade.status === 'HIT_STOP_LOSS' ? 'bear' : 'teal';
      const stTxt = simulatedTrade.status === 'HIT_TARGET' ? 'حقق الهدف 🎯' : simulatedTrade.status === 'HIT_STOP_LOSS' ? 'ضرب وقف الخسارة 🛑' : 'صفقة مفتوحة';
      simHdr.appendChild(el('span', `badge ${stCls}`, stTxt));
    }
    simCard.appendChild(simHdr);

    if (!simulatedTrade) {
      simCard.appendChild(el('p', 'muted', 'افتح صفقة افتراضية فورية بناءً على الإشارة الحالية وتابعها لحظياً حتى تضرب الهدف أو وقف الخسارة.'));
      const simBtn = el('button', 'btn-gold', '▶ محاكاة صفقة (Simulate Trade)');
      simBtn.style.width = '100%';
      simBtn.disabled = !signal;
      simBtn.onclick = () => actions.openSimulatedTrade();
      simCard.appendChild(simBtn);
    } else {
      const pos = simulatedTrade.pnlUsd >= 0;
      const pnlBadge = el('div', `card ${pos ? 'bullish' : 'bearish'}`);
      pnlBadge.style.margin = '10px 0';
      const pnlRow = el('div', 'row-between');
      pnlRow.appendChild(el('strong', '', `${simulatedTrade.symbol} • ${simulatedTrade.direction === 'BEARISH' ? 'بيع SELL' : 'شراء BUY'} (${simulatedTrade.lotSize.toFixed(2)} لوت)`));
      const pnlVal = el('strong', 'num', `${pos ? '+' : '-'}$${Math.abs(simulatedTrade.pnlUsd).toFixed(2)}`);
      pnlVal.style.fontSize = '22px';
      pnlVal.style.color = pos ? '#22F5A8' : '#FF596B';
      pnlRow.appendChild(pnlVal);
      pnlBadge.appendChild(pnlRow);
      simCard.appendChild(pnlBadge);

      const mGrid = el('div', 'grid-4');
      [
        ['الدخول', formatP(simulatedTrade.entryPrice, simulatedTrade.decimals)],
        ['السعر الحي', formatP(simulatedTrade.currentPrice, simulatedTrade.decimals)],
        ['الوقف SL', formatP(simulatedTrade.stopLoss, simulatedTrade.decimals)],
        ['الهدف TP', formatP(simulatedTrade.takeProfit, simulatedTrade.decimals)]
      ].forEach(([l, v]) => {
        const mb = el('div', 'metric-box');
        mb.appendChild(el('div', 'metric-label', l));
        mb.appendChild(el('div', 'metric-value num', v));
        mGrid.appendChild(mb);
      });
      simCard.appendChild(mGrid);

      const span = Math.max(Math.abs(simulatedTrade.takeProfit - simulatedTrade.stopLoss), 1e-8);
      const prog = simulatedTrade.direction === 'BEARISH'
        ? (simulatedTrade.stopLoss - simulatedTrade.currentPrice) / span
        : (simulatedTrade.currentPrice - simulatedTrade.stopLoss) / span;
      const pct = Math.max(3, Math.min(100, Math.round(prog * 100)));

      const track = el('div', 'progress-track');
      track.style.margin = '10px 0';
      const fill = el('div', 'progress-fill');
      fill.style.width = `${pct}%`;
      fill.style.background = pct >= 45 ? '#22F5A8' : '#FF596B';
      track.appendChild(fill);
      simCard.appendChild(track);

      const btnRow = el('div', 'row-between');
      if (simulatedTrade.status === 'OPEN') {
        const tickBtn = el('button', 'btn-primary', '🔄 تحديث السعر');
        tickBtn.style.flex = '1';
        tickBtn.onclick = () => actions.refreshSimulatedTradeTick();
        btnRow.appendChild(tickBtn);
      } else {
        const newBtn = el('button', 'btn-gold', '▶ صفقة جديدة');
        newBtn.style.flex = '1';
        newBtn.onclick = () => actions.openSimulatedTrade();
        btnRow.appendChild(newBtn);
      }
      const closeBtn = el('button', 'btn-outline', 'إغلاق');
      closeBtn.onclick = () => actions.closeSimulatedTrade();
      btnRow.appendChild(closeBtn);
      simCard.appendChild(btnRow);
    }
    mainCol.appendChild(simCard);

    // 4B. The All-Seeing Eye (العين الساهرة — مراقبة صفقاتك المفتوحة)
    const eyeTrades = state.sciFi?.monitoredTrades || [];
    const hasEyeDanger = eyeTrades.some((t) => t.isReversingAgainstUser);
    const eyeCard = el('div', `card ${hasEyeDanger ? 'bearish' : ''}`);
    eyeCard.appendChild(el('div', 'section-title', '👁️ العين الساهرة (The All-Seeing Eye) • بيست'));
    eyeCard.appendChild(el('p', 'muted', 'أدخل صفقاتك المفتوحة ليراقبها بيست وينبهك فور انعكاس السوق ضدك.'));
    if (hasEyeDanger) {
      const warn = el('div', 'badge bear', '🚨 بيست ينبهك: السوق بدأ يقلب ضدك، اخرج الآن!');
      warn.style.marginBottom = '8px';
      eyeCard.appendChild(warn);
    }
    const eyeForm = el('div', 'grid-3');
    const dirSel = el('select', 'input-field');
    [['BULLISH', 'شراء BUY'], ['BEARISH', 'بيع SELL']].forEach(([v, l]) => {
      const o = el('option', '', l); o.value = v; dirSel.appendChild(o);
    });
    const entIn = el('input', 'input-field num');
    entIn.placeholder = `سعر الدخول (${selectedSymbol})`;
    entIn.value = signal ? formatP(signal.currentPrice, signal.instrument.decimals) : '';
    const slIn = el('input', 'input-field num');
    slIn.placeholder = 'وقف الخسارة (اختياري)';
    eyeForm.append(dirSel, entIn, slIn);
    eyeCard.appendChild(eyeForm);
    const addEyeBtn = el('button', 'btn-primary', '👁️ تفعيل مراقبة الصفقة');
    addEyeBtn.style.width = '100%';
    addEyeBtn.style.marginTop = '8px';
    addEyeBtn.onclick = () => actions.addMonitoredTrade({
      symbol: selectedSymbol,
      direction: dirSel.value,
      entryPrice: Number(entIn.value || signal?.currentPrice || 0),
      stopLoss: slIn.value ? Number(slIn.value) : null
    });
    eyeCard.appendChild(addEyeBtn);
    eyeTrades.forEach((tr) => {
      const row = el('div', `card ${tr.isReversingAgainstUser ? 'bearish' : 'bullish'}`);
      row.style.marginTop = '8px';
      const r = el('div', 'row-between');
      const left = el('div');
      left.appendChild(el('strong', '', `${tr.symbol} • ${tr.direction} @ ${tr.entryPrice}`));
      left.appendChild(el('div', 'muted', tr.alertReasonArabic || 'قيد المراقبة اللحظية بواسطة بيست...'));
      const rmBtn = el('button', 'btn-outline', 'إزالة');
      rmBtn.onclick = () => actions.removeMonitoredTrade(tr.id);
      r.append(left, rmBtn);
      row.appendChild(r);
      eyeCard.appendChild(row);
    });
    mainCol.appendChild(eyeCard);

    // 5. Why This Decision? + Interactive "لماذا؟ (Why?)" Button
    if (signal) {
      const ind = signal.indicators;
      const whyCard = el('div', 'card');
      const whyHdr = el('div', 'row-between');
      whyHdr.appendChild(el('div', 'section-title', '✨ لماذا هذا القرار؟'));
      const whyBtn = el('button', 'btn-outline', showDetailedWhy ? 'إخفاء الشرح' : '❓ لماذا؟ (Why?)');
      whyBtn.onclick = () => actions.toggleWhyExplanation();
      whyHdr.appendChild(whyBtn);
      whyCard.appendChild(whyHdr);

      const emaRel = signal.currentPrice >= ind.ema200 ? 'صاعد أعلى EMA 200' : 'هابط أسفل EMA 200';
      const trend = ind.ema20 >= ind.ema50 ? 'اتجاه المتوسطات صاعد' : 'اتجاه المتوسطات هابط';
      const reason =
        signal.direction === 'BULLISH'
          ? `اختار بيست الشراء (BUY) لأن ${trend}، ومؤشر EMA 200 (${emaRel})، ومؤشر ADX عند ${ind.adx14.toFixed(1)} مع توافق فلاتر الأمان.`
          : signal.direction === 'BEARISH'
          ? `اختار بيست البيع (SELL) لأن ${trend}، ومؤشر EMA 200 (${emaRel})، ومؤشر ADX عند ${ind.adx14.toFixed(1)} تحت ضغط بيعي واضح.`
          : `نصح بيست بالانتظار (WAIT) لأن الزخم متوازن حالياً (${emaRel}) ويفضل انتظار تأكيد أوضح من الفلاتر السبعة.`;
      whyCard.appendChild(el('p', '', reason));

      if (showDetailedWhy) {
        const detailBox = el('div', 'terminal-box');
        detailBox.style.whiteSpace = 'pre-line';
        detailBox.style.fontFamily = 'inherit';
        detailBox.textContent = buildBeastDetailedWhyExplanation(signal);
        whyCard.appendChild(detailBox);
      }
      mainCol.appendChild(whyCard);
    }

    // Side Guide Panel (What is this app? / How to use? / Key Features)
    const sideCard = el('div', 'card');
    sideCard.style.zIndex = '2';
    sideCard.appendChild(el('div', 'section-title', '📘 دليل التطبيق والمميزات'));
    sideCard.appendChild(el('h4', '', 'ما هو هذا التطبيق؟'));
    sideCard.appendChild(el('p', 'muted', 'أداة تحليل ذكية تراقب الأسواق المباشرة وتحسب المؤشرات الفنية وفلاتر الأمان السبعة لاتخاذ قرار تداول مدروس.'));

    sideCard.appendChild(el('h4', '', 'كيف تستخدمه؟'));
    ['1. اختر الزوج والفريم الزمني المناسب.', '2. اضغط على «توليد إشارة» وشاهد التفكير الحي والرادار.', '3. ادخل الصفقة بلوت مناسب (مثل 0.01) مع الهدف ووقف الخسارة.'].forEach((step) => {
      sideCard.appendChild(el('div', 'filter-row', step));
    });

    sideCard.appendChild(el('h4', '', 'المميزات الرئيسية'));
    [
      '7 فلاتر ذهبية (Golden Filters)',
      'البث التلقائي (Auto-Pilot)',
      'تنبيهات تيليجرام (Telegram Alerts)',
      'درع الأخبار 30 دقيقة (News Shield)',
      'التحليل متعدد الفريمات (Multi-Timeframe)',
      isSoundEnabled ? '🔊 الصوت السينمائي والمساعد العربي نشط' : '🔇 الصوت مكتوم حالياً'
    ].forEach((feat) => {
      const r = el('div', 'filter-row');
      r.appendChild(el('span', '', `✅ ${feat}`));
      sideCard.appendChild(r);
    });

    layout.append(mainCol, sideCard);
    container.appendChild(layout);
  }

  function renderChartAnalyzer(container, state, actions) {
    container.replaceChildren();
    const { chartAnalysis } = state;
    const card = el('div', 'card glow');
    card.appendChild(el('div', 'section-title', '✨ محلل صور الشارت بالذكاء الاصطناعي'));
    card.appendChild(el('p', 'muted', 'ارفع لقطة شاشة لأي شارت من منصة MT5 أو TradingView لتحليل الاتجاه والدعوم والمقاومات والهدف ووقف الخسارة.'));

    const fileInput = el('input', 'input-field');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.onchange = (e) => {
      const file = e.target.files?.[0];
      if (file) actions.analyzeUploadedChart(file);
    };
    card.appendChild(fileInput);

    if (chartAnalysis.loading) {
      card.appendChild(el('p', '', '⏳ جاري قراءة وتحليل صورة الشارت...'));
    }
    if (chartAnalysis.error) {
      const err = el('div', 'card bearish', chartAnalysis.error);
      err.style.marginTop = '10px';
      card.appendChild(err);
    }
    if (chartAnalysis.report) {
      const r = chartAnalysis.report;
      const res = el('div', 'card bullish');
      res.style.marginTop = '12px';
      res.appendChild(el('div', 'section-title', `${r.detectedPairOrAsset} (${r.detectedTimeframe}) — ${r.patternName}`));
      res.appendChild(el('p', '', r.summaryArabic));
      const g = el('div', 'grid-3');
      [
        ['الدخول المقترح', r.entrySuggestion],
        ['وقف الخسارة', r.stopLossSuggestion],
        ['الهدف', r.takeProfitSuggestion],
        ['الدعوم', r.supportLevels],
        ['المقاومات', r.resistanceLevels],
        ['نسبة الثقة', `${r.confidencePercent}%`]
      ].forEach(([l, v]) => {
        const mb = el('div', 'metric-box');
        mb.appendChild(el('div', 'metric-label', l));
        mb.appendChild(el('div', 'metric-value', v));
        g.appendChild(mb);
      });
      res.appendChild(g);
      card.appendChild(res);
    }

    container.appendChild(card);
  }

  function renderSettings(container, state, actions) {
    container.replaceChildren();
    const { settings, catalog, testProviderMsg, testTelegramMsg } = state;

    // 1. API Keys Integration (TwelveData, Deriv, Free Live)
    const apiCard = el('div', 'card glow');
    apiCard.appendChild(el('div', 'section-title', '🔑 مفاتيح الـ API ومزود البيانات'));
    apiCard.appendChild(el('p', 'muted', 'تُحفظ الإعدادات محلياً في متصفح Chrome ويتم إرسالها للخادم عند جلب الإشارات أو اختبار الاتصال.'));

    const provRow = el('div', 'grid-3');
    provRow.style.margin = '10px 0';
    [
      ['FREE_LIVE', 'مباشر مجاني'],
      ['TWELVEDATA', 'TwelveData API'],
      ['DERIV', 'Deriv WebSocket']
    ].forEach(([key, label]) => {
      const btn = el('button', `btn-outline ${settings.dataProvider === key ? 'active' : ''}`, label);
      btn.onclick = () => actions.updateSetting('dataProvider', key);
      provRow.appendChild(btn);
    });
    apiCard.appendChild(provRow);

    const tdInput = el('input', 'input-field');
    tdInput.type = 'password';
    tdInput.placeholder = 'TwelveData API Key';
    tdInput.value = settings.twelveDataApiKey || '';
    tdInput.oninput = (e) => actions.updateSetting('twelveDataApiKey', e.target.value);

    const derivGrid = el('div', 'grid-2');
    derivGrid.style.marginTop = '10px';
    const dAppInput = el('input', 'input-field num');
    dAppInput.placeholder = 'Deriv App ID (مثال: 1089)';
    dAppInput.value = settings.derivAppId || '';
    dAppInput.oninput = (e) => actions.updateSetting('derivAppId', e.target.value);

    const dTokInput = el('input', 'input-field');
    dTokInput.type = 'password';
    dTokInput.placeholder = 'Deriv API Token';
    dTokInput.value = settings.derivApiToken || '';
    dTokInput.oninput = (e) => actions.updateSetting('derivApiToken', e.target.value);
    derivGrid.append(dAppInput, dTokInput);

    const freeCheckLabel = el('label', 'filter-row');
    freeCheckLabel.style.marginTop = '10px';
    freeCheckLabel.appendChild(el('span', '', 'استخدام البيانات المجانية المباشرة دائماً'));
    const freeChk = el('input');
    freeChk.type = 'checkbox';
    freeChk.checked = Boolean(settings.preferFreeLiveFeed);
    freeChk.onchange = (e) => actions.updateSetting('preferFreeLiveFeed', e.target.checked);
    freeCheckLabel.appendChild(freeChk);

    const testBtn = el('button', 'btn-primary', 'حفظ واختبار الاتصال (Save & Test)');
    testBtn.style.width = '100%';
    testBtn.style.marginTop = '10px';
    testBtn.onclick = () => actions.saveAndTestProvider();

    apiCard.append(tdInput, derivGrid, freeCheckLabel, testBtn);
    if (testProviderMsg) {
      const msgBox = el('div', `card ${testProviderMsg.ok ? 'bullish' : 'bearish'}`, testProviderMsg.text);
      msgBox.style.marginTop = '10px';
      apiCard.appendChild(msgBox);
    }
    container.appendChild(apiCard);

    // 2. Telegram Settings
    const tgCard = el('div', 'card');
    tgCard.appendChild(el('div', 'section-title', '✈️ الإرسال عبر Telegram'));
    const tgGrid = el('div', 'grid-2');
    tgGrid.style.margin = '10px 0';
    const tgTok = el('input', 'input-field');
    tgTok.type = 'password';
    tgTok.placeholder = 'Telegram Bot Token';
    tgTok.value = settings.telegramBotToken || '';
    tgTok.oninput = (e) => actions.updateSetting('telegramBotToken', e.target.value);

    const tgChat = el('input', 'input-field num');
    tgChat.placeholder = 'Telegram Chat ID (مثال: -100123456)';
    tgChat.value = settings.telegramChatId || '';
    tgChat.oninput = (e) => actions.updateSetting('telegramChatId', e.target.value);
    tgGrid.append(tgTok, tgChat);

    const tgTestBtn = el('button', 'btn-outline', 'إرسال رسالة تجريبية');
    tgTestBtn.style.width = '100%';
    tgTestBtn.onclick = () => actions.testTelegram();
    tgCard.append(tgGrid, tgTestBtn);
    if (testTelegramMsg) {
      const msgBox = el('div', `card ${testTelegramMsg.ok ? 'bullish' : 'bearish'}`, testTelegramMsg.text);
      msgBox.style.marginTop = '10px';
      tgCard.appendChild(msgBox);
    }
    container.appendChild(tgCard);

    // 3. Risk Calculator & Engine Defaults
    const riskCard = el('div', 'card');
    riskCard.appendChild(el('div', 'section-title', '🧮 حاسبة المخاطر وإعدادات المحرك'));
    const rGrid = el('div', 'grid-3');
    rGrid.style.margin = '10px 0';

    const balInput = el('input', 'input-field num');
    balInput.type = 'number';
    balInput.placeholder = 'رأس المال ($)';
    balInput.value = String(settings.accountBalanceUsd ?? 200);
    balInput.oninput = (e) => actions.updateSetting('accountBalanceUsd', Number(e.target.value) || 200);

    const riskInput = el('input', 'input-field num');
    riskInput.type = 'number';
    riskInput.step = '0.25';
    riskInput.placeholder = 'نسبة المخاطرة (%)';
    riskInput.value = String(settings.riskPercent ?? 1.0);
    riskInput.oninput = (e) => actions.updateSetting('riskPercent', Number(e.target.value) || 1.0);

    const rrInput = el('input', 'input-field num');
    rrInput.type = 'number';
    rrInput.step = '0.1';
    rrInput.placeholder = 'نسبة R:R (مثال 2.4)';
    rrInput.value = String(settings.targetRiskReward ?? 2.4);
    rrInput.oninput = (e) => actions.updateSetting('targetRiskReward', Number(e.target.value) || 2.4);

    rGrid.append(balInput, riskInput, rrInput);
    riskCard.appendChild(rGrid);

    const shieldLabel = el('label', 'filter-row');
    shieldLabel.appendChild(el('span', '', 'تفعيل درع الأخبار (إيقاف قبل الأخبار بـ 15 دقيقة)'));
    const shChk = el('input');
    shChk.type = 'checkbox';
    shChk.checked = settings.newsShieldEnabled !== false;
    shChk.onchange = (e) => actions.updateSetting('newsShieldEnabled', e.target.checked);
    shieldLabel.appendChild(shChk);
    riskCard.appendChild(shieldLabel);

    const saveBtn = el('button', 'btn-primary', '💾 حفظ جميع الإعدادات');
    saveBtn.style.width = '100%';
    saveBtn.style.marginTop = '10px';
    saveBtn.onclick = () => actions.saveAllSettings();
    riskCard.appendChild(saveBtn);
    container.appendChild(riskCard);
  }

  function populateThinkingTerminal(termCard, state) {
    termCard.replaceChildren();
    const { signal, selectedSymbol, selectedTimeframe, thinkingStep, isThinking } = state;
    const termHdr = el('div', 'row-between');
    termHdr.appendChild(el('div', 'section-title', '💻 التفكير الحي للمساعد (Live Log)'));
    termHdr.appendChild(el('span', `badge ${isThinking ? 'gold' : 'bull'} num`, isThinking ? 'RUNNING' : 'READY'));
    termCard.appendChild(termHdr);

    const stepsToShow = thinkingStep;
    const lines = [];
    if (stepsToShow >= 1) lines.push([`📡 Reading candles from ${selectedTimeframe} timeframe (${selectedSymbol})...`, '#E1EEF5']);
    if (signal) {
      const ind = signal.indicators;
      const d = signal.instrument.decimals;
      if (stepsToShow >= 2) lines.push([`🧮 Calculating RSI (${ind.rsi14.toFixed(1)}), ADX (${ind.adx14.toFixed(1)}), EMA 200 (${formatP(ind.ema200, d)})...`, '#1FF2CC']);
      if (stepsToShow >= 3) {
        const f1 = signal.safetyFilters.find((f) => f.id === 1)?.passed ? '✅' : '⚠️';
        const f2 = signal.safetyFilters.find((f) => f.id === 2)?.passed ? '✅' : '⚠️';
        const f6 = signal.safetyFilters.find((f) => f.id === 6)?.passed ? '✅' : '⚠️';
        lines.push([`🛡️ Checking Golden Filters: Fake-out ${f1}, Stop Hunt ${f2}, Strong Candle ${f6} (${signal.safetyPassedCount}/7)`, '#FFD166']);
      }
      if (stepsToShow >= 4) {
        const act = signal.direction === 'BULLISH' ? 'BUY (شراء)' : signal.direction === 'BEARISH' ? 'SELL (بيع)' : 'WAIT (انتظار)';
        const col = signal.direction === 'BULLISH' ? '#22F5A8' : signal.direction === 'BEARISH' ? '#FF596B' : '#FFC145';
        lines.push([`🎯 Decision: ${act} with ${signal.confidencePercent}% confidence.`, col]);
      }
      if (stepsToShow >= 5) {
        lines.push([`💰 Risk Management: Target ${formatP(signal.takeProfit, d)}, Stop Loss ${formatP(signal.stopLoss, d)}, Lot ${Number(state.recommendedLotSize).toFixed(2)}.`, '#FFFFFF']);
      }
    }
    lines.forEach(([txt, col]) => {
      const p = el('div', 'terminal-line', txt);
      p.style.color = col;
      termCard.appendChild(p);
    });
  }

  function updateThinkingTerminal(container, state) {
    if (!container) return;
    const termCard = container.querySelector('#cc-terminal-box');
    if (termCard) {
      populateThinkingTerminal(termCard, state);
    }
  }

  function parseInternalChatQuery(rawText, fallbackSymbol = 'XAU/USD', fallbackTimeframe = '15m') {
    const fx = window.SamerEffects;
    const norm = fx.normalizeArabicVoice(rawText);
    if (!norm) {
      return {
        type: 'UNRECOGNIZED',
        message: 'يرجى كتابة أو نطق طلب التحليل، مثل: «حلل الذهب 15 دقيقة» أو «حلل اليورو 5 دقائق».'
      };
    }

    const detectedPair = fx.parseVoicePairSymbol(norm);
    const detectedTf = fx.parseVoiceTimeframe(norm);
    if (detectedPair || detectedTf) {
      return {
        type: 'ANALYZE_SIGNAL',
        symbol: detectedPair || fallbackSymbol,
        timeframe: detectedTf || fallbackTimeframe
      };
    }

    if (
      norm.includes('حلل') ||
      norm.includes('تحليل') ||
      norm.includes('توصيه') ||
      norm.includes('اشاره') ||
      norm.includes('السوق') ||
      norm.includes('analyze') ||
      norm.includes('signal')
    ) {
      return {
        type: 'ANALYZE_SIGNAL',
        symbol: fallbackSymbol,
        timeframe: fallbackTimeframe
      };
    }

    if (
      norm.includes('مرحب') ||
      norm.includes('اهلا') ||
      norm.includes('سلام') ||
      norm.includes('مساعد') ||
      norm.includes('اوامر') ||
      norm.includes('كيف') ||
      norm.includes('من انت') ||
      norm.includes('help')
    ) {
      return { type: 'SHOW_HELP' };
    }

    return {
      type: 'UNRECOGNIZED',
      message: 'أعمل بالمحرك الداخلي والفلاتر السبعة فقط (بدون ذكاء خارجي). جرب كتابة: «حلل الذهب 15 دقيقة» أو «حلل اليورو 5 دقائق».'
    };
  }

  function formatChatSignalReply(signal, timestampDisplay) {
    const d = signal.instrument.decimals;
    const actionLabel =
      signal.direction === 'BULLISH'
        ? 'شراء (BUY) 🟢'
        : signal.direction === 'BEARISH'
        ? 'بيع (SELL) 🔴'
        : 'انتظار (WAIT) 🟡';
    const entryStr = formatP(signal.entryPrice, d);
    const slStr = formatP(signal.stopLoss, d);
    const tpStr = formatP(signal.takeProfit, d);
    const whyReason = buildBeastDetailedWhyExplanation(signal);

    const text = [
      `📊 تحليل ${signal.instrument.arabicName || signal.instrument.symbol} (${signal.instrument.symbol}) • فريم ${signal.timeframe.arabicLabel || signal.timeframe.shortLabel}`,
      `• الإشارة: ${actionLabel}`,
      `• نسبة الثقة: ${signal.confidencePercent}%`,
      `• سعر الدخول: ${entryStr}`,
      `• وقف الخسارة (SL): ${slStr}`,
      `• الهدف (TP): ${tpStr}`,
      `• الفلاتر السبعة: ${signal.safetyPassedCount}/7`,
      '',
      `💡 السبب:\n${whyReason}`
    ].join('\n');

    return {
      id: Date.now() + Math.floor(Math.random() * 1000),
      isUser: false,
      text,
      timestampDisplay,
      symbol: signal.instrument.symbol,
      timeframeLabel: signal.timeframe.shortLabel,
      direction: signal.direction,
      confidencePercent: signal.confidencePercent,
      entryPrice: entryStr,
      stopLoss: slStr,
      takeProfit: tpStr,
      safetyPassedCount: signal.safetyPassedCount
    };
  }

  function renderChatPage(container, state, actions) {
    container.replaceChildren();
    const {
      chatMessages = [],
      chatAnalyzing = false,
      chatDictating = false,
      chatDraft = '',
      chatVoiceStatus = ''
    } = state;

    const shell = el('div', 'chat-shell');

    // 1. WhatsApp-style Holographic Chat Header
    const headerCard = el('div', 'card glow');
    const hdrRow = el('div', 'row-between');
    const titleCol = el('div');
    const kicker = el('div', 'metric-label', 'INTERNAL 7-FILTER ENGINE • LIVE CHAT');
    kicker.style.color = 'var(--teal)';
    kicker.style.fontFamily = 'var(--font-hud)';
    titleCol.appendChild(kicker);
    titleCol.appendChild(el('div', 'section-title', '💬 المحادثة الذكية • محلل الفلاتر السبعة'));
    titleCol.appendChild(el('div', 'muted', 'تحليل حقيقي فوري بالمنطق الداخلي (بدون ChatGPT) • يحفظ آخر 10 رسائل'));

    const clearBtn = el('button', 'btn-outline', '🗑️ مسح السجل');
    clearBtn.onclick = () => actions.clearChatHistory();
    hdrRow.append(titleCol, clearBtn);
    headerCard.appendChild(hdrRow);
    shell.appendChild(headerCard);

    // 2. Scrollable Messages Feed (Last 10 Messages)
    const feed = el('div', 'chat-feed');
    chatMessages.forEach((msg) => {
      const dirCls =
        msg.direction === 'BULLISH' ? 'bull' : msg.direction === 'BEARISH' ? 'bear' : msg.direction === 'NEUTRAL' ? 'wait' : '';
      const row = el('div', `chat-row ${msg.isUser ? 'user' : `assistant ${dirCls}`}`);
      const bubble = el('div', 'chat-bubble');

      if (!msg.isUser && msg.direction) {
        const topRow = el('div', 'row-between');
        const badgeCls = msg.direction === 'BULLISH' ? 'bull' : msg.direction === 'BEARISH' ? 'bear' : 'gold';
        const act =
          msg.direction === 'BULLISH'
            ? `BUY • شراء ${msg.confidencePercent ?? 0}%`
            : msg.direction === 'BEARISH'
            ? `SELL • بيع ${msg.confidencePercent ?? 0}%`
            : `WAIT • انتظار ${msg.confidencePercent ?? 0}%`;
        topRow.appendChild(el('span', `badge ${badgeCls} num`, act));
        if (msg.safetyPassedCount !== undefined) {
          topRow.appendChild(el('span', 'badge teal num', `فلاتر ${msg.safetyPassedCount}/7`));
        }
        bubble.appendChild(topRow);

        if (msg.entryPrice && msg.stopLoss && msg.takeProfit) {
          const pills = el('div', 'chat-price-pills');
          [
            ['الدخول', msg.entryPrice, 'var(--teal)'],
            ['SL', msg.stopLoss, 'var(--bear)'],
            ['TP', msg.takeProfit, 'var(--bull)']
          ].forEach(([lbl, val, col]) => {
            const pill = el('div', 'chat-price-pill');
            pill.appendChild(el('span', '', lbl));
            const st = el('strong', 'num', val);
            st.style.color = col;
            pill.appendChild(st);
            pills.appendChild(pill);
          });
          bubble.appendChild(pills);
        }
      }

      bubble.appendChild(el('div', 'chat-msg-text', msg.text));

      const foot = el('div', 'chat-bubble-foot');
      foot.appendChild(el('span', 'num', msg.timestampDisplay || ''));
      if (!msg.isUser) {
        const spkBtn = el('button', 'chat-speak-btn', '🗣️');
        spkBtn.type = 'button';
        spkBtn.title = 'قراءة التحليل صوتياً';
        spkBtn.onclick = () => actions.speakChatReply(msg.text);
        foot.appendChild(spkBtn);
      }
      bubble.appendChild(foot);

      row.appendChild(bubble);
      feed.appendChild(row);
    });

    if (chatAnalyzing) {
      const waitRow = el('div', 'chat-row assistant');
      const waitBubble = el('div', 'chat-bubble');
      waitBubble.appendChild(el('div', 'chat-msg-text', '⏳ جاري قراءة الشموع وفحص الفلاتر السبعة...'));
      waitRow.appendChild(waitBubble);
      feed.appendChild(waitRow);
    }

    shell.appendChild(feed);

    if (chatVoiceStatus) {
      const stBanner = el('div', 'muted', chatVoiceStatus);
      stBanner.style.color = 'var(--gold)';
      stBanner.style.padding = '0 6px';
      shell.appendChild(stBanner);
    }

    // 3. Quick Prompts Row
    const quickRow = el('div', 'chips-scroll');
    ['حلل الذهب 15 دقيقة', 'حلل اليورو 5 دقائق', 'حلل الباوند ساعة', 'حلل البيتكوين 4 ساعات', 'مساعدة'].forEach((prompt) => {
      const chip = el('button', 'tf-chip', prompt);
      chip.type = 'button';
      chip.disabled = chatAnalyzing;
      chip.onclick = () => actions.sendChatMessage(prompt);
      quickRow.appendChild(chip);
    });
    shell.appendChild(quickRow);

    // 4. WhatsApp-style Composer (Mic + Input + Send)
    const composer = el('form', 'chat-composer');
    const micBtn = el('button', `chat-mic-btn ${chatDictating ? 'recording' : ''}`, chatDictating ? '⏹️' : '🎙️');
    micBtn.type = 'button';
    micBtn.title = 'إدخال صوتي';
    micBtn.setAttribute('aria-label', 'إدخال صوتي');
    micBtn.onclick = () => actions.dictateChatMessage();

    const input = el('input', 'input-field');
    input.type = 'text';
    input.placeholder = 'اكتب: حلل الذهب 15 دقيقة أو حلل اليورو 5 دقائق...';
    input.value = chatDraft;

    const sendBtn = el('button', 'chat-send-btn', 'إرسال ➤');
    sendBtn.type = 'submit';
    sendBtn.disabled = !chatDraft.trim() || chatAnalyzing;

    input.oninput = (e) => {
      actions.updateChatDraft(e.target.value);
      sendBtn.disabled = !e.target.value.trim() || chatAnalyzing;
    };

    composer.onsubmit = (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val || chatAnalyzing) return;
      actions.sendChatMessage(val);
    };

    composer.append(micBtn, input, sendBtn);
    shell.appendChild(composer);
    container.appendChild(shell);

    requestAnimationFrame(() => {
      feed.scrollTop = feed.scrollHeight;
    });
  }

  return {
    buildBeastDetailedWhyExplanation,
    parseInternalChatQuery,
    formatChatSignalReply,
    renderSafetyFilters,
    renderAiCommandCenter,
    updateThinkingTerminal,
    renderChatPage,
    renderChartAnalyzer,
    renderSettings
  };
})();

