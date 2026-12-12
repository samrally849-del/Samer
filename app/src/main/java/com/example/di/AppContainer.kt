package com.example.di

import android.content.Context
import com.example.data.ai.ChartAiRepository
import com.example.data.audio.CommandCenterAudioEngine
import com.example.data.local.SciFiPlatformRepository
import com.example.data.local.SettingsRepository
import com.example.data.remote.BotSignalBackendService
import com.example.data.remote.MarketDataRepository
import com.example.data.remote.NewsRepository
import com.example.data.remote.TelegramRepository
import com.example.domain.SciFiAnalyticsEngine
import com.example.domain.TechnicalIndicatorEngine

class AppContainer(context: Context) {
    private val appContext = context.applicationContext

    val settingsRepository: SettingsRepository by lazy {
        SettingsRepository(appContext)
    }

    val sciFiPlatformRepository: SciFiPlatformRepository by lazy {
        SciFiPlatformRepository(appContext)
    }

    val marketDataRepository: MarketDataRepository by lazy {
        MarketDataRepository()
    }

    val newsRepository: NewsRepository by lazy {
        NewsRepository()
    }

    val telegramRepository: TelegramRepository by lazy {
        TelegramRepository()
    }

    val indicatorEngine: TechnicalIndicatorEngine by lazy {
        TechnicalIndicatorEngine()
    }

    val sciFiAnalyticsEngine: SciFiAnalyticsEngine by lazy {
        SciFiAnalyticsEngine()
    }

    val botSignalBackendService: BotSignalBackendService by lazy {
        BotSignalBackendService(
            marketDataRepository = marketDataRepository,
            indicatorEngine = indicatorEngine
        )
    }

    val chartAiRepository: ChartAiRepository by lazy {
        ChartAiRepository(appContext)
    }

    val commandCenterAudioEngine: CommandCenterAudioEngine by lazy {
        CommandCenterAudioEngine(appContext)
    }
}
