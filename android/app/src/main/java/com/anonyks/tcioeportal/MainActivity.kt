package com.anonyks.tcioeportal

import java.io.File
import android.os.Looper
import android.os.Handler
import android.view.PixelCopy
import android.content.pm.PackageManager
import android.Manifest
import android.app.Activity
import android.app.Dialog
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Outline
import android.graphics.Bitmap
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.Uri
import android.provider.Settings
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Message
import android.os.SystemClock
import android.util.Log
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.ViewOutlineProvider
import android.view.Window
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import android.window.OnBackInvokedDispatcher
import org.json.JSONObject
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

private const val HOME = "https://portal.tcioe.edu.np/dashboard"
private const val CACHE_LIMIT = 24L * 1024 * 1024
private const val ASK_NOTIFY = 7
private const val ASK_TODO = 8
private const val ASK_ALERTS = 13
private const val FRONT = "https://portal.tcioe.edu.np/"
private const val PICK_FILE = 1

// The one repair kept in plain website mode: in dark mode the portal draws its bug button
// with a white icon on a white circle.
private const val PLAIN_FIXES = "(function(){if(window.tcioeFix)return;window.tcioeFix=1;" +
    "var s=document.createElement('style');" +
    "s.textContent='[data-theme=dark] .bug-fab{color:#14161a!important}';" +
    "document.documentElement.appendChild(s)})()"

// The splash leaves as soon as the first page is drawn; this is only the limit on a slow network.
private const val SPLASH_LIMIT_MS = 4000L

private val BLOCKED = listOf("instagram.com", "linkedin.com", "whatsapp.com", "wa.me")

private fun isBlocked(host: String?) =
    host != null && BLOCKED.any { host == it || host.endsWith(".$it") }

/** The portal signs in through id.tcioe.edu.np, so every college address has to stay in the app. */
internal fun isCollegeHost(host: String?) =
    host != null && (host == "tcioe.edu.np" || host.endsWith(".tcioe.edu.np"))

