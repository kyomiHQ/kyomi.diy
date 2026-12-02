import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { resolveAuthOrigin } from "./auth-origin";
import { nativeAuthClient, cookieHeader } from "./auth-client";
import { createCredentialStorage } from "./auth-storage";
import { installAuthLifecycle } from "./auth-lifecycle";
import { protectedCredentials } from "./platform";
export { resolveAuthOrigin };
installAuthLifecycle();
export const authClient = createAuthClient({
  baseURL: resolveAuthOrigin(),
  plugins: [emailOTPClient(), nativeAuthClient(protectedCredentials)],
});
export function getAuthCookie(): string {
  return cookieHeader(createCredentialStorage(protectedCredentials).getItem("better-auth_cookie"));
}
