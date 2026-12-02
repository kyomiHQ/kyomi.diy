import { Android, iOS, type HybridObject } from "nitro-core";
import type { ListenerSubscription } from "nitro-ui-renderer";
export * from "#nitro/AppLinks";
@iOS({ language: "swift", implementation: { className: "HybridAppLinks" } })
@Android({ language: "kotlin", implementation: { className: "HybridAppLinks" } })
export declare class AppLinks extends HybridObject {
  public constructor();
  /** Cold-start URL consumed once; warm links queue separately until a listener attaches. */
  getInitialURL(): string | undefined;
  addURLListener(callback: (url: string) => void): ListenerSubscription;
}
