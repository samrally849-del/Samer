package com.example.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.model.InternalChatMessage
import com.example.model.KineticPatternRecord
import com.example.model.MonitoredOpenTrade
import com.example.model.ProphecyEntry
import com.example.model.ProphecyStatus
import com.example.model.SignalDirection
import com.example.model.TimeLockState
import com.example.model.VaultEntry
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest

private val Context.sciFiPlatformDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "samer_scifi_state"
)

data class SciFiPersistedState(
    val prophecies: List<ProphecyEntry> = emptyList(),
    val monitoredTrades: List<MonitoredOpenTrade> = emptyList(),
    val vaultEntries: List<VaultEntry> = emptyList(),
    val kineticPatterns: List<KineticPatternRecord> = emptyList(),
    val chatMessages: List<InternalChatMessage> = emptyList(),
    val hasVaultPin: Boolean = false,
    val winCount: Int = 0,
    val lossCount: Int = 0,
    val timeLockState: TimeLockState = TimeLockState()
)

class SciFiPlatformRepository(private val context: Context) {

    private object Keys {
        val PROPHECIES_JSON = stringPreferencesKey("prophecies_json")
        val MONITORED_TRADES_JSON = stringPreferencesKey("monitored_trades_json")
        val VAULT_ENTRIES_JSON = stringPreferencesKey("vault_entries_json")
        val KINETIC_PATTERNS_JSON = stringPreferencesKey("kinetic_patterns_json")
        val CHAT_MESSAGES_JSON = stringPreferencesKey("chat_messages_json")
        val VAULT_PIN_HASH = stringPreferencesKey("vault_pin_hash")
        val WIN_COUNT = intPreferencesKey("win_count")
        val LOSS_COUNT = intPreferencesKey("loss_count")
        val CONSECUTIVE_LOSSES = intPreferencesKey("consecutive_losses")
        val LOCKED_UNTIL_MILLIS = longPreferencesKey("locked_until_millis")
    }

    val stateFlow: Flow<SciFiPersistedState> = context.sciFiPlatformDataStore.data.map { prefs ->
        SciFiPersistedState(
            prophecies = decodeProphecies(prefs[Keys.PROPHECIES_JSON]),
            monitoredTrades = decodeMonitoredTrades(prefs[Keys.MONITORED_TRADES_JSON]),
            vaultEntries = decodeVaultEntries(prefs[Keys.VAULT_ENTRIES_JSON]),
            kineticPatterns = decodeKineticPatterns(prefs[Keys.KINETIC_PATTERNS_JSON]),
            chatMessages = decodeChatMessages(prefs[Keys.CHAT_MESSAGES_JSON]),
            hasVaultPin = !prefs[Keys.VAULT_PIN_HASH].isNullOrBlank(),
            winCount = prefs[Keys.WIN_COUNT] ?: 0,
            lossCount = prefs[Keys.LOSS_COUNT] ?: 0,
            timeLockState = TimeLockState(
                consecutiveLosses = prefs[Keys.CONSECUTIVE_LOSSES] ?: 0,
                lockedUntilMillis = prefs[Keys.LOCKED_UNTIL_MILLIS] ?: 0L
            )
        )
    }

    suspend fun saveProphecies(list: List<ProphecyEntry>) {
        val capped = list.take(20)
        context.sciFiPlatformDataStore.edit { prefs ->
            prefs[Keys.PROPHECIES_JSON] = encodeProphecies(capped)
        }
    }

    suspend fun saveMonitoredTrades(list: List<MonitoredOpenTrade>) {
        context.sciFiPlatformDataStore.edit { prefs ->
            prefs[Keys.MONITORED_TRADES_JSON] = encodeMonitoredTrades(list)
        }
    }

    suspend fun saveVaultEntries(list: List<VaultEntry>) {
        context.sciFiPlatformDataStore.edit { prefs ->
            prefs[Keys.VAULT_ENTRIES_JSON] = encodeVaultEntries(list)
        }
    }

