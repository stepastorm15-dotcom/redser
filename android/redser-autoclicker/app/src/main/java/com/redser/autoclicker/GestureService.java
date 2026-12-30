package com.redser.autoclicker;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.view.accessibility.AccessibilityEvent;

public class GestureService extends AccessibilityService {
    private static volatile GestureService instance;
    public static GestureService get() { return instance; }
    @Override protected void onServiceConnected() { super.onServiceConnected(); instance=this; }
    @Override public void onAccessibilityEvent(AccessibilityEvent event) { /* Reserved for opt-in Shorts end-state detection. */ }
    @Override public void onInterrupt() {}
    @Override public void onDestroy() { if(instance==this) instance=null; super.onDestroy(); }
    public void tap(float x,float y,long duration) { Path p=new Path(); p.moveTo(x,y); dispatchGesture(new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p,0,Math.max(1,duration))).build(),null,null); }
    public void swipe(float x1,float y1,float x2,float y2,long duration) { Path p=new Path(); p.moveTo(x1,y1); p.lineTo(x2,y2); dispatchGesture(new GestureDescription.Builder().addStroke(new GestureDescription.StrokeDescription(p,0,Math.max(80,duration))).build(),null,null); }
}
