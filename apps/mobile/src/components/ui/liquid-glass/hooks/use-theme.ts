import { useColorScheme } from "nitro-ui-renderer";
import { getMobileSurfaceTheme, type MobileSurfaceTheme } from "@/theme/surfaces";

type Theme = {
  colors: MobileSurfaceTheme;
  scheme: "dark" | "light";
};

export function useTheme(): Theme {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return { colors: getMobileSurfaceTheme(scheme), scheme };
}
