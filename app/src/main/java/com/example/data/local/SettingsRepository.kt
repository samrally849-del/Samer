package com.example.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.model.MarketDataProvider
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.signalRadarDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "signal_radar_settings"
)

data class AppSettings(
    val dataProvider: MarketDataProvider = MarketDataProvider.DERIV,
    val twelveDataApiKey: String = "",
    val derivApiToken: String = "",
    val derivAppId: String = "1089",
    val preferFreeLiveFeed: Boolean = false,
    val targetRiskReward: Float = 2.4f,
    val atrStopMultiplier: Float = 1.5f,
    val telegramBotToken: String = "",
    val telegramChatId: String = "",
    val accountBalanceUsd: Float = 200f,
    val riskPercent: Float = 1.0f,
    val defaultSymbol: String = "XAU/USD",
    val defaultTimeframe: String = "1h",
    val newsShieldEnabled: Boolean = true
)

class SettingsRepository(private val context: Context) {

    private object Keys {
        val DATA_PROVIDER = stringPreferencesKey("market_data_provider")
        val TWELVE_DATA_API_KEY = stringPreferencesKey("twelvedata_api_key")
        val DERIV_API_TOKEN = stringPreferencesKey("deriv_api_token")
        val DERIV_APP_ID = stringPreferencesKey("deriv_app_id")
        val PREFER_FREE_LIVE_FEED = booleanPreferencesKey("prefer_free_live_feed")
        val TARGET_RISK_REWARD = floatPreferencesKey("target_risk_reward")
        val ATR_STOP_MULTIPLIER = floatPreferencesKey("atr_stop_multiplier")
        val TELEGRAM_BOT_TOKEN = stringPreferencesKey("telegram_bot_token")
        val TELEGRAM_CHAT_ID = stringPreferencesKey("telegram_chat_id")
        val ACCOUNT_BALANCE_USD = floatPreferencesKey("account_balance_usd")
        val RISK_PERCENT = floatPreferencesKey("risk_percent")
        val DEFAULT_SYMBOL = stringPreferencesKey("default_symbol")
        val DEFAULT_TIMEFRAME = stringPreferencesKey("default_timeframe")
        val NEWS_SHIELD_ENABLED = booleanPreferencesKey("news_shield_enabled")
    }

    val settingsFlow: Flow<AppSettings> = context.signalRadarDataStore.data.map { prefs ->
        val rawProvider = prefs[Keys.DATA_PROVIDER]
        val parsedProvider = runCatching {
            if (rawProvider != null) MarketDataProvider.valueOf(rawProvider) else null
        }.getOrNull() ?: MarketDataProvider.DERIV

        AppSettings(
            dataProvider = parsedProvider,
            twelveDataApiKey = prefs[Keys.TWELVE_DATA_API_KEY].orEmpty(),
            derivApiToken = prefs[Keys.DERIV_API_TOKEN].orEmpty(),
            derivAppId = prefs[Keys.DERIV_APP_ID]?.ifBlank { "1089" } ?: "1089",
            preferFreeLiveFeed = prefs[Keys.PREFER_FREE_LIVE_FEED] ?: false,
            targetRiskReward = prefs[Keys.TARGET_RISK_REWARD] ?: 2.4f,
            atrStopMultiplier = prefs[Keys.ATR_STOP_MULTIPLIER] ?: 1.5f,
            telegramBotToken = prefs[Keys.TELEGRAM_BOT_TOKEN].orEmpty(),
            telegramChatId = prefs[Keys.TELEGRAM_CHAT_ID].orEmpty(),
            accountBalanceUsd = prefs[Keys.ACCOUNT_BALANCE_USD] ?: 200f,
            riskPercent = prefs[Keys.RISK_PERCENT] ?: 1.0f,
            defaultSymbol = prefs[Keys.DEFAULT_SYMBOL] ?: "XAU/USD",
            defaultTimeframe = prefs[Keys.DEFAULT_TIMEFRAME] ?: "1h",
            newsShieldEnabled = prefs[Keys.NEWS_SHIELD_ENABLED] ?: true
        )
    }

    suspend fun saveApiKey(apiKey: String) {
        context.signalRadarDataStore.edit { prefs ->
            prefs[Keys.TWELVE_DATA_API_KEY] = apiKey.trim()
        }
    }

    suspend fun setPreferFreeLiveFeed(preferFree: Boolean) {
        context.signalRadarDataStore.edit { prefs ->
            prefs[Keys.PREFER_FREE_LIVE_FEED] = preferFree
        }
    }

    suspend fun saveAllSettings(settings: AppSettings) {
        context.signalRadarDataStore.edit { prefs ->
            prefs[Keys.DATA_PROVIDER] = settings.dataProvider.name
            prefs[Keys.TWELVE_DATA_API_KEY] = settings.twelveDataApiKey.trim()
            prefs[Keys.DERIV_API_TOKEN] = settings.derivApiToken.trim()
            prefs[Keys.DERIV_APP_ID] = settings.derivAppId.trim()
            prefs[Keys.PREFER_FREE_LIVE_FEED] = settings.preferFreeLiveFeed
            prefs[Keys.TARGET_RISK_REWARD] = settings.targetRiskReward.coerceIn(1.2f, 4.0f)
            prefs[Keys.ATR_STOP_MULTIPLIER] = settings.atrStopMultiplier.coerceIn(1.0f, 3.0f)
            prefs[Keys.TELEGRAM_BOT_TOKEN] = settings.telegramBotToken.trim()
            prefs[Keys.TELEGRAM_CHAT_ID] = settings.telegramChatId.trim()
            prefs[Keys.ACCOUNT_BALANCE_USD] = settings.accountBalanceUsd.coerceAtLeast(10f)
            prefs[Keys.RISK_PERCENT] = settings.riskPercent.coerceIn(0.25f, 10.0f)
            prefs[Keys.DEFAULT_SYMBOL] = settings.defaultSymbol
            prefs[Keys.DEFAULT_TIMEFRAME] = settings.defaultTimeframe
            prefs[Keys.NEWS_SHIELD_ENABLED] = settings.newsShieldEnabled
        }
    }
}
