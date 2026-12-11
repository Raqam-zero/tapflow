package com.raqamzero.tapflow.accessibility

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Path
import android.graphics.Rect
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.DisplayMetrics
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Toast
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import java.util.concurrent.ConcurrentHashMap
import kotlin.coroutines.resume
import kotlin.math.hypot
import kotlin.math.max

class TapFlowAccessibilityService : AccessibilityService() {

  private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
  private val mainHandler = Handler(Looper.getMainLooper())
  private var playbackJob: Job? = null
  private var lastScrollEventTime: Long = 0L
  private var lastClickTime: Long = 0L
  private var lastClickX: Float = -1f
  private var lastClickY: Float = -1f
  private val triggerCooldowns = ConcurrentHashMap<String, Long>()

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
    if (event == null) return
    val pkg = event.packageName?.toString() ?: return
    if (pkg == applicationContext.packageName || pkg == "com.android.systemui") return

    // Auto-run app triggers when idle (ReMouse Trigger mode equivalent).
    if (
      !TapFlowBridge.isRecording &&
      !TapFlowBridge.isPlaying &&
      event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
    ) {
      checkAppTriggers(pkg)
      return
    }

    if (!TapFlowBridge.isRecording || TapFlowBridge.isRecordingPaused) return
    if (TapFlowBridge.isPlaying) return

    val opts = TapFlowBridge.recordingOptions
    val (screenW, screenH) = getScreenDimensions()
    val now = System.currentTimeMillis()
    val delayMs = if (!opts.recordDelays) {
      250L
    } else if (TapFlowBridge.capturedActions.isEmpty()) {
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
              durationMs = 1400L,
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
        if (!opts.recordClicks) return
        if (TapFlowBridge.isTouchCaptureActive || TapFlowBridge.isForwardingTouch) return
        val rawSource = event.source ?: return
        val source = findBestClickableNode(rawSource)
        val rect = Rect()
        source.getBoundsInScreen(rect)
        if (rect.isEmpty) return

        // Ignore full-screen container click bubbles that would otherwise record center (50%, 50%).
        val isFullScreenContainer =
          rect.width() >= (screenW * 0.92f).toInt() &&
            rect.height() >= (screenH * 0.85f).toInt()
        if (isFullScreenContainer) return

        val cx = rect.centerX().toFloat().coerceIn(1f, (screenW - 1).toFloat())
        val cy = rect.centerY().toFloat().coerceIn(1f, (screenH - 1).toFloat())

        // Deduplicate rapid duplicate click bubbles from nested views.
        if (now - lastClickTime < 140L && hypot((cx - lastClickX).toDouble(), (cy - lastClickY).toDouble()) < 42.0) {
          return
        }
        lastClickTime = now
        lastClickX = cx
        lastClickY = cy

        val label = extractNodeLabel(source, event)
        val viewId = if (opts.smartMode) source.viewIdResourceName else null
        val isLong = event.eventType == AccessibilityEvent.TYPE_VIEW_LONG_CLICKED
        TapFlowBridge.recordAction(
          RecordedAction(
            type = if (isLong) "long_press" else "tap",
            timestamp = now,
            delayMs = delayMs,
            durationMs = if (isLong) 650L else 85L,
            x = (cx / screenW.toFloat()).coerceIn(0.01f, 0.99f),
            y = (cy / screenH.toFloat()).coerceIn(0.01f, 0.99f),
            screenWidth = screenW,
            screenHeight = screenH,
            packageName = pkg,
            appName = resolveAppLabel(pkg),
            targetLabel = label,
            viewId = viewId,
          )
        )
      }

