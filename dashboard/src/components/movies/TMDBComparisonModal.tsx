import React, { useEffect, useState } from 'react';
import { ApiClient } from '../../api/client';
import { TMDBComparison } from '../../types';
import { X, RefreshCw, AlertTriangle, Check, ArrowRight } from 'lucide-react';

interface Props {
  movieId: string;
  movieTitle: string;
  onClose: () => void;
  onRefreshed: () => void;
}

export const TMDBComparisonModal: React.FC<Props> = ({
  movieId,
  movieTitle,
  onClose,
  onRefreshed,
}) => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diff, setDiff] = useState<TMDBComparison | null>(null);

  useEffect(() => {
    const fetchDiff = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await ApiClient.compareTMDB(movieId);
        setDiff(data);
      } catch (err: any) {
        setError(err.message || 'Failed to compare with TMDB');
      } finally {
        setLoading(false);
      }
    };
    fetchDiff();
  }, [movieId]);

  const handleConfirmRefresh = async () => {
    try {
      setSubmitting(true);
      setError(null);
      await ApiClient.refreshTMDB(movieId);
      onRefreshed();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to refresh metadata');
      setSubmitting(false);
    }
  };

  const fields: Array<{ label: string; current: any; incoming: any }> = diff
    ? [
        { label: 'Title', current: diff.existing.title, incoming: diff.incoming.title },
        { label: 'Original Title', current: diff.existing.originalTitle || '-', incoming: diff.incoming.originalTitle },
        { label: 'Release Date', current: diff.existing.releaseDate || '-', incoming: diff.incoming.releaseDate },
        { label: 'Runtime (min)', current: diff.existing.runtimeMinutes || '-', incoming: diff.incoming.runtimeMinutes },
        { label: 'Director', current: diff.existing.director || '-', incoming: diff.incoming.director },
        { label: 'IMDb ID', current: diff.existing.imdbId || '-', incoming: diff.incoming.imdbId },
        { label: 'Overview', current: diff.existing.overview || '-', incoming: diff.incoming.overview },
      ]
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Refresh TMDB Metadata: {movieTitle}
            </h3>
            <p className="text-xs text-slate-500">
              Compare current local metadata with live incoming TMDB data before confirming.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-purple-600 border-t-transparent"></div>
              <p className="text-xs text-slate-500">Fetching live details from TMDB API...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <p>
                  <strong>Safety Notice:</strong> Confirming will overwrite your existing title, original title,
                  overview, runtime, director, and IMDb ID with fresh TMDB data. Your uploaded video assets,
                  transcoded renditions, and subtitles will remain untouched.
                </p>
              </div>

              {/* Diff Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                    <tr>
                      <th className="px-4 py-2.5 w-1/4">Field</th>
                      <th className="px-4 py-2.5 w-3/8 text-slate-500">Current Local Value</th>
                      <th className="px-4 py-2.5 w-3/8 text-emerald-700">Incoming TMDB Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {fields.map((f, i) => {
                      const isChanged = String(f.current) !== String(f.incoming);
                      return (
                        <tr key={i} className={isChanged ? 'bg-amber-50/40' : ''}>
                          <td className="px-4 py-2.5 font-medium text-slate-700">{f.label}</td>
                          <td className="px-4 py-2.5 text-slate-500 max-w-xs truncate">{String(f.current)}</td>
                          <td className="px-4 py-2.5 font-medium text-slate-900 max-w-xs truncate">
                            <span className={isChanged ? 'text-purple-700 font-semibold' : ''}>
                              {String(f.incoming)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirmRefresh}
            disabled={loading || submitting}
            className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-50 transition"
          >
            {submitting ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Overwriting Metadata...
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" />
                Confirm & Overwrite Metadata
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
