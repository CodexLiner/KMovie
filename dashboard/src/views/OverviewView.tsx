import React, { useEffect, useState } from 'react';
import { ApiClient } from '../api/client';
import { AnalyticsOverview } from '../types';
import { 
  Film, 
  Tv, 
  Users, 
  HardDrive, 
  Play, 
  Clock, 
  ArrowUpRight,
  ShieldAlert,
  Sparkles
} from 'lucide-react';

interface Props {
  onNavigate: (tab: any) => void;
}

export const OverviewView: React.FC<Props> = ({ onNavigate }) => {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ApiClient.getAnalytics();
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-red-500 border-t-transparent"></div>
          <p className="text-sm text-slate-400">Loading OTT telemetry and platform analytics...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-6 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-red-500" />
        <h3 className="mt-3 text-lg font-semibold text-white">Telemetry Error</h3>
        <p className="mt-1 text-sm text-slate-400">{error || 'Could not fetch telemetry data'}</p>
        <button
          onClick={fetchOverview}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Live Streams Now',
      val: data.playback.activeStreamsNow,
      sub: `${data.playback.totalStreamsAllTime} all-time sessions`,
      icon: Play,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
    },
    {
      label: 'Published Movies',
      val: data.movies.live,
      sub: `${data.movies.total} total catalog items`,
      icon: Film,
      color: 'text-red-400',
      bg: 'bg-red-500/10 border-red-500/20',
    },
    {
      label: 'Registered Viewers',
      val: data.users.total,
      sub: `${data.users.premium} premium subscribers`,
      icon: Users,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10 border-blue-500/20',
    },
    {
      label: 'Encrypted Vault Storage',
      val: data.storage.formatted,
      sub: `${(data.storage.bytesUsed / (1024 * 1024)).toFixed(1)} MB used`,
      icon: HardDrive,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10 border-purple-500/20',
    },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900/90 to-red-950/30 p-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-semibold tracking-wider uppercase text-emerald-400">Stream Edge Network Active</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold text-white tracking-tight">KMovie OTT Operational Overview</h2>
          <p className="mt-1 text-sm text-slate-400">
            Real-time telemetry, AES-128 stream health, and content catalog distribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onNavigate('tmdb')}
            className="flex items-center gap-2 rounded-xl bg-slate-800 border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:text-white transition-all shadow-sm"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            Import from TMDB
          </button>
          <button
            onClick={() => onNavigate('uploads')}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-red-950/50 hover:from-red-500 hover:to-red-600 transition-all"
          >
            <Tv className="h-4 w-4" />
            Transcode Video
          </button>
        </div>
      </div>

      {/* Primary Telemetry Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((c, i) => (
          <div key={i} className={`rounded-2xl border p-5 bg-slate-900/50 backdrop-blur-sm ${c.bg}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">{c.label}</span>
              <div className={`p-2 rounded-xl bg-slate-800/80 ${c.color}`}>
                <c.icon className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-3xl font-extrabold text-white tracking-tight">{c.val}</span>
            </div>
            <p className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
              <span>{c.sub}</span>
            </p>
          </div>
        ))}
      </div>

      {/* Secondary Metrics & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Watch telemetry */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Playback Telemetry</h3>
              <Clock className="h-4 w-4 text-slate-500" />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-slate-800/60">
                <span className="text-xs text-slate-400">Total Stream Time</span>
                <span className="text-sm font-bold text-slate-200">
                  {Math.round(data.playback.totalWatchDurationMinutes)} mins
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-800/60">
                <span className="text-xs text-slate-400">Unique Streaming Viewers</span>
                <span className="text-sm font-bold text-slate-200">{data.playback.uniqueViewers}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-800/60">
                <span className="text-xs text-slate-400">Average Watch Duration</span>
                <span className="text-sm font-bold text-emerald-400">
                  {Math.round(data.playback.avgWatchDurationSeconds)} seconds
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-xs text-slate-400">Transcoding Pipeline</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-400">
                  {data.movies.processing} in progress
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-slate-800/40 border border-slate-800 p-3.5 text-xs text-slate-400 flex items-center justify-between">
            <span>Enforce Concurrent Limit (2 Max)</span>
            <span className="text-emerald-400 font-semibold">Active</span>
          </div>
        </div>

        {/* Top Movies */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Most Watched Movies</h3>
            <button
              onClick={() => onNavigate('movies')}
              className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 font-medium"
            >
              All movies <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {data.topMovies && data.topMovies.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 font-medium">Rank & Title</th>
                    <th className="pb-3 font-medium text-center">Total Sessions</th>
                    <th className="pb-3 font-medium text-right">Watch Time (Mins)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.topMovies.map((m, idx) => (
                    <tr key={m.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 font-medium text-white flex items-center gap-3">
                        <span className={`w-5 h-5 flex items-center justify-center rounded font-bold text-[10px] ${
                          idx === 0 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-500'
                        }`}>
                          {idx + 1}
                        </span>
                        <span className="truncate max-w-xs">{m.title}</span>
                      </td>
                      <td className="py-3 text-center text-slate-300 font-semibold">{m.total_views}</td>
                      <td className="py-3 text-right text-emerald-400 font-semibold">{Math.round(Number(m.watched_minutes || 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              No playback sessions recorded yet. Launch an Android streaming session to populate view charts.
            </div>
          )}
        </div>
      </div>

      {/* Catalog Distribution */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
        <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Catalog Genre Distribution</h3>
        <div className="flex flex-wrap gap-2.5">
          {data.topGenres && data.topGenres.length > 0 ? (
            data.topGenres.map((g, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-800/40 px-3.5 py-2 text-xs"
              >
                <span className="font-medium text-slate-200">{g.name}</span>
                <span className="rounded-md bg-red-600/20 px-2 py-0.5 text-[10px] font-bold text-red-400 border border-red-600/30">
                  {g.movie_count}
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-500">Import movies from TMDB to see genre distribution.</p>
          )}
        </div>
      </div>
    </div>
  );
};
