import { describe, expect, test } from "bun:test";
import {
  html,
  nativeRecords,
  richRecords,
  readerNativeServices,
  dispatchRichAction,
} from "./render";
import {
  readerDocumentSchema,
  type ReaderBlock,
} from "../../../../../packages/reader/src/core/document";
import { blocksByType, footnoteFixture, makeDocument } from "./fixtures";

const native = await import("../../../../../packages/reader/src/native/document");

const opened: string[] = [];
const footnotes: string[] = [];
const theme = native.createReaderNativeTheme({
  scheme: "light",
  availableWidth: 350,
  inset: 20,
  fontSize: 17,
});
const host = {
  native: readerNativeServices,
  openUrl: (url: string) => void opened.push(url),
  openFootnote: (footnote: { id: string }) => void footnotes.push(footnote.id),
  renderImage: (props: {
    image: { src: string };
    aspectRatio: number;
    accessibilityLabel?: string;
  }) => (
    <img
      alt={props.accessibilityLabel}
      data-ratio={props.aspectRatio.toFixed(3)}
      src={props.image.src}
    />
  ),
  renderIsland: (props: { kind: string; title: string }) => (
    <iframe data-kind={props.kind} title={props.title} />
  ),
};

function render(block: ReaderBlock, overrides: Partial<typeof host> = {}) {
  const doc = readerDocumentSchema.parse(makeDocument([block], footnoteFixture));
  const footnoteMap = native.planDocument(doc).footnotes;
  return html(
    <native.ReaderNativeProvider
      value={{ theme, host: { ...host, ...overrides }, footnotes: footnoteMap }}
    >
      <native.BlockView block={doc.blocks[0]!} />
    </native.ReaderNativeProvider>,
  );
}

describe("fixtures", () => {
  test("every block type has a fixture the schema accepts", () => {
    const doc = readerDocumentSchema.parse(
      makeDocument(Object.values(blocksByType) as ReaderBlock[], footnoteFixture),
    );
    expect(new Set(doc.blocks.map((block) => block.type)).size).toBe(
      Object.keys(blocksByType).length,
    );
  });
});

