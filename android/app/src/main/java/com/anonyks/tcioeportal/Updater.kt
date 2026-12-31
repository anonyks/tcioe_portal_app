package com.anonyks.tcioeportal

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.os.Build
import android.widget.Toast
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

private const val FEED = "https://api.github.com/repos/anonyks/tcioe_portal_app/releases/latest"
const val RELEASES = "https://github.com/anonyks/tcioe_portal_app/releases/latest"
private const val DOWNLOADS = "https://github.com/anonyks/tcioe_portal_app/releases/download/"
private const val STATUS = "com.anonyks.tcioeportal.INSTALL_STATUS"
private const val EVERY_MS = 12 * 60 * 60 * 1000L

/**
 * Looks for a newer release of the app on GitHub and hands it to Android's installer. Android
 * asks the user before installing, and refuses a file that is not signed with the app's own key.
 */
class Updater(private val activity: Activity) {
    private val prefs = activity.getSharedPreferences("update", Context.MODE_PRIVATE)
    private var session = -1
    private var busy = false

    private val current: String
        get() = activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: "0"

    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (session < 0 || intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1) != session) return
            when (intent.getIntExtra(PackageInstaller.EXTRA_STATUS, -1)) {
                PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                    @Suppress("DEPRECATION")
                    val ask = intent.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)
                    if (ask != null) activity.startActivity(ask)
                }
                PackageInstaller.STATUS_SUCCESS, PackageInstaller.STATUS_FAILURE_ABORTED -> {}
                else -> failed("The update could not be installed")
            }
        }
    }

    init {
        val filter = IntentFilter(STATUS)
        if (Build.VERSION.SDK_INT >= 33) {
            activity.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            activity.registerReceiver(receiver, filter)
        }
    }

    fun close() = activity.unregisterReceiver(receiver)

    /** Quiet unless there is an update, or the user asked for the check. */
    fun check(asked: Boolean) {
        val now = System.currentTimeMillis()
        if (!asked && now - prefs.getLong("checked", 0) < EVERY_MS) return
        Thread {
            // Two ways to ask: the API allows only so many calls from one network, such as
            // campus WiFi, so the ordinary releases page is the fallback.
            val latest = fromApi() ?: fromPage()
            if (latest == null) {
                if (asked) failed("Couldn't check for updates")
                return@Thread
            }
            prefs.edit().putLong("checked", now).apply()
            val (version, url) = latest
            if (newer(version, current)) offer(version, url)
            else if (asked) toast("You have the latest version")
        }.start()
    }

    private fun open(address: String) = (URL(address).openConnection() as HttpURLConnection).apply {
        connectTimeout = 15000
        readTimeout = 15000
    }

    private fun fromApi(): Pair<String, String>? = try {
        val release = JSONObject(open(FEED).inputStream.bufferedReader().use { it.readText() })
        val assets = release.getJSONArray("assets")
        val url = (0 until assets.length())
            .map { assets.getJSONObject(it).getString("browser_download_url") }
            .firstOrNull { it.startsWith(DOWNLOADS) && it.endsWith(".apk") }
        url?.let { release.getString("tag_name").removePrefix("v") to it }
    } catch (e: Exception) {
        null
    }

    /** The releases page redirects to the newest tag; the file name is fixed by release.sh. */
    private fun fromPage(): Pair<String, String>? = try {
        val connection = open(RELEASES)
        connection.instanceFollowRedirects = false
        val tag = connection.getHeaderField("Location")?.substringAfter("/releases/tag/", "") ?: ""
        if (Regex("v?[0-9]+([.][0-9]+)*").matches(tag)) tag.removePrefix("v") to "$DOWNLOADS$tag/tcioe-portal.apk"
        else null
    } catch (e: Exception) {
        null
    }

    private fun failed(what: String) = activity.runOnUiThread {
        if (activity.isFinishing) return@runOnUiThread
        choose(
            activity, what, "You can download the newest version yourself and install it over this one.",
            "Open downloads page" to { openDownloads(activity) }, listOf("Close" to {}),
        )
    }

    private fun newer(offered: String, installed: String): Boolean {
        val a = offered.split('.').map { it.toIntOrNull() ?: 0 }
        val b = installed.split('.').map { it.toIntOrNull() ?: 0 }
        for (i in 0 until maxOf(a.size, b.size)) {
            val difference = a.getOrElse(i) { 0 } - b.getOrElse(i) { 0 }
            if (difference != 0) return difference > 0
        }
        return false
    }

    private fun offer(version: String, url: String) = activity.runOnUiThread {
        if (activity.isFinishing) return@runOnUiThread
        choose(
            activity, "Update available", "Version $version is ready. You have $current.",
            "Update" to { install(url) }, listOf("Later" to {}),
        )
    }

    private fun install(url: String) {
        if (busy) return
        busy = true
        toast("Downloading update…")
        Thread {
            try {
                val installer = activity.packageManager.packageInstaller
                val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
                params.setAppPackageName(activity.packageName)
                val id = installer.createSession(params)
                installer.openSession(id).use { open ->
                    URL(url).openStream().use { input ->
                        open.openWrite("app.apk", 0, -1).use { output ->
                            input.copyTo(output)
                            open.fsync(output)
                        }
                    }
                    session = id
                    val status = Intent(STATUS).setPackage(activity.packageName)
                    val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                        if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
                    open.commit(PendingIntent.getBroadcast(activity, id, status, flags).intentSender)
                }
            } catch (e: Exception) {
                failed("The update could not be downloaded")
            } finally {
                busy = false
            }
        }.start()
    }

    private fun toast(text: String) = activity.runOnUiThread {
        Toast.makeText(activity, text, Toast.LENGTH_SHORT).show()
    }
}
