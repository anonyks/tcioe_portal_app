package com.anonyks.tcioeportal

import android.app.Activity
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.net.Uri
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.ProgressBar
import java.io.File

/**
 * The portal can take many seconds to send its first byte. A picture of Home as it was left
 * stands in until the page is drawn. It stays in the app's private storage.
 */
class Startup(private val activity: Activity, private val tapped: () -> Unit) {

    private val file = File(activity.filesDir, "home.jpg")
    private var cover: View? = null
    val showing get() = cover != null

    fun show(root: FrameLayout) {
        if (cover != null || !file.exists()) return
        val picture = BitmapFactory.decodeFile(file.path) ?: return
        val frame = FrameLayout(activity)
        frame.setBackgroundColor(activity.getColor(R.color.background))
        // Nothing in a picture can act, so a tap on it brings up the app's own menu.
        frame.setOnClickListener { tapped() }
        val image = ImageView(activity)
        image.scaleType = ImageView.ScaleType.FIT_START
        image.setImageBitmap(picture)
        frame.addView(image, FrameLayout.LayoutParams(-1, -1))
        val line = ProgressBar(activity, null, android.R.attr.progressBarStyleHorizontal)
        line.isIndeterminate = true
        line.indeterminateTintList = activity.getColorStateList(R.color.refresh_spinner)
        val height = (4 * activity.resources.displayMetrics.density).toInt()
        frame.addView(line, FrameLayout.LayoutParams(-1, height, Gravity.TOP))
        root.addView(frame, ViewGroup.LayoutParams(-1, -1))
        cover = frame
        frame.postDelayed({ hide() }, 60_000)
    }

    fun hide() {
        val view = cover ?: return
        cover = null
        view.animate().alpha(0f).setDuration(180).withEndAction { (view.parent as? ViewGroup)?.removeView(view) }
    }

    /** Signed out: nothing of the student's may be shown again. */
    fun forget() {
        file.delete()
        hide()
    }

    /** Keeps the screen as it is now, if it is a fully loaded Home with nothing open over it. */
    fun remember(web: WebView) {
        // Only Home is kept, so nothing is drawn anywhere else.
        if (cover != null || web.width == 0 || web.height == 0) return
        if (Uri.parse(web.url.orEmpty()).path != "/dashboard") return
        val picture = Bitmap.createBitmap(web.width, web.height, Bitmap.Config.RGB_565)
        val canvas = Canvas(picture)
        canvas.translate(-web.scrollX.toFloat(), -web.scrollY.toFloat())
        web.draw(canvas)
        web.evaluateJavascript(
            "location.pathname==='/dashboard' && !!document.querySelector('main h2') && " +
                "!document.querySelector('main .skeleton, .tcioe-copy, .tcioe-task, .tcioe-offline') && " +
                "!(window.tcioeFailed && window.tcioeFailed()) && " +
                "!/tcioe-(notes|editing)/.test(document.documentElement.className)"
        ) { whole ->
            if (whole == "true") {
                // Compressing a full screen takes long enough to stall the switch away.
                Thread { file.outputStream().use { picture.compress(Bitmap.CompressFormat.JPEG, 80, it) } }.start()
            }
        }
    }
}
