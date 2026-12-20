package local.switchback.ride;

import java.io.*;
import java.net.*;
import java.nio.ByteBuffer;
import java.util.UUID;

// Optional local DIRCON reader. No trainer control, discovery or outbound ride data.
final class DirectPower {

  static final UUID POWER = UUID.fromString("00002a63-0000-1000-8000-00805f9b34fb");

  interface Sink {
    void state(String text);
    void power(int w);
  }

  private final Sink sink;
  private volatile Socket socket;

  DirectPower(Sink output) {
    sink = output;
  }

  static InetAddress address(String ip) throws IOException {
    String[] parts = ip.trim().split("\\.", -1);
    if (parts.length != 4) throw new IOException("Enter the KICKR local IPv4 address.");
    byte[] addr = new byte[4];
    for (int j = 0; j < 4; j++) {
      if (!parts[j].matches("[0-9]{1,3}") || Integer.parseInt(parts[j]) > 255) throw new IOException(
        "Invalid local IP."
      );
      addr[j] = (byte) Integer.parseInt(parts[j]);
    }
    InetAddress host = InetAddress.getByAddress(addr);
    if (!host.isSiteLocalAddress() || (addr[3] & 255) == 255) throw new IOException(
      "Use a private LAN address."
    );
    return host;
  }

  static byte[] subscribe() {
    return ByteBuffer.allocate(23)
      .put(new byte[] { 1, 5, 1, 0, 0, 17 })
      .putLong(POWER.getMostSignificantBits())
      .putLong(POWER.getLeastSignificantBits())
      .put((byte) 1)
      .array();
  }

  static int read(DataInputStream stream) throws IOException {
    if (stream.readUnsignedByte() != 1) throw new IOException("Unknown protocol");
    int type = stream.readUnsignedByte();
    stream.readUnsignedByte();
    int status = stream.readUnsignedByte(),
      length = stream.readUnsignedShort();
    if (status != 0 || length < 16 || length > 1024) throw new IOException("Invalid trainer reply");
    byte[] payload = new byte[length];
    stream.readFully(payload);
    ByteBuffer body = ByteBuffer.wrap(payload);
    if (!POWER.equals(new UUID(body.getLong(), body.getLong()))) return -1;
    if (type != 6 || length < 20) return -1;
    int power = (short) ((payload[18] & 255) | ((payload[19] & 255) << 8));
    return power > 3000 ? -1 : Math.max(0, power);
  }

  synchronized void stop() {
    Socket old = socket;
    socket = null;
    if (old != null) try {
      old.close();
    } catch (IOException ignored) {}
  }

  synchronized void start(String ip, int port) {
    stop();
    final Socket connection = new Socket();
    socket = connection;
    new Thread(() -> {
      try (Socket s = connection) {
        if (port < 1024 || port > 65535) throw new IOException("Invalid port");
        InetAddress host = address(ip);
        s.connect(new InetSocketAddress(host, port), 5000);
        s.setSoTimeout(6000);
        s.getOutputStream().write(subscribe());
        DataInputStream data = new DataInputStream(s.getInputStream());
        while (socket == s) {
          int value = read(data);
          if (value >= 0 && socket == s) sink.power(value);
        }
      } catch (IOException | RuntimeException e) {
        if (socket == connection) {
          socket = null;
          sink.state("No power stream. Check trainer address and port.");
        }
      }
    }, "Local-power").start();
  }
}
