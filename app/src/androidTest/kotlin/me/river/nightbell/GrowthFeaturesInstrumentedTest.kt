package me.river.nightbell

import android.Manifest
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.lifecycle.Lifecycle
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.rule.GrantPermissionRule
import kotlinx.coroutines.runBlocking
import me.river.nightbell.NightbellTestSupport.appContext
import me.river.nightbell.NightbellTestSupport.captureScreenshot
import me.river.nightbell.NightbellTestSupport.resetApp
import me.river.nightbell.NightbellTestSupport.resetAppAtPagerSetup
import me.river.nightbell.data.Nightbell
import me.river.nightbell.domain.AlertPolicy
import me.river.nightbell.domain.GlobalSettings
import me.river.nightbell.domain.Monitor
import me.river.nightbell.domain.StatusExpectation
import me.river.nightbell.domain.StatusMode
import me.river.nightbell.ui.permissions.TAG_TEST_ALARM
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/**
 * End-to-end device checks for the growth and quiet-hours release features:
 * the 1-tap 3am alarm preview, the new Uptime Kuma / Alertmanager / Pi-hole
 * templates, and the quiet-hours urgent bypass toggle and engine behaviour.
 */
@RunWith(AndroidJUnit4::class)
class GrowthFeaturesInstrumentedTest {

    @get:Rule
    val composeRule = createEmptyComposeRule()

    @get:Rule
    val permissions: GrantPermissionRule = GrantPermissionRule.grant(Manifest.permission.POST_NOTIFICATIONS)

    private var mainScenario: ActivityScenario<MainActivity>? = null
    private var urgentScenario: ActivityScenario<UrgentAlertActivity>? = null

    @After
    fun tearDown() {
        urgentScenario?.close()
        urgentScenario = null
        mainScenario?.close()
        mainScenario = null
        resetApp()
    }

    private fun launchMain() {
        mainScenario?.close()
        mainScenario = ActivityScenario.launch(MainActivity::class.java)
        composeRule.waitForIdle()
    }

    @Test
    fun emptyDashboardShowsAlarmPreviewAndGuideTemplates() {
        resetApp()
        launchMain()

        composeRule.onNodeWithText("Watch something").assertIsDisplayed()
        composeRule.onNodeWithTag("empty-test-alarm").assertIsDisplayed()
        composeRule.captureScreenshot("growth-01-empty-dashboard")

        composeRule.onNodeWithTag("dashboard-list")
            .performScrollToNode(hasTestTag("template-pihole-dns"))
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("template-uptime-kuma").assertIsDisplayed()
        composeRule.onNodeWithTag("template-alertmanager").assertIsDisplayed()
        composeRule.onNodeWithTag("template-pihole-dns").assertIsDisplayed()
        composeRule.captureScreenshot("growth-02-guide-templates")
    }

    @Test
    fun uptimeKumaTemplateOpensPrometheusMetricsDraft() {
        resetApp()
        launchMain()

        composeRule.onNodeWithTag("dashboard-list")
            .performScrollToNode(hasTestTag("template-uptime-kuma"))
        composeRule.onNodeWithTag("template-uptime-kuma").performClick()
        composeRule.waitForIdle()

        composeRule.onNodeWithText("Metrics URL", substring = true, ignoreCase = true).assertIsDisplayed()
        composeRule.captureScreenshot("growth-03-template-uptime-kuma")
    }

    @Test
    fun alertmanagerTemplateOpensAlertmanagerDraft() {
        resetApp()
        launchMain()

        composeRule.onNodeWithTag("dashboard-list")
            .performScrollToNode(hasTestTag("template-alertmanager"))
        composeRule.onNodeWithTag("template-alertmanager").performClick()
        composeRule.waitForIdle()

        composeRule.onNodeWithText("Alertmanager URL", substring = true, ignoreCase = true).assertIsDisplayed()
        composeRule.captureScreenshot("growth-04-template-alertmanager")
    }

    @Test
    fun piholeTemplateOpensUdpDnsDraftOnPort53() {
        resetApp()
        launchMain()

        composeRule.onNodeWithTag("dashboard-list")
            .performScrollToNode(hasTestTag("template-pihole-dns"))
        composeRule.onNodeWithTag("template-pihole-dns").performClick()
        composeRule.waitForIdle()

        composeRule.onNodeWithTag("network-host").assertIsDisplayed()
        composeRule.onNode(hasSetTextAction() and hasText("53")).assertIsDisplayed()
        composeRule.captureScreenshot("growth-05-template-pihole")
    }

