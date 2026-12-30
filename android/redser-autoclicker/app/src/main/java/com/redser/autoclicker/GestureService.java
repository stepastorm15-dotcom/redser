package com.redser.autoclicker;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.Locale;

public class GestureService extends AccessibilityService {
    private static volatile GestureService instance;
    private boolean endStateVisible=false;
    public static GestureService get() { return instance; }
    @Override protected void onServiceConnected() { super.onServiceConnected(); instance=this; }
    @Override public void onAccessibilityEvent(AccessibilityEvent event) {
        if(event==null||event.getPackageName()==null||!"com.google.android.youtube".contentEquals(event.getPackageName()))return;
        AccessibilityNodeInfo root=getRootInActiveWindow();
        boolean ended=root!=null&&containsEndLabel(root,0);
        if(ended&&!endStateVisible){endStateVisible=true;FloatingPanelService.onShortsEndDetected();}
        else if(!ended){endStateVisible=false;}
    }
    private boolean containsEndLabel(AccessibilityNodeInfo node,int depth){
        if(node==null||depth>18)return false;
        CharSequence t=node.getText(),d=node.getContentDescription();
        if(matches(t)||matches(d))return true;
        for(int i=0;i<node.getChildCount();i++)if(containsEndLabel(node.getChild(i),depth+1))return true;
        return false;
    }
    private boolean matches(CharSequence value){
        if(value==null)return false;
        String s=value.toString().toLowerCase(Locale.ROOT);
        return s.equals("replay")||s.equals("повторить")||s.equals("смотреть снова")||s.equals("воспроизвести снова")||s.equals("watch again");
    }
    @Override public void onInterrupt() {}
    @Override public void onDestroy() { if(instance==this) instance=null; super.onDestroy(); }
    public void tap(float x,float y,long duration) { Path p=new Path(); p.moveTo(x,y); dispatchGesture(new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p,0,Math.max(1,duration))).build(),null,null); }
    public void swipe(float x1,float y1,float x2,float y2,long duration) { Path p=new Path(); p.moveTo(x1,y1); p.lineTo(x2,y2); dispatchGesture(new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p,0,Math.max(80,duration))).build(),null,null); }
}