      AccessibilityEvent.TYPE_VIEW_SCROLLED -> {
        if (!opts.recordScrolls) return
        if (TapFlowBridge.isTouchCaptureActive || TapFlowBridge.isForwardingTouch) return
        if (now - lastScrollEventTime < 650L) return
        val deltaY = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) event.scrollDeltaY else 0
        val deltaX = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) event.scrollDeltaX else 0
        if (deltaY != 0 || deltaX != 0) {
          lastScrollEventTime = now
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
        if (!opts.recordText) return
        val source = event.source
        val nodeText = source?.text?.toString()?.trim()
        val eventText = event.text?.joinToString("")?.trim()
        val typedText = if (!nodeText.isNullOrEmpty()) nodeText else eventText
        if (!typedText.isNullOrEmpty()) {
          val rect = Rect()
          source?.getBoundsInScreen(rect)
          val cx = if (!rect.isEmpty) rect.centerX().toFloat() else screenW / 2f
          val cy = if (!rect.isEmpty) rect.centerY().toFloat() else screenH / 2f
          TapFlowBridge.upsertTextAction(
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
              targetLabel = typedText.take(36),
              textValue = typedText,
              viewId = if (opts.smartMode) source?.viewIdResourceName else null,
            )
          )
        }
      }
    }
  }

  private fun checkAppTriggers(pkg: String) {
    val binding = TapFlowBridge.appTriggers.firstOrNull { it.packageName == pkg } ?: return
    val now = System.currentTimeMillis()
    val lastFired = triggerCooldowns[pkg] ?: 0L
    if (now - lastFired < 15_000L) return
    triggerCooldowns[pkg] = now

    TapFlowBridge.emit(
      "onAppTriggerFired",
      mapOf("flowId" to binding.flowId, "packageName" to pkg)
    )
    if (Settings.canDrawOverlays(applicationContext)) {
      val hudIntent = Intent(applicationContext, TapFlowOverlayService::class.java).apply {
        action = TapFlowOverlayService.ACTION_SHOW_PLAYBACK
      }
      ContextCompat.startForegroundService(applicationContext, hudIntent)
    }
    startPlayback(binding.actions, binding.options)
  }

  fun startPlayback(actions: List<RecordedAction>, options: PlaybackOptions) {
    stopPlayback()
    if (actions.isEmpty()) return

    TapFlowBridge.isPlaying = true
    TapFlowBridge.isPlaybackPaused = false
    TapFlowBridge.overlayService?.updateHudState()

    playbackJob = serviceScope.launch {
      var completedLoops = 0
      val startTime = System.currentTimeMillis()
      val isInfinite = options.repeatMode == "infinite" || (options.repeatMode == "count" && options.repeatCount <= 0)
      val isDurationMode = options.repeatMode == "duration" && options.repeatDurationMinutes > 0
      val endDeadlineMs = if (isDurationMode) {
        startTime + (options.repeatDurationMinutes * 60_000L)
      } else {
        Long.MAX_VALUE
      }
      val totalLoops = when {
        isInfinite || isDurationMode -> Int.MAX_VALUE
        else -> options.repeatCount.coerceAtLeast(1)
      }
      var succeededSteps = 0

      try {
        while (isActive && completedLoops < totalLoops) {
          if (isDurationMode && System.currentTimeMillis() >= endDeadlineMs) break

          for ((index, action) in actions.withIndex()) {
            if (!isActive) break
            if (isDurationMode && System.currentTimeMillis() >= endDeadlineMs) break
            while (TapFlowBridge.isPlaybackPaused && isActive) {
              delay(120L)
            }
            if (!isActive) break

            val scaledDelay = (action.delayMs / options.speedMultiplier).toLong().coerceAtLeast(60L)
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
                "totalLoops" to if (isInfinite || isDurationMode) 0 else options.repeatCount,
                "actionId" to action.id,
                "actionType" to action.type,
              )
            )
            TapFlowBridge.overlayService?.updatePlaybackProgress(
              index + 1,
              actions.size,
              completedLoops + 1,
              if (isInfinite || isDurationMode) 0 else options.repeatCount
            )

            executeAction(action, options)
            succeededSteps += 1
          }

          completedLoops += 1
          val shouldContinue =
            isActive &&
              completedLoops < totalLoops &&
              (!isDurationMode || System.currentTimeMillis() < endDeadlineMs)
          if (shouldContinue && options.loopDelayMs > 0) {
            delay((options.loopDelayMs / options.speedMultiplier).toLong().coerceAtLeast(100L))
          }
        }

        val elapsed = System.currentTimeMillis() - startTime
        TapFlowBridge.isPlaying = false
        TapFlowBridge.isPlaybackPaused = false
        TapFlowBridge.emit(
          "onPlaybackCompleted",
          mapOf(
            "status" to "completed",
            "completedLoops" to completedLoops,
            "executedSteps" to succeededSteps,
            "durationMs" to elapsed.toDouble(),
          )
        )
        delay(350L)
        handlePlaybackCompletion(options.onCompleteAction)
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
        TapFlowBridge.emit(
          "onPlaybackError",
          mapOf("message" to (err.message ?: "Playback interrupted"))
        )
        TapFlowBridge.overlayService?.finishAndReturnToApp()
      }
    }
  }

  private fun handlePlaybackCompletion(onCompleteAction: String) {
    when (onCompleteAction) {
      "stay" -> TapFlowBridge.overlayService?.finishOnly()
      "home" -> {
        performGlobalAction(GLOBAL_ACTION_HOME)
        TapFlowBridge.overlayService?.finishOnly()
      }
      else -> TapFlowBridge.overlayService?.finishAndReturnToApp()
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
            delay(max(1500L, (action.durationMs / options.speedMultiplier).toLong()))
          }
        }
      }

      "open_url" -> {
        val rawUrl = (action.url ?: action.textValue)?.trim()
        if (!rawUrl.isNullOrEmpty()) {
          val normalized = if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
            rawUrl
          } else {
            "https://$rawUrl"
          }
          runCatching {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(normalized)).apply {
              addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
          }
          delay(max(1200L, (action.durationMs / options.speedMultiplier).toLong()))
        }
      }

      "wait_app" -> {
        val targetPkg = action.packageName?.trim()
        if (!targetPkg.isNullOrEmpty()) {
          val timeoutMs = max(action.durationMs, 10_000L)
          val deadline = System.currentTimeMillis() + timeoutMs
          while (System.currentTimeMillis() < deadline) {
            val activePkg = rootInActiveWindow?.packageName?.toString()
            if (activePkg == targetPkg) break
            delay(200L)
          }
        }
      }

      "wait_element" -> {
        val timeoutMs = max(action.durationMs, 10_000L)
        val deadline = System.currentTimeMillis() + timeoutMs
        while (System.currentTimeMillis() < deadline) {
          if (findMatchingNode(action) != null) break
          delay(250L)
        }
      }

      "click_element" -> {
        val node = findMatchingNode(action)
        if (node != null) {
          val clickable = findBestClickableNode(node)
          val rect = Rect()
          clickable.getBoundsInScreen(rect)
          val cx = rect.centerX().toFloat().coerceIn(1f, (screenW - 1).toFloat())
          val cy = rect.centerY().toFloat().coerceIn(1f, (screenH - 1).toFloat())
          if (options.showTouchMarkers && !rect.isEmpty) {
            TapFlowBridge.overlayService?.showTouchMarker(cx, cy)
          }
          val clicked = clickable.performAction(AccessibilityNodeInfo.ACTION_CLICK)
          if (!clicked && !rect.isEmpty) {
            performTapGesture(cx, cy, 85L)
          }
          delay(160L)
        } else {
          val (tx, ty) = if (options.smartMode) resolveLiveTargetPoint(action, px, py) else Pair(px, py)
          if (options.showTouchMarkers) TapFlowBridge.overlayService?.showTouchMarker(tx, ty)
          performTapGesture(tx, ty, 85L)
          delay(160L)
        }
      }

      "show_message" -> {
        val message = action.textValue?.takeIf { it.isNotBlank() } ?: action.targetLabel ?: "TapFlow"
        mainHandler.post {
          Toast.makeText(applicationContext, message, Toast.LENGTH_SHORT).show()
        }
        delay(max(300L, (action.durationMs / options.speedMultiplier).toLong().coerceAtMost(2000L)))
      }

      "tap" -> {
        val (tx, ty) = if (options.smartMode) resolveLiveTargetPoint(action, px, py) else Pair(px, py)
        if (options.showTouchMarkers) {
          TapFlowBridge.overlayService?.showTouchMarker(tx, ty)
        }
        performTapGesture(tx, ty, (action.durationMs / options.speedMultiplier).toLong().coerceIn(55L, 250L))
        delay(140L)
      }

      "double_tap" -> {
        val (tx, ty) = if (options.smartMode) resolveLiveTargetPoint(action, px, py) else Pair(px, py)
        if (options.showTouchMarkers) {
          TapFlowBridge.overlayService?.showTouchMarker(tx, ty)
        }
        performTapGesture(tx, ty, 60L)
        delay(95L)
        if (options.showTouchMarkers) {
          TapFlowBridge.overlayService?.showTouchMarker(tx, ty)
        }
        performTapGesture(tx, ty, 60L)
        delay(140L)
      }

      "long_press" -> {
        val (tx, ty) = if (options.smartMode) resolveLiveTargetPoint(action, px, py) else Pair(px, py)
        if (options.showTouchMarkers) {
          TapFlowBridge.overlayService?.showTouchMarker(tx, ty)
        }
        performTapGesture(tx, ty, (action.durationMs / options.speedMultiplier).toLong().coerceIn(550L, 3000L))
        delay(140L)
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
          (action.durationMs / options.speedMultiplier).toLong().coerceIn(120L, 2200L)
        )
        delay(150L)
      }

      "text_input" -> {
        val value = action.textValue.orEmpty()
        if (value.isNotEmpty()) {
          val (tx, ty) = if (options.smartMode) resolveLiveTargetPoint(action, px, py) else Pair(px, py)
          performTapGesture(tx, ty, 65L)
          delay(260L)
          val root = rootInActiveWindow
          val target = root?.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
            ?: findEditableNodeNear(root, tx.toInt(), ty.toInt())
          if (target != null) {
            val args = Bundle().apply {
              putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, value)
            }
            val applied = target.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
            if (!applied) {
              val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
              clipboard?.setPrimaryClip(ClipData.newPlainText("TapFlow", value))
              target.performAction(AccessibilityNodeInfo.ACTION_PASTE)
            }
          }
          delay(180L)
        }
      }

      "back" -> {
        performGlobalAction(GLOBAL_ACTION_BACK)
        delay(220L)
      }
      "home" -> {
        performGlobalAction(GLOBAL_ACTION_HOME)
        delay(300L)
      }
      "recents" -> {
        performGlobalAction(GLOBAL_ACTION_RECENTS)
        delay(300L)
      }
      "wait" -> delay((action.durationMs / options.speedMultiplier).toLong().coerceAtLeast(50L))
    }
  }

  private fun findBestClickableNode(source: AccessibilityNodeInfo): AccessibilityNodeInfo {
    if (source.isClickable || source.isLongClickable) return source
    var parent = source.parent
    var depth = 0
    while (parent != null && depth < 3) {
      if (parent.isClickable || parent.isLongClickable) return parent
      parent = parent.parent
      depth += 1
    }
    return source
  }

  private fun findMatchingNode(action: RecordedAction): AccessibilityNodeInfo? {
    val root = rootInActiveWindow ?: return null
    val targetViewId = action.viewId?.takeIf { it.isNotBlank() }
    val targetText = (action.textValue?.takeIf { it.isNotBlank() } ?: action.targetLabel)
      ?.trim()
      ?.takeIf { it.isNotEmpty() && !it.equals("Screen target", ignoreCase = true) }
    if (targetViewId == null && targetText == null) return null

    val queue = ArrayDeque<AccessibilityNodeInfo>()
    queue.add(root)
    var visited = 0
    var labelMatchNode: AccessibilityNodeInfo? = null

    while (queue.isNotEmpty() && visited < 400) {
      val current = queue.removeFirst()
      visited += 1
      if (current.isVisibleToUser) {
        if (targetViewId != null && current.viewIdResourceName == targetViewId) {
          return current
        }
        if (labelMatchNode == null && targetText != null) {
          val desc = current.contentDescription?.toString()?.trim()
          val text = current.text?.toString()?.trim()
          if (
            desc?.equals(targetText, ignoreCase = true) == true ||
            text?.equals(targetText, ignoreCase = true) == true ||
            text?.contains(targetText, ignoreCase = true) == true
          ) {
            labelMatchNode = current
          }
        }
      }
      for (i in 0 until current.childCount) {
        current.getChild(i)?.let { queue.addLast(it) }
      }
    }
    return labelMatchNode
  }

  private fun resolveLiveTargetPoint(
    action: RecordedAction,
    fallbackX: Float,
    fallbackY: Float
  ): Pair<Float, Float> {
    val root = rootInActiveWindow ?: return Pair(fallbackX, fallbackY)
    val targetViewId = action.viewId?.takeIf { it.isNotBlank() }
    val targetLabel = action.targetLabel?.trim()?.takeIf {
      it.isNotEmpty() && !it.equals("Screen target", ignoreCase = true)
    }
    if (targetViewId == null && targetLabel == null) {
      return Pair(fallbackX, fallbackY)
    }

    val (screenW, screenH) = getScreenDimensions()
    val queue = ArrayDeque<AccessibilityNodeInfo>()
    queue.add(root)
    val rect = Rect()

    var bestIdPoint: Pair<Float, Float>? = null
    var bestIdDist = Double.MAX_VALUE
    var bestLabelPoint: Pair<Float, Float>? = null
    var bestLabelDist = Double.MAX_VALUE
    var visited = 0

    while (queue.isNotEmpty() && visited < 400) {
      val current = queue.removeFirst()
      visited += 1

      if (current.isVisibleToUser) {
        val idMatch = targetViewId != null && current.viewIdResourceName == targetViewId
        val labelMatch = !idMatch && targetLabel != null && (
          current.contentDescription?.toString()?.trim()?.equals(targetLabel, ignoreCase = true) == true ||
            current.text?.toString()?.trim()?.equals(targetLabel, ignoreCase = true) == true
          )

        if (idMatch || labelMatch) {
          current.getBoundsInScreen(rect)
          val isFullScreen =
            rect.width() >= (screenW * 0.92f).toInt() &&
              rect.height() >= (screenH * 0.85f).toInt()
          if (!rect.isEmpty && !isFullScreen) {
            val cx = rect.centerX().toFloat().coerceIn(1f, (screenW - 1).toFloat())
            val cy = rect.centerY().toFloat().coerceIn(1f, (screenH - 1).toFloat())
            val dist = hypot((cx - fallbackX).toDouble(), (cy - fallbackY).toDouble())
            if (idMatch && dist < bestIdDist) {
              bestIdDist = dist
              bestIdPoint = Pair(cx, cy)
            } else if (labelMatch && dist < bestLabelDist) {
              bestLabelDist = dist
              bestLabelPoint = Pair(cx, cy)
            }
          }
        }
      }

      for (i in 0 until current.childCount) {
        current.getChild(i)?.let { queue.addLast(it) }
      }
    }

    return bestIdPoint ?: bestLabelPoint ?: Pair(fallbackX, fallbackY)
  }

  private fun findEditableNodeNear(
    node: AccessibilityNodeInfo?,
    x: Int,
    y: Int
  ): AccessibilityNodeInfo? {
    if (node == null) return null
    var fallback: AccessibilityNodeInfo? = null
    val stack = ArrayDeque<AccessibilityNodeInfo>()
    stack.add(node)
    val rect = Rect()
    while (stack.isNotEmpty()) {
      val current = stack.removeFirst()
      if (current.isEditable && current.isVisibleToUser) {
        current.getBoundsInScreen(rect)
        if (rect.contains(x, y)) return current
        if (fallback == null) fallback = current
      }
      for (i in 0 until current.childCount) {
        current.getChild(i)?.let { stack.addLast(it) }
      }
    }
    return fallback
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

  data class InspectedNodeInfo(
    val packageName: String?,
    val appName: String?,
    val viewId: String?,
    val label: String?,
    val isEditable: Boolean,
  )

  fun inspectNodeAt(x: Float, y: Float): InspectedNodeInfo {
    val root = rootInActiveWindow ?: return InspectedNodeInfo(null, null, null, null, false)
    val rootPkg = root.packageName?.toString()
    val appLabel = rootPkg?.let { resolveAppLabel(it) }
    val ix = x.toInt()
    val iy = y.toInt()
    val rect = Rect()

    var bestNode: AccessibilityNodeInfo? = null
    var bestArea = Long.MAX_VALUE
    var foundEditable = false

    val queue = ArrayDeque<AccessibilityNodeInfo>()
    queue.add(root)
    var visited = 0
    while (queue.isNotEmpty() && visited < 400) {
      val current = queue.removeFirst()
      visited += 1
      if (current.isVisibleToUser) {
        current.getBoundsInScreen(rect)
        if (!rect.isEmpty && rect.contains(ix, iy)) {
          val area = rect.width().toLong() * rect.height().toLong()
          if (current.isEditable) {
            foundEditable = true
          }
          val hasUsefulMeta =
            !current.viewIdResourceName.isNullOrBlank() ||
              !current.contentDescription.isNullOrBlank() ||
              !current.text.isNullOrBlank() ||
              current.isClickable ||
              current.isEditable
          if (hasUsefulMeta && area < bestArea) {
            bestArea = area
            bestNode = current
          }
        }
      }
      for (i in 0 until current.childCount) {
        current.getChild(i)?.let { queue.addLast(it) }
      }
    }

    val chosen = bestNode
    val contentDesc = chosen?.contentDescription?.toString()?.trim()?.takeIf { it.isNotEmpty() }
    val text = chosen?.text?.toString()?.trim()?.takeIf { it.isNotEmpty() }
    val viewIdShort = chosen?.viewIdResourceName?.substringAfterLast('/')?.takeIf { it.isNotEmpty() }
    val label = (contentDesc ?: text ?: viewIdShort)?.take(40)

    return InspectedNodeInfo(
      packageName = chosen?.packageName?.toString() ?: rootPkg,
      appName = appLabel,
      viewId = chosen?.viewIdResourceName,
      label = label,
      isEditable = foundEditable || (chosen?.isEditable == true),
    )
  }

  fun forwardGesture(
    startX: Float,
    startY: Float,
    endX: Float,
    endY: Float,
    durationMs: Long,
    isSwipe: Boolean,
    onDone: () -> Unit
  ) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) {
      onDone()
      return
    }
    val (screenW, screenH) = getScreenDimensions()
    val sx = startX.coerceIn(1f, (screenW - 1).toFloat())
    val sy = startY.coerceIn(1f, (screenH - 1).toFloat())
    val ex = endX.coerceIn(1f, (screenW - 1).toFloat())
    val ey = endY.coerceIn(1f, (screenH - 1).toFloat())
    val safeDuration = if (isSwipe) {
      durationMs.coerceIn(100L, 1800L)
    } else {
      durationMs.coerceIn(40L, 1800L)
    }

    val path = Path().apply {
      moveTo(sx, sy)
      if (isSwipe) {
        lineTo(ex, ey)
      }
    }
    val stroke = GestureDescription.StrokeDescription(path, 0L, safeDuration)
    val gesture = GestureDescription.Builder().addStroke(stroke).build()

    val dispatched = dispatchGesture(
      gesture,
      object : GestureResultCallback() {
        override fun onCompleted(gestureDescription: GestureDescription?) {
          mainHandler.post { onDone() }
        }

        override fun onCancelled(gestureDescription: GestureDescription?) {
          mainHandler.post { onDone() }
        }
      },
      null
    )
    if (!dispatched) {
      mainHandler.post { onDone() }
    }
  }
}
