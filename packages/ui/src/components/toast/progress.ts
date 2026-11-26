import type { ToastObject } from "@base-ui/react/toast";

export type ToastProgressData = {
  progress?: {
    value: number;
    max: number;
    label?: string;
    showCount?: boolean;
  };
};

export function getToastProgress(
  toast: ToastObject<Record<string, unknown>>,
): ToastProgressData["progress"] | null {
  const progress = (toast.data as ToastProgressData | undefined)?.progress;
  if (!progress || !Number.isFinite(progress.value) || !Number.isFinite(progress.max)) {
    return null;
  }
  if (progress.max <= 0) {
    return null;
  }
  return progress;
}

/**
 * The count shown at a toast's end, e.g. 4 of 10, split so only the value morphs: torph rolls a
 * bare number by place value, while `4/10` is not a number to it and would only cross-fade.
 * Finished work never reads past its total.
 */
export function toastProgressCount(progress: NonNullable<ToastProgressData["progress"]>) {
  const total = Math.ceil(progress.max);
  return { value: Math.min(Math.max(Math.round(progress.value), 0), total), total };
}
