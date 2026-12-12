package com.example.data.audio

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import com.example.model.InstrumentCatalog
import com.example.model.SignalDirection
import com.example.model.SignalResult
import com.example.model.Timeframe
import com.example.model.formatPrice
import java.util.Locale

const val BEAST_GREETING_ARABIC = "أهلاً بك! أنا بيست، مساعدك الذكي. كيف أقدر أساعدك اليوم؟"
const val STARK_DESK_GREETING_ARABIC = "مكتب ستارك الهولوغرافي جاهز. تحدث معي الآن لطلب تحليل أي زوج وفريم، مثل: اعطيني تحليل الذهب 15 دقيقة."

sealed interface BeastVoiceCommand {
    data object OpenHolographicDesk : BeastVoiceCommand
    data object OpenThroneRoom : BeastVoiceCommand
    data object OpenSciFiHub : BeastVoiceCommand
    data object OpenSettings : BeastVoiceCommand
    data object OpenScanner : BeastVoiceCommand
    data object OpenNews : BeastVoiceCommand
    data object OpenCurrencyStrength : BeastVoiceCommand
    data object OpenSafetyFilters : BeastVoiceCommand
    data object OpenLiveChart : BeastVoiceCommand
    data class AnalyzePair(val symbol: String?, val timeframe: Timeframe? = null) : BeastVoiceCommand
    data object ScrollDown : BeastVoiceCommand
    data object ScrollUp : BeastVoiceCommand
    data object ExplainWhy : BeastVoiceCommand
    data object SimulateTrade : BeastVoiceCommand
}

fun normalizeArabicVoiceText(raw: String): String {
    return raw.trim()
        .lowercase(Locale.ROOT)
        .replace('٠', '0').replace('١', '1').replace('٢', '2')
        .replace('٣', '3').replace('٤', '4').replace('٥', '5')
        .replace('٦', '6').replace('٧', '7').replace('٨', '8')
        .replace('٩', '9')
        .replace('أ', 'ا')
        .replace('إ', 'ا')
        .replace('آ', 'ا')
        .replace('ى', 'ي')
        .replace('ة', 'ه')
        .replace(Regex("[\\u064B-\\u065F\\u0670]"), "")
        .replace(Regex("\\s+"), " ")
}

fun parseVoiceTimeframe(norm: String): Timeframe? {
    return when {
        Regex("""\b45\b|45\s*(د|m)|خمسه واربعين""").containsMatchIn(norm) -> Timeframe.M45
        Regex("""\b30\b|30\s*(د|m)|نصف ساعه|نص ساعه|ثلاثين دقيقه""").containsMatchIn(norm) -> Timeframe.M30
        Regex("""\b15\b|15\s*(د|m)|ربع ساعه|خمستاشر""").containsMatchIn(norm) -> Timeframe.M15
        Regex("""\b5\b|5\s*(د|m)|خمس دق|خمس دقايق""").containsMatchIn(norm) -> Timeframe.M5
        Regex("""\b1\s*(د|دقيقه|m)\b|فريم دقيقه|دقيقه واحده|\bدقيقه\b""").containsMatchIn(norm) -> Timeframe.M1
        Regex("""\b8\s*(ساعات|ساعه|h)\b|ثمان ساعات|8h""").containsMatchIn(norm) -> Timeframe.H8
        Regex("""\b4\s*(ساعات|ساعه|h)\b|اربع ساعات|4h""").containsMatchIn(norm) -> Timeframe.H4
        Regex("""\b2\s*(ساعات|ساعه|h)\b|ساعتين|2h""").containsMatchIn(norm) -> Timeframe.H2
        Regex("""\b1\s*(ساعه|h)\b|فريم ساعه|ساعه واحده|\bالساعه\b|\bساعه\b|1h""").containsMatchIn(norm) -> Timeframe.H1
        Regex("""يومي|يوم واحد|1d|daily""").containsMatchIn(norm) -> Timeframe.D1
        Regex("""اسبوعي|اسبوع|1w|weekly""").containsMatchIn(norm) -> Timeframe.W1
        Regex("""شهري|شهر|1mth|monthly""").containsMatchIn(norm) -> Timeframe.MN1
        else -> null
    }
}

