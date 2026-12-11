package com.raqamzero.tapflow.accessibility

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.DisplayMetrics
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import kotlin.math.abs
import kotlin.math.hypot

class TapFlowOverlayService : Service() {

  companion object {
    const val ACTION_SHOW_RECORDER = "com.raqamzero.tapflow.SHOW_RECORDER"
    const val ACTION_SHOW_PLAYBACK = "com.raqamzero.tapflow.SHOW_PLAYBACK"
    const val ACTION_HIDE = "com.raqamzero.tapflow.HIDE_OVERLAY"
    private const val CHANNEL_ID = "tapflow_hud_channel"
    private const val NOTIFICATION_ID = 7741
  }

  private enum class HudIcon {
    CAPTURE_ON,
    KEYBOARD_PASS,
    PAUSE,
    PLAY,
    CHECK,
    STOP,
    CLOSE,
  }

  private lateinit var windowManager: WindowManager
  private val mainHandler = Handler(Looper.getMainLooper())

  private var captureLayer: View? = null
  private var captureParams: WindowManager.LayoutParams? = null

  private var hudContainer: LinearLayout? = null
  private var hudParams: WindowManager.LayoutParams? = null
  private var statusDot: View? = null
  private var statusLabel: TextView? = null
  private var captureToggleBtn: HudIconButton? = null
  private var pauseBtn: HudIconButton? = null
  private var primaryBtn: HudIconButton? = null
  private var cancelBtn: HudIconButton? = null

