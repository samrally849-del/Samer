package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ShowChart
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.AutoGraph
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.CandlestickChart
import androidx.compose.material.icons.outlined.CurrencyExchange
import androidx.compose.material.icons.outlined.Forum
import androidx.compose.material.icons.outlined.Psychology
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.VerifiedUser
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.AutoGraph
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material.icons.rounded.CandlestickChart
import androidx.compose.material.icons.rounded.CurrencyExchange
import androidx.compose.material.icons.rounded.Forum
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.compose.material.icons.outlined.Hub
import androidx.compose.material.icons.rounded.Hub
import com.example.data.ai.configureAppCheck
import com.example.di.AppContainer
import com.example.model.MarketSentimentLevel
import com.example.ui.components.GlitchAndShakeWrapper
import com.example.ui.components.HolographicGridAndScannerBackground
import com.example.ui.components.MarketSentimentSubconsciousBar
import com.example.ui.screens.AiCommandCenterScreen
import com.example.ui.screens.ChartAnalyzerScreen
import com.example.ui.screens.ChatScreen
import com.example.ui.screens.CurrencyStrengthScreen
import com.example.ui.screens.DigitalTwinScreen
import com.example.ui.screens.DreamScreen
import com.example.ui.screens.GlobalTimeLockBanner
import com.example.ui.screens.HolographicDeskScreen
import com.example.ui.screens.LiveChartScreen
import com.example.ui.screens.MarketHeatmapScreen
import com.example.ui.screens.NeuralScreen
import com.example.ui.screens.NewsHunterScreen
import com.example.ui.screens.NewsImpactScreen
import com.example.ui.screens.OracleScreen
import com.example.ui.screens.ProphecyLogScreen
import com.example.ui.screens.SafetyFiltersScreen
import com.example.ui.screens.SciFiHubScreen
import com.example.ui.screens.SettingsScreen
import com.example.ui.screens.SignalEngineScreen
import com.example.ui.screens.ThroneRoomScreen
import com.example.ui.screens.TimeLockScreen
import com.example.ui.screens.TradingFloorScreen
import com.example.ui.screens.VaultScreen
import com.example.ui.screens.WhaleMap3DScreen
import com.example.ui.theme.BorderGlow
import com.example.ui.theme.BorderSubtle
import com.example.ui.theme.CardDark
import com.example.ui.theme.EmeraldTeal
import com.example.ui.theme.EmeraldTealSoft
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.ObsidianSurface
import com.example.ui.theme.SignalRadarTheme
import com.example.ui.theme.TextPrimary
import com.example.ui.theme.TextSecondary
import com.example.ui.viewmodel.ChartAnalyzerViewModel
import com.example.ui.viewmodel.InternalChatViewModel
import com.example.ui.viewmodel.SciFiViewModel
import com.example.ui.viewmodel.SettingsViewModel
import com.example.ui.viewmodel.SignalEngineViewModel
import com.example.ui.viewmodel.SignalUiState

private const val ROUTE_HOLOGRAPHIC_DESK = "holographic_desk"
private const val ROUTE_CHAT = "chat"
private const val ROUTE_THRONE_ROOM = "throne_room"
private const val ROUTE_SIGNAL_ENGINE = "signal_engine"
private const val ROUTE_LIVE_CHART = "live_chart"
private const val ROUTE_CURRENCY_STRENGTH = "currency_strength"
private const val ROUTE_NEWS_IMPACT = "news_impact"
private const val ROUTE_SAFETY_FILTERS = "safety_filters"
private const val ROUTE_CHART_ANALYZER = "chart_analyzer"
private const val ROUTE_SETTINGS = "settings"
private const val ROUTE_NEURAL_MESH = "neural_mesh"
private const val ROUTE_AI_COMMAND_CENTER = "ai_command_center"
private const val ROUTE_SCIFI_HUB = "scifi_hub"
private const val ROUTE_WHALE_MAP = "whale_map_3d"
private const val ROUTE_MARKET_HEATMAP = "market_heatmap"
private const val ROUTE_TRADING_FLOOR = "trading_floor"
private const val ROUTE_PROPHECY_LOG = "prophecy_log"
private const val ROUTE_THE_VAULT = "the_vault"
private const val ROUTE_NEWS_HUNTER = "news_hunter"
private const val ROUTE_THE_DREAM = "the_dream"
private const val ROUTE_DIGITAL_TWIN = "digital_twin"
private const val ROUTE_THE_ORACLE = "the_oracle"
private const val ROUTE_TIME_LOCK = "time_lock"

