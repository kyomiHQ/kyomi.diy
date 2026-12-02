import { iOS, Android, type HybridObject } from "nitro-core";
export * from "#nitro/LegacyStorage";
export interface LegacyEntry {
  key: string;
  value: string;
}
@iOS({ language: "swift", implementation: { className: "HybridLegacyStorage" } })
@Android({ language: "kotlin", implementation: { className: "HybridLegacyStorage" } })
export declare class LegacyStorage extends HybridObject {
  public constructor();
  readLegacyStorage(id: string): LegacyEntry[];
}
