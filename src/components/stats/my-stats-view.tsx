'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Flame, Mountain, MountainSnow, Route, Timer, TrendingUp, type LucideIcon } from 'lucide-react';
import { ChoiceChips } from '@/components/ui/choice-chips';
import { BarChart, type Bar } from '@/components/stats/bar-chart';
import { formatDuration, formatElevation, formatKm } from '@/lib/format';
import type { MyStats, StatRecord } from '@/lib/stats/my-stats';
import { cn } from '@/lib/utils';

type Measure = 'km' | 'gain' | 'outings';
const TZ = 'Europe/Paris';
const card = 'flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm';

/** "My stats" (own profile only): hero totals, last 12 months chart, records, habits and averages. */
export function MyStatsView({ stats }: { stats: MyStats }) {
  const t = useTranslations('myStats');
  const locale = useLocale();
  const tag = locale.startsWith('en') ? 'en-GB' : 'fr-FR';
  const num = (n: number, digits = 0) => n.toLocaleString(tag, { maximumFractionDigits: digits, minimumFractionDigits: digits });
  const km = (m: number) => formatKm(m / 1000, locale);
  const gain = (m: number) => formatElevation(m, locale);
  const time = (s: number) => formatDuration(s / 60, locale);
  const day = (d: Date) => d.toLocaleDateString(tag, { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });

  const { totals, averages, equivalents, records, months, weekdays, dayParts, yearToDate } = stats;

  // Last 12 months: one measure at a time (never two scales on one chart).
  const [measure, setMeasure] = useState<Measure>('km');
  const [month, setMonth] = useState(months.length - 1);
  const monthName = (y: number, m: number, style: 'narrow' | 'long') =>
    new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(tag, { month: style, ...(style === 'long' ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  const value = (b: (typeof months)[number]) => (measure === 'km' ? b.distanceM : measure === 'gain' ? b.gainM : b.outings);
  const show = (b: (typeof months)[number]) => (measure === 'km' ? km(b.distanceM) : measure === 'gain' ? gain(b.gainM) : t('outings', { n: b.outings }));
  const monthBars: Bar[] = months.map((b) => ({ key: b.key, label: monthName(b.year, b.month, 'narrow'), title: monthName(b.year, b.month, 'long'), value: value(b) }));
  const sel = months[month];

  // Weekdays, Monday first (2024-01-01 was a Monday).
  const weekday = (i: number, style: 'narrow' | 'long') => new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(tag, { weekday: style, timeZone: 'UTC' });
  const topDay = weekdays.indexOf(Math.max(...weekdays));
  const [wd, setWd] = useState(topDay);
  const dayBars: Bar[] = weekdays.map((n, i) => ({ key: String(i), label: weekday(i, 'narrow'), title: weekday(i, 'long'), value: n }));
  const parts = [
    { key: 'morning', n: dayParts.morning },
    { key: 'afternoon', n: dayParts.afternoon },
    { key: 'evening', n: dayParts.evening },
  ] as const;

  const delta = yearToDate.previousDistanceM > 0 ? (yearToDate.distanceM - yearToDate.previousDistanceM) / yearToDate.previousDistanceM : null;
  const everest = equivalents.everest >= 0.1;

  const record = (icon: LucideIcon, title: string, r: StatRecord | null, show: (v: number) => string) => {
    if (!r) return null;
    const Icon = icon;
    const body = (
      <>
        <span className="flex items-center gap-2 text-small text-muted-foreground">
          <Icon aria-hidden className="size-[18px]" strokeWidth={1.75} /> {title}
        </span>
        <span className="text-stat tabular-nums">{show(r.value)}</span>
        <span className="min-w-0 truncate text-small">{r.title}</span>
        <span className="text-caption text-muted-foreground">{day(r.startsAt)}</span>
      </>
    );
    const cls = 'flex min-h-touch min-w-0 flex-col gap-1 rounded-2xl border border-border bg-card p-3 shadow-sm';
    return r.slug
      ? <Link key={title} href={`/s/${r.slug}`} className={cn(cls, 'press transition-colors duration-150 hover:bg-muted active:bg-muted')}>{body}</Link>
      : <div key={title} className={cls}>{body}</div>;
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Hero */}
      <section className="flex flex-col gap-4 rounded-2xl bg-primary p-5 text-primary-foreground shadow-md">
        <p className="text-small opacity-85">{t('sinceStart')}</p>
        <p className="text-display tabular-nums">{km(totals.distanceM)}</p>
        <dl className="grid grid-cols-3 gap-3">
          <div className="flex flex-col-reverse">
            <dt className="text-caption opacity-85">{t('gain')}</dt>
            <dd className="text-stat tabular-nums">{num(totals.gainM)}{'\u00a0'}m</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-caption opacity-85">{t('moving')}</dt>
            <dd className="text-stat tabular-nums">{totals.movingSec > 0 ? time(totals.movingSec) : '–'}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-caption opacity-85">{t('outingsWord')}</dt>
            <dd className="text-stat tabular-nums">{num(totals.outings)}</dd>
          </div>
        </dl>
        {totals.gainM > 0 && (
          <p className="flex items-center gap-2 text-body font-medium">
            <Mountain aria-hidden className="size-[18px]" strokeWidth={1.75} />
            {everest ? t('everest', { n: num(equivalents.everest, 1) }) : t('eiffel', { n: num(equivalents.eiffel, 1) })}
          </p>
        )}
      </section>

      {/* Year to date */}
      <section className={cn(card, 'flex-row items-center justify-between gap-3')}>
        <div className="flex flex-col">
          <span className="text-small text-muted-foreground">{t('yearToDate', { year: yearToDate.year })}</span>
          <span className="text-stat tabular-nums">{km(yearToDate.distanceM)}</span>
        </div>
        {delta != null && (
          <span className={cn('flex items-center gap-1 rounded-md px-2 py-1 text-small font-medium tabular-nums', delta >= 0 ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground')}>
            <TrendingUp aria-hidden className={cn('size-4', delta < 0 && '-scale-y-100')} strokeWidth={1.75} />
            {t('vsLastYear', { delta: `${delta >= 0 ? '+' : '−'}${num(Math.abs(delta) * 100)} %`, year: yearToDate.year - 1 })}
          </span>
        )}
      </section>

      {/* Last 12 months */}
      <section aria-labelledby="stats-months" className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="stats-months" className="text-heading">{t('chartTitle')}</h2>
          <ChoiceChips
            label={t('chartLabel')}
            value={measure}
            onChange={(v) => setMeasure(v as Measure)}
            choices={[{ id: 'km', label: t('chartKm') }, { id: 'gain', label: t('chartGain') }, { id: 'outings', label: t('chartOutings') }]}
          />
        </div>
        <p aria-live="polite" className="text-body font-medium tabular-nums">
          {sel && t('monthDetail', { month: monthName(sel.year, sel.month, 'long'), value: show(sel) })}
        </p>
        <BarChart bars={monthBars} selected={month} onSelect={setMonth} label={t('chartHelp')} />
        <table className="sr-only">
          <thead><tr><th>{t('tableMonth')}</th><th>{t('tableKm')}</th><th>{t('tableGain')}</th><th>{t('tableOutings')}</th></tr></thead>
          <tbody>
            {months.map((b) => (
              <tr key={b.key}><td>{monthName(b.year, b.month, 'long')}</td><td>{km(b.distanceM)}</td><td>{gain(b.gainM)}</td><td>{b.outings}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Records */}
      {(records.distance || records.gain) && (
        <section aria-labelledby="stats-records" className="flex flex-col gap-3">
          <h2 id="stats-records" className="text-heading">{t('recordsTitle')}</h2>
          <div className="grid grid-cols-2 gap-2">
            {record(Route, t('recordDistance'), records.distance, km)}
            {record(Flame, t('recordGain'), records.gain, gain)}
            {record(Timer, t('recordDuration'), records.duration, time)}
            {record(MountainSnow, t('recordAltitude'), records.altitude, (v) => `${num(v)} m`)}
          </div>
        </section>
      )}

      {/* Habits */}
      <section aria-labelledby="stats-habits" className={card}>
        <h2 id="stats-habits" className="text-heading">{t('habitsTitle')}</h2>
        <p aria-live="polite" className="text-body font-medium">
          {wd === topDay ? t('favouriteDay', { day: weekday(topDay, 'long') }) : `${weekday(wd, 'long')} · ${t('outings', { n: weekdays[wd] })}`}
        </p>
        <BarChart bars={dayBars} selected={wd} onSelect={setWd} label={t('weekdaysLabel')} height={96} />
        <div className="grid grid-cols-3 gap-2">
          {parts.map((p) => (
            <div key={p.key} className="flex flex-col gap-1 rounded-md bg-muted p-2">
              <span className="text-caption text-muted-foreground">{t(p.key)}</span>
              <span className="text-stat tabular-nums">{num(totals.outings ? (p.n / totals.outings) * 100 : 0)}{' '}%</span>
            </div>
          ))}
        </div>
        {stats.bestWeekStreak > 1 && (
          <p className="flex items-center gap-2 text-body">
            <Flame aria-hidden className="size-[18px] text-primary" strokeWidth={1.75} />
            <span className="text-muted-foreground">{t('streakLabel')}</span>
            <span className="font-medium">{t('streak', { n: stats.bestWeekStreak })}</span>
          </p>
        )}
      </section>

      {/* Averages */}
      <section aria-labelledby="stats-avg" className="flex flex-col gap-3">
        <h2 id="stats-avg" className="text-heading">{t('averagesTitle')}</h2>
        <dl className="grid grid-cols-2 gap-2">
          {[
            [km(averages.distanceM), t('perOuting')],
            [gain(averages.gainM), t('perOuting')],
            averages.speedKmh != null ? [t('kmh', { n: num(averages.speedKmh, 1) }), t('speed')] : null,
            [t('mPerKm', { n: num(averages.gainPerKm) }), t('gainPerKm')],
          ].filter((x): x is string[] => !!x).map(([v, l], i) => (
            <div key={i} className="flex flex-col-reverse gap-1 rounded-2xl border border-border bg-card p-3 shadow-sm">
              <dt className="text-small text-muted-foreground">{l}</dt>
              <dd className="text-stat tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
