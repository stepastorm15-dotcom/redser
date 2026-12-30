package com.redser.aimini
import android.app.*
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.view.*
import android.webkit.*
import android.widget.*
class OverlayService:Service(){
 private lateinit var wm:WindowManager
 private var view:View?=null
 override fun onCreate(){super.onCreate()
  val id="redser_overlay"
  if(Build.VERSION.SDK_INT>=26)getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(id,"Плавающий ChatGPT",NotificationManager.IMPORTANCE_LOW))
  val n=if(Build.VERSION.SDK_INT>=26)Notification.Builder(this,id) else Notification.Builder(this)
  startForeground(1,n.setContentTitle("Redser AI Mini").setContentText("ChatGPT открыт в плавающем окне").setSmallIcon(android.R.drawable.ic_dialog_info).build())
  wm=getSystemService(WINDOW_SERVICE) as WindowManager; showWindow()
 }
 private fun params(w:Int,h:Int)=WindowManager.LayoutParams(w,h,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,0,PixelFormat.TRANSLUCENT).apply{gravity=Gravity.TOP or Gravity.END;x=12;y=100}
 private fun showWindow(){ remove(); val root=LinearLayout(this).apply{orientation=1;setBackgroundColor(Color.rgb(25,34,29));elevation=18f}
  val bar=LinearLayout(this).apply{orientation=0;gravity=Gravity.CENTER_VERTICAL;setBackgroundColor(Color.rgb(39,57,45))}
  val title=TextView(this).apply{text="  ChatGPT  ·  перетащи";setTextColor(Color.WHITE);textSize=14f}
  val mini=Button(this).apply{text="—";setOnClickListener{showBubble()}}
  val quit=Button(this).apply{text="×";setOnClickListener{stopSelf()}}
  bar.addView(title,LinearLayout.LayoutParams(0,-2,1f));bar.addView(mini);bar.addView(quit)
  val web=WebView(this).apply{settings.javaScriptEnabled=true;settings.domStorageEnabled=true;settings.loadsImagesAutomatically=true;CookieManager.getInstance().setAcceptCookie(true);webViewClient=WebViewClient();webChromeClient=WebChromeClient();loadUrl("https://chatgpt.com/")}
  root.addView(bar,LinearLayout.LayoutParams(-1,-2));root.addView(web,LinearLayout.LayoutParams(-1,0,1f))
  val p=params(dp(350),dp(560));drag(title,p);view=root;wm.addView(root,p)
 }
 private fun showBubble(){remove();val b=Button(this).apply{text="GPT";setOnClickListener{showWindow()}};val p=params(dp(64),dp(64));drag(b,p);view=b;wm.addView(b,p)}
 private fun drag(v:View,p:WindowManager.LayoutParams){var sx=0;var sy=0;var ox=0;var oy=0;v.setOnTouchListener{_,e->when(e.action){MotionEvent.ACTION_DOWN->{sx=e.rawX.toInt();sy=e.rawY.toInt();ox=p.x;oy=p.y;true};MotionEvent.ACTION_MOVE->{p.x=(ox-(e.rawX.toInt()-sx)).coerceAtLeast(0);p.y=(oy+(e.rawY.toInt()-sy)).coerceAtLeast(0);try{wm.updateViewLayout(v,p)}catch(_:Exception){};true};else->false}}}
 private fun remove(){view?.let{try{wm.removeView(it)}catch(_:Exception){}};view=null}
 private fun dp(x:Int)=(x*resources.displayMetrics.density).toInt()
 override fun onDestroy(){remove();super.onDestroy()}
 override fun onBind(intent:Intent?):IBinder?=null
}
