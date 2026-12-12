package com.example

import com.example.domain.InternalChatIntent
import com.example.domain.appendChatMessageCapped
import com.example.domain.formatChatSignalReply
import com.example.domain.parseInternalChatQuery
import com.example.model.IndicatorSnapshot
import com.example.model.InstrumentCatalog
import com.example.model.InternalChatMessage
import com.example.model.PivotLevels
import com.example.model.SafetyFilterResult
import com.example.model.SignalDirection
import com.example.model.SignalQuality
import com.example.model.SignalResult
import com.example.model.Timeframe
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class InternalChatAnalyzerTest {

    @Test
    fun parsesGold15mAndEuro5mArabicCommandsInternally() {
        val goldIntent = parseInternalChatQuery("حلل الذهب 15 دقيقة")
        assertEquals(InternalChatIntent.AnalyzeSignal("XAU/USD", Timeframe.M15), goldIntent)

        val euroIntent = parseInternalChatQuery("حلل اليورو 5 دقائق")
        assertEquals(InternalChatIntent.AnalyzeSignal("EUR/USD", Timeframe.M5), euroIntent)

        val helpIntent = parseInternalChatQuery("مرحبا مساعدة")
        assertEquals(InternalChatIntent.ShowHelp, helpIntent)
    }

    @Test
    fun formatsStructuredSignalReplyWithEntryStopTargetConfidenceAndReason() {
        val filters = (1..7).map { id ->
            SafetyFilterResult(id = id, nameArabic = "فلتر $id", passed = id != 4, detailArabic = "فحص")
        }
        val signal = SignalResult(
            instrument = InstrumentCatalog.findBySymbol("XAU/USD"),
            timeframe = Timeframe.M15,
            sourceBadge = "بيانات مباشرة",
            timestampDisplay = "14:30",
            currentPrice = 3052.50,
            bidPrice = 3052.35,
            askPrice = 3052.65,
            spreadValue = 0.30,
            priceChangePercent = 0.62,
            direction = SignalDirection.BULLISH,
            confidencePercent = 88,
            quality = SignalQuality.HIGH_PROBABILITY,
            summaryArabic = "شراء مؤكد",
            strongForecastArabic = "صعود",
            invalidationArabic = "إلغاء",
            pendingOrderTypeArabic = "أمر شراء",
            entryPrice = 3052.50,
            stopLoss = 3042.00,
            takeProfit = 3077.70,
            breakevenTriggerPrice = 3070.00,
            riskRewardRatio = 2.4,
            isMt5Synced = false,
            safetyFilters = filters,
            safetyPassedCount = 6,
            indicators = IndicatorSnapshot(
                rsi14 = 60.2,
                ema20 = 3048.0,
                ema50 = 3038.0,
                ema200 = 3015.0,
                macdLine = 3.8,
                macdSignal = 2.4,
                macdHistogram = 1.4,
                atr14 = 7.0,
                adx14 = 27.5,
                plusDi = 26.0,
                minusDi = 14.0,
                adxLabelArabic = "ترند واضح",
                fearGreedScore = 61,
                fearGreedLabelArabic = "طمع",
                channelPositionPercent = 70.0,
                pivots = PivotLevels(3049.0, 3063.0, 3035.0, 3078.0, 3020.0),
                ema20Series = listOf(3045.0, 3048.0),
                ema50Series = listOf(3035.0, 3038.0)
            )
        )

        val reply = formatChatSignalReply(signal, timestampDisplay = "14:30", id = 100L)
        assertEquals(SignalDirection.BULLISH, reply.signalDirection)
        assertEquals(88, reply.confidencePercent)
        assertEquals(6, reply.safetyPassedCount)
        assertEquals("3052.50", reply.entryPrice)
        assertEquals("3042.00", reply.stopLoss)
        assertEquals("3077.70", reply.takeProfit)
        assertTrue(reply.text.contains("BUY"))
        assertTrue(reply.text.contains("88%"))
        assertTrue(reply.text.contains("6/7"))
        assertTrue(reply.text.contains("EMA 200"))
    }

    @Test
    fun retainsStrictlyLastTenMessagesInChatHistory() {
        var history = emptyList<InternalChatMessage>()
        for (idx in 1..14) {
            history = appendChatMessageCapped(
                current = history,
                newMessage = InternalChatMessage(
                    id = idx.toLong(),
                    isUser = idx % 2 == 1,
                    text = "رسالة $idx",
                    timestampDisplay = "12:0$idx"
                )
            )
        }
        assertEquals(10, history.size)
        assertEquals(5L, history.first().id)
        assertEquals(14L, history.last().id)
    }
}
