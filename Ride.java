package local.switchback.ride;

import android.app.*;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.*;
import android.graphics.Typeface;
import android.os.*;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import org.json.JSONObject;

public class Ride extends Activity {

  WebView web;
  private boolean lanEnabled, lanReceiving;
  final DirectPower wifi = new DirectPower(
    new DirectPower.Sink() {
      public void state(String message) {
        h.post(() -> {
          if (lanReceiving) {
            lanReceiving = false;
            js("lanStatus(" + JSONObject.quote(message) + ")");
          }
        });
      }

      public void power(int watts) {
        h.post(() -> {
          if (lanReceiving && foreground) js("lanPower(" + watts + ")");
        });
      }
    }
  );

  @JavascriptInterface
  public boolean hasLan() {
    return lanEnabled;
  }

  @JavascriptInterface
  public void localPower(String ip, int port) {
    h.post(() -> {
      if (!lanEnabled) return;
      lanReceiving = !ip.isEmpty() && foreground;
      if (lanReceiving) wifi.start(ip, port);
      else {
        wifi.stop();
        js("lanStatus('Disconnected')");
      }
    });
  }

  final Sensors sensors = new Sensors(this);
  int pendingSensor = -1;

  @JavascriptInterface
  public void sensor(int index, boolean on) {
    h.post(() -> {
      if (index < 0 || index > 2 || !foreground) return;
      if (on) {
        String[] perms =
          Build.VERSION.SDK_INT >= 31
            ? new String[] {
                "android.permission.BLUETOOTH_SCAN",
                "android.permission.BLUETOOTH_CONNECT",
              }
            : new String[] { "android.permission.ACCESS_FINE_LOCATION" };
        for (String permission : perms)
          if (checkSelfPermission(permission) != 0) {
            pendingSensor = index;
            requestPermissions(perms, 9);
            return;
          }
      }
      sensors.toggle(index, on);
    });
  }

  final ClickPair clicks = new ClickPair(this);

  @JavascriptInterface
  public void controllers(boolean enable) {
    h.post(() -> {
      if (!enable) {
        clicks.stop();
        return;
      }
      if (!foreground) return;
      String[] needs =
        Build.VERSION.SDK_INT >= 31
          ? new String[] { "android.permission.BLUETOOTH_SCAN", "android.permission.BLUETOOTH_CONNECT" }
          : new String[] { "android.permission.ACCESS_FINE_LOCATION" };
      for (String permission : needs)
        if (checkSelfPermission(permission) != 0) {
          requestPermissions(needs, 3);
          return;
        }
      clicks.pair();
    });
  }

  Button pair;
  LinearLayout banner;

  int dp(int x) {
    return Math.round(x * getResources().getDisplayMetrics().density);
  }

