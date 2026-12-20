package local.switchback.ride;

class TestFrames {

  static byte[] buttonFrame(int pressed) {
    int bits = 0xffff ^ pressed;
    return new byte[] {
      35,
      8,
      (byte) ((bits & 127) | 128),
      (byte) (((bits >> 7) & 127) | 128),
      (byte) (bits >> 14),
    };
  }

  static void check(int actual, int expected) {
    if (actual != expected) throw new AssertionError(actual + " != " + expected);
  }

  static void clickTest() {
    check(ClickInput.side(new byte[] { 11 }), 0);
    check(ClickInput.side(new byte[] { 10 }), 1);
    check(ClickInput.side(new byte[] { 8 }), -1);
    check(ClickInput.side(null), -1);
    check(ClickInput.buttons(new byte[] { 35, 8, -1, -1, -1, -1, -1 }), -1);
    check(ClickInput.buttons(new byte[] { 25, 8, 0 }), -1);
    check(ClickInput.buttons(new byte[] { 35, 8, -1, -1, -1, -1, 15 }), 0);
    check(ClickInput.buttons(new byte[] { 35, 8, -1, -33, -1, -1, 15 }), 512);
    int[] raw = { 1, 2, 4, 8, 16, 32, 64, 128, 256, 4096 };
    ClickInput l = new ClickInput(),
      r = new ClickInput();
    for (int i = 0; i < raw.length; i++) {
      int m = ClickInput.buttons(buttonFrame(raw[i]));
      check(m, 1 << i);
      check(l.accept(0, m) + r.accept(1, m), 1 << i);
      for (int j = 0; j < 12; j++) check(l.accept(0, m) + r.accept(1, m), 0);
      check(l.accept(0, 0) + r.accept(1, 0), 0);
    }
    // Overlapping shifters, followed by the relayed +, then staggered releases.
    check(r.accept(1, 512), 512);
    check(l.accept(0, 256), 256);
    check(l.accept(0, 768), 0);
    check(l.accept(0, 512), 0);
    check(r.accept(1, 0), 0);
    check(l.accept(0, 0), 0);
    check(l.accept(0, 1), 1);
    check(l.accept(0, 3), 2);
    check(l.accept(0, 1), 0);
    check(l.accept(0, -1), 0);
    check(l.accept(0, 1), 0);
    l.clear();
    check(l.accept(0, 1), 1);
    System.out.println("Click V2 frame and relay tests passed");
  }

  public static void main(String[] args) throws Exception {
    TestDirect.test();
    if (
      !java.util.Arrays.equals(Frames.control(17, 1700), new byte[] { 17, 0, 0, -44, -2, 50, 40 })
    ) throw new AssertionError();
    if (
      !java.util.Arrays.equals(Frames.control(17, 2800), new byte[] { 17, 0, 0, 32, 3, 50, 40 })
    ) throw new AssertionError();
    if (
      !java.util.Arrays.equals(Frames.control(5, 300), new byte[] { 5, 44, 1 })
    ) throw new AssertionError();
    byte[] core = { 0x44, 0, 0, 0, 0, 0, 0, 0 };
    if (Frames.power(core) != 0 || Frames.rpm(core) != 0) throw new AssertionError();
    byte[] normal = { 68, 0, 0, 0, (byte) 180, 0, (byte) 245, 0 };
    byte[] full = { 127, 0, 1, 2, (byte) 160, 0, 4, 5, 6, 7, 8, 9, 10, 44, 1 };
    if (
      Frames.power(normal) != 245 ||
      Frames.rpm(normal) != 90 ||
      Frames.power(full) != 300 ||
      Frames.rpm(full) != 80
    ) throw new AssertionError();
    for (int i = 0; i < full.length; i++) if (
      Frames.power(java.util.Arrays.copyOf(full, i)) != -1
    ) throw new AssertionError();
    SensorFrames sensor = new SensorFrames();
    check(sensor.value(0, new byte[] { 0, 97 }), 97);
    check(sensor.value(0, new byte[] { 1, (byte) 160, 0 }), 160);
    check(sensor.value(0, new byte[] { 1, 20 }), -1);
    check(sensor.value(0, new byte[] { 4, 60 }), -1);
    check(sensor.value(1, new byte[] { 2, -1, -1, 0, -2 }), -1);
    check(sensor.value(1, new byte[] { 2, 0, 0, 0, 2 }), 60);
    check(sensor.value(1, new byte[] { 2, 0, 0, 0, 2 }), -1);
    check(sensor.value(1, new byte[] { 3, 0, 0, 0, 0, 0, 0, 2, 0, 0, 3 }), -1);
    check(sensor.value(1, new byte[] { 3, 0, 0, 0, 0, 0, 0, 3, 0, 0, 5 }), 120);
    check(sensor.value(2, new byte[] { 0, 0, 44, 1 }), 300);
    check(sensor.value(2, new byte[] { 0, 0, -1, -1 }), 0);
    for (int i = 0; i < 3; i++) for (int len = 0; len < 14; len++) sensor.value(i, new byte[len]);
    System.out.println("Heart rate, cadence rollover and external power checks passed");
    clickTest();
    System.out.println("FTMS frame tests passed");
  }
}
