package com.raqamzero.tapflow.accessibility

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.abs

class TapFlowOverlayService : Service() {

  companion object {
    const val ACTION_SHOW_RECORDER = "com.raqamzero.tapflow.SHOW_RECORDER"
    const val ACTION_SHOW_PLAYBACK = "com.raqamzero.tapflow.SHOW_PLAYBACK"
    const val ACTION_HIDE = "com.raqamzero.tapflow.HIDE_OVERLAY"
    private const val CHANNEL_ID = "tapflow_hud_channel"
    private const val NOTIFICATION_ID = 7741
  }

  private lateinit var windowManager: WindowManager
  private val mainHandler = Handler(Looper.getMainLooper())

  private var hudContainer: LinearLayout? = null
  private var hudParams: WindowManager.LayoutParams? = null
  private var statusDot: View? = null
  private var statusLabel: TextView? = null
  private var pauseBtn: TextView? = null
  private var primaryBtn: TextView? = null
  private var cancelBtn: TextView? = null
  private var mode: String = "recorder"

  override fun onCreate() {
    super.onCreate()
    windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
    TapFlowBridge.overlayService = this
    ensureNotificationChannel()
    startForeground(NOTIFICATION_ID, buildNotification("TapFlow HUD active"))
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_SHOW_RECORDER -> {
        mode = "recorder"
        showHud()
        updateHudState()
      }
      ACTION_SHOW_PLAYBACK -> {
        mode = "playback"
        showHud()
        updateHudState()
      }
      ACTION_HIDE -> {
        removeHud()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
      }
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    removeHud()
    TapFlowBridge.overlayService = null
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun dp(value: Int): Int = TypedValue.applyDimension(
    TypedValue.COMPLEX_UNIT_DIP,
    value.toFloat(),
    resources.displayMetrics
  ).toInt()

  private fun showHud() {
    mainHandler.post {
      if (hudContainer != null) return@post

      val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      } else {
        @Suppress("DEPRECATION")
        WindowManager.LayoutParams.TYPE_PHONE
      }

      val params = WindowManager.LayoutParams(
        WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.WRAP_CONTENT,
        overlayType,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.TRANSLUCENT
      ).apply {
        gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
        y = dp(48)
      }

      val pillBg = GradientDrawable().apply {
        setColor(Color.parseColor("#EE141414"))
        cornerRadius = dp(999).toFloat()
        setStroke(dp(1), Color.parseColor("#2E2E2E"))
      }

      val root = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        background = pillBg
        setPadding(dp(14), dp(8), dp(10), dp(8))
      }

      val dot = View(this).apply {
        background = GradientDrawable().apply {
          shape = GradientDrawable.OVAL
          setColor(Color.parseColor("#C7FF00"))
        }
        layoutParams = LinearLayout.LayoutParams(dp(9), dp(9)).apply {
          marginEnd = dp(8)
        }
      }

      val label = TextView(this).apply {
        text = "REC • 0"
        setTextColor(Color.WHITE)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
        setTypeface(Typeface.SANS_SERIF, Typeface.BOLD_ITALIC)
        layoutParams = LinearLayout.LayoutParams(
          LinearLayout.LayoutParams.WRAP_CONTENT,
          LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply {
          marginEnd = dp(10)
        }
      }

      val pauseButton = createPillButton("❚❚", "#1F1F1F", "#FFFFFF") {
        if (mode == "recorder") {
          if (TapFlowBridge.isRecordingPaused) {
            TapFlowBridge.resumeRecordingSession()
          } else {
            TapFlowBridge.pauseRecordingSession()
          }
        } else {
          if (TapFlowBridge.isPlaybackPaused) {
            TapFlowBridge.accessibilityService?.resumePlayback()
          } else {
            TapFlowBridge.accessibilityService?.pausePlayback()
          }
        }
      }

      val confirmOrStop = createPillButton("Confirm", "#C7FF00", "#000000") {
        if (mode == "recorder") {
          TapFlowBridge.confirmRecordingSession()
          bringHostAppToForeground()
          removeHud()
          stopForeground(STOP_FOREGROUND_REMOVE)
          stopSelf()
        } else {
          TapFlowBridge.accessibilityService?.stopPlayback()
          removeHud()
          stopForeground(STOP_FOREGROUND_REMOVE)
          stopSelf()
        }
      }

      val closeButton = createPillButton("✕", "#262626", "#A1A1A1") {
        if (mode == "recorder") {
          TapFlowBridge.cancelRecordingSession()
        } else {
          TapFlowBridge.accessibilityService?.stopPlayback()
        }
        removeHud()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
      }

      root.addView(dot)
      root.addView(label)
      root.addView(pauseButton)
      root.addView(confirmOrStop)
      root.addView(closeButton)

      attachDragListener(root, params)

      hudParams = params
      hudContainer = root
      statusDot = dot
      statusLabel = label
      pauseBtn = pauseButton
      primaryBtn = confirmOrStop
      cancelBtn = closeButton

      try {
        windowManager.addView(root, params)
      } catch (_: Exception) {
        hudContainer = null
      }
    }
  }

