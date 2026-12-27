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
internal data class RemoteChat(val id: String, val user: RemoteUser, val lastMessage: String?, val lastMessageAt: String?, val unreadCount: Int)
internal data class RemoteMessage(val id: String, val senderId: String, val body: String, val createdAt: String)
internal data class RemoteMessagePage(val messages: List<RemoteMessage>, val hasMore: Boolean, val nextBefore: String?, val nextBeforeId: String?)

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

    suspend fun listChats(token: String): Result<List<RemoteChat>> = withContext(Dispatchers.IO) {
        runCatching {
            val response = authorizedRequest("/v1/chats", token, "GET")
            val chats = response.optJSONArray("chats") ?: org.json.JSONArray()
            buildList {
                for (i in 0 until chats.length()) {
                    val item = chats.getJSONObject(i)
                    val user = item.getJSONObject("user")
                    add(RemoteChat(
                        id = item.getString("id"),
                        user = RemoteUser(user.getString("id"), user.getString("displayName"),
                            user.optString("username").takeIf { it.isNotBlank() && it != "null" },
                            user.optString("avatarUrl").takeIf { it.isNotBlank() && it != "null" }),
                        lastMessage = item.optString("lastMessage").takeIf { it.isNotBlank() && it != "null" },
                        lastMessageAt = item.optString("lastMessageAt").takeIf { it.isNotBlank() && it != "null" },
                        unreadCount = item.optInt("unreadCount", 0)
                    ))
                }
            }
        }
    }

    suspend fun markChatRead(chatId: String, token: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            authorizedRequest("/v1/chats/${URLEncoder.encode(chatId, "UTF-8")}/read", token, "POST", JSONObject())
            Unit
        }
    }

    suspend fun openChat(userId: String, token: String): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val response = authorizedRequest("/v1/chats", token, "POST", JSONObject(mapOf("userId" to userId)))
            response.getString("chatId")
        }
    }

    suspend fun getMessages(
        chatId: String,
        token: String,
        before: String? = null,
        beforeId: String? = null
    ): Result<RemoteMessagePage> = withContext(Dispatchers.IO) {
        runCatching {
            val query = buildList {
                add("limit=50")
                if (!before.isNullOrBlank()) add("before=" + URLEncoder.encode(before, "UTF-8"))
                if (!beforeId.isNullOrBlank()) add("beforeId=" + URLEncoder.encode(beforeId, "UTF-8"))
            }.joinToString("&")
            val response = authorizedRequest(
                "/v1/chats/${URLEncoder.encode(chatId, "UTF-8")}/messages?$query", token, "GET"
            )
            val messages = response.optJSONArray("messages") ?: org.json.JSONArray()
            val parsed = buildList {
                for (i in 0 until messages.length()) {
                    val item = messages.getJSONObject(i)
                    add(RemoteMessage(item.getString("id"), item.getString("sender_id"),
                        item.getString("body"), item.getString("created_at")))
                }
            }
            val cursor = response.optJSONObject("nextCursor")
            RemoteMessagePage(
                messages = parsed,
                hasMore = response.optBoolean("hasMore", false),
                nextBefore = cursor?.optString("before")?.takeIf { !it.isNullOrBlank() && it != "null" },
                nextBeforeId = cursor?.optString("beforeId")?.takeIf { !it.isNullOrBlank() && it != "null" }
            )
        }
    }

    suspend fun sendMessage(chatId: String, body: String, token: String, clientMessageId: String): Result<RemoteMessage> = withContext(Dispatchers.IO) {
        runCatching {
            val response = authorizedRequest(
                "/v1/chats/${URLEncoder.encode(chatId, "UTF-8")}/messages", token, "POST",
                JSONObject(mapOf("body" to body, "clientMessageId" to clientMessageId))
            )
            val item = response.getJSONObject("message")
            RemoteMessage(item.getString("id"), item.getString("sender_id"),
                item.getString("body"), item.getString("created_at"))
        }
    }

    private fun authorizedRequest(path: String, token: String, method: String, payload: JSONObject? = null): JSONObject {
        require(isConfigured()) { "Сервер Redser ещё не опубликован." }
        val connection = (URL("$BASE_URL$path").openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 10000
            readTimeout = 10000
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("Accept", "application/json")
            if (payload != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
        }
        try {
            if (payload != null) connection.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val response = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            if (status !in 200..299) {
                val message = runCatching { JSONObject(response).optString("error") }.getOrNull()
                throw IllegalStateException(message?.takeIf { it.isNotBlank() } ?: "Ошибка сервера: $status")
            }
            return if (response.isBlank()) JSONObject() else JSONObject(response)
        } finally { connection.disconnect() }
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
