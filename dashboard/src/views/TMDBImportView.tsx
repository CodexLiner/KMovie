import React, { useState } from 'react';
import { ApiClient } from '../api/client';
import { TMDBMovieSummary } from '../types';
import { Search, Sparkles, CheckCircle2, Film, AlertCircle, Loader2, Calendar } from 'lucide-react';

interface Props {
  onMovieImported?: () => void;
}

export const TMDBImportView: React.FC<Props> = ({ onMovieImported }) => {
  const [query, setQuery] = useState('Inception');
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
        text: `Successfully imported "${movie.title}" into catalog!`,
        type: 'success',
      });
      // Mark as imported in local state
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
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-400" />
          <h2 className="text-xl font-bold text-white tracking-tight">TMDB Movie Catalog Importer</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Search the TMDB international metadata registry and import posters, cast, crew, backdrops, and genres with 1 click.
        </p>
      </div>

      {/* Search Input Bar */}
      <form onSubmit={handleSearch} className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search TMDB by movie title (e.g. Interstellar, Oppenheimer, The Dark Knight)..."
            className="w-full rounded-xl border border-slate-700 bg-slate-900/90 py-2.5 pl-10 pr-4 text-xs text-white placeholder-slate-500 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 transition-all"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-red-950/40 hover:from-red-500 hover:to-red-600 transition-all disabled:opacity-50"
        >
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Search Catalog
        </button>
      </form>

      {/* Notification Banner */}
      {notification && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-xs ${
            notification.type === 'success'
              ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/20 bg-red-500/10 text-red-300'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-400" />
          )}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Search Results Grid */}
      {results.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {results.map((m) => (
            <div
              key={m.tmdbId}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden hover:border-slate-700 transition-all group"
            >
              <div>
                <div className="relative aspect-[2/3] w-full bg-slate-800 overflow-hidden">
                  {m.posterUrl ? (
                    <img
                      src={m.posterUrl}
                      alt={m.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-600">
                      <Film className="h-12 w-12" />
                    </div>
                  )}

                  {m.alreadyImported && (
                    <div className="absolute top-2 right-2 flex items-center gap-1 rounded-md bg-emerald-600/90 backdrop-blur-sm px-2 py-0.5 text-[10px] font-bold text-white shadow">
                      <CheckCircle2 className="h-3 w-3" /> Imported
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <h4 className="font-bold text-white text-sm line-clamp-1 group-hover:text-red-400 transition-colors">
                    {m.title}
                  </h4>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Calendar className="h-3 w-3" />
                    <span>{m.releaseDate ? m.releaseDate.substring(0, 4) : 'N/A'}</span>
                    <span>•</span>
                    <span>ID: {m.tmdbId}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400 line-clamp-3 leading-relaxed">
                    {m.overview || 'No synopsis provided by external catalog.'}
                  </p>
                </div>
              </div>

              <div className="p-4 pt-0">
                <button
                  onClick={() => handleImport(m)}
                  disabled={importingId === m.tmdbId || m.alreadyImported}
                  className={`w-full flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-all shadow-sm ${
                    m.alreadyImported
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
                      : 'bg-red-600 text-white hover:bg-red-500 shadow-red-950/40'
                  }`}
                >
                  {importingId === m.tmdbId ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Importing Metadata...
                    </>
                  ) : m.alreadyImported ? (
                    'In Catalog'
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Import to Catalog
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        !searching && (
          <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center">
            <Film className="mx-auto h-12 w-12 text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-400">No TMDB search results yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Type a movie title above and press Search to pull rich metadata directly from TMDB API.
            </p>
          </div>
        )
      )}
    </div>
  );
};

