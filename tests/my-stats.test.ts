import { describe, expect, it } from 'vitest';
import { buildMyStats, parisParts, type StatOuting } from '@/lib/stats/my-stats';

// "My stats": totals, records, last 12 months, habits, streaks and year-to-date comparison.
const now = new Date('2026-12-14T12:00:00Z');
let n = 0;
const o = (iso: string, km: number, gain: number, extra: Partial<StatOuting> = {}): StatOuting => ({
  slug: `s${++n}`, title: `Ride ${n}`, startsAt: new Date(iso), distanceM: km * 1000, gainM: gain, movingSec: null, maxEle: null, mine: true, ...extra,
});

describe('buildMyStats', () => {
  it('empty: zeros, no record, 12 empty months ending with the current one', () => {
    const s = buildMyStats([], now);
    expect(s.totals).toEqual({ outings: 0, distanceM: 0, gainM: 0, movingSec: 0, timedOutings: 0 });
    expect(s.records.distance).toBeNull();
    expect(s.averages.speedKmh).toBeNull();
    expect(s.months).toHaveLength(12);
    expect(s.months[0].key).toBe('2026-01');
    expect(s.months[11].key).toBe('2026-12');
    expect(s.bestWeekStreak).toBe(0);
  });

  it('totals, averages, Everest equivalent and speed from timed rides only', () => {
    const s = buildMyStats([
      o('2026-12-05T08:00:00Z', 30, 900, { movingSec: 2 * 3600 }),
      o('2026-11-07T08:00:00Z', 20, 8849 - 900),
    ], now);
    expect(s.totals.distanceM).toBe(50_000);
    expect(s.totals.movingSec).toBe(7200);
    expect(s.totals.timedOutings).toBe(1);
    expect(s.averages.distanceM).toBe(25_000);
    expect(s.averages.speedKmh).toBe(15);
    expect(s.averages.gainPerKm).toBeCloseTo(8849 / 50);
    expect(s.equivalents.everest).toBeCloseTo(1);
  });

  it('records keep the outing, without a link when I did not organise it', () => {
    const s = buildMyStats([
      o('2026-10-01T08:00:00Z', 40, 500, { title: 'Long', mine: false, maxEle: 1200 }),
      o('2026-10-08T08:00:00Z', 20, 1500, { title: 'Steep', movingSec: 5000, maxEle: 1700 }),
    ], now);
    expect(s.records.distance).toMatchObject({ title: 'Long', slug: null, value: 40_000 });
    expect(s.records.gain?.title).toBe('Steep');
    expect(s.records.gain?.slug).toMatch(/^s\d+$/);
    expect(s.records.duration?.value).toBe(5000);
    expect(s.records.altitude?.value).toBe(1700);
  });

  it('months, weekdays and day parts in Europe/Paris time', () => {
    // 2026-11-30T23:30Z = Tuesday 1 December 00:30 in Paris.
    const s = buildMyStats([
      o('2026-11-30T23:30:00Z', 10, 100),
      o('2026-12-05T13:00:00Z', 15, 200), // Saturday 14:00
      o('2025-11-15T17:30:00Z', 99, 0), // older than 12 months: not in the bars
    ], now);
    const dec = s.months.find((m) => m.key === '2026-12')!;
    expect(dec.outings).toBe(2);
    expect(dec.distanceM).toBe(25_000);
    expect(s.months.reduce((a, m) => a + m.outings, 0)).toBe(2);
    expect(s.weekdays[1]).toBe(1); // Tuesday
    expect(s.weekdays[5]).toBe(2); // two Saturdays
    expect(s.dayParts).toEqual({ morning: 1, afternoon: 1, evening: 1 });
  });

  it('best streak of consecutive Monday-based weeks', () => {
    const s = buildMyStats([
      o('2026-09-07T08:00:00Z', 1, 0), // Mon week A
      o('2026-09-13T08:00:00Z', 1, 0), // Sun week A
      o('2026-09-14T08:00:00Z', 1, 0), // week B
      o('2026-09-21T08:00:00Z', 1, 0), // week C
      o('2026-10-12T08:00:00Z', 1, 0), // gap
    ], now);
    expect(s.bestWeekStreak).toBe(3);
  });

  it('year to date compares with the same span of last year', () => {
    const s = buildMyStats([
      o('2026-03-01T08:00:00Z', 30, 0),
      o('2025-06-01T08:00:00Z', 20, 0),
      o('2025-12-20T08:00:00Z', 50, 0), // after 14 December: not in last year's span
    ], now);
    expect(s.yearToDate).toEqual({ year: 2026, distanceM: 30_000, previousDistanceM: 20_000 });
  });

  it('parisParts handles summer time', () => {
    expect(parisParts(new Date('2026-07-04T22:30:00Z'))).toMatchObject({ day: 5, hour: 0, weekday: 6 });
  });
});
