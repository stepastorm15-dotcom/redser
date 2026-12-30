package com.redser.aimini

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceError
import android.webkit.WebSettings
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.abs

class OverlayService : Service() {
    private lateinit var wm: WindowManager
    private var panel: LinearLayout? = null
    private var bubble: TextView? = null
    private var panelParams: WindowManager.LayoutParams? = null
    private var bubbleParams: WindowManager.LayoutParams? = null
    private var compactMode = false

    override fun onCreate() {
        super.onCreate()
        val channelId = "redser_overlay"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getSystemService(NotificationManager::class.java).createNotificationChannel(
                NotificationChannel(channelId, "Плавающий ChatGPT", NotificationManager.IMPORTANCE_LOW)
            )
        }
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, channelId)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }
        startForeground(
            1,
            builder.setContentTitle("Redser AI Mini")
                .setContentText("Плавающее окно ChatGPT работает")
                .setSmallIcon(android.R.drawable.ic_menu_view)
                .setOngoing(true)
                .build()
        )
        wm = getSystemService(WINDOW_SERVICE) as WindowManager
        createPanel()
        showPanel()
    }

    private fun overlayParams(width: Int, height: Int) =
        WindowManager.LayoutParams(
            width,
            height,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE.let { 0 },
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = dp(12)
            y = dp(100)
        }

    private fun createPanel() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(25, 34, 29))
            elevation = dp(8).toFloat()
        }
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.rgb(39, 57, 45))
        }
        val handle = TextView(this).apply {
            text = "  ChatGPT  ·  держи здесь, чтобы двигать"
            setTextColor(Color.WHITE)
            textSize = 12f
            setPadding(dp(8), dp(12), dp(4), dp(12))
        }
        val minimize = Button(this).apply {
            text = "−"
            contentDescription = "Свернуть окно"
            setOnClickListener { showBubble() }
        }
        val resize = Button(this).apply {
            text = "▣"
            contentDescription = "Уменьшить или восстановить размер окна"
            setOnClickListener { togglePanelSize() }
        }
        val close = Button(this).apply {
            text = "×"
            contentDescription = "Закрыть плавающее окно"
            setOnClickListener { stopSelf() }
        }
        bar.addView(handle, LinearLayout.LayoutParams(0, -2, 1f))
        bar.addView(minimize, LinearLayout.LayoutParams(-2, -2))
        bar.addView(resize, LinearLayout.LayoutParams(-2, -2))
        bar.addView(close, LinearLayout.LayoutParams(-2, -2))
        var cacheMissRetries = 0
        val web = WebView(this).apply {
            settings.cacheMode = WebSettings.LOAD_NO_CACHE
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.loadsImagesAutomatically = true
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            webViewClient = object : WebViewClient() {
                override fun onReceivedError(
                    view: WebView,
                    request: WebResourceRequest,
                    error: WebResourceError
                ) {
                    super.onReceivedError(view, request, error)
                    if (request.isForMainFrame && error.errorCode == ERROR_CACHE_MISS && cacheMissRetries < 1) {
                        cacheMissRetries++
                        view.settings.cacheMode = WebSettings.LOAD_NO_CACHE
                        view.postDelayed({ view.loadUrl("https://chatgpt.com/") }, 700)
                    }
                }

                override fun onPageFinished(view: WebView, url: String) {
                    super.onPageFinished(view, url)
                    if (url.startsWith("https://chatgpt.com")) cacheMissRetries = 0
                }
            }
            webChromeClient = WebChromeClient()
            loadUrl("https://chatgpt.com/")
        }
        root.addView(bar, LinearLayout.LayoutParams(-1, -2))
        root.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
        panel = root
        panelParams = overlayParams(dp(350), dp(560))
        installDrag(handle, panelParams!!, root)
    }

    private fun togglePanelSize() {
        val root = panel ?: return
        val params = panelParams ?: return
        compactMode = !compactMode
        params.width = dp(if (compactMode) 300 else 350)
        params.height = dp(if (compactMode) 400 else 560)
        if (root.parent != null) {
            try {
                wm.updateViewLayout(root, params)
            } catch (_: IllegalArgumentException) {
            } catch (_: WindowManager.BadTokenException) {
            }
        }
    }

    private fun showPanel() {
        val root = panel ?: return
        if (root.parent == null) {
            bubble?.let { if (it.parent != null) wm.removeView(it) }
            val p = panelParams ?: overlayParams(dp(350), dp(560)).also { panelParams = it }
            wm.addView(root, p)
        }
    }

    private fun showBubble() {
        val root = panel ?: return
        if (root.parent != null) wm.removeView(root)
        val chip = bubble ?: TextView(this).apply {
            text = "GPT"
            textSize = 15f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.rgb(39, 105, 70))
            elevation = dp(8).toFloat()
            contentDescription = "Открыть ChatGPT"
            bubble = this
        }
        if (chip.parent == null) {
            val p = bubbleParams ?: overlayParams(dp(60), dp(60)).also { bubbleParams = it }
            installDrag(chip, p, chip) { showPanel() }
            wm.addView(chip, p)
        }
    }

    // A tap opens the bubble. Movement starts only after the finger travels past touch slop.
    // The listener is attached only to the visible handle/bubble, never to the whole screen.
    private fun installDrag(
        touchTarget: View,
        params: WindowManager.LayoutParams,
        movingView: View,
        onTap: (() -> Unit)? = null
    ) {
        var downX = 0f
        var downY = 0f
        var startX = 0
        var startY = 0
        var dragging = false
        val slop = dp(8)
        touchTarget.setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    downX = event.rawX
                    downY = event.rawY
                    startX = params.x
                    startY = params.y
                    dragging = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = event.rawX - downX
                    val dy = event.rawY - downY
                    if (dragging || abs(dx) > slop || abs(dy) > slop) {
                        dragging = true
                        val maxX = (resources.displayMetrics.widthPixels - movingView.width).coerceAtLeast(0)
                        val maxY = (resources.displayMetrics.heightPixels - movingView.height).coerceAtLeast(0)
                        params.x = (startX - dx.toInt()).coerceIn(0, maxX)
                        params.y = (startY + dy.toInt()).coerceIn(0, maxY)
                        try {
                            wm.updateViewLayout(movingView, params)
                        } catch (_: IllegalArgumentException) {
                        } catch (_: WindowManager.BadTokenException) {
                        }
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!dragging) onTap?.invoke()
                    true
                }
                MotionEvent.ACTION_CANCEL -> true
                else -> true
            }
        }
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        panel?.let { if (it.parent != null) wm.removeView(it) }
        bubble?.let { if (it.parent != null) wm.removeView(it) }
        panel = null
        bubble = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}