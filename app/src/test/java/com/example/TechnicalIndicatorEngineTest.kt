package com.example

import com.example.data.remote.NewsRepository
import com.example.domain.BotBrainContext
import com.example.domain.TechnicalIndicatorEngine
import com.example.model.Candle
import com.example.model.EconomicNewsEvent
import com.example.model.InstrumentCatalog
import com.example.model.InstrumentCategory
import com.example.model.MarketSentimentLevel
import com.example.model.NewsImpact
import com.example.model.NewsShieldState
import com.example.model.NewsShieldStatus
import com.example.model.SignalDirection
import com.example.model.SignalQuality
import com.example.model.SimulatedTrade
import com.example.model.SimulatedTradeStatus
import com.example.model.Timeframe
import com.example.ui.viewmodel.computeMarketSentiment
import com.example.ui.viewmodel.evaluateSimulatedTradeTick
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

class TechnicalIndicatorEngineTest {

    private val engine = TechnicalIndicatorEngine()
    private val gold = InstrumentCatalog.all.first { it.symbol == "XAU/USD" }

    @Test
    fun `uptrend candles generate bullish signal with valid pending order levels and ADX`() {
        val candles = (0 until 120).map { i ->
            val base = 3800.0 + i * 1.4
            Candle(
                datetime = "2026-11-22 10:%02d:00".format(i % 60),
                open = base - 0.5,
                high = base + 2.2,
                low = base - 1.1,
                close = base + 1.2,
                volume = 1200.0
            )
        }

        val result = engine.analyze(
            instrument = gold,
            timeframe = Timeframe.M15,
            candles = candles,
            targetRiskReward = 2.4,
            atrStopMultiplier = 1.5
        )

        assertEquals(SignalDirection.BULLISH, result.direction)
        assertTrue(result.confidencePercent in 60..96)
        assertTrue(result.takeProfit > result.entryPrice)
        assertTrue(result.entryPrice > result.stopLoss)
        assertEquals(2.4, result.riskRewardRatio, 0.15)
        assertTrue(result.indicators.rsi14 in 0.0..100.0)
        assertTrue(result.indicators.atr14 > 0.0)
        assertTrue(result.indicators.adx14 > 20.0)
        assertTrue(result.indicators.fearGreedScore in 5..95)
        assertTrue(result.indicators.pivots.r1 > result.indicators.pivots.s1)
        assertEquals(7, result.safetyFilters.size)
        assertTrue(result.safetyPassedCount >= 5)
    }

    @Test
    fun `downtrend candles generate bearish signal with valid short pending order`() {
        val candles = (0 until 120).map { i ->
            val base = 3950.0 - i * 1.3
            Candle(
                datetime = "2026-11-22 11:%02d:00".format(i % 60),
                open = base + 0.6,
                high = base + 1.2,
                low = base - 2.0,
                close = base - 1.0,
                volume = 1400.0
            )
        }

        val result = engine.analyze(
            instrument = gold,
            timeframe = Timeframe.H1,
            candles = candles,
            targetRiskReward = 2.4,
            atrStopMultiplier = 1.5
        )

        assertEquals(SignalDirection.BEARISH, result.direction)
        assertTrue(result.confidencePercent in 60..96)
        assertTrue(result.stopLoss > result.entryPrice)
        assertTrue(result.entryPrice > result.takeProfit)
        assertEquals(2.4, result.riskRewardRatio, 0.15)
    }

    @Test
    fun `syncWithBrokerPrice preserves exact risk distance and RR ratio`() {
        val candles = (0 until 100).map { i ->
            val base = 3900.0 - i * 1.1
            Candle("10:%02d".format(i % 60), base + 0.5, base + 1.4, base - 1.5, base - 0.8, 100.0)
        }
        val original = engine.analyze(gold, Timeframe.M5, candles, targetRiskReward = 2.4)
        val originalRisk = abs(original.entryPrice - original.stopLoss)

        val synced = engine.syncWithBrokerPrice(original, 3874.06)
        assertEquals(3874.06, synced.entryPrice, 0.001)
        assertEquals(originalRisk, abs(synced.entryPrice - synced.stopLoss), 0.05)
        assertEquals(original.riskRewardRatio, synced.riskRewardRatio, 0.15)
        assertTrue(synced.isMt5Synced)
    }

