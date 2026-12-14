import { and, eq, inArray } from 'drizzle-orm';
import type { Db } from '@/db';
import { outing, outingRide } from '@/db/schema';
import { listClaimedHistory, listHistory } from '@/lib/outings/history';

// "My stats" page: everything the signed-in user rode, turned into totals, records, monthly bars and habits.
// The loader reads the database; `buildMyStats` is pure (tested in tests/my-stats.test.ts).

export const EVEREST_M = 8849;
export const EIFFEL_M = 330;
const TZ = 'Europe/Paris';

/** One completed outing of mine. Ridden track figures win over the planned track when I sent one. */
export type StatOuting = {
  slug: string;
  title: string;
  startsAt: Date;
  distanceM: number;
  gainM: number;
  /** Moving time of my ridden track, null without a timed track. */
  movingSec: number | null;
  /** Highest point of the planned track, null if unknown. */
  maxEle: number | null;
  /** True when I organised it (the `/s/<slug>` page is mine to open). */
  mine: boolean;
};

export type StatRecord = { slug: string | null; title: string; startsAt: Date; value: number };
export type MonthBar = { key: string; year: number; month: number; distanceM: number; gainM: number; outings: number };

export type MyStats = {
  totals: { outings: number; distanceM: number; gainM: number; movingSec: number; timedOutings: number };
  averages: { distanceM: number; gainM: number; gainPerKm: number; speedKmh: number | null };
  equivalents: { everest: number; eiffel: number };
  records: { distance: StatRecord | null; gain: StatRecord | null; duration: StatRecord | null; altitude: StatRecord | null };
  /** Last 12 months, oldest first, the current month last. */
  months: MonthBar[];
  /** Outings per weekday, Monday first. */
  weekdays: number[];
  /** Outings by start time: before noon, noon–6 pm, after 6 pm. */
  dayParts: { morning: number; afternoon: number; evening: number };
  /** Longest run of consecutive weeks (Monday-based) with at least one outing. */
  bestWeekStreak: number;
  /** This calendar year up to today vs the same span of last year. */
  yearToDate: { year: number; distanceM: number; previousDistanceM: number };
};

type Parts = { year: number; month: number; day: number; weekday: number; hour: number };
const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', hourCycle: 'h23',
});
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Calendar parts of a date in Europe/Paris (weekday 0 = Monday). */
export function parisParts(d: Date): Parts {
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  return { year: +p.year, month: +p.month, day: +p.day, weekday: WEEKDAYS.indexOf(p.weekday), hour: +p.hour };
}

/** Monday-based week number since the epoch (1970-01-01 was a Thursday). */
function weekIndex(p: Parts): number {
  return Math.floor((Date.UTC(p.year, p.month - 1, p.day) / 86_400_000 + 3) / 7);
}

function best(list: StatOuting[], value: (o: StatOuting) => number | null): StatRecord | null {
  let top: StatRecord | null = null;
  for (const o of list) {
    const v = value(o);
    if (v == null || v <= 0) continue;
    if (!top || v > top.value) top = { slug: o.mine ? o.slug : null, title: o.title, startsAt: o.startsAt, value: v };
  }
  return top;
}

