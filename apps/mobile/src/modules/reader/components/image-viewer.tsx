import { Platform } from "nitro-ui-core";
import { View, registerView, viewPropsSetters, useSafeAreaInsets } from "nitro-ui-renderer";
import { ReaderZoomView } from "@pages/mobile-platform";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import type { ReaderImage } from "@pages/reader/document";
import { readerImageProxyUrl } from "./reader-image";
import { RemoteImage } from "@ui/remote-image";
import { ReaderModal } from "./reader-modal";
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    ReaderZoomView: { view: ReaderZoomView; props: import("nitro-ui-renderer").SharedViewProps };
  }
}
const ZoomView = registerView("ReaderZoomView", () => new ReaderZoomView(), viewPropsSetters);
export type ImageViewerState = {
  readonly image: ReaderImage;
  readonly caption?: string | undefined;
};
export function ImageViewer({
  onClose,
  state,
}: {
  readonly onClose: () => void;
  readonly state: ImageViewerState | null;
}) {
  return (
    <ReaderModal visible={state !== null} mode="image" background="#000" onClose={onClose}>
      {state ? <ViewerContent state={state} onClose={onClose} /> : null}
    </ReaderModal>
  );
}
function ViewerContent({ state, onClose }: { state: ImageViewerState; onClose: () => void }) {
  const { height, width } = useWindowDimensions(),
    insets = useSafeAreaInsets();
  return (
    <View layout={{ flex: 1 }} style={{ background: "#000" }}>
      <ZoomView layout={{ flex: 1, overflow: "scroll" }}>
        <View layout={{ width, height, alignItems: "center", justifyContent: "center" }}>
          <View layout={{ width, height: Math.max(0, height - insets.top - insets.bottom) }}>
            <RemoteImage
              key={state.image.src}
              url={readerImageProxyUrl(state.image.src)}
              placeholder={state.image.placeholder}
              accessibilityLabel={state.image.alt || state.caption || "Image"}
              resizeMode="contain"
              decodeSize={Platform.OS === "ios" ? "original" : "view"}
              layout={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
            />
          </View>
        </View>
      </ZoomView>
      <Pressable
        accessibilityLabel="Close image"
        accessibilityRole="button"
        hitSlop={12}
        onPress={onClose}
        layout={{
          minHeight: 44,
          minWidth: 44,
          alignItems: "center",
          justifyContent: "center",
          position: "absolute",
          right: 16,
          top: insets.top + 8,
        }}
        style={{ background: "rgba(255,255,255,.18)", cornerRadius: 22 }}
      >
        <Text color="#fff" fontSize={20}>
          ✕
        </Text>
      </Pressable>
    </View>
  );
}
