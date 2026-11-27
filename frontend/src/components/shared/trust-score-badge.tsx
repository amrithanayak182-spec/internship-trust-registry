import React from 'react';
import { cn, getTrustScoreColor } from '@/lib/utils';

interface TrustScorePillProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
}

export function TrustScorePill({ score, size = 'md' }: TrustScorePillProps) {
  const palette = getTrustScoreColor(score);

  if (size === 'lg') {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-2xl border px-5 py-4 text-center',
          palette.bg
        )}
      >
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Trust Score
        </span>
        <span className={cn('mt-1 text-4xl font-bold tracking-tight', palette.text)}>
          {Math.round(score)}
          <span className="text-lg font-medium text-slate-400">/100</span>
        </span>
        <span className={cn('mt-1 text-xs font-semibold', palette.text)}>
          {palette.label}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold',
        palette.bg,
        palette.text
      )}
    >
      <span>{Math.round(score)}/100</span>
      {size === 'md' && <span className="text-[11px] opacity-80">• {palette.label}</span>}
    </div>
  );
}
