package com.anonyks.tcioeportal

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONArray
import java.security.MessageDigest

/**
 * Pop-ups for the portal's own alerts. The portal sends the phone nothing, so the app looks at
 * the alert list: while it is open, whenever the list changes, and otherwise about every quarter
 * of an hour. Android may space those checks further apart to save battery. Only fingerprints
 * of the alerts already seen are kept.
 */
object Alerts {
    private const val CHANNEL = "alerts"
    private const val STORE = "alerts"
    private const val SEEN = "seen"
    private const val JOB = 41
    private const val EVERY_MS = 15 * 60_000L

    /** Each alert in the portal's list as its lines of text, the "7h ago" kind left out. */
    const val READ = """(function () {
        var when = /^(just now|now|yesterday|today|\d+\s*(s|m|h|d|w|mo|y|sec|min|hour|day|week|month|year)s?( ago)?|\d{1,2} \w{3,9}( \d{4})?|\w{3,9} \d{1,2}(, \d{4})?)$/i;
        return [].map.call(document.querySelectorAll('#portal-activity-rail .scroll-slim li'), function (item) {
            return [].filter.call(item.querySelectorAll('*'), function (node) { return !node.children.length; })
                .map(function (node) { return node.textContent.trim(); })
                .filter(function (text) { return text && !when.test(text); });
        }).filter(function (lines) { return lines.length; });
    })()"""

    private fun store(context: Context) = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)

    fun schedule(context: Context) {
        val jobs = context.getSystemService(JobScheduler::class.java)
        if (jobs.getPendingJob(JOB) != null) return
        jobs.schedule(
            JobInfo.Builder(JOB, ComponentName(context, AlertsJob::class.java))
                .setPeriodic(EVERY_MS)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build()
        )
    }

    /** Signed out: the next student's first list is not news to them. */
    fun forget(context: Context) {
        store(context).edit().remove(SEEN).apply()
    }

    /** Takes what [READ] found and announces what was not there before. */
    fun seen(context: Context, found: String) {
        val list = runCatching { JSONArray(found) }.getOrNull() ?: return
        if (list.length() == 0) return
        val alerts = (0 until list.length()).map { index ->
            val lines = list.getJSONArray(index)
            (0 until lines.length()).map { lines.getString(it) }
        }
        val before = store(context).getStringSet(SEEN, null)
        // The same words twice are two alerts, so each repeat gets its own fingerprint.
        val count = mutableMapOf<String, Int>()
        val marks = alerts.asReversed().map { lines ->
            val text = lines.joinToString("\n")
            val times = count.merge(text, 1, Int::plus)
            fingerprint("$text#$times")
        }.asReversed()
        store(context).edit().putStringSet(SEEN, marks.toSet()).apply()
        // Counts only: what the alerts say is nobody else's business.
        Log.i("TCIOE", "alerts read: ${alerts.size}, new: ${if (before == null) 0 else marks.count { it !in before }}")
        // The first list seen is history, not news.
        if (before == null) return
        alerts.indices.filter { marks[it] !in before }.take(5).forEach { show(context, alerts[it], marks[it]) }
    }

    private fun fingerprint(text: String) = MessageDigest.getInstance("SHA-256")
        .digest(text.toByteArray()).take(12).joinToString("") { "%02x".format(it) }

    private fun show(context: Context, lines: List<String>, mark: String) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, "Portal alerts", NotificationManager.IMPORTANCE_HIGH)
        )
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE,
        )
        val body = lines.drop(1).joinToString(" ")
        manager.notify(
            mark.hashCode(),
            Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_class)
                .setContentTitle(lines.first())
                .setContentText(body)
                .setStyle(Notification.BigTextStyle().bigText(body))
                .setContentIntent(open)
                .setAutoCancel(true)
                .build(),
        )
    }
}

/** Opens the portal out of sight, reads the alert list and closes it again. */
class AlertsJob : JobService() {
    private val handler = Handler(Looper.getMainLooper())
    private var web: WebView? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onStartJob(params: JobParameters): Boolean {
        val page = runCatching { WebView(applicationContext) }.getOrNull() ?: return false
        web = page
        page.settings.javaScriptEnabled = true
        page.settings.domStorageEnabled = true
        // Nothing is shown, but the page still needs a size to lay itself out.
        page.layout(0, 0, 1080, 2000)
        var looks = 0
        var asked = false
        fun end() {
            close()
            jobFinished(params, false)
        }
        fun look() {
            val current = web ?: return
            // Signed out, or no connection: try again next time.
            val path = Uri.parse(current.url.orEmpty()).path.orEmpty()
            if (++looks > 30 || path.startsWith("/login")) return end()
            current.evaluateJavascript(Alerts.READ) { found ->
                if (web == null) return@evaluateJavascript
                if (found != null && found.length > 2) {
                    Alerts.seen(applicationContext, found)
                    end()
                } else {
                    handler.postDelayed({ look() }, 2_000)
                }
            }
        }
        page.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String) {
                if (asked) return
                asked = true
                look()
            }
        }
        page.loadUrl("https://portal.tcioe.edu.np/dashboard")
        // A page that never arrives must not hold the phone awake.
        handler.postDelayed({ end() }, 90_000)
        return true
    }

    override fun onStopJob(params: JobParameters): Boolean {
        close()
        return false
    }

    private fun close() {
        handler.removeCallbacksAndMessages(null)
        web?.destroy()
        web = null
    }
}
