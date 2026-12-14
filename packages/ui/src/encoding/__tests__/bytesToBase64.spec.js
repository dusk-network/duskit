import { describe, expect, it } from "vitest";

import { base64ToBytes, bytesToBase64 } from "../index.js";

describe("bytesToBase64", () => {
  const source = Uint8Array.of(1, 1, 2, 3, 5, 8, 13, 21);

  it("should convert a Uint8Array to a base 64 string", () => {
    expect(bytesToBase64(source)).toBe("AQECAwUIDRU=");
  });

  it("should handle large Uint8Array inputs without overflowing the call stack", () => {
    const large = new Uint8Array(150_000);

    for (let i = 0; i < large.length; i += 1) {
      large[i] = i & 0xff;
    }

    expect(base64ToBytes(bytesToBase64(large))).toStrictEqual(large);
  });
});
