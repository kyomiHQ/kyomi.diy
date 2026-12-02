// Binding pattern: https://nitro-ui.com/docs/native-modules (NitroUI 0.2.1).
// Existing auth consumer: src/lib/auth.ts. Credentials remain protected native storage.
import { Android, iOS, type HybridObject } from "nitro-core";
export * from "#nitro/PagesPlatform";

@iOS({ language: "swift", implementation: { className: "HybridPagesPlatform" } })
@Android({ language: "kotlin", implementation: { className: "HybridPagesPlatform" } })
export declare class PagesPlatform extends HybridObject {
  public constructor();
  getCredential(key: string): string | undefined;
  setCredential(key: string, value: string): void;
  removeCredential(key: string): void;
  randomUUID(): string;
}
