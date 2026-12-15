export interface Slot {
  readonly from: number;
  readonly to: number;
  readonly verb: string;
  readonly until: number;
}

/** Hour (0–23) and minute in `timeZone`, independent of the visitor's zone. */
export function zonedTime(date: Date, timeZone: string): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { hour: get('hour') % 24, minute: get('minute') };
}

/** 13 → "1PM", 0 or 24 → "midnight", 12 → "noon". */
export function hourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return 'midnight';
  if (h === 12) return 'noon';
  return h < 12 ? `${h}AM` : `${h - 12}PM`;
}

export function statusAt(
  date: Date,
  schedule: readonly Slot[],
  timeZone: string,
): { verb: string; until: string } {
  const { hour } = zonedTime(date, timeZone);
  const slot = schedule.find((s) => hour >= s.from && hour < s.to) ?? schedule[0];
  return { verb: slot.verb, until: `Until ${hourLabel(slot.until)}` };
}

/** "14:05" in `timeZone`. */
export function clockAt(date: Date, timeZone: string): string {
  const { hour, minute } = zonedTime(date, timeZone);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
