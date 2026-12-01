package me.river.nightbell

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import kotlinx.coroutines.launch
import me.river.nightbell.data.Nightbell
import me.river.nightbell.data.alerts.UrgentAlarm
import me.river.nightbell.domain.ThemeChoice
import me.river.nightbell.ui.theme.NightbellTheme
import me.river.nightbell.ui.urgent.UrgentAlertScreen
import me.river.nightbell.ui.urgent.UrgentAlertUi
import me.river.nightbell.ui.urgent.UrgentAlertVariant

/**
 * The full-screen-intent target for an URGENT page.
 *
 * This is **not** the primary surface: the heads-up notification is. Android
 * only hands a full-screen intent the screen while the device is locked or the
 * screen is off; unlocked, the system shows the heads-up and this activity is
 * never started. It exists for two reasons:
 *
 *  1. `CallStyle` is demoted to an ordinary notification unless the notification
 *     is tied to a foreground service **or** carries a full-screen intent.
 *  2. A page that arrives while the phone is face-down on a nightstand should
 *     wake the screen, which is the one thing a heads-up cannot do.
 *
 * Also launched directly in preview mode (`EXTRA_PREVIEW`) so a new user can
 * see and hear the real 3am alarm without waiting for an outage. Preview owns
 * its own [UrgentAlarm] instance so it never collides with a real outage.
 *
 * [showWhenLocked]/[turnScreenOn] are set in code as well as in the manifest so
 * the behaviour is not silently lost if the manifest entry is edited.
 */
class UrgentAlertActivity : ComponentActivity() {

    private var previewAlarm: UrgentAlarm? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }

        val isPreview = intent?.getBooleanExtra(EXTRA_PREVIEW, false) ?: false
        val playPreviewSound = intent?.getBooleanExtra(EXTRA_PLAY_SOUND, true) ?: true
        val monitorId = intent?.getStringExtra(EXTRA_MONITOR_ID).orEmpty()
        val ui = UrgentAlertUi(
            monitorName = intent?.getStringExtra(EXTRA_MONITOR_NAME).orEmpty()
                .ifBlank { "A monitor" },
            url = intent?.getStringExtra(EXTRA_URL).orEmpty(),
            headline = intent?.getStringExtra(EXTRA_HEADLINE).orEmpty()
                .ifBlank { "Not responding" },
            statusCode = intent?.getIntExtra(EXTRA_STATUS_CODE, 0) ?: 0,
            lastLatencyMs = intent?.getLongExtra(EXTRA_LATENCY_MS, 0L) ?: 0L,
            downForMs = intent?.getLongExtra(EXTRA_DOWN_FOR_MS, 0L) ?: 0L,
            failedChecks = intent?.getIntExtra(EXTRA_FAILED_CHECKS, 1) ?: 1,
            reminderNumber = intent?.getIntExtra(EXTRA_REMINDER, 0) ?: 0,
            repeatMinutes = intent?.getIntExtra(EXTRA_REPEAT_MINUTES, 5) ?: 5,
        )

        if (isPreview && playPreviewSound) {
            val settings = Nightbell.install(applicationContext).store.snapshot.value.settings
            previewAlarm = UrgentAlarm(applicationContext).also { alarm ->
                alarm.start(
                    style = settings.defaultAlert.vibrationStyle,
                    vibrate = settings.defaultAlert.vibrate,
                    respectRinger = settings.urgentRespectsRingerMode,
                )
            }
        }

        setContent {
            // Pinned to dark on purpose, ignoring the user's theme choice. This
            // is a full-bleed red emergency surface that appears over a lock
            // screen at 3am; it has one appearance so it is recognised instantly,
            // and a light variant of it would be a different thing entirely.
            NightbellTheme(motionIntensity = 1f, theme = ThemeChoice.DARK) {
                UrgentAlertScreen(
                    variant = UrgentAlertVariant.BRIEF,
                    ui = ui,
                    preview = isPreview,
                    onAcknowledge = {
                        if (isPreview) {
                            stopPreviewAlarm()
                        } else {
                            val graph = Nightbell.install(applicationContext)
                            graph.appScope.launch { graph.engine.acknowledgeUrgent(monitorId) }
                        }
                        finish()
                    },
                    onOpen = {
                        if (isPreview) {
                            stopPreviewAlarm()
                            finish()
                            return@UrgentAlertScreen
                        }
                        startActivity(
                            Intent(this, MainActivity::class.java).apply {
                                action = Intent.ACTION_VIEW
                                flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or
                                    Intent.FLAG_ACTIVITY_SINGLE_TOP
                                if (monitorId.isNotBlank()) {
                                    putExtra(MainActivity.EXTRA_MONITOR_ID, monitorId)
                                }
                            },
                        )
                        finish()
                    },
                    onRecheck = {
                        if (!isPreview) {
                            val graph = Nightbell.install(applicationContext)
                            graph.appScope.launch { graph.engine.run(monitorId) }
                        } else {
                            stopPreviewAlarm()
                        }
                        finish()
                    },
                    modifier = Modifier.fillMaxSize(),
                )
            }
        }
    }

    override fun onStop() {
        super.onStop()
        stopPreviewAlarm()
    }

    override fun onDestroy() {
        stopPreviewAlarm()
        super.onDestroy()
    }

    private fun stopPreviewAlarm() {
        previewAlarm?.stop()
        previewAlarm = null
    }

    companion object {
        const val EXTRA_MONITOR_ID = "monitor_id"
        const val EXTRA_MONITOR_NAME = "monitor_name"
        const val EXTRA_URL = "url"
        const val EXTRA_HEADLINE = "headline"
        const val EXTRA_DOWN_FOR_MS = "down_for_ms"
        const val EXTRA_FAILED_CHECKS = "failed_checks"
        const val EXTRA_REMINDER = "reminder"
        const val EXTRA_REPEAT_MINUTES = "repeat_minutes"
        const val EXTRA_STATUS_CODE = "status_code"
        const val EXTRA_LATENCY_MS = "latency_ms"
        const val EXTRA_PREVIEW = "preview"
        const val EXTRA_PLAY_SOUND = "play_sound"

        fun previewIntent(context: Context, playSound: Boolean = true): Intent =
            Intent(context, UrgentAlertActivity::class.java).apply {
                putExtra(EXTRA_PREVIEW, true)
                putExtra(EXTRA_PLAY_SOUND, playSound)
                putExtra(EXTRA_MONITOR_NAME, "Test alarm")
                putExtra(EXTRA_HEADLINE, "This is how urgent outages wake you")
                putExtra(EXTRA_URL, "Preview only. No monitor is down.")
                putExtra(EXTRA_DOWN_FOR_MS, 120_000L)
                putExtra(EXTRA_FAILED_CHECKS, 3)
                putExtra(EXTRA_STATUS_CODE, 503)
                putExtra(EXTRA_LATENCY_MS, 0L)
                putExtra(EXTRA_REPEAT_MINUTES, 5)
            }
    }
}