fun parseVoicePairSymbol(norm: String): String? {
    val hasEuro = norm.contains("يورو") || norm.contains("eur")
    val hasPound = norm.contains("باوند") || norm.contains("جنيه") || norm.contains("استرليني") || norm.contains("gbp")
    val hasJpy = Regex("""\bالين\b|\bين\b|jpy""").containsMatchIn(norm)
    val hasAud = norm.contains("استرالي") || norm.contains("aud")
    val hasChf = norm.contains("فرنك") || norm.contains("chf")
    val hasCad = norm.contains("كندي") || norm.contains("cad")
    val hasNzd = norm.contains("نيوزيلندي") || norm.contains("nzd")

    return when {
        // Cross pairs first
        hasEuro && hasJpy -> "EUR/JPY"
        hasPound && hasJpy -> "GBP/JPY"
        hasEuro && hasPound -> "EUR/GBP"
        hasAud && hasJpy -> "AUD/JPY"
        hasChf && hasJpy -> "CHF/JPY"
        hasEuro && hasAud -> "EUR/AUD"
        hasEuro && hasChf -> "EUR/CHF"
        hasPound && hasAud -> "GBP/AUD"
        hasPound && hasCad -> "GBP/CAD"
        hasNzd && hasJpy -> "NZD/JPY"
        hasCad && hasJpy -> "CAD/JPY"
        // Metals
        norm.contains("ذهب") || norm.contains("xau") || norm.contains("gold") -> "XAU/USD"
        norm.contains("فضه") || norm.contains("xag") || norm.contains("silver") -> "XAG/USD"
        norm.contains("بلاتين") || norm.contains("xpt") || norm.contains("platinum") -> "XPT/USD"
        // Majors
        hasEuro -> "EUR/USD"
        hasPound -> "GBP/USD"
        hasJpy -> "USD/JPY"
        hasChf -> "USD/CHF"
        hasCad -> "USD/CAD"
        hasAud -> "AUD/USD"
        hasNzd -> "NZD/USD"
        // Crypto
        norm.contains("بيتكوين") || norm.contains("بتكوين") || norm.contains("btc") || norm.contains("bitcoin") -> "BTC/USD"
        norm.contains("ايثيريوم") || norm.contains("ايثريوم") || norm.contains("eth") -> "ETH/USD"
        norm.contains("بينانس") || norm.contains("bnb") -> "BNB/USD"
        norm.contains("سولانا") || norm.contains("sol") -> "SOL/USD"
        norm.contains("ريبل") || norm.contains("xrp") -> "XRP/USD"
        norm.contains("دوج") || norm.contains("doge") -> "DOGE/USD"
        norm.contains("كاردانو") || norm.contains("ada") -> "ADA/USD"
        // Indices
        norm.contains("داو") || norm.contains("us30") || norm.contains("dow") -> "US30"
        norm.contains("ناسداك") || norm.contains("nas100") || norm.contains("nasdaq") -> "NAS100"
        norm.contains("ستاندرد") || norm.contains("spx") || norm.contains("sp500") -> "SPX500"
        else -> null
    }
}

fun parseBeastVoiceCommand(transcript: String): BeastVoiceCommand? {
    val norm = normalizeArabicVoiceText(transcript)
    if (norm.isBlank()) return null

    // Check explicit Pair + Timeframe analysis intents first (e.g. "اعطيني تحليل الذهب 15 دقيقة")
    val detectedPair = parseVoicePairSymbol(norm)
    val detectedTf = parseVoiceTimeframe(norm)
    val asksAnalysis = norm.contains("تحليل") || norm.contains("حلل") || norm.contains("اعطيني") ||
        norm.contains("توقع") || norm.contains("اشاره") || norm.contains("فريم") ||
        norm.contains("analyze") || norm.contains("signal")

    if (detectedPair != null && (asksAnalysis || detectedTf != null || !norm.contains("افتح"))) {
        return BeastVoiceCommand.AnalyzePair(symbol = detectedPair, timeframe = detectedTf)
    }

    if (detectedTf != null && asksAnalysis) {
        return BeastVoiceCommand.AnalyzePair(symbol = null, timeframe = detectedTf)
    }

    return when {
        norm.contains("مكتب") || norm.contains("ستارك") || norm.contains("ايرون") || norm.contains("هولوغرافي") || norm.contains("desk") ->
            BeastVoiceCommand.OpenHolographicDesk
        norm.contains("عرش") || norm.contains("قاعه العرش") || norm.contains("throne") ->
            BeastVoiceCommand.OpenThroneRoom
        norm.contains("مستقبل") || norm.contains("خيال علمي") || norm.contains("حيتان") ->
            BeastVoiceCommand.OpenSciFiHub
        norm.contains("اعداد") || norm.contains("setting") -> BeastVoiceCommand.OpenSettings
        norm.contains("ماسح") || norm.contains("اشار") || norm.contains("scanner") -> BeastVoiceCommand.OpenScanner
        norm.contains("اخبار") || norm.contains("خبر") || norm.contains("news") -> BeastVoiceCommand.OpenNews
        norm.contains("قوه العمل") || norm.contains("العملات") -> BeastVoiceCommand.OpenCurrencyStrength
        norm.contains("فلاتر") || norm.contains("فلتر") -> BeastVoiceCommand.OpenSafetyFilters
        norm.contains("شارت") || norm.contains("رسم") -> BeastVoiceCommand.OpenLiveChart
        norm.contains("انزل") || norm.contains("لتحت") || norm.contains("تحت") || norm.contains("اسفل") || norm.contains("scroll down") ->
            BeastVoiceCommand.ScrollDown
        norm.contains("اطلع") || norm.contains("لفوق") || norm.contains("فوق") || norm.contains("اعلي") || norm.contains("scroll up") ->
            BeastVoiceCommand.ScrollUp
        norm.contains("لماذا") || norm.contains("ليش") || norm.contains("اشرح") || norm.contains("السبب") || norm.contains("why") ->
            BeastVoiceCommand.ExplainWhy
        norm.contains("محاكا") || norm.contains("حاكي") || norm.contains("صفقه") || norm.contains("simulate") ->
            BeastVoiceCommand.SimulateTrade
        else -> null
    }
}

