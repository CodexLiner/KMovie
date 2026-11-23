import React from 'react';

/**
 * Primitive skeleton element with soft pulsing animation
 */
export const Skeleton: React.FC<{ className?: string; style?: React.CSSProperties }> = ({
  className = '',
  style,
}) => {
  return (
    <div
      className={`animate-pulse bg-slate-200/70 rounded ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
};

/**
 * Movie Listing Table skeleton loader
 */
export const MovieTableSkeleton: React.FC<{ rows?: number }> = ({ rows = 8 }) => {
  return (
    <tbody className="divide-y divide-slate-100 bg-white">
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="animate-pulse">
          {/* Checkbox */}
          <td className="w-10 px-4 py-3">
            <Skeleton className="h-3.5 w-3.5 rounded" />
          </td>

          {/* Poster */}
          <td className="w-12 px-2 py-3">
            <Skeleton className="h-12 w-8 rounded-md bg-slate-200" />
          </td>

          {/* Title & Metadata */}
          <td className="px-4 py-3 min-w-[200px]">
            <Skeleton className="h-4 w-3/4 rounded" />
            <Skeleton className="mt-1.5 h-3 w-1/2 rounded bg-slate-200/50" />
          </td>

          {/* Year */}
          <td className="px-3 py-3">
            <Skeleton className="h-3.5 w-10 rounded" />
          </td>

          {/* Runtime */}
          <td className="px-3 py-3">
            <Skeleton className="h-3.5 w-12 rounded" />
          </td>

          {/* Language */}
          <td className="px-3 py-3">
            <Skeleton className="h-3.5 w-8 rounded" />
          </td>

          {/* Genres */}
          <td className="px-3 py-3">
            <div className="flex gap-1">
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-5 w-12 rounded-full hidden sm:inline-block" />
            </div>
          </td>

          {/* Quality */}
          <td className="px-3 py-3">
            <Skeleton className="h-5 w-12 rounded-md" />
          </td>

          {/* Video Processing */}
          <td className="px-3 py-3">
            <Skeleton className="h-5 w-20 rounded-full" />
          </td>

          {/* Publication Status */}
          <td className="px-3 py-3">
            <Skeleton className="h-5 w-16 rounded-full" />
          </td>

          {/* Tier */}
          <td className="px-3 py-3">
            <Skeleton className="h-3.5 w-12 rounded" />
          </td>

          {/* Last Updated */}
          <td className="px-4 py-3">
            <Skeleton className="h-3.5 w-16 rounded" />
          </td>

          {/* Actions */}
          <td className="px-4 py-3 text-right">
            <div className="flex items-center justify-end gap-1">
              <Skeleton className="h-7 w-7 rounded-lg" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
          </td>
        </tr>
      ))}
    </tbody>
  );
};

/**
 * Generic Table Rows skeleton loader
 */
export const TableRowsSkeleton: React.FC<{ columns: number; rows?: number }> = ({
  columns,
  rows = 6,
}) => {
  return (
    <tbody className="divide-y divide-slate-100 bg-white">
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="animate-pulse">
          {Array.from({ length: columns }).map((_, c) => (
            <td key={c} className="px-4 py-3.5">
              <Skeleton
                className={`h-3.5 rounded ${
                  c === 0
                    ? 'w-3/4'
                    : c === columns - 1
                    ? 'w-12 ml-auto'
                    : c % 2 === 0
                    ? 'w-1/2'
                    : 'w-2/3'
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
};

/**
 * Overview dashboard skeleton loader
 */
export const OverviewSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200/80">
        <div>
          <Skeleton className="h-6 w-48 rounded" />
          <Skeleton className="mt-1 h-3.5 w-72 rounded bg-slate-200/60" />
        </div>
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24 rounded" />
              <Skeleton className="h-9 w-9 rounded-lg" />
            </div>
            <Skeleton className="h-8 w-20 rounded" />
            <Skeleton className="h-3 w-32 rounded bg-slate-200/60" />
          </div>
        ))}
      </div>

      {/* Quick Rails / Action Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs flex items-center gap-3.5"
          >
            <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="h-3 w-44 rounded bg-slate-200/60" />
            </div>
          </div>
        ))}
      </div>

      {/* Split Section: Table + Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Activity / Trending Table */}
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-3 w-20 rounded" />
          </div>
          <div className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <div className="flex items-center gap-3 flex-1">
                  <Skeleton className="h-10 w-7 rounded bg-slate-200 shrink-0" />
                  <div className="space-y-1.5 flex-1 max-w-sm">
                    <Skeleton className="h-3.5 w-3/4 rounded" />
                    <Skeleton className="h-3 w-1/2 rounded bg-slate-200/60" />
                  </div>
                </div>
                <Skeleton className="h-4 w-16 rounded" />
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Col: Platform Health & Storage */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs space-y-4">
          <Skeleton className="h-4 w-36 rounded" />
          <div className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-20 rounded" />
                <Skeleton className="h-3 w-12 rounded" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-3 w-14 rounded" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-3 w-16 rounded" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          </div>
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <Skeleton className="h-3.5 w-32 rounded" />
            <Skeleton className="h-16 w-full rounded-lg bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Movie Details Page skeleton loader
 */