  private var mode: String = "recorder"
  private var touchCaptureEnabled: Boolean = true
  private var rearmRunnable: Runnable? = null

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
        touchCaptureEnabled = true
        TapFlowBridge.isTouchCaptureActive = true
        showCaptureLayer()
        showHud()
        updateHudState()
      }
      ACTION_SHOW_PLAYBACK -> {
        mode = "playback"
        touchCaptureEnabled = false
        TapFlowBridge.isTouchCaptureActive = false
        removeCaptureLayer()
        showHud()
        updateHudState()
      }
      ACTION_HIDE -> {
        removeCaptureLayer()
        removeHud()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
      }
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    removeCaptureLayer()
    removeHud()
    TapFlowBridge.isTouchCaptureActive = false
    TapFlowBridge.isForwardingTouch = false
    TapFlowBridge.overlayService = null
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun dp(value: Int): Int = TypedValue.applyDimension(
    TypedValue.COMPLEX_UNIT_DIP,
    value.toFloat(),
    resources.displayMetrics
  ).toInt()

  private fun dpF(value: Float): Float = TypedValue.applyDimension(
    TypedValue.COMPLEX_UNIT_DIP,
    value,
    resources.displayMetrics
  )

  private fun overlayWindowType(): Int = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
  } else {
    @Suppress("DEPRECATION")
    WindowManager.LayoutParams.TYPE_PHONE
  }

  private fun getScreenDimensions(): Pair<Int, Int> {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val bounds = windowManager.currentWindowMetrics.bounds
      Pair(bounds.width().coerceAtLeast(1), bounds.height().coerceAtLeast(1))
    } else {
      val metrics = DisplayMetrics()
      @Suppress("DEPRECATION")
      windowManager.defaultDisplay.getRealMetrics(metrics)
      Pair(metrics.widthPixels.coerceAtLeast(1), metrics.heightPixels.coerceAtLeast(1))
    }
  }

  // Full-screen transparent capture sheet placed beneath the HUD to capture every raw touch & swipe.
  private fun showCaptureLayer() {
    mainHandler.post {
      if (captureLayer != null) {
        syncCaptureLayerState()
        return@post
      }

      val params = WindowManager.LayoutParams(
        WindowManager.LayoutParams.MATCH_PARENT,
        WindowManager.LayoutParams.MATCH_PARENT,
        overlayWindowType(),
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
          WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
          WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
        PixelFormat.TRANSLUCENT
      ).apply {
        gravity = Gravity.TOP or Gravity.START
      }

      val layer = object : View(this) {
        private val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
          style = Paint.Style.STROKE
          strokeWidth = dpF(2.5f)
          color = Color.parseColor("#66C7FF00")
        }

        override fun onDraw(canvas: Canvas) {
          super.onDraw(canvas)
          if (touchCaptureEnabled && !TapFlowBridge.isRecordingPaused && !TapFlowBridge.isForwardingTouch) {
            val inset = dpF(1.5f)
            canvas.drawRect(inset, inset, width - inset, height - inset, borderPaint)
          }
        }
      }

      var downX = 0f
      var downY = 0f
      var downTime = 0L

      layer.setOnTouchListener { _, event ->
        if (
          mode != "recorder" ||
          !TapFlowBridge.isRecording ||
          TapFlowBridge.isRecordingPaused ||
          !touchCaptureEnabled ||
          TapFlowBridge.isForwardingTouch
        ) {
          return@setOnTouchListener false
        }

        when (event.actionMasked) {
          MotionEvent.ACTION_DOWN -> {
            downX = event.rawX
            downY = event.rawY
            downTime = System.currentTimeMillis()
            true
          }
          MotionEvent.ACTION_MOVE -> true
          MotionEvent.ACTION_UP -> {
            val upX = event.rawX
            val upY = event.rawY
            val upTime = System.currentTimeMillis()
            val durationMs = (upTime - downTime).coerceAtLeast(45L)
            handleCapturedTouch(downX, downY, upX, upY, durationMs)
            true
          }
          else -> false
        }
      }

      captureParams = params
      captureLayer = layer

      try {
        windowManager.addView(layer, params)
      } catch (_: Exception) {
        captureLayer = null
      }
      syncCaptureLayerState()
    }
  }

  private fun handleCapturedTouch(
    startX: Float,
    startY: Float,
    endX: Float,
    endY: Float,
    durationMs: Long
  ) {
    val (screenW, screenH) = getScreenDimensions()
    val distance = hypot((endX - startX).toDouble(), (endY - startY).toDouble())
    val swipeThreshold = dpF(18f).toDouble()
    val isSwipe = distance >= swipeThreshold
    val isLongPress = !isSwipe && durationMs >= 460L

    val service = TapFlowBridge.accessibilityService
    val opts = TapFlowBridge.recordingOptions
    val now = System.currentTimeMillis()
    val delayMs = if (!opts.recordDelays || TapFlowBridge.capturedActions.isEmpty()) {
      250L
    } else {
      (now - TapFlowBridge.lastActionTimestamp).coerceIn(80L, 15_000L)
    }

    val inspected = service?.inspectNodeAt(startX, startY)
    val shouldRecord = if (isSwipe) opts.recordScrolls else opts.recordClicks

    if (shouldRecord) {
      val actionType = when {
        isSwipe -> "swipe"
        isLongPress -> "long_press"
        else -> "tap"
      }
      val defaultLabel = when {
        isSwipe -> {
          val dy = endY - startY
          val dx = endX - startX
          if (abs(dy) >= abs(dx)) {
            if (dy < 0) "Scroll Down" else "Scroll Up"
          } else {
            if (dx < 0) "Swipe Left" else "Swipe Right"
          }
        }
        isLongPress -> inspected?.label ?: "Long Press"
        else -> inspected?.label ?: "Tap"
      }

      TapFlowBridge.recordAction(
        RecordedAction(
          type = actionType,
          timestamp = now,
          delayMs = delayMs,
          durationMs = if (isSwipe) durationMs.coerceIn(140L, 1600L)
          else if (isLongPress) durationMs.coerceIn(520L, 2500L)
          else 85L,
          x = (startX / screenW.toFloat()).coerceIn(0.01f, 0.99f),
          y = (startY / screenH.toFloat()).coerceIn(0.01f, 0.99f),
          endX = if (isSwipe) (endX / screenW.toFloat()).coerceIn(0.01f, 0.99f) else null,
          endY = if (isSwipe) (endY / screenH.toFloat()).coerceIn(0.01f, 0.99f) else null,
          screenWidth = screenW,
          screenHeight = screenH,
          packageName = inspected?.packageName,
          appName = inspected?.appName,
          targetLabel = defaultLabel,
          viewId = if (opts.smartMode && !isSwipe) inspected?.viewId else null,
        )
      )
      showTouchMarker(startX, startY)
    }

    // Forward the exact gesture to the underlying app by briefly making the capture layer pass-through.
    TapFlowBridge.isForwardingTouch = true
    setCaptureLayerTouchable(false)

    val switchedToTyping = !isSwipe && (inspected?.isEditable == true)
    val finishForward = {
      rearmRunnable?.let { mainHandler.removeCallbacks(it) }
      rearmRunnable = null
      TapFlowBridge.isForwardingTouch = false
      if (switchedToTyping) {
        touchCaptureEnabled = false
        TapFlowBridge.isTouchCaptureActive = false
        updateHudState()
        Toast.makeText(
          applicationContext,
          "وضع الكتابة مفعّل — اضغط أيقونة الهدف بعد الانتهاء",
          Toast.LENGTH_SHORT
        ).show()
      }
      syncCaptureLayerState()
    }

    val safetyTimeout = Runnable { finishForward() }
    rearmRunnable = safetyTimeout
    mainHandler.postDelayed(safetyTimeout, (durationMs + 750L).coerceIn(900L, 2600L))

    mainHandler.postDelayed({
      if (service != null) {
        service.forwardGesture(
          startX = startX,
          startY = startY,
          endX = endX,
          endY = endY,
          durationMs = durationMs,
          isSwipe = isSwipe,
          onDone = {
            mainHandler.postDelayed({ finishForward() }, 35L)
          }
        )
      } else {
        finishForward()
      }
    }, 24L)
  }

  private fun setCaptureLayerTouchable(touchable: Boolean) {
    val layer = captureLayer ?: return
    val params = captureParams ?: return
    val baseFlags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
      WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
    params.flags = if (touchable) {
      baseFlags
    } else {
      baseFlags or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
    }
    try {
      windowManager.updateViewLayout(layer, params)
    } catch (_: Exception) {
    }
    layer.invalidate()
  }

  private fun syncCaptureLayerState() {
    mainHandler.post {
      val shouldIntercept =
        mode == "recorder" &&
          TapFlowBridge.isRecording &&
          !TapFlowBridge.isRecordingPaused &&
          touchCaptureEnabled &&
          !TapFlowBridge.isForwardingTouch
      TapFlowBridge.isTouchCaptureActive =
        mode == "recorder" && TapFlowBridge.isRecording && touchCaptureEnabled
      setCaptureLayerTouchable(shouldIntercept)
    }
  }

  private fun removeCaptureLayer() {
    mainHandler.post {
      rearmRunnable?.let { mainHandler.removeCallbacks(it) }
      rearmRunnable = null
      captureLayer?.let { view ->
        try {
          windowManager.removeView(view)
        } catch (_: Exception) {
        }
      }
      captureLayer = null
      captureParams = null
    }
  }

  private fun showHud() {
    mainHandler.post {
      if (hudContainer != null) return@post

      val params = WindowManager.LayoutParams(
        WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.WRAP_CONTENT,
        overlayWindowType(),
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
          WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.TRANSLUCENT
      ).apply {
        gravity = Gravity.RIGHT or Gravity.CENTER_VERTICAL
        x = dp(10)
        y = 0
      }

      val pillBg = GradientDrawable().apply {
        setColor(Color.parseColor("#F2121215"))
        cornerRadius = dp(28).toFloat()
        setStroke(dp(1), Color.parseColor("#2EFFFFFF"))
      }

      val root = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER_HORIZONTAL
        background = pillBg
        elevation = dp(12).toFloat()
        setPadding(dp(7), dp(10), dp(7), dp(10))
      }

      // Dedicated top drag grip + status indicator area.
      val dragHeader = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER_HORIZONTAL
        setPadding(dp(4), dp(2), dp(4), dp(6))
      }

      val gripBar = View(this).apply {
        background = GradientDrawable().apply {
          cornerRadius = dp(4).toFloat()
          setColor(Color.parseColor("#55FFFFFF"))
        }
        layoutParams = LinearLayout.LayoutParams(dp(20), dp(3)).apply {
          bottomMargin = dp(8)
        }
      }

      val dot = View(this).apply {
        background = GradientDrawable().apply {
          shape = GradientDrawable.OVAL
          setColor(Color.parseColor("#FF5555"))
        }
        layoutParams = LinearLayout.LayoutParams(dp(8), dp(8)).apply {
          bottomMargin = dp(4)
        }
      }

      val label = TextView(this).apply {
        text = "0"
        setTextColor(Color.WHITE)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        setTypeface(Typeface.SANS_SERIF, Typeface.BOLD)
        gravity = Gravity.CENTER
        layoutParams = LinearLayout.LayoutParams(
          LinearLayout.LayoutParams.WRAP_CONTENT,
          LinearLayout.LayoutParams.WRAP_CONTENT
        )
      }

      dragHeader.addView(gripBar)
      dragHeader.addView(dot)
      dragHeader.addView(label)

      val captureButton = HudIconButton(
        context = this,
        icon = HudIcon.CAPTURE_ON,
        bgColor = Color.parseColor("#24C7FF00"),
        fgColor = Color.parseColor("#C7FF00")
      ) {
        touchCaptureEnabled = !touchCaptureEnabled
        syncCaptureLayerState()
        updateHudState()
      }

      val pauseButton = HudIconButton(
        context = this,
        icon = HudIcon.PAUSE,
        bgColor = Color.parseColor("#242429"),
        fgColor = Color.WHITE
      ) {
        if (mode == "recorder") {
          if (TapFlowBridge.isRecordingPaused) {
            TapFlowBridge.resumeRecordingSession()
          } else {
            TapFlowBridge.pauseRecordingSession()
          }
          syncCaptureLayerState()
        } else {
          if (TapFlowBridge.isPlaybackPaused) {
            TapFlowBridge.accessibilityService?.resumePlayback()
          } else {
            TapFlowBridge.accessibilityService?.pausePlayback()
          }
        }
      }

      val confirmOrStop = HudIconButton(
        context = this,
        icon = HudIcon.CHECK,
        bgColor = Color.parseColor("#C7FF00"),
        fgColor = Color.parseColor("#0B0B0D")
      ) {
        if (mode == "recorder") {
          removeCaptureLayer()
          TapFlowBridge.confirmRecordingSession()
          bringHostAppToForeground()
          removeHud()
          stopForeground(STOP_FOREGROUND_REMOVE)
          stopSelf()
        } else {
          TapFlowBridge.accessibilityService?.stopPlayback()
          finishAndReturnToApp()
        }
      }

      val closeButton = HudIconButton(
        context = this,
        icon = HudIcon.CLOSE,
        bgColor = Color.parseColor("#242429"),
        fgColor = Color.parseColor("#A1A1AA")
      ) {
        removeCaptureLayer()
        if (mode == "recorder") {
          TapFlowBridge.cancelRecordingSession()
        } else {
          TapFlowBridge.accessibilityService?.stopPlayback()
        }
        removeHud()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
      }

      root.addView(dragHeader)
      root.addView(captureButton)
      root.addView(pauseButton)
      root.addView(confirmOrStop)
      root.addView(closeButton)

      attachDragListener(dragHeader, root, params)

      hudParams = params
      hudContainer = root
      statusDot = dot
      statusLabel = label
      captureToggleBtn = captureButton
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

  private fun attachDragListener(
    handle: View,
    container: View,
    params: WindowManager.LayoutParams
  ) {
    var initialX = 0
    var initialY = 0
    var initialTouchX = 0f
    var initialTouchY = 0f

    handle.setOnTouchListener { _, event ->
      val (screenW, screenH) = getScreenDimensions()
      when (event.actionMasked) {
        MotionEvent.ACTION_DOWN -> {
          initialX = params.x
          initialY = params.y
          initialTouchX = event.rawX
          initialTouchY = event.rawY
          true
        }
        MotionEvent.ACTION_MOVE -> {
          val dx = (event.rawX - initialTouchX).toInt()
          val dy = (event.rawY - initialTouchY).toInt()
          val maxOffsetX = (screenW - container.width - dp(8)).coerceAtLeast(0)
          val maxOffsetY = (screenH / 2 - container.height / 2 - dp(24)).coerceAtLeast(0)
          params.x = (initialX - dx).coerceIn(dp(6), maxOffsetX)
          params.y = (initialY + dy).coerceIn(-maxOffsetY, maxOffsetY)
          try {
            windowManager.updateViewLayout(container, params)
          } catch (_: Exception) {
          }
          true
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
        statusLabel?.text = "$count"
        captureToggleBtn?.visibility = View.VISIBLE
        if (touchCaptureEnabled) {
          captureToggleBtn?.updateStyle(
            HudIcon.CAPTURE_ON,
            Color.parseColor("#24C7FF00"),
            Color.parseColor("#C7FF00")
          )
        } else {
          captureToggleBtn?.updateStyle(
            HudIcon.KEYBOARD_PASS,
            Color.parseColor("#2EF59E0B"),
            Color.parseColor("#F59E0B")
          )
        }
        pauseBtn?.updateStyle(
          if (paused) HudIcon.PLAY else HudIcon.PAUSE,
          Color.parseColor("#242429"),
          Color.WHITE
        )
        primaryBtn?.updateStyle(
          HudIcon.CHECK,
          Color.parseColor("#C7FF00"),
          Color.parseColor("#0B0B0D")
        )
        (statusDot?.background as? GradientDrawable)?.setColor(
          Color.parseColor(if (paused) "#F59E0B" else "#FF4D4F")
        )
        syncCaptureLayerState()
      } else {
        val paused = TapFlowBridge.isPlaybackPaused
        captureToggleBtn?.visibility = View.GONE
        pauseBtn?.updateStyle(
          if (paused) HudIcon.PLAY else HudIcon.PAUSE,
          Color.parseColor("#242429"),
          Color.WHITE
        )
        primaryBtn?.updateStyle(
          HudIcon.STOP,
          Color.parseColor("#EF4444"),
          Color.WHITE
        )
        (statusDot?.background as? GradientDrawable)?.setColor(
          Color.parseColor(if (paused) "#F59E0B" else "#C7FF00")
        )
      }
    }
  }

  fun updatePlaybackProgress(step: Int, total: Int, loop: Int, totalLoops: Int) {
    mainHandler.post {
      statusLabel?.text = "$step/$total"
    }
  }

  fun showTouchMarker(x: Float, y: Float) {
    mainHandler.post {
      val size = dp(42)
      val markerParams = WindowManager.LayoutParams(
        size,
        size,
        overlayWindowType(),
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
        }, 280L)
      } catch (_: Exception) {
      }
    }
  }

  fun finishAndReturnToApp() {
    mainHandler.post {
      removeCaptureLayer()
      removeHud()
      bringHostAppToForeground()
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
    }
  }

  fun finishOnly() {
    mainHandler.post {
      removeCaptureLayer()
      removeHud()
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

  // Crisp vector-drawn circular button so icons are centered and identical on every Android font.
  private inner class HudIconButton(
    context: Context,
    private var icon: HudIcon,
    bgColor: Int,
    fgColor: Int,
    onTap: () -> Unit
  ) : View(context) {

    private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = dpF(2.2f)
      strokeCap = Paint.Cap.ROUND
      strokeJoin = Paint.Join.ROUND
      color = fgColor
    }

    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.FILL
      color = fgColor
    }

    private val bgDrawable = GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      setColor(bgColor)
    }

    init {
      val size = dp(40)
      background = bgDrawable
      layoutParams = LinearLayout.LayoutParams(size, size).apply {
        topMargin = dp(7)
      }
      isClickable = true
      isFocusable = false
      setOnTouchListener { v, event ->
        when (event.actionMasked) {
          MotionEvent.ACTION_DOWN -> {
            v.animate().scaleX(0.90f).scaleY(0.90f).setDuration(90L).start()
          }
          MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
            v.animate().scaleX(1f).scaleY(1f).setDuration(120L).start()
          }
        }
        false
      }
      setOnClickListener { onTap() }
    }

    fun updateStyle(nextIcon: HudIcon, nextBg: Int, nextFg: Int) {
      icon = nextIcon
      bgDrawable.setColor(nextBg)
      strokePaint.color = nextFg
      fillPaint.color = nextFg
      invalidate()
    }

    override fun onDraw(canvas: Canvas) {
      super.onDraw(canvas)
      val cx = width / 2f
      val cy = height / 2f
      val r = dpF(7.5f)

      when (icon) {
        HudIcon.PAUSE -> {
          val barW = dpF(2.8f)
          val barH = dpF(12f)
          val gap = dpF(3.2f)
          val rad = dpF(1.4f)
          canvas.drawRoundRect(
            RectF(cx - gap - barW, cy - barH / 2f, cx - gap, cy + barH / 2f),
            rad, rad, fillPaint
          )
          canvas.drawRoundRect(
            RectF(cx + gap, cy - barH / 2f, cx + gap + barW, cy + barH / 2f),
            rad, rad, fillPaint
          )
        }

        HudIcon.PLAY -> {
          val path = Path().apply {
            moveTo(cx - dpF(4f), cy - dpF(6.5f))
            lineTo(cx + dpF(6.5f), cy)
            lineTo(cx - dpF(4f), cy + dpF(6.5f))
            close()
          }
          canvas.drawPath(path, fillPaint)
        }

        HudIcon.CHECK -> {
          val path = Path().apply {
            moveTo(cx - dpF(6.5f), cy + dpF(0.5f))
            lineTo(cx - dpF(1.5f), cy + dpF(5.5f))
            lineTo(cx + dpF(7f), cy - dpF(5f))
          }
          strokePaint.strokeWidth = dpF(2.6f)
          canvas.drawPath(path, strokePaint)
        }

        HudIcon.STOP -> {
          val s = dpF(5.5f)
          canvas.drawRoundRect(
            RectF(cx - s, cy - s, cx + s, cy + s),
            dpF(2.2f), dpF(2.2f), fillPaint
          )
        }

        HudIcon.CLOSE -> {
          val s = dpF(5.2f)
          strokePaint.strokeWidth = dpF(2.2f)
          canvas.drawLine(cx - s, cy - s, cx + s, cy + s, strokePaint)
          canvas.drawLine(cx + s, cy - s, cx - s, cy + s, strokePaint)
        }

        HudIcon.CAPTURE_ON -> {
          strokePaint.strokeWidth = dpF(2f)
          canvas.drawCircle(cx, cy, r * 0.78f, strokePaint)
          canvas.drawCircle(cx, cy, dpF(2f), fillPaint)
          val tick = dpF(3f)
          val inner = r * 0.78f
          canvas.drawLine(cx, cy - inner - tick, cx, cy - inner + dpF(1f), strokePaint)
          canvas.drawLine(cx, cy + inner - dpF(1f), cx, cy + inner + tick, strokePaint)
          canvas.drawLine(cx - inner - tick, cy, cx - inner + dpF(1f), cy, strokePaint)
          canvas.drawLine(cx + inner - dpF(1f), cy, cx + inner + tick, cy, strokePaint)
        }

        HudIcon.KEYBOARD_PASS -> {
          strokePaint.strokeWidth = dpF(1.9f)
          val rect = RectF(cx - dpF(8.5f), cy - dpF(5.5f), cx + dpF(8.5f), cy + dpF(5.5f))
          canvas.drawRoundRect(rect, dpF(2.5f), dpF(2.5f), strokePaint)
          val dotR = dpF(1.1f)
          for (i in -2..2) {
            canvas.drawCircle(cx + i * dpF(2.8f), cy - dpF(1.5f), dotR, fillPaint)
          }
          canvas.drawLine(cx - dpF(4f), cy + dpF(2.4f), cx + dpF(4f), cy + dpF(2.4f), strokePaint)
        }
      }
    }
  }
}
