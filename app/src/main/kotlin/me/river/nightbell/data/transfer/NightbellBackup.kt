package me.river.nightbell.data.transfer

import me.river.nightbell.data.NightbellSnapshot
import me.river.nightbell.domain.BrowserState
import me.river.nightbell.domain.Health
import me.river.nightbell.domain.HealthState
import me.river.nightbell.domain.MonitorRuntime
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

/**
 * The whole store as one portable JSON document, so a user can carry their
 * monitors between two installs of Nightbell.
 *
 * This was written for 2.0.0's `applicationId` change, which on Android is not a
 * rename. The identifier *is* the app: it names `/data/data/<id>/` and it is what
 * the installer matches to decide "update" against "new app". 2.0.0 therefore
 * installed **alongside** the older build, with its own empty data directory, and
 * no key, manifest or Gradle setting changes that. One app cannot read another's
 * files either, so the only path that carried a fleet across was one the user
 * drove by hand: export from the old install, import into the new one.
 *
 * That migration is done, and this stays as an ordinary feature — moving to a new
 * phone, or keeping a copy before a risky edit.
 *
 * The format is the store's own [NightbellSnapshot] inside a thin envelope rather
 * than a bespoke schema. That is deliberate — `NightbellSnapshot` already decodes
 * with `ignoreUnknownKeys` and has a default for everything added since 1.0.0,
 * so a file written here imports into a later build for free, and an export
 * cannot drift away from what the app actually stores.
 */
@Serializable
data class NightbellBackup(
    /** Bumped only for a change this build could not read. See [BackupCodec.decode]. */
    val format: Int = FORMAT_VERSION,
    /**
     * The `applicationId` that wrote the file.
     *
     * Recorded for the human opening it in a text editor and for support: after
     * the rename there will be files from two different package names in
     * circulation, and "which app made this" stops being obvious.
     */
    val app: String = "",
    val versionName: String = "",
    val versionCode: Int = 0,
    val exportedAt: Long = 0L,
    /**
     * Redundant with `snapshot.monitors.size`, and worth the duplication: it lets
     * a human reading the file, or a future importer that cannot decode the
     * snapshot, still say how much is in it.
     */
    val monitorCount: Int = 0,
    val snapshot: NightbellSnapshot = NightbellSnapshot(),
) {
    companion object {
        const val FORMAT_VERSION = 1
    }
}

/** Why an import did not happen, in words that can go straight into a toast. */
sealed interface BackupError {
    val message: String

    /** Not JSON, or not JSON shaped like a backup. */
    data object Unreadable : BackupError {
        override val message: String = "That file isn't a Nightbell backup"
    }

    /** Written by a build that knows a format this one does not. */
    data class TooNew(val format: Int) : BackupError {
        override val message: String =
            "That backup was written by a newer version of Nightbell (format $format)"
    }

    /** Readable, valid, and contains nothing to import. */
    data object Empty : BackupError {
        override val message: String = "That backup has no monitors in it"
    }
}

/**
 * Reads and writes [NightbellBackup] documents.
 *
 * Pure and free of Android, so the format is covered by JVM tests rather than by
 * an instrumented one.
 */
object BackupCodec {

    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        prettyPrint = true
    }

    /** Strict on the way in: a half-decoded backup is worse than a rejected one. */
    private val strict = Json { ignoreUnknownKeys = true }

    /**
     * @param includeSecrets write the GitHub token into the file as well.
     *
     * Off by default, and the default is the whole point. An export is a file the
     * user then moves somewhere: a cloud provider, a chat with themselves, a
     * download folder that another app can read. A bearer credential riding along
     * inside it is a leak nobody agreed to, and one that survives every later copy
     * of the file. On is a deliberate answer to a warning, for someone moving to a
     * new phone who would rather not re-issue the token.
     */
    fun encode(
        snapshot: NightbellSnapshot,
        applicationId: String,
        versionName: String,
        versionCode: Int,
        nowMs: Long,
        includeSecrets: Boolean = false,
    ): String = json.encodeToString(
        NightbellBackup(
            app = applicationId,
            versionName = versionName,
            versionCode = versionCode,
            exportedAt = nowMs,
            monitorCount = snapshot.monitors.size,
            snapshot = if (includeSecrets) snapshot else snapshot.withoutSecrets(),
        ),
    )


    /**
     * Parses a backup, or says why it could not.
     *
     * A newer `format` is refused rather than best-efforted. The envelope is
     * versioned precisely so that a future change which *cannot* be read by this
     * build has a way to say so, and silently importing a file whose meaning has
     * changed would defeat the point of having the field at all.
     */
    fun decode(raw: String): Result<NightbellBackup> {
        val backup = runCatching { strict.decodeFromString<NightbellBackup>(raw) }
            .getOrElse { return Result.failure(BackupFailure(BackupError.Unreadable)) }
        if (backup.format > NightbellBackup.FORMAT_VERSION) {
            return Result.failure(BackupFailure(BackupError.TooNew(backup.format)))
        }
        // A file that parses but carries nothing is far more likely to be some
        // other app's JSON than an empty fleet somebody meant to move.
        if (backup.snapshot.monitors.isEmpty()) {
            return Result.failure(BackupFailure(BackupError.Empty))
        }
        return Result.success(backup)
    }

    /** Carries a [BackupError] out through [Result]. */
    class BackupFailure(val error: BackupError) : Exception(error.message)
}

