import React, { useState } from 'react';
import { ApiClient } from '../api/client';
import { TMDBMovieSummary } from '../types';
import { ui } from '../theme/theme';
import {
  Search,
  Sparkles,
  CheckCircle2,
  Film,
  Tv,
  Calendar,
  Link as LinkIcon,
  AlertCircle,
  Loader2,
  Star,
  Eye,
  X,
  Layers,
  Clapperboard,
  Check,
} from 'lucide-react';
import { MovieCardGridSkeleton } from '../components/common/Skeleton';

interface Props {
  onMovieImported?: () => void;
}

const POPULAR_LANGUAGES = [
  { code: '', label: 'All Languages' },
  { code: 'hi-IN', label: 'Hindi (hi-IN)' },
  { code: 'en-US', label: 'English (en-US)' },
  { code: 'ko-KR', label: 'Korean (ko-KR)' },
  { code: 'ja-JP', label: 'Japanese (ja-JP)' },
  { code: 'ta-IN', label: 'Tamil (ta-IN)' },
  { code: 'te-IN', label: 'Telugu (te-IN)' },
  { code: 'es-ES', label: 'Spanish (es-ES)' },
  { code: 'fr-FR', label: 'French (fr-FR)' },
  { code: 'de-DE', label: 'German (de-DE)' },
  { code: 'zh-CN', label: 'Chinese (zh-CN)' },
];

const POPULAR_YEARS = [
  { value: '', label: 'All Years' },
  { value: '2026', label: '2026' },
  { value: '2025', label: '2025' },
  { value: '2024', label: '2024' },
  { value: '2023', label: '2023' },
  { value: '2022', label: '2022' },
  { value: '2020', label: '2020s' },
  { value: '2010', label: '2010s' },
  { value: '2000', label: '2000s' },
];

