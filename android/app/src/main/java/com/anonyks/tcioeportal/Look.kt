package com.anonyks.tcioeportal

import android.app.Activity
import android.app.Dialog
import android.app.UiModeManager
import android.os.Build
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.Window
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** The colours of every screen the app draws itself: black and white, like the portal. */
class Palette(val dark: Boolean) {
    val screen = screenColor(dark)
    val card = color(if (dark) "#141518" else "#ffffff")
    val ink = color(if (dark) "#f3f4f6" else "#14161a")
    val muted = color(if (dark) "#9ca3af" else "#5f6673")
    val line = color(if (dark) "#2a2e37" else "#e5e7eb")

    private fun color(hex: String) = Color.parseColor(hex)
}

/** The theme the portal was last seen in, so the app's own screens never disagree with it. */
object Look {
    private fun prefs(context: Context) = context.getSharedPreferences("look", Context.MODE_PRIVATE)

    fun dark(context: Context) = prefs(context).getBoolean("dark", false)

    fun remember(context: Context, dark: Boolean) {
        prefs(context).edit().putBoolean("dark", dark).apply()
        // So Android draws the splash screen and dialogs in the app's theme, not the phone's.
        if (Build.VERSION.SDK_INT >= 31) {
            context.getSystemService(UiModeManager::class.java).setApplicationNightMode(
                if (dark) UiModeManager.MODE_NIGHT_YES else UiModeManager.MODE_NIGHT_NO
            )
        }
    }
}

private fun Context.dp(value: Int) = (value * resources.displayMetrics.density).toInt()

private fun Context.label(value: String, size: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
    text = value
    gravity = Gravity.CENTER
    setTextColor(color)
    setTextSize(TypedValue.COMPLEX_UNIT_DIP, size)
    if (bold) typeface = Typeface.DEFAULT_BOLD
}

/** A full-width rounded button: filled for the main action, outlined for the others. */
private fun Context.pill(value: String, look: Palette, filled: Boolean, run: () -> Unit) =
    label(value, 15f, if (filled) look.screen else look.ink, bold = true).apply {
        val shape = GradientDrawable().apply {
            cornerRadius = dp(26).toFloat()
            if (filled) setColor(look.ink) else setStroke(dp(1), look.line)
        }
        background = RippleDrawable(ColorStateList.valueOf(look.muted and 0x55ffffff), shape, null)
        minHeight = dp(52)
        isClickable = true
        isFocusable = true
        setOnClickListener { run() }
    }

private fun LinearLayout.stack(view: View, top: Int) {
    addView(view, LinearLayout.LayoutParams(-1, -2).apply { topMargin = context.dp(top) })
}

/** A whole screen with one message: an icon, what happened, and what can be done about it. */
fun statusScreen(
    context: Context,
    look: Palette,
    icon: Int,
    title: String,
    detail: String,
    primary: Pair<String, () -> Unit>,
    others: List<Pair<String, () -> Unit>> = emptyList(),
): View {
    val column = LinearLayout(context)
    column.orientation = LinearLayout.VERTICAL
    column.gravity = Gravity.CENTER_HORIZONTAL

    val picture = ImageView(context)
    picture.setImageResource(icon)
    picture.imageTintList = ColorStateList.valueOf(look.ink)
    picture.background = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setStroke(context.dp(1), look.line)
    }
    picture.setPadding(context.dp(22), context.dp(22), context.dp(22), context.dp(22))
    column.addView(picture, LinearLayout.LayoutParams(context.dp(80), context.dp(80)))

    column.stack(context.label(title, 21f, look.ink, bold = true), 22)
    column.stack(context.label(detail, 14f, look.muted), 8)
    column.stack(context.pill(primary.first, look, true, primary.second), 30)
    others.forEach { column.stack(context.pill(it.first, look, false, it.second), 10) }

    val scroll = ScrollView(context)
    scroll.isFillViewport = true
    scroll.setBackgroundColor(look.screen)
    scroll.isClickable = true
    val holder = FrameLayout(context)
    holder.setPadding(context.dp(36), context.dp(36), context.dp(36), context.dp(36))
    holder.addView(column, FrameLayout.LayoutParams(-1, -2, Gravity.CENTER))
    scroll.addView(holder, ViewGroup.LayoutParams(-1, -1))
    return scroll
}

/** A card that rises from the bottom with a few choices. The app's only kind of question. */
fun choose(
    activity: Activity,
    title: String,
    detail: String?,
    primary: Pair<String, () -> Unit>?,
    others: List<Pair<String, () -> Unit>>,
) {
    val look = Palette(Look.dark(activity))
    val dialog = Dialog(activity)
    dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
    val card = LinearLayout(activity)
    card.orientation = LinearLayout.VERTICAL
    card.setPadding(activity.dp(22), activity.dp(22), activity.dp(22), activity.dp(18))
    card.background = GradientDrawable().apply {
        setColor(look.card)
        val round = activity.dp(24).toFloat()
        cornerRadii = floatArrayOf(round, round, round, round, 0f, 0f, 0f, 0f)
        setStroke(activity.dp(1), look.line)
    }
    card.stack(activity.label(title, 18f, look.ink, bold = true), 0)
    if (detail != null) card.stack(activity.label(detail, 14f, look.muted), 8)
    fun add(choice: Pair<String, () -> Unit>, filled: Boolean, top: Int) =
        card.stack(activity.pill(choice.first, look, filled) { dialog.dismiss(); choice.second() }, top)
    if (primary != null) add(primary, true, 20)
    others.forEachIndexed { index, choice -> add(choice, false, if (index == 0 && primary == null) 20 else 10) }
    dialog.setContentView(card)
    dialog.window?.apply {
        setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
        setGravity(Gravity.BOTTOM)
        setWindowAnimations(R.style.Sheet)
    }
    dialog.show()
    dialog.window?.setLayout(-1, -2)
}
