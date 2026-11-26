import React, { useState, useEffect } from 'react';
import { Movie } from '../../types';
import { getAssetUrl } from '../../theme/theme';
import {
  Search,
  Download,
  Plus,
  RefreshCw,
  MoreVertical,
  CheckCircle2,
  Layers,
  Clock,
  Calendar,
  Archive,
  XCircle,
  Film,
  Tv,
  Star,
  Play,
  Edit,
  RotateCcw,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Send,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { MovieTableSkeleton } from '../common/Skeleton';

interface Props {
  movies: Movie[];
  loading: boolean;
  contentType: 'ALL' | 'MOVIE' | 'SERIES';
  onContentTypeChange: (type: 'ALL' | 'MOVIE' | 'SERIES') => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  statusFilterValue: string;
  onStatusFilterChange: (s: string) => void;
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onRefresh: () => void;
  onSelectMovie: (movie: Movie) => void;
  onEditMovie: (movie: Movie) => void;
  onPreviewMovie: (movie: Movie) => void;
  onReplaceVideo: (movie: Movie) => void;
  onDuplicateMovie: (movie: Movie) => void;
  onPublishMovie: (movie: Movie) => void;
  onUnpublishMovie: (movie: Movie) => void;
  onScheduleMovie: (movie: Movie) => void;
  onArchiveMovie: (movie: Movie) => void;
  onDeleteMovie: (movie: Movie) => void;
  onBulkAction: (action: 'PUBLISH' | 'UNPUBLISH' | 'ARCHIVE' | 'DELETE', ids: string[]) => void;
  onCreateMovie: () => void;
}

export const MovieListingTable: React.FC<Props> = ({
  movies,
  loading,
  contentType,
  onContentTypeChange,
  searchQuery,
  onSearchQueryChange,
  statusFilterValue,
  onStatusFilterChange,
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
  onRefresh,
  onSelectMovie,
  onEditMovie,
  onPreviewMovie,
  onReplaceVideo,
  onDuplicateMovie,
  onPublishMovie,
  onUnpublishMovie,
  onScheduleMovie,
  onArchiveMovie,
  onDeleteMovie,
  onBulkAction,
  onCreateMovie,
}) => {
  // Search & Filter state
  const [searchTmdbId, setSearchTmdbId] = useState('');
  const [genreFilter, setGenreFilter] = useState('ALL');
  const [languageFilter, setLanguageFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL'); // ALL, FREE, PREMIUM
  const [featuredFilter, setFeaturedFilter] = useState('ALL'); // ALL, FEATURED, STANDARD
  const [sortBy, setSortBy] = useState<'title' | 'release_date' | 'created_at' | 'updated_at'>('created_at');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');

  // Multi-selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Active contextual menu dropdown (fixed viewport coordinates to prevent clipping)
  const [activeMenu, setActiveMenu] = useState<{
    movie: Movie;
    top?: number;
    bottom?: number;
    right: number;
  } | null>(null);

  useEffect(() => {
    if (!activeMenu) return;
    const handleDismiss = () => setActiveMenu(null);
    window.addEventListener('scroll', handleDismiss, true);
    window.addEventListener('resize', handleDismiss);
    return () => {
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('resize', handleDismiss);
    };
  }, [activeMenu]);

  const handleToggleMenu = (e: React.MouseEvent<HTMLButtonElement>, movie: Movie) => {
    e.stopPropagation();
    if (activeMenu?.movie.id === movie.id) {
      setActiveMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const menuHeight = 320;

    if (spaceBelow < menuHeight && rect.top > menuHeight) {
      setActiveMenu({
        movie,
        bottom: window.innerHeight - rect.top + 6,
        right: window.innerWidth - rect.right,
      });
    } else {
      setActiveMenu({
        movie,
        top: rect.bottom + 6,
        right: window.innerWidth - rect.right,
      });
    }
  };

  // Filter movies in client (additional sub-filters on current page)
  const filteredMovies = movies.filter((m) => {
    if (searchTmdbId.trim()) {
      if (!m.external_id || !String(m.external_id).includes(searchTmdbId.trim())) return false;
    }
    if (genreFilter !== 'ALL') {
      const hasG = m.genres?.some((g) => g.name.toLowerCase() === genreFilter.toLowerCase());
      if (!hasG) return false;
    }
    if (languageFilter !== 'ALL' && m.original_language !== languageFilter) return false;
    if (yearFilter !== 'ALL') {
      const y = m.release_date ? new Date(m.release_date).getFullYear().toString() : '';
      if (y !== yearFilter) return false;
    }
    if (tierFilter === 'PREMIUM' && !m.is_premium) return false;
    if (tierFilter === 'FREE' && m.is_premium) return false;
    if (featuredFilter === 'FEATURED' && !m.is_featured) return false;
    if (featuredFilter === 'STANDARD' && m.is_featured) return false;

    return true;
  });

  // Sort movies
  const sortedMovies = [...filteredMovies].sort((a, b) => {
    let aVal: any = a[sortBy];
    let bVal: any = b[sortBy];

    if (!aVal) return 1;
    if (!bVal) return -1;

    if (sortBy === 'title') {
      return sortOrder === 'ASC' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return sortOrder === 'ASC'
      ? new Date(aVal).getTime() - new Date(bVal).getTime()
      : new Date(bVal).getTime() - new Date(aVal).getTime();
  });

  // Current page items (already paginated by server)
  const paginatedMovies = sortedMovies;

  // Selection handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(paginatedMovies.map((m) => m.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Export functions
  const exportCSV = () => {
    const headers = [
      'ID',
      'Title',
      'TMDB_ID',
      'Release_Year',
      'Runtime_Mins',
      'Language',
      'Status',
      'Is_Premium',
      'Is_Featured',
      'Last_Updated',
    ];
    const rows = sortedMovies.map((m) => [
      m.id,
      `"${m.title.replace(/"/g, '""')}"`,
      m.external_id || '',
      m.release_date ? new Date(m.release_date).getFullYear() : '',
      m.runtime_minutes || '',
      m.original_language || '',
      m.status,
      m.is_premium ? 'YES' : 'NO',
      m.is_featured ? 'YES' : 'NO',
      m.updated_at,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `kmovie_catalog_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(sortedMovies, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `kmovie_catalog_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const resetFilters = () => {
    onSearchQueryChange('');
    setSearchTmdbId('');
    onStatusFilterChange('ALL');
    onContentTypeChange('ALL');
    setGenreFilter('ALL');
    setLanguageFilter('ALL');
    setYearFilter('ALL');
    setTierFilter('ALL');
    setFeaturedFilter('ALL');
    onPageChange(1);
  };

  const getStatusBadge = (status: Movie['status']) => {
    switch (status) {
      case 'LIVE':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3 text-emerald-600" /> LIVE
          </span>
        );
      case 'READY':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 border border-blue-200">
            <Layers className="h-3 w-3 text-blue-600" /> READY
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 border border-amber-200 animate-pulse">
            <Clock className="h-3 w-3 text-amber-600" /> PROCESSING
          </span>
        );
      case 'SCHEDULED':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-[11px] font-bold text-purple-700 border border-purple-200">
            <Calendar className="h-3 w-3 text-purple-600" /> SCHEDULED
          </span>
        );
      case 'ARCHIVED':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 border border-slate-200">
            ARCHIVED
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
            <XCircle className="h-3 w-3 text-rose-600" /> FAILED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Movie Catalog Operations</h2>
          <p className="text-xs text-slate-500">
            Manage movie lifecycle, transcoded renditions, subtitles, audio tracks, and publishing states.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Export dropdown */}
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Export CSV
          </button>
          <button
            onClick={exportJSON}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            JSON
          </button>

          <button
            onClick={onCreateMovie}
            className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 shadow-xs transition"
          >
            <Plus className="h-4 w-4" />
            Create Movie
          </button>
        </div>
      </div>

      {/* Movies / Series Separation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => onContentTypeChange('ALL')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              contentType === 'ALL'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Catalog
          </button>
          <button
            type="button"
            onClick={() => onContentTypeChange('MOVIE')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              contentType === 'MOVIE'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Film className="h-3.5 w-3.5 text-purple-600" />
            Movies
          </button>
          <button
            type="button"
            onClick={() => onContentTypeChange('SERIES')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              contentType === 'SERIES'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tv className="h-3.5 w-3.5 text-purple-600" />
            Web Series
          </button>
        </div>

        <span className="text-xs text-slate-500 font-medium">
          {totalItems} {contentType === 'SERIES' ? 'series' : contentType === 'MOVIE' ? 'movies' : 'titles'} total
        </span>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Title search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search by title or director..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none shadow-2xs"
            />
          </div>

          {/* TMDB ID search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchTmdbId}
              onChange={(e) => setSearchTmdbId(e.target.value)}
              placeholder="Filter by TMDB ID..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none shadow-2xs"
            />
          </div>

          {/* Publication status filter */}
          <select
            value={statusFilterValue}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-purple-600 focus:outline-none shadow-2xs"
          >
            <option value="ALL">All Publication States</option>
            <option value="LIVE">Live</option>
            <option value="READY">Ready (Awaiting Publish)</option>
            <option value="PROCESSING">Processing Transcode</option>
            <option value="DRAFT">Draft</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="UNPUBLISHED">Unpublished</option>
            <option value="ARCHIVED">Archived</option>
            <option value="FAILED">Failed</option>
          </select>

          {/* Tier filter */}
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-purple-600 focus:outline-none shadow-2xs"
          >
            <option value="ALL">All Tiers (Free & Premium)</option>
            <option value="FREE">Free Tier Only</option>
            <option value="PREMIUM">Premium Paywall Only</option>
          </select>
        </div>

        {/* Secondary filters row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Featured filter */}
            <select
              value={featuredFilter}
              onChange={(e) => setFeaturedFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none shadow-2xs hover:border-slate-300 transition-colors"
            >
              <option value="ALL">Featured & Standard</option>
              <option value="FEATURED">Featured Hero Only</option>
              <option value="STANDARD">Standard Catalog Only</option>
            </select>

            {/* Language filter */}
            <select
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none shadow-2xs hover:border-slate-300 transition-colors"
            >
              <option value="ALL">All Languages</option>
              <option value="en">English (en)</option>
              <option value="es">Spanish (es)</option>
              <option value="fr">French (fr)</option>
              <option value="de">German (de)</option>
              <option value="hi">Hindi (hi)</option>
              <option value="ja">Japanese (ja)</option>
              <option value="ko">Korean (ko)</option>
            </select>

            {/* Sort by & Direction (Stripe unified control) */}
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white shadow-2xs overflow-hidden">
              <span className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border-r border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider select-none">
                <ArrowUpDown className="h-3 w-3 text-slate-400" />
                <span>Sort</span>
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="!border-0 !shadow-none !rounded-none pl-2.5 pr-7 py-1.5 text-xs font-medium text-slate-700 cursor-pointer bg-transparent focus:!ring-0 focus:!border-0"
              >
                <option value="created_at">Date Created</option>
                <option value="updated_at">Last Updated</option>
                <option value="title">Title (A-Z)</option>
                <option value="release_date">Release Date</option>
              </select>
              <button
                type="button"
                onClick={() => setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC')}
                className="flex items-center gap-1 px-2.5 py-1.5 border-l border-slate-200 text-xs font-semibold text-slate-600 hover:text-purple-600 hover:bg-slate-50 transition-colors"
                title={`Sort order: ${sortOrder === 'ASC' ? 'Ascending' : 'Descending'}. Click to toggle.`}
              >
                {sortOrder === 'ASC' ? (
                  <>
                    <ArrowUp className="h-3 w-3 text-purple-600" />
                    <span>ASC</span>
                  </>
                ) : (
                  <>
                    <ArrowDown className="h-3 w-3 text-purple-600" />
                    <span>DESC</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={resetFilters}
              className="text-xs text-purple-600 hover:text-purple-800 font-medium"
            >
              Reset Filters
            </button>
            <button
              onClick={onRefresh}
              className="rounded-md border border-slate-200 bg-white p-1 text-slate-400 hover:text-slate-800 transition"
              title="Refresh catalog"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bulk action floating bar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-purple-900 text-white px-4 py-2.5 shadow-lg text-xs animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="font-semibold">{selectedIds.length} movies selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onBulkAction('PUBLISH', selectedIds)}
              className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-500 transition"
            >
              Bulk Publish
            </button>
            <button
              onClick={() => onBulkAction('UNPUBLISH', selectedIds)}
              className="rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-500 transition"
            >
              Bulk Unpublish
            </button>
            <button
              onClick={() => onBulkAction('ARCHIVE', selectedIds)}
              className="rounded-lg bg-slate-700 px-3 py-1 font-semibold text-white hover:bg-slate-600 transition"
            >
              Bulk Archive
            </button>
            <button
              onClick={() => onBulkAction('DELETE', selectedIds)}
              className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-500 transition"
            >
              Bulk Delete
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="text-slate-300 hover:text-white px-2"
            >
              ✕ Clear
            </button>
          </div>
        </div>
      )}

      {/* Movies Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 w-8">
                  <input
                    type="checkbox"
                    checked={
                      paginatedMovies.length > 0 &&
                      paginatedMovies.every((m) => selectedIds.includes(m.id))
                    }
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                  />
                </th>
                <th className="px-3 py-3 w-12">Poster</th>
                <th className="px-4 py-3 min-w-[200px]">Movie Title</th>
                <th className="px-3 py-3">Year</th>
                <th className="px-3 py-3">Runtime</th>
                <th className="px-3 py-3">Lang</th>
                <th className="px-4 py-3">Genres</th>
                <th className="px-3 py-3">Quality</th>
                <th className="px-3 py-3">Transcode</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Tier</th>
                <th className="px-3 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            {loading ? (
              <MovieTableSkeleton rows={pageSize || 8} />
            ) : (
              <tbody className="divide-y divide-slate-100">
                {paginatedMovies.map((m) => {
                  const isSelected = selectedIds.includes(m.id);
                  const hasRenditions = m.renditions && m.renditions.length > 0;
                  const topQuality = hasRenditions
                    ? m.renditions![0]?.resolution_label || '1080p'
                    : '-';

                  return (
                    <tr
                      key={m.id}
                      className={`hover:bg-slate-50/70 transition ${isSelected ? 'bg-purple-50/40' : ''
                        }`}
                    >
                      {/* Checkbox */}
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(m.id)}
                          className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                        />
                      </td>

                      {/* Poster thumbnail */}
                      <td className="px-3 py-3">
                        <div
                          onClick={() => onSelectMovie(m)}
                          className="h-10 w-7 rounded bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center cursor-pointer shrink-0"
                        >
                          {m.poster_storage_key ? (
                            <img
                              src={getAssetUrl(m.poster_storage_key)}
                              alt=""
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <Film className="h-3.5 w-3.5 text-slate-400" />
                          )}
                        </div>
                      </td>

                      {/* Movie title */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            onClick={() => onSelectMovie(m)}
                            className="font-semibold text-slate-900 hover:text-purple-600 cursor-pointer"
                          >
                            {m.title}
                          </span>
                          {m.content_type === 'SERIES' && (
                            <span className="rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold px-1.5 py-0.5 shrink-0 border border-emerald-200">
                              SERIES{m.total_seasons ? ` • ${m.total_seasons}S` : ''}
                            </span>
                          )}
                          {m.is_featured && (
                            <Star className="h-3 w-3 text-amber-500 fill-current shrink-0" />
                          )}
                        </div>
                        {m.director && (
                          <span className="text-[11px] text-slate-400 block truncate">
                            Dir: {m.director}
                          </span>
                        )}
                        {m.external_id && (
                          <span className="text-[10px] font-mono text-slate-400 block">
                            TMDB #{m.external_id}
                          </span>
                        )}
                      </td>

                      {/* Release year */}
                      <td className="px-3 py-3 text-slate-600 font-mono">
                        {m.release_date ? new Date(m.release_date).getFullYear() : '-'}
                      </td>

                      {/* Runtime */}
                      <td className="px-3 py-3 text-slate-600">
                        {m.runtime_minutes ? `${m.runtime_minutes}m` : '-'}
                      </td>

                      {/* Language */}
                      <td className="px-3 py-3 font-mono uppercase text-slate-600">
                        {m.original_language || 'en'}
                      </td>

                      {/* Genres */}
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[140px]">
                          {m.genres?.slice(0, 2).map((g) => (
                            <span
                              key={g.id}
                              className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200"
                            >
                              {g.name}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Video quality */}
                      <td className="px-3 py-3 font-mono font-medium text-slate-700">
                        {topQuality}
                      </td>

                      {/* Video processing status */}
                      <td className="px-3 py-3">
                        {hasRenditions ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Ready
                          </span>
                        ) : m.status === 'PROCESSING' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 animate-pulse">
                            <Clock className="h-3 w-3 text-amber-600" /> Encoding
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">None</span>
                        )}
                      </td>

                      {/* Publication status */}
                      <td className="px-3 py-3">{getStatusBadge(m.status)}</td>

                      {/* Free / Premium */}
                      <td className="px-3 py-3">
                        {m.is_premium ? (
                          <span className="rounded bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.5 text-[10px] font-bold">
                            PREMIUM
                          </span>
                        ) : (
                          <span className="rounded bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 text-[10px]">
                            FREE
                          </span>
                        )}
                      </td>

                      {/* Last updated */}
                      <td className="px-3 py-3 text-slate-400 text-[11px] whitespace-nowrap">
                        {new Date(m.updated_at).toLocaleDateString()}
                      </td>

                      {/* Actions contextual menu */}
                      <td className="px-4 py-3 text-right relative">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onSelectMovie(m)}
                            title="View Details"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onPreviewMovie(m)}
                            disabled={!hasRenditions}
                            title={hasRenditions ? 'Preview HLS Stream' : 'Requires transcoded video'}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-purple-50 hover:text-purple-600 disabled:opacity-30 transition"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </button>

                          {/* More menu toggle */}
                          <button
                            type="button"
                            onClick={(e) => handleToggleMenu(e, m)}
                            className={`rounded-lg p-1.5 transition ${activeMenu?.movie.id === m.id
                                ? 'bg-purple-100 text-purple-700'
                                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-800'
                              }`}
                            title="Actions menu"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {paginatedMovies.length === 0 && (
                  <tr>
                    <td colSpan={13} className="px-6 py-12 text-center text-xs text-slate-400">
                      No movies found matching current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            )}
          </table>
        </div>

        {/* Pagination bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs text-slate-600 gap-3">
          <div className="flex items-center gap-3">
            <span>
              Showing {totalItems === 0 ? 0 : (page - 1) * pageSize + 1} to{' '}
              {Math.min(page * pageSize, totalItems)} of {totalItems} movies
            </span>
            <div className="flex items-center gap-1.5 text-slate-500">
              <span>Per page:</span>
              <select
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white pl-2.5 pr-6 py-0.5 text-xs font-medium text-slate-700 focus:outline-none shadow-2xs"
              >
                <option value={10}>10</option>
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-medium px-2">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Contextual Action Menu (Fixed coordinates to avoid overflow clipping) */}
      {activeMenu && (
        <>
          <div
            className="fixed inset-0 z-40 bg-transparent"
            onClick={() => setActiveMenu(null)}
          />
          <div
            style={{
              position: 'fixed',
              top: activeMenu.top !== undefined ? `${activeMenu.top}px` : undefined,
              bottom: activeMenu.bottom !== undefined ? `${activeMenu.bottom}px` : undefined,
              right: `${activeMenu.right}px`,
            }}
            className="z-50 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-2xl text-left text-xs font-medium animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                const m = activeMenu.movie;
                setActiveMenu(null);
                onSelectMovie(m);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Eye className="h-3.5 w-3.5 text-slate-400" />
              <span>View Details</span>
            </button>

            <button
              onClick={() => {
                const m = activeMenu.movie;
                setActiveMenu(null);
                onEditMovie(m);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Edit className="h-3.5 w-3.5 text-slate-400" />
              <span>Edit Movie</span>
            </button>

            <button
              onClick={() => {
                const m = activeMenu.movie;
                setActiveMenu(null);
                onReplaceVideo(m);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-purple-600" />
              <span>Replace Video</span>
            </button>

            <button
              onClick={() => {
                const m = activeMenu.movie;
                setActiveMenu(null);
                onDuplicateMovie(m);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Copy className="h-3.5 w-3.5 text-slate-400" />
              <span>Duplicate Metadata</span>
            </button>

            <div className="my-1 border-t border-slate-100" />

            {activeMenu.movie.status === 'LIVE' ? (
              <button
                onClick={() => {
                  const m = activeMenu.movie;
                  setActiveMenu(null);
                  onUnpublishMovie(m);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <XCircle className="h-3.5 w-3.5 text-amber-600" />
                <span>Unpublish Title</span>
              </button>
            ) : activeMenu.movie.status === 'READY' || activeMenu.movie.status === 'UNPUBLISHED' ? (
              <>
                <button
                  onClick={() => {
                    const m = activeMenu.movie;
                    setActiveMenu(null);
                    onPublishMovie(m);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-emerald-700 hover:bg-emerald-50 transition-colors"
                >
                  <Send className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Publish Now</span>
                </button>
                <button
                  onClick={() => {
                    const m = activeMenu.movie;
                    setActiveMenu(null);
                    onScheduleMovie(m);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-purple-700 hover:bg-purple-50 transition-colors"
                >
                  <Calendar className="h-3.5 w-3.5 text-purple-600" />
                  <span>Schedule Publish</span>
                </button>
              </>
            ) : null}

            {activeMenu.movie.status !== 'ARCHIVED' ? (
              <button
                onClick={() => {
                  const m = activeMenu.movie;
                  setActiveMenu(null);
                  onArchiveMovie(m);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Archive className="h-3.5 w-3.5 text-slate-400" />
                <span>Archive</span>
              </button>
            ) : null}

            <div className="my-1 border-t border-slate-100" />

            <button
              onClick={() => {
                const m = activeMenu.movie;
                setActiveMenu(null);
                onDeleteMovie(m);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-500" />
              <span>Delete Movie</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
