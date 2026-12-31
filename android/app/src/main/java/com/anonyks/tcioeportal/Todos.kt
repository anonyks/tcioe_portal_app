package com.anonyks.tcioeportal

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.util.Calendar

private const val CHANNEL = "todo"

/**
 * The to-do list the Home page shows, and its reminders. Each task carries "at", when it is
 * next to be told, or 0. One timer is set at a time, for the earliest.
 */
object Todos {
    private fun prefs(context: Context) = context.getSharedPreferences("todos", Context.MODE_PRIVATE)

    fun list(context: Context): String = prefs(context).getString("list", "[]") ?: "[]"

    fun save(context: Context, json: String) {
        prefs(context).edit().putString("list", json).apply()
        schedule(context)
    }

    private fun tasks(context: Context): List<JSONObject> = try {
        val array = JSONArray(list(context))
        (0 until array.length()).map { array.getJSONObject(it) }
    } catch (e: JSONException) {
        emptyList()
    }

    private fun waiting(task: JSONObject) = !task.optBoolean("done") && task.optLong("at") > 0

    private fun alarm(context: Context) = PendingIntent.getBroadcast(
        context, 1, Intent(context, ReminderReceiver::class.java).setAction("todo"),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    fun schedule(context: Context) {
        val manager = context.getSystemService(AlarmManager::class.java)
        manager.cancel(alarm(context))
        // A time already past goes off at once: the phone was off when it was due.
        val at = tasks(context).filter { waiting(it) }.minOfOrNull { it.optLong("at") } ?: return
        if (Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms()) {
            manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm(context))
        } else {
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm(context))
        }
    }

    /** Tells every task whose time has come, and moves repeating ones to their next time. */
    fun ring(context: Context) {
        val now = System.currentTimeMillis()
        val all = tasks(context)
        all.filter { waiting(it) && it.optLong("at") <= now }.forEach { task ->
            show(context, task)
            val step = when (task.optString("repeat")) {
                "daily" -> Calendar.DATE to 1
                "weekly" -> Calendar.DATE to 7
                "monthly" -> Calendar.MONTH to 1
                else -> null
            }
            if (step == null) {
                task.put("at", 0)
            } else {
                val next = Calendar.getInstance()
                next.timeInMillis = task.optLong("at")
                while (next.timeInMillis <= now) next.add(step.first, step.second)
                task.put("at", next.timeInMillis)
            }
        }
        save(context, JSONArray(all).toString())
    }

    /** "Done" pressed on the notification. A repeating task stays, for its next time. */
    fun done(context: Context, id: Long) {
        context.getSystemService(NotificationManager::class.java).cancel("todo", id.toInt())
        val all = tasks(context)
        all.filter { it.optLong("id") == id && it.optString("repeat").isEmpty() }.forEach {
            it.put("done", true).put("at", 0)
        }
        save(context, JSONArray(all).toString())
    }

    private fun show(context: Context, task: JSONObject) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, "To-do reminders", NotificationManager.IMPORTANCE_HIGH)
        )
        val id = task.optLong("id")
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE,
        )
        val done = PendingIntent.getBroadcast(
            context, id.toInt(),
            Intent(context, ReminderReceiver::class.java).setAction("todo-done").putExtra("id", id),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val due = listOf(task.optString("due"), task.optString("time")).filter { it.isNotEmpty() }.joinToString(" ")
        val note = task.optString("note").ifEmpty { if (due.isEmpty()) "To-do reminder" else "Due $due" }
        manager.notify(
            "todo", id.toInt(),
            Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_class)
                .setContentTitle(task.optString("title"))
                .setContentText(note)
                .setStyle(Notification.BigTextStyle().bigText(note))
                .setContentIntent(open)
                .setAutoCancel(true)
                .addAction(Notification.Action.Builder(null, "Done", done).build())
                .build(),
        )
    }
}
