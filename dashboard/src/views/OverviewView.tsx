import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiClient } from '../api/client';
import { AnalyticsOverview } from '../types';
import { ui } from '../theme/theme';
import {
  Film,
  Users,
  HardDrive,
  Play,
  Clock,
  ArrowUpRight,
  ShieldAlert,
  Sparkles,
  Layers,
} from 'lucide-react';

export const OverviewView: React.FC = () => {
  const navigate = useNavigate();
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
      <div className="flex h-80 items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-purple-600 border-t-transparent"></div>
          <p className="text-xs text-slate-500">Loading overview metrics...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-rose-500" />
        <h3 className="mt-2 text-sm font-semibold text-rose-900">Analytics Error</h3>
        <p className="mt-1 text-xs text-rose-600">{error || 'Could not fetch platform data'}</p>
        <button
          onClick={fetchOverview}
          className="mt-3 rounded-lg bg-white border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100/50 transition-colors shadow-2xs"
        >
          Retry
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Active Streams',
      val: data.playback.activeStreamsNow,
      sub: `${data.playback.totalStreamsAllTime} all-time sessions`,
      icon: Play,
      iconColor: 'text-emerald-600',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      label: 'Published Titles',
      val: data.movies.live,
      sub: `${data.movies.total} total catalog items`,
      icon: Film,
      iconColor: 'text-purple-600',
      badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    {
      label: 'Subscribers',
      val: data.users.total,
      sub: `${data.users.premium} premium accounts`,
      icon: Users,
      iconColor: 'text-blue-600',
      badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      label: 'Storage Vault',
      val: data.storage.formatted,
      sub: `${(data.storage.bytesUsed / (1024 * 1024)).toFixed(1)} MB occupied`,
      icon: HardDrive,
      iconColor: 'text-amber-600',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Platform Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time streaming telemetry, catalog status, and vault capacity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/tmdb')}
            className={ui.btnSecondary}
          >
            <Sparkles className="h-3.5 w-3.5 text-purple-600" />
            Import from TMDB
          </button>
          <button
            onClick={() => navigate('/movies')}
            className={ui.btnPrimary}
          >
            <Film className="h-3.5 w-3.5" />
            Manage Movies
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div key={i} className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{c.label}</span>
                <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-100">
                  <Icon className={`h-4 w-4 ${c.iconColor}`} />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-slate-900 tracking-tight">{c.val}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {c.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Secondary Metrics & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Playback Telemetry */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Playback Telemetry</h3>
              <Clock className="h-3.5 w-3.5 text-slate-400" />
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Total Stream Time</span>
                <span className="font-semibold text-slate-800">
                  {Math.round(data.playback.totalWatchDurationMinutes)} mins
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Unique Viewers</span>
                <span className="font-semibold text-slate-800">{data.playback.uniqueViewers}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Average Watch Duration</span>
                <span className="font-semibold text-emerald-700">
                  {Math.round(data.playback.avgWatchDurationSeconds)} seconds
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-slate-500">In Transcoding Pipeline</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-purple-50 text-purple-700 border border-purple-200/60">
                  {data.movies.processing} jobs
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-lg bg-slate-50 border border-slate-200/60 p-3 text-xs text-slate-600 flex items-center justify-between">
            <span>Concurrency Enforcement</span>
            <span className="text-emerald-700 font-medium">2 Active Streams</span>
          </div>
        </div>

        {/* Top Movies */}
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Most Watched Titles</h3>
            <button
              onClick={() => navigate('/movies')}
              className="text-xs text-purple-600 hover:text-purple-700 flex items-center gap-1 font-medium"
            >
              All movies <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {data.topMovies && data.topMovies.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-medium">
                    <th className="pb-2">Rank & Title</th>
                    <th className="pb-2 text-center">Sessions</th>
                    <th className="pb-2 text-right">Watch Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data.topMovies.map((m, idx) => (
                    <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-2.5 font-medium text-slate-800 flex items-center gap-2.5">
                        <span className={`w-5 h-5 flex items-center justify-center rounded font-semibold text-[10px] ${
                          idx === 0 ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {idx + 1}
                        </span>
                        <span className="truncate max-w-sm">{m.title}</span>
                      </td>
                      <td className="py-2.5 text-center text-slate-600 font-medium">{m.total_views}</td>
                      <td className="py-2.5 text-right text-slate-700 font-medium">
                        {Math.round(Number(m.watched_minutes || 0))} mins
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              No playback sessions recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Catalog Distribution */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-purple-600" />
          <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Catalog Genre Distribution</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.topGenres && data.topGenres.length > 0 ? (
            data.topGenres.map((g, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-1.5 text-xs"
              >
                <span className="font-medium text-slate-700">{g.name}</span>
                <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-purple-700 border border-slate-200 shadow-2xs">
                  {g.movie_count}
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400">No genre distribution data available.</p>
          )}
        </div>
      </div>
    </div>
  );
};
