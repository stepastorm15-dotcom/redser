package com.redser.messenger

import android.os.Bundle
import android.content.Intent
import android.net.Uri
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private fun showRedserMessageNotification(context: android.content.Context, notificationId: String, senderName: String, unreadCount: Int) {
    val manager = context.getSystemService(android.content.Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
    val notification = android.app.Notification.Builder(context, "redser_messages")
        .setSmallIcon(android.R.drawable.sym_action_chat)
        .setContentTitle(senderName)
        .setContentText(if (unreadCount > 1) "Новых сообщений: $unreadCount" else "Новое сообщение")
        .setAutoCancel(true)
        .setCategory(android.app.Notification.CATEGORY_MESSAGE)
        .build()
    manager.notify(notificationId.hashCode(), notification)
}

private val Red = Color(0xFFD52B3A)
private val Ink = Color(0xFF20232B)
private val Muted = Color(0xFF858B98)
private val Back = Color(0xFFF6F7FA)
private val CardWhite = Color.White

private data class Person(val id: Int, val name: String, val emoji: String, val preview: String, val time: String, val online: Boolean = false, val hasChat: Boolean = true, val remoteUserId: String? = null, val unreadCount: Int = 0)
private data class ChatDisplayMessage(val body: String, val outgoing: Boolean, val status: String? = null)
private data class PendingRemoteMessage(val localId: String, val body: String)

private fun displayChatTime(timestamp: String?): String =
    timestamp?.let { value -> value.substringAfter('T', "").take(5).takeIf { it.length == 5 } }.orEmpty()

private fun mergeRemoteMessages(
    current: List<RemoteMessage>,
    incoming: List<RemoteMessage>
): List<RemoteMessage> =
    (current + incoming)
        .distinctBy { it.id }
        .sortedWith(compareBy<RemoteMessage> { it.createdAt }.thenBy { it.id })
private fun readCachedRemoteMessages(prefs: android.content.SharedPreferences, accountId: String?, chatId: String): List<RemoteMessage> =
    runCatching {
        val key = "remote_messages_${accountId ?: "guest"}"
        val root = JSONObject(prefs.getString(key, "{}") ?: "{}")
        val array = root.optJSONArray(chatId) ?: JSONArray()
        (0 until array.length()).mapNotNull { index ->
            val item = array.optJSONObject(index) ?: return@mapNotNull null
            RemoteMessage(
                id = item.optString("id"),
                senderId = item.optString("senderId"),
                body = item.optString("body"),
                createdAt = item.optString("createdAt")
            ).takeIf { it.id.isNotBlank() }
        }
    }.getOrDefault(emptyList())

private fun writeCachedRemoteMessages(
    prefs: android.content.SharedPreferences,
    accountId: String?,
    chatId: String,
    messages: List<RemoteMessage>
) {
    runCatching {
        val key = "remote_messages_${accountId ?: "guest"}"
        val root = JSONObject(prefs.getString(key, "{}") ?: "{}")
        val array = JSONArray()
        messages.takeLast(500).forEach { message ->
            array.put(JSONObject().put("id", message.id).put("senderId", message.senderId)
                .put("body", message.body).put("createdAt", message.createdAt))
        }
        root.put(chatId, array)
        prefs.edit().putString(key, root.toString()).apply()
    }
}

private fun readPendingRemoteMessages(
    prefs: android.content.SharedPreferences,
    accountId: String?,
    chatId: String
): List<PendingRemoteMessage> = runCatching {
    val root = JSONObject(prefs.getString("pending_remote_${accountId ?: "guest"}", "{}") ?: "{}")
    val array = root.optJSONArray(chatId) ?: JSONArray()
    (0 until array.length()).mapNotNull { index ->
        val item = array.optJSONObject(index) ?: return@mapNotNull null
        val id = item.optString("localId")
        val body = item.optString("body")
        if (id.isBlank() || body.isBlank()) null else PendingRemoteMessage(id, body)
    }
}.getOrDefault(emptyList())

private fun writePendingRemoteMessages(
    prefs: android.content.SharedPreferences,
    accountId: String?,
    chatId: String,
    messages: List<PendingRemoteMessage>
) {
    runCatching {
        val key = "pending_remote_${accountId ?: "guest"}"
        val root = JSONObject(prefs.getString(key, "{}") ?: "{}")
        val array = JSONArray()
        messages.forEach { array.put(JSONObject().put("localId", it.localId).put("body", it.body)) }
        if (messages.isEmpty()) root.remove(chatId) else root.put(chatId, array)
        prefs.edit().putString(key, root.toString()).apply()
    }
}

private val demoPeople = emptyList<Person>()

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            val channel = android.app.NotificationChannel(
                "redser_messages",
                "Сообщения Redser",
                android.app.NotificationManager.IMPORTANCE_DEFAULT
            ).apply { description = "Уведомления о новых сообщениях Redser" }
            getSystemService(android.app.NotificationManager::class.java).createNotificationChannel(channel)
        }
        if (android.os.Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 7001)
        }
        setContent { RedserMessengerApp() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun RedserMessengerApp() {
    var registered by remember { mutableStateOf(false) }
    var phone by remember { mutableStateOf("") }
    var activeTab by remember { mutableStateOf("Всё") }
    var activeSection by remember { mutableStateOf("Главная") }
    var selectedPerson by remember { mutableStateOf<Person?>(null) }
    var notice by remember { mutableStateOf<String?>(null) }
    var apiToken by remember { mutableStateOf<String?>(null) }
    var activeRemoteChatId by remember { mutableStateOf<String?>(null) }
    var remoteMessages by remember { mutableStateOf<List<RemoteMessage>>(emptyList()) }
    var pendingRemoteMessages by remember { mutableStateOf<List<PendingRemoteMessage>>(emptyList()) }
    var failedRemoteMessageIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    var remoteHasOlder by remember { mutableStateOf(false) }
    var remoteLoadingOlder by remember { mutableStateOf(false) }
    var remoteBefore by remember { mutableStateOf<String?>(null) }
    var remoteBeforeId by remember { mutableStateOf<String?>(null) }
    var authBusy by remember { mutableStateOf(false) }
    var authMessage by remember { mutableStateOf<String?>(null) }
    val authScope = rememberCoroutineScope()
    val context = androidx.compose.ui.platform.LocalContext.current
    val prefs = remember(context) { context.getSharedPreferences("redser_messenger_local", android.content.Context.MODE_PRIVATE) }
    var currentUserId by remember { mutableStateOf(prefs.getString("account_user_id", null)) }
    LaunchedEffect(Unit) {
        val savedToken = RedserTokenStore.read(context)
        phone = prefs.getString("profile_phone", "") ?: ""
        if (!savedToken.isNullOrBlank()) {
            apiToken = savedToken
            registered = true
            RedserOutboxWorker.enqueue(context)
        }
    }
    var localNames by remember {
        mutableStateOf(runCatching {
            val json = JSONObject(prefs.getString("local_names", "{}") ?: "{}")
            json.keys().asSequence().associate { it.toInt() to json.getString(it) }
        }.getOrDefault(emptyMap()))
    }
    var editPerson by remember { mutableStateOf<Person?>(null) }
    var editedName by remember { mutableStateOf("") }
    var showOtherDialog by remember { mutableStateOf(false) }
    var draft by remember { mutableStateOf("") }
    var localMessages by remember {
        mutableStateOf(runCatching {
            val json = JSONObject(prefs.getString("local_messages", "{}") ?: "{}")
            json.keys().asSequence().associate { key ->
                key.toInt() to json.getJSONArray(key).let { array -> (0 until array.length()).map(array::getString) }
            }
        }.getOrDefault(emptyMap()))
    }

    LaunchedEffect(localNames, localMessages) {
        val namesJson = JSONObject()
        localNames.forEach { (id, name) -> namesJson.put(id.toString(), name) }
        val messagesJson = JSONObject()
        localMessages.forEach { (id, messages) -> messagesJson.put(id.toString(), JSONArray(messages)) }
        prefs.edit()
            .putString("local_names", namesJson.toString())
            .putString("local_messages", messagesJson.toString())
            .apply()
    }

    LaunchedEffect(activeRemoteChatId, apiToken) {
        val chatId = activeRemoteChatId
        val token = apiToken
        if (chatId != null && token != null) {
            while (true) {
                RedserApi.getMessages(chatId, token).onSuccess { page ->
                    remoteMessages = mergeRemoteMessages(remoteMessages, page.messages)
                    remoteHasOlder = page.hasMore
                    if (remoteBefore == null) { remoteBefore = page.nextBefore; remoteBeforeId = page.nextBeforeId }
                }
                kotlinx.coroutines.delay(4000)
            }
        }
    }

    LaunchedEffect(activeRemoteChatId, remoteMessages, currentUserId) {
        val chatId = activeRemoteChatId
        if (chatId != null && remoteMessages.isNotEmpty()) {
            writeCachedRemoteMessages(prefs, currentUserId, chatId, remoteMessages)
        }
    }

    LaunchedEffect(activeRemoteChatId, pendingRemoteMessages, currentUserId) {
        val chatId = activeRemoteChatId
        if (chatId != null) writePendingRemoteMessages(prefs, currentUserId, chatId, pendingRemoteMessages)
    }

    LaunchedEffect(activeRemoteChatId, apiToken) {
        val chatId = activeRemoteChatId
        val token = apiToken
        if (chatId != null && !token.isNullOrBlank()) {
            while (true) {
                val pending = pendingRemoteMessages.firstOrNull()
                if (pending != null) {
                    val result = RedserApi.sendMessage(chatId, pending.body, token, pending.localId)
                    result.onSuccess { sent ->
                        remoteMessages = mergeRemoteMessages(remoteMessages, listOf(sent))
                        pendingRemoteMessages = pendingRemoteMessages.filterNot { it.localId == pending.localId }
                        failedRemoteMessageIds = failedRemoteMessageIds - pending.localId
                    }
                    if (result.isFailure) {
                        failedRemoteMessageIds = failedRemoteMessageIds + pending.localId
                        kotlinx.coroutines.delay(12000)
                    } else kotlinx.coroutines.delay(300)
                } else {
                    kotlinx.coroutines.delay(1500)
                }
            }
        }
    }

    MaterialTheme(colorScheme = lightColorScheme(primary = Red, background = Back, surface = CardWhite)) {
        Surface(Modifier.fillMaxSize(), color = Back) {
            when {
                selectedPerson != null -> {
                    val person = selectedPerson!!
                    ChatScreen(
                        person = person,
                        displayName = localNames[person.id] ?: person.name,
                        messages = if (person.remoteUserId != null) (remoteMessages.map { ChatDisplayMessage(it.body, it.senderId == currentUserId, if (it.senderId == currentUserId) "Отправлено" else null) } + pendingRemoteMessages.map { pending -> ChatDisplayMessage(pending.body, true, if (pending.localId in failedRemoteMessageIds) "Не отправлено · повторяем" else "Отправляется") }) else localMessages[person.id].orEmpty().map { ChatDisplayMessage(it, true) },
                        draft = draft,
                        onDraft = {
                            draft = it
                            val draftKey = "draft_${currentUserId ?: "guest"}_${person.remoteUserId ?: person.id}"
                            prefs.edit().putString(draftKey, it).apply()
                        },
                        onBack = { selectedPerson = null; activeRemoteChatId = null; remoteMessages = emptyList(); pendingRemoteMessages = emptyList(); failedRemoteMessageIds = emptySet(); remoteHasOlder = false; remoteLoadingOlder = false; remoteBefore = null; remoteBeforeId = null; draft = "" },
                        hasOlderMessages = person.remoteUserId != null && remoteHasOlder,
                        loadingOlderMessages = remoteLoadingOlder,
                        onLoadOlderMessages = {
                            val token = apiToken
                            val chatId = activeRemoteChatId
                            val before = remoteBefore
                            val beforeId = remoteBeforeId
                            if (!remoteLoadingOlder && token != null && chatId != null && before != null && beforeId != null) {
                                remoteLoadingOlder = true
                                authScope.launch {
                                    RedserApi.getMessages(chatId, token, before, beforeId).onSuccess { page ->
                                        remoteMessages = mergeRemoteMessages(remoteMessages, page.messages)
                                        remoteHasOlder = page.hasMore
                                        remoteBefore = page.nextBefore
                                        remoteBeforeId = page.nextBeforeId
                                    }.onFailure { notice = "Не удалось загрузить старые сообщения" }
                                    remoteLoadingOlder = false
                                }
                            }
                        },
                        onSend = {
                            val messageText = draft.trim()
                            if (messageText.isNotEmpty()) {
                                val token = apiToken
                                val chatId = activeRemoteChatId
                                if (person.remoteUserId != null) {
                                    if (token == null || chatId == null) {
                                        notice = "Подключаем личный чат. Попробуй отправить сообщение ещё раз через секунду."
                                    } else {
                                        val queued = pendingRemoteMessages + PendingRemoteMessage(
                                            localId = java.util.UUID.randomUUID().toString(),
                                            body = messageText
                                        )
                                        pendingRemoteMessages = queued
                                        writePendingRemoteMessages(prefs, currentUserId, chatId, queued)
                                        RedserOutboxWorker.enqueue(context)
                                        prefs.edit().remove("draft_${currentUserId ?: "guest"}_${person.remoteUserId ?: person.id}").apply()
                                        draft = ""
                                        notice = "Сообщение добавлено в очередь отправки. Redser попробует отправить его автоматически."
                                    }
                                } else {
                                    localMessages = localMessages + (person.id to (localMessages[person.id].orEmpty() + messageText))
                                    prefs.edit().remove("draft_${currentUserId ?: "guest"}_${person.remoteUserId ?: person.id}").apply()
                                    draft = ""
                                }
                            }
                        },
                        onFeature = { notice = "Эта функция появится после подключения серверной части Redser Messenger." }
                    )
                }
                !registered -> WelcomeScreen(
                    phone = phone,
                    onPhone = { phone = it },
                    busy = authBusy,
                    message = authMessage,
                    onCreateAccount = { username, displayName, password ->
                        authScope.launch {
                            authBusy = true
                            authMessage = null
                            RedserApi.createAccount(username, displayName, password).fold(
                                onSuccess = { session ->
                                    RedserTokenStore.save(context, session.token)
                                    prefs.edit().putString("profile_name", session.user.displayName)
                                        .putString("profile_phone", phone.trim())
                                        .putString("account_user_id", session.user.id).apply()
                                    currentUserId = session.user.id
                                    apiToken = session.token
                                    registered = true
                                    authMessage = null
                                },
                                onFailure = { authMessage = it.message ?: "Не удалось создать аккаунт." }
                            )
                            authBusy = false
                        }
                    },
                    onSignIn = { username, password ->
                        authScope.launch {
                            authBusy = true
                            authMessage = null
                            RedserApi.signIn(username, password).fold(
                                onSuccess = { session ->
                                    RedserTokenStore.save(context, session.token)
                                    prefs.edit().putString("profile_name", session.user.displayName).putString("account_user_id", session.user.id).apply()
                                    currentUserId = session.user.id
                                    apiToken = session.token
                                    registered = true
                                    authMessage = null
                                },
                                onFailure = { authMessage = it.message ?: "Не удалось войти." }
                            )
                            authBusy = false
                        }
                    },
                    onDemo = {
                        prefs.edit().putString("profile_phone", phone.trim()).apply()
                        registered = true
                        notice = "Открыт демонстрационный режим. Аккаунт не создан."
                    }
                )
                else -> HomeScreen(
                    apiToken = apiToken,
                    onLogout = {
                        RedserTokenStore.clear(context)
                        prefs.edit().remove("account_user_id").apply()
                        currentUserId = null
                        apiToken = null
                        registered = false
                        activeSection = "Главная"
                    },
                    onUpdateProfileName = { newName ->
                        val token = apiToken
                        if (!token.isNullOrBlank()) {
                            authScope.launch {
                                RedserApi.updateDisplayName(newName, token).onFailure {
                                    notice = "Имя сохранено на устройстве, но сервер не обновился: ${it.message}"
                                }
                            }
                        }
                    },
                    activeTab = activeTab,
                    activeSection = activeSection,
                    onSection = { activeSection = it },
                    people = emptyList(),
                    localNames = localNames,
                    onTab = { activeTab = it },
                    onOpenChat = { person ->
                        selectedPerson = person
                        val draftKey = "draft_${currentUserId ?: "guest"}_${person.remoteUserId ?: person.id}"
                        draft = prefs.getString(draftKey, "") ?: ""
                        activeRemoteChatId = null
                        remoteMessages = emptyList()
                        pendingRemoteMessages = emptyList()
                        failedRemoteMessageIds = emptySet()
                        remoteHasOlder = false
                        remoteLoadingOlder = false
                        remoteBefore = null
                        remoteBeforeId = null
                        val remoteId = person.remoteUserId
                        val token = apiToken
                        if (remoteId != null && token != null) {
                            authScope.launch {
                                RedserApi.openChat(remoteId, token).fold(
                                    onSuccess = { chatId ->
                                        RedserApi.markChatRead(chatId, token)
                                        remoteMessages = readCachedRemoteMessages(prefs, currentUserId, chatId)
                                        pendingRemoteMessages = readPendingRemoteMessages(prefs, currentUserId, chatId)
                                        activeRemoteChatId = chatId
                                        RedserApi.getMessages(chatId, token).onSuccess { page ->
                                            remoteMessages = mergeRemoteMessages(remoteMessages, page.messages)
                                            remoteHasOlder = page.hasMore
                                            remoteBefore = page.nextBefore
                                            remoteBeforeId = page.nextBeforeId
                                        }
                                    },
                                    onFailure = { notice = "Не удалось открыть чат: ${it.message}" }
                                )
                            }
                        }
                    },
                    onEdit = { editPerson = it; editedName = localNames[it.id] ?: it.name },
                    onFeature = { notice = "Раздел подготовлен в интерфейсе. Для реальной работы нужны серверы и безопасная синхронизация." },
                    onOther = { showOtherDialog = true }
                )
            }
        }
    }

    if (notice != null) {
        AlertDialog(onDismissRequest = { notice = null }, title = { Text("Redser Messenger") }, text = { Text(notice!!) }, confirmButton = { TextButton(onClick = { notice = null }) { Text("Понятно") } })
    }
    if (showOtherDialog) {
        AlertDialog(
            onDismissRequest = { showOtherDialog = false },
            title = { Text("Открыть Redser?") },
            text = { Text("Сейчас откроется внешний хаб приложений Redser в браузере.") },
            confirmButton = {
                TextButton(onClick = {
                    showOtherDialog = false
                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://stepastorm15-dotcom.github.io/redser/"))
                    context.startActivity(intent)
                }) { Text("Открыть") }
            },
            dismissButton = { TextButton(onClick = { showOtherDialog = false }) { Text("Отмена") } }
        )
    }
    if (editPerson != null) {
        AlertDialog(
            onDismissRequest = { editPerson = null },
            title = { Text("Имя контакта") },
            text = { OutlinedTextField(value = editedName, onValueChange = { editedName = it }, label = { Text("Имя только у вас") }, singleLine = true) },
            confirmButton = {
                TextButton(onClick = {
                    editPerson?.let { localNames = localNames + (it.id to editedName.ifBlank { it.name }) }
                    editPerson = null
                }) { Text("Сохранить") }
            },
            dismissButton = { TextButton(onClick = { editPerson = null }) { Text("Отмена") } }
        )
    }
}

@Composable
private fun WelcomeScreen(
    phone: String,
    onPhone: (String) -> Unit,
    busy: Boolean,
    message: String?,
    onCreateAccount: (String, String, String) -> Unit,
    onSignIn: (String, String) -> Unit,
    onDemo: () -> Unit
) {
    var username by remember { mutableStateOf("") }
    var displayName by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var createMode by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxSize().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Box(Modifier.size(84.dp).background(Color(0xFFFFE8EA), CircleShape), contentAlignment = Alignment.Center) { Text("🐦", fontSize = 48.sp) }
        Spacer(Modifier.height(14.dp))
        Text("redser", fontSize = 32.sp, fontWeight = FontWeight.Black, color = Red)
        Text("messenger", fontSize = 16.sp, color = Muted)
        Spacer(Modifier.height(20.dp))
        Text(if (createMode) "Создать аккаунт" else "Войти в Redser", fontSize = 23.sp, fontWeight = FontWeight.Bold, color = Ink)
        Text("Аккаунт позволит находить других зарегистрированных пользователей.", color = Muted, modifier = Modifier.padding(top = 6.dp, bottom = 14.dp))
        OutlinedTextField(value = username, onValueChange = { username = it.lowercase().filter { ch -> ch.isLetterOrDigit() || ch == '_' }.take(24) }, modifier = Modifier.fillMaxWidth(), label = { Text("Имя пользователя") }, placeholder = { Text("например, redser_user") }, singleLine = true)
        if (createMode) {
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(value = displayName, onValueChange = { displayName = it.take(40) }, modifier = Modifier.fillMaxWidth(), label = { Text("Как тебя показывать") }, singleLine = true)
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(
                value = phone,
                onValueChange = { onPhone(it.filter { ch -> ch.isDigit() || ch == '+' || ch == ' ' || ch == '-' || ch == '(' || ch == ')' }.take(24)) },
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Номер телефона (необязательно)") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                singleLine = true
            )
            Text("Номер сохраняется только на этом устройстве. SMS-подтверждения и поиска по номеру нет.", color = Muted, fontSize = 11.sp)
        }
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(value = password, onValueChange = { password = it.take(128) }, modifier = Modifier.fillMaxWidth(), label = { Text("Пароль (от 10 символов)") }, visualTransformation = androidx.compose.ui.text.input.PasswordVisualTransformation(), singleLine = true)
        if (message != null) Text(message, color = Red, fontSize = 12.sp, modifier = Modifier.padding(top = 8.dp))
        Spacer(Modifier.height(12.dp))
        Button(
            onClick = {
                if (createMode) onCreateAccount(username, displayName, password) else onSignIn(username, password)
            },
            enabled = !busy && username.length >= 3 && password.length >= 10 && (!createMode || displayName.isNotBlank()),
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(14.dp)
        ) { Text(if (busy) "Подключение..." else if (createMode) "Создать аккаунт" else "Войти") }
        TextButton(onClick = { createMode = !createMode }) { Text(if (createMode) "Уже есть аккаунт? Войти" else "Нет аккаунта? Зарегистрироваться") }
        Divider(Modifier.padding(vertical = 6.dp))
        TextButton(onClick = onDemo) { Text("Открыть деморежим") }
        Text("Вход и регистрация работают по имени пользователя и паролю. Номер телефона — необязательное поле профиля; SMS не используются.", color = Muted, fontSize = 11.sp)
    }
}

