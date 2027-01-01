package com.anonyks.tcioeportal

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONException
import java.util.Calendar

private const val LEAD_MS = 10 * 60 * 1000L
private const val CHANNEL = "classes"

/**
 * A notification ten minutes before each class, from the weekly routine last read off the
 * portal. It all stays on the phone. One timer is set at a time, for the next class.
 */
object Reminders {
    private val days = listOf("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")

    private fun prefs(context: Context) = context.getSharedPreferences("reminders", Context.MODE_PRIVATE)

    fun on(context: Context) = prefs(context).getBoolean("on", false)

    fun count(context: Context) = classes(context).size

    fun set(context: Context, on: Boolean) {
        prefs(context).edit().putBoolean("on", on).apply()
        schedule(context)
    }

    fun routine(context: Context, json: String) {
        if (json == prefs(context).getString("classes", null)) return
        prefs(context).edit().putString("classes", json).apply()
        schedule(context)
    }

    fun clear(context: Context) {
        if (!prefs(context).contains("classes") && !on(context)) return
        prefs(context).edit().clear().apply()
        schedule(context)
    }

    private class Lesson(val day: Int, val hour: Int, val minute: Int, val start: String, val title: String, val room: String) {
        /** When this class next starts after the given moment. */
        fun next(after: Long): Long {
            val time = Calendar.getInstance()
            time.timeInMillis = after
            time.set(Calendar.HOUR_OF_DAY, hour)
            time.set(Calendar.MINUTE, minute)
            time.set(Calendar.SECOND, 0)
            time.set(Calendar.MILLISECOND, 0)
            while (time.get(Calendar.DAY_OF_WEEK) != day || time.timeInMillis <= after) time.add(Calendar.DATE, 1)
            return time.timeInMillis
        }
    }

    private fun classes(context: Context): List<Lesson> = try {
        val list = JSONArray(prefs(context).getString("classes", "[]"))
        (0 until list.length()).mapNotNull { index ->
            val item = list.getJSONObject(index)
            val start = item.getString("start")
            val clock = start.split(":").mapNotNull { it.toIntOrNull() }
            val day = days.indexOf(item.getString("day")) + 1
            if (day == 0 || clock.size != 2) null
            else Lesson(day, clock[0], clock[1], start, item.getString("title"), item.optString("room"))
        }
    } catch (e: JSONException) {
        emptyList()
    }

    private fun alarm(context: Context, start: Long) = PendingIntent.getBroadcast(
        context, 0,
        Intent(context, ReminderReceiver::class.java).setAction("remind").putExtra("start", start),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    /** Sets the timer for the next class whose reminder is still ahead. */
    fun schedule(context: Context, after: Long = System.currentTimeMillis() + LEAD_MS) {
        val manager = context.getSystemService(AlarmManager::class.java)
        manager.cancel(alarm(context, 0))
        if (!on(context)) return
        val start = classes(context).minOfOrNull { it.next(after) } ?: return
        val pending = alarm(context, start)
        if (Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms()) {
            manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, start - LEAD_MS, pending)
        } else {
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, start - LEAD_MS, pending)
        }
    }

    fun show(context: Context, start: Long) {
        val now = System.currentTimeMillis()
        // A phone that was off or asleep past the start has nothing useful to say.
        if (!on(context) || now >= start) return
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, "Reminder", NotificationManager.IMPORTANCE_HIGH)
        )
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE,
        )
        val minutes = (start - now + 59_999) / 60_000
        classes(context).filter { it.next(start - 1) == start }.forEachIndexed { index, lesson ->
            manager.notify(
                index,
                Notification.Builder(context, CHANNEL)
                    .setSmallIcon(R.drawable.ic_class)
                    .setContentTitle(lesson.title)
                    .setContentText(listOf("In $minutes min, ${lesson.start}", lesson.room).filter { it.isNotEmpty() }.joinToString(" - "))
                    .setContentIntent(open)
                    .setAutoCancel(true)
                    // Gone once the class is well under way.
                    .setTimeoutAfter(start - now + 30 * 60_000)
                    .build(),
            )
        }
    }
}

/** The timer going off, and the moments after which timers must be set again. */
class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Alerts.schedule(context)
        when (intent.action) {
            "remind" -> Unit
            "todo" -> return Todos.ring(context)
            "todo-done" -> return Todos.done(context, intent.getLongExtra("id", 0))
            else -> {
                Reminders.schedule(context)
                return Todos.schedule(context)
            }
        }
        val start = intent.getLongExtra("start", 0)
        Reminders.show(context, start)
        Reminders.schedule(context, maxOf(start, System.currentTimeMillis()))
    }
}
