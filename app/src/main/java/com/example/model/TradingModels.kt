package com.example.model

import java.util.Locale

enum class MarketDataProvider(val arabicLabel: String) {
    FREE_LIVE("البيانات المباشرة المجانية"),
    TWELVEDATA("TwelveData API"),
    DERIV("Deriv WebSocket API")
}

enum class InstrumentCategory(val arabicLabel: String) {
    ALL("الكل"),
    METALS("معادن"),
    FOREX_MAJOR("فوركس رئيسي"),
    FOREX_CROSS("تقاطعات"),
    CRYPTO("عملات رقمية"),
    INDICES("مؤشرات")
}

data class TradingInstrument(
    val symbol: String,
    val arabicName: String,
    val category: InstrumentCategory,
    val decimals: Int,
    val yahooSymbol: String,
    val derivSymbol: String,
    val typicalSpread: Double,
    val pipSize: Double,
    val contractSize: Double
)

object InstrumentCatalog {
    val all: List<TradingInstrument> = listOf(
        // المعادن الثمينة
        TradingInstrument("XAU/USD", "الذهب / الدولار", InstrumentCategory.METALS, 2, "GC=F", "frxXAUUSD", 0.22, 0.1, 100.0),
        TradingInstrument("XAG/USD", "الفضة / الدولار", InstrumentCategory.METALS, 3, "SI=F", "frxXAGUSD", 0.025, 0.01, 5000.0),
        TradingInstrument("XPT/USD", "البلاتين / الدولار", InstrumentCategory.METALS, 2, "PL=F", "frxXPTUSD", 0.80, 0.1, 100.0),
        // الفوركس الرئيسي
        TradingInstrument("EUR/USD", "اليورو / الدولار", InstrumentCategory.FOREX_MAJOR, 5, "EURUSD=X", "frxEURUSD", 0.00012, 0.0001, 100_000.0),
        TradingInstrument("GBP/USD", "الباوند / الدولار", InstrumentCategory.FOREX_MAJOR, 5, "GBPUSD=X", "frxGBPUSD", 0.00016, 0.0001, 100_000.0),
        TradingInstrument("USD/JPY", "الدولار / الين", InstrumentCategory.FOREX_MAJOR, 3, "USDJPY=X", "frxUSDJPY", 0.015, 0.01, 1000.0),
        TradingInstrument("USD/CHF", "الدولار / الفرنك", InstrumentCategory.FOREX_MAJOR, 5, "USDCHF=X", "frxUSDCHF", 0.00018, 0.0001, 100_000.0),
        TradingInstrument("USD/CAD", "الدولار / الكندي", InstrumentCategory.FOREX_MAJOR, 5, "USDCAD=X", "frxUSDCAD", 0.00018, 0.0001, 100_000.0),
        TradingInstrument("AUD/USD", "الأسترالي / الدولار", InstrumentCategory.FOREX_MAJOR, 5, "AUDUSD=X", "frxAUDUSD", 0.00016, 0.0001, 100_000.0),
        TradingInstrument("NZD/USD", "النيوزيلندي / الدولار", InstrumentCategory.FOREX_MAJOR, 5, "NZDUSD=X", "frxNZDUSD", 0.00020, 0.0001, 100_000.0),
        // التقاطعات الرئيسية
        TradingInstrument("EUR/JPY", "اليورو / الين", InstrumentCategory.FOREX_CROSS, 3, "EURJPY=X", "frxEURJPY", 0.022, 0.01, 1000.0),
        TradingInstrument("GBP/JPY", "الباوند / الين", InstrumentCategory.FOREX_CROSS, 3, "GBPJPY=X", "frxGBPJPY", 0.028, 0.01, 1000.0),
        TradingInstrument("EUR/GBP", "اليورو / الباوند", InstrumentCategory.FOREX_CROSS, 5, "EURGBP=X", "frxEURGBP", 0.00018, 0.0001, 100_000.0),
        TradingInstrument("AUD/JPY", "الأسترالي / الين", InstrumentCategory.FOREX_CROSS, 3, "AUDJPY=X", "frxAUDJPY", 0.025, 0.01, 1000.0),
        TradingInstrument("CHF/JPY", "الفرنك / الين", InstrumentCategory.FOREX_CROSS, 3, "CHFJPY=X", "frxCHFJPY", 0.028, 0.01, 1000.0),
        TradingInstrument("EUR/AUD", "اليورو / الأسترالي", InstrumentCategory.FOREX_CROSS, 5, "EURAUD=X", "frxEURAUD", 0.00028, 0.0001, 100_000.0),
        TradingInstrument("EUR/CHF", "اليورو / الفرنك", InstrumentCategory.FOREX_CROSS, 5, "EURCHF=X", "frxEURCHF", 0.00020, 0.0001, 100_000.0),
        TradingInstrument("GBP/AUD", "الباوند / الأسترالي", InstrumentCategory.FOREX_CROSS, 5, "GBPAUD=X", "frxGBPAUD", 0.00032, 0.0001, 100_000.0),
        TradingInstrument("GBP/CAD", "الباوند / الكندي", InstrumentCategory.FOREX_CROSS, 5, "GBPCAD=X", "frxGBPCAD", 0.00030, 0.0001, 100_000.0),
        TradingInstrument("AUD/CHF", "الأسترالي / الفرنك", InstrumentCategory.FOREX_CROSS, 5, "AUDCHF=X", "frxAUDCHF", 0.00024, 0.0001, 100_000.0),
        TradingInstrument("NZD/JPY", "النيوزيلندي / الين", InstrumentCategory.FOREX_CROSS, 3, "NZDJPY=X", "frxNZDJPY", 0.026, 0.01, 1000.0),
        TradingInstrument("CAD/JPY", "الكندي / الين", InstrumentCategory.FOREX_CROSS, 3, "CADJPY=X", "frxCADJPY", 0.026, 0.01, 1000.0),
        // العملات الرقمية (باينانس / عالمي)
        TradingInstrument("BTC/USD", "بيتكوين / دولار", InstrumentCategory.CRYPTO, 2, "BTC-USD", "cryBTCUSD", 12.0, 1.0, 1.0),
        TradingInstrument("ETH/USD", "إيثيريوم / دولار", InstrumentCategory.CRYPTO, 2, "ETH-USD", "cryETHUSD", 1.20, 0.1, 1.0),
        TradingInstrument("BNB/USD", "بينانس كوين / دولار", InstrumentCategory.CRYPTO, 2, "BNB-USD", "cryBNBUSD", 0.35, 0.1, 1.0),
        TradingInstrument("SOL/USD", "سولانا / دولار", InstrumentCategory.CRYPTO, 2, "SOL-USD", "crySOLUSD", 0.15, 0.01, 1.0),
        TradingInstrument("XRP/USD", "ريبل / دولار", InstrumentCategory.CRYPTO, 4, "XRP-USD", "cryXRPUSD", 0.0012, 0.0001, 1.0),
        TradingInstrument("DOGE/USD", "دوجكوين / دولار", InstrumentCategory.CRYPTO, 5, "DOGE-USD", "cryDOGEUSD", 0.00025, 0.0001, 1.0),
        TradingInstrument("ADA/USD", "كاردانو / دولار", InstrumentCategory.CRYPTO, 4, "ADA-USD", "cryADAUSD", 0.0008, 0.0001, 1.0),
        // المؤشرات العالمية
        TradingInstrument("US30", "داو جونز 30", InstrumentCategory.INDICES, 1, "YM=F", "OTC_DJI", 2.5, 1.0, 1.0),
        TradingInstrument("NAS100", "ناسداك 100", InstrumentCategory.INDICES, 1, "NQ=F", "OTC_NDX", 1.8, 1.0, 1.0),
        TradingInstrument("SPX500", "ستاندرد آند بورز 500", InstrumentCategory.INDICES, 1, "ES=F", "OTC_SPC", 0.6, 1.0, 1.0)
    )

