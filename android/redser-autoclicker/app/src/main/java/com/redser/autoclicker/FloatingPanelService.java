package com.redser.autoclicker;

import android.app.*;
import android.content.*;
import android.graphics.PixelFormat;
import android.os.*;
import android.view.*;
import android.widget.*;
import android.graphics.drawable.GradientDrawable;
import java.util.*;

public class FloatingPanelService extends Service {
    private WindowManager wm; private View bubble,panel; private boolean running=false, expanded=false;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final ArrayList<Point> taps=new ArrayList<>();
    private final ArrayList<Swipe> swipes=new ArrayList<>();
    private int sequenceIndex=0;
    private EditText speedInput, delayInput;
    private TextView status;
    private long interval=1000;

    static class Point { float x,y; Point(float a,float b){x=a;y=b;} }
    static class Swipe { float x1,y1,x2,y2; long duration,delay; View startMarker,endMarker; Swipe(float a,float b,float c,float d,long e,long f){x1=a;y1=b;x2=c;y2=d;duration=e;delay=f;} }

    @Override public void onCreate(){super.onCreate();wm=(WindowManager)getSystemService(WINDOW_SERVICE);createBubble();startForeground(17,notification());}
    private Notification notification(){
        if(Build.VERSION.SDK_INT>=26){NotificationChannel c=new NotificationChannel("autoclicker","AutoClicker",NotificationManager.IMPORTANCE_LOW);((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(c);}
        return new Notification.Builder(this,"autoclicker").setContentTitle("Redser AutoClicker").setContentText("Плавающая панель активна").setSmallIcon(android.R.drawable.ic_menu_add).build();
    }
    private WindowManager.LayoutParams params(){return new WindowManager.LayoutParams(WindowManager.LayoutParams.WRAP_CONTENT,WindowManager.LayoutParams.WRAP_CONTENT,Build.VERSION.SDK_INT>=26?WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY:WindowManager.LayoutParams.TYPE_PHONE,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,PixelFormat.TRANSLUCENT);}
    private TextView text(String s,int size){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(0xffffffff);t.setGravity(Gravity.CENTER);return t;}
    private GradientDrawable round(int color,int radius){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(radius);return d;}
    private void createBubble(){bubble=text("＋",27);bubble.setBackground(round(0xffe64b3c,100));bubble.setOnClickListener(v->togglePanel());WindowManager.LayoutParams p=params();p.gravity=Gravity.TOP|Gravity.START;p.x=30;p.y=240;wm.addView(bubble,p);}
    private Button button(String label){Button b=new Button(this);b.setText(label);return b;}
    private EditText numberInput(String hint,String value){EditText e=new EditText(this);e.setSingleLine(true);e.setInputType(2);e.setHint(hint);e.setText(value);e.setTextColor(0xffffffff);e.setHintTextColor(0xffaaaaaa);return e;}

    private void togglePanel(){
        if(expanded){wm.removeView(panel);panel=null;expanded=false;return;}
        expanded=true;
        LinearLayout box=new LinearLayout(this);box.setOrientation(1);box.setPadding(12,10,12,10);box.setBackground(round(0xff202633,22));
        TextView head=text("＋ REDSER AUTOCLICKER",16);box.addView(head);
        LinearLayout controls=new LinearLayout(this);
        Button play=button("▶ Старт / Пауза");controls.addView(play);box.addView(controls);
        Button addTap=button("＋ Добавить клик");box.addView(addTap);
        Button addSwipe=button("＋ Добавить свайп");box.addView(addSwipe);
        TextView hint=text("Перетащи оранжевые маркеры: зелёный — начало, красный — конец свайпа.",11);box.addView(hint);
        LinearLayout settings=new LinearLayout(this);settings.setOrientation(0);
        speedInput=numberInput("Скорость мс","350");delayInput=numberInput("Пауза мс","1000");
        settings.addView(speedInput,new LinearLayout.LayoutParams(0,-2,1));settings.addView(delayInput,new LinearLayout.LayoutParams(0,-2,1));box.addView(settings);
        Button remove=button("Удалить последний свайп");box.addView(remove);
        status=text("Клики: 0/100   Свайпы: 0/100",12);box.addView(status);
        Button close=button("✖ Закрыть");close.setTextColor(0xffff4444);box.addView(close);
        addTap.setOnClickListener(v->{if(taps.size()<100){int[] xy=new int[2];bubble.getLocationOnScreen(xy);taps.add(new Point(xy[0]+35,xy[1]+35));refreshStatus();}});
        addSwipe.setOnClickListener(v->addSwipeMarkers());
        remove.setOnClickListener(v->removeLastSwipe());
        play.setOnClickListener(v->{if(running){running=false;handler.removeCallbacks(runTask);play.setText("▶ Старт / Пауза");}else{running=true;sequenceIndex=0;play.setText("Ⅱ Пауза");runNext();}});
        close.setOnClickListener(v->{stopRun();if(panel!=null){wm.removeView(panel);panel=null;}expanded=false;});
        panel=box;WindowManager.LayoutParams p=params();p.gravity=Gravity.TOP|Gravity.START;p.x=55;p.y=180;wm.addView(panel,p);
    }
    private void refreshStatus(){if(status!=null)status.setText("Клики: "+taps.size()+"/100   Свайпы: "+swipes.size()+"/100");}
    private int screenWidth(){return getResources().getDisplayMetrics().widthPixels;}
    private int screenHeight(){return getResources().getDisplayMetrics().heightPixels;}
    private long readValue(EditText input,long fallback,long min,long max){try{return Math.max(min,Math.min(max,Long.parseLong(input.getText().toString())));}catch(Exception e){return fallback;}}
    private void addSwipeMarkers(){
        if(swipes.size()>=100)return;
        long duration=readValue(speedInput,350,80,10000),delay=readValue(delayInput,1000,100,60000);
        int w=screenWidth(),h=screenHeight();float x=w*.5f,y1=h*.78f,y2=h*.28f;
        Swipe s=new Swipe(x,y1,x,y2,duration,delay);swipes.add(s);
        s.startMarker=createMarker("A",0xff18a558,x,y1,s,true);
        s.endMarker=createMarker("B",0xffe64b3c,x,y2,s,false);
        refreshStatus();
    }
    private View createMarker(String label,int color,float x,float y,Swipe swipe,boolean start){
        TextView marker=text(label,17);marker.setBackground(round(color,100));WindowManager.LayoutParams p=new WindowManager.LayoutParams(54,54,Build.VERSION.SDK_INT>=26?WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY:WindowManager.LayoutParams.TYPE_PHONE,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,PixelFormat.TRANSLUCENT);p.gravity=Gravity.TOP|Gravity.START;p.x=(int)x-27;p.y=(int)y-27;
        marker.setOnTouchListener(new View.OnTouchListener(){float downX,downY;int originalX,originalY;public boolean onTouch(View v,android.view.MotionEvent e){if(e.getAction()==MotionEvent.ACTION_DOWN){downX=e.getRawX();downY=e.getRawY();originalX=p.x;originalY=p.y;return true;}if(e.getAction()==MotionEvent.ACTION_MOVE){p.x=originalX+(int)(e.getRawX()-downX);p.y=originalY+(int)(e.getRawY()-downY);wm.updateViewLayout(marker,p);float cx=p.x+27,cy=p.y+27;if(start){swipe.x1=cx;swipe.y1=cy;}else{swipe.x2=cx;swipe.y2=cy;}return true;}return e.getAction()==MotionEvent.ACTION_UP;}});wm.addView(marker,p);return marker;
    }
    private void removeLastSwipe(){if(swipes.isEmpty())return;Swipe s=swipes.remove(swipes.size()-1);if(s.startMarker!=null)wm.removeView(s.startMarker);if(s.endMarker!=null)wm.removeView(s.endMarker);refreshStatus();}
    private void stopRun(){running=false;handler.removeCallbacks(runTask);}
    private final Runnable runTask=()->runNext();
    private void runNext(){
        if(!running)return;GestureService g=GestureService.get();if(g==null){stopRun();if(status!=null)status.setText("Включи службу специальных возможностей");return;}
        int total=taps.size()+swipes.size();if(total==0){stopRun();return;}
        int chosen=sequenceIndex++%total;long wait=interval;
        if(chosen<taps.size()){Point p=taps.get(chosen);g.tap(p.x,p.y,55);}
        else{Swipe s=swipes.get(chosen-taps.size());g.swipe(s.x1,s.y1,s.x2,s.y2,s.duration);wait=s.delay;}
        handler.postDelayed(runTask,wait);
    }
    @Override public int onStartCommand(Intent i,int f,int id){return START_STICKY;}
    @Override public void onDestroy(){stopRun();if(bubble!=null)wm.removeView(bubble);if(panel!=null)wm.removeView(panel);for(Swipe s:swipes){if(s.startMarker!=null)wm.removeView(s.startMarker);if(s.endMarker!=null)wm.removeView(s.endMarker);}super.onDestroy();}
    @Override public IBinder onBind(Intent i){return null;}
}
