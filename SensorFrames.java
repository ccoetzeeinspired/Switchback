package local.switchback.ride;

final class SensorFrames {

  int previous = -1,
    ticks;

  int value(int kind, byte[] v) {
    if (v == null || v.length < 2) return -1;
    if (kind == 0) {
      if ((v[0] & 6) == 4) return -1; // contact supported but not detected
      int rate = (v[0] & 1) == 0 ? v[1] & 255 : v.length >= 3 ? Frames.word(v, 1) : -1;
      return rate > 0 && rate < 256 ? rate : -1;
    }
    if (kind == 2) return v.length >= 4 ? Math.max(0, (short) Frames.word(v, 2)) : -1;
    if (kind != 1 || (v[0] & 2) == 0) return -1;
    int i = (v[0] & 1) == 0 ? 1 : 7;
    if (v.length < i + 4) return -1;
    int rev = Frames.word(v, i),
      t = Frames.word(v, i + 2);
    int dr = (rev - previous) & 65535,
      delta = (t - ticks) & 65535;
    boolean first = previous < 0;
    previous = rev;
    ticks = t;
    if (first || dr == 0 || delta == 0 || dr > 40) return -1;
    int rpm = Math.round((61440f * dr) / delta);
    return rpm <= 250 ? rpm : -1;
  }
}