    @Test
    fun `recommended lot size scales with account balance and stop distance`() {
        val lot = engine.calculateRecommendedLotSize(
            accountBalanceUsd = 1000.0,
            riskPercent = 1.0, // $10 risk
            entryPrice = 3874.00,
            stopLoss = 3876.00, // $2 stop distance -> $200/lot on Gold -> 0.05 lot
            instrument = gold
        )
        assertEquals(0.05, lot, 0.01)
    }

    @Test
    fun `all twelve timeframes and multi-asset catalog are configured`() {
        val intervals = Timeframe.entries.map { it.twelveDataInterval }
        assertTrue(intervals.containsAll(listOf("1min", "5min", "15min", "30min", "45min", "1h", "2h", "4h", "8h", "1day", "1week", "1month")))
        assertTrue(InstrumentCatalog.all.any { it.category == InstrumentCategory.CRYPTO })
        assertTrue(InstrumentCatalog.all.any { it.category == InstrumentCategory.INDICES })
    }

    @Test
    fun `manual price analysis computes valid levels with or without base candles`() {
        val pureResult = engine.analyzeManualPrice(
            instrument = gold,
            timeframe = Timeframe.H1,
            manualPrice = 2660.0,
            optionalHigh = 2670.0,
            optionalLow = 2640.0,
            optionalPrevClose = 2648.0,
            targetRiskReward = 2.4
        )
        assertEquals(SignalDirection.BULLISH, pureResult.direction)
        assertTrue(pureResult.takeProfit > pureResult.entryPrice)
        assertTrue(pureResult.entryPrice > pureResult.stopLoss)
        assertEquals("سعر يدوي", pureResult.sourceBadge)
        assertEquals(7, pureResult.safetyFilters.size)
    }

    @Test
    fun `seven safety filters evaluate session ADX RR two-candle and extremes accurately`() {
        val candles = (0 until 100).map { i ->
            val base = 3800.0 + i * 1.2
            Candle(
                datetime = "2026-11-22 14:%02d:00".format(i % 60),
                open = base - 0.4,
                high = base + 1.8,
                low = base - 0.8,
                close = base + 1.0,
                volume = 1000.0
            )
        }
        val inSession = engine.analyze(
            instrument = gold,
            timeframe = Timeframe.M15,
            candles = candles,
            targetRiskReward = 2.4,
            utcHourOverride = 14 // London + NY overlap
        )
        assertEquals(7, inSession.safetyFilters.size)
        assertTrue(inSession.safetyFilters.first { it.id == 3 }.passed) // R:R >= 1:1.5
        assertTrue(inSession.safetyFilters.first { it.id == 4 }.passed) // ADX >= 15
        assertTrue(inSession.safetyFilters.first { it.id == 5 }.passed) // London/NY Session
        assertTrue(inSession.safetyFilters.first { it.id == 6 }.passed) // 2-Candle confirmation

        val offSession = engine.analyze(
            instrument = gold,
            timeframe = Timeframe.M15,
            candles = candles,
            targetRiskReward = 1.2, // below 1.5
            utcHourOverride = 3 // Asian off-hours (not London/NY)
        )
        assertFalse(offSession.safetyFilters.first { it.id == 3 }.passed)
        assertFalse(offSession.safetyFilters.first { it.id == 5 }.passed)
    }

