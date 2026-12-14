'use client';

import { type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';

/** `label` = short axis label, `title` = full name read by screen readers. */
export type Bar = { key: string; label: string; title: string; value: number };

/**
 * Single-series bar chart (one hue, no legend): the selected bar is solid `primary`, the others faded.
 * Tap, drag or hover anywhere on the plot selects the closest column (hit area = the whole column, not the bar);
 * focus + left/right arrows do the same from the keyboard. The caller shows the selected value (`aria-live`).
 */
export function BarChart({
  bars,
  selected,
  onSelect,
  label,
  height = 140,
}: {
  bars: Bar[];
  selected: number;
  onSelect: (index: number) => void;
  label: string;
  height?: number;
}) {
  const max = Math.max(...bars.map((b) => b.value), 0);
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((e.clientX - r.left) / r.width) * bars.length);
    onSelect(Math.min(bars.length - 1, Math.max(0, i)));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    onSelect(Math.min(bars.length - 1, Math.max(0, selected + step)));
  };
  return (
    <div className="flex flex-col gap-1">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={bars.length - 1}
        aria-valuenow={selected}
        aria-valuetext={bars[selected]?.title}
        onPointerDown={pick}
        onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) pick(e); }}
        onKeyDown={onKey}
        className="flex touch-pan-y items-end gap-0.5 rounded-md border-b border-border"
        style={{ height }}
      >
        {bars.map((b, i) => {
          const h = max > 0 ? (b.value / max) * (height - 8) : 0;
          return (
            <div key={b.key} className="flex h-full flex-1 items-end justify-center">
              <div
                className={cn(
                  'w-full max-w-8 rounded-t-sm transition-colors duration-150 ease-out',
                  b.value > 0 ? (i === selected ? 'bg-primary' : 'bg-primary/35') : 'bg-border',
                )}
                style={{ height: b.value > 0 ? Math.max(h, 3) : 2 }}
              />
            </div>
          );
        })}
      </div>
      <div aria-hidden className="flex gap-0.5">
        {bars.map((b, i) => (
          <span key={b.key} className={cn('flex-1 text-center text-caption', i === selected ? 'font-medium text-foreground' : 'text-muted-foreground')}>
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
