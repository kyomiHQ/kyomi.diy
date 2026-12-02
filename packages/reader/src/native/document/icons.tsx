import { View, Image } from "nitro-ui-renderer";
import { ReaderFrame } from "./frame";
import copy from "./assets/copy.svg";
import check from "./assets/check.svg";
export const ICON_STROKE = 1.5;
type IconProps = { readonly color: string; readonly size: number };
export function CheckMark({ color, size }: IconProps) {
  const w = size * 0.5;
  return (
    <ReaderFrame
      layout={{ height: w * 1.4, marginTop: -size * 0.08, width: w * 0.7 }}
      style={{ borderColor: color, rotate: 45 }}
      edges={{ borderBottomWidth: ICON_STROKE, borderRightWidth: ICON_STROKE }}
    />
  );
}
export function Checkbox({
  checked,
  color,
  size,
  background,
}: IconProps & { readonly checked: boolean; readonly background: string }) {
  return (
    <View
      layout={{
        alignItems: "center",
        borderWidth: ICON_STROKE,
        height: size,
        justifyContent: "center",
        width: size,
      }}
      style={{
        background: checked ? color : "transparent",
        borderColor: color,
        cornerCurve: "continuous",
        cornerRadius: size * 0.28,
      }}
    >
      {checked ? <CheckMark color={background} size={size} /> : null}
    </View>
  );
}
export function Disclosure({ color, open, size }: IconProps & { readonly open: boolean }) {
  const s = size * 0.5;
  return (
    <View layout={{ alignItems: "center", height: size, justifyContent: "center", width: size }}>
      <ReaderFrame
        layout={{ height: s, marginLeft: open ? 0 : -s * 0.25, width: s }}
        style={{ borderColor: color, rotate: open ? 135 : 45 }}
        edges={{ borderRightWidth: ICON_STROKE, borderTopWidth: ICON_STROKE }}
      />
    </View>
  );
}
/** Same original Blode paths, compiled as supported SVG assets and tinted natively. */
export function CopyIcon({ color, size }: IconProps) {
  return (
    <Image
      image={copy}
      resizeMode="contain"
      layout={{ width: size, height: size }}
      style={{ tintColor: color }}
      isUserInteractionEnabled={false}
    />
  );
}
export function CheckIcon({ color, size }: IconProps) {
  return (
    <Image
      image={check}
      resizeMode="contain"
      layout={{ width: size, height: size }}
      style={{ tintColor: color }}
      isUserInteractionEnabled={false}
    />
  );
}