    fun findBySymbol(symbol: String): TradingInstrument {
        val clean = symbol.trim()
        return all.firstOrNull {
            it.symbol.equals(clean, ignoreCase = true) ||
                it.symbol.replace("/", "").equals(clean.replace("/", ""), ignoreCase = true)
        } ?: all.first()
    }
}

enum class Timeframe(
    val shortLabel: String,
    val twelveDataInterval: String,
    val arabicLabel: String,
    val timerDisplay: String,
    val seconds: Int
) {
    M1("1m", "1min", "دقيقة", "00:01:00", 60),
    M5("5m", "5min", "5 دقائق", "00:05:00", 300),
    M15("15m", "15min", "15 دقيقة", "00:15:00", 900),
    M30("30m", "30min", "30 دقيقة", "00:30:00", 1800),
    M45("45m", "45min", "45 دقيقة", "00:45:00", 2700),
    H1("1h", "1h", "ساعة", "01:00:00", 3600),
    H2("2h", "2h", "ساعتان", "02:00:00", 7200),
    H4("4h", "4h", "4 ساعات", "04:00:00", 14400),
    H8("8h", "8h", "8 ساعات", "08:00:00", 28800),
    D1("1d", "1day", "يومي", "24:00:00", 86400),
    W1("1w", "1week", "أسبوعي", "7D", 604800),
    MN1("1M", "1month", "شهري", "1M", 2592000);

    companion object {
        fun fromShortLabel(label: String): Timeframe {
            return entries.firstOrNull { it.shortLabel.equals(label, ignoreCase = true) } ?: H1
        }
    }
}

data class Candle(
    val datetime: String,
    val open: Double,
    val high: Double,
    val low: Double,
    val close: Double,
    val volume: Double
)

enum class SignalDirection(val arabicTitle: String) {
    BULLISH("صاعد"),
    BEARISH("هابط"),
    NEUTRAL("محايد")
}

enum class SignalQuality(val arabicLabel: String) {
    HIGH_PROBABILITY("صفقة عالية الاحتمال"),
    MODERATE("فرصة متوسطة"),
    WAIT_RANGE("تريث — زخم غير حاسم")
}

data class PivotLevels(
    val pivot: Double,
    val r1: Double,
    val s1: Double,
    val r2: Double,
    val s2: Double
)

