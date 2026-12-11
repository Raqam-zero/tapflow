package com.raqamzero.tapflow.accessibility

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.text.TextUtils
import android.util.Base64
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

class TapFlowAccessibilityModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TapFlowAccessibility")

    Events(
      "onActionCaptured",
      "onRecordingStateChanged",
      "onRecordingConfirmed",
      "onPlaybackProgress",
      "onPlaybackCompleted",
      "onPlaybackError",
      "onAppTriggerFired"
    )

    OnCreate {
      TapFlowBridge.eventEmitter = { eventName, payload ->
        sendEvent(eventName, payload)
      }
    }

    OnDestroy {
      TapFlowBridge.eventEmitter = null
    }

    AsyncFunction("getPermissionStatus") {
      val context = appContext.reactContext ?: return@AsyncFunction mapOf(
        "accessibilityEnabled" to false,
        "overlayEnabled" to false,
        "isNativeAvailable" to true,
        "apiLevel" to Build.VERSION.SDK_INT,
      )
      mapOf(
        "accessibilityEnabled" to isAccessibilityEnabled(context),
        "overlayEnabled" to Settings.canDrawOverlays(context),
        "isNativeAvailable" to true,
        "apiLevel" to Build.VERSION.SDK_INT,
      )
    }

    AsyncFunction("openAccessibilitySettings") {
      val context = appContext.reactContext ?: return@AsyncFunction false
      val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
      true
    }

    AsyncFunction("openOverlaySettings") {
      val context = appContext.reactContext ?: return@AsyncFunction false
      val intent = Intent(
        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
        Uri.parse("package:${context.packageName}")
      ).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
      true
    }

    AsyncFunction("getInstalledApps") {
      val context = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, Any?>>()
      val pm = context.packageManager
      val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
        addCategory(Intent.CATEGORY_LAUNCHER)
      }
      val resolved = pm.queryIntentActivities(mainIntent, 0)
      resolved
        .mapNotNull { info ->
          val pkg = info.activityInfo?.packageName ?: return@mapNotNull null
          if (pkg == context.packageName) return@mapNotNull null
          val label = info.loadLabel(pm)?.toString() ?: pkg
          val iconUri = runCatching { drawableToDataUri(info.loadIcon(pm)) }.getOrNull()
          mapOf("packageName" to pkg, "appName" to label, "iconUri" to iconUri)
        }
        .distinctBy { it["packageName"] }
        .sortedBy { (it["appName"] as? String)?.lowercase() }
    }

    AsyncFunction("startRecording") { minimizeApp: Boolean ->
      startRecordingInternal(mapOf("minimizeApp" to minimizeApp))
    }

    AsyncFunction("startRecordingWithOptions") { rawOptions: Map<String, Any?> ->
      startRecordingInternal(rawOptions)
    }

    AsyncFunction("pauseRecording") {
      TapFlowBridge.pauseRecordingSession()
      true
    }

    AsyncFunction("resumeRecording") {
      TapFlowBridge.resumeRecordingSession()
      true
    }

    AsyncFunction("confirmRecording") {
      val context = appContext.reactContext
      val actions = TapFlowBridge.confirmRecordingSession()
      if (context != null) {
        val intent = Intent(context, TapFlowOverlayService::class.java).apply {
          action = TapFlowOverlayService.ACTION_HIDE
        }
        context.startService(intent)
      }
      actions.map { it.toMap() }
    }

    AsyncFunction("cancelRecording") {
      val context = appContext.reactContext
      TapFlowBridge.cancelRecordingSession()
      if (context != null) {
        val intent = Intent(context, TapFlowOverlayService::class.java).apply {
          action = TapFlowOverlayService.ACTION_HIDE
        }
        context.startService(intent)
      }
      true
    }

    AsyncFunction("getCapturedActions") {
      TapFlowBridge.capturedActions.map { it.toMap() }
    }

    AsyncFunction("startPlayback") { rawActions: List<Map<String, Any?>>, rawOptions: Map<String, Any?>? ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      val service = TapFlowBridge.accessibilityService ?: return@AsyncFunction false
      val actions = rawActions.map { RecordedAction.fromMap(it) }
      val options = PlaybackOptions.fromMap(rawOptions)
      if (Settings.canDrawOverlays(context)) {
        val hudIntent = Intent(context, TapFlowOverlayService::class.java).apply {
          action = TapFlowOverlayService.ACTION_SHOW_PLAYBACK
        }
        ContextCompat.startForegroundService(context, hudIntent)
      }
      service.startPlayback(actions, options)
      true
    }

    AsyncFunction("pausePlayback") {
      TapFlowBridge.accessibilityService?.pausePlayback()
      true
    }

    AsyncFunction("resumePlayback") {
      TapFlowBridge.accessibilityService?.resumePlayback()
      true
    }

    AsyncFunction("stopPlayback") {
      val context = appContext.reactContext
      TapFlowBridge.accessibilityService?.stopPlayback()
      if (context != null) {
        val intent = Intent(context, TapFlowOverlayService::class.java).apply {
          action = TapFlowOverlayService.ACTION_HIDE
        }
        context.startService(intent)
      }
      true
    }

    AsyncFunction("syncAppTriggers") { rawTriggers: List<Map<String, Any?>> ->
      val bindings = rawTriggers.mapNotNull { AppTriggerBinding.fromMap(it) }
      TapFlowBridge.replaceAppTriggers(bindings)
      true
    }
  }

  private fun startRecordingInternal(rawOptions: Map<String, Any?>): Boolean {
    val context = appContext.reactContext ?: return false
    if (!isAccessibilityEnabled(context) || !Settings.canDrawOverlays(context)) {
      return false
    }
    val sessionOptions = RecordingSessionOptions.fromMap(rawOptions)
    val minimizeApp = (rawOptions["minimizeApp"] as? Boolean) ?: true
    val targetPkg = (rawOptions["targetPackageName"] as? String)?.takeIf { it.isNotBlank() }
    val targetAppName = (rawOptions["targetAppName"] as? String)?.takeIf { it.isNotBlank() }

    TapFlowBridge.beginRecordingSession(sessionOptions)

    val hudIntent = Intent(context, TapFlowOverlayService::class.java).apply {
      action = TapFlowOverlayService.ACTION_SHOW_RECORDER
    }
    ContextCompat.startForegroundService(context, hudIntent)

    if (targetPkg != null) {
      val launchIntent = context.packageManager.getLaunchIntentForPackage(targetPkg)
      if (launchIntent != null) {
        TapFlowBridge.lastRecordedPackage = targetPkg
        val resolvedName = targetAppName ?: runCatching {
          val info = context.packageManager.getApplicationInfo(targetPkg, 0)
          context.packageManager.getApplicationLabel(info).toString()
        }.getOrDefault(targetPkg.substringAfterLast('.'))
        TapFlowBridge.recordAction(
          RecordedAction(
            type = "app_launch",
            timestamp = System.currentTimeMillis(),
            delayMs = 250L,
            durationMs = 1400L,
            x = 0.5f,
            y = 0.5f,
            packageName = targetPkg,
            appName = resolvedName,
            targetLabel = "Open $resolvedName",
          )
        )
        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
        context.startActivity(launchIntent)
        return true
      }
    }

    if (minimizeApp) {
      appContext.currentActivity?.moveTaskToBack(true)
    }
    return true
  }

  private fun isAccessibilityEnabled(context: Context): Boolean {
    if (TapFlowBridge.accessibilityService != null) return true
    val expected = "${context.packageName}/${TapFlowAccessibilityService::class.java.name}"
    val enabled = Settings.Secure.getString(
      context.contentResolver,
      Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
    ) ?: return false
    val splitter = TextUtils.SimpleStringSplitter(':')
    splitter.setString(enabled)
    while (splitter.hasNext()) {
      if (splitter.next().equals(expected, ignoreCase = true)) {
        return true
      }
    }
    return false
  }

  private fun drawableToDataUri(drawable: Drawable): String {
    val size = 96
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    drawable.setBounds(0, 0, size, size)
    drawable.draw(canvas)
    val stream = ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.PNG, 85, stream)
    bitmap.recycle()
    val encoded = Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP)
    return "data:image/png;base64,$encoded"
  }
}