/** One screen: the portal in a web view. Cookies are kept on disk, so sign-in survives restarts. */
private const val ISSUES = "https://github.com/anonyks/tcioe_portal_app/issues/new"

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var root: FrameLayout
    private var darkPage = false
    private var lastBack = 0L
    private val savedPages by lazy { SavedPages(this) }
    private val appLock by lazy { AppLock(this) }
    private val sideMenu by lazy { SideMenu(this, menuHost) }
    private var firstStart = true
    private lateinit var updater: Updater
    private lateinit var downloads: Downloads
    private var splash: View? = null
    private var holding = false
    private var toFront = false

    private val themeScript by lazy { if (Repair.plain(this)) "" else asset("theme.js") }
    private val pageScript by lazy { if (Repair.plain(this)) PLAIN_FIXES else themeScript + PORTAL.joinToString("") { asset("portal/$it.js") } + asset("login.js") + asset("todo.js") + asset("cache.js") }

    // One script in parts, joined in this order. scripts/check.sh checks it the same way.
    private val PORTAL = listOf("1-start", "2-styles", "3-alerts", "4-controls", "5-side-menu", "6-home", "7-pages")

    private fun asset(name: String) = assets.open(name).bufferedReader().use { it.readText() }

    @Volatile
    private var pageAtTop = false
    private lateinit var refresh: SwipeRefreshLayout
    private lateinit var errorView: FrameLayout
    private var retried = false
    /** What went wrong with the last page, in plain words. */
    private var failure: String? = null
    private var network: ConnectivityManager.NetworkCallback? = null
    private var internet = false
    private var onScreen = false
    private var waits = 0
    private var failedUrl: String? = null
    private var serverError = false
    private var crashes = 0
    private var crashedAt = 0L
    private var tapped = false
    // Tries even if Android reports no network, which it can do while one works.
    private val tryAgain = Runnable { reload() }
    private val keepPicture = Runnable {
        if (onScreen && !appLock.locked && errorView.visibility != View.VISIBLE) startup.remember(web)
    }
    private lateinit var spinner: ProgressBar
    private lateinit var startup: Startup
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private val popups = mutableMapOf<WebView, Dialog>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Repair.watch(this)
        if (Repair.keepsCrashing(this)) {
            startActivity(Intent(this, RepairActivity::class.java))
            finish()
            return
        }
        updater = Updater(this)
        downloads = Downloads(this)

        web = newWebView()
        web.addJavascriptInterface(ScrollReport(), "PortalApp")
        web.setBackgroundColor(getColor(R.color.background))
        if (themeScript.isNotEmpty() && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(web, themeScript, setOf("https://portal.tcioe.edu.np"))
            // The app's layout from the first frame, as soon as there is a page body to add to,
            // so the portal's plain layout is never seen changing into it.
            val early = "(function(){function go(){\n$pageScript\n}if(document.body)return go();" +
                "new MutationObserver(function(_,o){if(document.body){o.disconnect();go()}})" +
                ".observe(document,{childList:true,subtree:true})})();"
            WebViewCompat.addDocumentStartJavaScript(web, early, setOf("https://portal.tcioe.edu.np"))
        }
        web.setOnTouchListener { _, event ->
            if (event.actionMasked == MotionEvent.ACTION_DOWN) pageAtTop = false
            false
        }

        refresh = SwipeRefreshLayout(this)
        // Without match_parent the web view gives pages a height of zero and the dashboard is blank.
        refresh.addView(web, ViewGroup.LayoutParams(-1, -1))
        refresh.setOnRefreshListener {
            if (errorView.visibility == View.VISIBLE) return@setOnRefreshListener reload()
            web.evaluateJavascript("!!(window.tcioeRefresh && window.tcioeRefresh())") { inPlace ->
                // The page shows its own progress then; otherwise load it afresh.
                if (inPlace == "true") refresh.isRefreshing = false else reload()
            }
        }
        refresh.setOnChildScrollUpCallback { _, _ -> !pageAtTop || web.canScrollVertically(-1) }
        refresh.setColorSchemeColors(getColor(R.color.refresh_spinner))
        refresh.setProgressBackgroundColorSchemeColor(getColor(R.color.background))

        errorView = FrameLayout(this)
        errorView.visibility = View.GONE

        spinner = ProgressBar(this)
        spinner.indeterminateTintList = ColorStateList.valueOf(getColor(R.color.accent))

        root = FrameLayout(this)
        root.addView(refresh)
        root.addView(errorView)
        root.addView(spinner, FrameLayout.LayoutParams(-2, -2, Gravity.CENTER))
        startup = Startup(this) { what ->
            when {
                what == "menu" -> {
                    menuPath = null
                    sideMenu.show()
                }
                what == "notices" -> showNotices()
                // The picture is of Home already; other pages have their kept copy to offer.
                what == "/dashboard" || !savedPages.open(what) -> say("Still loading")
            }
        }
        if (savedInstanceState == null) startup.show(root)
        // With Home's picture there is nothing to wait for: it is drawn at once, not the logo.
        if (savedInstanceState == null && !startup.showing) showSplash(root)
        keepClearOfSystemBars(root)
        setContentView(root)

        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT
            ) { back() }
        }

        trimStorage()
        // A phone that force-closes the app drops its timers, so set them again on every start.
        Reminders.schedule(this)
        Todos.schedule(this)
        Alerts.schedule(this)
        if (savedInstanceState == null && intent.getBooleanExtra(Alerts.OPEN, false)) showAlerts()
        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            web.loadUrl(HOME)
        }
        watchNetwork()
        // Only a run that lasts counts as healthy.
        root.postDelayed({ Repair.recovered(this) }, 20_000)
    }

    /** Loads the page by itself when the connection comes back, with nothing to tap. */
    private fun watchNetwork() {
        network = object : ConnectivityManager.NetworkCallback() {
            // Fires when internet starts working, also on a network that never disconnected.
            override fun onCapabilitiesChanged(current: Network, capabilities: NetworkCapabilities) = runOnUiThread {
                val works = capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
                if (works && !internet && errorView.isShown) reload()
                internet = works
            }

            override fun onLost(lost: Network) = runOnUiThread { internet = false }
        }.also { getSystemService(ConnectivityManager::class.java).registerDefaultNetworkCallback(it) }
    }

    override fun onDestroy() {
        if (::updater.isInitialized) updater.close()
        if (::downloads.isInitialized) downloads.close()
        network?.let { getSystemService(ConnectivityManager::class.java).unregisterNetworkCallback(it) }
        super.onDestroy()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.getBooleanExtra(Alerts.OPEN, false)) showAlerts()
    }

    /** Opens the alert list as soon as there is a signed-in page to put it on. */
    private fun showAlerts(tries: Int = 40) {
        web.evaluateJavascript("!!(window.tcioeAlerts && window.tcioeAlerts())") { opened ->
            if (opened != "true" && tries > 0) web.postDelayed({ showAlerts(tries - 1) }, 1_000)
        }
    }

    /** Xiaomi's system stops background checks for apps not allowed to start by themselves. */
    private fun offerAutostart() {
        val store = getSharedPreferences("alerts", MODE_PRIVATE)
        val xiaomi = listOf("xiaomi", "redmi", "poco").any { Build.MANUFACTURER.equals(it, ignoreCase = true) }
        if (!xiaomi || !Alerts.on(this) || store.getBoolean("autostart", false)) return
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        store.edit().putBoolean("autostart", true).apply()
        choose(
            this, "Keep alerts coming",
            "This phone may stop checking for alerts once the app is closed. Turn on Autostart for TCIOE to prevent that.",
            "Open setting" to {
                val page = Intent().setClassName(
                    "com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"
                )
                runCatching { startActivity(page) }.onFailure {
                    startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
                }
                Unit
            },
            listOf("Not now" to {}),
        )
    }

    override fun onStart() {
        super.onStart()
        if (!::updater.isInitialized) return
        // Checked on every return to the app, at most twice a day, whatever the page is doing.
        updater.check(asked = false)
        onScreen = true
        if (!firstStart && errorView.visibility == View.VISIBLE) reload()
        appLock.onStart(firstStart)
        firstStart = false
    }

    override fun onStop() {
        super.onStop()
        onScreen = false
        root.removeCallbacks(tryAgain)
        appLock.onStop()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
        // The screen is copied as it is, so nothing of the app may be over the page.
        if (::startup.isInitialized && !appLock.locked && errorView.visibility != View.VISIBLE) startup.remember(web)
    }

    @Deprecated("Used below Android 13")
    override fun onBackPressed() = back()

    private fun newWebView() = WebView(this).apply {
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.setSupportMultipleWindows(true)
        settings.builtInZoomControls = true
        settings.displayZoomControls = false
        // Lets the portal's passkey sign-in use this phone, once the college lists this app
        // on its server (see docs/passkey-request.md). Until then passkeys fail as before.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_AUTHENTICATION)) {
            WebSettingsCompat.setWebAuthenticationSupport(
                settings, WebSettingsCompat.WEB_AUTHENTICATION_SUPPORT_FOR_APP
            )
        }
        webViewClient = client
        webChromeClient = chrome
        setDownloadListener { url, userAgent, disposition, type, _ ->
            download(url, userAgent, disposition, type)
        }
    }

    /** The college logo on a plain background while the first page loads underneath. */
    private fun showSplash(root: FrameLayout) {
        if (Build.VERSION.SDK_INT >= 31) {
            holding = true
            val content = findViewById<View>(android.R.id.content)
            content.viewTreeObserver.addOnPreDrawListener(object : ViewTreeObserver.OnPreDrawListener {
                override fun onPreDraw(): Boolean {
                    if (holding) return false
                    content.viewTreeObserver.removeOnPreDrawListener(this)
                    return true
                }
            })
            root.postDelayed({ hideSplash() }, SPLASH_LIMIT_MS)
            return
        }
        val size = (192 * resources.displayMetrics.density).toInt()
        val cover = FrameLayout(this).apply {
            setBackgroundColor(getColor(R.color.background))
            isClickable = true
            val logo = ImageView(this@MainActivity)
            logo.setImageResource(R.drawable.splash_icon)
            addView(logo, FrameLayout.LayoutParams(size, size, Gravity.CENTER))
        }
        root.addView(cover)
        splash = cover
        cover.postDelayed({ hideSplash() }, SPLASH_LIMIT_MS)
    }

    private fun hideSplash() {
        if (holding) {
            holding = false
            root.invalidate()
        }
        val cover = splash ?: return
        splash = null
        cover.animate().alpha(0f).setStartDelay(120).setDuration(260)
            .withEndAction { root.removeView(cover) }.start()
    }

    /** A page that asks for a new window gets one inside the app, with a close button. */
    private fun openPopup(message: Message) {
        val popup = newWebView()
        val dialog = Dialog(this, android.R.style.Theme_DeviceDefault_DayNight)
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(screenColor(darkPage))
            addView(topBar(this@MainActivity, darkPage, "TCIOE", { popup.url?.let { openOutside(Uri.parse(it)) } }) { dialog.dismiss() })
            addView(popup, LinearLayout.LayoutParams(-1, 0, 1f))
        }
        fitSystemBars(content)
        dialog.setContentView(content)
        dialog.setOnDismissListener {
            popups.remove(popup)
            content.removeView(popup)
            popup.destroy()
        }
        popups[popup] = dialog
        dialog.window?.setWindowAnimations(R.style.Sheet)
        dialog.show()
        darkIconsIfLight(dialog, darkPage)
        (message.obj as WebView.WebViewTransport).webView = popup
        message.sendToTarget()
    }

    private fun openAbout() = showAbout(this, darkPage, ::openOutside) { updater.check(asked = true) }

    /** Says what the bug button is for before leaving the app. */
    private fun askReport() {
        choose(
            this, "Report a problem",
            "This is for problems with this app, not the college portal. It opens a new issue " +
                "on the app's GitHub page (github.com) in your browser. You need a GitHub account.",
            "Open GitHub" to { openOutside(Uri.parse(ISSUES)) },
            listOf("Cancel" to {}),
        )
    }

    private var board: NoticeBoard? = null

    private fun showNotices() {
        board?.close()
        board = NoticeBoard(
            this,
            darkPage,
            openFile = { url -> download(url, web.settings.userAgentString, null, null) },
            go = ::fromNotices,
        ).also { it.show() }
    }

    /** The header and bottom bar of Notices do what they do on every other page. */
    private fun fromNotices(to: String) {
        when (to) {
            "menu" -> {
                menuPath = "notices"
                sideMenu.show()
            }
            "report" -> askReport()
            "alerts" -> {
                board?.close()
                showAlerts()
            }
            else -> menuHost.open(to)
        }
    }

    /** Matches the status and navigation bars to the portal's own light or dark page. */
    private fun paintSystemBars(color: Int) {
        darkPage = Color.luminance(color) < 0.4f
        Look.remember(this, darkPage)
        root.setBackgroundColor(color)
        window.statusBarColor = color
        window.navigationBarColor = color
        if (Build.VERSION.SDK_INT >= 30) {
            val light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            val icons = Runnable { window.insetsController?.setSystemBarsAppearance(if (darkPage) 0 else light, light) }
            // The status icons turn with the fade, not while the old screen still shows.
            if (themeCover == null) icons.run() else root.postDelayed(icons, 250)
        }
    }

    private var themeCover: View? = null

    /**
     * Switches light and dark behind a picture of the screen as it was, which then fades away.
     * The page and the phone's bars are one picture, so they change as one.
     */
    private fun fadeTheme() {
        if (themeCover != null) return
        val flip = { web.evaluateJavascript("window.tcioeFlip && window.tcioeFlip()", null) }
        val screen = window.decorView as ViewGroup
        if (screen.width == 0 || screen.height == 0) return flip()
        val shot = Bitmap.createBitmap(screen.width, screen.height, Bitmap.Config.ARGB_8888)
        runCatching {
            PixelCopy.request(window, shot, { result ->
                if (result != PixelCopy.SUCCESS) {
                    flip()
                    return@request
                }
                val cover = ImageView(this)
                cover.setImageBitmap(shot)
                themeCover = cover
                screen.addView(cover, ViewGroup.LayoutParams(-1, -1))
                flip()
                // Long enough for the page to have drawn itself in the new colours underneath.
                cover.postDelayed({
                    cover.animate().alpha(0f).setDuration(220).withEndAction {
                        screen.removeView(cover)
                        themeCover = null
                    }
                }, 180)
            }, Handler(Looper.getMainLooper()))
        }.onFailure { flip() }
    }

    /** The web view's copies of pages grow without asking; past the limit they are fetched again. */
    private fun trimStorage() {
        val kept = File(cacheDir, "WebView").walk().filter { it.isFile }.sumOf { it.length() }
        if (kept > CACHE_LIMIT) web.clearCache(true)
    }

    private fun say(text: String) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()

    private fun remind() {
        Reminders.set(this, true)
        if (Reminders.count(this) > 0) say("You will be told 10 minutes before each class")
        // Nothing read yet: opening the routine reads it.
        else if (errorView.visibility == View.VISIBLE) say("Open Routine once when online to set the reminders")
        else web.evaluateJavascript("window.next && window.next.router.push('/routine')", null)
    }

    private fun mayNotify() = Build.VERSION.SDK_INT < 33 ||
        checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    private fun switchAlerts() {
        val on = !Alerts.on(this)
        Alerts.set(this, on)
        if (on && !mayNotify()) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), ASK_ALERTS)
        say(if (on) "New portal alerts will pop up" else "Alert pop-ups are off")
    }

    private fun switchReminders() {
        if (Reminders.on(this)) {
            Reminders.set(this, false)
            say("Reminder is off")
        } else if (!mayNotify()) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), ASK_NOTIFY)
        } else {
            remind()
        }
    }

    private fun confirmSignOut() {
        choose(
            this, "Sign out?", "Removes your sign-in and saved copies from this phone.",
            "Sign out" to {
                Reminders.clear(this)
                Alerts.forget(this)
                savedPages.clear()
                startup.forget()
                getSharedPreferences("notices", MODE_PRIVATE).edit().remove("course").apply()
                failedUrl = null
                // The portal ends the session on its side when its page is there to do it.
                web.evaluateJavascript("!!(window.tcioeLogOut && window.tcioeLogOut())") { pressed ->
                    if (pressed != "true" || errorView.visibility == View.VISIBLE) {
                        CookieManager.getInstance().removeAllCookies(null)
                        CookieManager.getInstance().flush()
                        web.loadUrl(HOME)
                    }
                }
            },
            listOf("Cancel" to {}),
        )
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        sideMenu.refresh()
        if (requestCode != ASK_NOTIFY) return
        if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) remind()
        else say("Allow notifications for TCIOE in the phone's settings to get reminders")
    }

    private fun back() {
        // On the error screen, back means "take me Home" when something else failed to load.
        if (errorView.visibility == View.VISIBLE && web.url != HOME) {
            web.loadUrl(HOME)
            return
        }
        // Back closes an open menu or panel first, then goes back a page, and asks before leaving.
        web.evaluateJavascript("!!(window.tcioeBack && window.tcioeBack())") { handled ->
            if (handled == "true") return@evaluateJavascript
            if (web.canGoBack()) {
                web.goBack()
            } else if (SystemClock.elapsedRealtime() - lastBack < 2000) {
                finish()
            } else {
                lastBack = SystemClock.elapsedRealtime()
                Toast.makeText(this, "Press back again to exit", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun reload() {
        spinner.visibility = View.VISIBLE
        // A slow portal leaves a reload blank for many seconds: Home's picture stands in.
        if (errorView.visibility != View.VISIBLE && Uri.parse(web.url.orEmpty()).path == "/dashboard") startup.show(root)
        // After a failure, open that address afresh: reload() can repeat the wrong history entry.
        val failed = failedUrl
        when {
            failed != null -> web.loadUrl(failed)
            web.url == null -> web.loadUrl(HOME)
            else -> web.reload()
        }
    }

    /** While the error screen is up, keeps trying: after 3, 6, 12, 24, then every 30 seconds. */
    private fun waitToRetry() {
        root.removeCallbacks(tryAgain)
        if (!onScreen) return
        root.postDelayed(tryAgain, minOf(3_000L shl waits, 30_000L))
        if (waits < 4) waits++
    }

    /** Whether internet works right now, not merely that Wi-Fi is joined. */
    private fun internetWorks(): Boolean {
        val manager = getSystemService(ConnectivityManager::class.java)
        return manager.getNetworkCapabilities(manager.activeNetwork)
            ?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true
    }

    /** What the app's side menu shows, and what picking something in it does. */
    // The page the menu was asked for from, which the web view can be slow to learn.
    private var menuPath: String? = null
    private val menuHost = object : SideMenu.Host {
        override fun state() = JSONObject()
            .put("dark", Look.dark(this@MainActivity))
            .put("offline", !internetWorks())
            .put("alerts", Alerts.on(this@MainActivity))
            .put("reminder", Reminders.on(this@MainActivity))
            .put("current", menuPath ?: Uri.parse(web.url.orEmpty()).path.orEmpty())
            .apply { if (appLock.supported) put("lock", appLock.enabled) }

        override fun saved(path: String) = savedPages.has(path)

        override fun open(path: String) {
            board?.close()
            if (!path.startsWith("/")) {
                val link = Uri.parse(path)
                if (link.scheme == "https") openOutside(link)
                return
            }
            val address = FRONT + path.removePrefix("/")
            val offline = !internetWorks()
            // With no live page to go from, the kept copy is the quickest answer.
            if (errorView.visibility == View.VISIBLE || startup.showing || Uri.parse(web.url.orEmpty()).host != Uri.parse(HOME).host) {
                if (!((offline || startup.showing) && savedPages.open(path))) web.loadUrl(address)
                return
            }
            web.evaluateJavascript("!!(window.tcioeGo && window.tcioeGo(${JSONObject.quote(path)}))") { went ->
                if (went != "true" && !(offline && savedPages.open(path))) web.loadUrl(address)
            }
        }

        override fun switch(name: String) {
            when (name) {
                "alerts" -> switchAlerts()
                "reminder" -> switchReminders()
                "lock" -> appLock.toggle()
            }
        }

        override fun about() = openAbout()

        override fun logOut() = confirmSignOut()
    }

    /** Brings a hidden view back once it holds a real page again. */
    private fun reveal(view: WebView) {
        view.evaluateJavascript("location.protocol") { if (it == "\"https:\"" && !serverError) view.alpha = 1f }
    }

    private inner class ScrollReport {
        @JavascriptInterface
        fun touched(atTop: Boolean) {
            pageAtTop = atTop
        }

        @JavascriptInterface
        fun openNotices() = runOnUiThread { showNotices() }

        @JavascriptInterface
        fun online(): Boolean = internetWorks()

        @JavascriptInterface
        fun switchTheme() = runOnUiThread { fadeTheme() }

        @JavascriptInterface
        fun needsFont(): Boolean = !NoticeBoard.font(this@MainActivity).exists()

        @JavascriptInterface
        fun saveFont(base64: String) = NoticeBoard.keepFont(this@MainActivity, base64)

        /** The portal's page crashed: load it again, twice a minute at most. */
        @JavascriptInterface
        fun crashed(cause: String) = runOnUiThread {
            Log.w("TCIOE", "Portal page crashed: ${cause.take(300)}")
            val now = SystemClock.elapsedRealtime()
            if (now - crashedAt > 60_000) crashes = 0
            crashedAt = now
            web.alpha = 0f
            if (++crashes <= 2) reload()
            else {
                failedUrl = web.url
                failure = "The portal's page keeps stopping with a script error."
                showError()
            }
        }

        @JavascriptInterface
        fun menu(path: String) = runOnUiThread {
            menuPath = path
            sideMenu.show()
        }

        /** The portal's menu entries, for the app's own menu. */
        @JavascriptInterface
        fun sideMenu(json: String) = sideMenu.remember(json)

        @JavascriptInterface
        fun savePage(path: String) = runOnUiThread { savedPages.save(web, path) }

        @JavascriptInterface
        fun signedOut() = runOnUiThread {
            savedPages.clear()
            Alerts.forget(this@MainActivity)
            notices().edit().remove("course").apply()
        }

        /** The student's course, read from their account, so notices can be picked for them. */
        @JavascriptInterface
        fun course(): String = notices().getString("course", "") ?: ""

        @JavascriptInterface
        fun setCourse(code: String) = notices().edit().putString("course", code).apply()

        private fun notices() = getSharedPreferences("notices", MODE_PRIVATE)

        @JavascriptInterface
        fun about() = runOnUiThread { openAbout() }

        /** True when the link was handed to another app, so the page must not also open it. */
        @JavascriptInterface
        fun openElsewhere(address: String): Boolean = openInApp(this@MainActivity, address)

        /** For what only the browser can do, such as adding a passkey. */
        @JavascriptInterface
        fun openInBrowser(address: String) {
            val url = Uri.parse(address)
            if (url.scheme == "https" && isCollegeHost(url.host)) runOnUiThread { openOutside(url) }
        }

        @JavascriptInterface
        fun alertsChanged() = runOnUiThread {
            if (Uri.parse(web.url.orEmpty()).host != "portal.tcioe.edu.np") return@runOnUiThread
            // Asked for once, when there are first alerts to announce.
            val asked = getSharedPreferences("alerts", MODE_PRIVATE)
            if (Build.VERSION.SDK_INT >= 33 && !asked.getBoolean("asked", false) &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) {
                asked.edit().putBoolean("asked", true).apply()
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), ASK_ALERTS)
            }
            web.evaluateJavascript(Alerts.READ) { Alerts.seen(this@MainActivity, it ?: "[]") }
            offerAutostart()
        }

        @JavascriptInterface
        fun reminderOn(): Boolean = Reminders.on(this@MainActivity)

        @JavascriptInterface
        fun toggleReminders() = runOnUiThread { switchReminders() }

        /** The weekly classes as the Routine page lists them. */
        @JavascriptInterface
        fun routine(json: String) = Reminders.routine(this@MainActivity, json)

        @JavascriptInterface
        fun todos(): String = Todos.list(this@MainActivity)

        @JavascriptInterface
        fun saveTodos(json: String) = Todos.save(this@MainActivity, json)

        /** A task was given a reminder, which needs permission to be shown. */
        @JavascriptInterface
        fun askNotify() = runOnUiThread {
            if (Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), ASK_TODO)
            }
        }

        @JavascriptInterface
        fun logOut() = runOnUiThread {
            Reminders.clear(this@MainActivity)
            startup.forget()
        }

        /** The page has something on screen, so the start-up picture can go. */
        @JavascriptInterface
        fun painted() = runOnUiThread {
            spinner.visibility = View.GONE
            startup.hide()
            // Keep Home's picture as soon as it has settled, not only on leaving the app.
            root.removeCallbacks(keepPicture)
            root.postDelayed(keepPicture, 3_000)
        }

        @JavascriptInterface
        fun reportProblem() = runOnUiThread { askReport() }

        @JavascriptInterface
        fun colors(red: Int, green: Int, blue: Int) = runOnUiThread { paintSystemBars(Color.rgb(red, green, blue)) }
    }

    private val client = object : WebViewClient() {
        /** The page's process can die on its own, for example when memory runs out. Start over. */
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            Repair.noteCrash(this@MainActivity)
            Repair.restart(this@MainActivity)
            return true
        }

        /** College pages stay in the app. Links the user taps to other sites open in the browser. */
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val url = request.url
            if (isBlocked(url.host)) return true
            if (view !== web && !isCollegeHost(url.host) && url.host != "accounts.google.com" && openInApp(this@MainActivity, url.toString())) {
                if (view.url == null) popups[view]?.dismiss()
                return true
            }
            val isWeb = url.scheme == "https" || url.scheme == "http"
            if (isWeb && !(!isCollegeHost(url.host) && request.hasGesture())) return false
            openOutside(url)
            // A popup opened only to leave the app has nothing left to show.
            if (view !== web && view.url == null) popups[view]?.dismiss()
            return true
        }

        override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
            if (view === web) serverError = false
            if (view === web && !refresh.isRefreshing) spinner.visibility = View.VISIBLE
        }

        override fun onPageCommitVisible(view: WebView, url: String) {
            if (view === web) startup.pageArrived()
            if (view !== web) return
            val path = Uri.parse(url).path.orEmpty()
            if (path == "/" || path.startsWith("/login")) startup.forget()
            // Opening the app signed out lands on the bare sign-in page; start at the portal's
            // home page instead, keeping the splash up until that is drawn.
            val address = Uri.parse(url)
            if (address.path == "/login" && address.getQueryParameter("callbackUrl") == "/dashboard") {
                toFront = true
                view.loadUrl(FRONT)
                return
            }
            // Add the app's layout with the first frame, so it does not pop in later.
            view.evaluateJavascript(pageScript, null)
            reveal(view)
            hideSplash()
        }

        override fun onPageFinished(view: WebView, url: String) {
            if (view !== web) return
            view.evaluateJavascript(pageScript, null)
            startup.hide()
            if (toFront && url == FRONT) {
                toFront = false
                view.clearHistory()
            }
            // Going back from the dashboard must not walk into the finished sign-in pages.
            if (Uri.parse(url).path == "/dashboard") view.clearHistory()
            spinner.visibility = View.GONE
            refresh.isRefreshing = false
            // Only a real page clears the error screen; Android's own error page is not https.
            view.evaluateJavascript("location.protocol") {
                if (it == "\"https:\"" && !serverError) {
                    view.alpha = 1f
                    retried = false
                    if (errorView.visibility == View.VISIBLE) savedPages.close()
                    errorView.visibility = View.GONE
                    waits = 0
                    tapped = false
                    failedUrl = null
                    root.removeCallbacks(tryAgain)
                }
            }
        }

        /** The portal's server failing sends its own bare page: ours explains it instead. */
        override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
            if (view !== web || !request.isForMainFrame || response.statusCode < 500) return
            serverError = true
            failure = "The college server answered with error ${response.statusCode}."
            view.alpha = 0f
            failedUrl = request.url.toString()
            refresh.isRefreshing = false
            spinner.visibility = View.GONE
            hideSplash()
            showError()
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (!request.isForMainFrame) return
            // Android's own "Webpage not available" page is never shown.
            view.alpha = 0f
            if (view !== web) {
                view.post { popups[view]?.dismiss() }
                Toast.makeText(this@MainActivity, "Couldn't open that page. Check your connection.", Toast.LENGTH_LONG).show()
                return
            }
            failedUrl = request.url.toString()
            failure = when (error.errorCode) {
                ERROR_TIMEOUT -> "The connection to the college server timed out."
                ERROR_HOST_LOOKUP -> "The portal's address could not be found."
                ERROR_CONNECT -> "The college server refused the connection."
                ERROR_FAILED_SSL_HANDSHAKE -> "A secure connection could not be made."
                else -> "The connection failed: " +
                    error.description.toString().removePrefix("net::ERR_").replace('_', ' ').lowercase() + "."
            }
            refresh.isRefreshing = false
            hideSplash()
            // One quiet second try first: most failures are a single dropped request.
            spinner.visibility = if (retried) View.GONE else View.VISIBLE
            if (!retried) {
                retried = true
                view.postDelayed({ reload() }, 1500)
            } else {
                showError()
            }
        }
    }

    private val chrome = object : WebChromeClient() {
        override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message): Boolean {
            if (!isUserGesture) return false
            openPopup(resultMsg)
            return true
        }

        override fun onCloseWindow(window: WebView) {
            popups[window]?.dismiss()
        }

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
        downloads.start(request)
        Toast.makeText(this, "Downloading $name", Toast.LENGTH_SHORT).show()
    }

    /** Rebuilt each time, so it matches the theme and says what is wrong now. */
    private fun showError() {
        val online = getSystemService(ConnectivityManager::class.java).activeNetwork != null
        val look = Palette(Look.dark(this))
        errorView.removeAllViews()
        errorView.addView(
            statusScreen(
                this, look, R.drawable.ic_offline,
                if (online) "Couldn't reach the portal" else "You're offline",
                (if (online) "${failure ?: "The college server did not answer."} It usually works on a second try."
                else "The page will load by itself when the connection is back."),
                "Try again" to {
                    tapped = true
                    reload()
                },
                listOf(
                    "Menu" to {
                        menuPath = null
                        sideMenu.show()
                    },
                    "Saved notices" to { showNotices() },
                ),
            )
        )
        startup.hide()
        // Better than a bare error: the kept copy of that page, which is marked as offline.
        if (errorView.visibility != View.VISIBLE && onScreen && !appLock.locked) {
            val path = failedUrl?.let { Uri.parse(it).path }
            if (path == null || !savedPages.open(path)) savedPages.open("/dashboard")
        }
        errorView.visibility = View.VISIBLE
        // The screen looks the same after a failed tap, so say that it did try.
        if (tapped) Toast.makeText(this, "Still can't connect", Toast.LENGTH_SHORT).show()
        tapped = false
        waitToRetry()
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
