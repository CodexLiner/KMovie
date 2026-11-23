import React, { useEffect, useState } from 'react';
import { ApiClient } from '../api/client';
import { Movie } from '../types';
import { MovieListingTable } from '../components/movies/MovieListingTable';
import { MovieDetailsView } from '../components/movies/MovieDetailsView';
import { MoviePreviewModal } from '../components/movies/MoviePreviewModal';
import { ReplaceVideoModal } from '../components/movies/ReplaceVideoModal';
import { MovieEditDrawer } from '../components/movies/MovieEditDrawer';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

interface Props {
  initialMovieId?: string | null;
  onNavigateToUploads?: (movieId: string) => void;
}

export const MoviesView: React.FC<Props> = ({ initialMovieId, onNavigateToUploads }) => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Selected movie for details view
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(initialMovieId || null);

  useEffect(() => {
    if (initialMovieId !== undefined) {
      setSelectedMovieId(initialMovieId);
    }
  }, [initialMovieId]);

  // Action modals
  const [previewMovie, setPreviewMovie] = useState<Movie | null>(null);
  const [replaceMovie, setReplaceMovie] = useState<Movie | null>(null);
  const [editMovie, setEditMovie] = useState<Movie | null>(null);

  // Create movie modal
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newOverview, setNewOverview] = useState('');
  const [newReleaseYear, setNewReleaseYear] = useState('2024');
  const [newDirector, setNewDirector] = useState('');
  const [newAgeRating, setNewAgeRating] = useState('PG-13');
  const [creating, setCreating] = useState(false);

  // Schedule modal
  const [scheduleMovie, setScheduleMovie] = useState<Movie | null>(null);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduling, setScheduling] = useState(false);

  const fetchMovies = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ApiClient.listMovies();
      setMovies(res || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch movie catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovies();
  }, []);

  // Publishing Handlers
  const handlePublish = async (m: Movie) => {
    try {
      await ApiClient.publishMovie(m.id);
      setSuccessMsg(`"${m.title}" is now LIVE!`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to publish movie');
    }
  };

  const handleUnpublish = async (m: Movie) => {
    const reason = prompt('Reason for unpublishing:', 'Catalog rotation');
    if (!reason) return;
    try {
      await ApiClient.unpublishMovie(m.id, reason);
      setSuccessMsg(`"${m.title}" unpublished.`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to unpublish movie');
    }
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleMovie || !scheduleDate) return;
    try {
      setScheduling(true);
      await ApiClient.scheduleMovie(scheduleMovie.id, new Date(scheduleDate).toISOString());
      setSuccessMsg(`"${scheduleMovie.title}" scheduled for release at ${scheduleDate}.`);
      setScheduleMovie(null);
      setScheduleDate('');
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule release');
    } finally {
      setScheduling(false);
    }
  };

  const handleArchive = async (m: Movie) => {
    try {
      await ApiClient.archiveMovie(m.id);
      setSuccessMsg(`"${m.title}" archived.`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to archive movie');
    }
  };

  const handleDelete = async (m: Movie) => {
    if (!confirm(`Are you sure you want to permanently delete "${m.title}"? Associated video files will be purged.`)) {
      return;
    }
    try {
      await ApiClient.deleteMovie(m.id);
      setSuccessMsg(`Deleted "${m.title}".`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to delete movie');
    }
  };

  const handleDuplicate = async (m: Movie) => {
    try {
      const duplicated = await ApiClient.duplicateMovie(m.id);
      setSuccessMsg(`Duplicated "${m.title}" into DRAFT copy: "${duplicated.title}".`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to duplicate metadata');
    }
  };

  // Bulk actions
  const handleBulkAction = async (action: 'PUBLISH' | 'UNPUBLISH' | 'ARCHIVE' | 'DELETE', ids: string[]) => {
    if (action === 'DELETE') {
      if (!confirm(`Permanently delete ${ids.length} selected movies?`)) return;
    }
    try {
      const res = await ApiClient.bulkMovieAction(action, ids);
      setSuccessMsg(
        `Bulk ${action.toLowerCase()} complete: ${res.succeeded} succeeded, ${res.failed} failed.`
      );
      fetchMovies();
    } catch (err: any) {
      setError(err.message || `Bulk ${action} failed`);
    }
  };

  // Create manual movie
  const handleCreateMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setError('Title is required');
      return;
    }
    try {
      setCreating(true);
      setError(null);
      const res = await ApiClient.createMovie({
        title: newTitle.trim(),
        overview: newOverview.trim() || undefined,
        releaseDate: `${newReleaseYear}-01-01`,
        director: newDirector.trim() || undefined,
        ageRating: newAgeRating,
      });

      setIsNewModalOpen(false);
      setNewTitle('');
      setNewOverview('');
      setNewDirector('');
      setSuccessMsg(`Movie "${res.title}" created in DRAFT state.`);
      fetchMovies();
    } catch (err: any) {
      setError(err.message || 'Failed to create movie');
    } finally {
      setCreating(false);
    }
  };

  // If a movie details view is active, render it
  if (selectedMovieId) {
    return (
      <MovieDetailsView
        movieId={selectedMovieId}
        onBack={() => {
          window.location.hash = '#/movies';
          setSelectedMovieId(null);
          fetchMovies();
        }}
        onNavigateToUploads={onNavigateToUploads}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Notifications */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 animate-fadeIn">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
      )}

      {/* Main Listing Table */}
      <MovieListingTable
        movies={movies}
        loading={loading}
        onRefresh={fetchMovies}
        onSelectMovie={(m) => {
          setSelectedMovieId(m.id);
          window.location.hash = `#/movies/${m.id}`;
        }}
        onEditMovie={(m) => setEditMovie(m)}
        onPreviewMovie={(m) => setPreviewMovie(m)}
        onReplaceVideo={(m) => setReplaceMovie(m)}
        onDuplicateMovie={handleDuplicate}
        onPublishMovie={handlePublish}
        onUnpublishMovie={handleUnpublish}
        onScheduleMovie={(m) => setScheduleMovie(m)}
        onArchiveMovie={handleArchive}
        onDeleteMovie={handleDelete}
        onBulkAction={handleBulkAction}
        onCreateMovie={() => setIsNewModalOpen(true)}
      />

      {/* Modals */}
      {previewMovie && (
        <MoviePreviewModal
          movie={previewMovie}
          onClose={() => setPreviewMovie(null)}
        />
      )}

      {replaceMovie && (
        <ReplaceVideoModal
          movie={replaceMovie}
          onClose={() => setReplaceMovie(null)}
          onSuccess={fetchMovies}
        />
      )}

      {editMovie && (
        <MovieEditDrawer
          movie={editMovie}
          onClose={() => setEditMovie(null)}
          onSaved={fetchMovies}
        />
      )}

      {/* Schedule Release Modal */}
      {scheduleMovie && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="text-base font-semibold text-slate-900">
                Schedule Publishing: {scheduleMovie.title}
              </h3>
              <button onClick={() => setScheduleMovie(null)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Target Release Date & Time</label>
                <input
                  type="datetime-local"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setScheduleMovie(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduling || !scheduleDate}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700"
                >
                  {scheduling ? 'Scheduling...' : 'Confirm Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Movie Modal */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Create New Movie Title</h3>
                <p className="text-xs text-slate-500">Initiate movie record in DRAFT status.</p>
              </div>
              <button onClick={() => setIsNewModalOpen(false)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMovie} className="p-6 space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Movie Title *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Interstellar"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Director</label>
                <input
                  type="text"
                  value={newDirector}
                  onChange={(e) => setNewDirector(e.target.value)}
                  placeholder="e.g. Christopher Nolan"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Release Year</label>
                  <input
                    type="number"
                    value={newReleaseYear}
                    onChange={(e) => setNewReleaseYear(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Age Rating</label>
                  <select
                    value={newAgeRating}
                    onChange={(e) => setNewAgeRating(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white focus:border-purple-600 focus:outline-none"
                  >
                    <option value="G">G</option>
                    <option value="PG">PG</option>
                    <option value="PG-13">PG-13</option>
                    <option value="R">R</option>
                    <option value="NC-17">NC-17</option>
                    <option value="TV-MA">TV-MA</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Plot Overview</label>
                <textarea
                  rows={3}
                  value={newOverview}
                  onChange={(e) => setNewOverview(e.target.value)}
                  placeholder="Short synopsis..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700"
                >
                  {creating ? 'Creating...' : 'Create Title'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
