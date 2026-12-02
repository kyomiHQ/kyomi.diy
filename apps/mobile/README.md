# @pages/mobile

Pages for iOS and Android, using NitroUI 0.2.1 and React 19.3. Domain hooks, API contracts, reader models and theme values stay in their existing owners. SwiftUI and Material 3 Expressive retain the native authentication controls; the custom iOS tab bar retains search, composer, source switching and reader actions.

## Development

Install the monorepo dependencies with Bun. Native builds require Xcode 27 on Apple Silicon for iOS, or JDK 17, Android SDK 36, NDK 29.0.14206865 and CMake 3.22.1 for Android. The app targets iOS 26+ and Android 26+ (API level). Set `ANDROID_HOME` for Android builds. See [NitroUI build instructions](https://nitro-ui.com/docs/builds).

| Command, from this directory                   | Purpose                                                                                        |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `bun run start`                                | Start the Nitro development server.                                                            |
| `bun run ios --device <simulator-UDID>`        | Build and launch on the selected simulator.                                                    |
| `bun run ios:device --device <iPhone-UDID>`    | Build, install and launch on a connected iPhone with the existing Xcode signing configuration. |
| `bun run android --device <serial>`            | Build and launch on the selected Android device/emulator.                                      |
| `bun run ios --build-only`                     | Compile the iOS app.                                                                           |
| `bun run android --build-only --abi arm64-v8a` | Compile an Android arm64 APK.                                                                  |
| `bun run build`                                | Bundle both native platforms and their assets.                                                 |
| `bun run typecheck`                            | Generate bindings/public reader assets, then check TypeScript.                                 |
| `bun run lint` / `bun run fmt:check`           | Check source quality.                                                                          |
| `bun run --cwd ../../tests test:mobile`        | Run mobile integration tests.                                                                  |

Scripts keep the existing encrypted dotenvx loading. `EXPO_PUBLIC_AUTH_ORIGIN` keeps its existing name and is compiled into the public configuration allowlist; no private environment values enter the bundle. Release builds require HTTPS. Development defaults remain `localhost:8000` on iOS and `10.0.2.2:8000` on Android; set the origin to a reachable LAN/tailnet host for a physical device.

For a physical iPhone, use the existing development team in Xcode (or select your own team as a contributor). Set `NITRO_DEV_SERVER_URL` to the Mac’s reachable HTTP dev-server origin to launch directly into it; the app otherwise shows Nitro’s server picker.

`native/ios` and `native/android` are permanent app projects. `app.json` selects their targets, entry and modules. `.nitro` and `dist` are generated. Run `bun run prepare:native` before a direct Xcode/Android Studio build, including after changing public configuration. The app identifier remains `com.anonymous.mobile` so an upgrade can retain the existing container; use the same signing identity when installing an upgrade.

## Source layout

- `src/app` composes guarded native navigation; `src/modules` retains product behavior.
- `src/components/ui` maps existing UI to documented Nitro props; shared text, interaction and accessibility primitives live in `@pages/ui/native/*`.
- `modules/platform` supplies native capabilities missing from the stock renderer, including protected credentials, input traits, native auth, images, menus and presentation.
- `modules/tab-bar` reuses the existing SwiftUI bar through generated bindings.
- `modules/reader` hosts the existing browser reader in WKWebView/Android WebView. The iOS document renderer remains in `@pages/reader/native`.

Auth cookies stay in Keychain/Android Keystore protected storage. Ordinary app stores use `nitro-mmkv`; an integrity-checked migration copies the six existing raw-ID MMKV stores into Nitro's hashed paths before the first read. Separate migration markers prevent sign-out/clear operations from resurrecting old data.

## Reader and assets

The iOS document renderer remains the default when a valid supported document is available and `EXPO_PUBLIC_PAGES_NATIVE_READER` is not `0`; otherwise the browser reader is used. Both retain links, progress, image viewing and footnotes. HTML/player islands use the existing compiled browser code; native math uses the existing SVG codecs. Image loading reuses SDWebImage/Glide and the original animated/SVG/AVIF codecs.

The existing reader measurement switches remain `EXPO_PUBLIC_PAGES_READER_METRICS=1` and `EXPO_PUBLIC_PAGES_READER_FIXTURE=long`. Fixture measurements do not establish production-device performance.

Blode and brand geometry is bundled as SVG. Empty-state authoring remains in `assets/empty-state-sources`; shipped PNGs include 1×/2×/3× variants. After editing geometry, run `bun scripts/generate-blode-assets.ts` or `bun scripts/generate-empty-assets.tsx` (the latter requires ImageMagick), then review `bun scripts/empty-state-gallery.tsx <output-directory>`.

[Migration mappings, source citations and verification](../../docs/mobile-nitro-ui-migration.md) document the exact SDK contracts and native extensions.
