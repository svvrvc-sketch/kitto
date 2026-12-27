import type { DurationPreset } from '@/types/book';

export const exchangeDurations = {
  '1_week': '7 kun',
  '2_weeks': '14 kun',
  '1_month': '1 oy',
} as const;

export type ExchangeDuration = keyof typeof exchangeDurations;
export function exchangeDuration(value?: DurationPreset): ExchangeDuration {
  return value === '1_week' || value === '1_month' ? value : '2_weeks';
}

export function durationText(value?: DurationPreset) {
  return exchangeDurations[exchangeDuration(value)];
}
