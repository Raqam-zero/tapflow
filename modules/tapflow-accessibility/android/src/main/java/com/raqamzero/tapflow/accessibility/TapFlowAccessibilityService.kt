package com.raqamzero.tapflow.accessibility

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Path
import android.graphics.Rect
import android.os.Build
import android.os.Bundle
import android.util.DisplayMetrics
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume
import kotlin.math.max

class TapFlowAccessibilityService : AccessibilityService() {

  private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
  private var playbackJob: Job? = null
  private var lastTextEventTime: Long = 0L

  override fun onServiceConnected() {
    super.onServiceConnected()
    TapFlowBridge.accessibilityService = this
  }

  override fun onUnbind(intent: Intent?): Boolean {
    stopPlayback()
    TapFlowBridge.accessibilityService = null
    return super.onUnbind(intent)
  }

  override fun onDestroy() {
    stopPlayback()
    TapFlowBridge.accessibilityService = null
    super.onDestroy()
  }

  override fun onInterrupt() {
    stopPlayback()
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null || !TapFlowBridge.isRecording || TapFlowBridge.isRecordingPaused) return
    if (TapFlowBridge.isPlaying) return

    val pkg = event.packageName?.toString() ?: return
    if (pkg == applicationContext.packageName || pkg == "com.android.systemui") return

    val (screenW, screenH) = getScreenDimensions()
    val now = System.currentTimeMillis()
    val delayMs = if (TapFlowBridge.capturedActions.isEmpty()) {
      250L
    } else {
      (now - TapFlowBridge.lastActionTimestamp).coerceIn(80L, 15_000L)
    }

