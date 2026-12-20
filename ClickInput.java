package local.switchback.ride;

// Independent of Android so button state can be tested using the desktop JVM.
final class ClickInput {

  static final int LEFT = 0x0b,
    RIGHT = 0x0a;
  static final String[] LABELS = { "Left", "Up", "Right", "Down", "A", "B", "Y", "Z", "Minus", "Plus" };
  private int held = 0;

  static int side(byte[] manufacturer) {
    if (manufacturer == null || manufacturer.length < 1) return -1;
    int type = manufacturer[0] & 255;
    return type == LEFT ? 0 : type == RIGHT ? 1 : -1;
  }

  static int buttons(byte[] frame) {
    // Button message, protobuf field 1 (active-low unsigned varint).
    if (frame == null || frame.length < 3 || frame[0] != 0x23 || frame[1] != 8) return -1;
    int raw = 0;
    for (int i = 0; i < 5 && i + 2 < frame.length; i++) {
      int part = frame[i + 2] & 255;
      if (i == 4 && part > 15) return -1;
      raw |= (part & 127) << (7 * i);
      if (part < 128) {
        int down = ~raw;
        return (down & 255) | ((down & 0x300) != 0 ? 256 : 0) | ((down & 0x3000) != 0 ? 512 : 0);
      }
    }
    return -1;
  }

  // The left half also reports right-hand presses about 40ms later.
  // Each side owns its own physical buttons, regardless of packet arrival order.
  int accept(int side, int mask) {
    if (mask < 0 || side < 0 || side > 1) return 0;
    int owned = mask & (side == 0 ? 0x10f : 0x2f0);
    int presses = owned & ~held;
    held = owned;
    return presses;
  }

  void clear() {
    held = 0;
  }
}
