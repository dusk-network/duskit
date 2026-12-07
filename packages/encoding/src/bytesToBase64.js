const CHUNK_SIZE = 0x8000;

/** @type {import("..").bytesToBase64} */
function bytesToBase64(bytes) {
  let binary = "";

  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE));
  }

  return btoa(binary);
}

export default bytesToBase64;
