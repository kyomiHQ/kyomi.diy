import { Platform } from "nitro-ui-core";
import { useEffect, useRef, useState } from "react";
import { logClientError } from "@pages/reader/lib/errors";
import { authClient, resolveAuthOrigin } from "@/lib/auth";
import { nativePlatform } from "@lib/platform";
import { useAuthCapabilities } from "@modules/auth/hooks/use-auth-capabilities";
import { OAUTH_CLIENT_ID, OAUTH_REDIRECT_URI } from "../constants";
type OAuthProvider = "google";
const PROVIDER_LABELS: Record<OAuthProvider, string> = { google: "Google" };
export function useOAuthSignIn(provider: OAuthProvider) {
  const [isPending, setIsPending] = useState(false);
  const pending = useRef(false);
  const capabilities = useAuthCapabilities({ enabled: true });
  useEffect(() => {
    if (Platform.OS !== "android") return;
    nativePlatform.warmUpBrowser();
    return () => nativePlatform.coolDownBrowser();
  }, []);
  async function authorize() {
    // Secure random verifier + SHA256(S256), not a runtime Math.random substitute.
    const attempt = nativePlatform.generatePKCE();
    const url = new URL("/api/auth/oauth/authorize", resolveAuthOrigin());
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: OAUTH_CLIENT_ID,
      redirect_uri: OAUTH_REDIRECT_URI,
      state: attempt.state,
      provider,
      code_challenge: attempt.challenge,
      code_challenge_method: "S256",
    }).toString();
    const callbackURL = await nativePlatform.openAuthSession(url.toString(), OAUTH_REDIRECT_URI);
    if (!callbackURL) return;
    const callback = new URL(callbackURL);
    const redirect = new URL(OAUTH_REDIRECT_URI);
    if (
      callback.protocol !== redirect.protocol ||
      callback.host !== redirect.host ||
      callback.pathname !== redirect.pathname ||
      callback.searchParams.get("state") !== attempt.state
    ) {
      throw new Error("Authorization callback did not match this sign-in attempt");
    }
    const oauthError = callback.searchParams.get("error");
    if (oauthError === "access_denied") return;
    if (oauthError) throw new Error("Authorization failed");
    const code = callback.searchParams.get("code");
    if (!code) throw new Error("Authorization code was missing");
    const { error } = await authClient.$fetch("/oauth/token", {
      method: "POST",
      body: {
        grant_type: "authorization_code",
        client_id: OAUTH_CLIENT_ID,
        redirect_uri: OAUTH_REDIRECT_URI,
        code,
        code_verifier: attempt.verifier,
      },
    });
    if (error) throw new Error(error.message ?? `Token exchange failed with ${error.status}`);
  }
  function signIn() {
    if (pending.current) return;
    pending.current = true;
    setIsPending(true);
    void authorize()
      .catch((error: unknown) => {
        logClientError("useOAuthSignIn", error);
        nativePlatform.alert(
          `Couldn't sign in with ${PROVIDER_LABELS[provider]}`,
          "Try again in a moment.",
        );
      })
      .finally(() => {
        pending.current = false;
        setIsPending(false);
      });
  }
  return { isReady: capabilities.data?.[provider] === true && !isPending, signIn };
}
