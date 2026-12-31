package com.anonyks.tcioeportal

import android.app.Activity
import android.app.Dialog
import android.content.res.ColorStateList
import android.widget.ImageView
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.widget.LinearLayout
import android.widget.TextView

/** The app's screen colour, matching its own HTML pages. */
fun screenColor(dark: Boolean) = Color.parseColor(if (dark) "#000000" else "#ffffff")

/** Title on the left, round close button on the top right: the same on every screen of the app. */
fun topBar(activity: Activity, dark: Boolean, title: String, browser: (() -> Unit)? = null, close: () -> Unit): View {
    fun dp(value: Int) = (value * activity.resources.displayMetrics.density).toInt()
    val ink = Color.parseColor(if (dark) "#f3f4f6" else "#191c22")
    val name = TextView(activity)
    name.text = title
    name.setTextColor(ink)
    name.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 17f)
    name.typeface = android.graphics.Typeface.DEFAULT_BOLD
    name.maxLines = 1
    name.ellipsize = android.text.TextUtils.TruncateAt.END
    val button = TextView(activity)
    button.text = "\u2715"
    button.contentDescription = "Close"
    button.gravity = Gravity.CENTER
    button.setTextColor(ink)
    button.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 16f)
    button.background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setStroke(dp(1), Color.parseColor(if (dark) "#2a2e37" else "#e5e7eb"))
    }
    button.setOnClickListener { close() }
    val bar = LinearLayout(activity)
    bar.gravity = Gravity.CENTER_VERTICAL
    bar.setPadding(dp(16), 0, dp(14), 0)
    bar.addView(name, LinearLayout.LayoutParams(0, -2, 1f))
    if (browser != null) {
        val globe = ImageView(activity)
        globe.setImageResource(R.drawable.ic_globe)
        globe.imageTintList = ColorStateList.valueOf(ink)
        globe.contentDescription = "Open in browser"
        globe.setPadding(dp(8), dp(8), dp(8), dp(8))
        globe.background = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setStroke(dp(1), Color.parseColor(if (dark) "#2a2e37" else "#e5e7eb"))
        }
        globe.setOnClickListener { browser() }
        bar.addView(globe, LinearLayout.LayoutParams(dp(36), dp(36)).apply { marginEnd = dp(8) })
    }
    bar.addView(button, LinearLayout.LayoutParams(dp(36), dp(36)))
    bar.minimumHeight = dp(56)
    return bar
}

/** Full-screen dialogs draw under the system bars on newer Android, so leave room for them. */
fun fitSystemBars(view: View) {
    view.setOnApplyWindowInsetsListener { padded, insets ->
        if (Build.VERSION.SDK_INT >= 30) {
            val bars = insets.getInsets(WindowInsets.Type.systemBars())
            padded.setPadding(bars.left, bars.top, bars.right, bars.bottom)
        }
        insets
    }
}

/** Dark status bar icons on a light screen. Call after the dialog is shown. */
fun darkIconsIfLight(dialog: Dialog, dark: Boolean) {
    if (!dark && Build.VERSION.SDK_INT >= 30) {
        val light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
        dialog.window?.insetsController?.setSystemBarsAppearance(light, light)
    }
}