private data class NavTab(
    val route: String,
    val label: String,
    val activeIcon: ImageVector,
    val inactiveIcon: ImageVector
)

private val AppTabs = listOf(
    NavTab(
        route = ROUTE_HOLOGRAPHIC_DESK,
        label = "مكتب ستارك",
        activeIcon = Icons.Rounded.AutoAwesome,
        inactiveIcon = Icons.Outlined.AutoAwesome
    ),
    NavTab(
        route = ROUTE_CHAT,
        label = "الدردشة الذكية",
        activeIcon = Icons.Rounded.Forum,
        inactiveIcon = Icons.Outlined.Forum
    ),
    NavTab(
        route = ROUTE_THRONE_ROOM,
        label = "قاعة العرش",
        activeIcon = Icons.Rounded.WorkspacePremium,
        inactiveIcon = Icons.Outlined.WorkspacePremium
    ),
    NavTab(
        route = ROUTE_SIGNAL_ENGINE,
        label = "محرك الإشارات",
        activeIcon = Icons.Rounded.AutoGraph,
        inactiveIcon = Icons.Outlined.AutoGraph
    ),
    NavTab(
        route = ROUTE_LIVE_CHART,
        label = "الشارت والمؤشرات",
        activeIcon = Icons.Rounded.CandlestickChart,
        inactiveIcon = Icons.Outlined.CandlestickChart
    ),
    NavTab(
        route = ROUTE_CURRENCY_STRENGTH,
        label = "قوة العملات",
        activeIcon = Icons.Rounded.CurrencyExchange,
        inactiveIcon = Icons.Outlined.CurrencyExchange
    ),
    NavTab(
        route = ROUTE_NEWS_IMPACT,
        label = "تأثير الأخبار",
        activeIcon = Icons.Rounded.BarChart,
        inactiveIcon = Icons.Outlined.BarChart
    ),
    NavTab(
        route = ROUTE_SAFETY_FILTERS,
        label = "فلاتر الأمان",
        activeIcon = Icons.Rounded.VerifiedUser,
        inactiveIcon = Icons.Outlined.VerifiedUser
    ),
    NavTab(
        route = ROUTE_AI_COMMAND_CENTER,
        label = "مركز القيادة",
        activeIcon = Icons.Rounded.Psychology,
        inactiveIcon = Icons.Outlined.Psychology
    ),
    NavTab(
        route = ROUTE_SCIFI_HUB,
        label = "غرفة المستقبل",
        activeIcon = Icons.Rounded.Hub,
        inactiveIcon = Icons.Outlined.Hub
    ),
    NavTab(
        route = ROUTE_CHART_ANALYZER,
        label = "محلل الشارت",
        activeIcon = Icons.Rounded.AutoAwesome,
        inactiveIcon = Icons.Outlined.AutoAwesome
    ),
    NavTab(
        route = ROUTE_SETTINGS,
        label = "الإعدادات",
        activeIcon = Icons.Rounded.Settings,
        inactiveIcon = Icons.Outlined.Settings
    )
)

class MainActivity : ComponentActivity() {
    private var appContainer: AppContainer? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // STEP 1: Configure Firebase App Check with launch intent before any UI or ViewModels
        configureAppCheck(this, intent)

        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT)
        )

        val container = AppContainer(applicationContext).also { appContainer = it }

        setContent {
            SignalRadarTheme {
                SignalRadarApp(container = container)
            }
        }
    }

    override fun onDestroy() {
        appContainer?.commandCenterAudioEngine?.release()
        super.onDestroy()
    }
}

