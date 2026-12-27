package com.redser.messenger

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.ExistingWorkPolicy
import org.json.JSONArray
import org.json.JSONObject

/**
 * Delivers messages that were saved locally before the app was closed.
 * WorkManager persists this job and resumes it when network access returns.
 */
internal class RedserOutboxWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val token = RedserTokenStore.read(applicationContext) ?: return Result.failure()
        val accountId = applicationContext
            .getSharedPreferences("redser_messenger_local", Context.MODE_PRIVATE)
            .getString("account_user_id", null) ?: return Result.failure()
        val prefs = applicationContext.getSharedPreferences(
            "redser_messenger_local",
            Context.MODE_PRIVATE
        )
        val queueKey = "pending_remote_$accountId"
        val root = runCatching {
            JSONObject(prefs.getString(queueKey, "{}") ?: "{}")
        }.getOrElse { return Result.failure() }

        var hadFailure = false
        val chatIds = root.keys().asSequence().toList()
        for (chatId in chatIds) {
            val messages = root.optJSONArray(chatId) ?: JSONArray()
            var index = 0
            while (index < messages.length()) {
                val item = messages.optJSONObject(index)
                val body = item?.optString("body").orEmpty()
                val localId = item?.optString("localId").orEmpty()
                if (body.isBlank() || localId.isBlank()) {
                    messages.remove(index)
                    continue
                }
                val result = RedserApi.sendMessage(chatId, body, token, localId)
                if (result.isSuccess) {
                    messages.remove(index)
                } else {
                    hadFailure = true
                    index++
                }
            }
            if (messages.length() == 0) root.remove(chatId) else root.put(chatId, messages)
        }
        prefs.edit().putString(queueKey, root.toString()).commit()
        return if (hadFailure) Result.retry() else Result.success()
    }

    companion object {
        private const val UNIQUE_WORK = "redser_outbox_delivery"

        fun enqueue(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()
            val request = OneTimeWorkRequestBuilder<RedserOutboxWorker>()
                .setConstraints(constraints)
                .setBackoffCriteria(
                    androidx.work.BackoffPolicy.EXPONENTIAL,
                    30,
                    java.util.concurrent.TimeUnit.SECONDS
                )
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(
                UNIQUE_WORK,
                ExistingWorkPolicy.APPEND_OR_REPLACE,
                request
            )
        }
    }
}
