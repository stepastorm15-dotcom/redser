package com.redser.messenger

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URLEncoder
import java.net.URL

internal data class RemoteUser(
    val id: String,
    val displayName: String,
    val username: String?,
    val avatarUrl: String?
)

internal data class AccountSession(val token: String, val user: RemoteUser)

internal object RedserApi {
    // Replace only after deploying the Worker. Never point production users at a placeholder.
    private const val BASE_URL = "https://YOUR-WORKER.workers.dev"

    fun isConfigured(): Boolean = !BASE_URL.contains("YOUR-WORKER")

    suspend fun createAccount(username: String, displayName: String, password: String): Result<AccountSession> =
        accountRequest("/v1/register", mapOf("username" to username, "displayName" to displayName, "password" to password))

    suspend fun signIn(username: String, password: String): Result<AccountSession> =
        accountRequest("/v1/login", mapOf("username" to username, "password" to password))

    private suspend fun accountRequest(path: String, payload: Map<String, String>): Result<AccountSession> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured()) { "Сервер Redser ещё не опубликован." }
                val connection = (URL("$BASE_URL$path").openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 10000
                    readTimeout = 10000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json; charset=utf-8")
                    setRequestProperty("Accept", "application/json")
                }
                try {
                    connection.outputStream.use { it.write(JSONObject(payload).toString().toByteArray(Charsets.UTF_8)) }
                    val status = connection.responseCode
                    val stream = if (status in 200..299) connection.inputStream else connection.errorStream
                    val response = stream.bufferedReader().use { it.readText() }
                    val data = JSONObject(response)
                    if (status !in 200..299) throw IllegalStateException(data.optString("error", "Ошибка сервера: $status"))
                    val user = data.getJSONObject("user")
                    AccountSession(
                        token = data.getString("token"),
                        user = RemoteUser(user.getString("id"), user.getString("displayName"),
                            user.optString("username").takeIf { it.isNotBlank() },
                            user.optString("avatarUrl").takeIf { it.isNotBlank() })
                    )
                } finally { connection.disconnect() }
            }
        }

    suspend fun updateDisplayName(displayName: String, token: String): Result<Unit> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured()) { "Сервер Redser ещё не опубликован." }
                val connection = (URL("$BASE_URL/v1/me").openConnection() as HttpURLConnection).apply {
                    requestMethod = "PATCH"
                    connectTimeout = 10000
                    readTimeout = 10000
                    doOutput = true
                    setRequestProperty("Authorization", "Bearer $token")
                    setRequestProperty("Content-Type", "application/json; charset=utf-8")
                }
                try {
                    connection.outputStream.use {
                        it.write(JSONObject(mapOf("displayName" to displayName)).toString().toByteArray(Charsets.UTF_8))
                    }
                    val status = connection.responseCode
                    if (status !in 200..299) {
                        val response = connection.errorStream?.bufferedReader()?.use { it.readText() }.orEmpty()
                        val message = runCatching { JSONObject(response).optString("error") }.getOrNull()
                        throw IllegalStateException(message?.takeIf { it.isNotBlank() } ?: "Ошибка сервера: $status")
                    }
                } finally { connection.disconnect() }
            }
        }

    suspend fun searchUsers(query: String, token: String): Result<List<RemoteUser>> =
        withContext(Dispatchers.IO) {
            runCatching {
                require(isConfigured()) { "Сервер Redser ещё не опубликован." }
                require(token.isNotBlank()) { "Сначала войдите в аккаунт Redser." }
                val encoded = URLEncoder.encode(query, "UTF-8")
                val connection = (URL("$BASE_URL/v1/users/search?q=$encoded").openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = 10000
                    readTimeout = 10000
                    setRequestProperty("Authorization", "Bearer $token")
                    setRequestProperty("Accept", "application/json")
                }
                try {
                    val status = connection.responseCode
                    val stream = if (status in 200..299) connection.inputStream else connection.errorStream
                    val response = stream.bufferedReader().use { it.readText() }
                    if (status !in 200..299) {
                        val message = runCatching { JSONObject(response).optString("error") }.getOrNull()
                        throw IllegalStateException(message?.takeIf { it.isNotBlank() } ?: "Ошибка сервера: $status")
                    }
                    val users = JSONObject(response).optJSONArray("users") ?: org.json.JSONArray()
                    buildList {
                        for (i in 0 until users.length()) {
                            val user = users.getJSONObject(i)
                            add(RemoteUser(
                                id = user.optString("id"),
                                displayName = user.optString("displayName"),
                                username = user.optString("username").takeIf { it.isNotBlank() && it != "null" },
                                avatarUrl = user.optString("avatarUrl").takeIf { it.isNotBlank() && it != "null" }
                            ))
                        }
                    }
                } finally {
                    connection.disconnect()
                }
            }
        }
}