    suspend fun saveKineticPatterns(list: List<KineticPatternRecord>) {
        val capped = list.take(60)
        context.sciFiPlatformDataStore.edit { prefs ->
            prefs[Keys.KINETIC_PATTERNS_JSON] = encodeKineticPatterns(capped)
        }
    }

    suspend fun saveChatMessages(list: List<InternalChatMessage>) {
        val capped = list.takeLast(MAX_CHAT_HISTORY)
        context.sciFiPlatformDataStore.edit { prefs ->
            prefs[Keys.CHAT_MESSAGES_JSON] = encodeChatMessages(capped)
        }
    }

    suspend fun setVaultPin(pin: String) {
        val clean = pin.trim()
        if (clean.length < 4) return
        context.sciFiPlatformDataStore.edit { prefs ->
            prefs[Keys.VAULT_PIN_HASH] = hashPin(clean)
        }
    }

    suspend fun verifyVaultPin(pin: String): Boolean {
        val storedHash = context.sciFiPlatformDataStore.data.first()[Keys.VAULT_PIN_HASH] ?: return false
        return storedHash == hashPin(pin.trim())
    }

    suspend fun recordTradeOutcome(isWin: Boolean, nowMillis: Long = System.currentTimeMillis()): TimeLockState {
        var resultState = TimeLockState()
        context.sciFiPlatformDataStore.edit { prefs ->
            val prevWins = prefs[Keys.WIN_COUNT] ?: 0
            val prevLosses = prefs[Keys.LOSS_COUNT] ?: 0
            val prevConsecutive = prefs[Keys.CONSECUTIVE_LOSSES] ?: 0
            val prevLockedUntil = prefs[Keys.LOCKED_UNTIL_MILLIS] ?: 0L

            if (isWin) {
                prefs[Keys.WIN_COUNT] = prevWins + 1
                prefs[Keys.CONSECUTIVE_LOSSES] = 0
                resultState = TimeLockState(consecutiveLosses = 0, lockedUntilMillis = prevLockedUntil)
            } else {
                val nextConsecutive = prevConsecutive + 1
                val nextLock = if (nextConsecutive >= 3) {
                    nowMillis + TWENTY_FOUR_HOURS_MS
                } else {
                    prevLockedUntil
                }
                prefs[Keys.LOSS_COUNT] = prevLosses + 1
                prefs[Keys.CONSECUTIVE_LOSSES] = nextConsecutive
                prefs[Keys.LOCKED_UNTIL_MILLIS] = nextLock
                resultState = TimeLockState(consecutiveLosses = nextConsecutive, lockedUntilMillis = nextLock)
            }
        }
        return resultState
    }

    suspend fun resetExpiredTimeLock(nowMillis: Long = System.currentTimeMillis()) {
        context.sciFiPlatformDataStore.edit { prefs ->
            val lockedUntil = prefs[Keys.LOCKED_UNTIL_MILLIS] ?: 0L
            if (lockedUntil in 1L..nowMillis) {
                prefs[Keys.LOCKED_UNTIL_MILLIS] = 0L
                prefs[Keys.CONSECUTIVE_LOSSES] = 0
            }
        }
    }

