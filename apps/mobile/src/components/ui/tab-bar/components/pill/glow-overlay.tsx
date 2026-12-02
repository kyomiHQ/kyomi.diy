// Same radial gradient asset and exact touch/fade/scale math; original SVG authoring retained beside PNG.
import { Image } from "nitro-ui-renderer";
import glow from "./assets/glow.png";
import { interpolate } from "../../hooks/use-animation";
import type { PullFeedback } from "../../hooks/use-pill";
export function GlowOverlay({ feedback, size }: { feedback: PullFeedback; size: number }) {
  const p = feedback.glowProgress;
  return (
    <Image
      image={glow}
      isUserInteractionEnabled={false}
      layout={{ height: size, width: size, left: 0, top: 0, position: "absolute" }}
      style={{
        opacity: p <= 1 ? p * 0.2 : interpolate(p, 1, 2, 0.2, 0),
        translateX: feedback.touchX - size / 2,
        translateY: feedback.touchY - size / 2,
        scale: p <= 1 ? 1 : interpolate(p, 1, 2, 1, 4),
      }}
    />
  );
}