  void mount() {
    LinearLayout root = new LinearLayout(this);
    root.setOrientation(LinearLayout.VERTICAL);
    root.setBackgroundColor(0xfff7f6ee);
    root.setOnApplyWindowInsetsListener((v, i) -> {
      if (Build.VERSION.SDK_INT >= 30) {
        android.graphics.Insets safe = i.getInsets(
          WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()
        );
        v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
        return WindowInsets.CONSUMED;
      }
      v.setPadding(
        i.getSystemWindowInsetLeft(),
        i.getSystemWindowInsetTop(),
        i.getSystemWindowInsetRight(),
        i.getSystemWindowInsetBottom()
      );
      return i.consumeSystemWindowInsets();
    });
    banner = new LinearLayout(this);
    banner.setOrientation(LinearLayout.HORIZONTAL);
    banner.setPadding(dp(18), dp(12), dp(18), dp(8));
    TextView title = new TextView(this);
    title.setText("Switchback 1.0");
    title.setTextSize(19);
    title.setTypeface(Typeface.DEFAULT_BOLD);
    title.setTextColor(0xff103b35);
    title.setCompoundDrawablesWithIntrinsicBounds(getApplicationInfo().icon, 0, 0, 0);
    android.graphics.drawable.Drawable icon = title.getCompoundDrawables()[0];
    icon.setBounds(0, 0, dp(30), dp(30));
    title.setCompoundDrawables(icon, null, null, null);
    title.setCompoundDrawablePadding(dp(10));
    title.setSingleLine(true);
    title.setAutoSizeTextTypeUniformWithConfiguration(
      11,
      19,
      1,
      android.util.TypedValue.COMPLEX_UNIT_SP
    );
    banner.setGravity(android.view.Gravity.CENTER_VERTICAL);
    banner.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
    pair = new Button(this);
    pair.setText("Pair KICKR");
    pair.setAllCaps(false);
    pair.setTextColor(0xffffffff);
    android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
    bg.setColor(0xff103b35);
    bg.setCornerRadius(dp(14));
    pair.setBackground(bg);
    pair.setOnClickListener(v -> {
      if (ready) {
        disconnect();
        return;
      }
      if (scanner != null || g != null) {
        close("Pairing cancelled.");
        return;
      }
      pair.setText("Checking Bluetooth…");
      connect();
    });
    LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(44));
    lp.leftMargin = dp(5);
    pair.setPadding(dp(12), 0, dp(12), 0);
    pair.setTextSize(13);
    pair.setMaxWidth(dp(165));
    banner.addView(pair, lp);
    root.addView(banner, -1, -2);
    root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
    setContentView(root);
    root.requestApplyInsets();
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
  }

  @JavascriptInterface
  public void riding(boolean ride) {
    h.post(() -> banner.setVisibility(ride ? View.GONE : View.VISIBLE));
  }

  void failed(String reason) {
    pair.setText("Retry pairing");
    msg(reason);
  }

  Handler h = new Handler(Looper.getMainLooper());
  BluetoothLeScanner scanner;
  BluetoothGatt g;
  BluetoothGattCharacteristic data, cp;
  int pending = -1,
    desired = -1,
    sent = -1,
    seq = 0;
  boolean active, ready, ending, writeDone, accepted;
  long previousPacket;
  double period;
  long sample, heartbeat;
  boolean foreground;
  Runnable watchdog = new Runnable() {
    public void run() {
      long now = SystemClock.elapsedRealtime();
      if ((active || pending != -1) && !ending && (now - heartbeat > 3500 || now - sample > 5000)) {
        release();
        js("pauseRide()");
        msg("Ride paused. Trainer reset requested.");
      }
      h.postDelayed(this, 500);
    }
  };

  static UUID id(String shortId) {
    return UUID.fromString("0000" + shortId + "-0000-1000-8000-00805f9b34fb");
  }

  void js(String s) {
    web.evaluateJavascript(s, null);
  }

  void msg(String s) {
    js("statusMsg(" + JSONObject.quote(s) + ")");
  }

  protected void onCreate(Bundle b) {
    super.onCreate(b);
    lanEnabled = checkSelfPermission("android.permission.INTERNET") == 0;
    h.post(watchdog);
    web = new WebView(this);
    mount();
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.setWebViewClient(
      new WebViewClient() {
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
          return true;
        }
      }
    );
    s.setMediaPlaybackRequiresUserGesture(false);
    web.setWebChromeClient(
      new WebChromeClient() {
        public boolean onShowFileChooser(
          WebView v,
          ValueCallback<android.net.Uri[]> result,
          FileChooserParams params
        ) {
          if (movie != null) movie.onReceiveValue(null);
          movie = result;
          startActivityForResult(
            new Intent(Intent.ACTION_OPEN_DOCUMENT)
              .addCategory(Intent.CATEGORY_OPENABLE)
              .setType(Arrays.asList(params.getAcceptTypes()).contains("video/*") ? "video/*" : "*/*"),
            6
          );
          return true;
        }
      }
    );
    web.addJavascriptInterface(this, "Bike");
    web.loadUrl("file:///android_asset/index.html");
  }

  @JavascriptInterface
  public void choose() {
    h.post(() ->
      startActivityForResult(
        new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),
        5
      )
    );
  }

  ValueCallback<android.net.Uri[]> movie;
  String exportData;

  @JavascriptInterface
  public void saveActivity(String xml) {
    boolean bundle = xml.startsWith("{\"format\":\"switchback-ride-2\",");
    boolean csv = xml.startsWith("seconds,distance_m,power_w,");
    if (xml.length() > 20000000 || !(bundle || csv || xml.startsWith("<?xml"))) {
      h.post(() -> msg("Activity export unavailable."));
      return;
    }
    h.post(() -> {
      exportData = xml;
      startActivityForResult(
        new Intent(Intent.ACTION_CREATE_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType("application/octet-stream")
          .putExtra(
            Intent.EXTRA_TITLE,
            "Switchback-" + System.currentTimeMillis() + (bundle ? ".ride.json" : csv ? ".csv" : ".tcx")
          ),
        7
      );
    });
  }

  protected void onActivityResult(int code, int result, Intent d) {
    super.onActivityResult(code, result, d);
    if (code == 6) {
      if (movie != null) movie.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, d));
      movie = null;
      return;
    }
    if (code == 7) {
      final String document = exportData;
      exportData = null;
      if (result == RESULT_OK && d != null && document != null) new Thread(() -> {
        try (OutputStream stream = getContentResolver().openOutputStream(d.getData(), "wt")) {
          stream.write(document.getBytes("UTF-8"));
          stream.flush();
          h.post(() -> msg("Activity saved."));
        } catch (Exception e) {
          h.post(() -> msg("Could not write activity."));
        }
      }).start();
      return;
    }
    if (code != 5 || result != RESULT_OK || d == null) return;
    new Thread(() -> {
      try (InputStream in = getContentResolver().openInputStream(d.getData())) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) != -1) {
          out.write(buf, 0, n);
          if (out.size() > 8000000) throw new IOException();
        }
        String xml = out.toString("UTF-8");
        h.post(() -> js("importGPX(" + JSONObject.quote(xml) + ")"));
      } catch (Exception e) {
        h.post(() -> msg("Choose a readable GPX under 8 MB."));
      }
    }).start();
  }

  @JavascriptInterface
  public void connect() {
    h.post(() -> {
      String[] p =
        Build.VERSION.SDK_INT >= 31
          ? new String[] { "android.permission.BLUETOOTH_SCAN", "android.permission.BLUETOOTH_CONNECT" }
          : new String[] { "android.permission.ACCESS_FINE_LOCATION" };
      for (String a : p)
        if (checkSelfPermission(a) != 0) {
          requestPermissions(p, 2);
          return;
        }
      scan();
    });
  }

  public void onRequestPermissionsResult(int c, String[] p, int[] result) {
    if (c == 9) {
      int which = pendingSensor;
      pendingSensor = -1;
      if (result.length == 0) return;
      for (int item : result)
        if (item != 0) {
          msg("Bluetooth permissions are required for sensors.");
          return;
        }
      sensors.toggle(which, true);
      return;
    }
    if (c == 3) {
      if (result.length == 0) {
        msg("Click permissions cancelled.");
        return;
      }
      for (int r : result)
        if (r != 0) {
          msg("Allow Bluetooth access for Click pairing in Android settings.");
          return;
        }
      clicks.pair();
      return;
    }
    if (c != 2) return;
    if (result.length == 0) {
      failed("Permission request cancelled.");
      return;
    }
    for (int r : result)
      if (r != 0) {
        failed("Allow Bluetooth access, then retry.");
        new AlertDialog.Builder(this)
          .setTitle("Permission needed")
          .setMessage(
            Build.VERSION.SDK_INT >= 31
              ? "Allow Nearby devices in Switchback permissions."
              : "Allow Location in Switchback permissions and enable location services."
          )
          .setPositiveButton("App settings", (d, i) ->
            startActivity(
              new Intent(
                android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                android.net.Uri.parse("package:" + getPackageName())
              )
            )
          )
          .setNegativeButton("Later", null)
          .show();
        return;
      }
    scan();
  }

  void scan() {
    if (g != null || scanner != null) return;
    BluetoothAdapter a = BluetoothAdapter.getDefaultAdapter();
    if (a == null || !a.isEnabled()) {
      failed("Turn on Bluetooth, then retry.");
      return;
    }
    scanner = a.getBluetoothLeScanner();
    if (scanner == null) {
      failed("Scanner unavailable.");
      return;
    }
    pair.setText("Scanning…   ·   Cancel");
    msg("Looking for KICKR CORE. Keep the trainer awake.");
    try {
      scanner.startScan(
        null,
        new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),
        scanCB
      );
    } catch (RuntimeException ex) {
      scanner = null;
      failed("Bluetooth scan unavailable. Check permissions.");
      return;
    }
    int token = ++seq;
    h.postDelayed(() -> {
      if (seq == token && scanner != null) close("No KICKR found. Wake it and retry.");
    }, 15000);
  }

  ScanCallback scanCB = new ScanCallback() {
    public void onScanFailed(int err) {
      if (scanner != null) close("Scan error " + err + ". Wait 30 seconds and retry.");
    }

    public void onScanResult(int t, ScanResult r) {
      if (scanner == null) return;
      String name = r.getScanRecord() == null ? null : r.getScanRecord().getDeviceName();
      if (name == null) name = r.getDevice().getName();
      if (name == null || !name.toUpperCase(Locale.ROOT).contains("KICKR")) return;
      scanner.stopScan(this);
      scanner = null;
      BluetoothDevice dev = r.getDevice();
      pair.setText("Pair KICKR");
      new AlertDialog.Builder(Ride.this)
        .setTitle("Connect to " + name + "?")
        .setMessage(dev.getAddress())
        .setNegativeButton("Cancel", (d, i) -> msg("Demo mode"))
        .setOnCancelListener(d -> msg("Demo mode"))
        .setPositiveButton("Connect", (d, i) -> {
          if (g != null) return;
          pair.setText("Connecting…   ·   Cancel");
          msg("Checking trainer services…");
          g = dev.connectGatt(Ride.this, false, cb, BluetoothDevice.TRANSPORT_LE);
          if (g == null) {
            close("Android could not open a Bluetooth connection.");
            return;
          }
          int token = ++seq;
          h.postDelayed(() -> {
            if (seq == token && !ready) close("Connection timed out.");
          }, 30000);
        })
        .show();
    }
  };

  void close(String reason) {
    ++seq;
    if (scanner != null) {
      scanner.stopScan(scanCB);
      scanner = null;
    }
    if (g != null) {
      g.disconnect();
      g.close();
      g = null;
    }
    active = ready = ending = false;
    pending = desired = sent = -1;
    sample = previousPacket = 0;
    period = 0;
    pair.setText("Pair KICKR");
    js("lost()");
    msg(reason);
  }

  void subscribe(BluetoothGattCharacteristic ch, boolean indicate) {
    BluetoothGattDescriptor d = ch.getDescriptor(id("2902"));
    if (d == null || !g.setCharacteristicNotification(ch, true)) {
      close("Missing FTMS notifications.");
      return;
    }
    d.setValue(indicate ? new byte[] { 2, 0 } : new byte[] { 1, 0 });
    if (!g.writeDescriptor(d)) close("Could not subscribe.");
  }

  BluetoothGattCallback cb = new BluetoothGattCallback() {
    public void onConnectionStateChange(BluetoothGatt b, int s, int state) {
      h.post(() -> {
        if (b != g) return;
        if (s != 0 || state == 0) close("Bluetooth disconnected (" + s + "). Resistance unknown.");
        else if (state == 2) {
          pair.setText("Discovering services…   ·   Cancel");
          if (!b.discoverServices()) close("Could not start service discovery.");
        }
      });
    }

    public void onServicesDiscovered(BluetoothGatt b, int s) {
      h.post(() -> {
        if (b != g) return;
        if (s != 0) {
          close("Discovery error " + s + ". Retry pairing.");
          return;
        }
        pair.setText("Enabling live data…   ·   Cancel");
        BluetoothGattService f = g.getService(id("1826"));
        if (
          f == null ||
          (data = f.getCharacteristic(id("2ad2"))) == null ||
          (cp = f.getCharacteristic(id("2ad9"))) == null
        ) {
          close("FTMS bike data or control missing.");
          return;
        }
        subscribe(data, false);
      });
    }

    public void onDescriptorWrite(BluetoothGatt b, BluetoothGattDescriptor d, int s) {
      h.post(() -> {
        if (b != g) return;
        if (s != 0) {
          close("Subscription refused (" + s + ").");
          return;
        }
        if (d.getCharacteristic() == data) subscribe(cp, true);
        else {
          ready = true;
          pair.setText("Connected   ·   Disconnect");
          js("paired()");
        }
      });
    }

    public void onCharacteristicChanged(BluetoothGatt b, BluetoothGattCharacteristic c) {
      byte[] v = c.getValue().clone();
      h.post(() -> {
        if (b != g) return;
        if (c == data) {
          int watts = Frames.power(v);
          if (watts >= 0) sample = SystemClock.elapsedRealtime();
          int rpm = Frames.rpm(v);
          if (ready && watts >= 0) pair.setText(
            watts + " W · " + (rpm < 0 ? "–" : String.valueOf(rpm)) + " rpm\nDisconnect"
          );
          long now = SystemClock.elapsedRealtime();
          if (previousPacket > 0 && now > previousPacket) {
            long dt = now - previousPacket;
            period = period == 0 || dt > 3000 ? dt : period * .75 + dt * .25;
          }
          previousPacket = now;
          js("reading(" + watts + "," + rpm + "," + (period > 0 ? 1000.0 / period : 0) + ")");
          return;
        }
        if (v.length < 3 || v[0] != (byte) 128 || v[1] != pending) return;
        if (v[2] != 1) {
          close("Trainer rejected " + command(pending) + " (code " + v[2] + "). Resistance unknown.");
          return;
        }
        accepted = true;
        advance();
      });
    }

    public void onCharacteristicWrite(BluetoothGatt b, BluetoothGattCharacteristic c, int status) {
      h.post(() -> {
        if (b != g || c != cp || pending < 0) return;
        if (status != 0) {
          close("Bluetooth error " + status + " during " + command(pending) + ". Resistance unknown.");
          return;
        }
        writeDone = true;
        advance();
      });
    }
  };

  String command(int op) {
    return op == 0
      ? "control request"
      : op == 1
        ? "reset"
        : op == 7
          ? "start"
          : op == 17
            ? "simulation grade"
            : "target " + sent + " W";
  }

  // The Android write callback and the FTMS indication can arrive in either order.
  void advance() {
    if (!writeDone || !accepted || pending < 0) return;
    int op = pending;
    pending = -1;
    ++seq;
    if (op == 1) {
      active = ending = false;
      sent = -1;
      msg("Trainer reset confirmed");
      return;
    }
    if (op == 0) active = true;
    if (op == 5 || op == 17) js("confirmed(" + sent + ")");
    if (ending) send(1);
    else if (op == 0) send(7);
    else pump();
  }

  void send(int op) {
    pending = op;
    int token = ++seq;
    writeDone = accepted = false;
    if (op == 5 || op == 17) sent = desired;
    cp.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
    cp.setValue(Frames.control(op, sent));
    attempt(token, 0);
    h.postDelayed(() -> {
      if (seq == token) close("No acknowledgement for " + command(op) + ". Resistance unknown.");
    }, 4000);
  }

  void attempt(int token, int retry) {
    if (token != seq || g == null) return;
    if (ending && pending != 1) {
      if (active) send(1);
      else {
        pending = -1;
        ++seq;
        ending = false;
      }
      return;
    }
    // Only retry a write that Android never queued. Never replay a submitted command.
    if (g.writeCharacteristic(cp)) return;
    if (retry < 2) h.postDelayed(() -> attempt(token, retry + 1), 150);
    else close("Could not queue " + command(pending) + ". Resistance unknown.");
  }

  void pump() {
    if (active && !ending && pending == -1 && sent != desired) send(desired >= 1000 ? 17 : 5);
  }

  @JavascriptInterface
  public void target(int watts) {
    setLoad(Math.max(50, Math.min(watts, 300)));
  }

  @JavascriptInterface
  public void slope(int hundredths) {
    setLoad(2000 + Math.max(-600, Math.min(800, hundredths)));
  }

  void setLoad(int request) {
    h.post(() -> {
      if (!foreground || !ready || ending) return;
      heartbeat = SystemClock.elapsedRealtime();
      if (sample == 0 || SystemClock.elapsedRealtime() - sample > 5000) {
        release();
        js("pauseRide()");
        msg("Pedal to get fresh power data.");
        return;
      }
      desired = request;
      if (!active && pending == -1) send(0);
      else pump();
    });
  }

  void release() {
    if (ready && !ending && (active || pending != -1)) {
      ending = true;
      if (pending == -1) send(1);
    }
  }

  @JavascriptInterface
  public void resetTrainer() {
    h.post(() -> release());
  }

  @JavascriptInterface
  public void awake(boolean on) {
    h.post(() -> web.setKeepScreenOn(on));
  }

  @JavascriptInterface
  public void disconnect() {
    h.post(() -> {
      if (active || pending != -1) release();
      else close("Demo mode");
    });
  }

  protected void onResume() {
    super.onResume();
    foreground = true;
  }

  protected void onPause() {
    foreground = false;
    if (lanReceiving) {
      lanReceiving = false;
      wifi.stop();
      js("lanStatus('Disconnected while in background')");
    }
    release();
    js("pauseRide()");
    super.onPause();
  }

  public void onBackPressed() {
    js("back()");
  }

  @JavascriptInterface
  public void minimize() {
    h.post(() -> moveTaskToBack(true));
  }

  protected void onDestroy() {
    lanReceiving = false;
    wifi.stop();
    sensors.dispose();
    clicks.dispose();
    h.removeCallbacks(watchdog);
    close("Closed");
    super.onDestroy();
  }
}

