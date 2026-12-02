#!/bin/sh
set -eu
bun run prepare:native
bunx --no-install nitro-ui bundle --release --platform ios --output dist/ios/main.hbc --asset-catalog dist/ios/Assets.xcassets
bunx --no-install nitro-ui bundle --release --platform android --output dist/android/main.hbc --android-assets-dir dist/android/assets
