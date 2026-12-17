package com.mathping.game;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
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
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.util.Log;
import java.io.BufferedReader;
import java.io.InputStreamReader;

// 하츄핑 공부 대모험 하이브리드 WebView 래퍼
// 1) 온라인 & 원격 URL(assets/www/remote_url.txt) 설정 시 -> 최신 웹 버전을 자동 로드 (APK 재설치 불필요!)
// 2) 오프라인 또는 원격 접속 실패 시 -> 내장된 로컬 assets/www/index.html 로 즉시 자동 폴백
@SuppressWarnings({"rawtypes", "deprecation"})
public class MainActivity extends Activity implements ValueCallback {
    private WebView web;
    private static final String LOCAL_URL = "file:///android_asset/www/index.html";
    private boolean fellBackToLocal = false;

    private String readRemoteUrl() {
        try {
            BufferedReader br = new BufferedReader(new InputStreamReader(getAssets().open("www/remote_url.txt"), "UTF-8"));
            String line = br.readLine();
            br.close();
            if (line != null) {
                line = line.trim();
                if (line.startsWith("http://") || line.startsWith("https://")) {
                    return line;
                }
            }
        } catch (Throwable ignored) {}
        return null;
    }

    private boolean isOnline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            NetworkInfo info = cm.getActiveNetworkInfo();
            return info != null && info.isConnected();
        } catch (Throwable t) {
            return false;
        }
    }

    private void fallbackToLocal() {
        if (!fellBackToLocal && web != null) {
            fellBackToLocal = true;
            Log.w("MATHPING_WEB", "Remote load failed -> falling back to local assets");
            web.loadUrl(LOCAL_URL);
        }
    }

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
            web.setBackgroundColor(Color.rgb(0xdf, 0xf4, 0xff));
            WebSettings s = web.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);          // 포인트/레벨/미션 저장(localStorage)
            s.setMediaPlaybackRequiresUserGesture(false);
            s.setAllowFileAccess(true);
            s.setAllowContentAccess(true);
            s.setAllowFileAccessFromFileURLs(true);
            s.setAllowUniversalAccessFromFileURLs(true);
            s.setCacheMode(WebSettings.LOAD_DEFAULT);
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
                    if (req != null && req.isForMainFrame()) {
                        fallbackToLocal();
                    }
                }

                @Override
                public void onReceivedHttpError(WebView view, WebResourceRequest req, WebResourceResponse resp) {
                    if (req != null && req.isForMainFrame() && resp != null && resp.getStatusCode() >= 400) {
                        Log.e("MATHPING_WEB", "HTTP " + resp.getStatusCode() + " -> fallback");
                        fallbackToLocal();
                    }
                }
            });
            web.setOverScrollMode(View.OVER_SCROLL_NEVER);
            setContentView(web);

            String remoteUrl = readRemoteUrl();
            if (remoteUrl != null && isOnline()) {
                Log.d("MATHPING_JAVA", "Loading remote auto-update URL: " + remoteUrl);
                web.clearCache(true);
                web.loadUrl(remoteUrl);
            } else {
                fellBackToLocal = true;
                Log.d("MATHPING_JAVA", "Loading local index.html...");
                web.loadUrl(LOCAL_URL);
            }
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
        if (hasFocus) hideSystemUi();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        hideSystemUi();
    }

    @Override
    public void onBackPressed() {
        // 통합 허브 및 모든 미니게임 뒤로가기 지원
        web.evaluateJavascript("(window.handleAndroidBack && window.handleAndroidBack()) ? 1 : 0", this);
    }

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
