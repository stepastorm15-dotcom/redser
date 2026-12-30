package com.redser.autoclicker;

import android.app.*;
import android.content.*;
import android.graphics.PixelFormat;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.util.*;

public class FloatingPanelService extends Service {
    private WindowManager wm; private View bubble,panel; private boolean running=false, expanded=false; private Handler handler=new Handler(Looper.getMainLooper());
    private final ArrayList<Point> taps=new ArrayList<>(); private final ArrayList<Swipe> swipes=new ArrayList<>(); private int indexTap=0,indexSwipe=0; private long interval=1000;
    static class Point { float x,y; Point(float a,float b){x=a;y=b;} }
    static class Swipe { float x1,y1,x2,y2; long duration,delay; Swipe(float a,float b,float c,float d,long e,long f){x1=a;y1=b;x2=c;y2=d;duration=e;delay=f;} }
    @Override public void onCreate(){super.onCreate(); wm=(WindowManager)getSystemService(WINDOW_SERVICE); createBubble(); startForeground(17,notification());}
    private Notification notification(){ if(Build.VERSION.SDK_INT>=26){NotificationChannel c=new NotificationChannel("autoclicker","AutoClicker",NotificationManager.IMPORTANCE_LOW);((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(c);} return new Notification.Builder(this,"autoclicker").setContentTitle("Redser AutoClicker").setContentText("Плавающая панель активна").setSmallIcon(android.R.drawable.ic_menu_add).build(); }
    private WindowManager.LayoutParams params(){return new WindowManager.LayoutParams(WindowManager.LayoutParams.WRAP_CONTENT,WindowManager.LayoutParams.WRAP_CONTENT,Build.VERSION.SDK_INT>=26?WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY:WindowManager.LayoutParams.TYPE_PHONE,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,PixelFormat.TRANSLUCENT);}
    private TextView text(String s,int size){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(0xffffffff);t.setGravity(Gravity.CENTER);return t;}
    private void createBubble(){bubble=text("＋",27);bubble.setBackground(round(0xffe64b3c,100));bubble.setOnClickListener(v->togglePanel());WindowManager.LayoutParams p=params();p.gravity=Gravity.TOP|Gravity.START;p.x=30;p.y=240;wm.addView(bubble,p);}
    private android.graphics.drawable.GradientDrawable round(int color,int radius){android.graphics.drawable.GradientDrawable d=new android.graphics.drawable.GradientDrawable();d.setColor(color);d.setCornerRadius(radius);return d;}
    private void togglePanel(){if(expanded){wm.removeView(panel);panel=null;expanded=false;return;} expanded=true; LinearLayout box=new LinearLayout(this);box.setOrientation(1);box.setPadding(14,12,14,12);box.setBackground(round(0xff202633,24));
        TextView head=text("＋  REDSER AUTOCLICKER",16);box.addView(head);
        LinearLayout controls=new LinearLayout(this); Button play=new Button(this);play.setText("▶ Запустить");Button pause=new Button(this);pause.setText("Ⅱ Пауза");controls.addView(play);controls.addView(pause);box.addView(controls);
        Button addTap=new Button(this);addTap.setText("＋ Добавить клик (до 100)");box.addView(addTap);
        Button addSwipe=new Button(this);addSwipe.setText("＋ Добавить свайп (до 100)");box.addView(addSwipe);
        Button shorts=new Button(this);shorts.setText("Автопролистывание Shorts: выкл.");box.addView(shorts);
        TextView count=text("Клики: 0/100   Свайпы: 0/100",13);box.addView(count);
        TextView close=text("✖",24);close.setTextColor(0xffff4444);box.addView(close);
        addTap.setOnClickListener(v->{if(taps.size()<100){int[] xy=new int[2];bubble.getLocationOnScreen(xy);taps.add(new Point(xy[0]+35,xy[1]+35));count.setText("Клики: "+taps.size()+"/100   Свайпы: "+swipes.size()+"/100");}});
        addSwipe.setOnClickListener(v->{if(swipes.size()<100){int[] xy=new int[2];bubble.getLocationOnScreen(xy);swipes.add(new Swipe(xy[0]+20,xy[1]+20,xy[0]+220,xy[1]+180,350,1000));count.setText("Клики: "+taps.size()+"/100   Свайпы: "+swipes.size()+"/100");}});
        play.setOnClickListener(v->{running=true;play.setText("Ⅱ Пауза");runNext();});pause.setOnClickListener(v->{running=false;play.setText("▶ Запустить");});
        close.setOnClickListener(v->{running=false;if(panel!=null){wm.removeView(panel);panel=null;}expanded=false;});
        shorts.setOnClickListener(v->{shorts.setText("Автопролистывание Shorts: требует настройки распознавания");});
        panel=box;WindowManager.LayoutParams p=params();p.gravity=Gravity.TOP|Gravity.START;p.x=90;p.y=300;wm.addView(panel,p);
    }
    private void runNext(){if(!running)return; GestureService g=GestureService.get();if(g==null){running=false;return;} if(!taps.isEmpty()){Point a=taps.get(indexTap++%taps.size());g.tap(a.x,a.y,55);}else if(!swipes.isEmpty()){Swipe s=swipes.get(indexSwipe++%swipes.size());g.swipe(s.x1,s.y1,s.x2,s.y2,s.duration);} handler.postDelayed(this::runNext,interval);}
    @Override public int onStartCommand(Intent i,int f,int id){return START_STICKY;}
    @Override public void onDestroy(){running=false;handler.removeCallbacksAndMessages(null);if(bubble!=null)wm.removeView(bubble);if(panel!=null)wm.removeView(panel);super.onDestroy();}
    @Override public IBinder onBind(Intent i){return null;}
}
