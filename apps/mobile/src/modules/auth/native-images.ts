import type { NativeAuthImages } from "@modules/auth/native-screens";
import logo from "@/components/icons/assets/brand/pages.svg";
import google from "@/components/icons/assets/brand/google.svg";
import apple from "@/components/icons/assets/brand/apple.svg";
import lock from "@/components/icons/assets/blode/LockNativeIcon.svg";
let images: Promise<NativeAuthImages> | undefined;
/** The original four images are decoded once, then shared by init and email native screens. */
export function loadNativeAuthImages(): Promise<NativeAuthImages> {
  return (images ??= Promise.all([
    logo.loadImage(),
    google.loadImage(),
    apple.loadImage(),
    lock.loadImage(),
  ]).then(([logo, google, apple, lock]) => ({ logo, google, apple, lock })));
}
