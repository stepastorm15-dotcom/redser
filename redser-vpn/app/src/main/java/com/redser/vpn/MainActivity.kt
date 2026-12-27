package com.redser.vpn

import android.content.Intent
import android.net.VpnService
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Security
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wireguard.android.backend.GoBackend
import com.wireguard.android.backend.Tunnel
import com.wireguard.config.Config
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

private val Night = Color(0xFF090B10)
private val Panel = Color(0xFF151922)
private val Red = Color(0xFFE53945)
private val Muted = Color(0xFF9AA3B2)

private class RedserTunnel : Tunnel {
    override fun getName(): String = "redser"
    override fun onStateChange(newState: Tunnel.State) = Unit
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { RedserVpnScreen() }
    }
}

@Composable
private fun RedserVpnScreen() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var config by remember { mutableStateOf<Config?>(null) }
    var configName by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf("Импортируйте конфигурацию WireGuard") }
    var connected by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var backend by remember { mutableStateOf<GoBackend?>(null) }
    val tunnel = remember { RedserTunnel() }

    fun connect() {
        val selectedConfig = config ?: return
        scope.launch {
            busy = true
            message = "Подключаемся…"
            try {
                val activeBackend = withContext(Dispatchers.IO) {
                    backend ?: GoBackend(context.applicationContext).also { backend = it }
                }
                withContext(Dispatchers.IO) {
                    activeBackend.setState(tunnel, Tunnel.State.UP, selectedConfig)
                }
                connected = true
                message = "VPN подключён"
            } catch (_: Exception) {
                connected = false
                message = "Не удалось подключиться. Проверьте конфигурацию и доступность сервера."
            } finally {
                busy = false
            }
        }
    }

    val vpnPermission = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        if (it.resultCode == android.app.Activity.RESULT_OK) connect()
        else message = "Разрешение Android VPN не предоставлено"
    }

    val configPicker = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            scope.launch {
                busy = true
                message = "Проверяем конфигурацию…"
                try {
                    val parsed = withContext(Dispatchers.IO) {
                        context.contentResolver.openInputStream(uri)?.use { Config.parse(it) }
                            ?: throw IllegalStateException("Cannot read selected file")
                    }
                    config = parsed
                    configName = uri.lastPathSegment?.substringAfterLast('/') ?: "WireGuard.conf"
                    message = "Конфигурация готова"
                } catch (_: Exception) {
                    config = null
                    configName = null
                    message = "Файл конфигурации недействителен или не читается"
                } finally {
                    busy = false
                }
            }
        }
    }

    fun requestConnect() {
        val permissionIntent: Intent? = VpnService.prepare(context)
        if (permissionIntent == null) connect() else vpnPermission.launch(permissionIntent)
    }

    fun disconnect() {
        scope.launch {
            busy = true
            try {
                backend?.let { activeBackend ->
                    withContext(Dispatchers.IO) {
                        activeBackend.setState(tunnel, Tunnel.State.DOWN, null)
                    }
                }
                connected = false
                message = "VPN отключён"
            } catch (_: Exception) {
                message = "Не удалось корректно отключить VPN"
            } finally {
                busy = false
            }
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
                    Text("v0.3.0", color = Muted, fontSize = 12.sp)
                }
                Spacer(Modifier.height(36.dp))
                Box(Modifier.size(150.dp).background(Color(0xFF21151B), CircleShape), contentAlignment = Alignment.Center) {
                    Box(Modifier.size(120.dp).background(Color(0xFF302027), CircleShape), contentAlignment = Alignment.Center) {
                        Image(painterResource(R.drawable.redser_logo), "Redser mascot", Modifier.size(104.dp), contentScale = ContentScale.Fit)
                    }
                }
                Spacer(Modifier.height(22.dp))
                Text("Защита соединения", color = Color.White, fontSize = 25.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(8.dp))
                Text(if (connected) "Защищённое соединение активно" else "VPN не подключён", color = Muted, fontSize = 14.sp)
                Spacer(Modifier.height(24.dp))
                Card(Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Panel), shape = RoundedCornerShape(18.dp)) {
                    Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Public, null, tint = Red, modifier = Modifier.size(26.dp))
                        Column(Modifier.padding(start = 14.dp)) {
                            Text("WireGuard", color = Muted, fontSize = 12.sp)
                            Text(configName ?: "Сервер не выбран", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
                Spacer(Modifier.height(14.dp))
                OutlinedButton(
                    onClick = { configPicker.launch(arrayOf("application/octet-stream", "text/plain", "*/*")) },
                    enabled = !busy && !connected,
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    shape = RoundedCornerShape(16.dp)
                ) { Text("Выбрать файл конфигурации") }
                Spacer(Modifier.height(12.dp))
                Button(
                    onClick = { if (connected) disconnect() else requestConnect() },
                    enabled = !busy && (connected || config != null),
                    modifier = Modifier.fillMaxWidth().height(56.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Red, disabledContainerColor = Color(0xFF383B43))
                ) {
                    Text(if (busy) "Подождите…" else if (connected) "Отключить" else "Подключить", fontSize = 16.sp, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(12.dp))
                Text(message, color = Muted, fontSize = 12.sp, lineHeight = 18.sp)
                Spacer(Modifier.weight(1f))
                Text("REDSER • WireGuard", color = Color(0xFF626B79), fontSize = 11.sp)
            }
        }
    }
}
