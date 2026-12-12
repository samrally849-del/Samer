package com.example.domain

import com.example.data.audio.buildBeastDetailedWhyExplanation
import com.example.data.audio.normalizeArabicVoiceText
import com.example.data.audio.parseVoicePairSymbol
import com.example.data.audio.parseVoiceTimeframe
import com.example.model.InternalChatMessage
import com.example.model.SignalDirection
import com.example.model.SignalResult
import com.example.model.Timeframe
import com.example.model.formatPrice

sealed interface InternalChatIntent {
    data class AnalyzeSignal(val symbol: String, val timeframe: Timeframe) : InternalChatIntent
    data object ShowHelp : InternalChatIntent
    data class Unrecognized(val suggestionArabic: String) : InternalChatIntent
}

/**
 * Purely deterministic internal chat parser (NO OpenAI / external LLMs).
 * Converts natural Arabic or English chat text into 7-filter market analysis commands.
 */
fun parseInternalChatQuery(
    rawText: String,
    fallbackSymbol: String = "XAU/USD",
    fallbackTimeframe: Timeframe = Timeframe.M15
): InternalChatIntent {
    val norm = normalizeArabicVoiceText(rawText)
    if (norm.isBlank()) {
        return InternalChatIntent.Unrecognized(
            "يرجى كتابة أو نطق طلب التحليل، مثل: «حلل الذهب 15 دقيقة» أو «حلل اليورو 5 دقائق»."
        )
    }

    val detectedPair = parseVoicePairSymbol(norm)
    val detectedTf = parseVoiceTimeframe(norm)

    if (detectedPair != null || detectedTf != null) {
        return InternalChatIntent.AnalyzeSignal(
            symbol = detectedPair ?: fallbackSymbol,
            timeframe = detectedTf ?: fallbackTimeframe
        )
    }

    val asksGeneralAnalysis = norm.contains("حلل") ||
        norm.contains("تحليل") ||
        norm.contains("توصيه") ||
        norm.contains("اشاره") ||
        norm.contains("السوق") ||
        norm.contains("analyze") ||
        norm.contains("signal")
    if (asksGeneralAnalysis) {
        return InternalChatIntent.AnalyzeSignal(
            symbol = fallbackSymbol,
            timeframe = fallbackTimeframe
        )
    }

    val asksHelp = norm.contains("مرحب") ||
        norm.contains("اهلا") ||
        norm.contains("سلام") ||
        norm.contains("مساعد") ||
        norm.contains("اوامر") ||
        norm.contains("كيف") ||
        norm.contains("من انت") ||
        norm.contains("help")
    if (asksHelp) {
        return InternalChatIntent.ShowHelp
    }

    return InternalChatIntent.Unrecognized(
        "أعمل بالمحرك الداخلي والفلاتر السبعة فقط (بدون ذكاء خارجي). جرب كتابة: «حلل الذهب 15 دقيقة» أو «حلل اليورو 5 دقائق»."
    )
}

fun buildInternalChatHelpReply(timestampDisplay: String, id: Long = System.currentTimeMillis()): InternalChatMessage {
    return InternalChatMessage(
        id = id,
        isUser = false,
        text = "أهلاً بك في شات التحليل الداخلي (BEAST Engine) 🛡️\n" +
            "أعتمد حصرياً على محرك المؤشرات الداخلي والفلاتر السبعة الذهبية (RSI، MACD، ADX، EMA 200، رصد الحيتان) بدون أي واجهات خارجية مثل ChatGPT.\n\n" +
            "جرّب كتابة أو نطق:\n" +
            "• حلل الذهب 15 دقيقة\n" +
            "• حلل اليورو 5 دقائق\n" +
            "• حلل الباوند ساعة\n" +
            "• حلل البيتكوين 4 ساعات",
        timestampDisplay = timestampDisplay
    )
}

fun formatChatSignalReply(
    signal: SignalResult,
    timestampDisplay: String,
    id: Long = System.currentTimeMillis()
): InternalChatMessage {
    val d = signal.instrument.decimals
    val actionLabel = when (signal.direction) {
        SignalDirection.BULLISH -> "شراء (BUY) 🟢"
        SignalDirection.BEARISH -> "بيع (SELL) 🔴"
        SignalDirection.NEUTRAL -> "انتظار (WAIT) 🟡"
    }
    val entryStr = formatPrice(signal.entryPrice, d)
    val slStr = formatPrice(signal.stopLoss, d)
    val tpStr = formatPrice(signal.takeProfit, d)
    val whyReason = buildBeastDetailedWhyExplanation(signal)

    val replyBody = buildString {
        appendLine("📊 تحليل ${signal.instrument.arabicName} (${signal.instrument.symbol}) • فريم ${signal.timeframe.arabicLabel}")
        appendLine("• الإشارة: $actionLabel")
        appendLine("• نسبة الثقة: ${signal.confidencePercent}%")
        appendLine("• سعر الدخول: $entryStr")
        appendLine("• وقف الخسارة (SL): $slStr")
        appendLine("• الهدف (TP): $tpStr")
        appendLine("• الفلاتر السبعة: ${signal.safetyPassedCount}/7")
        appendLine()
        append("💡 السبب:\n$whyReason")
    }

    return InternalChatMessage(
        id = id,
        isUser = false,
        text = replyBody,
        timestampDisplay = timestampDisplay,
        symbol = signal.instrument.symbol,
        timeframeLabel = signal.timeframe.shortLabel,
        signalDirection = signal.direction,
        confidencePercent = signal.confidencePercent,
        entryPrice = entryStr,
        stopLoss = slStr,
        takeProfit = tpStr,
        safetyPassedCount = signal.safetyPassedCount,
        reasonText = whyReason
    )
}

fun appendChatMessageCapped(
    current: List<InternalChatMessage>,
    newMessage: InternalChatMessage,
    maxCount: Int = 10
): List<InternalChatMessage> {
    return (current + newMessage).takeLast(maxCount)
}
