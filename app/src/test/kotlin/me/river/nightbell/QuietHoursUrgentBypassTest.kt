package me.river.nightbell

import me.river.nightbell.data.NightbellSnapshot
import me.river.nightbell.data.NightbellStore
import me.river.nightbell.data.transfer.NightbellBackup
import me.river.nightbell.data.transfer.toImportableSnapshot
import me.river.nightbell.domain.AlertPolicy
import me.river.nightbell.domain.GlobalSettings
import me.river.nightbell.domain.Monitor
import me.river.nightbell.domain.UrgentAlerts
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class QuietHoursUrgentBypassTest {

    private fun minute(hour: Int, min: Int) = hour * 60 + min

    @Test
    fun `urgent breaks through quiet hours by default`() {
        val policy = AlertPolicy(
            quietHoursEnabled = true,
            quietStartMinute = 22 * 60,
            quietEndMinute = 7 * 60,
            criticalBypassesQuiet = false,
        )
        assertTrue(policy.urgentBypassesQuiet)
        assertFalse(UrgentAlerts.quietHoursBlock(policy, minute(23, 30)))
        assertFalse(UrgentAlerts.quietHoursBlock(policy, minute(3, 0)))
    }

    @Test
    fun `urgent is blocked overnight when urgent bypass is switched off`() {
        val policy = AlertPolicy(
            quietHoursEnabled = true,
            quietStartMinute = 22 * 60,
            quietEndMinute = 7 * 60,
            urgentBypassesQuiet = false,
        )
        assertTrue(UrgentAlerts.quietHoursBlock(policy, minute(23, 30)))
        assertTrue(UrgentAlerts.quietHoursBlock(policy, minute(3, 0)))
        assertFalse(UrgentAlerts.quietHoursBlock(policy, minute(7, 0)))
        assertFalse(UrgentAlerts.quietHoursBlock(policy, minute(12, 0)))
    }

    @Test
    fun `quiet hours off never blocks urgent even when bypass is false`() {
        val policy = AlertPolicy(
            quietHoursEnabled = false,
            quietStartMinute = 22 * 60,
            quietEndMinute = 7 * 60,
            urgentBypassesQuiet = false,
        )
        assertFalse(UrgentAlerts.quietHoursBlock(policy, minute(3, 0)))
    }

    @Test
    fun `schema 1 migration preserves full silence for users who had quiet hours on without bypass`() {
        val silentMonitor = Monitor(
            id = "m1",
            name = "Silent lab",
            useGlobalAlerts = false,
            alert = AlertPolicy(quietHoursEnabled = true, criticalBypassesQuiet = false),
        )
        val bypassMonitor = Monitor(
            id = "m2",
            name = "Bypass lab",
            useGlobalAlerts = false,
            alert = AlertPolicy(quietHoursEnabled = true, criticalBypassesQuiet = true),
        )
        val quietOffMonitor = Monitor(
            id = "m3",
            name = "No quiet hours",
            useGlobalAlerts = false,
            alert = AlertPolicy(quietHoursEnabled = false, criticalBypassesQuiet = false),
        )
        val v1 = NightbellSnapshot(
            schema = 1,
            monitors = listOf(silentMonitor, bypassMonitor, quietOffMonitor),
            settings = GlobalSettings(
                defaultAlert = AlertPolicy(quietHoursEnabled = true, criticalBypassesQuiet = false),
            ),
        )

        val migrated = NightbellStore.migrateSnapshot(v1)
        assertEquals(NightbellSnapshot.SCHEMA_VERSION, migrated.schema)
        assertFalse(migrated.settings.defaultAlert.urgentBypassesQuiet)
        assertFalse(migrated.monitors[0].alert.urgentBypassesQuiet)
        assertTrue(migrated.monitors[1].alert.urgentBypassesQuiet)
        assertTrue(migrated.monitors[2].alert.urgentBypassesQuiet)

        // Running migration again on schema 2 must leave a user's opt-in untouched.
        val optedIn = migrated.copy(
            settings = migrated.settings.copy(
                defaultAlert = migrated.settings.defaultAlert.copy(urgentBypassesQuiet = true),
            ),
        )
        val secondPass = NightbellStore.migrateSnapshot(optedIn)
        assertTrue(secondPass.settings.defaultAlert.urgentBypassesQuiet)
    }

    @Test
    fun `importing a schema 1 backup runs the same quiet hours migration`() {
        val v1 = NightbellSnapshot(
            schema = 1,
            monitors = listOf(
                Monitor(
                    id = "m1",
                    useGlobalAlerts = false,
                    alert = AlertPolicy(quietHoursEnabled = true, criticalBypassesQuiet = false),
                ),
            ),
            settings = GlobalSettings(
                defaultAlert = AlertPolicy(quietHoursEnabled = true, criticalBypassesQuiet = false),
            ),
        )
        val imported = NightbellBackup(snapshot = v1).toImportableSnapshot()
        assertEquals(NightbellSnapshot.SCHEMA_VERSION, imported.schema)
        assertFalse(imported.settings.defaultAlert.urgentBypassesQuiet)
        assertFalse(imported.monitors.single().alert.urgentBypassesQuiet)
    }
}