    when (event.eventType) {
      AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED -> {
        if (pkg != TapFlowBridge.lastRecordedPackage && isLaunchableApp(pkg)) {
          TapFlowBridge.lastRecordedPackage = pkg
          val appLabel = resolveAppLabel(pkg)
          TapFlowBridge.recordAction(
            RecordedAction(
              type = "app_launch",
              timestamp = now,
              delayMs = delayMs,
              durationMs = 450L,
              x = 0.5f,
              y = 0.5f,
              screenWidth = screenW,
              screenHeight = screenH,
              packageName = pkg,
              appName = appLabel,
              targetLabel = "Open $appLabel",
            )
          )
        }
      }

      AccessibilityEvent.TYPE_VIEW_CLICKED,
      AccessibilityEvent.TYPE_VIEW_LONG_CLICKED -> {
        val source = event.source
        val rect = Rect()
        if (source != null) {
          source.getBoundsInScreen(rect)
        }
        val cx = if (!rect.isEmpty) rect.centerX().toFloat() else screenW / 2f
        val cy = if (!rect.isEmpty) rect.centerY().toFloat() else screenH / 2f
        val label = extractNodeLabel(source, event)
        val isLong = event.eventType == AccessibilityEvent.TYPE_VIEW_LONG_CLICKED
        TapFlowBridge.recordAction(
          RecordedAction(
            type = if (isLong) "long_press" else "tap",
            timestamp = now,
            delayMs = delayMs,
            durationMs = if (isLong) 650L else 85L,
            x = (cx / screenW.toFloat()).coerceIn(0.02f, 0.98f),
            y = (cy / screenH.toFloat()).coerceIn(0.02f, 0.98f),
            screenWidth = screenW,
            screenHeight = screenH,
            packageName = pkg,
            appName = resolveAppLabel(pkg),
            targetLabel = label,
          )
        )
      }

      AccessibilityEvent.TYPE_VIEW_SCROLLED -> {
        val deltaY = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) event.scrollDeltaY else 0
        val deltaX = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) event.scrollDeltaX else 0
        if (deltaY != 0 || deltaX != 0) {
          val startX = 0.5f
          val startY = if (deltaY >= 0) 0.72f else 0.28f
          val endX = when {
            deltaX > 0 -> 0.22f
            deltaX < 0 -> 0.78f
            else -> 0.5f
          }
          val endY = when {
            deltaY > 0 -> 0.28f
            deltaY < 0 -> 0.72f
            else -> 0.5f
          }
          TapFlowBridge.recordAction(
            RecordedAction(
              type = "swipe",
              timestamp = now,
              delayMs = delayMs,
              durationMs = 340L,
              x = startX,
              y = startY,
              endX = endX,
              endY = endY,
              screenWidth = screenW,
              screenHeight = screenH,
              packageName = pkg,
              appName = resolveAppLabel(pkg),
              targetLabel = if (deltaY >= 0) "Scroll Down" else "Scroll Up",
            )
          )
        }
      }

      AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED -> {
        if (now - lastTextEventTime > 450L) {
          val typedText = event.text?.joinToString("")?.trim()
          if (!typedText.isNullOrEmpty()) {
            lastTextEventTime = now
            val source = event.source
            val rect = Rect()
            source?.getBoundsInScreen(rect)
            val cx = if (!rect.isEmpty) rect.centerX().toFloat() else screenW / 2f
            val cy = if (!rect.isEmpty) rect.centerY().toFloat() else screenH / 2f
            TapFlowBridge.recordAction(
              RecordedAction(
                type = "text_input",
                timestamp = now,
                delayMs = delayMs,
                durationMs = 200L,
                x = (cx / screenW.toFloat()).coerceIn(0.02f, 0.98f),
                y = (cy / screenH.toFloat()).coerceIn(0.02f, 0.98f),
                screenWidth = screenW,
                screenHeight = screenH,
                packageName = pkg,
                appName = resolveAppLabel(pkg),
                targetLabel = "Type text",
                textValue = typedText,
              )
            )
          }
        }
      }
    }
  }

  fun startPlayback(actions: List<RecordedAction>, options: PlaybackOptions) {
    stopPlayback()
    if (actions.isEmpty()) return

    TapFlowBridge.isPlaying = true
    TapFlowBridge.isPlaybackPaused = false
    TapFlowBridge.overlayService?.updateHudState()

    playbackJob = serviceScope.launch {
      var completedLoops = 0
      val totalLoops = if (options.repeatCount <= 0) Int.MAX_VALUE else options.repeatCount
      val startTime = System.currentTimeMillis()
      var succeededSteps = 0

      try {
        while (isActive && completedLoops < totalLoops) {
          for ((index, action) in actions.withIndex()) {
            if (!isActive) break
            while (TapFlowBridge.isPlaybackPaused && isActive) {
              delay(120L)
            }
            if (!isActive) break

            val scaledDelay = (action.delayMs / options.speedMultiplier).toLong().coerceAtLeast(40L)
            delay(scaledDelay)

            while (TapFlowBridge.isPlaybackPaused && isActive) {
              delay(120L)
            }
            if (!isActive) break

            TapFlowBridge.emit(
              "onPlaybackProgress",
              mapOf(
                "stepIndex" to index,
                "totalSteps" to actions.size,
                "loop" to (completedLoops + 1),
                "totalLoops" to options.repeatCount,
                "actionId" to action.id,
                "actionType" to action.type,
              )
            )
            TapFlowBridge.overlayService?.updatePlaybackProgress(
              index + 1,
              actions.size,
              completedLoops + 1,
              options.repeatCount
            )

            executeAction(action, options)
            succeededSteps += 1
          }

          completedLoops += 1
          if (completedLoops < totalLoops && options.loopDelayMs > 0 && isActive) {
            delay((options.loopDelayMs / options.speedMultiplier).toLong().coerceAtLeast(100L))
          }
        }

        val elapsed = System.currentTimeMillis() - startTime
        TapFlowBridge.isPlaying = false
        TapFlowBridge.isPlaybackPaused = false
        TapFlowBridge.overlayService?.updateHudState()
        TapFlowBridge.emit(
          "onPlaybackCompleted",
          mapOf(
            "status" to "completed",
            "completedLoops" to completedLoops,
            "executedSteps" to succeededSteps,
            "durationMs" to elapsed.toDouble(),
          )
        )
      } catch (_: CancellationException) {
        val elapsed = System.currentTimeMillis() - startTime
        TapFlowBridge.isPlaying = false
        TapFlowBridge.isPlaybackPaused = false
        TapFlowBridge.overlayService?.updateHudState()
        TapFlowBridge.emit(
          "onPlaybackCompleted",
          mapOf(
            "status" to "stopped",
            "completedLoops" to completedLoops,
            "executedSteps" to succeededSteps,
            "durationMs" to elapsed.toDouble(),
          )
        )
      } catch (err: Exception) {
        TapFlowBridge.isPlaying = false
        TapFlowBridge.isPlaybackPaused = false
        TapFlowBridge.overlayService?.updateHudState()
        TapFlowBridge.emit(
          "onPlaybackError",
          mapOf("message" to (err.message ?: "Playback interrupted"))
        )
      }
    }
  }

  fun pausePlayback() {
    TapFlowBridge.isPlaybackPaused = true
    TapFlowBridge.overlayService?.updateHudState()
  }

  fun resumePlayback() {
    TapFlowBridge.isPlaybackPaused = false
    TapFlowBridge.overlayService?.updateHudState()
  }

  fun stopPlayback() {
    playbackJob?.cancel()
    playbackJob = null
    TapFlowBridge.isPlaying = false
    TapFlowBridge.isPlaybackPaused = false
    TapFlowBridge.overlayService?.updateHudState()
  }

  private suspend fun executeAction(action: RecordedAction, options: PlaybackOptions) {
    val (screenW, screenH) = getScreenDimensions()
    val px = (action.x * screenW).coerceIn(1f, (screenW - 1).toFloat())
    val py = (action.y * screenH).coerceIn(1f, (screenH - 1).toFloat())

    when (action.type) {
      "app_launch" -> {
        val pkg = action.packageName
        if (!pkg.isNullOrBlank()) {
          val launchIntent = packageManager.getLaunchIntentForPackage(pkg)
          if (launchIntent != null) {
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
            startActivity(launchIntent)
            delay(max(500L, (action.durationMs / options.speedMultiplier).toLong()))
          }
        }
      }

      "tap" -> {
        if (options.showTouchMarkers) {
          TapFlowBridge.overlayService?.showTouchMarker(px, py)
        }
        performTapGesture(px, py, (action.durationMs / options.speedMultiplier).toLong().coerceIn(45L, 250L))
      }

      "double_tap" -> {
        if (options.showTouchMarkers) {
          TapFlowBridge.overlayService?.showTouchMarker(px, py)
        }
        performTapGesture(px, py, 60L)
        delay(95L)
        if (options.showTouchMarkers) {
          TapFlowBridge.overlayService?.showTouchMarker(px, py)
        }
        performTapGesture(px, py, 60L)
      }

      "long_press" -> {
        if (options.showTouchMarkers) {
          TapFlowBridge.overlayService?.showTouchMarker(px, py)
        }
        performTapGesture(px, py, (action.durationMs / options.speedMultiplier).toLong().coerceIn(550L, 3000L))
      }

      "swipe" -> {
        val endPx = ((action.endX ?: action.x) * screenW).coerceIn(1f, (screenW - 1).toFloat())
        val endPy = ((action.endY ?: action.y) * screenH).coerceIn(1f, (screenH - 1).toFloat())
        if (options.showTouchMarkers) {
          TapFlowBridge.overlayService?.showTouchMarker(px, py)
        }
        performSwipeGesture(
          px,
          py,
          endPx,
          endPy,
          (action.durationMs / options.speedMultiplier).toLong().coerceIn(90L, 2200L)
        )
      }

      "text_input" -> {
        val value = action.textValue.orEmpty()
        val focused = rootInActiveWindow?.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
        if (focused != null) {
          val args = Bundle().apply {
            putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, value)
          }
          focused.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
        }
      }

      "back" -> performGlobalAction(GLOBAL_ACTION_BACK)
      "home" -> performGlobalAction(GLOBAL_ACTION_HOME)
      "recents" -> performGlobalAction(GLOBAL_ACTION_RECENTS)
      "wait" -> delay((action.durationMs / options.speedMultiplier).toLong().coerceAtLeast(50L))
    }
  }

  private suspend fun performTapGesture(x: Float, y: Float, durationMs: Long): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return false
    val path = Path().apply { moveTo(x, y) }
    val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs)
    val gesture = GestureDescription.Builder().addStroke(stroke).build()
    return dispatchGestureSuspend(gesture)
  }

  private suspend fun performSwipeGesture(
    startX: Float,
    startY: Float,
    endX: Float,
    endY: Float,
    durationMs: Long
  ): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return false
    val path = Path().apply {
      moveTo(startX, startY)
      lineTo(endX, endY)
    }
    val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs)
    val gesture = GestureDescription.Builder().addStroke(stroke).build()
    return dispatchGestureSuspend(gesture)
  }

  private suspend fun dispatchGestureSuspend(gesture: GestureDescription): Boolean =
    suspendCancellableCoroutine { cont ->
      val dispatched = dispatchGesture(
        gesture,
        object : GestureResultCallback() {
          override fun onCompleted(gestureDescription: GestureDescription?) {
            if (cont.isActive) cont.resume(true)
          }

          override fun onCancelled(gestureDescription: GestureDescription?) {
            if (cont.isActive) cont.resume(false)
          }
        },
        null
      )
      if (!dispatched && cont.isActive) {
        cont.resume(false)
      }
    }

  private fun getScreenDimensions(): Pair<Int, Int> {
    val wm = getSystemService(WINDOW_SERVICE) as WindowManager
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val bounds = wm.currentWindowMetrics.bounds
      Pair(bounds.width().coerceAtLeast(1), bounds.height().coerceAtLeast(1))
    } else {
      val metrics = DisplayMetrics()
      @Suppress("DEPRECATION")
      wm.defaultDisplay.getRealMetrics(metrics)
      Pair(metrics.widthPixels.coerceAtLeast(1), metrics.heightPixels.coerceAtLeast(1))
    }
  }

  private fun isLaunchableApp(packageName: String): Boolean =
    packageManager.getLaunchIntentForPackage(packageName) != null

  private fun resolveAppLabel(packageName: String): String {
    return try {
      val appInfo = packageManager.getApplicationInfo(packageName, 0)
      packageManager.getApplicationLabel(appInfo).toString()
    } catch (_: Exception) {
      packageName.substringAfterLast('.')
    }
  }

  private fun extractNodeLabel(node: AccessibilityNodeInfo?, event: AccessibilityEvent): String {
    val contentDesc = node?.contentDescription?.toString()?.trim()
    if (!contentDesc.isNullOrEmpty()) return contentDesc.take(40)
    val nodeText = node?.text?.toString()?.trim()
    if (!nodeText.isNullOrEmpty()) return nodeText.take(40)
    val eventText = event.text?.firstOrNull()?.toString()?.trim()
    if (!eventText.isNullOrEmpty()) return eventText.take(40)
    val viewId = node?.viewIdResourceName?.substringAfterLast('/')
    if (!viewId.isNullOrEmpty()) return viewId.take(40)
    return "Screen target"
  }
}
