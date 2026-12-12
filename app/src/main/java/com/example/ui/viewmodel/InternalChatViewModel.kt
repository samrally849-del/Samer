package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.data.local.AppSettings
import com.example.data.local.SciFiPlatformRepository
import com.example.data.local.SettingsRepository
import com.example.data.remote.BotSignalBackendService
import com.example.domain.InternalChatIntent
import com.example.domain.appendChatMessageCapped
import com.example.domain.buildInternalChatHelpReply
import com.example.domain.formatChatSignalReply
import com.example.domain.parseInternalChatQuery
import com.example.model.InstrumentCatalog
import com.example.model.InternalChatMessage
import com.example.model.Timeframe
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class InternalChatViewModel(
    private val botSignalBackendService: BotSignalBackendService,
    private val settingsRepository: SettingsRepository,
    private val sciFiRepository: SciFiPlatformRepository
) : ViewModel() {

    private val _messages = MutableStateFlow<List<InternalChatMessage>>(emptyList())
    val messages: StateFlow<List<InternalChatMessage>> = _messages.asStateFlow()

    private val _isAnalyzing = MutableStateFlow(false)
    val isAnalyzing: StateFlow<Boolean> = _isAnalyzing.asStateFlow()

    private val _latestAssistantMessage = MutableStateFlow<InternalChatMessage?>(null)
    val latestAssistantMessage: StateFlow<InternalChatMessage?> = _latestAssistantMessage.asStateFlow()

    private var currentSettings = AppSettings()
    private var initializedFromStorage = false

    init {
        viewModelScope.launch {
            settingsRepository.settingsFlow
                .distinctUntilChanged()
                .collect { settings ->
                    currentSettings = settings
                }
        }
        viewModelScope.launch {
            sciFiRepository.stateFlow
                .distinctUntilChanged()
                .collect { persisted ->
                    if (persisted.chatMessages.isNotEmpty()) {
                        _messages.value = persisted.chatMessages.takeLast(SciFiPlatformRepository.MAX_CHAT_HISTORY)
                        initializedFromStorage = true
                    } else if (!initializedFromStorage) {
                        initializedFromStorage = true
                        val welcome = buildInternalChatHelpReply(timestampDisplay = currentTimeLabel())
                        _messages.value = listOf(welcome)
                        sciFiRepository.saveChatMessages(_messages.value)
                    }
                }
        }
    }

    fun sendMessage(
        rawText: String,
        fallbackSymbol: String = "XAU/USD",
        fallbackTimeframe: Timeframe = Timeframe.M15,
        onAnalyzedPair: ((String, Timeframe) -> Unit)? = null
    ) {
        val cleanText = rawText.trim()
        if (cleanText.isEmpty()) return

        val userMsg = InternalChatMessage(
            id = System.currentTimeMillis(),
            isUser = true,
            text = cleanText,
            timestampDisplay = currentTimeLabel()
        )
        appendAndSave(userMsg)

        when (val intent = parseInternalChatQuery(cleanText, fallbackSymbol, fallbackTimeframe)) {
            is InternalChatIntent.AnalyzeSignal -> {
                onAnalyzedPair?.invoke(intent.symbol, intent.timeframe)
                runInternalAnalysis(intent.symbol, intent.timeframe)
            }
            InternalChatIntent.ShowHelp -> {
                val reply = buildInternalChatHelpReply(
                    timestampDisplay = currentTimeLabel(),
                    id = System.currentTimeMillis() + 1L
                )
                appendAndSave(reply)
                _latestAssistantMessage.value = reply
            }
            is InternalChatIntent.Unrecognized -> {
                val reply = InternalChatMessage(
                    id = System.currentTimeMillis() + 1L,
                    isUser = false,
                    text = intent.suggestionArabic,
                    timestampDisplay = currentTimeLabel()
                )
                appendAndSave(reply)
                _latestAssistantMessage.value = reply
            }
        }
    }

    fun clearHistory() {
        viewModelScope.launch {
            val welcome = buildInternalChatHelpReply(timestampDisplay = currentTimeLabel())
            _messages.value = listOf(welcome)
            sciFiRepository.saveChatMessages(_messages.value)
        }
    }

    private fun runInternalAnalysis(symbol: String, timeframe: Timeframe) {
        viewModelScope.launch {
            _isAnalyzing.value = true
            try {
                val instrument = InstrumentCatalog.findBySymbol(symbol)
                val s = currentSettings
                val result = botSignalBackendService.analyzeLiveSignal(
                    instrument = instrument,
                    timeframe = timeframe,
                    provider = s.dataProvider,
                    twelveDataApiKey = s.twelveDataApiKey,
                    derivAppId = s.derivAppId,
                    derivApiToken = s.derivApiToken,
                    preferFreeFeed = s.preferFreeLiveFeed,
                    targetRiskReward = s.targetRiskReward.toDouble(),
                    atrStopMultiplier = s.atrStopMultiplier.toDouble()
                )
                val reply = result.fold(
                    onSuccess = { analysis ->
                        formatChatSignalReply(
                            signal = analysis.signal,
                            timestampDisplay = currentTimeLabel(),
                            id = System.currentTimeMillis() + 1L
                        )
                    },
                    onFailure = { err ->
                        InternalChatMessage(
                            id = System.currentTimeMillis() + 1L,
                            isUser = false,
                            text = "⚠️ تعذر جلب بيانات السوق لـ $symbol (${timeframe.arabicLabel}): ${err.localizedMessage ?: "يرجى المحاولة مرة أخرى."}",
                            timestampDisplay = currentTimeLabel()
                        )
                    }
                )
                appendAndSave(reply)
                _latestAssistantMessage.value = reply
            } finally {
                _isAnalyzing.value = false
            }
        }
    }

    private fun appendAndSave(msg: InternalChatMessage) {
        val updated = appendChatMessageCapped(
            current = _messages.value,
            newMessage = msg,
            maxCount = SciFiPlatformRepository.MAX_CHAT_HISTORY
        )
        _messages.value = updated
        viewModelScope.launch {
            sciFiRepository.saveChatMessages(updated)
        }
    }

    private fun currentTimeLabel(): String {
        return SimpleDateFormat("HH:mm", Locale.US).format(Date())
    }

    class Factory(
        private val botSignalBackendService: BotSignalBackendService,
        private val settingsRepository: SettingsRepository,
        private val sciFiRepository: SciFiPlatformRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return InternalChatViewModel(
                botSignalBackendService = botSignalBackendService,
                settingsRepository = settingsRepository,
                sciFiRepository = sciFiRepository
            ) as T
        }
    }
}
