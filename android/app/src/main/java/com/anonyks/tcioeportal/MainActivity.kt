package com.anonyks.tcioeportal

import android.app.Activity
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.webkit.CookieManager
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import android.window.OnBackInvokedDispatcher
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout

private const val HOME = "https://portal.tcioe.edu.np"
private const val PICK_FILE = 1

/** One screen: the portal in a web view. Cookies are kept on disk, so sign-in survives restarts. */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var refresh: SwipeRefreshLayout
    private lateinit var errorView: LinearLayout
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.builtInZoomControls = true
        web.settings.displayZoomControls = false
        web.webViewClient = client
        web.webChromeClient = chrome
        web.setDownloadListener { url, userAgent, disposition, type, _ ->
            download(url, userAgent, disposition, type)
        }

        refresh = SwipeRefreshLayout(this)
        refresh.addView(web)
        refresh.setOnRefreshListener { reload() }

        errorView = buildErrorView()

        val root = FrameLayout(this)
        root.addView(refresh)
        root.addView(errorView)
        keepClearOfSystemBars(root)
        setContentView(root)

        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT
            ) { back() }
        }

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            web.loadUrl(HOME)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    @Deprecated("Used below Android 13")
    override fun onBackPressed() = back()

    private fun back() {
        if (web.canGoBack()) web.goBack() else finish()
    }

    private fun reload() {
        errorView.visibility = View.GONE
        if (web.url == null) web.loadUrl(HOME) else web.reload()
    }

    private val client = object : WebViewClient() {
        /** Portal pages stay in the app. Links the user taps to other sites open in the browser. */
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val url = request.url
            val isWeb = url.scheme == "https" || url.scheme == "http"
            val leavesPortal = url.host != Uri.parse(HOME).host
            if (isWeb && !(leavesPortal && request.hasGesture())) return false
            openOutside(url)
            return true
        }

        override fun onPageFinished(view: WebView, url: String) {
            refresh.isRefreshing = false
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (!request.isForMainFrame) return
            refresh.isRefreshing = false
            errorView.visibility = View.VISIBLE
        }
    }

    private val chrome = object : WebChromeClient() {
        override fun onShowFileChooser(
            view: WebView,
            callback: ValueCallback<Array<Uri>>,
            params: FileChooserParams
        ): Boolean {
            fileCallback?.onReceiveValue(null)
            fileCallback = callback
            return try {
                startActivityForResult(params.createIntent(), PICK_FILE)
                true
            } catch (e: ActivityNotFoundException) {
                fileCallback = null
                false
            }
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != PICK_FILE) return
        fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
        fileCallback = null
    }

    private fun openOutside(url: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, url))
        } catch (e: ActivityNotFoundException) {
            Toast.makeText(this, "No app can open this link", Toast.LENGTH_SHORT).show()
        }
    }

    /** Hands the file to Android's download manager, signed in with the portal cookies. */
    private fun download(url: String, userAgent: String, disposition: String?, type: String?) {
        // Android below 10 needs a storage permission for this, and blob: links have no address to fetch.
        if (Build.VERSION.SDK_INT < 29 || !URLUtil.isNetworkUrl(url)) {
            openOutside(Uri.parse(url))
            return
        }
        val name = URLUtil.guessFileName(url, disposition, type)
        val request = DownloadManager.Request(Uri.parse(url))
            .addRequestHeader("User-Agent", userAgent)
            .setMimeType(type)
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name)
        CookieManager.getInstance().getCookie(url)?.let { request.addRequestHeader("Cookie", it) }
        getSystemService(DownloadManager::class.java).enqueue(request)
        Toast.makeText(this, "Downloading $name", Toast.LENGTH_SHORT).show()
    }

    private fun buildErrorView(): LinearLayout {
        val message = TextView(this).apply {
            text = "Can't reach the portal. Check your connection."
            gravity = Gravity.CENTER
        }
        val retry = Button(this).apply {
            text = "Try again"
            setOnClickListener { reload() }
        }
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(android.graphics.Color.WHITE)
            setPadding(48, 48, 48, 48)
            addView(message)
            addView(retry, LinearLayout.LayoutParams(-2, -2))
            visibility = View.GONE
        }
    }

    /** Android 15 draws apps under the status and navigation bars unless they add this space. */
    private fun keepClearOfSystemBars(root: View) {
        if (Build.VERSION.SDK_INT < 30) return
        root.setOnApplyWindowInsetsListener { view, insets ->
            val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.ime())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsets.CONSUMED
        }
    }
}
