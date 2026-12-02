// Nitro custom-module contract: https://nitro-ui.com/docs/native-modules
import { Android, iOS, type HybridObject } from "nitro-core";
export * from "#nitro/AuthServices";
export interface PKCE {
  state: string;
  verifier: string;
  challenge: string;
}
export interface Subscription {
  remove(): void;
}
@iOS({ language: "swift", implementation: { className: "HybridAuthServices" } })
@Android({ language: "kotlin", implementation: { className: "HybridAuthServices" } })
export declare class AuthServices extends HybridObject {
  public constructor();
  warmUpBrowser(): void;
  coolDownBrowser(): void;
  isAppActive(): boolean;
  generatePKCE(): PKCE;
  openAuthSession(url: string, redirectURL: string): Promise<string | undefined>;
  openURL(url: string): Promise<void>;
  isReduceMotionEnabled(): boolean;
  addReduceMotionListener(callback: (enabled: boolean) => void): Subscription;
  addAppStateListener(callback: (foreground: boolean) => void): Subscription;
  addOnlineListener(callback: (online: boolean) => void): Subscription;
}