    @Test
    fun urgentAlarmPreviewRendersAndAcknowledgesCleanly() {
        resetApp()
        urgentScenario = ActivityScenario.launch(
            UrgentAlertActivity.previewIntent(appContext, playSound = false),
        )
        composeRule.waitForIdle()

        composeRule.onNodeWithText("Test alarm").assertIsDisplayed()
        composeRule.onNodeWithText("This is how urgent outages wake you").assertIsDisplayed()
        composeRule.onNodeWithText("Preview only. Tap Acknowledge to silence it.").assertIsDisplayed()
        assertTrue(composeRule.onAllNodesWithText("Re-check now").fetchSemanticsNodes().isEmpty())
        composeRule.captureScreenshot("growth-06-alarm-preview")

        composeRule.onNodeWithTag("urgent-acknowledge").performClick()
        composeRule.waitForIdle()
        NightbellTestSupport.awaitTrue(description = "preview activity finishes on acknowledge") {
            urgentScenario?.state == Lifecycle.State.DESTROYED
        }
    }

    @Test
    fun pagerSetupShowsTestAlarmWhenNotificationsGranted() {
        resetAppAtPagerSetup()
        launchMain()

        composeRule.onNodeWithTag(TAG_TEST_ALARM).performScrollTo().assertIsDisplayed()
        composeRule.captureScreenshot("growth-07-pager-setup-test-alarm")
    }

    @Test
    fun quietHoursUrgentBypassToggleAndEngineBehaviour() = runBlocking {
        // Cover the entire 24h clock so the check is inside quiet hours regardless of wall time.
        val alwaysQuiet = AlertPolicy(
            cooldownMinutes = 0,
            quietHoursEnabled = true,
            quietStartMinute = 0,
            quietEndMinute = 23 * 60 + 59,
            criticalBypassesQuiet = false,
            urgentBypassesQuiet = true,
        )
        resetApp(
            GlobalSettings(
                motionIntensity = 0f,
                masterAlertsEnabled = true,
                defaultLatencySloMs = 0,
                defaultAlert = alwaysQuiet,
            ),
        )
        val graph = Nightbell.install(appContext)
        val server = TinyHttpServer { TinyHttpServer.Response(code = 500, body = "err") }
        try {
            graph.store.upsert(
                Monitor(
                    id = "qh-urgent",
                    name = "Quiet Hours Urgent",
                    url = server.url("/health"),
                    status = StatusExpectation(mode = StatusMode.EXACT, code = 200),
                    intervalMinutes = 15,
                    timeoutSeconds = 10,
                    urgent = true,
                    useGlobalAlerts = true,
                ),
            )

            // Default urgentBypassesQuiet = true: urgent still wakes during quiet hours.
            graph.engine.run("qh-urgent")
            val activeState = graph.store.currentSnapshot().runtimes["qh-urgent"]!!
            assertTrue("urgent must break through quiet hours by default", activeState.urgentState.nagging)

            // Opt out: urgent stays silent during quiet hours.
            graph.store.updateSettings {
                it.copy(defaultAlert = it.defaultAlert.copy(urgentBypassesQuiet = false))
            }
            graph.engine.run("qh-urgent")
            val mutedState = graph.store.currentSnapshot().runtimes["qh-urgent"]!!
            assertFalse("urgent must stay silent when urgentBypassesQuiet is false", mutedState.urgentState.nagging)
        } finally {
            server.close()
        }

        // Verify the toggle in Settings -> Alerts -> Quiet hours.
        resetApp(
            GlobalSettings(
                motionIntensity = 0f,
                defaultAlert = alwaysQuiet.copy(quietStartMinute = 22 * 60, quietEndMinute = 7 * 60),
            ),
        )
        launchMain()
        composeRule.onNodeWithContentDescription("Settings").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithTag("settings-list")
            .performScrollToNode(hasTestTag("policy-urgent-bypasses-quiet"))
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Still wake for urgent monitors").assertIsDisplayed()
        composeRule.captureScreenshot("growth-08-quiet-hours-settings")
    }
}
