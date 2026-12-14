const CHUNK_SIZE = 0x8000;

/**
 * Converts a base64 string to a `Uint8Array`.
 */
export const base64ToBytes = (s: string): Uint8Array =>
  Uint8Array.from(atob(s), (c) => c.codePointAt(0) as number);

/**
 * Converts a base64 string to a UTF-8 string.
 */
export const base64ToUTF8 = (s: string): string =>
  new TextDecoder().decode(base64ToBytes(s));

/**
 * Converts a `Uint8Array` in a base64 string.
 */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";

  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE));
  }

  return btoa(binary);
}

/**
 * Converts a `Uint8Array` to a hexadecimal string.
 */
export function bytesToHexString(bytes: Uint8Array): string {
  if (!(bytes instanceof Uint8Array)) {
    throw new TypeError("Uint8Array expected");
  }

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/**
 * Converts a hexadecimal string to a `Uint8Array`.
 *
 * @example
 *
 * hexStringToBytes("ffae0253") // => Uint8Array(4) [ 255, 174, 2, 83 ]
 *
 * @throws {@link !TypeError | TypeError} If called with `null` or `undefined`
 * @throws {@link !TypeError | TypeError} If the source string has not an even length
 * @throws {@link !TypeError | TypeError} If the source string contains invalid characters
 */
export function hexStringToBytes(s: string): Uint8Array {
  s = String(s);

  if (s.length % 2 !== 0) {
    throw new TypeError("The source hex string must have an even length");
  }

  if (!/^[\da-f]*$/i.test(s)) {
    throw new TypeError("Invalid source hex string");
  }

  return Uint8Array.from(s.match(/../g) ?? [], (hexByte) =>
    parseInt(hexByte, 16),
  );
}

/**
 * Converts a UTF-8 string to a base64 string.
 */
export const utf8ToBase64 = (s: string): string =>
  bytesToBase64(new TextEncoder().encode(s));
