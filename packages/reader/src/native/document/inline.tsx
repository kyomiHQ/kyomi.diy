import type { ReaderInline } from "../../core/document";
import { RichText, type RichTextProps } from "./rich-text";
export { renderInlines, inlinesToText } from "./inline-runs";
/** Standalone inline surface; nested runs are composed by RichText's explicit content model. */
export function Inlines({
  inlines,
  ...props
}: Omit<RichTextProps, "inlines"> & { readonly inlines: readonly ReaderInline[] }) {
  return <RichText {...props} inlines={inlines} />;
}
