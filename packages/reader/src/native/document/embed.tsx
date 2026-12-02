import { LongPressGestureRecognizer, GestureRecognizerState, View } from "nitro-ui-renderer";
import { Pressable } from "@pages/ui/native/pressable";
import { RichText } from "./rich-text";
import { useState, useMemo, useRef } from "react";
import type { ReaderBlock, ReaderImage } from "../../core/document";
import { useReaderNative } from "./context";

import { Caption } from "./media";
import { imageAspectRatio } from "./style";
import { hostnameOf, inlinesToText, providerName } from "./text";

function CardFrame({
  children,
  label,
  url,
}: {
  readonly children: React.ReactNode;
  readonly label: string;
  readonly url: string;
}) {
  const { host, theme } = useReaderNative();
  const share = useRef(() => host.shareUrl?.(url));
  share.current = () => host.shareUrl?.(url);
  const hold = useMemo(() => {
    const recognizer = new LongPressGestureRecognizer();
    recognizer.minimumPressDuration = 0.5;
    recognizer.onLongPress = (gesture) => {
      if (gesture.state === GestureRecognizerState.Began) share.current();
    };
    return recognizer;
  }, []);
  return (
    <Pressable
      accessibilityHint="Opens in the browser"
      accessibilityLabel={label}
      accessibilityRole="link"
      gestureRecognizers={[hold]}
      onPress={() => host.openUrl(url)}
      layout={{ borderWidth: 1, overflow: "hidden" }}
      style={{ background: theme.colors.card, borderColor: theme.colors.border, cornerRadius: 12 }}
    >
      {children}
    </Pressable>
  );
}

function Thumb({ image }: { readonly image: ReaderImage }) {
  const { host } = useReaderNative();
  if (!host.renderImage) return null;
  return host.renderImage({
    image,
    aspectRatio: imageAspectRatio(image, 16 / 9),
    accessibilityLabel: image.alt || undefined,
    radius: 0,
    fit: "cover",
    onPress: undefined,
  });
}

export function LinkCardBlock({
  block,
}: {
  readonly block: Extract<ReaderBlock, { type: "linkCard" }>;
}) {
  const { theme } = useReaderNative();
  const site = block.siteName ?? hostnameOf(block.url);
  const title = block.title ?? block.url;
  return (
    <CardFrame label={`${title}, ${site}`} url={block.url}>
      {block.image ? <Thumb image={block.image} /> : null}
      <View layout={{ gap: 4, padding: 12 }}>
        <RichText
          numberOfLines={2}
          typography={{
            color: theme.colors.foreground,
            fontFamily: theme.fonts.strong,
            fontSize: theme.fontSize * 0.95,
          }}
        >
          {title}
        </RichText>
        {block.description ? (
          <RichText
            numberOfLines={3}
            typography={{ color: theme.colors.muted, fontSize: theme.fontSize * 0.85 }}
          >
            {block.description}
          </RichText>
        ) : null}
        <RichText
          numberOfLines={1}
          typography={{ color: theme.colors.muted, fontSize: theme.fontSize * 0.78 }}
        >
          {site}
        </RichText>
      </View>
    </CardFrame>
  );
}

type EmbedBlock = Extract<ReaderBlock, { type: "embed" }>;

function SnapshotCard({
  block,
  snapshot,
}: {
  readonly block: EmbedBlock;
  readonly snapshot: NonNullable<EmbedBlock["snapshot"]>;
}) {
  const { theme } = useReaderNative();
  const provider = providerName(block.provider);
  const author = snapshot.author;
  const label = [author?.name, inlinesToText(snapshot.text) || snapshot.title, provider]
    .filter(Boolean)
    .join(", ");
  return (
    <CardFrame label={label} url={block.url}>
      <View layout={{ gap: 8, padding: 12 }}>
        {author ? (
          <View layout={{ alignItems: "center", flexDirection: "row", gap: 8 }}>
            <View layout={{ flex: 1 }}>
              <RichText
                numberOfLines={1}
                typography={{
                  color: theme.colors.foreground,
                  fontFamily: theme.fonts.strong,
                  fontSize: theme.fontSize * 0.9,
                }}
              >
                {author.name}
              </RichText>
              {author.handle ? (
                <RichText
                  numberOfLines={1}
                  typography={{ color: theme.colors.muted, fontSize: theme.fontSize * 0.78 }}
                >
                  {author.handle}
                </RichText>
              ) : null}
            </View>
            <RichText typography={{ color: theme.colors.muted, fontSize: theme.fontSize * 0.78 }}>
              {provider}
            </RichText>
          </View>
        ) : null}
        {snapshot.title ? (
          <RichText
            typography={{
              color: theme.colors.foreground,
              fontFamily: theme.fonts.strong,
              fontSize: theme.fontSize * 0.95,
            }}
          >
            {snapshot.title}
          </RichText>
        ) : null}
        {snapshot.text?.length ? (
          <RichText
            typography={{
              color: theme.colors.foreground,
              fontSize: theme.fontSize * 0.95,
              lineHeight: theme.fontSize * 0.95 * 1.5,
            }}
            inlines={snapshot.text}
          ></RichText>
        ) : null}
      </View>
      {(snapshot.media ?? (snapshot.thumbnail ? [snapshot.thumbnail] : []))
        .slice(0, 1)
        .map((image) => (
          <Thumb image={image} key={image.src} />
        ))}
    </CardFrame>
  );
}

/** Tap-to-load: the player box is reserved up front but no WebView mounts until the reader asks. */
function PlayerIsland({
  block,
  frameUrl,
}: {
  readonly block: EmbedBlock;
  readonly frameUrl: string;
}) {
  const { host, theme } = useReaderNative();
  const [active, setActive] = useState(false);
  const aspectRatio = block.aspectRatio ?? 16 / 9;
  const provider = providerName(block.provider);
  const island = active
    ? host.renderIsland?.({ kind: "embed", frameUrl, aspectRatio, title: provider })
    : null;

  if (island)
    return (
      <View
        layout={{ aspectRatio, overflow: "hidden", width: "100%" }}
        style={{ cornerRadius: 10 }}
      >
        {island}
      </View>
    );
  return (
    <Pressable
      accessibilityLabel={`Load ${provider} player`}
      accessibilityRole="button"
      onPress={() => setActive(true)}
      layout={{
        alignItems: "center",
        aspectRatio,
        borderWidth: 1,
        justifyContent: "center",
        width: "100%",
      }}
      style={{ background: theme.colors.card, borderColor: theme.colors.border, cornerRadius: 10 }}
    >
      <RichText
        typography={{
          color: theme.colors.foreground,
          fontFamily: theme.fonts.strong,
          fontSize: theme.fontSize * 0.95,
        }}
      >
        ▶ {provider}
      </RichText>
    </Pressable>
  );
}

export function EmbedBlockView({ block }: { readonly block: EmbedBlock }) {
  const { host } = useReaderNative();
  let body;
  if (block.snapshot) body = <SnapshotCard block={block} snapshot={block.snapshot} />;
  else if (block.frameUrl && host.renderIsland)
    body = <PlayerIsland block={block} frameUrl={block.frameUrl} />;
  else
    body = (
      <LinkCardBlock
        block={{
          type: "linkCard",
          url: block.url,
          title: `${providerName(block.provider)} · ${hostnameOf(block.url)}`,
        }}
      />
    );
  return (
    <View>
      {body}
      <Caption caption={block.caption} />
    </View>
  );
}
