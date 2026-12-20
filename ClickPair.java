package local.switchback.ride;

import android.bluetooth.*;
import android.bluetooth.le.*;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.json.JSONObject;

// Controller operations have their own queues. No controller writes to the trainer.
final class ClickPair {

  private final Ride host;
  private final Half[] halves;
  private BluetoothLeScanner scanner;
  private ScanCallback callback;
  private boolean enabled;
  private boolean disposed;

  ClickPair(Ride host) {
    this.host = host;
    halves = new Half[] { new Half(0), new Half(1) };
  }

  static UUID key(int n) {
    return UUID.fromString("0000000" + n + "-19ca-4651-86e5-fa29dcdd09d1");
  }

  private void emit(String code) {
    if (!disposed) host.js(code);
  }

  private void stopScan() {
    if (scanner != null) {
      try {
        scanner.stopScan(callback);
      } catch (RuntimeException ignored) {}
    }
    callback = null;
    scanner = null;
  }

  void stop() {
    enabled = false;
    stopScan();
    for (Half h : halves) h.drop("Offline", false);
    emit("clickScan(false)");
  }

  void dispose() {
    disposed = true;
    stop();
  }

  void start() {
    if (disposed || scanner != null) return;
    enabled = true;
    for (Half h : halves) h.retry = true;
    search();
  }

  private void scanEnded(String message) {
    stopScan();
    for (Half h : halves) if (h.link == null && !h.blocked) h.state(message);
    emit("clickScan(false)");
  }

