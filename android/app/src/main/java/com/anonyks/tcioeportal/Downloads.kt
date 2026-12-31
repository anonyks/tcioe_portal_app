package com.anonyks.tcioeportal

import android.app.Activity
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build

/** Opens each of the app's downloads, such as a notice PDF, in the phone's app for it. */
class Downloads(private val activity: Activity) {
    private val manager = activity.getSystemService(DownloadManager::class.java)
    private val waiting = mutableSetOf<Long>()

    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            val id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1)
            if (!waiting.remove(id)) return
            // Null when the download failed; Android's own notification says so.
            val file = manager.getUriForDownloadedFile(id) ?: return
            val view = Intent(Intent.ACTION_VIEW)
                .setDataAndType(file, manager.getMimeTypeForDownloadedFile(id))
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            try {
                activity.startActivity(view)
            } catch (e: ActivityNotFoundException) {
                // No app for this kind of file; it stays in Downloads.
            }
        }
    }

    init {
        val filter = IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE)
        if (Build.VERSION.SDK_INT >= 33) {
            activity.registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED)
        } else {
            activity.registerReceiver(receiver, filter)
        }
    }

    fun start(request: DownloadManager.Request) {
        waiting.add(manager.enqueue(request))
    }

    fun close() = activity.unregisterReceiver(receiver)
}