    private fun hashPin(pin: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(("BEAST_VAULT_SALT_V1:$pin").toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun encodeProphecies(list: List<ProphecyEntry>): String {
        val arr = JSONArray()
        list.forEach { p ->
            arr.put(
                JSONObject().apply {
                    put("id", p.id)
                    put("symbol", p.symbol)
                    put("timeframeLabel", p.timeframeLabel)
                    put("direction", p.direction.name)
                    put("confidencePercent", p.confidencePercent)
                    put("entryPrice", p.entryPrice)
                    put("takeProfit", p.takeProfit)
                    put("stopLoss", p.stopLoss)
                    put("decimals", p.decimals)
                    put("timestampDisplay", p.timestampDisplay)
                    put("status", p.status.name)
                }
            )
        }
        return arr.toString()
    }

    private fun decodeProphecies(raw: String?): List<ProphecyEntry> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    add(
                        ProphecyEntry(
                            id = obj.optLong("id"),
                            symbol = obj.optString("symbol"),
                            timeframeLabel = obj.optString("timeframeLabel"),
                            direction = enumValueOr(obj.optString("direction"), SignalDirection.NEUTRAL),
                            confidencePercent = obj.optInt("confidencePercent"),
                            entryPrice = obj.optDouble("entryPrice"),
                            takeProfit = obj.optDouble("takeProfit"),
                            stopLoss = obj.optDouble("stopLoss"),
                            decimals = obj.optInt("decimals", 2),
                            timestampDisplay = obj.optString("timestampDisplay"),
                            status = enumValueOr(obj.optString("status"), ProphecyStatus.PENDING)
                        )
                    )
                }
            }
        }.getOrDefault(emptyList())
    }

    private fun encodeMonitoredTrades(list: List<MonitoredOpenTrade>): String {
        val arr = JSONArray()
        list.forEach { t ->
            arr.put(
                JSONObject().apply {
                    put("id", t.id)
                    put("symbol", t.symbol)
                    put("direction", t.direction.name)
                    put("entryPrice", t.entryPrice)
                    if (t.stopLoss != null) put("stopLoss", t.stopLoss) else put("stopLoss", JSONObject.NULL)
                    put("lotSize", t.lotSize)
                    put("isReversingAgainstUser", t.isReversingAgainstUser)
                    put("alertReasonArabic", t.alertReasonArabic)
                }
            )
        }
        return arr.toString()
    }

    private fun decodeMonitoredTrades(raw: String?): List<MonitoredOpenTrade> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val slVal = if (obj.isNull("stopLoss")) null else obj.optDouble("stopLoss")
                    add(
                        MonitoredOpenTrade(
                            id = obj.optLong("id"),
                            symbol = obj.optString("symbol"),
                            direction = enumValueOr(obj.optString("direction"), SignalDirection.BULLISH),
                            entryPrice = obj.optDouble("entryPrice"),
                            stopLoss = slVal,
                            lotSize = obj.optDouble("lotSize", 0.01),
                            isReversingAgainstUser = obj.optBoolean("isReversingAgainstUser", false),
                            alertReasonArabic = obj.optString("alertReasonArabic")
                        )
                    )
                }
            }
        }.getOrDefault(emptyList())
    }

    private fun encodeVaultEntries(list: List<VaultEntry>): String {
        val arr = JSONArray()
        list.forEach { v ->
            arr.put(
                JSONObject().apply {
                    put("id", v.id)
                    put("title", v.title)
                    put("symbol", v.symbol)
                    put("direction", v.direction.name)
                    put("entryPrice", v.entryPrice)
                    put("exitPrice", v.exitPrice)
                    put("profitUsd", v.profitUsd)
                    put("note", v.note)
                    put("savedDateLabel", v.savedDateLabel)
                }
            )
        }
        return arr.toString()
    }

    private fun decodeVaultEntries(raw: String?): List<VaultEntry> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    add(
                        VaultEntry(
                            id = obj.optLong("id"),
                            title = obj.optString("title"),
                            symbol = obj.optString("symbol"),
                            direction = enumValueOr(obj.optString("direction"), SignalDirection.BULLISH),
                            entryPrice = obj.optDouble("entryPrice"),
                            exitPrice = obj.optDouble("exitPrice"),
                            profitUsd = obj.optDouble("profitUsd"),
                            note = obj.optString("note"),
                            savedDateLabel = obj.optString("savedDateLabel")
                        )
                    )
                }
            }
        }.getOrDefault(emptyList())
    }

    private fun encodeKineticPatterns(list: List<KineticPatternRecord>): String {
        val arr = JSONArray()
        list.forEach { r ->
            val vecArr = JSONArray()
            r.signatureVector.forEach { vecArr.put(it) }
            arr.put(
                JSONObject().apply {
                    put("id", r.id)
                    put("symbol", r.symbol)
                    put("timeframeLabel", r.timeframeLabel)
                    put("dateLabel", r.dateLabel)
                    put("signatureVector", vecArr)
                    put("pipMove", r.pipMove)
                    put("isBullishMove", r.isBullishMove)
                }
            )
        }
        return arr.toString()
    }

    private fun decodeKineticPatterns(raw: String?): List<KineticPatternRecord> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val vecJson = obj.optJSONArray("signatureVector") ?: JSONArray()
                    val vec = buildList {
                        for (j in 0 until vecJson.length()) {
                            add(vecJson.optDouble(j, 0.0))
                        }
                    }
                    add(
                        KineticPatternRecord(
                            id = obj.optString("id"),
                            symbol = obj.optString("symbol"),
                            timeframeLabel = obj.optString("timeframeLabel"),
                            dateLabel = obj.optString("dateLabel"),
                            signatureVector = vec,
                            pipMove = obj.optInt("pipMove", 0),
                            isBullishMove = obj.optBoolean("isBullishMove", true)
                        )
                    )
                }
            }
        }.getOrDefault(emptyList())
    }

    private fun encodeChatMessages(list: List<InternalChatMessage>): String {
        val arr = JSONArray()
        list.takeLast(MAX_CHAT_HISTORY).forEach { m ->
            arr.put(
                JSONObject().apply {
                    put("id", m.id)
                    put("isUser", m.isUser)
                    put("text", m.text)
                    put("timestampDisplay", m.timestampDisplay)
                    if (m.symbol != null) put("symbol", m.symbol)
                    if (m.timeframeLabel != null) put("timeframeLabel", m.timeframeLabel)
                    if (m.signalDirection != null) put("signalDirection", m.signalDirection.name)
                    if (m.confidencePercent != null) put("confidencePercent", m.confidencePercent)
                    if (m.entryPrice != null) put("entryPrice", m.entryPrice)
                    if (m.stopLoss != null) put("stopLoss", m.stopLoss)
                    if (m.takeProfit != null) put("takeProfit", m.takeProfit)
                    if (m.safetyPassedCount != null) put("safetyPassedCount", m.safetyPassedCount)
                    if (m.reasonText != null) put("reasonText", m.reasonText)
                }
            )
        }
        return arr.toString()
    }

    private fun decodeChatMessages(raw: String?): List<InternalChatMessage> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val dirRaw = obj.optString("signalDirection", "")
                    val dir = if (dirRaw.isNotBlank()) enumValueOr(dirRaw, SignalDirection.NEUTRAL) else null
                    add(
                        InternalChatMessage(
                            id = obj.optLong("id"),
                            isUser = obj.optBoolean("isUser", false),
                            text = obj.optString("text"),
                            timestampDisplay = obj.optString("timestampDisplay"),
                            symbol = obj.optString("symbol", "").ifBlank { null },
                            timeframeLabel = obj.optString("timeframeLabel", "").ifBlank { null },
                            signalDirection = dir,
                            confidencePercent = if (obj.has("confidencePercent")) obj.optInt("confidencePercent") else null,
                            entryPrice = obj.optString("entryPrice", "").ifBlank { null },
                            stopLoss = obj.optString("stopLoss", "").ifBlank { null },
                            takeProfit = obj.optString("takeProfit", "").ifBlank { null },
                            safetyPassedCount = if (obj.has("safetyPassedCount")) obj.optInt("safetyPassedCount") else null,
                            reasonText = obj.optString("reasonText", "").ifBlank { null }
                        )
                    )
                }
            }.takeLast(MAX_CHAT_HISTORY)
        }.getOrDefault(emptyList())
    }

    private inline fun <reified T : Enum<T>> enumValueOr(name: String, fallback: T): T {
        return runCatching { enumValueOf<T>(name) }.getOrDefault(fallback)
    }

    companion object {
        const val TWENTY_FOUR_HOURS_MS = 24L * 60L * 60L * 1000L
        const val MAX_CHAT_HISTORY = 10
    }
}
