import React, { useState } from 'react';
import { ApiClient } from '../../api/client';
import { Movie, Episode, Season } from '../../types';
import {
  Tv,
  Plus,
  Edit2,
  Trash2,
  UploadCloud,
  CheckCircle2,
  Clock,
  Film,
  Play,
  X,
  RefreshCw,
  Download,
  AlertCircle,
} from 'lucide-react';
import { ReplaceVideoModal } from './ReplaceVideoModal';
import { MoviePreviewModal } from './MoviePreviewModal';

interface Props {
  movie: Movie;
  onUpdated: () => void;
}

export const SeriesEpisodesManager: React.FC<Props> = ({ movie, onUpdated }) => {
  const seasons: Season[] = movie.seasons || [];
  const [activeSeasonId, setActiveSeasonId] = useState<string>(seasons[0]?.id || '');

  const currentSeason = seasons.find((s) => s.id === activeSeasonId) || seasons[0] || null;
  const episodes: Episode[] = currentSeason?.episodes || [];

  // Modals / Forms
  const [isAddSeasonOpen, setIsAddSeasonOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState<Season | null>(null);
  const [seasonNumber, setSeasonNumber] = useState<number>(seasons.length + 1);
  const [seasonTitle, setSeasonTitle] = useState('');

  const [editingEpisode, setEditingEpisode] = useState<Episode | null>(null);
  const [isAddEpisodeOpen, setIsAddEpisodeOpen] = useState(false);
  const [epNumber, setEpNumber] = useState<number>(1);
  const [epTitle, setEpTitle] = useState('');
  const [epOverview, setEpOverview] = useState('');
  const [epRuntime, setEpRuntime] = useState<number>(45);
  const [epStillUrl, setEpStillUrl] = useState('');
  const [epStatus, setEpStatus] = useState('LIVE');

  const [uploadTargetEpisode, setUploadTargetEpisode] = useState<Episode | null>(null);
  const [previewEpisode, setPreviewEpisode] = useState<Episode | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // TMDB Missing Seasons / Episodes Modal
  const [isMissingModalOpen, setIsMissingModalOpen] = useState(false);
  const [missingLoading, setMissingLoading] = useState(false);
  const [missingError, setMissingError] = useState<string | null>(null);
  const [missingData, setMissingData] = useState<any | null>(null);
  const [syncingKey, setSyncingKey] = useState<string | null>(null);

  const openMissingUpdates = async () => {
    setIsMissingModalOpen(true);
    setMissingLoading(true);
    setMissingError(null);
    setMissingData(null);
    try {
      const data = await ApiClient.findMissingSeriesUpdates(movie.id);
      setMissingData(data);
    } catch (err: any) {
      setMissingError(err.message || 'Failed to check TMDB for missing seasons/episodes');
    } finally {
      setMissingLoading(false);
    }
  };

  const handleSyncMissing = async (
    key: string,
    payload: {
      syncAll?: boolean;
      seasonNumbers?: number[];
      episodes?: Array<{ seasonNumber: number; episodeNumbers: number[] }>;
    }
  ) => {
    setSyncingKey(key);
    setMissingError(null);
    try {
      await ApiClient.syncMissingSeriesUpdates(movie.id, payload);
      const updated = await ApiClient.findMissingSeriesUpdates(movie.id);
      setMissingData(updated);
      onUpdated();
    } catch (err: any) {
      setMissingError(err.message || 'Failed to import missing updates from TMDB');
    } finally {
      setSyncingKey(null);
    }
  };

  const openAddEpisode = () => {
    setEditingEpisode(null);
    setEpNumber(episodes.length + 1);
    setEpTitle('');
    setEpOverview('');
    setEpRuntime(movie.runtime_minutes || 45);
    setEpStillUrl('');
    setEpStatus('LIVE');
    setError(null);
    setIsAddEpisodeOpen(true);
  };

  const openEditEpisode = (ep: Episode) => {
    setEditingEpisode(ep);
    setEpNumber(ep.episode_number);
    setEpTitle(ep.title);
    setEpOverview(ep.overview || '');
    setEpRuntime(ep.runtime_minutes || 45);
    setEpStillUrl(ep.still_storage_key || '');
    setEpStatus(ep.status || 'LIVE');
    setError(null);
    setIsAddEpisodeOpen(true);
  };

  const handleSaveSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingSeason) {
        await ApiClient.updateSeason(movie.id, editingSeason.id, {
          seasonNumber,
          title: seasonTitle.trim() || `Season ${seasonNumber}`,
        });
      } else {
        const created = await ApiClient.createSeason(movie.id, {
          seasonNumber,
          title: seasonTitle.trim() || `Season ${seasonNumber}`,
        });
        if (created?.id) setActiveSeasonId(created.id);
      }
      setIsAddSeasonOpen(false);
      setEditingSeason(null);
      setSeasonTitle('');
      onUpdated();
    } catch (err: any) {
      setError(err.message || 'Failed to save season');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSeason = async (season: Season) => {
    if (!confirm(`Delete "${season.title || `Season ${season.season_number}`}" and all its episodes?`)) return;
    try {
      await ApiClient.deleteSeason(movie.id, season.id);
      setActiveSeasonId('');
      onUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to delete season');
    }
  };

  const handleSaveEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSeason) return;
    setSaving(true);
    setError(null);
    try {
      if (editingEpisode) {
        await ApiClient.updateEpisode(movie.id, editingEpisode.id, {
          episodeNumber: epNumber,
          title: epTitle.trim(),
          overview: epOverview.trim() || null,
          runtimeMinutes: epRuntime || null,
          stillStorageKey: epStillUrl.trim() || null,
          status: epStatus,
        });
      } else {
        await ApiClient.createEpisode(movie.id, currentSeason.id, {
          episodeNumber: epNumber,
          title: epTitle.trim(),
          overview: epOverview.trim() || undefined,
          runtimeMinutes: epRuntime || undefined,
          stillStorageKey: epStillUrl.trim() || undefined,
          status: epStatus,
        });
      }
      setIsAddEpisodeOpen(false);
      onUpdated();
    } catch (err: any) {
      setError(err.message || 'Failed to save episode');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEpisode = async (ep: Episode) => {
    if (!confirm(`Delete Episode ${ep.episode_number}: "${ep.title}"?`)) return;
    try {
      await ApiClient.deleteEpisode(movie.id, ep.id);
      onUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to delete episode');
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Tv className="w-4 h-4 text-purple-600 shrink-0" />
            Seasons & Episodes Manager
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Add or edit episodes and upload individual HLS episode videos.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openMissingUpdates}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
            Sync Missing
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingSeason(null);
              setSeasonNumber(seasons.length + 1);
              setSeasonTitle('');
              setIsAddSeasonOpen(true);
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            Add Season
          </button>

          {currentSeason && (
            <button
              type="button"
              onClick={openAddEpisode}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              Add Episode
            </button>
          )}
        </div>
      </div>

      {/* Season Tabs */}
      {seasons.length > 0 ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {seasons.map((s) => {
              const active = s.id === currentSeason?.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSeasonId(s.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-purple-50 text-purple-700 border border-purple-200'
                      : 'text-slate-600 hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  {s.title || `Season ${s.season_number}`} ({s.episodes?.length || 0})
                </button>
              );
            })}
          </div>

          {currentSeason && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingSeason(currentSeason);
                  setSeasonNumber(currentSeason.season_number);
                  setSeasonTitle(currentSeason.title || '');
                  setIsAddSeasonOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                title="Rename or edit active season"
              >
                <Edit2 className="w-3 h-3" />
                Edit Season
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSeason(currentSeason)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                title="Delete active season"
              >
                <Trash2 className="w-3 h-3" />
                Delete Season
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
          No seasons created yet. Click <strong>Add Season</strong> to start adding episodes.
        </div>
      )}

      {/* Episodes List */}
      {currentSeason && (
        <div className="space-y-3">
          {episodes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              No episodes in {currentSeason.title}. Click <strong>Add Episode</strong> above.
            </div>
          ) : (
            episodes.map((ep) => {
              const hasVideo = Boolean(ep.video_file_id);
              return (
                <div
                  key={ep.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {/* Episode Still Thumbnail */}
                    <div className="w-24 h-14 rounded-lg bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {ep.still_storage_key ? (
                        <img
                          src={ep.still_storage_key}
                          alt={ep.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Film className="w-5 h-5 text-slate-400" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                          E{String(ep.episode_number).padStart(2, '0')}
                        </span>
                        <span className="text-xs font-bold text-slate-900 truncate">{ep.title}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            ep.status === 'LIVE'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {ep.status}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            hasVideo
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {hasVideo ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Video Ready
                            </>
                          ) : (
                            'No Video'
                          )}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {ep.overview || 'No episode description'}
                      </p>

                      {ep.runtime_minutes ? (
                        <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="w-3 h-3" /> {ep.runtime_minutes} min
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Episode Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewEpisode(ep)}
                      disabled={!hasVideo && !(movie.renditions && movie.renditions.length > 0)}
                      title={hasVideo || (movie.renditions && movie.renditions.length > 0) ? `Preview Episode ${ep.episode_number}` : 'Upload video first to preview'}
                      className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 px-2.5 py-1.5 text-[11px] font-semibold text-purple-700 disabled:opacity-40 transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Preview
                    </button>

                    <button
                      type="button"
                      onClick={() => setUploadTargetEpisode(ep)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      {hasVideo ? 'Replace Video' : 'Upload Video'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditEpisode(ep)}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                      title="Edit Episode"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteEpisode(ep)}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                      title="Delete Episode"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Add Season Modal */}
      {isAddSeasonOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSaveSeason}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                {editingSeason ? `Edit Season ${editingSeason.season_number}` : 'Add New Season'}
              </h4>
              <button type="button" onClick={() => setIsAddSeasonOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Season Number</label>
              <input
                type="number"
                min={1}
                required
                value={seasonNumber}
                onChange={(e) => setSeasonNumber(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
              <input
                type="text"
                placeholder={`Season ${seasonNumber}`}
                value={seasonTitle}
                onChange={(e) => setSeasonTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddSeasonOpen(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-purple-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
              >
                {saving ? 'Saving...' : editingSeason ? 'Save Season' : 'Create Season'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Episode Modal */}
      {isAddEpisodeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSaveEpisode}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                {editingEpisode ? `Edit Episode ${editingEpisode.episode_number}` : 'Add New Episode'}
              </h4>
              <button type="button" onClick={() => setIsAddEpisodeOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Episode #</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={epNumber}
                  onChange={(e) => setEpNumber(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={epTitle}
                  onChange={(e) => setEpTitle(e.target.value)}
                  placeholder="Episode title"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Overview</label>
              <textarea
                rows={3}
                value={epOverview}
                onChange={(e) => setEpOverview(e.target.value)}
                placeholder="Episode synopsis..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Runtime (minutes)</label>
                <input
                  type="number"
                  min={1}
                  value={epRuntime}
                  onChange={(e) => setEpRuntime(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={epStatus}
                  onChange={(e) => setEpStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="LIVE">LIVE</option>
                  <option value="DRAFT">DRAFT</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Episode Thumbnail / Still Image URL
              </label>
              <input
                type="url"
                value={epStillUrl}
                onChange={(e) => setEpStillUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddEpisodeOpen(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-purple-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
              >
                {saving ? 'Saving...' : editingEpisode ? 'Update Episode' : 'Create Episode'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Upload Video for Episode */}
      {uploadTargetEpisode && (
        <ReplaceVideoModal
          movie={movie}
          episode={uploadTargetEpisode}
          onClose={() => setUploadTargetEpisode(null)}
          onSuccess={() => {
            setUploadTargetEpisode(null);
            onUpdated();
          }}
        />
      )}

      {/* Preview Episode */}
      {previewEpisode && (
        <MoviePreviewModal
          movie={movie}
          episode={previewEpisode}
          onClose={() => setPreviewEpisode(null)}
        />
      )}

      {/* Missing Seasons & Episodes (TMDB) Modal */}
      {isMissingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl border border-slate-200 flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-indigo-600" />
                  Missing Seasons & Episodes (TMDB)
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Compare "{movie.title}" in your database against live TMDB data.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMissingModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {missingLoading && (
                <div className="py-12 text-center space-y-2">
                  <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin mx-auto" />
                  <p className="text-xs font-medium text-slate-600">Checking TMDB for missing seasons and episodes...</p>
                </div>
              )}

              {missingError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-2.5 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{missingError}</span>
                </div>
              )}

              {!missingLoading && missingData && (
                <>
                  {missingData.totalMissingSeasons === 0 && missingData.totalMissingEpisodes === 0 ? (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-1.5">
                      <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                      <p className="text-sm font-bold text-emerald-900">Everything is up to date!</p>
                      <p className="text-xs text-emerald-700">
                        All seasons and episodes on TMDB are already present in your database.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3">
                        <div className="text-xs text-indigo-900">
                          Found <span className="font-bold">{missingData.totalMissingSeasons}</span> missing season(s) and{' '}
                          <span className="font-bold">{missingData.totalMissingEpisodes}</span> missing episode(s).
                        </div>
                        <button
                          type="button"
                          disabled={syncingKey !== null}
                          onClick={() => handleSyncMissing('all', { syncAll: true })}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {syncingKey === 'all' ? 'Importing All...' : 'Import All Missing'}
                        </button>
                      </div>

                      {/* Missing Seasons */}
                      {missingData.missingSeasons?.length > 0 && (
                        <div className="space-y-2.5">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Missing Seasons ({missingData.missingSeasons.length})
                          </h5>
                          {missingData.missingSeasons.map((ms: any) => (
                            <div
                              key={ms.seasonNumber}
                              className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900">
                                  Season {ms.seasonNumber}: {ms.title}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {ms.episodeCount} episode(s){ms.airDate ? ` • Aired ${ms.airDate}` : ''}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={syncingKey !== null}
                                onClick={() =>
                                  handleSyncMissing(`season-${ms.seasonNumber}`, {
                                    seasonNumbers: [ms.seasonNumber],
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-50 shrink-0"
                              >
                                <Download className="w-3.5 h-3.5" />
                                {syncingKey === `season-${ms.seasonNumber}` ? 'Importing...' : 'Import Season'}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Missing Episodes in Existing Seasons */}
                      {missingData.seasonsWithMissingEpisodes?.length > 0 && (
                        <div className="space-y-3">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Missing Episodes in Existing Seasons
                          </h5>
                          {missingData.seasonsWithMissingEpisodes.map((swm: any) => (
                            <div key={swm.seasonNumber} className="rounded-xl border border-slate-200 overflow-hidden">
                              <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-800">
                                  {swm.seasonTitle} ({swm.missingEpisodes.length} missing)
                                </span>
                                <button
                                  type="button"
                                  disabled={syncingKey !== null}
                                  onClick={() =>
                                    handleSyncMissing(`ep-season-${swm.seasonNumber}`, {
                                      episodes: [
                                        {
                                          seasonNumber: swm.seasonNumber,
                                          episodeNumbers: swm.missingEpisodes.map((e: any) => e.episodeNumber),
                                        },
                                      ],
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-md bg-purple-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
                                >
                                  <Download className="w-3 h-3" />
                                  {syncingKey === `ep-season-${swm.seasonNumber}` ? 'Importing...' : 'Import Season Episodes'}
                                </button>
                              </div>
                              <div className="divide-y divide-slate-100">
                                {swm.missingEpisodes.map((ep: any) => (
                                  <div
                                    key={ep.episodeNumber}
                                    className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-semibold text-slate-900 truncate">
                                        E{ep.episodeNumber}: {ep.title}
                                      </p>
                                      <p className="text-[11px] text-slate-500">
                                        {ep.runtimeMinutes ? `${ep.runtimeMinutes}m` : ''}
                                        {ep.airDate ? `${ep.runtimeMinutes ? ' • ' : ''}${ep.airDate}` : ''}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={syncingKey !== null}
                                      onClick={() =>
                                        handleSyncMissing(`ep-${swm.seasonNumber}-${ep.episodeNumber}`, {
                                          episodes: [
                                            {
                                              seasonNumber: swm.seasonNumber,
                                              episodeNumbers: [ep.episodeNumber],
                                            },
                                          ],
                                        })
                                      }
                                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 shrink-0"
                                    >
                                      <Download className="w-3 h-3" />
                                      {syncingKey === `ep-${swm.seasonNumber}-${ep.episodeNumber}` ? 'Adding...' : 'Import'}
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

