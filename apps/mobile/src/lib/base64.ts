// Existing Toast.leadingImage and ingest computeThumbhash contracts are standard base64; Nitro ImageLoader accepts encodedbytes.
// https://github.com/margelo/nitro-ui/blob/1ff4958/packages/nitro-ui-renderer/src/specs/Image/ImageLoader.nitro.ts
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export function decodeBase64(base64: string): ArrayBuffer {
  const input = base64.replace(/[\t\n\r ]/g, "");
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(input))
    throw new Error("Invalid base64 data");
  const padding = input.endsWith("==") ? 2 : input.endsWith("=") ? 1 : 0;
  const output = new Uint8Array((input.length / 4) * 3 - padding);
  let offset = 0;
  for (let i = 0; i < input.length; i += 4) {
    const a = alphabet.indexOf(input[i]),
      b = alphabet.indexOf(input[i + 1]),
      c = input[i + 2] === "=" ? 0 : alphabet.indexOf(input[i + 2]),
      d = input[i + 3] === "=" ? 0 : alphabet.indexOf(input[i + 3]);
    const packed = (a << 18) | (b << 12) | (c << 6) | d;
    if (offset < output.length) output[offset++] = (packed >> 16) & 255;
    if (offset < output.length) output[offset++] = (packed >> 8) & 255;
    if (offset < output.length) output[offset++] = packed & 255;
  }
  return output.buffer;
}