@Composable
fun SignalRadarApp(container: AppContainer) {
    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDestination = navBackStackEntry?.destination
    val currentRoute = currentDestination?.route

    val signalViewModel: SignalEngineViewModel = viewModel(
        factory = SignalEngineViewModel.Factory(
            marketDataRepository = container.marketDataRepository,
            newsRepository = container.newsRepository,
            telegramRepository = container.telegramRepository,
            indicatorEngine = container.indicatorEngine,
            settingsRepository = container.settingsRepository,
            botSignalBackendService = container.botSignalBackendService
        )
    )
    val chartViewModel: ChartAnalyzerViewModel = viewModel(
        factory = ChartAnalyzerViewModel.Factory(
            chartAiRepository = container.chartAiRepository
        )
    )
    val settingsViewModel: SettingsViewModel = viewModel(
        factory = SettingsViewModel.Factory(
            settingsRepository = container.settingsRepository,
            marketDataRepository = container.marketDataRepository,
            telegramRepository = container.telegramRepository
        )
    )
    val sciFiViewModel: SciFiViewModel = viewModel(
        factory = SciFiViewModel.Factory(
            marketDataRepository = container.marketDataRepository,
            newsRepository = container.newsRepository,
            settingsRepository = container.settingsRepository,
            sciFiRepository = container.sciFiPlatformRepository,
            analyticsEngine = container.sciFiAnalyticsEngine
        )
    )
    val internalChatViewModel: InternalChatViewModel = viewModel(
        factory = InternalChatViewModel.Factory(
            botSignalBackendService = container.botSignalBackendService,
            settingsRepository = container.settingsRepository,
            sciFiRepository = container.sciFiPlatformRepository
        )
    )

    val marketSentiment by signalViewModel.marketSentiment.collectAsStateWithLifecycle()
    val shockEventId by signalViewModel.shockEffectEventId.collectAsStateWithLifecycle()
    val isSoundEnabled by signalViewModel.isSoundEnabled.collectAsStateWithLifecycle()
    val signalState by signalViewModel.signalState.collectAsStateWithLifecycle()
    val simulatedTrade by signalViewModel.simulatedTrade.collectAsStateWithLifecycle()
    val sciFiPersisted by sciFiViewModel.persistedState.collectAsStateWithLifecycle()
    val nowMillis by sciFiViewModel.nowMillis.collectAsStateWithLifecycle()
    val sciFiVoiceAlert by sciFiViewModel.voiceAlertEvent.collectAsStateWithLifecycle()

    LaunchedEffect(isSoundEnabled) {
        container.commandCenterAudioEngine.setMuted(!isSoundEnabled)
    }

    LaunchedEffect(signalState) {
        val success = signalState as? SignalUiState.Success
        if (success != null) {
            sciFiViewModel.onPrimarySignalUpdated(success.signal, success.candles)
        }
    }

    LaunchedEffect(simulatedTrade) {
        sciFiViewModel.onSimulatedTradeUpdated(simulatedTrade)
    }

    LaunchedEffect(sciFiVoiceAlert?.id, isSoundEnabled) {
        val alert = sciFiVoiceAlert
        if (alert != null && isSoundEnabled) {
            container.commandCenterAudioEngine.speakArabic(alert.messageArabic)
        }
    }

    var lastSpokenSentiment by remember { mutableStateOf<MarketSentimentLevel?>(null) }
    LaunchedEffect(marketSentiment, isSoundEnabled) {
        if (lastSpokenSentiment != null && lastSpokenSentiment != marketSentiment && isSoundEnabled) {
            container.commandCenterAudioEngine.speakArabic(marketSentiment.messageArabic)
        }
        lastSpokenSentiment = marketSentiment
    }

    fun navigateTo(route: String) {
        navController.navigate(route) {
            popUpTo(navController.graph.findStartDestination().id) {
                saveState = true
            }
            launchSingleTop = true
            restoreState = true
        }
    }

    GlitchAndShakeWrapper(shockTriggerId = shockEventId) {
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .background(ObsidianBg)
        ) {
            HolographicGridAndScannerBackground()
            val useRail = maxWidth >= 700.dp

            Scaffold(
                modifier = Modifier.fillMaxSize(),
                containerColor = Color.Transparent,
                contentWindowInsets = WindowInsets.safeDrawing,
                topBar = {
                    if (currentRoute != ROUTE_NEURAL_MESH) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(ObsidianSurface.copy(alpha = 0.82f))
                                .statusBarsPadding()
                        ) {
                            MarketSentimentSubconsciousBar(
                                sentiment = marketSentiment,
                                isSoundEnabled = isSoundEnabled,
                                onToggleSound = { signalViewModel.toggleSound() },
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                            )
                            if (!useRail) {
                                TopPillNavigationBar(
                                    currentRoute = currentRoute,
                                    onSelectRoute = ::navigateTo
                                )
                            }
                            if (sciFiPersisted.timeLockState.isLocked(nowMillis) && currentRoute != ROUTE_TIME_LOCK) {
                                GlobalTimeLockBanner(
                                    remainingMillis = sciFiPersisted.timeLockState.remainingMillis(nowMillis),
                                    onOpenTimeLock = { navigateTo(ROUTE_TIME_LOCK) },
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                                )
                            }
                        }
                    }
                }
            ) { innerPadding ->
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                ) {
                if (useRail) {
                    NavigationRail(
                        containerColor = ObsidianSurface.copy(alpha = 0.78f),
                        contentColor = TextPrimary
                    ) {
                        AppTabs.forEach { tab ->
                            val selected = currentDestination?.hierarchy?.any { it.route == tab.route } == true
                            NavigationRailItem(
                                selected = selected,
                                onClick = { navigateTo(tab.route) },
                                icon = {
                                    Icon(
                                        imageVector = if (selected) tab.activeIcon else tab.inactiveIcon,
                                        contentDescription = tab.label
                                    )
                                },
                                label = { Text(tab.label) },
                                colors = NavigationRailItemDefaults.colors(
                                    selectedIconColor = EmeraldTeal,
                                    selectedTextColor = EmeraldTeal,
                                    indicatorColor = EmeraldTealSoft,
                                    unselectedIconColor = TextSecondary,
                                    unselectedTextColor = TextSecondary
                                ),
                                modifier = Modifier.testTag("rail_nav_${tab.route}")
                            )
                        }
                    }
                }

                NavHost(
                    navController = navController,
                    startDestination = ROUTE_HOLOGRAPHIC_DESK,
                    modifier = Modifier.weight(1f)
                ) {
                    composable(ROUTE_HOLOGRAPHIC_DESK) {
                        HolographicDeskScreen(
                            signalViewModel = signalViewModel,
                            sciFiViewModel = sciFiViewModel,
                            audioEngine = container.commandCenterAudioEngine,
                            onNavigateRoute = { target -> navigateTo(target) }
                        )
                    }
                    composable(ROUTE_CHAT) {
                        ChatScreen(
                            chatViewModel = internalChatViewModel,
                            signalViewModel = signalViewModel,
                            audioEngine = container.commandCenterAudioEngine
                        )
                    }
                    composable(ROUTE_THRONE_ROOM) {
                        ThroneRoomScreen(
                            signalViewModel = signalViewModel,
                            sciFiViewModel = sciFiViewModel,
                            audioEngine = container.commandCenterAudioEngine,
                            onOpenSignalEngine = { navigateTo(ROUTE_SIGNAL_ENGINE) },
                            onOpenBeastAssistant = { navigateTo(ROUTE_AI_COMMAND_CENTER) },
                            onOpenSciFiHub = { navigateTo(ROUTE_SCIFI_HUB) },
                            onOpenSafetyFilters = { navigateTo(ROUTE_SAFETY_FILTERS) }
                        )
                    }
                    composable(ROUTE_SIGNAL_ENGINE) {
                        SignalEngineScreen(
                            viewModel = signalViewModel,
                            sciFiViewModel = sciFiViewModel,
                            onNavigateToSettings = { navigateTo(ROUTE_SETTINGS) },
                            onNavigateToLiveChart = { navigateTo(ROUTE_LIVE_CHART) },
                            onNavigateToCurrencyStrength = { navigateTo(ROUTE_CURRENCY_STRENGTH) },
                            onNavigateToNewsImpact = { navigateTo(ROUTE_NEWS_IMPACT) },
                            onNavigateToSafetyFilters = { navigateTo(ROUTE_SAFETY_FILTERS) }
                        )
                    }
                    composable(ROUTE_LIVE_CHART) {
                        LiveChartScreen(
                            viewModel = signalViewModel,
                            sciFiViewModel = sciFiViewModel
                        )
                    }
                    composable(ROUTE_CURRENCY_STRENGTH) {
                        CurrencyStrengthScreen(
                            viewModel = signalViewModel,
                            onNavigateToSignalEngine = { navigateTo(ROUTE_SIGNAL_ENGINE) }
                        )
                    }
                    composable(ROUTE_NEWS_IMPACT) {
                        NewsImpactScreen(viewModel = signalViewModel)
                    }
                    composable(ROUTE_SAFETY_FILTERS) {
                        SafetyFiltersScreen(viewModel = signalViewModel)
                    }
                    composable(ROUTE_AI_COMMAND_CENTER) {
                        AiCommandCenterScreen(
                            viewModel = signalViewModel,
                            audioEngine = container.commandCenterAudioEngine,
                            sciFiViewModel = sciFiViewModel,
                            onNavigateToSettings = { navigateTo(ROUTE_SETTINGS) },
                            onNavigateToScanner = { navigateTo(ROUTE_SIGNAL_ENGINE) },
                            onNavigateToNews = { navigateTo(ROUTE_NEWS_IMPACT) },
                            onNavigateToCurrencyStrength = { navigateTo(ROUTE_CURRENCY_STRENGTH) },
                            onNavigateToSafetyFilters = { navigateTo(ROUTE_SAFETY_FILTERS) },
                            onNavigateToLiveChart = { navigateTo(ROUTE_LIVE_CHART) }
                        )
                    }
                    composable(ROUTE_SCIFI_HUB) {
                        SciFiHubScreen(
                            sciFiViewModel = sciFiViewModel,
                            onNavigateRoute = { target -> navigateTo(target) }
                        )
                    }
                    composable(ROUTE_WHALE_MAP) {
                        WhaleMap3DScreen(
                            sciFiViewModel = sciFiViewModel,
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_MARKET_HEATMAP) {
                        MarketHeatmapScreen(
                            sciFiViewModel = sciFiViewModel,
                            onSelectPairForSignal = { symbol ->
                                signalViewModel.selectPairBySymbol(symbol)
                                navigateTo(ROUTE_SIGNAL_ENGINE)
                            },
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_TRADING_FLOOR) {
                        TradingFloorScreen(
                            sciFiViewModel = sciFiViewModel,
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_PROPHECY_LOG) {
                        ProphecyLogScreen(
                            sciFiViewModel = sciFiViewModel,
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_THE_VAULT) {
                        VaultScreen(
                            sciFiViewModel = sciFiViewModel,
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_NEWS_HUNTER) {
                        NewsHunterScreen(
                            sciFiViewModel = sciFiViewModel,
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_THE_DREAM) {
                        DreamScreen(
                            sciFiViewModel = sciFiViewModel,
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_DIGITAL_TWIN) {
                        DigitalTwinScreen(
                            sciFiViewModel = sciFiViewModel,
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_THE_ORACLE) {
                        OracleScreen(
                            sciFiViewModel = sciFiViewModel,
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_TIME_LOCK) {
                        TimeLockScreen(
                            sciFiViewModel = sciFiViewModel,
                            onBack = { navigateTo(ROUTE_SCIFI_HUB) }
                        )
                    }
                    composable(ROUTE_CHART_ANALYZER) {
                        ChartAnalyzerScreen(viewModel = chartViewModel)
                    }
                    composable(ROUTE_SETTINGS) {
                        SettingsScreen(viewModel = settingsViewModel)
                    }
                    composable(ROUTE_NEURAL_MESH) {
                        NeuralScreen(
                            onEnterPlatform = { navigateTo(ROUTE_THRONE_ROOM) }
                        )
                    }
                }
            }
        }
    }
    }
}

@Composable
private fun TopPillNavigationBar(
    currentRoute: String?,
    onSelectRoute: (String) -> Unit
) {
    Surface(
        color = ObsidianSurface,
        border = BorderStroke(0.8.dp, BorderSubtle)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            // Glowing Pulse Brand Button matching top-right in screenshots
            Surface(
                modifier = Modifier
                    .size(46.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .clickable { onSelectRoute(ROUTE_NEURAL_MESH) }
                    .testTag("brand_neural_button"),
                shape = RoundedCornerShape(14.dp),
                color = CardDark,
                border = BorderStroke(1.3.dp, BorderGlow)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ShowChart,
                        contentDescription = "Samer AI",
                        tint = EmeraldTeal,
                        modifier = Modifier.size(24.dp)
                    )
                }
            }

            // Scrollable Sleek Top Pill Tabs
            Row(
                modifier = Modifier
                    .weight(1f)
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                AppTabs.forEach { tab ->
                    val selected = currentRoute == tab.route
                    Surface(
                        modifier = Modifier
                            .heightIn(min = 48.dp)
                            .clip(RoundedCornerShape(50))
                            .clickable { onSelectRoute(tab.route) }
                            .testTag("top_nav_${tab.route}"),
                        shape = RoundedCornerShape(50),
                        color = if (selected) EmeraldTealSoft else CardDark,
                        border = if (selected) {
                            BorderStroke(1.4.dp, EmeraldTeal)
                        } else {
                            BorderStroke(1.dp, BorderSubtle)
                        }
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 11.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = if (selected) tab.activeIcon else tab.inactiveIcon,
                                contentDescription = null,
                                tint = if (selected) EmeraldTeal else TextSecondary,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = tab.label,
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = if (selected) EmeraldTeal else TextPrimary
                            )
                        }
                    }
                }
            }
        }
    }
}
