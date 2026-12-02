// Original thumbhash placeholder pixels, passed through Nitro raw-image API.
// Codec/caching/network loading remains in the original native SDWebImage/Glide backend.
import { ImageFactory } from "nitro-ui-renderer/hybrids";
import { thumbHashToRGBA } from "thumbhash";
import { decodeBase64 } from "@lib/base64";
export function createThumbhashImage(hash: string | undefined) {
  if (!hash) return undefined;
  try {
    // thumbhash0.1.1 JSDoc: decodedRGBA is unpremultiplied; Nitro raw-image API requires premultipliedRGBA.
    const clean = hash.replace(/\s/g, "");
    const bytes = new Uint8Array(decodeBase64(clean.padEnd(Math.ceil(clean.length / 4) * 4, "=")));
    if (bytes.length < 5) return undefined;
    const { w, h, rgba } = thumbHashToRGBA(bytes);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0 || rgba.length !== w * h * 4)
      return undefined;
    const pixels = new Uint8Array(rgba);
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = pixels[i + 3] / 255;
      for (let channel = 0; channel < 3; channel++)
        pixels[i + channel] = Math.round(pixels[i + channel] * alpha);
    }
    return ImageFactory.loadFromRawPixelData({
      width: w,
      height: h,
      buffer: pixels.buffer,
      pixelFormat: "RGBA",
    });
  } catch {
    return undefined;
  }
}
