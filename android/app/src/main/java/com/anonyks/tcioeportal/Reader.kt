package com.anonyks.tcioeportal

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Dialog
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.net.Uri
import android.view.Gravity
import android.view.View
import android.view.Window
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.widget.Toast
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

/**
 * A college web page read inside the app: under the app's own title bar and close button, in the
 * same light or dark theme.
 */
@SuppressLint("SetJavaScriptEnabled")
fun showReader(activity: Activity, dark: Boolean, title: String, url: String, openFile: (String) -> Unit) {
    val look = Palette(dark)
    // The website's header and footer are dropped, the app's own bar stands in for them. Its dark
    // styling covers only parts of a page, so dark mode inverts the whole page instead, and
    // inverts pictures a second time to keep their real colours.
    val css = "body>header,body>footer{display:none!important}" + if (dark)
        "html{filter:invert(1) hue-rotate(180deg);background:#000!important}" +
            "body{background:#fff!important;min-height:100vh}img,video{filter:invert(1) hue-rotate(180deg)}"
    else ""
    val theme = "(function(){if(window.top!==window||window.tcioeRead)return;window.tcioeRead=1;" +
        "try{localStorage.setItem('theme','light')}catch(e){}" +
        "var s=document.createElement('style');s.textContent='$css';" +
        "function a(){var r=document.documentElement;if(!r)return;if(!s.isConnected)r.appendChild(s);" +
        "if(r.classList.contains('dark'))r.classList.remove('dark')}" +
        "new MutationObserver(a).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});a()})()"

    val web = WebView(activity)
    web.settings.javaScriptEnabled = true
    web.settings.domStorageEnabled = true
    web.settings.builtInZoomControls = true
    web.settings.displayZoomControls = false
    web.setBackgroundColor(look.screen)
    if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
        WebViewCompat.addDocumentStartJavaScript(web, theme, setOf("https://tcioe.edu.np", "https://*.tcioe.edu.np"))
    }

    val busy = ProgressBar(activity)
    busy.indeterminateTintList = ColorStateList.valueOf(look.ink)
    web.webViewClient = object : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            if (request.url.scheme == "https" && isCollegeHost(request.url.host)) return false
            try {
                activity.startActivity(Intent(Intent.ACTION_VIEW, request.url))
            } catch (e: ActivityNotFoundException) {
                // Nothing on the phone opens it.
            }
            return true
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (!request.isForMainFrame) return
            view.alpha = 0f
            busy.visibility = View.GONE
            Toast.makeText(activity, "Couldn't open this notice. Check your connection.", Toast.LENGTH_LONG).show()
        }

        override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
            busy.visibility = View.VISIBLE
        }

        override fun onPageCommitVisible(view: WebView, url: String) {
            view.evaluateJavascript(theme, null)
            busy.visibility = View.GONE
        }

        override fun onPageFinished(view: WebView, url: String) {
            busy.visibility = View.GONE
        }
    }
    web.setDownloadListener { link, _, _, _, _ -> openFile(link) }

    val dialog = Dialog(activity, android.R.style.Theme_DeviceDefault_DayNight)
    dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
    val body = FrameLayout(activity)
    body.addView(web, FrameLayout.LayoutParams(-1, -1))
    body.addView(busy, FrameLayout.LayoutParams(-2, -2, Gravity.CENTER))
    val content = LinearLayout(activity)
    content.orientation = LinearLayout.VERTICAL
    content.setBackgroundColor(look.screen)
    content.addView(topBar(activity, dark, title, {
        try {
            activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(web.url ?: url)))
        } catch (e: ActivityNotFoundException) {
            // No browser on the phone.
        }
    }) { dialog.dismiss() })
    content.addView(body, LinearLayout.LayoutParams(-1, 0, 1f))
    fitSystemBars(content)
    dialog.setContentView(content)
    dialog.setOnDismissListener { web.destroy() }
    dialog.window?.setWindowAnimations(R.style.Sheet)
    dialog.show()
    dialog.window?.setLayout(-1, -1)
    darkIconsIfLight(dialog, dark)
    web.loadUrl(url)
}
