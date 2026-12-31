package com.anonyks.tcioeportal

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri

/** The phone app for each Google service. They are also listed under queries in the manifest. */
private val GOOGLE_APPS = mapOf(
    "mail.google.com" to "com.google.android.gm",
    "drive.google.com" to "com.google.android.apps.docs",
    "docs.google.com" to "com.google.android.apps.docs.editors.docs",
    "calendar.google.com" to "com.google.android.calendar",
    "meet.google.com" to "com.google.android.apps.tachyon",
    "notebooklm.google.com" to "com.google.android.apps.labs.language.tailwind",
)

/**
 * Opens a link outside the app when something on the phone is better for it. Returns false when
 * the link should stay here: college pages, and Google services whose app is not installed.
 */
fun openInApp(activity: Activity, address: String): Boolean {
    val url = Uri.parse(address)
    if (url.scheme != "https" && url.scheme != "http") return false
    // The portal's Google tiles go through its sign-in page, which names the service in "next".
    // With no "next" it is campus mail.
    val service = if (isCollegeHost(url.host)) {
        if (url.path != "/google-sso") return false
        url.getQueryParameter("next")?.let { Uri.parse(it).host } ?: "mail.google.com"
    } else {
        url.host
    }
    val app = GOOGLE_APPS[service]
    val intent = if (app != null) {
        activity.packageManager.getLaunchIntentForPackage(app) ?: return false
    } else {
        if (isCollegeHost(url.host)) return false
        // Android picks the app that claims this address, or else the browser.
        Intent(Intent.ACTION_VIEW, url)
    }
    return try {
        activity.startActivity(intent)
        true
    } catch (e: ActivityNotFoundException) {
        false
    }
}
