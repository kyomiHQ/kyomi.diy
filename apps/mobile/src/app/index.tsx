import { InitScreen } from "@modules/auth/init/screen";
import type { NativeAuthImages } from "@modules/auth/native-screens";
export default function IndexScreen({ images }: { images: NativeAuthImages }) {
  return <InitScreen images={images} />;
}
