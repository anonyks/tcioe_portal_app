package com.anonyks.tcioeportal

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/** Remembers crashes, so an app that keeps closing opens the repair screen instead. */
object Repair {
    private fun prefs(context: Context) = context.getSharedPreferences("repair", Context.MODE_PRIVATE)

    fun watch(context: Context) {
        if (watching) return
        watching = true
        val app = context.applicationContext
        val next = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, error ->
            noteCrash(app)
            next?.uncaughtException(thread, error)
        }
    }

    private var watching = false

    // Written at once: the process is about to end.
    fun noteCrash(context: Context) =
        prefs(context).edit().putInt("crashes", prefs(context).getInt("crashes", 0) + 1).commit()

    fun keepsCrashing(context: Context) = prefs(context).getInt("crashes", 0) >= 2

    fun recovered(context: Context) = prefs(context).edit().remove("crashes").apply()

    /** The portal without any of the app's changes, for when a portal update breaks them. */
    fun plain(context: Context) = prefs(context).getBoolean("plain", false)

    fun setPlain(context: Context, on: Boolean) = prefs(context).edit().putBoolean("plain", on).apply()

    fun restart(activity: Activity) {
        activity.startActivity(
            Intent(activity, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
        )
    }
}

/**
 * Updates and repair. It loads no web page, so it works when the portal or the app's changes to
 * it are broken. Reached by holding the app icon, and shown by itself after repeated crashes.
 */
class RepairActivity : Activity() {
    private lateinit var updater: Updater

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        updater = Updater(this)
        draw()
        updater.check(asked = false)
    }

    override fun onDestroy() {
        updater.close()
        super.onDestroy()
    }

    private fun draw() {
        val look = Palette(Look.dark(this))
        val plain = Repair.plain(this)
        val screen = statusScreen(
            this, look, R.drawable.ic_repair, "Updates and repair",
            if (Repair.keepsCrashing(this)) "The app closed unexpectedly more than once. Updating usually fixes it."
            else if (plain) "Plain website is on: the app's own changes to the portal are off."
            else "If something looks broken, check for an update or switch to the plain website.",
            "Check for updates" to { updater.check(asked = true) },
            listOf(
                (if (plain) "Turn app features back on" else "Use plain website") to {
                    Repair.setPlain(this, !plain)
                    draw()
                },
                "Open downloads page" to { openDownloads(this) },
                "Open the app" to {
                    Repair.recovered(this)
                    Repair.restart(this)
                },
            ),
        )
        fitSystemBars(screen)
        window.decorView.setBackgroundColor(look.screen)
        setContentView(screen)
        if (!look.dark && android.os.Build.VERSION.SDK_INT >= 30) {
            val light = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
            window.insetsController?.setSystemBarsAppearance(light, light)
        }
    }
}

/** The last resort, which needs nothing from this app to work. */
fun openDownloads(activity: Activity) {
    try {
        activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(RELEASES)))
    } catch (e: android.content.ActivityNotFoundException) {
        android.widget.Toast.makeText(activity, RELEASES, android.widget.Toast.LENGTH_LONG).show()
    }
}
