package com.example.data.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.speech.tts.TextToSpeech
import java.util.Locale
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.PI
import kotlin.math.sin

/**
 * Unified Arabic Text-to-Speech Voice Assistant and low-frequency cinematic ambient hum
 * synthesizer for the AI Command Center and Subconscious Market Sentiment AI.
 */
class CommandCenterAudioEngine(context: Context) {

    private val appContext = context.applicationContext

    @Volatile
    private var tts: TextToSpeech? = null

    @Volatile
    private var ttsReady = false

    @Volatile
    private var pendingSpeech: String? = null

    private val muted = AtomicBoolean(false)
    private val humRunning = AtomicBoolean(false)
    private var humThread: Thread? = null

    val isMuted: Boolean
        get() = muted.get()

    fun setMuted(isMuted: Boolean) {
        muted.set(isMuted)
        if (isMuted) {
            stopAmbientHum()
            runCatching { tts?.stop() }
        }
    }

    fun speakArabic(text: String) {
        if (muted.get() || text.isBlank()) return
        ensureTtsInitialized()
        if (ttsReady) {
            runCatching {
                tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ai_cmd_${System.currentTimeMillis()}")
            }
        } else {
            pendingSpeech = text
        }
    }

    fun startAmbientHum() {
        if (muted.get() || humRunning.get()) return
        if (!humRunning.compareAndSet(false, true)) return

        val thread = Thread {
            val sampleRate = 22050
            val minBuffer = runCatching {
                AudioTrack.getMinBufferSize(
                    sampleRate,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT
                )
            }.getOrElse { -1 }

            if (minBuffer <= 0) {
                humRunning.set(false)
                return@Thread
            }

            val bufferSamples = (minBuffer / 2).coerceAtLeast(1024)
            var track: AudioTrack? = null
            try {
                track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(bufferSamples * 2)
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .build()

                if (track.state != AudioTrack.STATE_INITIALIZED) {
                    humRunning.set(false)
                    runCatching { track.release() }
                    return@Thread
                }

                track.play()
                val pcm = ShortArray(bufferSamples)
                var sampleIndex = 0L
                val twoPi = 2.0 * PI

                while (humRunning.get() && !muted.get()) {
                    for (i in pcm.indices) {
                        val t = sampleIndex.toDouble() / sampleRate
                        // Soft fade-in over initial 0.5 seconds
                        val fadeIn = (t / 0.5).coerceIn(0.0, 1.0)
                        // Subtle breathing LFO (0.22 Hz)
                        val lfo = 0.72 + 0.28 * sin(twoPi * 0.22 * t)
                        // Deep cinematic 64 Hz fundamental + 96 Hz fifth + 128 Hz octave
                        val wave = (0.62 * sin(twoPi * 64.0 * t)) +
                            (0.24 * sin(twoPi * 96.0 * t)) +
                            (0.14 * sin(twoPi * 128.0 * t))
                        val sample = (wave * lfo * fadeIn * 0.045 * Short.MAX_VALUE).toInt()
                            .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
                        pcm[i] = sample.toShort()
                        sampleIndex++
                    }
                    val written = track.write(pcm, 0, pcm.size)
                    if (written < 0) break
                }
            } catch (_: Throwable) {
                // Gracefully ignore audio hardware unavailability
            } finally {
                humRunning.set(false)
                runCatching {
                    track?.pause()
                    track?.flush()
                    track?.stop()
                    track?.release()
                }
            }
        }.apply {
            name = "CommandCenterHumThread"
            isDaemon = true
        }
        humThread = thread
        thread.start()
    }

    fun stopAmbientHum() {
        humRunning.set(false)
        humThread = null
    }

    fun release() {
        stopAmbientHum()
        runCatching {
            tts?.stop()
            tts?.shutdown()
        }
        tts = null
        ttsReady = false
    }

    private fun ensureTtsInitialized() {
        if (tts != null) return
        synchronized(this) {
            if (tts != null) return
            runCatching {
                tts = TextToSpeech(appContext) { status ->
                    if (status == TextToSpeech.SUCCESS) {
                        val arLocale = Locale.forLanguageTag("ar")
                        val langResult = tts?.setLanguage(arLocale) ?: TextToSpeech.LANG_NOT_SUPPORTED
                        if (langResult == TextToSpeech.LANG_MISSING_DATA ||
                            langResult == TextToSpeech.LANG_NOT_SUPPORTED
                        ) {
                            tts?.language = Locale.getDefault()
                        }
                        tts?.setSpeechRate(0.98f)
                        tts?.setPitch(0.92f)
                        ttsReady = true
                        val pending = pendingSpeech
                        pendingSpeech = null
                        if (!pending.isNullOrBlank() && !muted.get()) {
                            runCatching {
                                tts?.speak(
                                    pending,
                                    TextToSpeech.QUEUE_FLUSH,
                                    null,
                                    "ai_cmd_pending"
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