  private void search() {
    if (!enabled || scanner != null || disposed) return;
    if (halves[0].link != null && halves[1].link != null) return;
    try {
      BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
      if (adapter == null || !adapter.isEnabled()) {
        scanEnded("Bluetooth off");
        return;
      }
      scanner = adapter.getBluetoothLeScanner();
      if (scanner == null) {
        scanEnded("Scanner unavailable");
        return;
      }
      callback = new ScanCallback() {
        @Override
        public void onScanFailed(int error) {
          if (callback == this) scanEnded("Scan error " + error);
        }

        @Override
        public void onScanResult(int type, ScanResult r) {
          if (callback != this || r.getScanRecord() == null) return;
          int side = ClickInput.side(r.getScanRecord().getManufacturerSpecificData(0x094a));
          if (side < 0) return;
          String name = r.getScanRecord().getDeviceName();
          java.util.List<android.os.ParcelUuid> services = r.getScanRecord().getServiceUuids();
          boolean advertised =
            services != null && services.contains(new android.os.ParcelUuid(Ride.id("fc82")));
          if (!advertised && !"Zwift Click".equals(name)) return;
          Half h = halves[side];
          if (h.link != null || h.blocked) return;
          if (h.selected != null && !h.selected.equals(r.getDevice())) return;
          h.open(r.getDevice());
          if (halves[0].link != null && halves[1].link != null) scanEnded("Offline");
        }
      };
      for (Half h : halves) if (h.link == null && !h.blocked) h.state("Searching…");
      emit("clickScan(true)");
      final ScanCallback current = callback;
      scanner.startScan(
        null,
        new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),
        callback
      );
      host.h.postDelayed(() -> {
        if (current == callback) scanEnded("Not found");
      }, 30000);
    } catch (RuntimeException ex) {
      scanEnded("Scan unavailable");
    }
  }

  final class Half extends BluetoothGattCallback {

    final int side;
    final ClickInput keys = new ClickInput();
    BluetoothDevice selected;
    BluetoothGatt link;
    BluetoothGattCharacteristic input, reply, command;
    boolean ready, retry, blocked;
    int battery = -1;
    String firmware = "";

    Half(int side) {
      this.side = side;
    }

    void state(String status) {
      emit(
        "clickState(" +
          side +
          "," +
          JSONObject.quote(status) +
          "," +
          battery +
          "," +
          JSONObject.quote(firmware) +
          "," +
          ready +
          ")"
      );
    }

    void open(BluetoothDevice device) {
      selected = device;
      state("Connecting…");
      try {
        link = device.connectGatt(host, false, this, BluetoothDevice.TRANSPORT_LE);
        if (link == null) {
          drop("Could not connect", false);
          return;
        }
        BluetoothGatt token = link;
        host.h.postDelayed(() -> {
          if (link == token && !ready) drop("No response", false);
        }, 18000);
      } catch (RuntimeException e) {
        drop("Connection error", false);
      }
    }

    void drop(String message, boolean unexpected) {
      BluetoothGatt old = link;
      link = null;
      ready = false;
      keys.clear();
      battery = -1;
      firmware = "";
      if (old != null) {
        try {
          old.disconnect();
        } catch (RuntimeException ignored) {}
        try {
          old.close();
        } catch (RuntimeException ignored) {}
      }
      if (!enabled) {
        selected = null;
        blocked = false;
      } else blocked = true;
      state(message);
      if (unexpected && enabled && retry && host.foreground) {
        retry = false;
        host.h.postDelayed(() -> {
          if (enabled && link == null && blocked && !retry && host.foreground) {
            blocked = false;
            state("Searching…");
            search();
          }
        }, 2000);
      }
    }

    void onMain(BluetoothGatt g, Runnable task) {
      host.h.post(() -> {
        if (disposed || g != link || !enabled) return;
        try {
          task.run();
        } catch (RuntimeException e) {
          drop("Bluetooth error", false);
        }
      });
    }

    @Override
    public void onConnectionStateChange(BluetoothGatt g, int status, int connection) {
      onMain(g, () -> {
        if (status != 0 || connection == BluetoothProfile.STATE_DISCONNECTED) {
          drop("Disconnected", true);
          return;
        }
        if (connection == BluetoothProfile.STATE_CONNECTED) {
          state("Checking…");
          if (!g.discoverServices()) drop("Discovery failed", false);
        }
      });
    }

    BluetoothGattCharacteristic find(String service, String characteristic) {
      BluetoothGattService s = link.getService(Ride.id(service));
      return s == null ? null : s.getCharacteristic(Ride.id(characteristic));
    }

    @Override
    public void onServicesDiscovered(BluetoothGatt g, int status) {
      onMain(g, () -> {
        BluetoothGattService s = g.getService(Ride.id("fc82"));
        if (
          status != 0 ||
          s == null ||
          (input = s.getCharacteristic(key(2))) == null ||
          (command = s.getCharacteristic(key(3))) == null ||
          (reply = s.getCharacteristic(key(4))) == null
        ) {
          drop("Unsupported services", false);
          return;
        }
        BluetoothGattCharacteristic b = find("180f", "2a19");
        if (b == null || !g.readCharacteristic(b)) readFirmware();
      });
    }

    void readFirmware() {
      BluetoothGattCharacteristic c = find("180a", "2a26");
      if (c == null || !link.readCharacteristic(c)) subscribe(input, false);
    }

    @Override
    public void onCharacteristicRead(BluetoothGatt g, BluetoothGattCharacteristic c, int status) {
      byte[] value = c.getValue() == null ? new byte[0] : c.getValue().clone();
      onMain(g, () -> {
        if (c.getUuid().equals(Ride.id("2a19"))) {
          if (status == 0 && value.length > 0 && (value[0] & 255) <= 100) battery = value[0] & 255;
          readFirmware();
        } else if (c.getUuid().equals(Ride.id("2a26"))) {
          if (status == 0) firmware = new String(value, StandardCharsets.UTF_8).trim();
          subscribe(input, false);
        }
      });
    }

    void subscribe(BluetoothGattCharacteristic c, boolean indicate) {
      BluetoothGattDescriptor d = c.getDescriptor(Ride.id("2902"));
      if (d == null || !link.setCharacteristicNotification(c, true)) {
        drop("No notifications", false);
        return;
      }
      d.setValue(
        indicate
          ? BluetoothGattDescriptor.ENABLE_INDICATION_VALUE
          : BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
      );
      if (!link.writeDescriptor(d)) drop("Subscribe failed", false);
    }

    @Override
    public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int status) {
      onMain(g, () -> {
        if (status != 0) {
          drop("Subscribe error " + status, false);
          return;
        }
        if (d.getCharacteristic() == input) subscribe(reply, true);
        else if (d.getCharacteristic() == reply) {
          state("Starting…");
          command.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE);
          command.setValue("RideOn".getBytes(StandardCharsets.US_ASCII));
          if (!g.writeCharacteristic(command)) drop("Start failed", false);
        }
      });
    }

    @Override
    public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
      if (c.getValue() == null) return;
      byte[] data = c.getValue().clone();
      onMain(g, () -> {
        int mask = ClickInput.buttons(data);
        if (!ready) {
          if (
            mask < 0 &&
            (data.length < 6 || !new String(data, 0, 6, StandardCharsets.US_ASCII).equals("RideOn"))
          ) return;
          ready = true;
          state("Connected");
        }
        if (mask < 0) return;
        int pressed = keys.accept(side, mask);
        if (pressed != 0 && host.foreground) emit("clickPress(" + side + "," + pressed + ")");
      });
    }
  }

  void pair() {
    for (Half h : halves)
      if (h.link == null) {
        h.blocked = false;
        h.selected = null;
      }
    start();
  }
}
