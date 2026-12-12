package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.data.local.AppSettings
import com.example.data.local.SettingsRepository
import com.example.data.remote.MarketDataRepository
import com.example.data.remote.TelegramRepository
import com.example.model.MarketDataProvider
import com.example.model.Timeframe
import com.example.model.InstrumentCatalog
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

sealed interface KeyValidationState {
    data object Idle : KeyValidationState
    data object Testing : KeyValidationState
    data class Valid(val message: String) : KeyValidationState
    data class Invalid(val message: String) : KeyValidationState
}

sealed interface ActionFeedbackState {
    data object Idle : ActionFeedbackState
    data object Loading : ActionFeedbackState
    data class Success(val message: String) : ActionFeedbackState
    data class Error(val message: String) : ActionFeedbackState
}

class SettingsViewModel(
    private val settingsRepository: SettingsRepository,
    private val marketDataRepository: MarketDataRepository,
    private val telegramRepository: TelegramRepository
) : ViewModel() {

    private val _dataProvider = MutableStateFlow(MarketDataProvider.DERIV)
    val dataProvider: StateFlow<MarketDataProvider> = _dataProvider.asStateFlow()

    private val _apiKeyInput = MutableStateFlow("")
    val apiKeyInput: StateFlow<String> = _apiKeyInput.asStateFlow()

    private val _derivTokenInput = MutableStateFlow("")
    val derivTokenInput: StateFlow<String> = _derivTokenInput.asStateFlow()

    private val _derivAppIdInput = MutableStateFlow("1089")
    val derivAppIdInput: StateFlow<String> = _derivAppIdInput.asStateFlow()

    private val _preferFreeLiveFeed = MutableStateFlow(false)
    val preferFreeLiveFeed: StateFlow<Boolean> = _preferFreeLiveFeed.asStateFlow()

    private val _targetRiskReward = MutableStateFlow(2.4f)
    val targetRiskReward: StateFlow<Float> = _targetRiskReward.asStateFlow()

    private val _atrStopMultiplier = MutableStateFlow(1.5f)
    val atrStopMultiplier: StateFlow<Float> = _atrStopMultiplier.asStateFlow()

    private val _telegramBotToken = MutableStateFlow("")
    val telegramBotToken: StateFlow<String> = _telegramBotToken.asStateFlow()

    private val _telegramChatId = MutableStateFlow("")
    val telegramChatId: StateFlow<String> = _telegramChatId.asStateFlow()

    private val _accountBalanceInput = MutableStateFlow("200")
    val accountBalanceInput: StateFlow<String> = _accountBalanceInput.asStateFlow()

    private val _riskPercent = MutableStateFlow(1.0f)
    val riskPercent: StateFlow<Float> = _riskPercent.asStateFlow()

    private val _defaultSymbol = MutableStateFlow("XAU/USD")
    val defaultSymbol: StateFlow<String> = _defaultSymbol.asStateFlow()

    private val _defaultTimeframe = MutableStateFlow("1h")
    val defaultTimeframe: StateFlow<String> = _defaultTimeframe.asStateFlow()

    private val _newsShieldEnabled = MutableStateFlow(true)
    val newsShieldEnabled: StateFlow<Boolean> = _newsShieldEnabled.asStateFlow()

    private val _validationState = MutableStateFlow<KeyValidationState>(KeyValidationState.Idle)
    val validationState: StateFlow<KeyValidationState> = _validationState.asStateFlow()

    private val _telegramStatus = MutableStateFlow<ActionFeedbackState>(ActionFeedbackState.Idle)
    val telegramStatus: StateFlow<ActionFeedbackState> = _telegramStatus.asStateFlow()

    private val _saveFeedback = MutableStateFlow<String?>(null)
    val saveFeedback: StateFlow<String?> = _saveFeedback.asStateFlow()

    init {
        viewModelScope.launch {
            val saved = settingsRepository.settingsFlow.first()
            _dataProvider.value = saved.dataProvider
            _apiKeyInput.value = saved.twelveDataApiKey
            _derivTokenInput.value = saved.derivApiToken
            _derivAppIdInput.value = saved.derivAppId.ifBlank { "1089" }
            _preferFreeLiveFeed.value = saved.preferFreeLiveFeed
            _targetRiskReward.value = saved.targetRiskReward
            _atrStopMultiplier.value = saved.atrStopMultiplier
            _telegramBotToken.value = saved.telegramBotToken
            _telegramChatId.value = saved.telegramChatId
            _accountBalanceInput.value = saved.accountBalanceUsd.toInt().toString()
            _riskPercent.value = saved.riskPercent
            _defaultSymbol.value = saved.defaultSymbol
            _defaultTimeframe.value = saved.defaultTimeframe
            _newsShieldEnabled.value = saved.newsShieldEnabled
            when {
                saved.dataProvider == MarketDataProvider.DERIV ->
                    _validationState.value = KeyValidationState.Valid("بيانات Deriv WebSocket جاهزة (أدق مصدر لأسعار MT5).")
                saved.dataProvider == MarketDataProvider.TWELVEDATA && saved.twelveDataApiKey.isNotBlank() ->
                    _validationState.value = KeyValidationState.Valid("مفتاح TwelveData محفوظ وجاهز للاستخدام.")
            }
        }
    }

    fun onDataProviderChanged(provider: MarketDataProvider) {
        _dataProvider.value = provider
        _preferFreeLiveFeed.value = (provider == MarketDataProvider.FREE_LIVE)
        if (_validationState.value !is KeyValidationState.Testing) {
            _validationState.value = KeyValidationState.Idle
        }
    }

    fun onApiKeyChanged(value: String) {
        _apiKeyInput.value = value
        if (_validationState.value !is KeyValidationState.Testing) {
            _validationState.value = KeyValidationState.Idle
        }
    }

    fun onDerivTokenChanged(value: String) {
        _derivTokenInput.value = value
        if (_validationState.value !is KeyValidationState.Testing) {
            _validationState.value = KeyValidationState.Idle
        }
    }

    fun onDerivAppIdChanged(value: String) {
        _derivAppIdInput.value = value
        if (_validationState.value !is KeyValidationState.Testing) {
            _validationState.value = KeyValidationState.Idle
        }
    }

    fun onPreferFreeLiveFeedChanged(preferFree: Boolean) {
        _preferFreeLiveFeed.value = preferFree
        if (preferFree) {
            _dataProvider.value = MarketDataProvider.FREE_LIVE
        }
    }

    fun onRiskRewardChanged(value: Float) {
        _targetRiskReward.value = (kotlin.math.round(value * 10f) / 10f).coerceIn(1.2f, 4.0f)
    }

    fun onAtrMultiplierChanged(value: Float) {
        _atrStopMultiplier.value = (kotlin.math.round(value * 10f) / 10f).coerceIn(1.0f, 3.0f)
    }

    fun onTelegramBotTokenChanged(value: String) {
        _telegramBotToken.value = value
        _telegramStatus.value = ActionFeedbackState.Idle
    }

    fun onTelegramChatIdChanged(value: String) {
        _telegramChatId.value = value
        _telegramStatus.value = ActionFeedbackState.Idle
    }

    fun onAccountBalanceChanged(value: String) {
        _accountBalanceInput.value = value
    }

    fun onRiskPercentChanged(value: Float) {
        _riskPercent.value = (kotlin.math.round(value * 4f) / 4f).coerceIn(0.25f, 10.0f)
    }

    fun onDefaultSymbolChanged(symbol: String) {
        _defaultSymbol.value = symbol
    }

    fun onDefaultTimeframeChanged(tf: String) {
        _defaultTimeframe.value = tf
    }

    fun onNewsShieldChanged(enabled: Boolean) {
        _newsShieldEnabled.value = enabled
    }

    private fun buildCurrentSettings(): AppSettings {
        val balance = _accountBalanceInput.value.trim().replace(',', '.').toFloatOrNull() ?: 200f
        return AppSettings(
            dataProvider = _dataProvider.value,
            twelveDataApiKey = _apiKeyInput.value.trim(),
            derivApiToken = _derivTokenInput.value.trim(),
            derivAppId = _derivAppIdInput.value.trim(),
            preferFreeLiveFeed = _preferFreeLiveFeed.value,
            targetRiskReward = _targetRiskReward.value,
            atrStopMultiplier = _atrStopMultiplier.value,
            telegramBotToken = _telegramBotToken.value.trim(),
            telegramChatId = _telegramChatId.value.trim(),
            accountBalanceUsd = balance.coerceAtLeast(10f),
            riskPercent = _riskPercent.value,
            defaultSymbol = _defaultSymbol.value,
            defaultTimeframe = _defaultTimeframe.value,
            newsShieldEnabled = _newsShieldEnabled.value
        )
    }

    fun saveAllSettings() {
        viewModelScope.launch {
            settingsRepository.saveAllSettings(buildCurrentSettings())
            _saveFeedback.value = "تم حفظ جميع الإعدادات وتحديث المحرك بنجاح."
        }
    }

    fun clearSaveFeedback() {
        _saveFeedback.value = null
    }

    fun sendTelegramTestMessage() {
        viewModelScope.launch {
            _telegramStatus.value = ActionFeedbackState.Loading
            val res = telegramRepository.sendTestMessage(
                botToken = _telegramBotToken.value,
                chatId = _telegramChatId.value
            )
            res.fold(
                onSuccess = { msg ->
                    saveAllSettings()
                    _telegramStatus.value = ActionFeedbackState.Success(msg)
                },
                onFailure = { err ->
                    _telegramStatus.value = ActionFeedbackState.Error(
                        err.localizedMessage ?: "فشل إرسال رسالة الاختبار."
                    )
                }
            )
        }
    }

    fun saveAndTestProviderConnection() {
        val provider = _dataProvider.value
        viewModelScope.launch {
            _validationState.value = KeyValidationState.Testing
            try {
                when (provider) {
                    MarketDataProvider.TWELVEDATA -> {
                        val key = _apiKeyInput.value.trim()
                        if (key.isEmpty()) {
                            _validationState.value = KeyValidationState.Invalid("يرجى إدخال مفتاح TwelveData API أولاً.")
                            return@launch
                        }
                        val result = marketDataRepository.testApiKey(key)
                        result.fold(
                            onSuccess = { message ->
                                _preferFreeLiveFeed.value = false
                                settingsRepository.saveAllSettings(buildCurrentSettings().copy(preferFreeLiveFeed = false))
                                _validationState.value = KeyValidationState.Valid(message)
                            },
                            onFailure = { error ->
                                _validationState.value = KeyValidationState.Invalid(
                                    error.localizedMessage ?: "فشل التحقق من مفتاح TwelveData."
                                )
                            }
                        )
                    }
                    MarketDataProvider.DERIV -> {
                        val effectiveAppId = _derivAppIdInput.value.trim().ifEmpty { "1089" }
                        val token = _derivTokenInput.value.trim()
                        if (_derivAppIdInput.value.isBlank()) {
                            _derivAppIdInput.value = effectiveAppId
                        }
                        val result = marketDataRepository.testDerivConnection(appId = effectiveAppId, apiToken = token)
                        result.fold(
                            onSuccess = { message ->
                                _preferFreeLiveFeed.value = false
                                settingsRepository.saveAllSettings(buildCurrentSettings().copy(preferFreeLiveFeed = false))
                                _validationState.value = KeyValidationState.Valid(message)
                            },
                            onFailure = { error ->
                                _validationState.value = KeyValidationState.Invalid(
                                    error.localizedMessage ?: "تعذر الاتصال بخادم Deriv WebSocket."
                                )
                            }
                        )
                    }
                    MarketDataProvider.FREE_LIVE -> {
                        val result = marketDataRepository.fetchCandles(
                            instrument = InstrumentCatalog.all.first(),
                            timeframe = Timeframe.H1,
                            provider = MarketDataProvider.FREE_LIVE,
                            preferFreeFeed = true
                        )
                        result.fold(
                            onSuccess = { payload ->
                                _preferFreeLiveFeed.value = true
                                settingsRepository.saveAllSettings(buildCurrentSettings().copy(preferFreeLiveFeed = true))
                                val lastPrice = payload.candles.lastOrNull()?.close ?: 0.0
                                _validationState.value = KeyValidationState.Valid(
                                    "تم الاتصال بالبيانات المجانية المباشرة بنجاح! (${payload.candles.size} شمعة • XAU/USD: $lastPrice)"
                                )
                            },
                            onFailure = { error ->
                                _validationState.value = KeyValidationState.Invalid(
                                    error.localizedMessage ?: "تعذر اختبار البيانات المجانية المباشرة."
                                )
                            }
                        )
                    }
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _validationState.value = KeyValidationState.Invalid(
                    e.localizedMessage ?: "تعذر اختبار الاتصال."
                )
            }
        }
    }

    fun testAndSaveApiKey() = saveAndTestProviderConnection()

    class Factory(
        private val settingsRepository: SettingsRepository,
        private val marketDataRepository: MarketDataRepository,
        private val telegramRepository: TelegramRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return SettingsViewModel(
                settingsRepository = settingsRepository,
                marketDataRepository = marketDataRepository,
                telegramRepository = telegramRepository
            ) as T
        }
    }
}