/**
 * The snapshot with every stored credential removed.
 *
 * Top level so a test can state the rule directly rather than by inspecting a
 * serialised blob, and so anything else that ever writes the store out has one
 * obvious thing to call.
 *
 * A page monitor's captured browser session counts. It is whatever a site
 * accepts as proof this browser has been through its gate before, which for a
 * logged-in site is the login, so it leaves on the same terms as the GitHub
 * token. The monitor survives the export; the session does not, and re-opening
 * the live preview once is what puts it back.
 */
fun NightbellSnapshot.withoutSecrets(): NightbellSnapshot =
    copy(
        settings = settings.copy(
            githubToken = "",
            // A webhook address is the permission to post into that channel, so
            // it leaves with the token. The target itself survives, named and
            // configured, and its row says the address needs pasting again.
            webhooks = settings.webhooks.map { target ->
                target.copy(
                    url = "",
                    signingSecret = "",
                    headers = target.headers.map { it.copy(value = "") },
                )
            },
        ),
        monitors = monitors.map {
            it.copy(
                browserState = BrowserState(),
                // The password only. The username is not a credential on its own
                // and keeping it means the export still says which account this
                // monitor signs in as, so restoring it is one field to retype
                // rather than a puzzle about who it was.
                prometheus = it.prometheus.copy(password = ""),
            )
        },
    )

/**
 * The snapshot as it should land in a fresh install.
 *
 * Monitors, settings, mute windows and observed history carry over verbatim.
 * What does not carry over is every field that is *bookkeeping about
 * notifications already posted*, because none of it is true here: the shade is
 * empty, no outage has been announced on this install, and nothing has been
 * acknowledged on it.
 *
 * That is not tidiness, it is the same pair of traps [
 * me.river.nightbell.domain.LegacyCrashRepair] exists to undo. The down
 * track is transition-driven, so an imported `alerting = true` suppresses the
 * first genuine down alert for the whole outage; and `urgentAcknowledged`
 * silences the urgent track until a *successful* check, which never arrives
 * while a site is actually down.
 *
 * Health resets to UNKNOWN rather than to whatever the old device last saw —
 * nothing has been checked here, and UP would be a claim this install cannot
 * support. `lastCheckedAt` goes with it so every monitor reads as due
 * immediately and the import is followed by a real pass instead of a screen of
 * stale verdicts. The last-check verdict fields are cleared for the same reason:
 * with health UNKNOWN they would be a message with nothing behind it.
 *
 * Three things are dropped on import rather than reset. `checkerStreak` is
 * evidence about a checker process that no longer exists, and the latency
 * `reference` window and the `reach` times are measurements of one device's
 * connection; none of them says anything about the user's monitors, which is all
 * a backup is for. An export still carries them, as it always carried the
 * window, and they are ignored on the way in.
 */
fun NightbellBackup.toImportableSnapshot(): NightbellSnapshot {
    val monitors = snapshot.monitors.map { monitor ->
        val base = monitor.migrated
        val alert = base.alert.migrateQuietHours(snapshot.schema)
        if (alert == base.alert) base else base.copy(alert = alert)
    }
    val paused = monitors.filterNot { it.enabled }.map { it.id }.toSet()
    val runtimes = snapshot.runtimes
        // A runtime with no monitor is unreachable weight; the old install may
        // have had one if the file was written mid-delete.
        .filterKeys { id -> monitors.any { it.id == id } }
        .mapValues { (id, runtime) -> runtime.forFreshInstall(id in paused) }
    return NightbellSnapshot(
        monitors = monitors,
        runtimes = runtimes,
        // Two settings do not travel, and both for the same reason: they are
        // decisions about this device rather than about the fleet. The
        // diagnostic switch governs whether this phone writes a file about
        // itself, and a backup carried onto a new one should not start it
        // writing one. The pager-setup silence is an answer about the grants on
        // the phone it was given on, and carrying it would silence a check on a
        // phone that has made none of them.
        settings = snapshot.settings.copy(
            defaultAlert = snapshot.settings.defaultAlert.migrateQuietHours(snapshot.schema),
            diagnosticLogEnabled = false,
            pagerSetupSilenced = false,
        ),
        // Grouping is part of how someone has arranged their monitors, so it
        // travels with them. Members that did not survive the filter above are
        // dropped by the store's own read migration, so nothing here has to
        // second-guess which ids made it.
        groups = snapshot.groups,
    )
}

private fun MonitorRuntime.forFreshInstall(paused: Boolean): MonitorRuntime = copy(
    health = if (paused) Health.PAUSED else Health.UNKNOWN,
    lastCheckedAt = 0L,
    lastLatencyMs = 0L,
    lastCode = 0,
    lastMessage = "",
    lastReading = "",
    lastAlerts = emptyList(),
    // The parts belong to a report this install never read, and the sign-in
    // record describes tokens that stayed in the old phone's vault. A restored
    // single sign-on monitor finds an empty vault and says it needs signing in.
    report = HealthState(),
    lastDetail = "",
    // The old phone's readout: its STUN address is the old network's.
    lastUdpFacts = emptyList(),
    consecutiveFailures = 0,
    consecutiveSuccesses = 0,
    lastAlertAt = 0L,
    alerting = false,
    // Cleared, not carried: the first check here establishes what the element
    // says, rather than comparing against what it said on another install.
    lastElementText = "",
    lastElementTexts = emptyList(),
    lastNetworkExcessMs = 0L,
    lastLatencySuspect = false,
    degradedAlerting = false,
    lastDegradedAlertAt = 0L,
    urgentActive = false,
    urgentAcknowledged = false,
    lastUrgentAlertAt = 0L,
    // mutedUntil and samples survive: a mute is a standing instruction with an
    // absolute deadline, and the samples are observations that really happened.
)
