package com.anonyks.tcioeportal

import android.app.Activity
import android.app.Dialog
import android.content.Context
import android.hardware.biometrics.BiometricManager.Authenticators
import android.hardware.biometrics.BiometricPrompt
import android.hardware.biometrics.BiometricManager
import android.os.Build
import android.os.CancellationSignal
import android.os.SystemClock
import android.view.Gravity
import android.view.Window
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import android.window.OnBackInvokedDispatcher

private const val AWAY_MS = 60_000L

/**
 * Optional lock: the portal stays signed in, and the phone's fingerprint (or screen lock) is
 * asked for when the app is opened or has been away for a minute. It protects this phone only;
 * it is not the portal's passkey sign-in.
 */
class AppLock(private val activity: Activity) {
    private val prefs = activity.getSharedPreferences("lock", Context.MODE_PRIVATE)
    private var screen: Dialog? = null
    private var leftAt: Long? = null
    private var asking = false

    val enabled get() = prefs.getBoolean("enabled", false)

    val supported: Boolean
        get() = Build.VERSION.SDK_INT >= 30 &&
            activity.getSystemService(BiometricManager::class.java)
                .canAuthenticate(Authenticators.BIOMETRIC_WEAK or Authenticators.DEVICE_CREDENTIAL) ==
            BiometricManager.BIOMETRIC_SUCCESS

    /** Turning the lock on or off needs the same proof as opening it. */
    fun toggle() {
        val turnOn = !enabled
        ask(if (turnOn) "Turn on app lock" else "Turn off app lock") {
            prefs.edit().putBoolean("enabled", turnOn).apply()
            Toast.makeText(activity, if (turnOn) "App lock is on" else "App lock is off", Toast.LENGTH_SHORT).show()
        }
    }

    fun onStart(firstStart: Boolean) {
        val away = leftAt?.let { SystemClock.elapsedRealtime() - it >= AWAY_MS } ?: false
        if (enabled && supported && screen == null && (firstStart || away)) lock()
    }

    fun onStop() {
        leftAt = SystemClock.elapsedRealtime()
    }

    /** A full-screen cover, so it also hides any panel that was open. */
    private fun lock() {
        val dialog = Dialog(activity, android.R.style.Theme_DeviceDefault_DayNight)
        val text = TextView(activity)
        text.text = "TCIOE Portal is locked"
        text.gravity = Gravity.CENTER
        text.setPadding(0, 0, 0, 36)
        val button = Button(activity)
        button.text = "Unlock"
        button.setOnClickListener { unlock() }
        val content = LinearLayout(activity)
        content.orientation = LinearLayout.VERTICAL
        content.gravity = Gravity.CENTER
        content.setBackgroundColor(activity.getColor(R.color.background))
        content.addView(text)
        content.addView(button, LinearLayout.LayoutParams(-2, -2))
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
        dialog.setContentView(content)
        dialog.setCancelable(false)
        if (Build.VERSION.SDK_INT >= 33) {
            dialog.onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT
            ) { activity.moveTaskToBack(true) }
        }
        dialog.show()
        dialog.window?.setLayout(-1, -1)
        screen = dialog
        unlock()
    }

    private fun unlock() = ask("Unlock TCIOE Portal") {
        screen?.dismiss()
        screen = null
    }

    private fun ask(title: String, passed: () -> Unit) {
        if (asking || Build.VERSION.SDK_INT < 30) return
        asking = true
        BiometricPrompt.Builder(activity)
            .setTitle(title)
            .setAllowedAuthenticators(Authenticators.BIOMETRIC_WEAK or Authenticators.DEVICE_CREDENTIAL)
            .build()
            .authenticate(CancellationSignal(), activity.mainExecutor, object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    asking = false
                    passed()
                }

                override fun onAuthenticationError(code: Int, message: CharSequence) {
                    asking = false
                }
            })
    }
}
