// iOS-only SwiftUI host preserving the existing @expo/ui/swift-ui auth tree.
// View extension: https://nitro-ui.com/docs/native-modules
import { iOS, Android } from "nitro-core";
import type { View, Image, Label } from "nitro-ui-renderer/hybrids";
export * from "#nitro/AuthNativeView";
export interface AuthViewState {
  kind: string;
  presented: boolean;
  emailStep: boolean;
  emailInvalid: boolean;
  otpInvalid: boolean;
  submitting: boolean;
  otpValue: string;
  errorPresented: boolean;
  errorMessage?: string;
  reduceMotion: boolean;
  googleReady: boolean;
  dark: boolean;
  card: number;
  bodyMediumSize: number;
  background: number;
  foreground: number;
  input: number;
  matcha: number;
  validationError: number;
  regularFont: string;
  mediumFont: string;
  semiboldFont: string;
  boldFont: string;
  heroSize: number;
  titleSize: number;
  bodyLargeSize: number;
  bodySize: number;
  inputSize: number;
  otpSize: number;
  buttonSize: number;
}
@iOS({ language: "swift", implementation: { className: "HybridAuthNativeView" } })
@Android({ language: "kotlin", implementation: { className: "HybridAuthNativeView" } })
export declare class AuthNativeView extends View {
  public constructor();
  regularFontProbe?: Label;
  mediumFontProbe?: Label;
  semiboldFontProbe?: Label;
  state?: AuthViewState;
  logo?: Image;
  google?: Image;
  apple?: Image;
  lock?: Image;
  onAction?: (action: string) => void;
  onEmailChange?: (value: string) => void;
  onOTPChange?: (value: string) => void;
  focusEmail(): void;
  focusOTP(): void;
  setEmail(value: string): void;
  setOTP(value: string): void;
}
