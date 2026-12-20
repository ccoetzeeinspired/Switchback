package local.switchback.ride;

class TestFrames {

  public static void main(String[] args) {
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
    System.out.println("FTMS frame tests passed");
  }
}
