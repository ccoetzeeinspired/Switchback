package local.switchback.ride;

import android.app.*;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.os.ParcelUuid;
import java.util.*;
import org.json.JSONObject;

// Optional, read-only GATT clients. Never share trainer control characteristics.
final class Sensors {

  final Ride host;
  static final String[] SERVICES = { "180d", "1816", "1818" },
    CHARS = { "2a37", "2a5b", "2a63" },
    LABELS = { "Heart rate", "Cadence", "Power" };
  final Client[] clients = new Client[3];
  BluetoothLeScanner scanner;
  ScanCallback scan;
  int index = -1;
  boolean disposed;
  AlertDialog picker;

  Sensors(Ride h) {
    host = h;
  }

  void notifyState(int i, String text, boolean active) {
    if (!disposed) host.js(
      "sensorState(" + i + "," + JSONObject.quote(LABELS[i] + " · " + text) + "," + active + ")"
    );
  }

  void endSearch() {
    if (scanner != null) {
      try {
        scanner.stopScan(scan);
      } catch (RuntimeException ignored) {}
      scanner = null;
    }
    scan = null;
    index = -1;
    if (picker != null) {
      picker.dismiss();
      picker = null;
    }
  }

  void close(int i, String text) {
    if (index == i) endSearch();
    Client c = clients[i];
    clients[i] = null;
    if (c != null && c.g != null) {
      try {
        c.g.disconnect();
      } catch (RuntimeException ignored) {}
      try {
        c.g.close();
      } catch (RuntimeException ignored) {}
    }
    notifyState(i, text, false);
  }

  void dispose() {
    disposed = true;
    endSearch();
    for (int i = 0; i < 3; i++) close(i, "Offline");
  }

  void toggle(int i, boolean on) {
    if (disposed || i < 0 || i >= 3) return;
    if (!on || clients[i] != null || index == i) {
      close(i, "Offline");
      return;
    }
    if (index >= 0) close(index, "Cancelled");
    index = i;
    try {
      BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
      if (
        adapter == null || !adapter.isEnabled() || (scanner = adapter.getBluetoothLeScanner()) == null
      ) {
        close(i, "Turn Bluetooth on");
        return;
      }
      notifyState(i, "Searching…", false);
      ArrayList<BluetoothDevice> devices = new ArrayList<>();
      android.widget.ArrayAdapter<String> list = new android.widget.ArrayAdapter<>(
        host,
        android.R.layout.simple_list_item_1
      );
      picker = new AlertDialog.Builder(host)
        .setTitle(LABELS[i] + " · searching…")
        .setAdapter(list, (dialog, k) -> {
          BluetoothDevice device = devices.get(k);
          endSearch();
          if (host.g != null && host.g.getDevice().equals(device)) {
            close(i, "Choose a separate sensor");
            return;
          }
          notifyState(i, "Connecting…", false);
          Client c = new Client(i);
          clients[i] = c;
          try {
            c.g = device.connectGatt(host, false, c, BluetoothDevice.TRANSPORT_LE);
          } catch (RuntimeException e) {
            close(i, "Connection failed");
            return;
          }
          host.h.postDelayed(() -> {
            if (clients[i] == c && !c.active) close(i, "Timed out");
          }, 18000);
        })
        .setNegativeButton("Cancel", (d, k) -> close(i, "Cancelled"))
        .setOnCancelListener(d -> close(i, "Cancelled"))
        .show();
      scan = new ScanCallback() {
        public void onScanFailed(int err) {
          if (scan == this) close(i, "Scan failed " + err);
        }

        public void onScanResult(int type, ScanResult r) {
          if (scan != this || devices.contains(r.getDevice())) return;
          String name = r.getScanRecord() == null ? null : r.getScanRecord().getDeviceName();
          String id = r.getDevice().getAddress();
          devices.add(r.getDevice());
          list.add((name == null ? LABELS[i] : name) + " · " + id.substring(id.length() - 5));
          picker.setTitle("Choose " + LABELS[i]);
        }
      };
      ScanCallback token = scan;
      scanner.startScan(
        Collections.singletonList(
          new ScanFilter.Builder().setServiceUuid(new ParcelUuid(Ride.id(SERVICES[i]))).build()
        ),
        new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),
        scan
      );
      host.h.postDelayed(() -> {
        if (scan == token) close(i, "Scan ended");
      }, 25000);
    } catch (RuntimeException ex) {
      close(i, "Bluetooth unavailable");
    }
  }

  final class Client extends BluetoothGattCallback {

    final int i;
    final SensorFrames frame = new SensorFrames();
    BluetoothGatt g;
    boolean active;

    Client(int index) {
      i = index;
    }

    void queue(Runnable task) {
      host.h.post(() -> {
        if (clients[i] != this || disposed) return;
        try {
          task.run();
        } catch (RuntimeException e) {
          close(i, "Bluetooth error");
        }
      });
    }

    public void onConnectionStateChange(BluetoothGatt b, int status, int state) {
      queue(() -> {
        if (status != 0 || state == BluetoothProfile.STATE_DISCONNECTED) close(i, "Disconnected");
        else if (state == BluetoothProfile.STATE_CONNECTED && !b.discoverServices()) close(
          i,
          "Discovery failed"
        );
      });
    }

    public void onServicesDiscovered(BluetoothGatt b, int status) {
      queue(() -> {
        BluetoothGattService service = b.getService(Ride.id(SERVICES[i]));
        BluetoothGattCharacteristic c =
          service == null ? null : service.getCharacteristic(Ride.id(CHARS[i]));
        BluetoothGattDescriptor d = c == null ? null : c.getDescriptor(Ride.id("2902"));
        if (status != 0 || d == null || !b.setCharacteristicNotification(c, true)) {
          close(i, "Measurement unavailable");
          return;
        }
        d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
        if (!b.writeDescriptor(d)) close(i, "Subscription failed");
      });
    }

    public void onDescriptorWrite(BluetoothGatt b, BluetoothGattDescriptor d, int status) {
      queue(() -> {
        if (status != 0) {
          close(i, "Subscription refused");
          return;
        }
        active = true;
        notifyState(i, "Connected", true);
      });
    }

    public void onCharacteristicChanged(BluetoothGatt b, BluetoothGattCharacteristic c) {
      if (c.getValue() == null || !c.getUuid().equals(Ride.id(CHARS[i]))) return;
      byte[] value = c.getValue().clone();
      queue(() -> {
        int v = frame.value(i, value);
        if (v >= 0) host.js("sensorValue(" + i + "," + v + ")");
      });
    }
  }
}