fun buildBeastVoiceSignalSummary(signal: SignalResult): String {
    val actionSpeech = when (signal.direction) {
        SignalDirection.BULLISH -> "إشارة شراء"
        SignalDirection.BEARISH -> "إشارة بيع"
        SignalDirection.NEUTRAL -> "إشارة انتظار"
    }
    val spokenAsset = signal.instrument.arabicName.substringBefore('/').trim()
    val d = signal.instrument.decimals
    return "تحليل $spokenAsset على فريم ${signal.timeframe.arabicLabel}: " +
        "$actionSpeech بنسبة ثقة ${signal.confidencePercent} بالمئة. " +
        "الدخول ${formatPrice(signal.entryPrice, d)}، " +
        "الوقف ${formatPrice(signal.stopLoss, d)}، " +
        "والهدف ${formatPrice(signal.takeProfit, d)}."
}

fun buildBeastDetailedWhyExplanation(signal: SignalResult): String {
    val ind = signal.indicators
    val d = signal.instrument.decimals
    val actionWord = when (signal.direction) {
        SignalDirection.BULLISH -> "شراء (BUY)"
        SignalDirection.BEARISH -> "بيع (SELL)"
        SignalDirection.NEUTRAL -> "انتظار (WAIT)"
    }
    val ema200Relation = if (signal.currentPrice >= ind.ema200) {
        "أعلى المتوسط العام EMA 200 (${formatPrice(ind.ema200, d)}) مما يدعم النظرة الصاعدة"
    } else {
        "أسفل المتوسط العام EMA 200 (${formatPrice(ind.ema200, d)}) مما يضع ضغطاً بيعياً"
    }
    val emaCross = if (ind.ema20 >= ind.ema50) {
        "متوسط EMA 20 يتمركز فوق EMA 50 بزخم صاعد"
    } else {
        "متوسط EMA 20 يتمركز أسفل EMA 50 بضغط هابط"
    }
    val rsiState = when {
        ind.rsi14 >= 70.0 -> "تشبع شرائي مرتفع"
        ind.rsi14 <= 30.0 -> "تشبع بيعي قوي قد يدعم الارتداد"
        ind.rsi14 >= 52.0 -> "زخم إيجابي مائل للصعود"
        ind.rsi14 <= 48.0 -> "زخم سلبي مائل للهبوط"
        else -> "نطاق متعادل"
    }
    val macdState = if (ind.macdLine >= ind.macdSignal) {
        "إيجابي أعلى خط الإشارة"
    } else {
        "سلبي أسفل خط الإشارة"
    }
    val failedFilters = signal.safetyFilters.filter { !it.passed }.map { it.nameArabic }
    val filterSummary = if (failedFilters.isEmpty()) {
        "جميع الفلاتر السبعة الذهبية متوافقة بنجاح (${signal.safetyPassedCount}/7)."
    } else {
        "نجح ${signal.safetyPassedCount}/7 فلاتر، مع تنبيه على: ${failedFilters.joinToString("، ")}."
    }

    return "بيست يوضح سبب توصية $actionWord على ${signal.instrument.symbol} (${signal.timeframe.shortLabel}) بنسبة ثقة ${signal.confidencePercent}%:\n" +
        "• الاتجاه العام: السعر $ema200Relation، و$emaCross.\n" +
        "• القوة والزخم: مؤشر ADX عند ${String.format(Locale.US, "%.1f", ind.adx14)} (${ind.adxLabelArabic})، ومؤشر RSI عند ${String.format(Locale.US, "%.1f", ind.rsi14)} ($rsiState).\n" +
        "• الزخم السعري MACD: $macdState، مع مؤشر خوف وطمع ${ind.fearGreedScore} (${ind.fearGreedLabelArabic}).\n" +
        "• فلاتر الأمان: $filterSummary"
}