@Composable
private fun HomeScreen(
    apiToken: String?,
    onLogout: () -> Unit,
    onUpdateProfileName: (String) -> Unit,
    activeTab: String,
    activeSection: String,
    onSection: (String) -> Unit,
    people: List<Person>,
    localNames: Map<Int, String>,
    onTab: (String) -> Unit,
    onOpenChat: (Person) -> Unit,
    onEdit: (Person) -> Unit,
    onFeature: () -> Unit,
    onOther: () -> Unit
) {
    val tabs = listOf("Всё", "Контакты", "Чаты", "Каналы")
    var showCreateChannel by remember { mutableStateOf(false) }
    var newChannelName by remember { mutableStateOf("") }
    var selectedChannel by remember { mutableStateOf<String?>(null) }
    var channelNameDraft by remember { mutableStateOf("") }
    var channelPostDraft by remember { mutableStateOf("") }
    var editingPostIndex by remember { mutableStateOf<Int?>(null) }
    var editingPostDraft by remember { mutableStateOf("") }
    var showCreateGroup by remember { mutableStateOf(false) }
    var newGroupName by remember { mutableStateOf("") }
    var searchVisible by remember { mutableStateOf(false) }
    var searchQuery by remember { mutableStateOf("") }
    var remotePeople by remember { mutableStateOf<List<Person>>(emptyList()) }
    var remoteChats by remember { mutableStateOf<List<Person>>(emptyList()) }
    var remoteSearchMessage by remember { mutableStateOf<String?>(null) }
    var showProfileEditor by remember { mutableStateOf(false) }
    var showPrivacySettings by remember { mutableStateOf(false) }
    var showNotificationSettings by remember { mutableStateOf(false) }
    val context = androidx.compose.ui.platform.LocalContext.current
    val channelPrefs = remember(context) { context.getSharedPreferences("redser_messenger_local", android.content.Context.MODE_PRIVATE) }
    var showOnlineStatus by remember { mutableStateOf(channelPrefs.getBoolean("privacy_online", true)) }
    var showReadReceipts by remember { mutableStateOf(channelPrefs.getBoolean("privacy_receipts", true)) }
    var notifyMessages by remember { mutableStateOf(channelPrefs.getBoolean("notify_messages", true)) }
    var notifyStories by remember { mutableStateOf(channelPrefs.getBoolean("notify_stories", true)) }
    var previousUnreadByUser by remember { mutableStateOf<Map<String, Int>?>(null) }
    var profileName by remember { mutableStateOf(channelPrefs.getString("profile_name", "Мой профиль") ?: "Мой профиль") }
    var profileAbout by remember { mutableStateOf(channelPrefs.getString("profile_about", "В Redser!") ?: "В Redser!") }
    var profilePhone by remember { mutableStateOf(channelPrefs.getString("profile_phone", "") ?: "") }
    LaunchedEffect(apiToken, activeTab) {
        val token = apiToken
        if (token.isNullOrBlank() || !RedserApi.isConfigured() || activeTab == "Каналы" || activeTab == "Контакты") {
            remoteChats = emptyList()
            return@LaunchedEffect
        }
        while (true) {
            RedserApi.listChats(token).onSuccess { chats ->
                val previous = previousUnreadByUser
                if (notifyMessages && previous != null) {
                    chats.filter { it.unreadCount > (previous[it.user.id] ?: 0) }.forEach { chat ->
                        if (android.os.Build.VERSION.SDK_INT < 33 ||
                            context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                            showRedserMessageNotification(context, chat.user.id, chat.user.displayName, chat.unreadCount)
                        }
                    }
                }
                previousUnreadByUser = chats.associate { it.user.id to it.unreadCount }
                remoteChats = chats.map { chat ->
                    val stableId = chat.user.id.hashCode().let { if (it == Int.MIN_VALUE) Int.MIN_VALUE + 1 else it }
                    Person(stableId, chat.user.displayName, "👤", chat.lastMessage ?: "Начни переписку", displayChatTime(chat.lastMessageAt), false, true, chat.user.id, chat.unreadCount)
                }
            }
            kotlinx.coroutines.delay(10000)
        }
    }
    LaunchedEffect(searchQuery, searchVisible, apiToken) {
        remotePeople = emptyList()
        remoteSearchMessage = null
        if (!searchVisible || searchQuery.trim().length < 2) return@LaunchedEffect
        kotlinx.coroutines.delay(450)
        val token = apiToken
        if (!RedserApi.isConfigured()) {
            remoteSearchMessage = "Сервер Redser ещё не опубликован. Онлайн-поиск пока недоступен."
        } else if (token.isNullOrBlank()) {
            remoteSearchMessage = "Чтобы искать настоящих пользователей, сначала понадобится вход в аккаунт Redser."
        } else {
            RedserApi.searchUsers(searchQuery.trim(), token).fold(
                onSuccess = { users ->
                    remotePeople = users.map { user ->
                        val stableId = user.id.hashCode().let { if (it == Int.MIN_VALUE) Int.MIN_VALUE + 1 else it }
                        Person(stableId, user.displayName, "👤", user.username?.let { "@$it" } ?: "Пользователь Redser", "", false, false, user.id)
                    }
                    remoteSearchMessage = if (users.isEmpty()) "Совпадений не найдено." else "Найдено пользователей: ${users.size}"
                },
                onFailure = { remoteSearchMessage = it.message ?: "Не удалось выполнить поиск." }
            )
        }
    }
    var profileAvatar by remember { mutableStateOf(channelPrefs.getString("profile_avatar", "🐦") ?: "🐦") }
    var editProfileName by remember { mutableStateOf(profileName) }
    var editProfileAbout by remember { mutableStateOf(profileAbout) }
    var editProfileAvatar by remember { mutableStateOf(profileAvatar) }
    var editProfilePhone by remember { mutableStateOf(profilePhone) }
    val myChannels = remember {
        mutableStateListOf<String>().apply {
            val saved = runCatching {
                val array = JSONArray(channelPrefs.getString("local_channels", "[]") ?: "[]")
                (0 until array.length()).map(array::getString)
            }.getOrDefault(listOf("Новости Redser", "Учёба и идеи"))
            addAll(saved)
        }
    }
    LaunchedEffect(myChannels.toList()) {
        channelPrefs.edit().putString("local_channels", JSONArray(myChannels).toString()).apply()
    }
    var channelPosts by remember {
        mutableStateOf(runCatching {
            val json = JSONObject(channelPrefs.getString("local_channel_posts", "{}") ?: "{}")
            json.keys().asSequence().associate { name ->
                name to json.getJSONArray(name).let { array -> (0 until array.length()).map(array::getString) }
            }
        }.getOrDefault(emptyMap()))
    }
    LaunchedEffect(channelPosts) {
        val json = JSONObject()
        channelPosts.forEach { (name, posts) -> json.put(name, JSONArray(posts)) }
        channelPrefs.edit().putString("local_channel_posts", json.toString()).apply()
    }
    var channelReactions by remember {
        mutableStateOf(runCatching {
            val json = JSONObject(channelPrefs.getString("local_channel_reactions", "{}") ?: "{}")
            json.keys().asSequence().associate { channel ->
                val posts = json.getJSONObject(channel)
                channel to posts.keys().asSequence().associate { index ->
                    index.toInt() to posts.getJSONArray(index).let { values ->
                        (0 until values.length()).map(values::getString).toSet()
                    }
                }
            }
        }.getOrDefault(emptyMap()))
    }
    LaunchedEffect(channelReactions) {
        val json = JSONObject()
        channelReactions.forEach { (channel, posts) ->
            val postJson = JSONObject()
            posts.forEach { (index, emojis) -> postJson.put(index.toString(), JSONArray(emojis.toList())) }
            json.put(channel, postJson)
        }
        channelPrefs.edit().putString("local_channel_reactions", json.toString()).apply()
    }
    val myGroups = remember {
        mutableStateListOf<String>().apply {
            val saved = runCatching {
                val array = JSONArray(channelPrefs.getString("local_groups", "[]") ?: "[]")
                (0 until array.length()).map(array::getString)
            }.getOrDefault(emptyList())
            addAll(saved)
        }
    }
    LaunchedEffect(myGroups.toList()) {
        channelPrefs.edit().putString("local_groups", JSONArray(myGroups).toString()).apply()
    }
    Scaffold(
        topBar = {
            Column(Modifier.background(CardWhite)) {
                Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("redser", color = Red, fontSize = 25.sp, fontWeight = FontWeight.Black)
                    Text(" messenger", color = Ink, fontSize = 19.sp, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.weight(1f))
                    IconButton(onClick = onFeature) { Icon(Icons.Default.Add, contentDescription = "Создать") }
                    IconButton(onClick = { searchVisible = !searchVisible; if (!searchVisible) searchQuery = "" }) { Icon(Icons.Default.Search, contentDescription = "Поиск") }
                }
                if (searchVisible) {
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp),
                        placeholder = { Text("Найти по имени или @username") },
                        singleLine = true,
                        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                        trailingIcon = { if (searchQuery.isNotEmpty()) IconButton(onClick = { searchQuery = "" }) { Icon(Icons.Default.Close, contentDescription = "Очистить") } }
                    )
                }
                Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    tabs.forEach { tab -> TextButton(onClick = { onTab(tab) }) { Text(tab, color = if (activeTab == tab) Red else Muted, fontWeight = if (activeTab == tab) FontWeight.Bold else FontWeight.Medium) } }
                }
            }
        },
        bottomBar = {
            NavigationBar(containerColor = CardWhite) {
                NavigationBarItem(selected = activeSection == "Истории", onClick = { onSection("Истории") }, icon = { Icon(Icons.Default.Explore, null) }, label = { Text("Истории") })
                NavigationBarItem(selected = false, onClick = onOther, icon = { Icon(Icons.Default.Apps, null) }, label = { Text("Другие") })
                NavigationBarItem(selected = activeSection == "Профиль", onClick = { onSection("Профиль") }, icon = { Icon(Icons.Default.Person, null) }, label = { Text("Профиль") })
            }
        },
        floatingActionButton = {
            if (activeSection == "Главная") FloatingActionButton(onClick = onFeature, containerColor = Red, contentColor = Color.White) {
                Icon(Icons.Default.Edit, contentDescription = "Создать чат")
            }
        },
        containerColor = Back
    ) { padding ->
        LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(bottom = 20.dp)) {
            if (activeSection == "Профиль") {
                item {
                    Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Box(Modifier.size(104.dp).background(Color(0xFFFFE7E9), CircleShape), contentAlignment = Alignment.Center) {
                            Text(profileAvatar, fontSize = 54.sp)
                        }
                        Spacer(Modifier.height(16.dp))
                        Text(profileName, fontSize = 24.sp, fontWeight = FontWeight.Bold, color = Ink)
                        Text(profileAbout, color = Muted)
                        if (profilePhone.isNotBlank()) Text("Телефон: $profilePhone", color = Muted, fontSize = 13.sp)
                        Text(if (apiToken != null) "Аккаунт Redser · выполнен вход" else "Демонстрационный режим", color = Muted, fontSize = 12.sp)
                        Button(onClick = { editProfileName = profileName; editProfileAbout = profileAbout; editProfileAvatar = profileAvatar; editProfilePhone = profilePhone; showProfileEditor = true }) { Text("Изменить профиль") }
                        if (apiToken != null) {
                            OutlinedButton(onClick = onLogout) { Text("Выйти из аккаунта") }
                        }
                        Spacer(Modifier.height(24.dp))
                        FeatureRow("👤", "Имя пользователя", profileName, {
                            editProfileName = profileName
                            editProfileAbout = profileAbout
                            editProfileAvatar = profileAvatar
                            editProfilePhone = profilePhone
                            showProfileEditor = true
                        })
                        FeatureRow("🔒", "Конфиденциальность", "Статус и отметки прочтения", { showPrivacySettings = true })
                        FeatureRow("🔔", "Уведомления", "Настройки оповещений", { showNotificationSettings = true })
                        FeatureRow("ℹ️", "О приложении", "Redser Messenger · тестовая версия", onFeature)
                    }
                }
            } else if (activeSection == "Истории") {
                item {
                    Column(Modifier.fillMaxWidth().padding(18.dp)) {
                        Text("Истории", fontSize = 25.sp, fontWeight = FontWeight.Bold, color = Ink)
                        Text("Короткие обновления от контактов появятся здесь.", color = Muted, modifier = Modifier.padding(top = 6.dp, bottom = 18.dp))
                        FeatureRow("＋", "Добавить историю", "Публикация пока доступна только в макете", onFeature)
                        FeatureRow("🧑🏻", "Алексей", "Демонстрационная история", onFeature)
                        FeatureRow("👩🏼", "Мария", "Демонстрационная история", onFeature)
                        FeatureRow("🐦", "Redser", "Новости проекта · пример", onFeature)
                    }
                }
            } else {
            item {
                Text("ИСТОРИИ", color = Muted, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(start = 18.dp, top = 18.dp, bottom = 8.dp))
                Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    StoryBubble("＋", "Моя история", onFeature)
                }
                Text(when (activeTab) { "Контакты" -> "КОНТАКТЫ"; "Каналы" -> "КАНАЛЫ"; else -> "СООБЩЕНИЯ" }, color = Muted, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(start = 18.dp, top = 22.dp, bottom = 8.dp))
            }
            if (activeTab == "Каналы") {
                item {
                    myChannels.filter { it.contains(searchQuery, ignoreCase = true) }.forEach { channel ->
                        FeatureRow("📢", channel, "Открыть управление каналом · локально", { selectedChannel = channel; channelNameDraft = channel })
                    }
                    OutlinedButton(onClick = { showCreateChannel = true }, modifier = Modifier.fillMaxWidth().padding(16.dp)) { Text("＋ Создать канал") }
                    if (showCreateChannel) {
                        AlertDialog(
                            onDismissRequest = { showCreateChannel = false },
                            title = { Text("Новый канал") },
                            text = {
                                Column {
                                    Text("Название должно быть уникальным. Канал сохранится на этом устройстве; публикации и подписчики появятся после подключения сервера.", color = Muted)
                                    Spacer(Modifier.height(12.dp))
                                    OutlinedTextField(value = newChannelName, onValueChange = { newChannelName = it }, label = { Text("Название канала") }, singleLine = true)
                                }
                            },
                            confirmButton = {
                                TextButton(onClick = {
                                    val name = newChannelName.trim()
                                    if (name.isNotEmpty() && myChannels.none { it.equals(name, ignoreCase = true) }) {
                                        myChannels.add(name)
                                        newChannelName = ""
                                        showCreateChannel = false
                                    }
                                }) { Text("Создать") }
                            },
                            dismissButton = { TextButton(onClick = { showCreateChannel = false }) { Text("Отмена") } }
                        )
                    }
                }
            } else {
                if (activeTab == "Чаты" || activeTab == "Всё") {
                    item {
                        FeatureRow("⭐", "Избранное", "Личные заметки и сохранённые сообщения", {
                            onOpenChat(Person(Int.MAX_VALUE, "Избранное", "⭐", "Личные заметки и сохранённые сообщения", "", false, true))
                        })
                    }
                }
                if (activeTab == "Чаты") {
                    item {
                        Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp)) {
                            Text("ГРУППЫ", color = Muted, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            myGroups.filter { it.contains(searchQuery, ignoreCase = true) }.forEach { group ->
                                FeatureRow("👥", group, "Открыть локальную переписку · только на этом устройстве") {
                                    val rawId = group.hashCode()
                                    val groupId = if (rawId == Int.MIN_VALUE) Int.MIN_VALUE + 1 else -kotlin.math.abs(rawId)
                                    onOpenChat(Person(groupId, group, "👥", "Группа создана", "", false, true))
                                }
                            }
                            OutlinedButton(onClick = { showCreateGroup = true }, modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) {
                                Text("＋ Создать группу")
                            }
                        }
                    }
                }
                val sourcePeople = when {
                    activeTab == "Контакты" && searchQuery.isNotBlank() -> people + remotePeople
                    activeTab == "Чаты" -> people + remoteChats
                    else -> people
                }
                val visiblePeople = when (activeTab) {
                    "Контакты" -> sourcePeople
                    "Чаты" -> sourcePeople.filter { it.hasChat }
                    else -> sourcePeople
                }.distinctBy { it.remoteUserId ?: it.id.toString() }.filter { person ->
                    (localNames[person.id] ?: person.name).contains(searchQuery, ignoreCase = true) ||
                        person.preview.contains(searchQuery, ignoreCase = true)
                }
                items(visiblePeople) { person ->
                    PersonRow(person, localNames[person.id] ?: person.name, {
                        if (person.remoteUserId != null && person.unreadCount > 0) {
                            remoteChats = remoteChats.map { chat ->
                                if (chat.remoteUserId == person.remoteUserId) chat.copy(unreadCount = 0) else chat
                            }
                        }
                        onOpenChat(person)
                    }, { onEdit(person) })
                }
                item {
                    Text(
                        when {
                            activeTab == "Контакты" && searchQuery.isBlank() -> "Здесь пока нет контактов. Нажми поиск и введи имя или @username зарегистрированного пользователя."
                            activeTab == "Контакты" && remoteSearchMessage != null -> remoteSearchMessage!!
                            activeTab == "Контакты" -> "Пользователи пока не найдены. Для онлайн-поиска нужен вход в аккаунт и опубликованный сервер Redser."
                            else -> "Пока нет чатов с пользователями. Найти человека можно через поиск после подключения сервера."
                        },
                        color = Muted, fontSize = 12.sp, modifier = Modifier.padding(18.dp)
                    )
                }
            }
            }
        }
    }
    selectedChannel?.let { channel ->
        AlertDialog(
            onDismissRequest = { selectedChannel = null },
            title = { Text(channel) },
            text = {
                Column {
                    Text("Локальный канал Redser · публикации видны только на этом устройстве.", color = Muted, fontSize = 12.sp)
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = channelNameDraft,
                        onValueChange = { channelNameDraft = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Название канала") },
                        singleLine = true
                    )
                    TextButton(
                        onClick = {
                            val renamed = channelNameDraft.trim()
                            if (renamed.isNotEmpty() && myChannels.none { it != channel && it.equals(renamed, ignoreCase = true) }) {
                                val position = myChannels.indexOf(channel)
                                if (position >= 0) myChannels[position] = renamed
                                channelPosts = channelPosts - channel + (renamed to channelPosts[channel].orEmpty())
                                channelReactions = channelReactions - channel + (renamed to channelReactions[channel].orEmpty())
                                selectedChannel = renamed
                            }
                        },
                        enabled = channelNameDraft.trim().isNotEmpty() &&
                            !channelNameDraft.trim().equals(channel, ignoreCase = true) &&
                            myChannels.none { it != channel && it.equals(channelNameDraft.trim(), ignoreCase = true) }
                    ) { Text("Переименовать канал") }
                    Spacer(Modifier.height(4.dp))
                    OutlinedTextField(
                        value = channelPostDraft,
                        onValueChange = { channelPostDraft = it },
                        modifier = Modifier.fillMaxWidth(),
                        label = { Text("Новая публикация") },
                        placeholder = { Text("Напиши сообщение для канала") },
                        minLines = 2,
                        maxLines = 4
                    )
                    Spacer(Modifier.height(12.dp))
                    Text("ПУБЛИКАЦИИ", color = Muted, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    val posts = channelPosts[channel].orEmpty()
                    if (posts.isEmpty()) {
                        Text("Пока публикаций нет. Напиши первую!", color = Muted, modifier = Modifier.padding(vertical = 12.dp))
                    } else {
                        posts.indices.reversed().forEach { postIndex ->
                            val post = posts[postIndex]
                            Column(
                                Modifier.fillMaxWidth().padding(vertical = 4.dp)
                                    .background(Back, RoundedCornerShape(12.dp)).padding(10.dp)
                            ) {
                                Text(post, color = Ink)
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.Start,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    listOf("👍", "❤️", "🔥").forEach { emoji ->
                                        val selected = emoji in channelReactions[channel]?.get(postIndex).orEmpty()
                                        TextButton(onClick = {
                                            val current = channelReactions[channel]?.get(postIndex).orEmpty()
                                            val next = if (selected) current - emoji else current + emoji
                                            val channelMap = channelReactions[channel].orEmpty().toMutableMap()
                                            if (next.isEmpty()) channelMap.remove(postIndex) else channelMap[postIndex] = next
                                            channelReactions = channelReactions + (channel to channelMap)
                                        }) {
                                            Text("$emoji${if (selected) " 1" else ""}", color = if (selected) Red else Muted)
                                        }
                                    }
                                }
                                Row(
                                    Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.End,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    TextButton(onClick = {
                                        editingPostIndex = postIndex
                                        editingPostDraft = post
                                    }) { Text("Изменить") }
                                    TextButton(onClick = {
                                        val updated = posts.toMutableList().also { it.removeAt(postIndex) }
                                        channelPosts = channelPosts + (channel to updated)
                                        val shiftedReactions = channelReactions[channel].orEmpty()
                                            .filterKeys { it != postIndex }
                                            .mapKeys { (index, _) -> if (index > postIndex) index - 1 else index }
                                        channelReactions = channelReactions + (channel to shiftedReactions)
                                        if (editingPostIndex == postIndex) {
                                            editingPostIndex = null
                                            editingPostDraft = ""
                                        }
                                    }) { Text("Удалить") }
                                }
                            }
                        }
                    }
                    if (editingPostIndex != null) {
                        Spacer(Modifier.height(8.dp))
                        OutlinedTextField(
                            value = editingPostDraft,
                            onValueChange = { editingPostDraft = it },
                            modifier = Modifier.fillMaxWidth(),
                            label = { Text("Редактирование публикации") },
                            minLines = 2,
                            maxLines = 4
                        )
                        TextButton(onClick = {
                            editingPostIndex = null
                            editingPostDraft = ""
                        }) { Text("Отменить редактирование") }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    val index = editingPostIndex
                    if (index != null) {
                        val updated = channelPosts[channel].orEmpty().toMutableList()
                        val edited = editingPostDraft.trim()
                        if (edited.isNotEmpty() && index in updated.indices) {
                            updated[index] = edited
                            channelPosts = channelPosts + (channel to updated)
                            editingPostIndex = null
                            editingPostDraft = ""
                        }
                    } else {
                        val post = channelPostDraft.trim()
                        if (post.isNotEmpty()) {
                            channelPosts = channelPosts + (channel to (channelPosts[channel].orEmpty() + post))
                            channelPostDraft = ""
                        }
                    }
                }, enabled = if (editingPostIndex != null) editingPostDraft.isNotBlank() else channelPostDraft.isNotBlank()) {
                    Text(if (editingPostIndex != null) "Сохранить изменения" else "Опубликовать")
                }
            },
            dismissButton = {
                TextButton(onClick = {
                    myChannels.remove(channel)
                    channelPosts = channelPosts - channel
                    channelReactions = channelReactions - channel
                    selectedChannel = null
                    channelPostDraft = ""
                    editingPostIndex = null
                    editingPostDraft = ""
                }) { Text("Удалить канал") }
            }
        )
    }
    if (showCreateGroup) {
        AlertDialog(
            onDismissRequest = { showCreateGroup = false },
            title = { Text("Новая группа") },
            text = {
                Column {
                    Text("Создай название группы. Пока группа будет сохранена только на этом устройстве; приглашение участников появится после подключения сервера.", color = Muted)
                    Spacer(Modifier.height(12.dp))
                    OutlinedTextField(value = newGroupName, onValueChange = { newGroupName = it }, label = { Text("Название группы") }, singleLine = true)
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    val name = newGroupName.trim()
                    if (name.isNotEmpty() && myGroups.none { it.equals(name, ignoreCase = true) }) {
                        myGroups.add(name)
                        newGroupName = ""
                        showCreateGroup = false
                    }
                }) { Text("Создать") }
            },
            dismissButton = { TextButton(onClick = { showCreateGroup = false }) { Text("Отмена") } }
        )
    }
    if (showProfileEditor) {
        AlertDialog(
            onDismissRequest = { showProfileEditor = false },
            title = { Text("Редактировать профиль") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(value = editProfileAvatar, onValueChange = { editProfileAvatar = it.take(4) }, label = { Text("Аватар (эмодзи)") }, singleLine = true)
                    OutlinedTextField(value = editProfileName, onValueChange = { editProfileName = it }, label = { Text("Имя") }, singleLine = true)
                    OutlinedTextField(value = editProfileAbout, onValueChange = { editProfileAbout = it }, label = { Text("О себе") }, maxLines = 3)
                    OutlinedTextField(
                        value = editProfilePhone,
                        onValueChange = { editProfilePhone = it.filter { ch -> ch.isDigit() || ch == '+' || ch == ' ' || ch == '-' || ch == '(' || ch == ')' }.take(24) },
                        label = { Text("Номер телефона") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        singleLine = true
                    )
                    Text("Номер хранится только на этом устройстве и не используется для поиска или SMS.", color = Muted, fontSize = 11.sp)
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    profileName = editProfileName.trim().ifBlank { "Мой профиль" }
                    profileAbout = editProfileAbout.trim()
                    profileAvatar = editProfileAvatar.ifBlank { "🐦" }
                    profilePhone = editProfilePhone.trim()
                    channelPrefs.edit().putString("profile_name", profileName).putString("profile_about", profileAbout)
                        .putString("profile_avatar", profileAvatar).putString("profile_phone", profilePhone).apply()
                    onUpdateProfileName(profileName)
                    showProfileEditor = false
                }) { Text("Сохранить") }
            },
            dismissButton = { TextButton(onClick = { showProfileEditor = false }) { Text("Отмена") } }
        )
    }
    if (showPrivacySettings) {
        AlertDialog(
            onDismissRequest = { showPrivacySettings = false },
            title = { Text("Конфиденциальность") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Показывать статус онлайн", fontWeight = FontWeight.Medium)
                            Text("Локальная настройка демоверсии", color = Muted, fontSize = 12.sp)
                        }
                        Switch(checked = showOnlineStatus, onCheckedChange = {
                            showOnlineStatus = it
                            channelPrefs.edit().putBoolean("privacy_online", it).apply()
                        })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Отметки о прочтении", fontWeight = FontWeight.Medium)
                            Text("Пока не влияют на реальные чаты", color = Muted, fontSize = 12.sp)
                        }
                        Switch(checked = showReadReceipts, onCheckedChange = {
                            showReadReceipts = it
                            channelPrefs.edit().putBoolean("privacy_receipts", it).apply()
                        })
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showPrivacySettings = false }) { Text("Готово") } }
        )
    }
    if (showNotificationSettings) {
        AlertDialog(
            onDismissRequest = { showNotificationSettings = false },
            title = { Text("Уведомления") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Новые сообщения", fontWeight = FontWeight.Medium)
                            Text("Переключатель сохранён локально", color = Muted, fontSize = 12.sp)
                        }
                        Switch(checked = notifyMessages, onCheckedChange = {
                            notifyMessages = it
                            channelPrefs.edit().putBoolean("notify_messages", it).apply()
                        })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Новые истории", fontWeight = FontWeight.Medium)
                            Text("Реальные push-уведомления ещё не подключены", color = Muted, fontSize = 12.sp)
                        }
                        Switch(checked = notifyStories, onCheckedChange = {
                            notifyStories = it
                            channelPrefs.edit().putBoolean("notify_stories", it).apply()
                        })
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showNotificationSettings = false }) { Text("Готово") } }
        )
    }
}

