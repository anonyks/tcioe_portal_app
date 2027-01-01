package com.anonyks.tcioeportal

import android.app.Activity
import android.app.Dialog
import android.graphics.Color
import android.view.Window
import android.webkit.WebView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import java.io.File
import java.text.DateFormat
import java.util.Date
import java.util.zip.GZIPInputStream
import java.util.zip.GZIPOutputStream

/**
 * Copies of the pages a student needs with no connection. They hold personal data, so they stay
 * in the app's private storage (never backed up) and are deleted on sign-out.
 */
class SavedPages(private val activity: Activity) {
    private val pages = linkedMapOf(
        "/dashboard" to "Home",
        "/routine" to "Routine",
        "/classroom" to "Classroom",
        "/results" to "Results",
        "/marks" to "Marks",
    )
    private val folder = File(activity.filesDir, "pages")
    private var showing: Dialog? = null

    private fun file(path: String) = File(folder, path.trim('/') + ".mht.gz")
    @Volatile private var cleared = 0

    init {
        // Copies from before they were compressed.
        folder.listFiles()?.filter { it.extension == "mht" }?.forEach { it.delete() }
    }

    fun save(web: WebView, path: String) {
        if (path !in pages) return
        folder.mkdirs()
        val plain = File(activity.cacheDir, path.trim('/') + ".mht")
        val since = cleared
        web.saveWebArchive(plain.absolutePath, false) { written ->
            if (written != null) Thread { pack(plain, file(path), since) }.start()
        }
    }

    /** A page archive is mostly text, and takes a fraction of the room compressed. */
    private fun pack(plain: File, kept: File, since: Int) {
        runCatching {
            val part = File(kept.path + ".part")
            GZIPOutputStream(part.outputStream()).use { out -> plain.inputStream().use { it.copyTo(out) } }
            part.renameTo(kept)
        }
        plain.delete()
        // Signed out while this was being written.
        if (since != cleared) kept.delete()
    }

    fun clear() {
        cleared++
        folder.listFiles()?.forEach { it.delete() }
    }

    val all get() = pages.toList()

    /** Shows the copy of this page, if one was kept. */
    fun open(path: String): Boolean {
        val name = pages[path] ?: return false
        if (!file(path).exists()) return false
        show(path, name)
        return true
    }

    fun close() {
        showing?.dismiss()
    }

    fun choose() {
        val saved = pages.filterKeys { file(it).exists() }.toList()
        if (saved.isEmpty()) {
            Toast.makeText(activity, "No pages saved yet. Open them once while online.", Toast.LENGTH_LONG).show()
            return
        }
        choose(
            activity, "Saved pages", "Copies kept on this phone for reading without a connection.",
            null, saved.map { (path, name) -> name to { show(path, name) } },
        )
    }

    /** Scripts stay off: this is a picture of the page as it was, not the live portal. */
    private fun show(path: String, name: String) {
        val dialog = Dialog(activity, android.R.style.Theme_DeviceDefault_DayNight)
        val web = WebView(activity)
        web.settings.javaScriptEnabled = false
        web.settings.allowFileAccess = true
        val time = DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT)
            .format(Date(file(path).lastModified()))
        val dark = Look.dark(activity)
        val note = TextView(activity)
        note.text = "Saved copy from $time"
        note.setTextColor(Color.GRAY)
        note.setPadding(36, 0, 36, 12)
        val content = LinearLayout(activity)
        content.orientation = LinearLayout.VERTICAL
        content.setBackgroundColor(screenColor(dark))
        content.addView(topBar(activity, dark, name) { dialog.dismiss() })
        content.addView(note)
        content.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
        fitSystemBars(content)
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
        dialog.setContentView(content)
        val open = File(activity.cacheDir, "saved.mht")
        dialog.setOnDismissListener {
            open.delete()
            web.destroy()
            if (showing === dialog) showing = null
        }
        showing?.dismiss()
        showing = dialog
        dialog.window?.setWindowAnimations(R.style.Sheet)
        dialog.show()
        dialog.window?.setLayout(-1, -1)
        darkIconsIfLight(dialog, dark)
        runCatching {
            GZIPInputStream(file(path).inputStream()).use { packed -> open.outputStream().use { packed.copyTo(it) } }
        }
        web.loadUrl("file://" + open.absolutePath)
    }
}
