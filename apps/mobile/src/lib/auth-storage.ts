// Upgrade reader for @better-auth/expo 1.7.26 src/client-storage.ts chunk markers.
// Upstream: https://github.com/better-auth/better-auth/tree/v1.7.26/packages/expo/src
// The native Keychain/Keystore backend now atomically stores the complete value.
export type CredentialStorage = {
  getCredential(key: string): string | undefined;
  setCredential(key: string, value: string): void;
  removeCredential(key: string): void;
};
const CHUNK_MARKER = "\u0001ba-chunks:";
type Marker = { count: number; slot: 0 | 1 | null; fallbackCount: number | null };
function chunkCount(value: string | undefined): number | null {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 100 ? number : null;
}
function parseMarker(value: string): Marker | null {
  const parts = value.slice(CHUNK_MARKER.length).split(":");
  if (parts.length > 3) return null;
  const [countValue, slotValue, fallbackValue] = parts;
  const count = chunkCount(countValue);
  if (count === null) return null;
  if (slotValue === undefined) return { count, slot: null, fallbackCount: null };
  if (slotValue !== "0" && slotValue !== "1") return null;
  const fallbackCount = chunkCount(fallbackValue);
  if (fallbackValue !== undefined && fallbackCount === null) return null;
  return { count, slot: slotValue === "0" ? 0 : 1, fallbackCount };
}
function chunkKey(key: string, slot: Marker["slot"], index: number): string {
  return slot === null ? `${key}.${index}` : `${key}.${slot}.${index}`;
}
export function createCredentialStorage(native: CredentialStorage) {
  function readChunks(key: string, slot: Marker["slot"], count: number): string | null {
    let result = "";
    for (let index = 0; index < count; index += 1) {
      const chunk = native.getCredential(chunkKey(key, slot, index));
      if (!chunk) return null;
      result += chunk;
    }
    return result;
  }
  return {
    getItem(key: string): string | null {
      const value = native.getCredential(key);
      if (!value?.startsWith(CHUNK_MARKER)) return value ?? null;
      const marker = parseMarker(value);
      if (!marker) return null;
      const current = readChunks(key, marker.slot, marker.count);
      if (current !== null || marker.slot === null || marker.fallbackCount === null) return current;
      return readChunks(key, marker.slot === 0 ? 1 : 0, marker.fallbackCount);
    },
    setItem(key: string, value: string): void {
      const previous = native.getCredential(key);
      const marker = previous?.startsWith(CHUNK_MARKER) ? parseMarker(previous) : null;
      native.setCredential(key, value);
      // Commit the new complete value before removing the previous recoverable chunks.
      if (marker) {
        for (let index = 0; index < marker.count; index += 1)
          native.removeCredential(chunkKey(key, marker.slot, index));
        if (marker.slot !== null && marker.fallbackCount !== null) {
          for (let index = 0; index < marker.fallbackCount; index += 1)
            native.removeCredential(chunkKey(key, marker.slot === 0 ? 1 : 0, index));
        }
      }
    },
  };
}
