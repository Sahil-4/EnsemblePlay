package com.ensembleplay

import android.content.Intent
import android.net.Uri
import androidx.core.content.IntentCompat

// Not in the manifest, so only this app can produce such a link.
private const val SCHEME = "ensembleplay-media"

/**
 * Turns a video or text that another app opened or shared into a VIEW intent with an
 * `ensembleplay-media://` link, which React Native's Linking hands to JavaScript. Without
 * a readable file or text the link has no value, so JavaScript can say what went wrong.
 * Any other intent is returned as it is, except one that already carries such a link:
 * that loses it.
 */
internal fun toSharedMediaIntent(intent: Intent): Intent {
  val data = intent.data
  if (SCHEME.equals(data?.scheme, ignoreCase = true)) return Intent(Intent.ACTION_MAIN)

  val type = intent.type.orEmpty()
  return when {
    intent.action == Intent.ACTION_VIEW && data?.scheme == "content" -> fileIntent(data)
    intent.action == Intent.ACTION_SEND && type.startsWith("video/") ->
        fileIntent(
            readExtra {
              IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java)
            }
        )
    intent.action == Intent.ACTION_SEND && type == "text/plain" ->
        mediaIntent(
            "text",
            "text",
            readExtra { intent.getCharSequenceExtra(Intent.EXTRA_TEXT) }?.toString(),
        )
    else -> intent
  }
}

private fun fileIntent(file: Uri?): Intent =
    mediaIntent("file", "uri", file?.takeIf { it.scheme == "content" }?.toString())

private fun mediaIntent(kind: String, key: String, value: String?): Intent {
  val link = Uri.Builder().scheme(SCHEME).authority(kind)
  if (value != null) link.appendQueryParameter(key, value)
  return Intent(Intent.ACTION_VIEW, link.build())
}

// The extras come from another app: reading damaged ones throws.
private fun <T> readExtra(read: () -> T?): T? =
    try {
      read()
    } catch (_: RuntimeException) {
      null
    }
