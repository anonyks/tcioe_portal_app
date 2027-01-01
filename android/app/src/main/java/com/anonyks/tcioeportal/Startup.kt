package com.anonyks.tcioeportal

import android.app.Activity
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Rect
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.view.PixelCopy
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.Toast
import java.io.File

/**
 * The portal can take many seconds to send its first byte. A picture of Home as it was left
 * stands in until the page is drawn. It stays in the app's private storage.
 */
class Startup(private val activity: Activity, private val tapped: (String) -> Unit) {

    private companion object {
        const val SETTLE_MS = 3_000L
        const val LONGEST_MS = 120_000L
        val TABS = listOf("/dashboard", "/routine", "/classroom", "notices")
    }

    private val file = File(activity.filesDir, "home-4.jpg")

    init {
        // Earlier pictures could have a notice or a loading line drawn into them, or lack the bottom bar.
        listOf("home.jpg", "home-2.jpg", "home-3.jpg").forEach { File(activity.filesDir, it).delete() }
    }
    private var cover: View? = null
    private var arrived = false
    val showing get() = cover != null

    fun show(root: FrameLayout) {
        if (cover != null || !file.exists()) return
        val picture = BitmapFactory.decodeFile(file.path) ?: return
        val frame = FrameLayout(activity)
        frame.setBackgroundColor(activity.getColor(R.color.background))
        // The menu button and the bottom bar in the picture answer through the app itself, so they
        // work before the portal does. Once the live page has begun, any other tap hands over to it.
        val density = activity.resources.displayMetrics.density
        arrived = false
        frame.setOnTouchListener { view, event ->
            if (event.action == MotionEvent.ACTION_UP) {
                when {
                    event.x < 64 * density && event.y < 64 * density -> tapped("menu")
                    event.y > view.height - 56 * density ->
                        tapped(TABS[(event.x * TABS.size / view.width).toInt().coerceIn(0, TABS.size - 1)])
                    arrived -> hide()
                    else -> Toast.makeText(activity, "Still loading", Toast.LENGTH_SHORT).show()
                }
            }
            true
        }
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
        frame.postDelayed({ hide() }, LONGEST_MS)
    }

    /** The live page has begun to show: it has this long to finish before it takes over anyway. */
    fun pageArrived() {
        val view = cover ?: return
        arrived = true
        view.postDelayed({ hide() }, SETTLE_MS)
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
        // Copied from the screen itself: drawing the web view again can leave out the bottom bar.
        val at = IntArray(2)
        web.getLocationInWindow(at)
        val area = Rect(at[0], at[1], at[0] + web.width, at[1] + web.height)
        val picture = Bitmap.createBitmap(web.width, web.height, Bitmap.Config.ARGB_8888)
        runCatching {
            PixelCopy.request(activity.window, area, picture, { result ->
                if (result == PixelCopy.SUCCESS) keepIfWhole(web, picture)
            }, Handler(Looper.getMainLooper()))
        }
    }

    private fun keepIfWhole(web: WebView, picture: Bitmap) {
        web.evaluateJavascript(
            "location.pathname==='/dashboard' && !!document.querySelector('main h2') && " +
                // Only placeholders that can be seen: the portal keeps hidden ones on Home for good.
                "![].some.call(document.querySelectorAll('main .skeleton'), function (n) { return n.getClientRects().length }) && " +
                "!document.querySelector('.tcioe-copy, .tcioe-task, .tcioe-offline, .tcioe-line, div.fixed.inset-x-0.top-0.pointer-events-none[aria-hidden]') && " +
                "!/tcioe-(notes|editing)/.test(document.documentElement.className)"
        ) { whole ->
            if (whole == "true") {
                // Compressing a full screen takes long enough to stall the switch away.
                Thread { file.outputStream().use { picture.compress(Bitmap.CompressFormat.JPEG, 80, it) } }.start()
            }
        }
    }
}
