import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
// Keyboard API: https://nitro-ui.com/docs/keyboard
import { Keyboard, type TextInputRef } from "nitro-ui-renderer";
import { nativePlatform } from "@lib/platform";
import { isValidEmail } from "@pages/reader/schemas/auth";
import { authClient } from "@/lib/auth";
import { OTP_LENGTH } from "../constants";

export type NativeStringState = {
  set: (value: string) => void;
  value: string;
  onChange: ((value: string) => void) | null;
};

/** The original normalization remains shared by both the native edit filter and auth state. */
export function normalizeOTP(value: string): string {
  return value.replace(/\D/g, "").slice(0, OTP_LENGTH);
}

/** Keep the existing string-state contract, localized to the two auth fields. */
export function useEmailInput(
  input: RefObject<Pick<TextInputRef, "setText"> | null>,
): NativeStringState {
  return useMemo(() => {
    let value = "";
    const state: NativeStringState = {
      get value() {
        return value;
      },
      onChange: null,
      set(next) {
        value = next;
        // Stock setText preserves selection and defers writes while the keyboard is composing.
        input.current?.setText(next);
        state.onChange?.(next);
      },
    };
    return state;
  }, [input]);
}

// Keep listener assignment outside the hook body as in the existing implementation.
function setOnChange(state: NativeStringState, listener: NativeStringState["onChange"]) {
  state.onChange = listener;
}

type UseEmailAuthOptions = {
  readonly email: NativeStringState;
  readonly focusEmail?: () => void;
  readonly focusOTP?: () => void;
  readonly isPresented: boolean;
  readonly onDismiss: () => void;
  readonly otp: NativeStringState;
};

export function useEmailAuth({
  email,
  focusEmail,
  focusOTP,
  isPresented,
  onDismiss,
  otp,
}: UseEmailAuthOptions) {
  const shouldReduceMotion = useSyncExternalStore(
    (callback) => {
      const subscription = nativePlatform.addReduceMotionListener(callback);
      return () => subscription.remove();
    },
    () => nativePlatform.isReduceMotionEnabled(),
  );
  // Async results must not update a dismissed sheet.
  const isMountedRef = useRef(true);
  const isPresentedRef = useRef(isPresented);
  const shouldFocusEmailRef = useRef(false);
  const [otpValue, setOTPValue] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invalidStep, setInvalidStep] = useState<"email" | "otp" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showErrorAlert, setShowErrorAlert] = useState(false);

  function reset() {
    if (!isMountedRef.current) return;
    setStep("email");
    setIsSubmitting(false);
    setInvalidStep(null);
    setErrorMessage(null);
    setShowErrorAlert(false);
    setOTPValue("");
  }

  function reportInvalid(nextInvalidStep: "email" | "otp", message?: string | null) {
    setInvalidStep(nextInvalidStep);
    setShowErrorAlert(true);
    setErrorMessage(
      message ??
        (nextInvalidStep === "email"
          ? "Enter a valid email address."
          : "Invalid verification code."),
    );
  }

  const clearError = useCallback(() => {
    setInvalidStep(null);
    setErrorMessage(null);
    setShowErrorAlert(false);
  }, []);

  const handleWillDismiss = useCallback(() => {
    isPresentedRef.current = false;
  }, []);

  function handleDismiss() {
    if (!isMountedRef.current) return;
    isPresentedRef.current = false;
    void Keyboard.dismiss().catch(() => undefined);
    reset();
    onDismiss();
  }

  function handleUseDifferentEmail() {
    shouldFocusEmailRef.current = true;
    setStep("email");
    clearError();
    setOTPValue("");
    otp.set("");
  }

  function handleEmailChange() {
    if (invalidStep === "email" || errorMessage) clearError();
  }

  const handleOTPChange = useCallback(
    (typedValue: string) => {
      const digitsOnly = normalizeOTP(typedValue);
      if (invalidStep === "otp" || errorMessage) clearError();
      otp.set(digitsOnly);
      setOTPValue(digitsOnly);
    },
    [clearError, errorMessage, invalidStep, otp],
  );

  // Native TextInput changes, autofill and programmatic reset share the existing string-state seam.
  // NitroUI already runs this callback on the React runtime; no worklet/JS bridge is required.
  useEffect(() => {
    setOnChange(otp, (value: string) => {
      setOTPValue(value ?? "");
    });
    return () => setOnChange(otp, null);
  }, [otp]);

  function handleErrorAlertChange(isPresented: boolean) {
    if (!isPresented) setShowErrorAlert(false);
  }

  function handleSendCode() {
    if (isSubmitting) return;
    const normalizedEmail = email.value.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      reportInvalid("email", "Enter a valid email address.");
      focusEmail?.();
      return;
    }
    setIsSubmitting(true);
    clearError();
    void authClient.emailOtp
      .sendVerificationOtp({
        email: normalizedEmail,
        type: "sign-in",
      })
      .then(
        ({ error: sendError }: { error?: { message?: string } | null }) => {
          if (!isMountedRef.current || !isPresentedRef.current) return;
          setIsSubmitting(false);
          if (sendError) {
            reportInvalid("email", sendError.message?.trim() || "Could not send sign-in code.");
            focusEmail?.();
            return;
          }
          setStep("otp");
        },
        () => {
          if (!isMountedRef.current || !isPresentedRef.current) return;
          setIsSubmitting(false);
          reportInvalid("email", "Unable to connect to server. Check your connection.");
          focusEmail?.();
        },
      );
  }

  function handleVerifyCode(code: string) {
    if (isSubmitting) return;
    if (code.length !== OTP_LENGTH) {
      reportInvalid("otp", "Code must be 6 digits.");
      focusOTP?.();
      return;
    }
    const normalizedEmail = email.value.trim().toLowerCase();
    setIsSubmitting(true);
    clearError();
    void authClient.signIn
      .emailOtp({
        email: normalizedEmail,
        otp: code,
      })
      .then(
        ({ error: verifyError }: { error?: { message?: string } | null }) => {
          if (!isMountedRef.current || !isPresentedRef.current) return;
          setIsSubmitting(false);
          if (verifyError) {
            reportInvalid("otp", verifyError.message?.trim() || "Invalid verification code.");
            focusOTP?.();
            return;
          }
          isPresentedRef.current = false;
          void Keyboard.dismiss().catch(() => undefined);
          onDismiss();
        },
        () => {
          if (!isMountedRef.current || !isPresentedRef.current) return;
          setIsSubmitting(false);
          reportInvalid("otp", "Unable to connect to server. Check your connection.");
          focusOTP?.();
        },
      );
  }

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    isPresentedRef.current = isPresented;
  }, [isPresented]);

  useEffect(() => {
    if (!isPresented) return;
    // The code field is not focused programmatically: iOS only inserts a tapped
    // one-time-code suggestion into a field the user focused, so entry starts with a tap.
    if (step === "otp") return;
    if (shouldFocusEmailRef.current) {
      shouldFocusEmailRef.current = false;
      focusEmail?.();
    }
  }, [focusEmail, isPresented, step]);

  return {
    errorMessage,
    handleDismiss,
    handleWillDismiss,
    handleEmailChange,
    handleErrorAlertChange,
    handleOTPChange,
    handleSendCode,
    handleUseDifferentEmail,
    handleVerifyCode,
    isEmailInvalid: invalidStep === "email",
    isEmailStep: step === "email",
    showErrorAlert,
    isOTPInvalid: invalidStep === "otp",
    isSubmitting,
    otpValue,
    shouldReduceMotion,
  };
}
