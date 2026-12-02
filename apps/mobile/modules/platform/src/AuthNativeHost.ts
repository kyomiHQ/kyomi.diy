import { registerView, viewPropsSetters, type SharedViewProps } from "nitro-ui-renderer";
import type { RefAttributes } from "react";
import type { Image, Label } from "nitro-ui-renderer/hybrids";
import { AuthNativeView, type AuthViewState } from "./AuthNativeView.nitro";
export interface AuthNativeProps extends SharedViewProps, RefAttributes<AuthNativeView> {
  regularFontProbe?: Label;
  mediumFontProbe?: Label;
  semiboldFontProbe?: Label;
  state: AuthViewState;
  logo?: Image;
  google?: Image;
  apple?: Image;
  lock?: Image;
  onAction?: (action: string) => void;
  onEmailChange?: (value: string) => void;
  onOTPChange?: (value: string) => void;
}
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    AuthNativeHost: { view: AuthNativeView; props: AuthNativeProps };
  }
}
export const AuthNativeHost = registerView("AuthNativeHost", () => new AuthNativeView(), {
  ...viewPropsSetters,
  regularFontProbe: (view, value) => {
    view.regularFontProbe = value;
  },
  mediumFontProbe: (view, value) => {
    view.mediumFontProbe = value;
  },
  semiboldFontProbe: (view, value) => {
    view.semiboldFontProbe = value;
  },
  state: (view, value) => {
    view.state = value;
  },
  logo: (view, value) => {
    view.logo = value;
  },
  google: (view, value) => {
    view.google = value;
  },
  apple: (view, value) => {
    view.apple = value;
  },
  lock: (view, value) => {
    view.lock = value;
  },
  onAction: (view, value) => {
    view.onAction = value;
  },
  onEmailChange: (view, value) => {
    view.onEmailChange = value;
  },
  onOTPChange: (view, value) => {
    view.onOTPChange = value;
  },
});