describe("native block rendering", () => {
  test("paragraph renders nested inlines, selectable, with link and footnote roles", () => {
    const out = render(blocksByType.paragraph);
    expect(out).toContain("bold");
    expect(richRecords().some((record) => record.selectable === true)).toBe(true);
    expect(richRecords().some((record) => record.runs.some((run) => !!run.action))).toBe(true);
    expect(out).toContain("H₂O x²");
    expect(out).toContain("inline()");
    expect(
      richRecords()
        .flatMap((record) => record.runs)
        .some((run) => run.accessibilityLabel === "Footnote 1"),
    ).toBe(true);
    const record = richRecords().find((record) => record.runs.some((run) => run.text === "link"))!;
    opened.length = 0;
    footnotes.length = 0;
    dispatchRichAction(record, record.runs.find((run) => run.text === "link")!.action!);
    dispatchRichAction(
      record,
      record.runs.find((run) => run.accessibilityLabel === "Footnote 1")!.action!,
    );
    expect(opened).toEqual(["https://example.com/a"]);
    expect(footnotes).toEqual(["fn-1"]);
  });

  test("heading exposes the header role", () => {
    render(blocksByType.heading);
    expect(nativeRecords.some((record) => record.accessibility?.role === "header")).toBe(true);
  });

  test("ordered list honours start and task state", () => {
    const out = render(blocksByType.list);
    expect(out).toContain("3.");
    expect(nativeRecords.some((record) => record.accessibility?.label === "Done")).toBe(true);
    expect(nativeRecords.some((record) => record.accessibility?.label === "To do")).toBe(true);
    expect(nativeRecords.some((record) => record.accessibility?.role === "list")).toBe(true);
  });

  test("quote, pull quote, callout, details and definition list render their text", () => {
    expect(render(blocksByType.quote)).toContain("Someone");
    expect(render(blocksByType.pullQuote)).toContain("Pulled");
    const callout = render(blocksByType.callout);
    expect(callout).toContain("Heads up");
    expect(callout).toContain("Callout body");
    const details = render(blocksByType.details);
    expect(details).toContain("Hidden body");
    expect(nativeRecords.some((record) => record.accessibility?.expanded === true)).toBe(true);
    const definition = render(blocksByType.definitionList);
    expect(definition).toContain("Term");
    expect(definition).toContain("Definition");
  });

  test("divider is hidden from screen readers", () => {
    render(blocksByType.divider);
    expect(nativeRecords.some((record) => record.accessibility?.hidden === true)).toBe(true);
  });

  test("code renders stored tokens without a highlighter", () => {
    const out = render(blocksByType.code);
    expect(out).toContain("a.ts");
    expect(out).toContain("const");
    expect(richRecords().some((record) => record.selectable === true)).toBe(true);
  });

  test("table renders header and multi-block cells", () => {
    const out = render(blocksByType.table);
    expect(out).toContain("Table caption");
    expect(out).toContain("Name");
    expect(out).toContain("cell one");
    expect(out).toContain("cell two");
  });

  test("figure reserves the stored aspect ratio and shows caption and credit", () => {
    const out = render(blocksByType.figure);
    expect(out).toContain('data-ratio="2.000"');
    expect(out).toContain("Figure caption");
    expect(out).toContain("Credit line");
  });

  test("an unmeasured image still reserves a ratio", () => {
    const out = render(blocksByType.gallery);
    expect(out).toContain('data-ratio="1.000"');
    expect(out).toContain("Gallery caption");
  });

  test("video and audio fall back to an external player button", () => {
    render(blocksByType.video);
    expect(nativeRecords.some((record) => record.accessibility?.label === "Play video")).toBe(true);
    expect(render(blocksByType.audio)).toContain("Episode 1");
  });

  test("embed with a snapshot renders a card; without island support it degrades to a link card", () => {
    const card = render(blocksByType.embed);
    expect(card).toContain("Snapshot post text");
    expect(card).toContain("Ada");
    const bare = render({ ...blocksByType.embed, snapshot: undefined });
    expect(bare).toContain("Bluesky");
    expect(nativeRecords.some((record) => record.accessibility?.role === "link")).toBe(true);
  });

  test("an unsnapshotted player waits for a tap before mounting its island", () => {
    const out = render({
      ...blocksByType.embed,
      provider: "youtube",
      snapshot: undefined,
      frameUrl: "https://www.youtube-nocookie.com/embed/x",
    });
    expect(
      nativeRecords.some((record) => record.accessibility?.label === "Load YouTube player"),
    ).toBe(true);
    expect(out).not.toContain("<iframe");
  });

  test("link card renders title, description and site", () => {
    const out = render(blocksByType.linkCard);
    expect(out).toContain("Card title");
    expect(out).toContain("Card description");
    expect(out).toContain("Example");
  });

  test("media-text renders the image beside blocks", () => {
    const out = render(blocksByType.mediaText);
    expect(out).toContain("Beside the picture");
    expect(out).toContain("side.jpg");
  });

  test("math and html use the island when the host provides one, else degrade", () => {
    expect(render(blocksByType.math)).toContain('data-kind="math"');
    expect(render(blocksByType.html)).toContain('data-kind="html"');
    expect(render(blocksByType.math, { renderIsland: undefined })).toContain("E=mc^2");
    expect(render(blocksByType.html, { renderIsland: undefined })).toBe("");
  });

  test("inline math: SVG with the TeX as label, flat MathML as text, laid-out MathML as a placeholder", () => {
    const svg = `<svg style="vertical-align: 0;" xmlns="http://www.w3.org/2000/svg" width="2ex" height="1ex" viewBox="0 0 2 1"><g stroke="currentColor" fill="currentColor"></g></svg>`;
    const para = (...children: unknown[]) =>
      ({ type: "paragraph", children }) as unknown as ReaderBlock;
    render(para({ type: "math", tex: "x^{\\alpha}", svg }));
    const attachments = richRecords()
      .flatMap((record) => record.runs)
      .flatMap((run) => (run.attachment ? [run.attachment] : []));
    expect(attachments).toHaveLength(1);
    expect(attachments[0]!.label).toBe("x^{\\alpha}");
    expect(attachments[0]!.svg).not.toContain("currentColor");
    expect(
      render(para({ type: "math", mathml: "<math><mi>y</mi><mo>=</mo><mn>2</mn></math>" })),
    ).toContain("y=2");
    // `2^20` flattened would read as "220": show a placeholder instead.
    const laidOut = render(
      para({ type: "math", mathml: "<math><msup><mn>2</mn><mn>20</mn></msup></math>" }),
    );
    expect(laidOut).toContain("[formula]");
    expect(laidOut).not.toContain("220");
  });

  test("MathML-only block math without an island shows a placeholder, never an empty box", () => {
    const block = {
      type: "math",
      mathml: "<math><mfrac><mn>1</mn><mn>2</mn></mfrac></math>",
    } as unknown as ReaderBlock;
    expect(render(block, { renderIsland: undefined })).toContain("[equation]");
  });
});
