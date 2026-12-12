package com.example

import com.example.data.audio.BEAST_GREETING_ARABIC
import com.example.data.audio.BeastVoiceCommand
import com.example.data.audio.buildBeastDetailedWhyExplanation
import com.example.data.audio.buildBeastVoiceSignalSummary
import com.example.data.audio.parseBeastVoiceCommand
import com.example.model.IndicatorSnapshot
import com.example.model.InstrumentCatalog
import com.example.model.PivotLevels
import com.example.model.SafetyFilterResult
import com.example.model.SignalDirection
import com.example.model.SignalQuality
import com.example.model.SignalResult
import com.example.model.Timeframe
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BeastVoiceCommandTest {

    @Test
    fun parsesAllRequiredArabicHandsFreeVoiceCommands() {
        assertEquals(BeastVoiceCommand.OpenSettings, parseBeastVoiceCommand("افتح الإعدادات"))
        assertEquals(BeastVoiceCommand.OpenSettings, parseBeastVoiceCommand("افتح الاعدادات يا بيست"))
        assertEquals(BeastVoiceCommand.OpenScanner, parseBeastVoiceCommand("افتح الماسح"))
        assertEquals(BeastVoiceCommand.OpenNews, parseBeastVoiceCommand("افتح الأخبار"))
        assertEquals(BeastVoiceCommand.OpenThroneRoom, parseBeastVoiceCommand("افتح قاعة العرش"))
        assertEquals(BeastVoiceCommand.OpenHolographicDesk, parseBeastVoiceCommand("افتح مكتب ستارك"))
        assertEquals(BeastVoiceCommand.AnalyzePair("XAU/USD", null), parseBeastVoiceCommand("حلل الذهب"))
        assertEquals(
            BeastVoiceCommand.AnalyzePair("XAU/USD", Timeframe.M15),
            parseBeastVoiceCommand("اعطيني تحليل الذهب 15 دقيقة")
        )
        assertEquals(
            BeastVoiceCommand.AnalyzePair("EUR/USD", Timeframe.M5),
            parseBeastVoiceCommand("تحليل اليورو 5 دقائق")
        )
        assertEquals(BeastVoiceCommand.ScrollDown, parseBeastVoiceCommand("انزل لتحت"))
        assertEquals(BeastVoiceCommand.ExplainWhy, parseBeastVoiceCommand("لماذا؟"))
        assertEquals(BeastVoiceCommand.SimulateTrade, parseBeastVoiceCommand("محاكاة صفقة"))
    }

    @Test
    fun beastGreetingAndDetailedWhyExplanationContainRequiredArabicDetails() {
        assertEquals(
            "أهلاً بك! أنا بيست، مساعدك الذكي. كيف أقدر أساعدك اليوم؟",
            BEAST_GREETING_ARABIC
        )

        val filters = (1..7).map { id ->
            SafetyFilterResult(id = id, nameArabic = "فلتر $id", passed = id != 5, detailArabic = "فحص")
        }

        val signal = SignalResult(
            instrument = InstrumentCatalog.findBySymbol("XAU/USD"),
            timeframe = Timeframe.H1,
            sourceBadge = "بيانات مباشرة",
            timestampDisplay = "12:00",
            currentPrice = 3050.0,
            bidPrice = 3049.85,
            askPrice = 3050.15,
            spreadValue = 0.30,
            priceChangePercent = 0.45,
            direction = SignalDirection.BULLISH,
            confidencePercent = 91,
            quality = SignalQuality.HIGH_PROBABILITY,
            summaryArabic = "السوق صاعد",
            strongForecastArabic = "صعود",
            invalidationArabic = "إلغاء",
            pendingOrderTypeArabic = "أمر شراء معلق",
            entryPrice = 3050.0,
            stopLoss = 3040.0,
            takeProfit = 3074.0,
            breakevenTriggerPrice = 3068.0,
            riskRewardRatio = 2.4,
            isMt5Synced = false,
            safetyFilters = filters,
            safetyPassedCount = 6,
            indicators = IndicatorSnapshot(
                rsi14 = 61.5,
                ema20 = 3044.0,
                ema50 = 3032.0,
                ema200 = 3010.0,
                macdLine = 4.2,
                macdSignal = 2.8,
                macdHistogram = 1.4,
                atr14 = 8.5,
                adx14 = 29.4,
                plusDi = 28.0,
                minusDi = 14.0,
                adxLabelArabic = "ترند واضح",
                fearGreedScore = 62,
                fearGreedLabelArabic = "طمع",
                channelPositionPercent = 72.0,
                pivots = PivotLevels(3045.0, 3060.0, 3030.0, 3075.0, 3015.0),
                ema20Series = listOf(3040.0, 3044.0),
                ema50Series = listOf(3030.0, 3032.0)
            )
        )

        val explanation = buildBeastDetailedWhyExplanation(signal)
        assertTrue(explanation.contains("بيست"))
        assertTrue(explanation.contains("XAU/USD"))
        assertTrue(explanation.contains("EMA 200"))
        assertTrue(explanation.contains("ADX"))
        assertTrue(explanation.contains("RSI"))
        assertTrue(explanation.contains("6/7"))

        val voiceSummary = buildBeastVoiceSignalSummary(signal)
        assertTrue(voiceSummary.contains("الذهب"))
        assertTrue(voiceSummary.contains("91"))
    }
}
