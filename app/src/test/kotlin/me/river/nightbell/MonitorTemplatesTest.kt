package me.river.nightbell

import me.river.nightbell.domain.AlertSeverity
import me.river.nightbell.domain.DnsType
import me.river.nightbell.domain.MetricComparison
import me.river.nightbell.domain.Monitor
import me.river.nightbell.domain.MonitorKind
import me.river.nightbell.domain.MonitorTemplates
import me.river.nightbell.domain.PrometheusCheck
import me.river.nightbell.domain.PrometheusSource
import me.river.nightbell.domain.UdpProbe
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MonitorTemplatesTest {

    private fun draft(id: String): Monitor {
        val template = MonitorTemplates.byId(id)
        assertNotNull("missing template $id", template)
        return template!!.apply(Monitor(id = "draft"))
    }

    @Test
    fun `every template has a unique id, title and blurb`() {
        val ids = MonitorTemplates.all.map { it.id }
        assertEquals(ids.size, ids.toSet().size)
        MonitorTemplates.all.forEach { t ->
            assertTrue(t.title.isNotBlank())
            assertTrue(t.blurb.isNotBlank())
        }
    }

    @Test
    fun `uptime kuma template watches monitor_status != 0 urgently`() {
        val monitor = draft("uptime-kuma").copy(url = "https://kuma.example.net/metrics")
        assertEquals(MonitorKind.PROMETHEUS, monitor.kind)
        assertEquals(PrometheusSource.METRICS, monitor.prometheus.source)
        assertEquals("monitor_status", monitor.prometheus.metricName)
        assertEquals(MetricComparison.NOT_EQUAL_TO, monitor.prometheus.comparison)
        assertEquals(0.0, monitor.prometheus.threshold, 0.0)
        assertTrue(monitor.urgent)

        val scrape = """
            monitor_status{monitor_id="1",monitor_name="API"} 0
        """.trimIndent() + "\n"
        val verdict = PrometheusCheck.evaluate(monitor, 200, scrape)
        assertFalse(verdict.passed)
    }

    @Test
    fun `alertmanager template polls firing alerts without waking on silenced ones`() {
        val monitor = draft("alertmanager")
        assertEquals(MonitorKind.PROMETHEUS, monitor.kind)
        assertEquals(PrometheusSource.ALERTMANAGER, monitor.prometheus.source)
        assertEquals(AlertSeverity.ANY, monitor.prometheus.minimumSeverity)
        assertFalse(monitor.prometheus.includeSilenced)
        assertFalse(monitor.prometheus.includeInhibited)
        assertTrue(monitor.urgent)
    }

    @Test
    fun `pihole template sets up a real UDP DNS probe on port 53`() {
        val monitor = draft("pihole-dns")
        assertEquals(MonitorKind.UDP_PORT, monitor.kind)
        assertEquals(53, monitor.network.port)
        assertEquals(UdpProbe.DNS, monitor.udp.probe)
        assertEquals(DnsType.A, monitor.udp.dnsType)
        assertEquals("example.com", monitor.udp.dnsName)
        assertTrue(monitor.urgent)
    }
}