export function buildMyStats(list: StatOuting[], now = new Date()): MyStats {
  const distanceM = list.reduce((s, o) => s + o.distanceM, 0);
  const gainM = list.reduce((s, o) => s + o.gainM, 0);
  const timed = list.filter((o) => o.movingSec != null && o.movingSec > 0);
  const movingSec = timed.reduce((s, o) => s + o.movingSec!, 0);
  const timedDistance = timed.reduce((s, o) => s + o.distanceM, 0);
  const n = list.length;

  const today = parisParts(now);
  const months: MonthBar[] = [];
  for (let i = 11; i >= 0; i--) {
    const idx = today.year * 12 + (today.month - 1) - i;
    const year = Math.floor(idx / 12);
    const month = (idx % 12) + 1;
    months.push({ key: `${year}-${String(month).padStart(2, '0')}`, year, month, distanceM: 0, gainM: 0, outings: 0 });
  }
  const byKey = new Map(months.map((m) => [m.key, m]));
  const weekdays = [0, 0, 0, 0, 0, 0, 0];
  const dayParts = { morning: 0, afternoon: 0, evening: 0 };
  const weeks = new Set<number>();
  let ytd = 0;
  let prevYtd = 0;
  const todayKey = today.month * 100 + today.day;

  for (const o of list) {
    const p = parisParts(o.startsAt);
    const m = byKey.get(`${p.year}-${String(p.month).padStart(2, '0')}`);
    if (m) { m.distanceM += o.distanceM; m.gainM += o.gainM; m.outings++; }
    weekdays[p.weekday]++;
    if (p.hour < 12) dayParts.morning++; else if (p.hour < 18) dayParts.afternoon++; else dayParts.evening++;
    weeks.add(weekIndex(p));
    if (p.year === today.year) ytd += o.distanceM;
    else if (p.year === today.year - 1 && p.month * 100 + p.day <= todayKey) prevYtd += o.distanceM;
  }

  let bestWeekStreak = 0;
  let run = 0;
  let last = Number.NEGATIVE_INFINITY;
  for (const w of [...weeks].sort((a, b) => a - b)) {
    run = w === last + 1 ? run + 1 : 1;
    last = w;
    bestWeekStreak = Math.max(bestWeekStreak, run);
  }

  return {
    totals: { outings: n, distanceM, gainM, movingSec, timedOutings: timed.length },
    averages: {
      distanceM: n ? distanceM / n : 0,
      gainM: n ? gainM / n : 0,
      gainPerKm: distanceM > 0 ? gainM / (distanceM / 1000) : 0,
      speedKmh: movingSec > 0 ? timedDistance / 1000 / (movingSec / 3600) : null,
    },
    equivalents: { everest: gainM / EVEREST_M, eiffel: gainM / EIFFEL_M },
    records: {
      distance: best(list, (o) => o.distanceM),
      gain: best(list, (o) => o.gainM),
      duration: best(list, (o) => o.movingSec),
      altitude: best(list, (o) => o.maxEle),
    },
    months,
    weekdays,
    dayParts,
    bestWeekStreak,
    yearToDate: { year: today.year, distanceM: ytd, previousDistanceM: prevYtd },
  };
}

/** My completed outings (organised + joined through a linked invitation), with my ridden track when I sent one. */
export function loadMyStatOutings(db: Db, userId: string, now = new Date()): StatOuting[] {
  const own = listHistory(db, userId, now).entries;
  const claimed = listClaimedHistory(db, userId, now);
  const ownSlugs = new Set(own.map((e) => e.slug));
  const slugs = [...ownSlugs, ...claimed.map((c) => c.slug).filter((s) => !ownSlugs.has(s))];
  if (!slugs.length) return [];
  const rows = db.select({ id: outing.id, slug: outing.slug, title: outing.title, startsAt: outing.startsAt, snap: outing.trackSnapshot })
    .from(outing).where(inArray(outing.slug, slugs)).all();
  const rides = db.select({ outingId: outingRide.outingId, distanceM: outingRide.distanceM, gainM: outingRide.gainM, movingSec: outingRide.movingSec })
    .from(outingRide).where(and(eq(outingRide.authorUserId, userId), inArray(outingRide.outingId, rows.map((r) => r.id)))).all();
  const rideBy = new Map(rides.map((r) => [r.outingId, r]));
  return rows.map((r) => {
    const ride = rideBy.get(r.id);
    return {
      slug: r.slug,
      title: r.title,
      startsAt: r.startsAt,
      distanceM: ride?.distanceM ?? r.snap.distanceM,
      gainM: ride?.gainM ?? r.snap.elevationGainM ?? 0,
      movingSec: ride?.movingSec ?? null,
      maxEle: r.snap.maxEle ?? null,
      mine: ownSlugs.has(r.slug),
    };
  });
}