    @Test
    fun `advanced news impact computes expected pair moves and reaction history from live candles`() {
        val repo = NewsRepository()
        val candles = (0 until 40).map { i ->
            val open = 3850.0 + i
            val delta = when {
                i % 6 == 0 -> 6.5
                i % 6 == 3 -> -6.1
                i % 2 == 0 -> 2.0
                else -> -2.0
            }
            val close = open + delta
            Candle("12:%02d".format(i), open, maxOf(open, close) + 1.0, minOf(open, close) - 1.0, close, 500.0)
        }
        val state = NewsShieldState(
            status = NewsShieldStatus.WARNING_UPCOMING,
            headlineArabic = "تنبيه",
            detailArabic = "USD Initial Jobless Claims",
            upcomingEvents = listOf(
                EconomicNewsEvent(
                    title = "Initial Jobless Claims",
                    currency = "USD",
                    impact = NewsImpact.HIGH,
                    timeLabel = "15:30",
                    timestampMillis = System.currentTimeMillis() + 30 * 60_000L,
                    forecast = "220K",
                    previous = "218K"
                )
            )
        )
        val impact = repo.buildAdvancedNewsImpact(state, gold, candles, atr14 = 6.5)
        assertNotNull(impact.featuredEvent)
        assertEquals("Initial Jobless Claims", impact.featuredEvent?.title)
        assertTrue(impact.expectedMoves.any { it.symbol == "XAUUSD" })
        assertTrue(impact.expectedMoves.any { it.symbol == "XAGUSD" })
        assertEquals(8, impact.reactionHistory.size)
        assertTrue(impact.reactionHistory.any { it.isPositive })
        assertTrue(impact.reactionHistory.any { !it.isPositive })
    }

    @Test
    fun `live whale 5x candle boosts bot score and increases confidence`() {
        val base = (0 until 40).map { i ->
            val p = 3800.0 + i * 0.5
            Candle("12:%02d".format(i % 60), p - 0.3, p + 0.8, p - 0.8, p + 0.4, 500.0)
        }
        val withoutWhale = engine.analyze(
            instrument = gold,
            timeframe = Timeframe.H1,
            candles = base
        )

        // Append a >5x bullish whale candle on H1 (non-short TF so Kill Candle does not block)
        val whaleCandle = Candle("13:00", 3819.5, 3832.5, 3819.0, 3831.0, 4500.0)
        val withWhale = engine.analyze(
            instrument = gold,
            timeframe = Timeframe.H1,
            candles = base + whaleCandle
        )

        assertEquals(SignalDirection.BULLISH, withWhale.direction)
        assertTrue(withWhale.confidencePercent >= withoutWhale.confidencePercent)
        assertTrue(withWhale.indicators.whaleDetected)
        assertEquals(7, withWhale.safetyFilters.size)
    }

    @Test
    fun `kill candle on short timeframe forces neutral safety wait`() {
        val normal = (0 until 40).map { i ->
            val p = 3800.0 + i * 0.8
            Candle("12:%02d".format(i % 60), p - 0.2, p + 1.0, p - 0.5, p + 0.6, 800.0)
        }
        // Final spike > 3x average range on M5 triggers bot.py Kill Candle wait
        val spike = Candle("12:45", 3832.0, 3845.0, 3831.0, 3844.0, 5000.0)
        val result = engine.analyze(
            instrument = gold,
            timeframe = Timeframe.M5,
            candles = normal + spike
        )

        assertEquals(SignalDirection.NEUTRAL, result.direction)
        assertEquals(SignalQuality.WAIT_RANGE, result.quality)
        assertEquals(7, result.safetyFilters.size)
    }

    @Test
    fun `daily whale bias and multi-timeframe RSI consensus push confidence to golden threshold`() {
        // Cumulative gentle bullish candles (+0.6 on even bars, -0.4 on odd bars -> net +0.1/bar, RSI ~60)
        var running = 3800.0
        val h1Candles = (0 until 50).map { i ->
            val prev = running
            val step = if (i % 2 == 0) 0.6 else -0.4
            running += step
            Candle(
                datetime = "10:%02d".format(i % 60),
                open = prev,
                high = maxOf(prev, running) + 0.5,
                low = minOf(prev, running) - 0.5,
                close = running,
                volume = 1000.0
            )
        }
        // Daily bullish bias (> EMA20 & RSI > 50)
        val dailyBullish = (0 until 30).map { i ->
            val p = 3700.0 + i * 3.0
            Candle("2026-11-%02d".format((i % 28) + 1), p - 1.0, p + 2.0, p - 1.5, p + 1.5, 2000.0)
        }
        // Oversold pullbacks (< 40 RSI) across M5/M15/H1/H4/D1 trigger multi_dir == "buy" (+2)
        val oversoldPullback = (0 until 30).map { i ->
            val p = 3850.0 - i * 1.2
            Candle("11:%02d".format(i % 60), p + 0.4, p + 0.6, p - 1.4, p - 0.9, 900.0)
        }
        val mtfMap = mapOf(
            Timeframe.M5 to oversoldPullback,
            Timeframe.M15 to oversoldPullback,
            Timeframe.H1 to oversoldPullback,
            Timeframe.H4 to oversoldPullback,
            Timeframe.D1 to oversoldPullback
        )

        val boosted = engine.analyze(
            instrument = gold,
            timeframe = Timeframe.H1,
            candles = h1Candles,
            botContext = BotBrainContext(
                dailyCandles = dailyBullish,
                multiTimeframeCandles = mtfMap
            )
        )
        assertEquals(SignalDirection.BULLISH, boosted.direction)
        assertTrue(boosted.confidencePercent >= 85)
        assertEquals(SignalQuality.HIGH_PROBABILITY, boosted.quality)
        assertEquals(7, boosted.safetyFilters.size)
    }

