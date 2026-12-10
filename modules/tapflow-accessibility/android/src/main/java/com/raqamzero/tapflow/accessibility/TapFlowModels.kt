package com.raqamzero.tapflow.accessibility

import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList

data class RecordedAction(
  val id: String = UUID.randomUUID().toString(),
  val type: String,
  val timestamp: Long = System.currentTimeMillis(),
  val delayMs: Long = 350L,
  val durationMs: Long = 90L,
  val x: Float = 0.5f,
  val y: Float = 0.5f,
  val endX: Float? = null,
  val endY: Float? = null,
  val screenWidth: Int = 1080,
  val screenHeight: Int = 2400,
  val packageName: String? = null,
  val appName: String? = null,
  val targetLabel: String? = null,
  val textValue: String? = null,
  val viewId: String? = null,
) {
  fun toMap(): Map<String, Any?> = mapOf(
    "id" to id,
    "type" to type,
    "timestamp" to timestamp.toDouble(),
    "delayMs" to delayMs.toDouble(),
    "durationMs" to durationMs.toDouble(),
    "x" to x.toDouble(),
    "y" to y.toDouble(),
    "endX" to endX?.toDouble(),
    "endY" to endY?.toDouble(),
    "screenWidth" to screenWidth,
    "screenHeight" to screenHeight,
    "packageName" to packageName,
    "appName" to appName,
    "targetLabel" to targetLabel,
    "textValue" to textValue,
    "viewId" to viewId,
  )

  companion object {
    fun fromMap(map: Map<String, Any?>): RecordedAction {
      fun numToLong(value: Any?, fallback: Long): Long = when (value) {
        is Number -> value.toLong()
        is String -> value.toLongOrNull() ?: fallback
        else -> fallback
      }

      fun numToFloat(value: Any?, fallback: Float): Float = when (value) {
        is Number -> value.toFloat()
        is String -> value.toFloatOrNull() ?: fallback
        else -> fallback
      }

      fun numToNullableFloat(value: Any?): Float? = when (value) {
        is Number -> value.toFloat()
        is String -> value.toFloatOrNull()
        else -> null
      }

      fun numToInt(value: Any?, fallback: Int): Int = when (value) {
        is Number -> value.toInt()
        is String -> value.toIntOrNull() ?: fallback
        else -> fallback
      }

      return RecordedAction(
        id = (map["id"] as? String) ?: UUID.randomUUID().toString(),
        type = (map["type"] as? String) ?: "tap",
        timestamp = numToLong(map["timestamp"], System.currentTimeMillis()),
        delayMs = numToLong(map["delayMs"], 350L).coerceAtLeast(0L),
        durationMs = numToLong(map["durationMs"], 90L).coerceAtLeast(30L),
        x = numToFloat(map["x"], 0.5f).coerceIn(0f, 1f),
        y = numToFloat(map["y"], 0.5f).coerceIn(0f, 1f),
        endX = numToNullableFloat(map["endX"])?.coerceIn(0f, 1f),
        endY = numToNullableFloat(map["endY"])?.coerceIn(0f, 1f),
        screenWidth = numToInt(map["screenWidth"], 1080),
        screenHeight = numToInt(map["screenHeight"], 2400),
        packageName = map["packageName"] as? String,
        appName = map["appName"] as? String,
        targetLabel = map["targetLabel"] as? String,
        textValue = map["textValue"] as? String,
        viewId = map["viewId"] as? String,
      )
    }
  }
}

data class PlaybackOptions(
  val speedMultiplier: Float = 1.0f,
  val repeatCount: Int = 1,
  val loopDelayMs: Long = 1000L,
  val showTouchMarkers: Boolean = true,
) {
  companion object {
    fun fromMap(map: Map<String, Any?>?): PlaybackOptions {
      if (map == null) return PlaybackOptions()
      val speed = (map["speedMultiplier"] as? Number)?.toFloat()?.coerceIn(0.25f, 4.0f) ?: 1.0f
      val repeat = (map["repeatCount"] as? Number)?.toInt()?.coerceIn(0, 999) ?: 1
      val loopDelay = (map["loopDelayMs"] as? Number)?.toLong()?.coerceAtLeast(0L) ?: 1000L
      val markers = (map["showTouchMarkers"] as? Boolean) ?: true
      return PlaybackOptions(speed, repeat, loopDelay, markers)
    }
  }
}

