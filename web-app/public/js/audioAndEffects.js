'use strict';

window.SamerEffects = (function () {
  let muted = false;
  let audioCtx = null;
  let humMasterGain = null;
  let humOscillators = [];
  let humActive = false;

  let matrixRafId = null;
  let matrixCanvas = null;

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (muted) {
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      if (humMasterGain && audioCtx) {
        humMasterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.08);
      }
    } else if (humActive && humMasterGain && audioCtx) {
      humMasterGain.gain.setTargetAtTime(0.035, audioCtx.currentTime, 0.15);
    }
  }

  function isMuted() {
    return muted;
  }

  function speakArabic(text) {
    if (muted || !text || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ar-SA';
      utter.rate = 0.96;
      utter.pitch = 1.0;
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const arVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ar'));
      if (arVoice) utter.voice = arVoice;
      window.speechSynthesis.speak(utter);
    } catch (_) {
      // Speech API optional if browser blocks autoplay before user gesture
    }
  }

  function ensureAudioContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function startAmbientHum() {
    if (humActive) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    try {
      humActive = true;
      humMasterGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 210;

      humMasterGain.gain.setValueAtTime(muted ? 0 : 0.035, ctx.currentTime);
      filter.connect(humMasterGain);
      humMasterGain.connect(ctx.destination);

      humOscillators = [64, 96, 128].map((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        oscGain.gain.value = idx === 0 ? 0.65 : idx === 1 ? 0.25 : 0.1;
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
        return osc;
      });
    } catch (_) {
      humActive = false;
    }
  }

  function stopAmbientHum() {
    humActive = false;
    humOscillators.forEach((osc) => {
      try { osc.stop(); osc.disconnect(); } catch (_) {}
    });
    humOscillators = [];
    if (humMasterGain) {
      try { humMasterGain.disconnect(); } catch (_) {}
      humMasterGain = null;
    }
  }

  function triggerShockEffect() {
    const wrapper = document.getElementById('shock-wrapper');
    const overlay = document.getElementById('glitch-overlay');
    if (!wrapper || !overlay) return;
    wrapper.classList.remove('shaking');
    overlay.classList.add('hidden');
    void wrapper.offsetWidth; // restart CSS animation cleanly
    wrapper.classList.add('shaking');
    overlay.classList.remove('hidden');
    setTimeout(() => {
      wrapper.classList.remove('shaking');
      overlay.classList.add('hidden');
    }, 1020);
  }

  function startMatrixRain() {
    if (matrixRafId) return;
    if (!matrixCanvas) {
      matrixCanvas = document.createElement('canvas');
      matrixCanvas.id = 'matrix-rain-canvas';
    }
    const wrapper = document.getElementById('shock-wrapper');
    if (wrapper && !wrapper.style.zIndex) wrapper.style.zIndex = '1';
    if (!matrixCanvas.parentNode) {
      document.body.prepend(matrixCanvas);
    }

    const drops = Array.from({ length: 24 }, (_, idx) => ({
      xFrac: (idx + 0.5) / 24,
      y: ((idx * 47) % 500),
      speed: 1.6 + ((idx * 13) % 7) * 0.35
    }));

    function frame() {
      if (!document.getElementById('view-ai_command_center')?.classList.contains('active')) {
        stopMatrixRain();
        return;
      }
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (matrixCanvas.width !== Math.floor(w * dpr) || matrixCanvas.height !== Math.floor(h * dpr)) {
        matrixCanvas.width = Math.floor(w * dpr);
        matrixCanvas.height = Math.floor(h * dpr);
      }
      const ctx = matrixCanvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const glyphs = '01アイウエオカキクケコ∑∆Ω';
      ctx.font = 'bold 13px monospace';

      for (const drop of drops) {
        const x = drop.xFrac * w;
        drop.y = (drop.y + drop.speed) % (h + 180);
        for (let step = 0; step < 10; step++) {
          const gy = drop.y - step * 16;
          if (gy < -16 || gy > h) continue;
          const fade = Math.max(0, 1 - step / 10);
          ctx.fillStyle = step === 0 ? 'rgba(255,255,255,0.24)' : `rgba(34,245,168,${(0.16 * fade).toFixed(3)})`;
          const ch = glyphs[(Math.floor(drop.y / 14) + step) % glyphs.length];
          ctx.fillText(ch, x, gy);
        }
      }
      matrixRafId = requestAnimationFrame(frame);
    }
    matrixRafId = requestAnimationFrame(frame);
  }

  function stopMatrixRain() {
    if (matrixRafId) {
      cancelAnimationFrame(matrixRafId);
      matrixRafId = null;
    }
    if (matrixCanvas && matrixCanvas.parentNode) {
      matrixCanvas.parentNode.removeChild(matrixCanvas);
    }
  }

  const BEAST_GREETING_ARABIC = 'أهلاً بك! أنا بيست، مساعدك الذكي. كيف أقدر أساعدك اليوم؟';
  const STARK_DESK_GREETING_ARABIC = 'مكتب ستارك الهولوغرافي جاهز. تحدث معي الآن لطلب تحليل أي زوج وفريم، مثل: اعطيني تحليل الذهب 15 دقيقة.';

  let recognition = null;
  let keepBeastListening = false;
  let lastCommandTime = 0;

  function normalizeArabicVoice(raw) {
    return String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/\s+/g, ' ');
  }

  function parseVoiceTimeframe(norm) {
    if (/\b45\b|45\s*(د|m)|خمسه واربعين/.test(norm)) return '45m';
    if (/\b30\b|30\s*(د|m)|نصف ساعه|نص ساعه|ثلاثين دقيقه/.test(norm)) return '30m';
    if (/\b15\b|15\s*(د|m)|ربع ساعه|خمستاشر/.test(norm)) return '15m';
    if (/\b5\b|5\s*(د|m)|خمس دق|خمس دقايق/.test(norm)) return '5m';
    if (/\b1\s*(د|دقيقه|m)\b|فريم دقيقه|دقيقه واحده|\bدقيقه\b/.test(norm)) return '1m';
    if (/\b8\s*(ساعات|ساعه|h)\b|ثمان ساعات|8h/.test(norm)) return '8h';
    if (/\b4\s*(ساعات|ساعه|h)\b|اربع ساعات|4h/.test(norm)) return '4h';
    if (/\b2\s*(ساعات|ساعه|h)\b|ساعتين|2h/.test(norm)) return '2h';
    if (/\b1\s*(ساعه|h)\b|فريم ساعه|ساعه واحده|\bالساعه\b|\bساعه\b|1h/.test(norm)) return '1h';
    if (/يومي|يوم واحد|1d|daily/.test(norm)) return '1d';
    if (/اسبوعي|اسبوع|1w|weekly/.test(norm)) return '1w';
    if (/شهري|شهر|monthly/.test(norm)) return '1M';
    return null;
  }

  function parseVoicePairSymbol(norm) {
    const hasEuro = norm.includes('يورو') || norm.includes('eur');
    const hasPound = norm.includes('باوند') || norm.includes('جنيه') || norm.includes('استرليني') || norm.includes('gbp');
    const hasJpy = /\bالين\b|\bين\b|jpy/.test(norm);
    const hasAud = norm.includes('استرالي') || norm.includes('aud');
    const hasChf = norm.includes('فرنك') || norm.includes('chf');
    const hasCad = norm.includes('كندي') || norm.includes('cad');
    const hasNzd = norm.includes('نيوزيلندي') || norm.includes('nzd');

    if (hasEuro && hasJpy) return 'EUR/JPY';
    if (hasPound && hasJpy) return 'GBP/JPY';
    if (hasEuro && hasPound) return 'EUR/GBP';
    if (hasAud && hasJpy) return 'AUD/JPY';
    if (hasChf && hasJpy) return 'CHF/JPY';
    if (hasEuro && hasAud) return 'EUR/AUD';
    if (hasEuro && hasChf) return 'EUR/CHF';
    if (hasPound && hasAud) return 'GBP/AUD';
    if (hasPound && hasCad) return 'GBP/CAD';
    if (hasNzd && hasJpy) return 'NZD/JPY';
    if (hasCad && hasJpy) return 'CAD/JPY';

    if (norm.includes('ذهب') || norm.includes('xau') || norm.includes('gold')) return 'XAU/USD';
    if (norm.includes('فضه') || norm.includes('xag') || norm.includes('silver')) return 'XAG/USD';
    if (norm.includes('بلاتين') || norm.includes('xpt') || norm.includes('platinum')) return 'XPT/USD';
    if (hasEuro) return 'EUR/USD';
    if (hasPound) return 'GBP/USD';
    if (hasJpy) return 'USD/JPY';
    if (hasChf) return 'USD/CHF';
    if (hasCad) return 'USD/CAD';
    if (hasAud) return 'AUD/USD';
    if (hasNzd) return 'NZD/USD';

    if (norm.includes('بيتكوين') || norm.includes('بتكوين') || norm.includes('btc') || norm.includes('bitcoin')) return 'BTC/USD';
    if (norm.includes('ايثيريوم') || norm.includes('ايثريوم') || norm.includes('eth')) return 'ETH/USD';
    if (norm.includes('بينانس') || norm.includes('bnb')) return 'BNB/USD';
    if (norm.includes('سولانا') || norm.includes('sol')) return 'SOL/USD';
    if (norm.includes('ريبل') || norm.includes('xrp')) return 'XRP/USD';
    if (norm.includes('دوج') || norm.includes('doge')) return 'DOGE/USD';
    if (norm.includes('كاردانو') || norm.includes('ada')) return 'ADA/USD';

    if (norm.includes('داو') || norm.includes('us30') || norm.includes('dow')) return 'US30';
    if (norm.includes('ناسداك') || norm.includes('nas100') || norm.includes('nasdaq')) return 'NAS100';
    if (norm.includes('ستاندرد') || norm.includes('spx') || norm.includes('sp500')) return 'SPX500';
    return null;
  }

  function parseBeastVoiceCommand(transcript) {
    const norm = normalizeArabicVoice(transcript);
    if (!norm) return null;

    const detectedPair = parseVoicePairSymbol(norm);
    const detectedTf = parseVoiceTimeframe(norm);
    const asksAnalysis =
      norm.includes('تحليل') ||
      norm.includes('حلل') ||
      norm.includes('اعطيني') ||
      norm.includes('توقع') ||
      norm.includes('اشاره') ||
      norm.includes('فريم') ||
      norm.includes('analyze') ||
      norm.includes('signal');

    if (detectedPair && (asksAnalysis || detectedTf || !norm.includes('افتح'))) {
      return { type: 'analyze_pair', symbol: detectedPair, timeframe: detectedTf };
    }
    if (detectedTf && asksAnalysis) {
      return { type: 'analyze_pair', symbol: null, timeframe: detectedTf };
    }

    if (norm.includes('مكتب') || norm.includes('ستارك') || norm.includes('هولوغرافي') || norm.includes('desk')) return { type: 'open_holographic_desk' };
    if (norm.includes('عرش') || norm.includes('throne')) return { type: 'open_throne_room' };
    if (norm.includes('مستقبل') || norm.includes('خيال علمي')) return { type: 'open_scifi_hub' };
    if (norm.includes('اعداد') || norm.includes('setting')) return { type: 'open_settings' };
    if (norm.includes('ماسح') || norm.includes('اشار') || norm.includes('scanner')) return { type: 'open_scanner' };
    if (norm.includes('اخبار') || norm.includes('خبر') || norm.includes('news')) return { type: 'open_news' };
    if (norm.includes('قوه العمل') || norm.includes('العملات')) return { type: 'open_strength' };
    if (norm.includes('فلاتر') || norm.includes('فلتر')) return { type: 'open_filters' };
    if (norm.includes('شارت') || norm.includes('رسم')) return { type: 'open_chart' };
    if (norm.includes('انزل') || norm.includes('لتحت') || norm.includes('تحت') || norm.includes('اسفل') || norm.includes('scroll down')) return { type: 'scroll_down' };
    if (norm.includes('اطلع') || norm.includes('لفوق') || norm.includes('فوق') || norm.includes('اعلي') || norm.includes('scroll up')) return { type: 'scroll_up' };
    if (norm.includes('لماذا') || norm.includes('ليش') || norm.includes('اشرح') || norm.includes('السبب') || norm.includes('why')) return { type: 'explain_why' };
    if (norm.includes('محاكا') || norm.includes('حاكي') || norm.includes('صفقه') || norm.includes('simulate')) return { type: 'simulate_trade' };
    return null;
  }

  function startBeastListening({ onCommand, onTranscript, onListeningChange, onError }) {
    if (keepBeastListening) return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      onError?.('المتصفح الحالي لا يدعم التعرف الصوتي المستمر (يرجى استخدام Google Chrome).');
      onListeningChange?.(false);
      return;
    }

    keepBeastListening = true;
    function bootRecognizer() {
      if (!keepBeastListening) return;
      try {
        recognition = new SpeechRec();
        recognition.lang = 'ar-SA';
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
          onListeningChange?.(true);
        };

        recognition.onresult = (event) => {
          const result = event.results[event.results.length - 1];
          if (!result || !result[0]) return;
          const text = result[0].transcript || '';
          if (text.trim()) {
            onTranscript?.(text.trim());
          }
          const cmd = parseBeastVoiceCommand(text);
          const now = Date.now();
          if (cmd && now - lastCommandTime > 1200) {
            lastCommandTime = now;
            onCommand?.(cmd, text.trim());
          }
        };

        recognition.onerror = (evt) => {
          if (evt.error === 'not-allowed' || evt.error === 'service-not-allowed') {
            keepBeastListening = false;
            onListeningChange?.(false);
            onError?.('يرجى السماح بصلاحية الميكروفون في Chrome لتشغيل بيست بدون كبس.');
          }
        };

        recognition.onend = () => {
          if (keepBeastListening) {
            setTimeout(bootRecognizer, 350);
          } else {
            onListeningChange?.(false);
          }
        };

        recognition.start();
      } catch (err) {
        onListeningChange?.(false);
        onError?.(err?.message || 'تعذر تشغيل الميكروفون.');
      }
    }

    bootRecognizer();
  }

  function stopBeastListening() {
    keepBeastListening = false;
    if (recognition) {
      try { recognition.onend = null; recognition.stop(); } catch (_) {}
      recognition = null;
    }
  }

  let singleRecognition = null;

  function recognizeSingleArabicUtterance({ onResult, onPartial, onStateChange, onError }) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      onError?.('المتصفح الحالي لا يدعم الإدخال الصوتي (استخدم Google Chrome أو اكتب الأمر مباشرة).');
      onStateChange?.(false);
      return;
    }
    stopBeastListening();
    if (singleRecognition) {
      try { singleRecognition.abort(); } catch (_) {}
      singleRecognition = null;
    }
    try {
      const rec = new SpeechRec();
      singleRecognition = rec;
      rec.lang = 'ar-SA';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => onStateChange?.(true);
      rec.onresult = (evt) => {
        const res = evt.results[evt.results.length - 1];
        if (!res || !res[0]) return;
        const txt = String(res[0].transcript || '').trim();
        if (!txt) return;
        if (res.isFinal) {
          onStateChange?.(false);
          onResult?.(txt);
        } else {
          onPartial?.(txt);
        }
      };
      rec.onerror = (evt) => {
        onStateChange?.(false);
        if (evt.error === 'not-allowed' || evt.error === 'service-not-allowed') {
          onError?.('يرجى السماح بصلاحية الميكروفون لاستخدام الإدخال الصوتي.');
        } else if (evt.error !== 'aborted') {
          onError?.('لم يتم التقاط الصوت بوضوح، حاول مرة أخرى أو اكتب الأمر.');
        }
      };
      rec.onend = () => {
        if (singleRecognition === rec) singleRecognition = null;
        onStateChange?.(false);
      };
      rec.start();
    } catch (err) {
      onStateChange?.(false);
      onError?.(err?.message || 'تعذر تشغيل الميكروفون.');
    }
  }

  function stopSingleArabicUtterance() {
    if (singleRecognition) {
      try { singleRecognition.stop(); } catch (_) {}
      singleRecognition = null;
    }
  }

  function unlockAudioOnGesture() {
    ensureAudioContext();
  }

  document.addEventListener('pointerdown', unlockAudioOnGesture, { once: true });

  return {
    BEAST_GREETING_ARABIC,
    STARK_DESK_GREETING_ARABIC,
    normalizeArabicVoice,
    parseVoicePairSymbol,
    parseVoiceTimeframe,
    parseBeastVoiceCommand,
    setMuted,
    isMuted,
    speakArabic,
    startAmbientHum,
    stopAmbientHum,
    triggerShockEffect,
    startMatrixRain,
    stopMatrixRain,
    startBeastListening,
    stopBeastListening,
    recognizeSingleArabicUtterance,
    stopSingleArabicUtterance
  };
})();

