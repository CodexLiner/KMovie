import React, { useEffect, useState } from 'react';
import { ApiClient } from '../api/client';
import { Movie } from '../types';
import {
  Film,
  Search,
  Plus,
  Archive,
  RefreshCw,
  Trash2,
  Calendar,
  Layers,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Send,
  Loader2
} from 'lucide-react';

interface Props {
  onNavigateToUploads?: (movieId: string) => void;
}

export const MoviesView: React.FC<Props> = ({ onNavigateToUploads }) => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // New movie state
  const [newTitle, setNewTitle] = useState('');
  const [newOverview, setNewOverview] = useState('');
  const [newReleaseYear, setNewReleaseYear] = useState('2024');
  const [newDirector, setNewDirector] = useState('');
  const [newAgeRating, setNewAgeRating] = useState('PG-13');

  const fetchMovies = async () => {
    try {
      setLoading(true);
      setError(null);
      const params: any = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await ApiClient.listMovies(params);
      setMovies(res || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch movies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovies();
  }, [statusFilter]);

  const handlePublish = async (movie: Movie) => {
    try {
      setActionLoading(true);
      await ApiClient.publishMovie(movie.id);
      setSuccessMsg(`"${movie.title}" is now LIVE on Android apps & web!`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to publish movie');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnpublish = async (movie: Movie) => {
    const reason = prompt('Reason for unpublishing:', 'Catalog rotation');
    if (!reason) return;
    try {
      setActionLoading(true);
      await ApiClient.unpublishMovie(movie.id, reason);
      setSuccessMsg(`"${movie.title}" unpublished.`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to unpublish movie');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSchedule = async () => {
    if (!selectedMovie || !scheduleDate) return;
    try {
      setActionLoading(true);
      await ApiClient.scheduleMovie(selectedMovie.id, new Date(scheduleDate).toISOString());
      setSuccessMsg(`"${selectedMovie.title}" scheduled for release at ${scheduleDate}.`);
      setIsScheduleModalOpen(false);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule release');
    } finally {
      setActionLoading(false);
    }
  };

  const handleArchive = async (movie: Movie) => {
    try {
      setActionLoading(true);
      await ApiClient.archiveMovie(movie.id);
      setSuccessMsg(`"${movie.title}" archived.`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to archive');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestore = async (movie: Movie) => {
    try {
      setActionLoading(true);
      await ApiClient.restoreMovie(movie.id);
      setSuccessMsg(`"${movie.title}" restored.`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to restore');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (movie: Movie) => {
    if (!confirm(`Are you sure you want to delete "${movie.title}"? This cannot be undone.`)) return;
    try {
      setActionLoading(true);
      await ApiClient.deleteMovie(movie.id);
      setSuccessMsg(`Deleted "${movie.title}".`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to delete');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await ApiClient.createMovie({
        title: newTitle,
        overview: newOverview,
        release_date: `${newReleaseYear}-01-01`,
        director: newDirector,
        age_rating: newAgeRating,
      });
      setIsNewModalOpen(false);
      setNewTitle('');
      setNewOverview('');
      setSuccessMsg('Movie created in DRAFT state. You can now transcode or upload video masters.');
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to create movie');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: Movie['status']) => {
    switch (status) {
      case 'LIVE':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="h-3 w-3" /> LIVE
          </span>
        );
      case 'READY':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-0.5 text-[11px] font-bold text-blue-400 border border-blue-500/20">
            <Layers className="h-3 w-3" /> READY
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-bold text-amber-400 border border-amber-500/20 animate-pulse">
            <Clock className="h-3 w-3" /> PROCESSING
          </span>
        );
      case 'SCHEDULED':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-purple-500/10 px-2 py-0.5 text-[11px] font-bold text-purple-400 border border-purple-500/20">
            <Calendar className="h-3 w-3" /> SCHEDULED
          </span>
        );
      case 'ARCHIVED':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-700/50 px-2 py-0.5 text-[11px] font-bold text-slate-400 border border-slate-600/30">
            <Archive className="h-3 w-3" /> ARCHIVED
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-red-500/10 px-2 py-0.5 text-[11px] font-bold text-red-400 border border-red-500/20">
            <XCircle className="h-3 w-3" /> FAILED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-400 border border-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-red-500" />
            <h2 className="text-xl font-bold text-white tracking-tight">Movie Catalog & Publishing</h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Control publication states, multi-bitrate renditions, and playback authorizations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsNewModalOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-red-950/40 hover:from-red-500 hover:to-red-600 transition-all"
          >
            <Plus className="h-4 w-4" />
            Create Movie
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-400" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchMovies()}
            placeholder="Search catalog by title..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-10 pr-4 text-xs text-white placeholder-slate-500 focus:border-red-500 focus:outline-none transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 py-2.5 px-3 text-xs text-white focus:border-red-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="LIVE">Live</option>
            <option value="READY">Ready (Awaiting Publish)</option>
            <option value="PROCESSING">Processing Transcode</option>
            <option value="DRAFT">Draft</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="UNPUBLISHED">Unpublished</option>
            <option value="ARCHIVED">Archived</option>
            <option value="FAILED">Failed</option>
          </select>

          <button
            onClick={fetchMovies}
            className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Movies Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-semibold">Movie</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-3 font-semibold">Year & Rating</th>
                <th className="py-3 px-3 font-semibold">Renditions</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-red-500" />
                    <span className="mt-2 block">Loading catalog...</span>
                  </td>
                </tr>
              ) : movies.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    No movies matching filters. Import from TMDB or create a draft!
                  </td>
                </tr>
              ) : (
                movies.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-800/30 transition-colors">
                    {/* Title & Overview */}
                    <td className="py-3.5 px-4 font-medium text-white max-w-sm">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-8 flex-shrink-0 rounded bg-slate-800 flex items-center justify-center text-slate-600 font-bold overflow-hidden">
                          <Film className="h-4 w-4" />
                        </div>
                        <div className="truncate">
                          <p className="font-semibold text-white truncate text-sm">{m.title}</p>
                          <p className="text-[11px] text-slate-400 truncate">{m.director ? `Dir: ${m.director}` : m.overview || 'No synopsis'}</p>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {getStatusBadge(m.status)}
                    </td>

                    {/* Metadata */}
                    <td className="py-3.5 px-3 text-slate-300 whitespace-nowrap">
                      <span>{m.release_date ? m.release_date.substring(0, 4) : '—'}</span>
                      <span className="mx-1.5 text-slate-600">•</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 border border-slate-700">
                        {m.age_rating || 'NR'}
                      </span>
                    </td>

                    {/* Renditions */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {m.renditions && m.renditions.length > 0 ? (
                        <div className="flex items-center gap-1">
                          {m.renditions.map((r) => (
                            <span key={r.id} className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 border border-slate-700">
                              {r.resolution_label}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-500 italic">No renditions</span>
                      )}
                    </td>

                    {/* Action Buttons */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* If ready to publish */}
                        {m.status === 'READY' && (
                          <button
                            onClick={() => handlePublish(m)}
                            disabled={actionLoading}
                            title="Publish immediately to viewers"
                            className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 transition-colors shadow-sm"
                          >
                            <Send className="h-3 w-3" /> Publish
                          </button>
                        )}

                        {/* If already live */}
                        {m.status === 'LIVE' && (
                          <button
                            onClick={() => handleUnpublish(m)}
                            disabled={actionLoading}
                            title="Unpublish from live catalog"
                            className="rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-medium text-amber-400 hover:bg-slate-700 transition-colors border border-slate-700"
                          >
                            Unpublish
                          </button>
                        )}

                        {/* If draft, link to uploads */}
                        {(m.status === 'DRAFT' || m.status === 'FAILED') && onNavigateToUploads && (
                          <button
                            onClick={() => onNavigateToUploads(m.id)}
                            className="rounded-lg bg-red-600/20 px-2.5 py-1 text-[11px] font-medium text-red-400 hover:bg-red-600/30 transition-colors border border-red-600/30"
                          >
                            Upload Video
                          </button>
                        )}

                        {/* Schedule */}
                        {m.status === 'READY' && (
                          <button
                            onClick={() => {
                              setSelectedMovie(m);
                              setIsScheduleModalOpen(true);
                            }}
                            className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                            title="Schedule Release"
                          >
                            <Calendar className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {/* Archive / Restore */}
                        {m.status !== 'ARCHIVED' ? (
                          <button
                            onClick={() => handleArchive(m)}
                            className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                            title="Archive Movie"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleRestore(m)}
                            className="rounded-lg bg-slate-800 p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-slate-700 transition-colors"
                            title="Restore Movie"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {/* Delete */}
                        <button
                          onClick={() => handleDelete(m)}
                          className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-700 transition-colors"
                          title="Delete Movie"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Schedule Release Modal */}
      {isScheduleModalOpen && selectedMovie && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Schedule Movie Release</h3>
            <p className="mt-1 text-xs text-slate-400">
              Set automated release date/time for <span className="font-semibold text-white">"{selectedMovie.title}"</span>.
            </p>

            <div className="mt-4 space-y-3">
              <label className="text-xs text-slate-300 font-medium">Release Date & Time</label>
              <input
                type="datetime-local"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsScheduleModalOpen(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSchedule}
                disabled={!scheduleDate || actionLoading}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
              >
                Schedule Release
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Movie Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Create New Movie (Draft)</h3>
            <p className="mt-1 text-xs text-slate-400">
              Manually author a title entry before uploading masters or attaching subtitles.
            </p>

            <form onSubmit={handleCreateMovie} className="mt-4 space-y-4">
              <div>
                <label className="text-xs text-slate-300 font-medium">Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Cyber Runner 2099"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-medium">Overview / Synopsis</label>
                <textarea
                  rows={3}
                  value={newOverview}
                  onChange={(e) => setNewOverview(e.target.value)}
                  placeholder="Plot summary..."
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-slate-300 font-medium">Release Year</label>
                  <input
                    type="number"
                    value={newReleaseYear}
                    onChange={(e) => setNewReleaseYear(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 font-medium">Director</label>
                  <input
                    type="text"
                    value={newDirector}
                    onChange={(e) => setNewDirector(e.target.value)}
                    placeholder="e.g. Christopher Nolan"
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 font-medium">Age Rating</label>
                  <select
                    value={newAgeRating}
                    onChange={(e) => setNewAgeRating(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                  >
                    <option value="G">G</option>
                    <option value="PG">PG</option>
                    <option value="PG-13">PG-13</option>
                    <option value="R">R</option>
                    <option value="NC-17">NC-17</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-500 transition-all shadow-md shadow-red-950/40"
                >
                  Create Movie
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
