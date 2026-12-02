// Build-time only serialization of the existing authored scene JSX into standard SVG assets.
// No native runtime imports or renderer compatibility layer.
import { createElement, type ReactNode } from "react";
export type SvgProps = Record<string, unknown>;
const tags = [
  "svg",
  "g",
  "path",
  "rect",
  "circle",
  "defs",
  "linearGradient",
  "stop",
  "ellipse",
  "line",
  "polyline",
  "polygon",
] as const;
const component =
  (tag: (typeof tags)[number]) =>
  ({
    children,
    accessibilityElementsHidden,
    importantForAccessibility,
    ...props
  }: SvgProps & { children?: ReactNode }) =>
    createElement(
      tag,
      tag === "svg" ? { xmlns: "http://www.w3.org/2000/svg", ...props } : props,
      children,
    );
export const [
  Svg,
  G,
  Path,
  Rect,
  Circle,
  Defs,
  LinearGradient,
  Stop,
  Ellipse,
  Line,
  Polyline,
  Polygon,
] = tags.map(component);
