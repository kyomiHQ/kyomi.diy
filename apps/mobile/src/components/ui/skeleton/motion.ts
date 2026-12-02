// Exact default withTiming easing from installed Reanimated timing.ts: Easing.inOut(Easing.quad).
export function skeletonEase(progress: number) {
  const t = Math.max(0, Math.min(1, progress));
  return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
}
export function shimmerProgress(
  elapsed: number,
  duration: number,
  delay: number,
  loop: boolean,
  reverse = true,
) {
  const cycles = Math.max(0, elapsed - delay) / Math.max(duration, 1);
  if (!loop) return skeletonEase(Math.min(1, cycles));
  const phase = cycles % (reverse ? 2 : 1);
  return skeletonEase(reverse && phase > 1 ? 2 - phase : phase);
}
