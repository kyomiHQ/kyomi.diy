/** Reader-owned run semantics, mapped explicitly onto native attributed text. Not RN style aliases. */
export type ReaderTextStyle = {
  color?: string;
  fontFamily?: string;
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: "normal" | "700";
  fontStyle?: "normal" | "italic";
  textAlign?: "left" | "right" | "center" | "justify";
  textDecorationLine?: "underline" | "line-through";
  textDecorationColor?: string;
  backgroundColor?: string;
};
export type RichRun = {
  text: string;
  style?: ReaderTextStyle;
  action?: string;
  attachment?: { id: string; width: number; height: number; descent: number };
  accessibilityLabel?: string;
};
export type RichAction = { onPress: () => void; onLongPress?: () => void };
export type RichAttachment = {
  id: string;
  svg: string;
  width: number;
  height: number;
  descent: number;
  label: string;
  action?: string;
  scroll: boolean;
  naturalWidth: number;
  naturalHeight: number;
};
export type RichContent = {
  runs: RichRun[];
  actions: Record<string, RichAction>;
  attachments: RichAttachment[];
};
export function emptyRichContent(): RichContent {
  return { runs: [], actions: {}, attachments: [] };
}
export function appendRichContent(target: RichContent, content: RichContent): void {
  target.runs.push(...content.runs);
  Object.assign(target.actions, content.actions);
  target.attachments.push(...content.attachments);
}
