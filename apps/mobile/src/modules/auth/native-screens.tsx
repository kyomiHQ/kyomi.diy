// iOS screen adapters: existing business hook owns every authorization decision.
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useNavigation } from "nitro-ui-navigation";
import { processColor, useColorScheme } from "nitro-ui-renderer";
import { Label, type Image } from "nitro-ui-renderer/hybrids";
import { AuthNativeHost } from "@pages/mobile-platform";
import type { AuthNativeView, AuthViewState } from "@pages/mobile-platform";
import { FONT_FAMILIES, FONT_SIZES, FONT_STYLES } from "@/theme/fonts";
import { mobileColors } from "@/theme/colors";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { router } from "@lib/navigation";
import { useEmailAuth, useEmailInput } from "@modules/auth/email/hooks/use-auth";
import { useOAuthSignIn } from "@modules/auth/oauth/hooks/use-oauth";

// Reuse the renderer's resolved font cache, including dev-served assets, for native Compose FontFamily(Typeface).
const authFontProbes = Object.fromEntries(
  (["regular", "medium", "semibold"] as const).map((weight) => {
    const label = new Label();
    label.font =
      weight === "regular"
        ? FONT_STYLES.body.font
        : weight === "medium"
          ? FONT_STYLES.bodyMediumMedium.font
          : FONT_STYLES.button.font;
    label.afterUpdate();
    return [weight + "FontProbe", label];
  }),
) as { regularFontProbe: Label; mediumFontProbe: Label; semiboldFontProbe: Label };
export interface NativeAuthImages {
  logo?: Image;
  google?: Image;
  apple?: Image;
  lock?: Image;
}
function useNativeAuthState(kind: string): AuthViewState {
  const scheme = useColorScheme();
  const theme = getMobileSurfaceTheme(scheme);
  return {
    dark: scheme === "dark",
    card: processColor(theme.card),
    bodyMediumSize: FONT_SIZES.bodyMedium,
    kind,
    presented: false,
    emailStep: true,
    emailInvalid: false,
    otpInvalid: false,
    submitting: false,
    otpValue: "",
    errorPresented: false,
    reduceMotion: false,
    googleReady: false,
    background: processColor(theme.background),
    foreground: processColor(theme.foreground),
    input: processColor(theme.input),
    matcha: processColor(mobileColors.matcha),
    validationError: processColor(mobileColors.validationError),
    regularFont: FONT_FAMILIES.inter.regular,
    mediumFont: FONT_FAMILIES.inter.medium,
    semiboldFont: FONT_FAMILIES.inter.semibold,
    boldFont: FONT_FAMILIES.inter.bold,
    heroSize: FONT_SIZES.hero,
    titleSize: FONT_SIZES.screenTitle,
    bodyLargeSize: FONT_SIZES.bodyLarge,
    bodySize: FONT_SIZES.body,
    inputSize: FONT_SIZES.input,
    otpSize: FONT_SIZES.otp,
    buttonSize: FONT_SIZES.button,
  };
}
// useEmailInput's dependency should be RefObject<{setText(value:string):void}|null>;
// stock TextInputRef already conforms. This narrows the requirement without changing hook behavior.
function useFieldTarget(host: RefObject<AuthNativeView | null>, kind: "email" | "otp") {
  return useMemo(
    () => ({
      current: {
        setText: (value: string) => {
          if (kind === "email") host.current?.setEmail(value);
          else host.current?.setOTP(value);
        },
      },
    }),
    [host, kind],
  );
}
function useEmailNativeController(
  host: RefObject<AuthNativeView | null>,
  presented: boolean,
  onDismiss: () => void,
) {
  const email = useEmailInput(useFieldTarget(host, "email"));
  const otp = useEmailInput(useFieldTarget(host, "otp"));
  const focusEmail = useCallback(() => host.current?.focusEmail(), [host]);
  const focusOTP = useCallback(() => host.current?.focusOTP(), [host]);
  const auth = useEmailAuth({
    email,
    otp,
    focusEmail,
    focusOTP,
    isPresented: presented,
    onDismiss,
  });
  const state = {
    ...useNativeAuthState("email"),
    presented,
    emailStep: auth.isEmailStep,
    emailInvalid: auth.isEmailInvalid,
    otpInvalid: auth.isOTPInvalid,
    submitting: auth.isSubmitting,
    otpValue: auth.otpValue,
    errorPresented: auth.showErrorAlert,
    errorMessage: auth.errorMessage ?? undefined,
    reduceMotion: auth.shouldReduceMotion,
  };
  const onAction = (action: string) => {
    if (action === "will-dismiss") auth.handleWillDismiss();
    else if (action === "dismiss") auth.handleDismiss();
    else if (action === "different-email") auth.handleUseDifferentEmail();
    else if (action === "alert-dismissed") auth.handleErrorAlertChange(false);
    else if (action === "submit") {
      if (auth.isEmailStep || otp.value.length !== 6) auth.handleSendCode();
      else auth.handleVerifyCode(otp.value);
    }
  };
  return {
    auth,
    state,
    onAction,
    onEmailChange: (value: string) => {
      email.set(value);
      auth.handleEmailChange();
    },
    onOTPChange: auth.handleOTPChange,
  };
}
export function EmailScreenIOS({ images }: { images: NativeAuthImages }) {
  const host = useRef<AuthNativeView | null>(null);
  const dismiss = useCallback(() => router.back(), []);
  const controller = useEmailNativeController(host, true, dismiss);
  const navigation = useNavigation();
  useEffect(
    () => navigation.addListener("beforeRemove", controller.auth.handleWillDismiss),
    [navigation, controller.auth.handleWillDismiss],
  );
  return (
    <AuthNativeHost
      ref={host}
      {...authFontProbes}
      {...images}
      state={controller.state}
      layout={{ flex: 1 }}
      onEmailChange={controller.onEmailChange}
      onOTPChange={controller.onOTPChange}
      onAction={controller.onAction}
    />
  );
}
export function InitScreenAndroid({ images }: { images: NativeAuthImages }) {
  const host = useRef<AuthNativeView | null>(null);
  const [presented, setPresented] = useState(false);
  const dismiss = useCallback(() => setPresented(false), []);
  const controller = useEmailNativeController(host, presented, dismiss);
  const google = useOAuthSignIn("google");
  const state = { ...controller.state, kind: "init", googleReady: google.isReady };
  return (
    <AuthNativeHost
      ref={host}
      {...authFontProbes}
      {...images}
      state={state}
      layout={{ flex: 1 }}
      onEmailChange={controller.onEmailChange}
      onOTPChange={controller.onOTPChange}
      onAction={(action) => {
        if (action === "email") setPresented(true);
        else if (action === "google") google.signIn();
        else controller.onAction(action);
      }}
    />
  );
}
export function InitScreenIOS({ images }: { images: NativeAuthImages }) {
  const google = useOAuthSignIn("google");
  const state = { ...useNativeAuthState("init"), googleReady: google.isReady };
  return (
    <AuthNativeHost
      {...authFontProbes}
      {...images}
      state={state}
      layout={{ flex: 1 }}
      onAction={(action) => {
        if (action === "email") router.push("/(auth)/email");
        else if (action === "google") google.signIn();
        // Existing Apple action is intentionally empty.
      }}
    />
  );
}
