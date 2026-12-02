import { iOS, Android, type HybridObject } from "nitro-core";
import type { ViewController } from "nitro-ui-renderer/hybrids";
import type { ListenerSubscription } from "nitro-ui-renderer";
export * from "#nitro/ReaderPresentation";
@iOS({ language: "swift", implementation: { className: "HybridReaderPresentation" } })
@Android({ language: "kotlin", implementation: { className: "HybridReaderPresentation" } })
export declare class ReaderPresentation extends HybridObject {
  public constructor();
  present(
    presenter: ViewController,
    controller: ViewController,
    mode: string,
    onDismiss: () => void,
  ): ListenerSubscription;
}