/**
 * Continuous hands-free Arabic SpeechRecognizer controller for the "BEAST" assistant & Stark Desk.
 */
class BeastVoiceRecognizerController(
    context: Context,
    private val onCommandRecognized: (BeastVoiceCommand, String) -> Unit,
    private val onTranscriptUpdate: (String) -> Unit,
    private val onListeningChanged: (Boolean) -> Unit,
    private val onAvailabilityError: (String) -> Unit
) {
    private val appContext = context.applicationContext
    private val mainHandler = Handler(Looper.getMainLooper())
    private var speechRecognizer: SpeechRecognizer? = null
    private var keepListening = false
    private var released = false
    private var lastCommandTimestamp = 0L

    private val restartRunnable = Runnable {
        if (keepListening && !released) {
            beginRecognitionSession()
        }
    }

    fun isAvailable(): Boolean {
        return runCatching { SpeechRecognizer.isRecognitionAvailable(appContext) }.getOrDefault(false)
    }

    fun startContinuousListening() {
        if (released || keepListening) return
        if (!isAvailable()) {
            onAvailabilityError("خدمة التعرف الصوتي غير متوفرة على هذا الجهاز/المحاكي.")
            onListeningChanged(false)
            return
        }
        keepListening = true
        mainHandler.post { beginRecognitionSession() }
    }

    fun stopListening() {
        keepListening = false
        mainHandler.removeCallbacks(restartRunnable)
        mainHandler.post {
            runCatching { speechRecognizer?.cancel() }
            runCatching { speechRecognizer?.destroy() }
            speechRecognizer = null
            onListeningChanged(false)
        }
    }

    fun release() {
        released = true
        stopListening()
    }

    private fun beginRecognitionSession() {
        if (!keepListening || released) return
        mainHandler.removeCallbacks(restartRunnable)
        runCatching {
            if (speechRecognizer == null) {
                speechRecognizer = SpeechRecognizer.createSpeechRecognizer(appContext).apply {
                    setRecognitionListener(listener)
                }
            }
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-SA")
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "ar")
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
            }
            speechRecognizer?.startListening(intent)
            onListeningChanged(true)
        }.onFailure { err ->
            onListeningChanged(false)
            onAvailabilityError(err.localizedMessage ?: "تعذر تشغيل الميكروفون.")
        }
    }

    private fun scheduleRestart(delayMs: Long = 450L) {
        if (!keepListening || released) return
        mainHandler.removeCallbacks(restartRunnable)
        mainHandler.postDelayed(restartRunnable, delayMs)
    }

    private fun handleTranscriptCandidates(candidates: List<String>, isFinal: Boolean) {
        val text = candidates.firstOrNull { it.isNotBlank() } ?: return
        onTranscriptUpdate(text)

        val now = System.currentTimeMillis()
        if (now - lastCommandTimestamp < 1200L) return

        for (candidate in candidates) {
            val cmd = parseBeastVoiceCommand(candidate)
            if (cmd != null) {
                lastCommandTimestamp = now
                onCommandRecognized(cmd, candidate)
                return
            }
        }
        if (isFinal) {
            scheduleRestart(400L)
        }
    }

    private val listener = object : RecognitionListener {
        override fun onReadyForSpeech(params: Bundle?) {
            onListeningChanged(true)
        }

        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(rmsdB: Float) {}
        override fun onBufferReceived(buffer: ByteArray?) {}
        override fun onEndOfSpeech() {}

        override fun onError(error: Int) {
            val delay = when (error) {
                SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> 700L
                SpeechRecognizer.ERROR_NO_MATCH,
                SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> 300L
                SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> {
                    keepListening = false
                    onListeningChanged(false)
                    onAvailabilityError("يرجى منح صلاحية الميكروفون لتفعيل بيست بدون كبس.")
                    return
                }
                else -> 1200L
            }
            scheduleRestart(delay)
        }

        override fun onResults(results: Bundle?) {
            val list = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION).orEmpty()
            handleTranscriptCandidates(list, isFinal = true)
            scheduleRestart(650L)
        }

        override fun onPartialResults(partialResults: Bundle?) {
            val list = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION).orEmpty()
            handleTranscriptCandidates(list, isFinal = false)
        }

        override fun onEvent(eventType: Int, params: Bundle?) {}
    }
}
