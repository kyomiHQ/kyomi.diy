// Context-preserving portal follows stock List.tsx; native owner configures independent root dimensions.
import { useContext, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import {
  RendererContext,
  ViewControllerContext,
  useRootContext,
  getViewLayoutNode,
  processColor,
} from "nitro-ui-renderer";
import { ViewController } from "nitro-ui-renderer/hybrids";
import { ReaderPresentation } from "@pages/mobile-platform";
const presentation = new ReaderPresentation();
export function ReaderModal({
  visible,
  mode,
  background,
  onClose,
  children,
}: {
  visible: boolean;
  mode: "image" | "footnote";
  background: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const renderer = useContext(RendererContext),
    parent = useRootContext(),
    close = useRef(onClose);
  close.current = onClose;
  const controller = useMemo(() => new ViewController(), []),
    container = useMemo(() => ({ rootView: controller.view }), [controller]);
  if (!renderer) throw new Error("Reader presentation requires the owning Nitro renderer");
  useLayoutEffect(() => {
    controller.view.setBackgroundColor(processColor(background));
  }, [controller, background]);
  useLayoutEffect(() => {
    if (!visible) return;
    const constrain = () => {
      let frame = controller.view.getFrame();
      if (frame.width <= 0 || frame.height <= 0) frame = parent.view.getFrame();
      const node = getViewLayoutNode(controller.view);
      nitroLayout.NLSetWidth(node, frame.width, nitroLayout.NLPoint);
      nitroLayout.NLSetHeight(node, frame.height, nitroLayout.NLPoint);
      renderer.requestLayout();
    };
    constrain();
    const size = controller.addOnSizeChangedListener(constrain);
    const modal = presentation.present(parent, controller, mode, () => close.current());
    return () => {
      size.remove();
      modal.remove();
    };
  }, [visible, parent, controller, mode, renderer]);
  return visible
    ? renderer.createPortal(
        <ViewControllerContext.Provider value={controller}>
          {children}
        </ViewControllerContext.Provider>,
        container,
        mode,
      )
    : null;
}
