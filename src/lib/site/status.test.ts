import { describe, expect, it } from 'vitest';
import { copy } from '../../data/copy';
import { clockAt, hourLabel, statusAt } from './status';

const IST = 'Asia/Kolkata';
const schedule = copy.status.schedule;

describe('hourLabel', () => {
  it('names midnight and noon, and uses 12-hour labels otherwise', () => {
    expect(hourLabel(0)).toBe('midnight');
    expect(hourLabel(24)).toBe('midnight');
    expect(hourLabel(12)).toBe('noon');
    expect(hourLabel(7)).toBe('7AM');
    expect(hourLabel(19)).toBe('7PM');
  });
});

describe('statusAt', () => {
  it('reads the hour in IST, not in the runner zone', () => {
    // 2026-12-15 08:30 UTC is 14:00 IST.
    const s = statusAt(new Date('2026-12-15T08:30:00Z'), schedule, IST);
    expect(s.verb).toBe('is shipping');
    expect(s.until).toBe('Until 7PM');
  });

  it('covers the small hours', () => {
    // 20:00 UTC is 01:30 IST the next day.
    const s = statusAt(new Date('2026-12-15T20:00:00Z'), schedule, IST);
    expect(s.verb).toBe('is asleep');
    expect(s.until).toBe('Until 7AM');
  });

  it('covers the last slot of the day', () => {
    // 17:00 UTC is 22:30 IST.
    const s = statusAt(new Date('2026-12-15T17:00:00Z'), schedule, IST);
    expect(s.until).toBe('Until midnight');
  });

  it('has a slot for every hour', () => {
    for (let h = 0; h < 24; h++) {
      expect(schedule.some((s) => h >= s.from && h < s.to)).toBe(true);
    }
  });
});

describe('clockAt', () => {
  it('pads hours and minutes', () => {
    expect(clockAt(new Date('2026-12-15T20:35:00Z'), IST)).toBe('02:05');
  });
});
