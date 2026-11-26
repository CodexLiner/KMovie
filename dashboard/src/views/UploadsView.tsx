import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ApiClient } from '../api/client';
import { Episode, Movie, ProcessingJob, Season } from '../types';
import { ui } from '../theme/theme';
import {
  UploadCloud,
  FileVideo,
  Play,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Terminal,
  Clock,
  Layers,
  Lock,
  Film,
  Tv,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface Props {
  initialMovieId?: string;
}

const PAGE_LIMIT = 8;

export const UploadsView: React.FC<Props> = ({ initialMovieId }) => {
  const { movieId: routeMovieId } = useParams<{ movieId?: string }>();
  const [contentType, setContentType] = useState<'MOVIE' | 'SERIES'>('MOVIE');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [selectedMovieId, setSelectedMovieId] = useState<string>(initialMovieId || routeMovieId || '');
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>('');
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>('');
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentPart, setCurrentPart] = useState(0);
  const [totalParts, setTotalParts] = useState(0);
  const [activeJob, setActiveJob] = useState<ProcessingJob | null>(null);
  const [pollInterval, setPollInterval] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const targetId = initialMovieId || routeMovieId;
    if (!targetId) return;
    setSelectedMovieId(targetId);
    ApiClient.getMovie(targetId)
      .then((detail) => {
        if (detail?.content_type === 'SERIES') {
          setContentType('SERIES');
        } else if (detail?.content_type === 'MOVIE') {
          setContentType('MOVIE');
        }
      })
      .catch(() => {});
  }, [initialMovieId, routeMovieId]);

  useEffect(() => {
    let active = true;
    setLoadingList(true);
    ApiClient.listMoviesPaginated({
      contentType,
      search: debouncedSearch || undefined,
      page,
      limit: PAGE_LIMIT,
    })
      .then((res) => {
        if (!active) return;
        setMovies(res.items || []);
        setTotalPages(Math.max(1, res.meta?.totalPages || 1));
        setTotalItems(res.meta?.total || 0);
        if (!selectedMovieId && res.items && res.items.length > 0) {
          setSelectedMovieId(res.items[0].id);
        }
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err.message || 'Failed to load catalog');
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });

    return () => {
      active = false;
    };
  }, [contentType, debouncedSearch, page]);

  useEffect(() => {
    if (contentType !== 'SERIES' || !selectedMovieId) {
      setSeasons([]);
      setSelectedSeasonId('');
      setSelectedEpisodeId('');
      return;
    }

    let active = true;
    setLoadingEpisodes(true);
    ApiClient.getMovie(selectedMovieId)
      .then((detail) => {
        if (!active) return;
        const list: Season[] = detail?.seasons || [];
        setSeasons(list);
        if (list.length > 0) {
          setSelectedSeasonId(list[0].id);
          const firstEp = list[0].episodes?.[0];
          setSelectedEpisodeId(firstEp ? firstEp.id : '');
        } else {
          setSelectedSeasonId('');
          setSelectedEpisodeId('');
        }
      })
      .catch(() => {
        if (!active) return;
        setSeasons([]);
        setSelectedSeasonId('');
        setSelectedEpisodeId('');
      })
      .finally(() => {
        if (active) setLoadingEpisodes(false);
      });

    return () => {
      active = false;
    };
  }, [contentType, selectedMovieId]);

  useEffect(() => {
    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [pollInterval]);

  const handleTabChange = (nextType: 'MOVIE' | 'SERIES') => {
    if (nextType === contentType) return;
    setContentType(nextType);
    setPage(1);
    setSelectedMovieId('');
    setSeasons([]);
    setSelectedSeasonId('');
    setSelectedEpisodeId('');
  };

  const activeSeason = seasons.find((s) => s.id === selectedSeasonId);
  const activeEpisodes: Episode[] = activeSeason?.episodes || [];

  const pollJobStatus = (jobId: string) => {
    const timer = setInterval(async () => {
      try {
        const job = await ApiClient.getProcessingJob(jobId);
        setActiveJob(job);
        if (job.status === 'COMPLETED' || job.status === 'FAILED' || job.status === 'CANCELLED') {
          clearInterval(timer);
          setPollInterval(null);
          if (job.status === 'COMPLETED') {
            setSuccessMsg('HLS Transcoding completed successfully. Media is now READY.');
          } else if (job.status === 'FAILED') {
            setError(`Transcoding failed: ${job.error_message || 'Processing error'}`);
          }
        }
      } catch {
        // keep polling
      }
    }, 2000);
    setPollInterval(timer);
  };

  const handleStartUpload = async () => {
    if (!file || !selectedMovieId) {
      setError(`Please select a target ${contentType === 'SERIES' ? 'series' : 'movie'} and video file.`);
      return;
    }
    if (contentType === 'SERIES' && !selectedEpisodeId) {
      setError('Please select a season and episode for this series.');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setSuccessMsg(null);
      setUploadProgress(0);

      const CHUNK_SIZE = 5 * 1024 * 1024;
      const parts = Math.ceil(file.size / CHUNK_SIZE) || 1;
      setTotalParts(parts);

      const initRes = await ApiClient.initiateUpload({
        movieId: selectedMovieId,
        ...(contentType === 'SERIES' && selectedEpisodeId ? { episodeId: selectedEpisodeId } : {}),
        fileName: file.name,
        fileSizeBytes: file.size,
        totalParts: parts,
      });

      const uploadJobId = initRes.uploadJobId || initRes.uploadJob?.id || initRes.id;
      if (!uploadJobId) {
        throw new Error('Failed to obtain upload session ID from backend.');
      }

      for (let i = 1; i <= parts; i++) {
        setCurrentPart(i);
        const start = (i - 1) * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        await ApiClient.uploadPart(uploadJobId, i, chunk);
        const pct = Math.round((i / parts) * 100);
        setUploadProgress(pct);
      }

      const completeRes = await ApiClient.completeUpload(uploadJobId);
      setUploading(false);
      setSuccessMsg('Upload completed. Background transcoding started.');

      if (completeRes.processingJobId) {
        pollJobStatus(completeRes.processingJobId);
      }
    } catch (err: any) {
      setError(err.message || 'Upload failed');
      setUploading(false);
    }
  };

  const canUpload =
    !uploading &&
    Boolean(file) &&
    Boolean(selectedMovieId) &&
    (contentType === 'MOVIE' || Boolean(selectedEpisodeId));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Upload & Transcoding</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload mezzanine masters and transcode to multi-bitrate HLS with AES-128 encryption.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => handleTabChange('MOVIE')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              contentType === 'MOVIE'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            Movies
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('SERIES')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              contentType === 'SERIES'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tv className="h-3.5 w-3.5" />
            Series
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                {contentType === 'SERIES' ? 'Select Series & Episode' : 'Select Movie'}
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">
                {totalItems} {contentType === 'SERIES' ? 'series' : 'movies'}
              </span>
            </div>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={`Search ${contentType === 'SERIES' ? 'series' : 'movies'} by title...`}
                className={`${ui.input} pl-8`}
              />
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              {loadingList ? (
                <div className="flex items-center justify-center py-8 text-xs text-slate-500 gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading {contentType === 'SERIES' ? 'series' : 'movies'}...
                </div>
              ) : movies.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No {contentType === 'SERIES' ? 'series' : 'movies'} found.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {movies.map((m) => {
                    const isSelected = m.id === selectedMovieId;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMovieId(m.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 text-left text-xs transition-colors ${
                          isSelected
                            ? 'bg-purple-50 text-purple-900 font-medium'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate font-medium">{m.title}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {m.release_date ? String(m.release_date).slice(0, 4) : '—'}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold border ${
                            m.status === 'LIVE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : m.status === 'READY'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {m.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between bg-slate-50 px-3 py-2 border-t border-slate-200 text-xs">
                <span className="text-slate-500">
                  Page {page} of {totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={page <= 1 || loadingList}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-slate-700 disabled:opacity-40 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || loadingList}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-slate-700 disabled:opacity-40 hover:bg-slate-50"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {contentType === 'SERIES' && selectedMovieId && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className={ui.label}>Season</label>
                  <select
                    value={selectedSeasonId}
                    disabled={loadingEpisodes || seasons.length === 0}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedSeasonId(nextId);
                      const found = seasons.find((s) => s.id === nextId);
                      setSelectedEpisodeId(found?.episodes?.[0]?.id || '');
                    }}
                    className={ui.select}
                  >
                    {seasons.length === 0 ? (
                      <option value="">No seasons available</option>
                    ) : (
                      seasons.map((s) => (
                        <option key={s.id} value={s.id}>
                          Season {s.season_number}{s.title ? ` — ${s.title}` : ''}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className={ui.label}>Episode</label>
                  <select
                    value={selectedEpisodeId}
                    disabled={loadingEpisodes || activeEpisodes.length === 0}
                    onChange={(e) => setSelectedEpisodeId(e.target.value)}
                    className={ui.select}
                  >
                    {activeEpisodes.length === 0 ? (
                      <option value="">No episodes available</option>
                    ) : (
                      activeEpisodes.map((ep) => (
                        <option key={ep.id} value={ep.id}>
                          E{ep.episode_number}: {ep.title} ({ep.status})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className={ui.label}>Master Video File (MP4, MKV, MOV)</label>
              <div className="mt-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-6 hover:bg-slate-50 hover:border-slate-400 transition-colors">
                <FileVideo className="h-8 w-8 text-slate-400 mb-2" />
                <input
                  type="file"
                  accept="video/mp4,video/x-matroska,video/quicktime,video/*"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setFile(e.target.files[0]);
                    }
                  }}
                  className="text-xs text-slate-500 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border file:border-slate-200 file:text-xs file:font-medium file:bg-white file:text-slate-700 hover:file:bg-slate-50 cursor-pointer"
                />
                {file && (
                  <p className="mt-2 text-xs text-emerald-700 font-medium">
                    {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                  </p>
                )}
              </div>
            </div>

            {uploading && (
              <div className="space-y-2 rounded-lg bg-slate-50 p-3 border border-slate-200">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 font-medium">
                    Uploading part {currentPart} of {totalParts}...
                  </span>
                  <span className="text-slate-900 font-bold">{uploadProgress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-purple-600 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleStartUpload}
            disabled={!canUpload}
            className={`mt-6 w-full ${ui.btnPrimary} py-2`}
          >
            {uploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Ingesting Video...
              </>
            ) : (
              <>
                <UploadCloud className="h-3.5 w-3.5" /> Start Upload & Transcoding
              </>
            )}
          </button>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Transcoding Pipeline</h3>
              {activeJob && (
                <span className="flex items-center gap-1.5 text-xs text-amber-700 font-medium bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                  Active Worker
                </span>
              )}
            </div>

            {activeJob ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500">Current Stage</span>
                    <span className="rounded bg-white px-2 py-0.5 font-semibold text-purple-700 border border-slate-200 shadow-2xs">
                      {activeJob.current_stage}
                    </span>
                  </div>

                  <div className="mt-2.5">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-500">Transcode Progress</span>
                      <span className="text-slate-800 font-bold">{activeJob.progress_percentage}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${activeJob.progress_percentage}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { name: 'Validation', icon: CheckCircle2 },
                    { name: 'Probe Codecs', icon: Play },
                    { name: 'HLS Renditions', icon: Layers },
                    { name: 'AES-128 Encryption', icon: Lock },
                  ].map((s, idx) => (
                    <div key={idx} className="flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-100 p-2 text-slate-700">
                      <s.icon className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span className="text-[11px] font-medium">{s.name}</span>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1">
                    <Terminal className="h-3.5 w-3.5 text-slate-400" />
                    <span>Worker Execution Logs</span>
                  </div>
                  <pre className="h-32 overflow-y-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] text-emerald-400 leading-relaxed shadow-2xs">
                    {activeJob.logs || 'Transcoder initialized. Ingesting stream...'}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-400">
                <Clock className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-medium text-slate-600">Pipeline is idle</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select a {contentType === 'SERIES' ? 'series episode' : 'movie'} and master video file to start transcoding.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200/60 p-2.5 text-xs text-slate-600 flex items-center justify-between">
            <span>Target Renditions: 1080p, 720p, 480p, 360p</span>
            <span className="text-emerald-700 font-medium">Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
};
