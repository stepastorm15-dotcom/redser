package com.redser.autoclicker;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class MainActivity extends Activity {
    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = new LinearLayout(this); root.setOrientation(1); root.setPadding(28,36,28,28); root.setBackgroundColor(0xff151923);
        TextView title = new TextView(this); title.setText("＋  Redser AutoClicker"); title.setTextColor(0xffffffff); title.setTextSize(25); title.setGravity(Gravity.CENTER); root.addView(title);
        TextView info = new TextView(this); info.setText("Для плавающей панели включи разрешение поверх других приложений и службу специальных возможностей. Жесты выполняются только после твоего запуска."); info.setTextColor(0xffd5d9e2); info.setTextSize(16); info.setPadding(0,28,0,24); root.addView(info);
        Button overlay = new Button(this); overlay.setText("Разрешить плавающее окно"); overlay.setOnClickListener(v -> { if (!Settings.canDrawOverlays(this)) startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:"+getPackageName()))); else startPanel(); }); root.addView(overlay);
        Button access = new Button(this); access.setText("Открыть специальные возможности"); access.setOnClickListener(v -> startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))); root.addView(access);
        Button start = new Button(this); start.setText("Показать плавающую панель"); start.setOnClickListener(v -> startPanel()); root.addView(start);
        setContentView(root);
    }
    private void startPanel() { if (Settings.canDrawOverlays(this)) { startForegroundService(new Intent(this, FloatingPanelService.class)); } }
}
