package local.switchback.ride;

import java.io.*;
import java.util.Arrays;

class TestDirect {

  static int parse(byte[] packet) throws IOException {
    return DirectPower.read(new DataInputStream(new ByteArrayInputStream(packet)));
  }

  static void check(boolean ok) {
    if (!ok) throw new AssertionError();
  }

  static void test() throws Exception {
    check(DirectPower.address("192.168.0.5").isSiteLocalAddress());
    for (String bad : new String[] {
      "127.0.0.1",
      "1.1.1.1",
      "localhost",
      "192.168.1.900",
      "10.0.1.255",
      "::1",
      "not-a-host",
    }) {
      try {
        DirectPower.address(bad);
        throw new AssertionError(bad);
      } catch (IOException expected) {}
    }
    byte[] request = DirectPower.subscribe();
    check(request.length == 23 && request[22] == 1 && request[8] == 42 && request[9] == 99);
    byte[] resp = Arrays.copyOf(request, 22);
    resp[5] = 16;
    check(parse(resp) == -1);
    byte[] power = Arrays.copyOf(resp, 26);
    power[1] = 6;
    power[5] = 20;
    power[24] = 44;
    power[25] = 1;
    check(parse(power) == 300);
    for (int i = 0; i < power.length; i++) {
      try {
        parse(Arrays.copyOf(power, i));
        throw new AssertionError();
      } catch (IOException expected) {}
    }
    power[9] = 2;
    check(parse(power) == -1);
    power[4] = 10;
    try {
      parse(power);
      throw new AssertionError();
    } catch (IOException expected) {}
    System.out.println("DIRCON local endpoint, subscription, power and malformed packet checks passed");
  }
}
