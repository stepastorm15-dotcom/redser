package com.redser.vpn

import android.os.Bundle
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URL
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Security
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Night = Color(0xFF090B10)
private val Panel = Color(0xFF151922)
private val Red = Color(0xFFE53945)
private val Muted = Color(0xFF9AA3B2)

private data class RedserServer(
    val id: String,
    val country: String,
    val city: String,
    val flag: String,
    val available: Boolean
)

// The list stays empty until real Redser VPN endpoints and credentials are deployed.
// Never show placeholder locations as working VPN servers.
private const val SERVER_CATALOG_URL = "https://raw.githubusercontent.com/stepastorm15-dotcom/redser/main/redser-vpn/servers.json"

private suspend fun loadServerCatalog(): List<RedserServer> = withContext(Dispatchers.IO) {
    val connection = (URL(SERVER_CATALOG_URL).openConnection() as java.net.HttpURLConnection).apply {
        requestMethod = "GET"
        connectTimeout = 7000
        readTimeout = 7000
    }
    try {
        val status = connection.responseCode
        if (status !in 200..299) error("Server catalog returned HTTP $status")
        val body = connection.inputStream.bufferedReader().use { it.readText() }
        val root = JSONObject(body)
        val array = root.optJSONArray("servers") ?: return@withContext emptyList()
        buildList {
            for (index in 0 until array.length()) {
                val item = array.optJSONObject(index) ?: continue
                val id = item.optString("id")
                val country = item.optString("country")
                val city = item.optString("city")
                if (id.isBlank() || country.isBlank() || city.isBlank()) continue
                add(RedserServer(
                    id = id,
                    country = country,
                    city = city,
                    flag = item.optString("flag", "🌐"),
                    available = item.optBoolean("available", false)
                ))
            }
        }
    } finally {
        connection.disconnect()
    }
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { RedserVpnScreen() }
    }
}

