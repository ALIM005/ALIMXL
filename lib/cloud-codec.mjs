// Compresses workbook data before it is sent to the cloud, and restores it on download.
// Stored shape: { format: "gzip-base64-v1", payload: "<base64 of gzip(JSON)>" }.
// Older files saved without compression are returned unchanged, so they keep opening.

export const CLOUD_FORMAT = "gzip-base64-v1";
/** Upper bound for the uncompressed JSON, so a damaged or hostile file cannot exhaust the browser's memory. */
export const MAX_UNPACKED_BYTES = 100_000_000;

export function isPackedCloudData(data) {
  return (
    !!data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    data.format === CLOUD_FORMAT &&
    typeof data.payload === "string"
  );
}

function bytesToBase64(bytes) {
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToBytes(text) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function collect(stream, limit) {
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel();
      throw new Error("This file is too large to open.");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

export async function packCloudData(data) {
  const raw = new TextEncoder().encode(JSON.stringify(data));
  if (raw.length > MAX_UNPACKED_BYTES) throw new Error("This file is too large for cloud save.");
  if (typeof CompressionStream === "undefined") {
    throw new Error("Your browser cannot compress files for cloud save. Please update your browser.");
  }
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"));
  const packed = await collect(stream, Number.POSITIVE_INFINITY);
  return { format: CLOUD_FORMAT, payload: bytesToBase64(packed) };
}

export async function unpackCloudData(data, maxBytes = MAX_UNPACKED_BYTES) {
  if (!isPackedCloudData(data)) return data;
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Your browser cannot open compressed cloud files. Please update your browser.");
  }
  let text;
  try {
    const stream = new Blob([base64ToBytes(data.payload)]).stream().pipeThrough(new DecompressionStream("gzip"));
    text = new TextDecoder().decode(await collect(stream, maxBytes));
  } catch (error) {
    if (error instanceof Error && error.message === "This file is too large to open.") throw error;
    throw new Error("The cloud copy could not be read. It may be damaged.");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("The cloud copy could not be read. It may be damaged.");
  }
}