data class SafetyFilterResult(
    val id: Int,
    val nameArabic: String,
    val passed: Boolean,
    val detailArabic: String
)

data class IndicatorSnapshot(
    val rsi14: Double,
    val ema20: Double,
    val ema50: Double,
    val ema200: Double,
    val macdLine: Double,
    val macdSignal: Double,
    val macdHistogram: Double,
    val atr14: Double,
    val adx14: Double,
    val plusDi: Double,
    val minusDi: Double,
    val adxLabelArabic: String,
    val fearGreedScore: Int,
    val fearGreedLabelArabic: String,
    val channelPositionPercent: Double,
    val pivots: PivotLevels,
    val ema20Series: List<Double>,
    val ema50Series: List<Double>,
    val whaleDetected: Boolean = false
)

enum class MarketSentimentLevel(val messageArabic: String) {
    CALM("السوق نائم... أنا أراقب"),
    CHOPPY("السوق مرتبك... لا تتداول"),
    EXPLOSIVE("السوق في حالة جنون... استعد")
}

enum class SimulatedTradeStatus(val arabicLabel: String) {
    OPEN("صفقة مفتوحة"),
    HIT_TARGET("حقق الهدف 🎯"),
    HIT_STOP_LOSS("ضرب وقف الخسارة 🛑")
}

data class SimulatedTrade(
    val id: Long,
    val symbol: String,
    val decimals: Int,
    val direction: SignalDirection,
    val entryPrice: Double,
    val currentPrice: Double,
    val stopLoss: Double,
    val takeProfit: Double,
    val lotSize: Double,
    val pnlUsd: Double,
    val status: SimulatedTradeStatus
)

data class SignalResult(
    val instrument: TradingInstrument,
    val timeframe: Timeframe,
    val sourceBadge: String,
    val timestampDisplay: String,
    val currentPrice: Double,
    val bidPrice: Double,
    val askPrice: Double,
    val spreadValue: Double,
    val priceChangePercent: Double,
    val direction: SignalDirection,
    val confidencePercent: Int,
    val quality: SignalQuality,
    val summaryArabic: String,
    val strongForecastArabic: String,
    val invalidationArabic: String,
    val pendingOrderTypeArabic: String,
    val entryPrice: Double,
    val stopLoss: Double,
    val takeProfit: Double,
    val breakevenTriggerPrice: Double,
    val riskRewardRatio: Double,
    val isMt5Synced: Boolean = false,
    val safetyFilters: List<SafetyFilterResult> = emptyList(),
    val safetyPassedCount: Int = 0,
    val indicators: IndicatorSnapshot
)

data class ChartAnalysisReport(
    val direction: SignalDirection,
    val confidencePercent: Int,
    val detectedPairOrAsset: String,
    val detectedTimeframe: String,
    val patternName: String,
    val supportLevels: String,
    val resistanceLevels: String,
    val entrySuggestion: String,
    val stopLossSuggestion: String,
    val takeProfitSuggestion: String,
    val summaryArabic: String
)

enum class NewsImpact {
    HIGH, MEDIUM, LOW
}

data class EconomicNewsEvent(
    val title: String,
    val currency: String,
    val impact: NewsImpact,
    val timeLabel: String,
    val timestampMillis: Long,
    val forecast: String,
    val previous: String
)

enum class NewsShieldStatus {
    SAFE,
    WARNING_UPCOMING,
    LOCKED_IMMINENT,
    UNAVAILABLE
}

data class NewsPairExpectedMove(
    val symbol: String,
    val minMoveText: String,
    val maxMoveText: String
)

data class NewsReactionBar(
    val label: String,
    val moveMagnitude: Double,
    val formattedValue: String,
    val isPositive: Boolean
)

data class AdvancedNewsImpact(
    val featuredEvent: EconomicNewsEvent?,
    val expectedMoves: List<NewsPairExpectedMove>,
    val reactionHistory: List<NewsReactionBar>
)

data class NewsShieldState(
    val status: NewsShieldStatus,
    val headlineArabic: String,
    val detailArabic: String,
    val upcomingEvents: List<EconomicNewsEvent> = emptyList(),
    val affectedEvents: List<EconomicNewsEvent> = emptyList(),
    val advancedImpact: AdvancedNewsImpact? = null
)

data class CurrencyStrengthItem(
    val currency: String,
    val arabicName: String,
    val percentChange: Double,
    val normalizedScore: Double,
    val historySeries: List<Double> = emptyList()
)

data class SmartPairOpportunity(
    val pairSymbol: String,
    val summaryArabic: String,
    val gapPercent: Double,
    val aiAgrees: Boolean
)

data class CurrencyStrengthDashboard(
    val ranking: List<CurrencyStrengthItem>,
    val smartPairs: List<SmartPairOpportunity>
)

data class TradingSessionInfo(
    val nameArabic: String,
    val startUtcHour: Int,
    val endUtcHour: Int,
    val isOpenNow: Boolean
)

fun formatPrice(value: Double, decimals: Int): String {
    return String.format(Locale.US, "%.${decimals}f", value)
}
