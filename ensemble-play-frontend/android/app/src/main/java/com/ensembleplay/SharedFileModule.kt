package com.ensembleplay

import android.net.Uri
import android.provider.OpenableColumns
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import kotlin.concurrent.thread

/** Reads the name and size of a file that another app shared. */
class SharedFileModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  /**
   * Resolves to `{ name, size }`, each null if the other app doesn't tell. Rejects if the
   * file can't be read.
   */
  @ReactMethod
  fun getInfo(uri: String, promise: Promise) {
    // Its own thread: the other app answers this query and may be slow.
    thread(name = "shared-file-info") {
      try {
        val columns = arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
        val info =
            reactApplicationContext.contentResolver
                .query(Uri.parse(uri), columns, null, null, null)
                ?.use { cursor ->
                  if (!cursor.moveToFirst()) return@use null
                  val name = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                  val size = cursor.getColumnIndex(OpenableColumns.SIZE)
                  Arguments.createMap().apply {
                    putString("name", if (name < 0) null else cursor.getString(name))
                    if (size < 0 || cursor.isNull(size)) putNull("size")
                    else putDouble("size", cursor.getLong(size).toDouble())
                  }
                }
        if (info != null) promise.resolve(info)
        else promise.reject(UNREADABLE, "The file has no name or size")
      } catch (e: Exception) {
        promise.reject(UNREADABLE, e)
      }
    }
  }

  companion object {
    const val NAME = "SharedFile"
    private const val UNREADABLE = "UNREADABLE"
  }
}

class SharedFilePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == SharedFileModule.NAME) SharedFileModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
        SharedFileModule.NAME to
            ReactModuleInfo(
                SharedFileModule.NAME,
                SharedFileModule::class.java.name,
                false, // canOverrideExistingModule
                false, // needsEagerInit
                false, // isCxxModule
                false, // isTurboModule
            )
    )
  }
}