export const MovieDetailsSkeleton: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Top Navigation / Breadcrumbs */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-20 rounded-lg" />
          <Skeleton className="h-4 w-4 rounded" />
          <Skeleton className="h-4 w-36 rounded" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24 rounded-lg" />
          <Skeleton className="h-8 w-28 rounded-lg" />
        </div>
      </div>

      {/* Header Banner: Poster + Main Info */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-6">
          {/* Poster */}
          <Skeleton className="aspect-[2/3] w-36 sm:w-44 rounded-xl bg-slate-200 shrink-0 shadow-sm" />

          {/* Details */}
          <div className="flex-1 space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>

            <Skeleton className="h-7 w-3/4 rounded" />
            <Skeleton className="h-4 w-1/3 rounded bg-slate-200/60" />

            <div className="flex flex-wrap gap-4 pt-1">
              <Skeleton className="h-4 w-20 rounded" />
              <Skeleton className="h-4 w-16 rounded" />
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="h-4 w-20 rounded" />
            </div>

            <div className="pt-2 space-y-2 max-w-2xl">
              <Skeleton className="h-3 w-full rounded" />
              <Skeleton className="h-3 w-5/6 rounded" />
              <Skeleton className="h-3 w-2/3 rounded" />
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap gap-2.5 pt-3">
              <Skeleton className="h-8 w-24 rounded-lg" />
              <Skeleton className="h-8 w-28 rounded-lg" />
              <Skeleton className="h-8 w-28 rounded-lg" />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-slate-200/80 pb-1">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-24 rounded-lg" />
        ))}
      </div>

      {/* Tab Content Box */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-5 w-36 rounded" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex justify-between py-2 border-b border-slate-100">
                <Skeleton className="h-3.5 w-24 rounded" />
                <Skeleton className="h-3.5 w-36 rounded bg-slate-200/60" />
              </div>
            ))}
          </div>
        </div>

        {/* Cast row */}
        <div className="space-y-3 pt-2">
          <Skeleton className="h-5 w-28 rounded" />
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center p-3 rounded-lg border border-slate-100 text-center space-y-2">
                <Skeleton className="h-14 w-14 rounded-full bg-slate-200" />
                <Skeleton className="h-3.5 w-20 rounded" />
                <Skeleton className="h-2.5 w-16 rounded bg-slate-200/60" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Movie Card Grid skeleton loader (e.g. TMDB search results, collections)
 */
export const MovieCardGridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white overflow-hidden shadow-xs animate-pulse"
        >
          <div>
            {/* Poster placeholder */}
            <div className="aspect-[2/3] w-full bg-slate-200" />

            {/* Content lines */}
            <div className="p-3.5 space-y-2.5">
              <Skeleton className="h-4 w-3/4 rounded" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-3 w-12 rounded" />
                <Skeleton className="h-3 w-16 rounded bg-slate-200/60" />
              </div>
              <div className="space-y-1.5 pt-1">
                <Skeleton className="h-2.5 w-full rounded" />
                <Skeleton className="h-2.5 w-5/6 rounded" />
                <Skeleton className="h-2.5 w-2/3 rounded" />
              </div>
            </div>
          </div>

          <div className="p-3.5 pt-0">
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Collections Grid skeleton loader
 */
export const CollectionsGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4 animate-pulse"
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-36 rounded" />
              <Skeleton className="h-4 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3 w-48 rounded bg-slate-200/60" />
            <Skeleton className="h-3 w-full rounded bg-slate-200/50" />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <Skeleton className="h-3.5 w-20 rounded" />
            <div className="flex gap-1.5">
              <Skeleton className="h-7 w-16 rounded-lg" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

