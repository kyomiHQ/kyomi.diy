import { View } from "nitro-ui-renderer";
import { Pressable } from "@ui/pressable";
import type { ReaderImageRenderProps } from "@pages/reader/native";
import { resolveMobileApiUrl } from "@/lib/api";
import { RemoteImage } from "@ui/remote-image";
export function readerImageProxyUrl(sourceUrl: string): string {
  return resolveMobileApiUrl(`/api/reader-image?url=${encodeURIComponent(sourceUrl)}`);
}
export function createReaderImageRenderer(options: {
  readonly background: string;
  readonly reduceMotion: boolean;
}) {
  return function renderReaderImage({
    accessibilityLabel,
    aspectRatio,
    fit,
    image,
    onPress,
    radius,
  }: ReaderImageRenderProps) {
    const content = (
      <View
        layout={{ aspectRatio, width: "100%", overflow: "hidden" }}
        style={{ background: options.background, cornerRadius: radius }}
      >
        <RemoteImage
          key={image.src}
          url={readerImageProxyUrl(image.src)}
          placeholder={image.placeholder}
          recyclingKey={image.src}
          resizeMode={fit}
          sourceAspectRatio={image.width && image.height ? image.width / image.height : undefined}
          accessibilityLabel={accessibilityLabel}
          accessible={Boolean(accessibilityLabel)}
          ignoresInvertColors
          transition={options.reduceMotion ? 0 : 160}
          layout={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        />
      </View>
    );
    return onPress ? (
      <Pressable
        accessibilityLabel={accessibilityLabel ?? "Image"}
        accessibilityRole="imagebutton"
        onPress={onPress}
      >
        {content}
      </Pressable>
    ) : (
      content
    );
  };
}
