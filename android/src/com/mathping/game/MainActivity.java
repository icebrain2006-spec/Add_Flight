package com.mathping.game;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.ConsoleMessage;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.util.Log;

// 게임(HTML5)을 전체화면 WebView로 실행하는 래퍼
// ValueCallback을 raw 타입으로 구현: 제네릭 bridge 메서드가 생기면 d8(34.0.0)이 JDK21 클래스 파일에서 NPE로 실패함
@SuppressWarnings({"rawtypes", "deprecation"})
public class MainActivity extends Activity implements ValueCallback {
    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            requestWindowFeature(Window.FEATURE_NO_TITLE);
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            if (Build.VERSION.SDK_INT >= 28) {
                getWindow().getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            }

            web = new WebView(this);
            web.setBackgroundColor(Color.rgb(0xf7, 0xc6, 0xe0));
            WebSettings s = web.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);          // 레벨 저장(localStorage)
            s.setMediaPlaybackRequiresUserGesture(false);
            s.setAllowFileAccess(true);
            s.setAllowContentAccess(true);
            s.setAllowFileAccessFromFileURLs(true);
            s.setAllowUniversalAccessFromFileURLs(true);
            s.setSupportZoom(false);
            s.setBuiltInZoomControls(false);

            web.setWebChromeClient(new WebChromeClient() {
                @Override
                public boolean onConsoleMessage(ConsoleMessage cm) {
                    Log.d("MATHPING_JS", cm.message() + " -- Line " + cm.lineNumber() + " of " + cm.sourceId());
                    return true;
                }
            });

            web.setWebViewClient(new WebViewClient() {
                @Override
                public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                    Log.e("MATHPING_WEB", "Error: " + err.getDescription() + " url: " + req.getUrl());
                }
            });
            web.setOverScrollMode(View.OVER_SCROLL_NEVER);
            setContentView(web);
            Log.d("MATHPING_JAVA", "Loading index.html...");
            web.loadUrl("file:///android_asset/www/index.html");
            hideSystemUi();
        } catch (Throwable t) {
            Log.e("MATHPING_CRASH", "Crash in onCreate", t);
        }
    }

    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        Log.d("MATHPING_LIFE", "onWindowFocusChanged: " + hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    protected void onPause() {
        Log.d("MATHPING_LIFE", "onPause");
        web.evaluateJavascript("window.__mathping && __mathping.pause()", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        Log.d("MATHPING_LIFE", "onResume");
        web.onResume();
        hideSystemUi();
    }

    @Override
    public void onBackPressed() {
        // 뒤로가기: 게임 중이면 일시정지, 아니면 앱 종료
        web.evaluateJavascript("(window.__mathping && __mathping.back()) ? 1 : 0", this);
    }

    // back() 결과: "1"이면 게임이 처리함, 아니면 앱 종료
    @Override
    public void onReceiveValue(Object v) {
        if (!"1".equals(v)) finish();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
