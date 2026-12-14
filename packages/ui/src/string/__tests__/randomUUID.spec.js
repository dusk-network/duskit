/** @vitest-environment node */
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import nodeCrypto, { randomUUID as nodeRandomUUID } from "crypto";

/*
 * Need to set it this way for Node 20, otherwise
 * it fails saying that it can't assign to `crypto`
 * which only has a getter.
 */
Object.defineProperty(global, "crypto", {
  configurable: true,
  get() {
    return nodeCrypto;
  },
});

describe("randomUUID", () => {
  const originalCrypto = global.crypto;
  const uuidRE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  afterEach(() => {
    vi.resetModules();
  });

  describe("with crypto API", () => {
    if (!originalCrypto) {
      Object.defineProperty(global, "crypto", {
        value: { randomUUID: nodeRandomUUID },
        writable: false,
      });

      afterAll(() => {
        global.crypto = originalCrypto;
      });
    }

    it("should generate a v4 random UUID using the native crypto API if present", async () => {
      const { randomUUID } = await import("../index.js");
      const uuid = randomUUID();

      expect(uuid.length).toBe(36);
    });
  });

  describe("without crypto API", () => {
    it("should be able to generate a v4 random UUID without the crypto API", async () => {
      const cryptoSpy = originalCrypto
        ? vi
            .spyOn(global, "crypto", "get")
            //@ts-ignore
            .mockReturnValue(undefined)
        : null;

      const { randomUUID } = await import("../index.js");
      const generated = new Set();

      for (let i = 0; i < 100; i++) {
        const uuid = randomUUID();

        expect(uuidRE.test(uuid)).toBe(true);

        generated.add(uuid);
      }

      expect(generated.size).toBe(100);

      cryptoSpy?.mockRestore();
    });

    it("should be able to generate a v4 random UUID if the crypto API is present, but its `randomUUID` function doesn't", async () => {
      let originalRandomUUID;

      if (originalCrypto) {
        originalRandomUUID = global.crypto.randomUUID;
        Object.defineProperty(global.crypto, "randomUUID", {
          value: undefined,
        });
      }

      const { randomUUID } = await import("../index.js");
      const generated = new Set();

      for (let i = 0; i < 100; i++) {
        const uuid = randomUUID();

        expect(uuidRE.test(uuid)).toBe(true);

        generated.add(uuid);
      }

      expect(generated.size).toBe(100);

      if (originalRandomUUID) {
        Object.defineProperty(global.crypto, "randomUUID", {
          value: originalRandomUUID,
        });
      }
    });
  });
});