    @Test
    fun `punished bot state forces neutral wait while retaining seven safety filters`() {
        val candles = (0 until 40).map { i ->
            val p = 3800.0 + i * 1.2
            Candle("10:%02d".format(i % 60), p - 0.4, p + 1.5, p - 0.8, p + 1.0, 1000.0)
        }
        val result = engine.analyze(
            instrument = gold,
            timeframe = Timeframe.H1,
            candles = candles,
            botContext = BotBrainContext(isBotPunished = true)
        )
        assertEquals(SignalDirection.NEUTRAL, result.direction)
        assertEquals(SignalQuality.WAIT_RANGE, result.quality)
        assertEquals(7, result.safetyFilters.size)
    }

    @Test
    fun `market sentiment classifies explosive choppy and calm states accurately`() {
        val candles = (0 until 50).map { i ->
            val p = 3800.0 + i * 0.8
            Candle("10:%02d".format(i % 60), p - 0.3, p + 1.0, p - 0.6, p + 0.5, 1000.0)
        }
        val baseSignal = engine.analyze(gold, Timeframe.H1, candles)

        val calmSignal = baseSignal.copy(
            direction = SignalDirection.BULLISH,
            confidencePercent = 76,
            safetyPassedCount = 6,
            indicators = baseSignal.indicators.copy(
                whaleDetected = false,
                adx14 = 24.0,
                atr14 = 5.0,
                fearGreedScore = 52
            )
        )
        assertEquals(MarketSentimentLevel.CALM, computeMarketSentiment(calmSignal))

        val choppySignal = calmSignal.copy(direction = SignalDirection.NEUTRAL)
        assertEquals(MarketSentimentLevel.CHOPPY, computeMarketSentiment(choppySignal))

        val explosiveWhaleSignal = calmSignal.copy(
            indicators = calmSignal.indicators.copy(whaleDetected = true)
        )
        assertEquals(MarketSentimentLevel.EXPLOSIVE, computeMarketSentiment(explosiveWhaleSignal))
    }

    @Test
    fun `simulated trade evaluates live pnl and hits target or stop loss`() {
        val openTrade = SimulatedTrade(
            id = 1L,
            symbol = gold.symbol,
            decimals = gold.decimals,
            direction = SignalDirection.BULLISH,
            entryPrice = 3800.0,
            currentPrice = 3800.0,
            stopLoss = 3790.0,
            takeProfit = 3824.0,
            lotSize = 0.01,
            pnlUsd = 0.0,
            status = SimulatedTradeStatus.OPEN
        )

        val floating = evaluateSimulatedTradeTick(openTrade, 3810.0, gold)
        assertEquals(SimulatedTradeStatus.OPEN, floating.status)
        assertEquals(10.0, floating.pnlUsd, 0.01)

        val tpHit = evaluateSimulatedTradeTick(floating, 3826.0, gold)
        assertEquals(SimulatedTradeStatus.HIT_TARGET, tpHit.status)
        assertEquals(3824.0, tpHit.currentPrice, 0.001)
        assertEquals(24.0, tpHit.pnlUsd, 0.01)

        val slHit = evaluateSimulatedTradeTick(openTrade, 3788.0, gold)
        assertEquals(SimulatedTradeStatus.HIT_STOP_LOSS, slHit.status)
        assertEquals(3790.0, slHit.currentPrice, 0.001)
        assertEquals(-10.0, slHit.pnlUsd, 0.01)
    }
}

