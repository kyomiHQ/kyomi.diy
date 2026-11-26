"use client";

import { useState } from "react";
import { TextMorph as TorphTextMorph, type TextMorphProps } from "torph/react";
import { useReducedMotion } from "../lib/motion";

// Web Animations cannot read `--ease-out-quint`, so the token's curve is mirrored here.
const TEXT_MORPH_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
// `--duration-overlay`: a text swap is a small change, and this keeps a morphing count in step
// with the progress bars and rings that move beside it.
const TEXT_MORPH_DURATION_MS = 200;

export type { TextMorphProps };

/**
 * Text that morphs in place when it changes: characters shared with the old text glide to their new
 * position and the rest fade, and numbers roll by place value. The first render never animates.
 * Under reduced motion nothing moves; the new text fades in instead. Children must be text; wrap a
 * label, not a tree.
 */
export function TextMorph({
  duration = TEXT_MORPH_DURATION_MS,
  ease = TEXT_MORPH_EASE,
  ...props
}: TextMorphProps) {
  const reducedMotion = useReducedMotion();
  if (reducedMotion && props.respectReducedMotion !== false) {
    return <FadeText {...props} />;
  }
  return <TorphTextMorph duration={duration} ease={ease} {...props} />;
}

function FadeText({ children, className, style, as: Tag = "span", disabled }: TextMorphProps) {
  const text = String(children);
  const [shown, setShown] = useState(text);
  const [changed, setChanged] = useState(false);
  if (text !== shown) {
    setShown(text);
    setChanged(true);
  }

  return (
    <Tag className={className} style={style}>
      <span key={text} className={changed && !disabled ? "animate-text-fade" : undefined}>
        {text}
      </span>
    </Tag>
  );
}