  private fun createPillButton(
    textValue: String,
    bgHex: String,
    fgHex: String,
    onTap: () -> Unit
  ): TextView {
    return TextView(this).apply {
      text = textValue
      setTextColor(Color.parseColor(fgHex))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      setTypeface(Typeface.SANS_SERIF, Typeface.BOLD)
      gravity = Gravity.CENTER
      background = GradientDrawable().apply {
        setColor(Color.parseColor(bgHex))
        cornerRadius = dp(999).toFloat()
      }
      setPadding(dp(12), dp(6), dp(12), dp(6))
      layoutParams = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.WRAP_CONTENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
      ).apply {
        marginStart = dp(6)
      }
      setOnClickListener { onTap() }
    }
  }

  private fun attachDragListener(view: View, params: WindowManager.LayoutParams) {
    var initialX = 0
    var initialY = 0
    var initialTouchX = 0f
    var initialTouchY = 0f
    var dragging = false

    view.setOnTouchListener { _, event ->
      when (event.action) {
        MotionEvent.ACTION_DOWN -> {
          initialX = params.x
          initialY = params.y
          initialTouchX = event.rawX
          initialTouchY = event.rawY
          dragging = false
          false
        }
        MotionEvent.ACTION_MOVE -> {
          val dx = (event.rawX - initialTouchX).toInt()
          val dy = (event.rawY - initialTouchY).toInt()
          if (abs(dx) > 8 || abs(dy) > 8) {
            dragging = true
            params.x = initialX + dx
            params.y = initialY - dy
            try {
              windowManager.updateViewLayout(view, params)
            } catch (_: Exception) {
            }
          }
          dragging
        }
        else -> false
      }
    }
  }

  fun updateHudState() {
    mainHandler.post {
      if (hudContainer == null) return@post
      if (mode == "recorder") {
        val count = TapFlowBridge.capturedActions.size
        val paused = TapFlowBridge.isRecordingPaused
        statusLabel?.text = if (paused) "PAUSED • $count" else "REC • $count"
        pauseBtn?.text = if (paused) "▶" else "❚❚"
        primaryBtn?.text = "Confirm"
        (primaryBtn?.background as? GradientDrawable)?.setColor(Color.parseColor("#C7FF00"))
        primaryBtn?.setTextColor(Color.BLACK)
        (statusDot?.background as? GradientDrawable)?.setColor(
          Color.parseColor(if (paused) "#F59E0B" else "#FF5555")
        )
      } else {
        val paused = TapFlowBridge.isPlaybackPaused
        pauseBtn?.text = if (paused) "▶" else "❚❚"
        primaryBtn?.text = "Stop"
        (primaryBtn?.background as? GradientDrawable)?.setColor(Color.parseColor("#FF5555"))
        primaryBtn?.setTextColor(Color.WHITE)
        (statusDot?.background as? GradientDrawable)?.setColor(
          Color.parseColor(if (paused) "#F59E0B" else "#C7FF00")
        )
      }
    }
  }

  fun updatePlaybackProgress(step: Int, total: Int, loop: Int, totalLoops: Int) {
    mainHandler.post {
      val loopSuffix = if (totalLoops == 0) " • ∞" else if (totalLoops > 1) " • $loop/$totalLoops" else ""
      statusLabel?.text = "PLAY $step/$total$loopSuffix"
    }
  }

  fun showTouchMarker(x: Float, y: Float) {
    mainHandler.post {
      val size = dp(44)
      val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      } else {
        @Suppress("DEPRECATION")
        WindowManager.LayoutParams.TYPE_PHONE
      }

      val markerParams = WindowManager.LayoutParams(
        size,
        size,
        overlayType,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
          WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
          WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.TRANSLUCENT
      ).apply {
        gravity = Gravity.TOP or Gravity.START
        this.x = (x - size / 2f).toInt()
        this.y = (y - size / 2f).toInt()
      }

      val marker = View(this).apply {
        background = GradientDrawable().apply {
          shape = GradientDrawable.OVAL
          setColor(Color.parseColor("#33C7FF00"))
          setStroke(dp(2), Color.parseColor("#C7FF00"))
        }
      }

      try {
        windowManager.addView(marker, markerParams)
        mainHandler.postDelayed({
          try {
            windowManager.removeView(marker)
          } catch (_: Exception) {
          }
        }, 320L)
      } catch (_: Exception) {
      }
    }
  }

  fun finishAndReturnToApp() {
    mainHandler.post {
      removeHud()
      bringHostAppToForeground()
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
    }
  }

  private fun bringHostAppToForeground() {
    val launchIntent = packageManager.getLaunchIntentForPackage(applicationContext.packageName)
    if (launchIntent != null) {
      launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      startActivity(launchIntent)
    }
  }

  private fun removeHud() {
    mainHandler.post {
      hudContainer?.let { view ->
        try {
          windowManager.removeView(view)
        } catch (_: Exception) {
        }
      }
      hudContainer = null
    }
  }

  private fun ensureNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val manager = getSystemService(NotificationManager::class.java)
      val channel = NotificationChannel(
        CHANNEL_ID,
        "TapFlow Floating Controller",
        NotificationManager.IMPORTANCE_LOW
      )
      manager.createNotificationChannel(channel)
    }
  }

  private fun buildNotification(content: String): Notification {
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    return builder
      .setContentTitle("TapFlow")
      .setContentText(content)
      .setSmallIcon(android.R.drawable.ic_media_play)
      .setOngoing(true)
      .build()
  }
}