export const TMDBImportView: React.FC<Props> = ({ onMovieImported }) => {
  const [query, setQuery] = useState('');
  const [contentType, setContentType] = useState<'all' | 'movie' | 'tv'>('all');
  const [language, setLanguage] = useState('');
  const [year, setYear] = useState('');

  const [results, setResults] = useState<TMDBMovieSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Preview Drawer State
  const [previewItem, setPreviewItem] = useState<any | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Smart Query Detection
  const detectQueryType = (input: string) => {
    const trimmed = input.trim();
    if (/themoviedb\.org\/movie\/(\d+)/i.test(trimmed)) {
      return { type: 'TMDB_MOVIE_URL', label: 'TMDB Movie URL detected' };
    }
    if (/themoviedb\.org\/tv\/(\d+)/i.test(trimmed)) {
      return { type: 'TMDB_TV_URL', label: 'TMDB TV Series URL detected' };
    }
    if (/imdb\.com\/title\/(tt\d+)/i.test(trimmed) || /^tt\d+$/i.test(trimmed)) {
      return { type: 'IMDB_ID', label: 'IMDb ID / Title URL detected' };
    }
    if (/^\d+$/.test(trimmed)) {
      return { type: 'NUMERIC_ID', label: 'TMDB Numeric ID detected' };
    }
    return null;
  };

  const detectedInfo = detectQueryType(query);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    try {
      setSearching(true);
      setNotification(null);

      const res = await ApiClient.searchTMDB({
        query: query.trim(),
        type: contentType,
        language: language || undefined,
        year: year ? parseInt(year, 10) : undefined,
      });

      setResults(res || []);
      if (!res || res.length === 0) {
        setNotification({
          text: `No matching ${contentType === 'tv' ? 'web series' : contentType === 'movie' ? 'movies' : 'titles'} found on TMDB.`,
          type: 'error',
        });
      }
    } catch (err: any) {
      setNotification({ text: err.message || 'Failed to search TMDB', type: 'error' });
    } finally {
      setSearching(false);
    }
  };

  const handleImport = async (item: TMDBMovieSummary) => {
    try {
      setImportingId(item.tmdbId);
      setNotification(null);

      const mediaType = item.mediaType || (contentType === 'tv' ? 'tv' : 'movie');
      await ApiClient.importTMDB(item.tmdbId, mediaType);

      setNotification({
        text: `Successfully imported "${item.title}" into catalog (${mediaType === 'tv' ? 'Web Series with seasons' : 'Movie'}).`,
        type: 'success',
      });

      setResults((prev) =>
        prev.map((m) => (m.tmdbId === item.tmdbId ? { ...m, alreadyImported: true } : m))
      );

      if (previewItem && previewItem.tmdbId === item.tmdbId) {
        setPreviewItem((prev: any) => ({ ...prev, alreadyImported: true }));
      }

      if (onMovieImported) onMovieImported();
    } catch (err: any) {
      setNotification({ text: err.message || 'Import failed', type: 'error' });
    } finally {
      setImportingId(null);
    }
  };

  const openPreview = async (item: TMDBMovieSummary) => {
    try {
      setLoadingPreview(true);
      setPreviewItem(item);
      const mediaType = item.mediaType || (contentType === 'tv' ? 'tv' : 'movie');
      const details = await ApiClient.getTMDBPreview(item.tmdbId, mediaType);
      setPreviewItem({ ...details, alreadyImported: item.alreadyImported });
    } catch (err: any) {
      setNotification({ text: `Could not load full preview: ${err.message}`, type: 'error' });
    } finally {
      setLoadingPreview(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">TMDB & Web Series Ingestion</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Search TMDB & IMDb registry by Title, ID, or URL. Import complete Movies and Web Series with seasons, episodes, and cast.
          </p>
        </div>
      </div>

      {/* Multi-Term Search Studio Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-3.5">
        {/* Content Type Selector (All vs Movies vs Web Series) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-100/90 p-1 border border-slate-200/70 text-xs font-medium">
            <button
              type="button"
              onClick={() => setContentType('all')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                contentType === 'all'
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clapperboard className="h-3.5 w-3.5" />
              All Content
            </button>
            <button
              type="button"
              onClick={() => setContentType('movie')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                contentType === 'movie'
                  ? 'bg-white text-purple-700 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              Movies
            </button>
            <button
              type="button"
              onClick={() => setContentType('tv')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                contentType === 'tv'
                  ? 'bg-white text-emerald-700 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tv className="h-3.5 w-3.5" />
              Web Series / Shows
            </button>
          </div>

          {detectedInfo && (
            <span className="flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-[11px] font-semibold text-purple-700 animate-fadeIn">
              <LinkIcon className="h-3 w-3" />
              {detectedInfo.label}
            </span>
          )}
        </div>

        {/* Search Inputs & Filters */}
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
          {/* Main Query Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, paste TMDB / IMDb URL, or enter ID (e.g. Severance, tt0903747, 60625)..."
              className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all shadow-2xs"
            />
          </div>

          {/* Language Filter */}
          <div className="w-full md:w-44">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-800 focus:border-purple-500 focus:outline-none shadow-2xs"
            >
              {POPULAR_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          {/* Year Filter */}
          <div className="w-full md:w-32">
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-800 focus:border-purple-500 focus:outline-none shadow-2xs"
            >
              {POPULAR_YEARS.map((y) => (
                <option key={y.value} value={y.value}>
                  {y.label}
                </option>
              ))}
            </select>
          </div>

          {/* Submit Search Button */}
          <button
            type="submit"
            disabled={searching}
            className={`${ui.btnPrimary} py-2.5 px-5 shrink-0 rounded-xl`}
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>Search</span>
          </button>
        </form>
      </div>

      {/* Notification Banner */}
      {notification && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs shadow-2xs animate-fadeIn ${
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
          <p className="text-xs text-slate-500 font-medium">Querying TMDB & IMDb registry catalog...</p>
          <MovieCardGridSkeleton count={8} />
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>Found {results.length} matching titles</span>
            <span className="font-mono text-[11px]">Click 'Preview' to view full cast & seasons</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4.5">
            {results.map((m) => {
              const isSeries = m.mediaType === 'tv';
              return (
                <div
                  key={`${m.mediaType || 'm'}-${m.tmdbId}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs hover:border-slate-300 hover:shadow-md transition-all duration-200"
                >
                  <div>
                    {/* Poster Canvas */}
                    <div className="relative aspect-[2/3] w-full bg-slate-100 overflow-hidden">
                      {m.posterUrl ? (
                        <img
                          src={m.posterUrl}
                          alt={m.title}
                          className="h-full w-full object-cover group-hover:scale-102 transition-transform duration-300"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          {isSeries ? <Tv className="h-10 w-10" /> : <Film className="h-10 w-10" />}
                        </div>
                      )}

                      {/* Content Type Pill */}
                      <div className="absolute top-2.5 left-2.5">
                        <span
                          className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold shadow-xs ${
                            isSeries
                              ? 'bg-emerald-600 text-white'
                              : 'bg-purple-600 text-white'
                          }`}
                        >
                          {isSeries ? <Tv className="h-3 w-3" /> : <Film className="h-3 w-3" />}
                          {isSeries ? 'WEB SERIES' : 'MOVIE'}
                        </span>
                      </div>

                      {/* In Catalog Badge */}
                      {m.alreadyImported && (
                        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-md bg-slate-900/80 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-500/30 shadow-xs">
                          <CheckCircle2 className="h-3 w-3 text-emerald-400" /> In Catalog
                        </div>
                      )}

                      {/* Rating pill */}
                      {m.voteAverage && m.voteAverage > 0 ? (
                        <div className="absolute bottom-2 left-2.5 flex items-center gap-1 rounded-md bg-black/70 backdrop-blur-xs px-1.5 py-0.5 text-[10px] font-medium text-amber-300 shadow-xs">
                          <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                          <span>{m.voteAverage.toFixed(1)}</span>
                        </div>
                      ) : null}
                    </div>

                    {/* Metadata Body */}
                    <div className="p-3.5 space-y-1.5">
                      <h4 className="font-semibold text-slate-900 text-sm truncate" title={m.title}>
                        {m.title}
                      </h4>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {m.releaseDate ? m.releaseDate.substring(0, 4) : 'N/A'}
                        </span>
                        <span>•</span>
                        <span className="uppercase font-mono text-[10px] px-1 bg-slate-100 rounded text-slate-600">
                          {m.originalLanguage || 'EN'}
                        </span>
                        {isSeries && m.totalSeasons ? (
                          <>
                            <span>•</span>
                            <span className="text-emerald-700 font-medium">
                              {m.totalSeasons} {m.totalSeasons === 1 ? 'Season' : 'Seasons'}
                            </span>
                          </>
                        ) : null}
                      </div>

                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {m.overview || 'No synopsis provided.'}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="p-3.5 pt-0 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => openPreview(m)}
                      className="flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                    >
                      <Eye className="h-3.5 w-3.5 text-slate-400" /> Preview
                    </button>

                    <button
                      onClick={() => handleImport(m)}
                      disabled={importingId === m.tmdbId || m.alreadyImported}
                      className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-xs font-semibold transition-colors shadow-2xs ${
                        m.alreadyImported
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                          : isSeries
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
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
                          <Sparkles className="h-3.5 w-3.5" /> Import
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        !searching && (
          <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center bg-white shadow-2xs">
            <div className="flex justify-center gap-3 text-slate-300 mb-2">
              <Film className="h-8 w-8" />
              <Tv className="h-8 w-8" />
            </div>
            <p className="text-sm font-semibold text-slate-700">Find Movies & Web Series</p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Search by title (e.g. <i>Severance</i>, <i>Avatar</i>), paste a direct TMDB or IMDb URL, or enter an ID (e.g. <i>tt1375666</i>, <i>60625</i>).
            </p>
          </div>
        )
      )}

      {/* Details & Seasons Preview Drawer */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header Banner */}
            <div className="relative h-44 w-full bg-slate-900 overflow-hidden shrink-0">
              {previewItem.backdropUrl ? (
                <img
                  src={previewItem.backdropUrl}
                  alt={previewItem.title}
                  className="h-full w-full object-cover opacity-60"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"></div>

              <button
                onClick={() => setPreviewItem(null)}
                className="absolute top-4 right-4 rounded-full bg-black/50 p-1.5 text-white/80 hover:text-white hover:bg-black/70 transition"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
                <div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold text-white mb-1.5 ${
                      previewItem.mediaType === 'tv' ? 'bg-emerald-600' : 'bg-purple-600'
                    }`}
                  >
                    {previewItem.mediaType === 'tv' ? 'WEB SERIES' : 'MOVIE'}
                  </span>
                  <h3 className="text-lg font-bold text-white tracking-wide truncate max-w-md">
                    {previewItem.title}
                  </h3>
                  <p className="text-xs text-slate-300 font-mono">
                    {previewItem.releaseDate ? previewItem.releaseDate.substring(0, 4) : 'N/A'} • TMDB ID #{previewItem.tmdbId}
                  </p>
                </div>

                <button
                  onClick={() => handleImport(previewItem)}
                  disabled={importingId === previewItem.tmdbId || previewItem.alreadyImported}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold shadow-md transition ${
                    previewItem.alreadyImported
                      ? 'bg-slate-700 text-slate-300 cursor-not-allowed'
                      : previewItem.mediaType === 'tv'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-purple-600 hover:bg-purple-700 text-white'
                  }`}
                >
                  {importingId === previewItem.tmdbId ? (
                    <span className="flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Ingesting...
                    </span>
                  ) : previewItem.alreadyImported ? (
                    <span className="flex items-center gap-1">
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> In Catalog
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" /> Import Now
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Scrollable Preview Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700">
              {loadingPreview ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2 text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                  <p>Fetching full season breakdown and cast metadata...</p>
                </div>
              ) : (
                <>
                  {/* Overview */}
                  <div>
                    <h5 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-1">Synopsis</h5>
                    <p className="leading-relaxed text-slate-600">{previewItem.overview || 'No synopsis provided.'}</p>
                  </div>

                  {/* Web Series Seasons Breakdown (if TV) */}
                  {previewItem.mediaType === 'tv' && previewItem.seasons && (
                    <div>
                      <h5 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-emerald-600" />
                        Available Seasons ({previewItem.seasons.length})
                      </h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {previewItem.seasons.map((s: any) => (
                          <div
                            key={s.id || s.seasonNumber}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 flex items-center justify-between"
                          >
                            <div>
                              <p className="font-semibold text-slate-800">{s.name}</p>
                              <p className="text-[11px] text-slate-400">
                                {s.episodeCount} Episodes {s.airDate ? `• ${s.airDate.substring(0, 4)}` : ''}
                              </p>
                            </div>
                            <span className="rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5">
                              Ready
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Cast */}
                  {previewItem.cast && previewItem.cast.length > 0 && (
                    <div>
                      <h5 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-2">Featured Cast</h5>
                      <div className="flex flex-wrap gap-2">
                        {previewItem.cast.map((c: any, idx: number) => (
                          <span
                            key={idx}
                            className="rounded-lg bg-slate-100 border border-slate-200/80 px-2.5 py-1 text-slate-700 text-[11px]"
                          >
                            <b>{c.name}</b> {c.character ? `as ${c.character}` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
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
