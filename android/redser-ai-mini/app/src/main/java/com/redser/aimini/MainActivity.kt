package com.redser.aimini
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.view.Gravity
class MainActivity : Activity() {
 override fun onCreate(savedInstanceState: Bundle?) { super.onCreate(savedInstanceState)
  val box=LinearLayout(this).apply { orientation=1; gravity=Gravity.CENTER; setPadding(28,32,28,32) }
  box.addView(TextView(this).apply { text="Redser AI Mini\n\nРазреши показ поверх других приложений, чтобы открыть ChatGPT в плавающем окне."; textSize=18f; gravity=Gravity.CENTER })
  box.addView(Button(this).apply { text="Разрешить и открыть"
   setOnClickListener { if(!Settings.canDrawOverlays(this@MainActivity)) startActivityForResult(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:$packageName")),501) else launch() }
  }); setContentView(box)
 }
 @Deprecated("Compatibility callback")
 override fun onActivityResult(requestCode:Int,resultCode:Int,data:Intent?) { super.onActivityResult(requestCode,resultCode,data); if(requestCode==501 && Settings.canDrawOverlays(this)) launch() }
 private fun launch(){ startForegroundService(Intent(this,OverlayService::class.java)); finish() }
}
