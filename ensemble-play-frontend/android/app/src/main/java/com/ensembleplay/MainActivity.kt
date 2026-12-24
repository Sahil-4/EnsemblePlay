package com.ensembleplay

import android.content.Intent
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.swmansion.rnscreens.fragment.restoration.RNScreensFragmentFactory

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "ensembleplay"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  // JavaScript rebuilds the screens itself. If Android restores their saved fragments
  // (font size change, killed process), react-native-screens crashes.
  override fun onCreate(savedInstanceState: Bundle?) {
    supportFragmentManager.fragmentFactory = RNScreensFragmentFactory()

    // Android hands over the original intent again when it recreates or reopens the activity,
    // so an old invite link would rejoin its room, and shared media would start another one.
    val fromRecents = intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0
    if (savedInstanceState != null || fromRecents) intent.data = null
    else intent = toSharedMediaIntent(intent)

    super.onCreate(null)
  }

  // A link tapped while the app was killed arrives here before JavaScript listens for links.
  // JavaScript then reads it from the activity's intent.
  override fun onNewIntent(intent: Intent) {
    val newIntent = toSharedMediaIntent(intent)
    setIntent(newIntent)
    super.onNewIntent(newIntent)
  }
}
