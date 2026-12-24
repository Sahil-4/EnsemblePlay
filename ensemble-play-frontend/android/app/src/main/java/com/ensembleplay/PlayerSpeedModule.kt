package com.ensembleplay

import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import com.brentvatne.exoplayer.ReactExoplayerView
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.common.UIManagerType

/**
 * Sets the video's speed, also while the app is in the background or the small window. A
 * `rate` prop set in JavaScript does not reach the player there.
 */
class PlayerSpeedModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  private val handler = Handler(Looper.getMainLooper())
  private val backToNormal = Runnable { apply(NORMAL) }

  override fun getName(): String = NAME

  /**
   * Plays at `speed`, pitch kept. Any speed but 1 ends by itself after two seconds unless it
   * is set again, so JavaScript that stops running can't leave the video too fast or slow.
   */
  @ReactMethod
  fun setSpeed(speed: Double) {
    handler.post {
      handler.removeCallbacks(backToNormal)
      apply(speed.toFloat())
      if (speed.toFloat() != NORMAL) handler.postDelayed(backToNormal, EXPIRY_MS)
    }
  }

  private fun apply(speed: Float) {
    val root = reactApplicationContext.currentActivity?.window?.decorView ?: return
    val player = findPlayer(root) ?: return
    val rate = Arguments.createMap().apply { putDouble("rate", speed.toDouble()) }
    UIManagerHelper.getUIManager(reactApplicationContext, UIManagerType.FABRIC)
        ?.synchronouslyUpdateViewOnUIThread(player.id, rate)
  }

  /** The app shows one video at most. */
  private fun findPlayer(view: View): View? {
    if (view is ReactExoplayerView) return view
    if (view !is ViewGroup) return null
    for (i in 0 until view.childCount) findPlayer(view.getChildAt(i))?.let { return it }
    return null
  }

  companion object {
    const val NAME = "PlayerSpeed"
    private const val NORMAL = 1f
    private const val EXPIRY_MS = 2000L
  }
}

class PlayerSpeedPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == PlayerSpeedModule.NAME) PlayerSpeedModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
        PlayerSpeedModule.NAME to
            ReactModuleInfo(
                PlayerSpeedModule.NAME,
                PlayerSpeedModule::class.java.name,
                false, // canOverrideExistingModule
                false, // needsEagerInit
                false, // isCxxModule
                false, // isTurboModule
            )
    )
  }
}
