// NitroUI installs fetch/Headers/AbortController: https://nitro-ui.com/docs/networking.
// Preserve react-native-nitro-fetch 1.6.3 FetchCache's 5s freshness + joining an in-flight prefetch.
import type { RequestBody, RequestOptions, RequestMethod } from "nitro-networking";
import type {
  FetchResponse,
  HeadersInit,
  FetchAbortSignal,
  Headers as NativeHeaders,
} from "nitro-networking/installNetworkingGlobals";
export type MobileResponse = FetchResponse;
export type MobileFetchInit = {
  signal?: FetchAbortSignal | null;
  method?:
    | NonNullable<RequestOptions["method"]>
    | keyof typeof RequestMethod
    | Lowercase<keyof typeof RequestMethod>;
  headers?: HeadersInit;
  body?: RequestBody;
  credentials?: "omit";
};
type MobileFetchInput = string | { readonly href: string };
export const MobileHeaders = globalThis.Headers as unknown as typeof NativeHeaders;
type NativeFetch = (input: MobileFetchInput, init?: MobileFetchInit) => Promise<MobileResponse>;
type PrefetchEntry = {
  response?: MobileResponse;
  completedAt?: number;
  pending: Promise<MobileResponse>;
};
const prefetched = new Map<string, PrefetchEntry>();
const FRESH_FOR_MS = 5000;
function request(input: MobileFetchInput, init?: MobileFetchInit) {
  const headers = new MobileHeaders(init?.headers);
  const prefetchKey = headers.get("prefetchKey");
  headers.delete("prefetchKey"); // Internal hints must never travel to the server.
  const url = typeof input === "string" ? input : input.href;
  const method =
    typeof init?.method === "string"
      ? init.method.toUpperCase()
      : init?.method === undefined || init.method === 0
        ? "GET"
        : "OTHER";
  return {
    input,
    init: { ...init, headers },
    method,
    key:
      prefetchKey && method === "GET"
        ? JSON.stringify([prefetchKey, url, headers.get("cookie")])
        : null,
  };
}
function fresh(key: string): PrefetchEntry | undefined {
  const entry = prefetched.get(key);
  if (entry?.completedAt !== undefined && Date.now() - entry.completedAt > FRESH_FOR_MS) {
    prefetched.delete(key);
    return;
  }
  return entry;
}
export async function fetchMobile(
  input: MobileFetchInput,
  init?: MobileFetchInit,
): Promise<MobileResponse> {
  const prepared = request(input, init);
  const cached = prepared.key ? fresh(prepared.key) : undefined;
  if (cached) {
    const signal = init?.signal;
    const response = signal
      ? await new Promise<MobileResponse>((resolve, reject) => {
          const aborted = () => {
            signal.removeEventListener("abort", aborted);
            reject(
              signal.reason ??
                Object.assign(new Error("The operation was aborted."), { name: "AbortError" }),
            );
          };
          if (signal.aborted) {
            aborted();
            return;
          }
          signal.addEventListener("abort", aborted);
          cached.pending
            .then(resolve, reject)
            .finally(() => signal.removeEventListener("abort", aborted));
        })
      : await cached.pending;
    return response.clone();
  }
  return (globalThis.fetch as unknown as NativeFetch)(prepared.input, prepared.init);
}
export async function prefetchMobile(
  input: MobileFetchInput,
  init?: MobileFetchInit,
): Promise<void> {
  const prepared = request(input, init);
  if (!prepared.key) throw new Error('prefetch requires a "prefetchKey" header on a GET request');
  for (const key of prefetched.keys()) fresh(key);
  if (fresh(prepared.key)) return;
  const key = prepared.key;
  const entry: PrefetchEntry = {
    pending: (globalThis.fetch as unknown as NativeFetch)(prepared.input, prepared.init),
  };
  prefetched.set(key, entry);
  entry.pending = entry.pending
    .then((response) => {
      entry.response = response.clone();
      entry.completedAt = Date.now();
      return entry.response;
    })
    .catch((error) => {
      if (prefetched.get(key) === entry) prefetched.delete(key);
      throw error;
    });
  await entry.pending;
}