class Frames {

  // FTMS indoor bike simulation: zero wind, signed grade (0.01%), Crr .005, Cw .40.
  static byte[] control(int op, int target) {
    if (op == 17) {
      int grade = target - 2000;
      return new byte[] { 17, 0, 0, (byte) grade, (byte) (grade >> 8), 50, 40 };
    }
    if (op == 5) return new byte[] { 5, (byte) target, (byte) (target >> 8) };
    return new byte[] { (byte) op };
  }

  static int word(byte[] v, int i) {
    return (v[i] & 255) | ((v[i + 1] & 255) << 8);
  }

  static int rpm(byte[] v) {
    if (v.length < 2) return -1;
    int f = word(v, 0),
      i = 2 + ((f & 1) == 0 ? 2 : 0) + ((f & 2) > 0 ? 2 : 0);
    return (f & 4) > 0 && v.length >= i + 2 ? word(v, i) / 2 : -1;
  }

  static int power(byte[] v) {
    if (v.length < 2) return -1;
    int f = word(v, 0),
      i = 2 + ((f & 1) == 0 ? 2 : 0);
    for (int m = 2; m <= 32; m *= 2) if ((f & m) > 0) i += m == 16 ? 3 : 2;
    return (f & 64) > 0 && v.length >= i + 2 ? Math.max(0, (short) word(v, i)) : -1;
  }
}
