import { mobileColors } from "@/theme/colors";
// --- Theme ---

export const COLORS = {
  background: "#0c0d0e",
  surface: "rgba(255, 255, 255, 0.06)",
  surfaceHover: "rgba(255, 255, 255, 0.12)",
  textPrimary: "rgba(255, 255, 255, 0.92)",
  textSecondary: "rgba(255, 255, 255, 0.45)",
  border: "rgba(255, 255, 255, 0.14)",
  glassGradientTop: "rgba(255, 255, 255, 0.12)",
  glassGradientBottom: "rgba(255, 255, 255, 0.04)",
  accentGreen: mobileColors.matcha,
  iconDefault: "rgba(255, 255, 255, 0.7)",
  iconActive: mobileColors.matcha,
} as const;

export const SPRING = {
  damping: 24,
  stiffness: 170,
  mass: 1,
} as const;

export const SPRING_BOUNCY = {
  damping: 20,
  stiffness: 220,
  mass: 0.65,
} as const;
