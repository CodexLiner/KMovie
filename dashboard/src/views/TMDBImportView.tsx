import React, { useState } from 'react';
import { ApiClient } from '../api/client';
import { TMDBMovieSummary } from '../types';
import { ui } from '../theme/theme';
import { Search, Sparkles, CheckCircle2, Film, AlertCircle, Loader2, Calendar } from 'lucide-react';
import { MovieCardGridSkeleton } from '../components/common/Skeleton';

interface Props {
  onMovieImported?: () => void;
}

export const TMDBImportView: React.FC<Props> = ({ onMovieImported }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TMDBMovieSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    try {
      setSearching(true);
      setNotification(null);
      const res = await ApiClient.searchTMDB(query.trim());
      setResults(res || []);
    } catch (err: any) {
      setNotification({ text: err.message || 'Failed to search TMDB', type: 'error' });
    } finally {
      setSearching(false);
    }
  };

  const handleImport = async (movie: TMDBMovieSummary) => {
    try {
      setImportingId(movie.tmdbId);
      setNotification(null);
      await ApiClient.importTMDB(movie.tmdbId);
      setNotification({
        text: `Successfully imported "${movie.title}" into catalog.`,
        type: 'success',
      });
      setResults((prev) =>
        prev.map((m) => (m.tmdbId === movie.tmdbId ? { ...m, alreadyImported: true } : m))
      );
      if (onMovieImported) onMovieImported();
    } catch (err: any) {
      setNotification({ text: err.message || 'Import failed', type: 'error' });
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">TMDB Ingestion</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Search TMDB metadata registry and import metadata, images, and cast into your catalog.
          </p>
        </div>
      </div>

      {/* Search Input Bar */}
      <form onSubmit={handleSearch} className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movie title (e.g. Gladiator, Avatar, Oppenheimer)..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors shadow-2xs"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className={ui.btnPrimary}
        >
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Search
        </button>
      </form>

      {/* Notification Banner */}
      {notification && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-xs ${
            notification.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Search Results Grid */}
      {searching ? (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 font-medium">Searching live TMDB metadata catalog...</p>
          <MovieCardGridSkeleton count={8} />
        </div>
      ) : results.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {results.map((m) => (
            <div
              key={m.tmdbId}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white overflow-hidden shadow-xs hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="relative aspect-[2/3] w-full bg-slate-100 overflow-hidden">
                  {m.posterUrl ? (
                    <img
                      src={m.posterUrl}
                      alt={m.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <Film className="h-10 w-10" />
                    </div>
                  )}

                  {m.alreadyImported && (
                    <div className="absolute top-2 right-2 flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      <CheckCircle2 className="h-3 w-3" /> In Catalog
                    </div>
                  )}
                </div>

                <div className="p-3.5">
                  <h4 className="font-semibold text-slate-900 text-sm truncate">
                    {m.title}
                  </h4>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Calendar className="h-3 w-3" />
                    <span>{m.releaseDate ? m.releaseDate.substring(0, 4) : 'N/A'}</span>
                    <span>•</span>
                    <span>TMDB {m.tmdbId}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500 line-clamp-3 leading-relaxed">
                    {m.overview || 'No overview provided.'}
                  </p>
                </div>
              </div>

              <div className="p-3.5 pt-0">
                <button
                  onClick={() => handleImport(m)}
                  disabled={importingId === m.tmdbId || m.alreadyImported}
                  className={`w-full flex items-center justify-center gap-2 rounded-lg py-1.5 text-xs font-semibold transition-colors shadow-2xs ${
                    m.alreadyImported
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                      : 'bg-purple-600 text-white hover:bg-purple-700'
                  }`}
                >
                  {importingId === m.tmdbId ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Importing...
                    </>
                  ) : m.alreadyImported ? (
                    'Imported'
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" /> Import Title
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        !searching && (
          <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center bg-white shadow-2xs">
            <Film className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-medium text-slate-600">No search results</p>
            <p className="mt-1 text-xs text-slate-400">
              Type a movie title above and press Search to find movies on TMDB.
            </p>
          </div>
        )
      )}
    </div>
  );
};