object TapFlowBridge {
  @Volatile
  var accessibilityService: TapFlowAccessibilityService? = null

  @Volatile
  var overlayService: TapFlowOverlayService? = null

  @Volatile
  var isRecording: Boolean = false

  @Volatile
  var isRecordingPaused: Boolean = false

  @Volatile
  var isPlaying: Boolean = false

  @Volatile
  var isPlaybackPaused: Boolean = false

  @Volatile
  var lastActionTimestamp: Long = 0L

  @Volatile
  var lastRecordedPackage: String? = null

  val capturedActions = CopyOnWriteArrayList<RecordedAction>()

  @Volatile
  var eventEmitter: ((eventName: String, payload: Map<String, Any?>) -> Unit)? = null

  fun emit(eventName: String, payload: Map<String, Any?>) {
    eventEmitter?.invoke(eventName, payload)
  }

  fun beginRecordingSession() {
    capturedActions.clear()
    isRecording = true
    isRecordingPaused = false
    lastActionTimestamp = System.currentTimeMillis()
    lastRecordedPackage = null
    emit(
      "onRecordingStateChanged",
      mapOf("state" to "recording", "actionCount" to 0)
    )
    overlayService?.updateHudState()
  }

  fun pauseRecordingSession() {
    if (!isRecording) return
    isRecordingPaused = true
    emit(
      "onRecordingStateChanged",
      mapOf("state" to "paused", "actionCount" to capturedActions.size)
    )
    overlayService?.updateHudState()
  }

  fun resumeRecordingSession() {
    if (!isRecording) return
    isRecordingPaused = false
    lastActionTimestamp = System.currentTimeMillis()
    emit(
      "onRecordingStateChanged",
      mapOf("state" to "recording", "actionCount" to capturedActions.size)
    )
    overlayService?.updateHudState()
  }

  fun recordAction(action: RecordedAction) {
    if (!isRecording || isRecordingPaused) return
    capturedActions.add(action)
    lastActionTimestamp = action.timestamp
    emit("onActionCaptured", action.toMap())
    overlayService?.updateHudState()
  }

  // Updates the latest text_input step in-place while the user types continuously.
  fun upsertTextAction(action: RecordedAction) {
    if (!isRecording || isRecordingPaused) return
    val lastIdx = capturedActions.size - 1
    if (lastIdx >= 0) {
      val prev = capturedActions[lastIdx]
      if (
        prev.type == "text_input" &&
        prev.packageName == action.packageName &&
        (action.timestamp - prev.timestamp) < 5_000L
      ) {
        val merged = prev.copy(
          timestamp = action.timestamp,
          textValue = action.textValue,
          targetLabel = action.targetLabel,
          x = action.x,
          y = action.y,
        )
        capturedActions[lastIdx] = merged
        lastActionTimestamp = action.timestamp
        overlayService?.updateHudState()
        return
      }
    }
    recordAction(action)
  }

  fun confirmRecordingSession(): List<RecordedAction> {
    val snapshot = capturedActions.toList()
    isRecording = false
    isRecordingPaused = false
    emit(
      "onRecordingConfirmed",
      mapOf(
        "actions" to snapshot.map { it.toMap() },
        "actionCount" to snapshot.size,
      )
    )
    emit(
      "onRecordingStateChanged",
      mapOf("state" to "idle", "actionCount" to snapshot.size)
    )
    return snapshot
  }

  fun cancelRecordingSession() {
    capturedActions.clear()
    isRecording = false
    isRecordingPaused = false
    emit(
      "onRecordingStateChanged",
      mapOf("state" to "idle", "actionCount" to 0)
    )
  }
}
