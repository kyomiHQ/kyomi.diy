// Root integration candidate; invoke synchronously before returning the first AppStorage facade.
// Keep control separate from all six user-data stores so clearAll() cannot re-import legacy data.
export type Entry = { key: string; value: string };
export interface StringStorage {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
}
export function migrateLegacyStrings(
  id: string,
  destination: StringStorage,
  control: StringStorage,
  read: (id: string) => Entry[],
): void {
  const marker = `raw-rn-mmkv-v1:${id}`;
  if (control.getString(marker) === "complete") return;
  const entries = read(id); // Any read/integrity/type failure aborts before writing a completion marker.
  for (const { key, value } of entries) destination.set(key, value);
  for (const { key, value } of entries)
    if (destination.getString(key) !== value)
      throw new Error(`MMKV upgrade read-back failed for ${id}`);
  control.set(marker, "complete"); // Only after all copies have returned successfully and read back exactly.
}