@Composable
private fun StoryBubble(emoji: String, label: String, onClick: () -> Unit) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.width(72.dp).clickable(onClick = onClick)) {
        Box(Modifier.size(58.dp).background(Color(0xFFFFE7E9), CircleShape), contentAlignment = Alignment.Center) { Text(emoji, fontSize = 26.sp) }
        Text(label, fontSize = 11.sp, color = Ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
private fun PersonRow(person: Person, displayName: String, onClick: () -> Unit, onEdit: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 11.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(52.dp).background(Color(0xFFE9EDF5), CircleShape), contentAlignment = Alignment.Center) { Text(person.emoji, fontSize = 27.sp) }
        Column(Modifier.weight(1f).padding(start = 12.dp)) {
            Text(displayName, color = Ink, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
            Text(person.preview, color = Muted, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        if (person.unreadCount > 0) {
            Box(
                Modifier.padding(end = 6.dp).background(Red, CircleShape).defaultMinSize(minWidth = 22.dp, minHeight = 22.dp).padding(horizontal = 6.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(if (person.unreadCount > 99) "99+" else person.unreadCount.toString(), color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
            }
        }
        Text(person.time, color = Muted, fontSize = 11.sp)
        IconButton(onClick = onEdit) { Icon(Icons.Default.MoreVert, contentDescription = "Изменить контакт", tint = Muted) }
    }
}

@Composable
private fun FeatureRow(icon: String, title: String, subtitle: String, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(icon, fontSize = 28.sp)
        Column(Modifier.padding(start = 12.dp)) {
            Text(title, fontWeight = FontWeight.SemiBold, color = Ink)
            Text(subtitle, color = Muted, fontSize = 12.sp)
        }
    }
}

@Composable
private fun ChatScreen(
    person: Person,
    displayName: String,
    messages: List<ChatDisplayMessage>,
    draft: String,
    onDraft: (String) -> Unit,
    onBack: () -> Unit,
    onSend: () -> Unit,
    hasOlderMessages: Boolean = false,
    loadingOlderMessages: Boolean = false,
    onLoadOlderMessages: () -> Unit = {},
    onFeature: () -> Unit
) {
    val context = androidx.compose.ui.platform.LocalContext.current
    var searchOpen by remember(person.id) { mutableStateOf(false) }
    var searchQuery by remember(person.id) { mutableStateOf("") }
    val visibleMessages = remember(messages, searchQuery) {
        if (searchQuery.isBlank()) messages
        else messages.filter { it.body.contains(searchQuery.trim(), ignoreCase = true) }
    }
    Column(Modifier.fillMaxSize().background(Back)) {
        Row(Modifier.fillMaxWidth().background(CardWhite).padding(horizontal = 8.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Default.ArrowBack, contentDescription = "Назад") }
            Text(person.emoji, fontSize = 26.sp)
            Column(Modifier.weight(1f).padding(start = 10.dp)) {
                Text(displayName, fontWeight = FontWeight.Bold, color = Ink)
                Text(
                    when {
                        person.id == Int.MAX_VALUE -> "личное пространство · видно только тебе"
                        person.remoteUserId != null -> person.remoteUserId.let { "пользователь Redser" }
                        person.id < 0 -> "группа · локально на этом устройстве"
                        person.online -> "был(а) недавно · демо"
                        else -> "демо-профиль"
                    },
                    color = Muted,
                    fontSize = 11.sp
                )
            }
            IconButton(onClick = { searchOpen = !searchOpen; if (!searchOpen) searchQuery = "" }) {
                Icon(Icons.Default.Search, contentDescription = "Поиск по переписке")
            }
            IconButton(onClick = onFeature) { Icon(Icons.Default.Call, contentDescription = "Позвонить") }
            IconButton(onClick = onFeature) { Icon(Icons.Default.Videocam, contentDescription = "Видеозвонок") }
        }
        if (searchOpen) {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp),
                singleLine = true,
                placeholder = { Text("Найти сообщение…") },
                trailingIcon = {
                    if (searchQuery.isNotEmpty()) {
                        IconButton(onClick = { searchQuery = "" }) {
                            Icon(Icons.Default.Close, contentDescription = "Очистить поиск")
                        }
                    }
                }
            )
            if (searchQuery.isNotBlank()) {
                Text(
                    if (visibleMessages.isEmpty()) "Ничего не найдено"
                    else "Найдено сообщений: ${visibleMessages.size}",
                    color = Muted,
                    fontSize = 12.sp,
                    modifier = Modifier.padding(horizontal = 18.dp, vertical = 2.dp)
                )
            }
        }
        Column(Modifier.weight(1f).fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.Bottom) {
            Text(
                if (person.id == Int.MAX_VALUE) "Избранное — твой личный чат с самим собой. Сохраняй здесь заметки и важные сообщения."
                else if (person.id < 0) "Сообщения группы сохраняются только на этом устройстве."
                else if (person.remoteUserId != null) "Личный чат Redser. Сообщения загружаются с сервера."
                else "Это демонстрационная переписка. Сообщения пока сохраняются только на этом устройстве.",
                color = Muted,
                fontSize = 12.sp,
                modifier = Modifier.padding(bottom = 12.dp)
            )
            if ((person.id < 0 || person.id == Int.MAX_VALUE) && messages.isEmpty()) {
                Text(
                    "Группа создана. Напиши первое сообщение!",
                    modifier = Modifier.fillMaxWidth().padding(vertical = 18.dp),
                    color = Muted,
                    textAlign = androidx.compose.ui.text.style.TextAlign.Center
                )
            } else if (person.id >= 0 && person.id != Int.MAX_VALUE && person.remoteUserId == null) {
                Text(person.preview, modifier = Modifier.background(CardWhite, RoundedCornerShape(16.dp)).padding(12.dp), color = Ink)
            }
            if (hasOlderMessages || loadingOlderMessages) {
                TextButton(onClick = onLoadOlderMessages, enabled = hasOlderMessages && !loadingOlderMessages,
                    modifier = Modifier.align(Alignment.CenterHorizontally)) {
                    Text(if (loadingOlderMessages) "Загружаем…" else "Загрузить предыдущие сообщения")
                }
            }
            visibleMessages.forEach { msg ->
                Row(
                    Modifier.fillMaxWidth(),
                    horizontalArrangement = if (msg.outgoing) Arrangement.End else Arrangement.Start
                ) {
                    Column(
                        modifier = Modifier.padding(top = 8.dp)
                            .background(if (msg.outgoing) Color(0xFFFFE4E7) else CardWhite, RoundedCornerShape(16.dp))
                            .combinedClickable(
                                onClick = {},
                                onLongClick = {
                                    val clipboard = context.getSystemService(android.content.Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager
                                    clipboard.setPrimaryClip(android.content.ClipData.newPlainText("Сообщение Redser", msg.body))
                                    android.widget.Toast.makeText(context, "Сообщение скопировано", android.widget.Toast.LENGTH_SHORT).show()
                                }
                            )
                            .padding(horizontal = 12.dp, vertical = 9.dp)
                    ) {
                        Text(msg.body, color = Ink)
                        if (msg.outgoing && msg.status != null) {
                            Text(
                                msg.status,
                                color = Muted,
                                fontSize = 10.sp,
                                modifier = Modifier.align(Alignment.End).padding(top = 3.dp)
                            )
                        }
                    }
                }
            }
        }
        Row(Modifier.fillMaxWidth().background(CardWhite).padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onFeature) { Icon(Icons.Default.EmojiEmotions, contentDescription = "Эмодзи") }
            OutlinedTextField(value = draft, onValueChange = onDraft, modifier = Modifier.weight(1f), placeholder = { Text("Сообщение") }, maxLines = 4)
            IconButton(onClick = onFeature) { Icon(Icons.Default.Mic, contentDescription = "Голосовое") }
            IconButton(onClick = onSend) { Icon(Icons.Default.Send, contentDescription = "Отправить", tint = Red) }
        }
    }
}
