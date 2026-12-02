import { Platform } from "nitro-ui-core";
import {
  InitScreenIOS,
  InitScreenAndroid,
  type NativeAuthImages,
} from "@modules/auth/native-screens";
const NativeInitScreen = Platform.select({ ios: InitScreenIOS, android: InitScreenAndroid });
/** Images are loaded once by app startup and reused across the current auth flow. */
export function InitScreen({ images }: { images: NativeAuthImages }) {
  return <NativeInitScreen images={images} />;
}
