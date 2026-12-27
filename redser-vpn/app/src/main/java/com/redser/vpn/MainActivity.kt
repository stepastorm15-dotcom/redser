package com.redser.vpn

import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Security
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.io.BufferedReader
import java.io.InputStreamReader

private val Night = Color(0xFF090B10)
private val Panel = Color(0xFF151922)
private val Red = Color(0xFFE53945)
private val Muted = Color(0xFF9AA3B2)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { RedserVpnScreen() }
    }
}

@Composable
private fun RedserVpnScreen() {
    val context = androidx.compose.ui.platform.LocalContext.current
    var configName by remember { mutableStateOf<String?>(null) }
    var configMessage by remember { mutableStateOf("Сервер ещё не настроен") }

    val configPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            try {
                val text = context.contentResolver.openInputStream(uri)?.use { stream ->
                    BufferedReader(InputStreamReader(stream)).readText()
                }.orEmpty()
                val hasInterface = text.lineSequence().any { it.trim() == "[Interface]" }
                val hasPeer = text.lineSequence().any { it.trim() == "[Peer]" }
                if (hasInterface && hasPeer) {
                    configName = uri.lastPathSegment?.substringAfterLast('/') ?: "WireGuard.conf"
                    configMessage = "Конфигурация выбрана"
                } else {
                    configName = null
                    configMessage = "Файл не похож на конфигурацию WireGuard"
                }
            } catch (_: Exception) {
                configName = null
                configMessage = "Не удалось прочитать файл"
            }
        }
    }

    MaterialTheme {
        Surface(modifier = Modifier.fillMaxSize(), color = Night) {
            Column(
                modifier = Modifier.fillMaxSize().padding(horizontal = 24.dp, vertical = 28.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier.size(44.dp).background(Red, RoundedCornerShape(14.dp)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Default.Security, contentDescription = null, tint = Color.White)
                    }
                    Column(modifier = Modifier.padding(start = 12.dp)) {
                        Text("redser", color = Color.White, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                        Text("VPN", color = Red, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 3.sp)
                    }
                    Spacer(Modifier.weight(1f))
                    Text("v0.2.0", color = Muted, fontSize = 12.sp)
                }

                Spacer(Modifier.height(38.dp))
                Box(
                    modifier = Modifier.size(156.dp).background(Color(0xFF21151B), CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Box(
                        modifier = Modifier.size(124.dp).background(Color(0xFF302027), CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Image(
                            painter = painterResource(R.drawable.redser_logo),
                            contentDescription = "Redser mascot",
                            modifier = Modifier.size(108.dp),
                            contentScale = ContentScale.Fit
                        )
                    }
                }
                Spacer(Modifier.height(22.dp))
                Text("Защита соединения", color = Color.White, fontSize = 25.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(8.dp))
                Text(
                    if (configName == null) "VPN пока не подключён" else "Конфигурация подготовлена",
                    color = Muted,
                    fontSize = 15.sp
                )

                Spacer(Modifier.height(26.dp))
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = Panel),
                    shape = RoundedCornerShape(18.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(18.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(Icons.Default.Public, contentDescription = null, tint = Red, modifier = Modifier.size(26.dp))
                        Column(modifier = Modifier.padding(start = 14.dp)) {
                            Text("WireGuard", color = Muted, fontSize = 12.sp)
                            Text(configName ?: configMessage, color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
                Spacer(Modifier.height(14.dp))
                OutlinedButton(
                    onClick = { configPicker.launch(arrayOf("*/*")) },
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Text("Выбрать файл конфигурации", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                }
                Spacer(Modifier.height(12.dp))
                Button(
                    onClick = { },
                    enabled = false,
                    modifier = Modifier.fillMaxWidth().height(56.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(
                        disabledContainerColor = Color(0xFF383B43),
                        disabledContentColor = Color(0xFFB7BBC3)
                    )
                ) {
                    Text("Подключить", fontSize = 16.sp, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(12.dp))
                Text(
                    "Импорт проверяет формат файла на устройстве. VPN-туннель ещё не включён; ключи конфигурации не отправляются в сеть.",
                    color = Muted,
                    fontSize = 12.sp,
                    lineHeight = 18.sp
                )
                Spacer(Modifier.weight(1f))
                Text("REDSER • безопасное соединение", color = Color(0xFF626B79), fontSize = 11.sp)
            }
        }
    }
}
