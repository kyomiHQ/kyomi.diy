import { EmailScreen } from "@modules/auth/email/screen";
import type { NativeAuthImages } from "@modules/auth/native-screens";
export default function EmailRoute({ images }: { images: NativeAuthImages }) {
  return <EmailScreen images={images} />;
}