@Composable
private fun RedserVpnScreen() {
    var selectedServer by remember { mutableStateOf<RedserServer?>(null) }
    var showServerPicker by remember { mutableStateOf(false) }
    var connected by remember { mutableStateOf(false) }
    var servers by remember { mutableStateOf<List<RedserServer>>(emptyList()) }
    var catalogLoading by remember { mutableStateOf(true) }
    var refreshCounter by remember { mutableIntStateOf(0) }
    var message by remember { mutableStateOf("Загружаем каталог серверов…") }

    LaunchedEffect(refreshCounter) {
        catalogLoading = true
        try {
            val latest = loadServerCatalog()
            servers = latest
            if (selectedServer != null && latest.none { it.id == selectedServer?.id && it.available }) {
                selectedServer = null
            }
            message = if (latest.isEmpty()) "Пока нет опубликованных серверов Redser" else "Серверов в каталоге: ${latest.size}"
        } catch (_: Exception) {
            message = "Не удалось обновить каталог. Проверьте интернет и повторите попытку."
        } finally {
            catalogLoading = false
        }
    }

    MaterialTheme {
        Surface(modifier = Modifier.fillMaxSize(), color = Night) {
            Column(
                modifier = Modifier.fillMaxSize().padding(horizontal = 24.dp, vertical = 28.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(44.dp).background(Red, RoundedCornerShape(14.dp)), contentAlignment = Alignment.Center) {
                        Icon(Icons.Default.Security, contentDescription = null, tint = Color.White)
                    }
                    Column(Modifier.padding(start = 12.dp)) {
                        Text("redser", color = Color.White, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                        Text("VPN", color = Red, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 3.sp)
                    }
                    Spacer(Modifier.weight(1f))
                    Text("v0.6.0", color = Muted, fontSize = 12.sp)
                }

                Spacer(Modifier.height(34.dp))
                Box(Modifier.size(150.dp).background(Color(0xFF21151B), CircleShape), contentAlignment = Alignment.Center) {
                    Box(Modifier.size(120.dp).background(Color(0xFF302027), CircleShape), contentAlignment = Alignment.Center) {
                        Image(painterResource(R.drawable.redser_logo), "Redser mascot", Modifier.size(104.dp), contentScale = ContentScale.Fit)
                    }
                }
                Spacer(Modifier.height(22.dp))
                Text("Защита соединения", color = Color.White, fontSize = 25.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(8.dp))
                Text(
                    if (connected) "Защищённое соединение активно" else "VPN не подключён",
                    color = Muted,
                    fontSize = 14.sp
                )

                Spacer(Modifier.height(26.dp))
                Card(
                    Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = Panel),
                    shape = RoundedCornerShape(18.dp)
                ) {
                    Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Public, null, tint = Red, modifier = Modifier.size(26.dp))
                        Column(Modifier.padding(start = 14.dp).weight(1f)) {
                            Text("Выбранный сервер", color = Muted, fontSize = 12.sp)
                            Text(
                                selectedServer?.let { "${it.flag} ${it.country} · ${it.city}" } ?: "Сервер не выбран",
                                color = Color.White,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }

                Spacer(Modifier.height(14.dp))
                OutlinedButton(
                    onClick = { showServerPicker = true },
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White)
                ) { Text("Выбрать сервер") }

                Spacer(Modifier.height(10.dp))
                OutlinedButton(
                    onClick = {
                        val best = servers.filter { it.available }.firstOrNull()
                        if (best == null) {
                            message = "Пока нет доступных серверов для автовыбора"
                        } else {
                            selectedServer = best
                            message = "Выбран первый доступный сервер"
                        }
                    },
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Red)
                ) { Text("Автоматически выбрать сервер") }

                Spacer(Modifier.height(10.dp))
                OutlinedButton(
                    onClick = { refreshCounter++ },
                    enabled = !catalogLoading,
                    modifier = Modifier.fillMaxWidth().height(46.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Muted)
                ) {
                    if (catalogLoading) {
                        CircularProgressIndicator(modifier = Modifier.size(17.dp), color = Red, strokeWidth = 2.dp)
                        Spacer(Modifier.width(10.dp))
                        Text("Обновляем каталог…")
                    } else {
                        Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Обновить список серверов")
                    }
                }

                Spacer(Modifier.height(12.dp))
                Button(
                    onClick = { message = "Настоящие серверы ещё не настроены. Подключение пока недоступно." },
                    enabled = false,
                    modifier = Modifier.fillMaxWidth().height(56.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Red,
                        disabledContainerColor = Color(0xFF383B43)
                    )
                ) {
                    Text("Подключить", fontSize = 16.sp, fontWeight = FontWeight.Bold)
                }

                Spacer(Modifier.height(12.dp))
                Text(message, color = Muted, fontSize = 12.sp, lineHeight = 18.sp)
                Spacer(Modifier.weight(1f))
                Text("REDSER • VPN", color = Color(0xFF626B79), fontSize = 11.sp)
            }
        }
    }

    if (showServerPicker) {
        AlertDialog(
            onDismissRequest = { showServerPicker = false },
            containerColor = Panel,
            title = { Text("Выбор сервера", color = Color.White, fontWeight = FontWeight.Bold) },
            text = {
                if (catalogLoading) {
                    Text("Загружаем список серверов…", color = Muted)
                } else if (servers.isEmpty()) {
                    Text(
                        "Проверенных серверов пока нет. Список появится здесь после настройки серверной инфраструктуры Redser.",
                        color = Muted
                    )
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        servers.forEach { server ->
                            TextButton(
                                onClick = {
                                    if (server.available) selectedServer = server
                                    showServerPicker = false
                                },
                                enabled = server.available,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("${server.flag}  ${server.country} · ${server.city}", color = Color.White)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showServerPicker = false }) {
                    Text("Понятно", color = Red)
                }
            }
        )
    }
}
