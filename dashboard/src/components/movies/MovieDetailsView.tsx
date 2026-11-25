import React, { useEffect, useState, useRef } from 'react';
import { ApiClient } from '../../api/client';
import { Movie, AuditLog } from '../../types';
import { getAssetUrl } from '../../theme/theme';
import {
  ArrowLeft,
  Film,
  Play,
  RefreshCw,
  Edit,
  Layers,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Shield,
  Star,
  Plus,
  Trash2,
  RotateCcw,
  Send,
  X,
  Upload,
} from 'lucide-react';
import { MoviePreviewModal } from './MoviePreviewModal';
import { ReplaceVideoModal } from './ReplaceVideoModal';
import { TMDBComparisonModal } from './TMDBComparisonModal';
import { MovieEditDrawer } from './MovieEditDrawer';
import { SeriesEpisodesManager } from './SeriesEpisodesManager';
import { MovieDetailsSkeleton } from '../common/Skeleton';

interface Props {
  movieId: string;
  onBack: () => void;
  onNavigateToUploads?: (movieId: string) => void;
}

export const MovieDetailsView: React.FC<Props> = ({ movieId, onBack, onNavigateToUploads }) => {
  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'metadata' | 'video' | 'subtitles' | 'audio' | 'publishing' | 'activity'>('overview');

  // Modals state
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isReplaceOpen, setIsReplaceOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isTMDBCompareOpen, setIsTMDBCompareOpen] = useState(false);
  const [isUploadSubtitleOpen, setIsUploadSubtitleOpen] = useState(false);
  const [isAddAudioOpen, setIsAddAudioOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Subtitle form
  const [subLangCode, setSubLangCode] = useState('en');
  const [subLabel, setSubLabel] = useState('English');
  const [subContent, setSubContent] = useState('');
  const [subIsDefault, setSubIsDefault] = useState(false);

  // Audio form
  const [audioLangCode, setAudioLangCode] = useState('en');
  const [audioLabel, setAudioLabel] = useState('English Original');
  const [audioCodec, setAudioCodec] = useState('aac');
  const [audioChannels, setAudioChannels] = useState('2');
  const [audioStorageKey, setAudioStorageKey] = useState('');
  const [audioIsDefault, setAudioIsDefault] = useState(false);

  // Activity logs
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Image upload state & refs
  const [uploadingImage, setUploadingImage] = useState<'poster' | 'backdrop' | null>(null);
  const posterInputRef = useRef<HTMLInputElement>(null);
  const backdropInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (type: 'poster' | 'backdrop', file: File) => {
    if (!file) return;
    setUploadingImage(type);
    setError(null);
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const base64 = e.target?.result as string;
        const res = await ApiClient.uploadMovieImage(movieId, type, base64);
        setSuccessMsg(`${type === 'poster' ? 'Poster' : 'Backdrop'} updated successfully.`);
        if (movie) {
          setMovie({
            ...movie,
            [type === 'poster' ? 'poster_storage_key' : 'backdrop_storage_key']: res.storageKey,
          });
        }
      } catch (err: any) {
        setError(err.message || `Failed to upload ${type}`);
      } finally {
        setUploadingImage(null);
      }
    };
    reader.onerror = () => {
      setError(`Failed to read image file`);
      setUploadingImage(null);
    };
    reader.readAsDataURL(file);
  };

  const fetchMovie = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await ApiClient.getMovie(movieId);
      setMovie(res);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch movie details');
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      setLoadingLogs(true);
      const logs = await ApiClient.getMovieAuditLogs(movieId);
      setAuditLogs(logs || []);
    } catch (err) {
      // Non-fatal
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchMovie();
  }, [movieId]);

  useEffect(() => {
    if (activeTab === 'activity') {
      fetchLogs();
    }
  }, [activeTab, movieId]);

  // Publishing Actions
  const handlePublish = async () => {
    if (!movie) return;
    try {
      setActionLoading(true);
      await ApiClient.publishMovie(movie.id);
      setSuccessMsg(`"${movie.title}" is now LIVE on Android apps & web!`);
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to publish movie');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnpublish = async () => {
    if (!movie) return;
    const reason = prompt('Reason for unpublishing:', 'Catalog rotation');
    if (!reason) return;
    try {
      setActionLoading(true);
      await ApiClient.unpublishMovie(movie.id, reason);
      setSuccessMsg(`"${movie.title}" unpublished.`);
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to unpublish movie');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSchedule = async () => {
    if (!movie || !scheduleDate) return;
    try {
      setActionLoading(true);
      await ApiClient.scheduleMovie(movie.id, new Date(scheduleDate).toISOString());
      setSuccessMsg(`"${movie.title}" scheduled for release at ${scheduleDate}.`);
      setIsScheduleModalOpen(false);
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to schedule release');
    } finally {
      setActionLoading(false);
    }
  };

  const handleArchive = async () => {
    if (!movie) return;
    try {
      setActionLoading(true);
      await ApiClient.archiveMovie(movie.id);
      setSuccessMsg(`"${movie.title}" archived.`);
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to archive');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!movie) return;
    try {
      setActionLoading(true);
      await ApiClient.restoreMovie(movie.id);
      setSuccessMsg(`"${movie.title}" restored.`);
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to restore');
    } finally {
      setActionLoading(false);
    }
  };

  // Subtitle actions
  const handleAddSubtitle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movie) return;
    try {
      setActionLoading(true);
      await ApiClient.addSubtitle(movie.id, {
        languageCode: subLangCode,
        label: subLabel,
        content: subContent.trim() || undefined,
        isDefault: subIsDefault,
      });
      setSuccessMsg(`Subtitle "${subLabel}" added successfully.`);
      setIsUploadSubtitleOpen(false);
      setSubContent('');
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to add subtitle');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSubtitle = async (subId: string) => {
    if (!confirm('Are you sure you want to remove this subtitle track?')) return;
    try {
      setActionLoading(true);
      await ApiClient.deleteSubtitle(movieId, subId);
      setSuccessMsg('Subtitle removed.');
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to delete subtitle');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetDefaultSubtitle = async (subId: string) => {
    try {
      setActionLoading(true);
      await ApiClient.setDefaultSubtitle(movieId, subId);
      setSuccessMsg('Default subtitle track updated.');
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to update default subtitle');
    } finally {
      setActionLoading(false);
    }
  };

  // Audio track actions
  const handleAddAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movie || !audioStorageKey) {
      setError('Storage key or path is required for alternate audio track');
      return;
    }
    try {
      setActionLoading(true);
      await ApiClient.addAudioTrack(movie.id, {
        languageCode: audioLangCode,
        label: audioLabel,
        audioCodec,
        channels: parseInt(audioChannels, 10) || 2,
        storageKey: audioStorageKey,
        isDefault: audioIsDefault,
      });
      setSuccessMsg(`Audio track "${audioLabel}" added.`);
      setIsAddAudioOpen(false);
      setAudioStorageKey('');
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to add audio track');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteAudio = async (audioId: string) => {
    if (!confirm('Are you sure you want to remove this audio track?')) return;
    try {
      setActionLoading(true);
      await ApiClient.deleteAudioTrack(movieId, audioId);
      setSuccessMsg('Audio track removed.');
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to delete audio track');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetDefaultAudio = async (audioId: string) => {
    try {
      setActionLoading(true);
      await ApiClient.setDefaultAudioTrack(movieId, audioId);
      setSuccessMsg('Default audio track updated.');
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to update default audio');
    } finally {
      setActionLoading(false);
    }
  };

  // Reprocess video
  const handleReprocess = async () => {
    if (!movie?.latestProcessingJob?.id) return;
    try {
      setActionLoading(true);
      await ApiClient.retryProcessingJob(movie.latestProcessingJob.id);
      setSuccessMsg('Transcoding job retried in background.');
      fetchMovie();
    } catch (err: any) {
      setError(err.message || 'Failed to trigger reprocessing');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <MovieDetailsSkeleton />;
  }

  if (!movie) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-800">Movie not found</p>
        <button
          onClick={onBack}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const getStatusBadge = (status: Movie['status']) => {
    switch (status) {
      case 'LIVE':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> LIVE
          </span>
        );
      case 'READY':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 border border-blue-200">
            <Layers className="h-3.5 w-3.5 text-blue-600" /> READY
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 border border-amber-200 animate-pulse">
            <Clock className="h-3.5 w-3.5 text-amber-600" /> PROCESSING
          </span>
        );
      case 'SCHEDULED':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2.5 py-1 text-xs font-bold text-purple-700 border border-purple-200">
            <Calendar className="h-3.5 w-3.5 text-purple-600" /> SCHEDULED
          </span>
        );
      case 'ARCHIVED':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 border border-slate-200">
            ARCHIVED
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 border border-rose-200">
            <XCircle className="h-3.5 w-3.5 text-rose-600" /> FAILED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const hasVideoRenditions = movie.renditions && movie.renditions.length > 0;

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Back button */}
      <div>
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Movie Catalog
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-500" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
      )}

      {/* Header section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          {/* Movie Poster */}
          <div className="h-24 w-18 shrink-0 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shadow-xs">
            {movie.poster_storage_key ? (
              <img
                src={getAssetUrl(movie.poster_storage_key)}
                alt={movie.title}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <Film className="h-8 w-8 text-slate-400" />
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">{movie.title}</h1>
              {movie.release_date && (
                <span className="text-sm font-semibold text-slate-500">
                  ({new Date(movie.release_date).getFullYear()})
                </span>
              )}
            </div>

            {movie.original_title && movie.original_title !== movie.title && (
              <p className="text-xs text-slate-500 italic">Original title: {movie.original_title}</p>
            )}

            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              {getStatusBadge(movie.status)}

              {movie.latestProcessingJob ? (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Transcode: {movie.latestProcessingJob.status} ({movie.latestProcessingJob.progress_percentage}%)
                </span>
              ) : (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                  No Video Master
                </span>
              )}

              {movie.is_featured && (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                  <Star className="h-3 w-3 fill-current" /> Featured
                </span>
              )}

              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                  movie.is_premium
                    ? 'border-purple-200 bg-purple-50 text-purple-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {movie.is_premium ? 'Premium' : 'Free Tier'}
              </span>

              {movie.external_id && (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-mono text-slate-500">
                  TMDB #{movie.external_id}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setIsEditOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Edit className="h-3.5 w-3.5 text-slate-500" />
            {movie.content_type === 'SERIES' ? 'Edit Series' : 'Edit Movie'}
          </button>

          {movie.content_type === 'SERIES' ? (
            <button
              onClick={() => setActiveTab('video')}
              className="flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-100 transition"
            >
              <Layers className="h-3.5 w-3.5" />
              Episodes ({movie.seasons?.reduce((acc, s) => acc + (s.episodes?.length || 0), 0) || movie.total_episodes || 0})
            </button>
          ) : (
            <>
              <button
                onClick={() => setIsPreviewOpen(true)}
                disabled={!hasVideoRenditions}
                title={hasVideoRenditions ? 'Preview secure HLS stream' : 'Upload and transcode video before previewing'}
                className="flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-100 disabled:opacity-40 transition"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Preview
              </button>

              <button
                onClick={() => setIsReplaceOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                Replace Video
              </button>
            </>
          )}

          {movie.status === 'LIVE' ? (
            <button
              onClick={handleUnpublish}
              disabled={actionLoading}
              className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition"
            >
              Unpublish
            </button>
          ) : movie.status === 'READY' || movie.status === 'UNPUBLISHED' ? (
            <button
              onClick={handlePublish}
              disabled={actionLoading}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
            >
              <Send className="h-3.5 w-3.5" />
              Publish Now
            </button>
          ) : null}
        </div>
      </div>

      {/* Details page tabs */}
      <div className="flex border-b border-slate-200 bg-white rounded-xl shadow-xs px-4 overflow-x-auto text-xs font-medium">
        {[
          { id: 'overview', label: '1. Overview' },
          { id: 'metadata', label: '2. Metadata' },
          {
            id: 'video',
            label:
              movie.content_type === 'SERIES'
                ? `3. Seasons & Episodes (${movie.seasons?.reduce((acc, s) => acc + (s.episodes?.length || 0), 0) || 0})`
                : `3. Video & Media (${movie.renditions?.length || 0})`,
          },
          { id: 'subtitles', label: `4. Subtitles (${movie.subtitles?.length || 0})` },
          { id: 'audio', label: `5. Audio Tracks (${movie.audioTracks?.length || 0})` },
          { id: 'publishing', label: '6. Publishing' },
          { id: 'activity', label: '7. Activity History' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`py-3.5 px-4 border-b-2 whitespace-nowrap transition ${
              activeTab === t.id
                ? 'border-purple-600 text-purple-700 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            {/* Story & Synopsis */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Synopsis & Overview</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {movie.overview || 'No synopsis provided for this title.'}
              </p>

              <div className="flex flex-wrap gap-2 pt-2">
                {movie.genres?.map((g) => (
                  <span
                    key={g.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {g.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Series Seasons & Episodes Manager */}
            {movie.content_type === 'SERIES' && (
              <SeriesEpisodesManager movie={movie} onUpdated={fetchMovie} />
            )}

            {/* Cast & Director */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Cast & Crew</h3>
              <div>
                <span className="text-xs text-slate-500 block">Director</span>
                <span className="text-xs font-semibold text-slate-800">{movie.director || 'Unknown Director'}</span>
              </div>

              <div>
                <span className="text-xs text-slate-500 block mb-2">Lead Cast</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {movie.cast?.slice(0, 9).map((c, i) => (
                    <div key={i} className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-2 text-xs">
                      <div className="w-8 h-10 rounded bg-slate-200 overflow-hidden shrink-0 border border-slate-200/80">
                        {c.profile_path ? (
                          <img
                            src={getAssetUrl(c.profile_path)}
                            alt={c.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold text-[10px]">
                            {c.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-slate-800 block truncate">{c.name}</span>
                        <span className="text-[11px] text-slate-500 block truncate">{c.character_name || 'Cast'}</span>
                      </div>
                    </div>
                  ))}
                  {(!movie.cast || movie.cast.length === 0) && (
                    <p className="text-xs text-slate-400">No cast members listed.</p>
                  )}
                </div>
              </div>
            </div>

            {/* In-page Artwork & Media Assets Upload */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Artwork & Media Assets</h3>
                <p className="text-xs text-slate-500">Upload or replace high-resolution posters and backdrops directly.</p>
              </div>

              <input
                type="file"
                ref={posterInputRef}
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleImageUpload('poster', e.target.files[0]);
                }}
              />
              <input
                type="file"
                ref={backdropInputRef}
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleImageUpload('backdrop', e.target.files[0]);
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Poster Box */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 flex flex-col items-center space-y-3">
                  <div className="text-xs font-semibold text-slate-700 w-full flex justify-between items-center">
                    <span>Poster (Portrait 2:3)</span>
                    {movie.poster_storage_key && (
                      <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">Available</span>
                    )}
                  </div>
                  <div className="w-28 h-40 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shadow-2xs">
                    {movie.poster_storage_key ? (
                      <img
                        src={getAssetUrl(movie.poster_storage_key)}
                        alt="Poster"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Film className="w-8 h-8 text-slate-300" />
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={uploadingImage === 'poster'}
                    onClick={() => posterInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5 text-purple-600" />
                    <span>{uploadingImage === 'poster' ? 'Uploading...' : 'Upload New Poster'}</span>
                  </button>
                </div>

                {/* Backdrop Box */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 flex flex-col items-center space-y-3">
                  <div className="text-xs font-semibold text-slate-700 w-full flex justify-between items-center">
                    <span>Backdrop (Landscape 16:9)</span>
                    {movie.backdrop_storage_key && (
                      <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">Available</span>
                    )}
                  </div>
                  <div className="w-full h-40 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shadow-2xs">
                    {movie.backdrop_storage_key ? (
                      <img
                        src={getAssetUrl(movie.backdrop_storage_key)}
                        alt="Backdrop"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Film className="w-8 h-8 text-slate-300" />
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={uploadingImage === 'backdrop'}
                    onClick={() => backdropInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5 text-purple-600" />
                    <span>{uploadingImage === 'backdrop' ? 'Uploading...' : 'Upload New Backdrop'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Technical specs & lifecycle */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Stream & Video Specs</h3>
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Runtime</span>
                  <span className="font-medium text-slate-800">
                    {movie.runtime_minutes ? `${movie.runtime_minutes} minutes` : 'Not specified'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Original Language</span>
                  <span className="font-medium text-slate-800 font-mono uppercase">{movie.original_language}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Age Classification</span>
                  <span className="font-medium text-slate-800">{movie.age_rating || 'PG-13'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Available Streaming Qualities</span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {movie.renditions && movie.renditions.length > 0 ? (
                      movie.renditions.map((r) => (
                        <span
                          key={r.id}
                          className="rounded border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] font-mono font-semibold text-purple-700"
                        >
                          {r.resolution_label}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">No transcoded renditions</span>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Created Date</span>
                  <span className="font-medium text-slate-800">{new Date(movie.created_at).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Last Updated</span>
                  <span className="font-medium text-slate-800">{new Date(movie.updated_at).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Metadata */}
      {activeTab === 'metadata' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Metadata Management</h3>
              <p className="text-xs text-slate-500">Inspect and synchronize movie metadata.</p>
            </div>
            <div className="flex items-center gap-2">
              {movie.external_id && (
                <button
                  onClick={() => setIsTMDBCompareOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 transition"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh from TMDB (Diff & Verify)
                </button>
              )}
              <button
                onClick={() => setIsEditOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
              >
                <Edit className="h-3.5 w-3.5" />
                Edit Metadata Manually
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Title</span>
              <span className="font-medium text-slate-800">{movie.title}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Original Title</span>
              <span className="font-medium text-slate-800">{movie.original_title || '-'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Release Date</span>
              <span className="font-medium text-slate-800">{movie.release_date ? movie.release_date.split('T')[0] : '-'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Runtime</span>
              <span className="font-medium text-slate-800">{movie.runtime_minutes} mins</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Language</span>
              <span className="font-medium text-slate-800 font-mono uppercase">{movie.original_language}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Age Rating</span>
              <span className="font-medium text-slate-800">{movie.age_rating || '-'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">TMDB ID</span>
              <span className="font-medium text-slate-800 font-mono">{movie.external_id || 'None'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">IMDb ID</span>
              <span className="font-medium text-slate-800 font-mono">{movie.imdb_id || 'None'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Director</span>
              <span className="font-medium text-slate-800">{movie.director || '-'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Poster Asset</span>
              <button
                type="button"
                onClick={() => posterInputRef.current?.click()}
                className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-purple-700 font-semibold hover:underline"
              >
                <Upload className="w-3 h-3" />
                {movie.poster_storage_key ? 'Replace Poster' : 'Upload Poster'}
              </button>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Backdrop Asset</span>
              <button
                type="button"
                onClick={() => backdropInputRef.current?.click()}
                className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-purple-700 font-semibold hover:underline"
              >
                <Upload className="w-3 h-3" />
                {movie.backdrop_storage_key ? 'Replace Backdrop' : 'Upload Backdrop'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Video & Media (Movie) OR Seasons & Episodes (Series) */}
      {activeTab === 'video' && movie.content_type === 'SERIES' && (
        <SeriesEpisodesManager movie={movie} onUpdated={fetchMovie} />
      )}

      {activeTab === 'video' && movie.content_type !== 'SERIES' && (
        <div className="space-y-6">
          {/* Master Video Information */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Original Master Video Asset</h3>
                <p className="text-xs text-slate-500">Storage origin details (kept private from client applications).</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsReplaceOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-purple-600" />
                  Replace Video Master
                </button>
                {movie.latestProcessingJob && (
                  <button
                    onClick={handleReprocess}
                    disabled={actionLoading}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reprocess Video
                  </button>
                )}
              </div>
            </div>

            {movie.videoFile ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block text-[11px]">Filename</span>
                  <span className="font-medium text-slate-800 truncate block">{movie.videoFile.original_filename}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">File Size</span>
                  <span className="font-medium text-slate-800">
                    {(Number(movie.videoFile.file_size_bytes) / (1024 * 1024)).toFixed(1)} MB
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Resolution & Codec</span>
                  <span className="font-medium text-slate-800 font-mono">
                    {movie.videoFile.width}x{movie.videoFile.height} ({movie.videoFile.video_codec})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Upload Date</span>
                  <span className="font-medium text-slate-800">
                    {new Date(movie.videoFile.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                No video master has been uploaded for this movie yet.{' '}
                {onNavigateToUploads && (
                  <button
                    onClick={() => onNavigateToUploads(movie.id)}
                    className="text-purple-600 underline font-medium hover:text-purple-800"
                  >
                    Go to Uploads Center
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Processed Renditions Table */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Processed ABR Video Renditions</h3>
                <p className="text-xs text-slate-500">Transcoded HLS variants packaged with AES-128 encryption.</p>
              </div>
              <span className="rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-700">
                {movie.renditions?.length || 0} Renditions Generated
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Quality</th>
                    <th className="px-6 py-3">Resolution</th>
                    <th className="px-6 py-3">Bitrate</th>
                    <th className="px-6 py-3">Encryption</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movie.renditions?.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3 font-semibold text-purple-700 font-mono">{r.resolution_label}</td>
                      <td className="px-6 py-3 text-slate-800 font-mono">{r.width} × {r.height}</td>
                      <td className="px-6 py-3 text-slate-600 font-mono">{r.bitrate_kbps} kbps</td>
                      <td className="px-6 py-3">
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                          <Shield className="h-3 w-3 text-emerald-600" /> AES-128
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-bold">
                          AVAILABLE
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(!movie.renditions || movie.renditions.length === 0) && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-xs text-slate-400">
                        No transcoded renditions available. Upload a master video to generate multi-bitrate streams.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Subtitles */}
      {activeTab === 'subtitles' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Subtitle Management</h3>
              <p className="text-xs text-slate-500">Attach multi-lingual WebVTT and SubRip (.srt) caption files.</p>
            </div>
            <button
              onClick={() => setIsUploadSubtitleOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 transition"
            >
              <Plus className="h-3.5 w-3.5" /> Upload Subtitle Track
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Language</th>
                  <th className="px-6 py-3">Language Code</th>
                  <th className="px-6 py-3">Label</th>
                  <th className="px-6 py-3">Default</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movie.subtitles?.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3 font-semibold text-slate-800">{s.label}</td>
                    <td className="px-6 py-3 font-mono uppercase text-slate-600">{s.language_code}</td>
                    <td className="px-6 py-3 text-slate-500">{s.label}</td>
                    <td className="px-6 py-3">
                      {s.is_default ? (
                        <span className="rounded bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-bold">
                          DEFAULT
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSetDefaultSubtitle(s.id)}
                          className="text-[11px] text-purple-600 hover:underline"
                        >
                          Set Default
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-3 text-right space-x-2">
                      <button
                        onClick={() => handleDeleteSubtitle(s.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {(!movie.subtitles || movie.subtitles.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-xs text-slate-400">
                      No subtitle tracks uploaded yet. Click "Upload Subtitle Track" above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 5: Audio Tracks */}
      {activeTab === 'audio' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Audio Track Management</h3>
              <p className="text-xs text-slate-500">Configure multi-track alternate audio (stereo / 5.1 surround).</p>
            </div>
            <button
              onClick={() => setIsAddAudioOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 transition"
            >
              <Plus className="h-3.5 w-3.5" /> Add Audio Track
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Language</th>
                  <th className="px-6 py-3">Track Name</th>
                  <th className="px-6 py-3">Codec</th>
                  <th className="px-6 py-3">Channels</th>
                  <th className="px-6 py-3">Default</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movie.audioTracks?.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3 font-mono uppercase text-slate-800">{a.language_code}</td>
                    <td className="px-6 py-3 font-semibold text-slate-800">{a.label}</td>
                    <td className="px-6 py-3 font-mono text-slate-600">{a.audio_codec}</td>
                    <td className="px-6 py-3 text-slate-600">{a.channels === 6 ? '5.1 Surround' : 'Stereo (2.0)'}</td>
                    <td className="px-6 py-3">
                      {a.is_default ? (
                        <span className="rounded bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-bold">
                          DEFAULT
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSetDefaultAudio(a.id)}
                          className="text-[11px] text-purple-600 hover:underline"
                        >
                          Set Default
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        onClick={() => handleDeleteAudio(a.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {(!movie.audioTracks || movie.audioTracks.length === 0) && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-xs text-slate-400">
                      Standard audio track bundled with transcoded video master. Click "Add Audio Track" for alternate dubs.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 6: Publishing Controls */}
      {activeTab === 'publishing' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Publishing State Machine</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Enforces deterministic publishing state transitions: DRAFT → READY → SCHEDULED / LIVE → UNPUBLISHED → ARCHIVED.
            </p>

            {/* Checklist */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
              <h4 className="font-semibold text-slate-800">Preconditions for Publication:</h4>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  {movie.title ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500" />
                  )}
                  <span>Title & Metadata complete</span>
                </div>
                <div className="flex items-center gap-2">
                  {movie.genres && movie.genres.length > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                  )}
                  <span>At least one genre assigned</span>
                </div>
                <div className="flex items-center gap-2">
                  {hasVideoRenditions ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500" />
                  )}
                  <span>Video master transcoded & AES-128 renditions verified</span>
                </div>
              </div>
            </div>

            {/* State Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {movie.status === 'LIVE' ? (
                <>
                  <button
                    onClick={handleUnpublish}
                    disabled={actionLoading}
                    className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 transition"
                  >
                    Unpublish from Apps
                  </button>
                  <button
                    onClick={handleArchive}
                    disabled={actionLoading}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Archive Title
                  </button>
                </>
              ) : movie.status === 'READY' || movie.status === 'UNPUBLISHED' ? (
                <>
                  <button
                    onClick={handlePublish}
                    disabled={actionLoading || !hasVideoRenditions}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 transition"
                  >
                    Publish Immediately (Go Live)
                  </button>
                  <button
                    onClick={() => setIsScheduleModalOpen(true)}
                    disabled={actionLoading || !hasVideoRenditions}
                    className="rounded-lg border border-purple-200 bg-purple-50 px-4 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-100 disabled:opacity-40 transition"
                  >
                    Schedule Future Publishing
                  </button>
                  <button
                    onClick={handleArchive}
                    disabled={actionLoading}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Archive
                  </button>
                </>
              ) : movie.status === 'SCHEDULED' ? (
                <>
                  <div className="text-xs text-purple-700 font-medium">
                    Scheduled for release at: {movie.scheduled_at ? new Date(movie.scheduled_at).toLocaleString() : 'Date pending'}
                  </div>
                  <button
                    onClick={handlePublish}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                  >
                    Publish Now (Bypass Schedule)
                  </button>
                  <button
                    onClick={handleUnpublish}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
                  >
                    Cancel Schedule
                  </button>
                </>
              ) : movie.status === 'ARCHIVED' ? (
                <button
                  onClick={handleRestore}
                  disabled={actionLoading}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 transition"
                >
                  Restore from Archive
                </button>
              ) : (
                <p className="text-xs text-slate-500">
                  Movie is in <strong>{movie.status}</strong> state. Video master must be uploaded and transcoded before publishing.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 7: Activity History */}
      {activeTab === 'activity' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Movie Activity History</h3>
              <p className="text-xs text-slate-500">Immutable administrative audit log events for this movie.</p>
            </div>
            <button
              onClick={fetchLogs}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:text-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          {loadingLogs ? (
            <div className="py-8 text-center text-xs text-slate-400">Loading audit trail...</div>
          ) : auditLogs.length > 0 ? (
            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div key={log.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{log.action}</span>
                    <span className="text-[11px] text-slate-400">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                  <div className="text-slate-500 text-[11px]">
                    Admin: <span className="font-medium text-slate-700">{log.admin_name || log.admin_email}</span> (IP: {log.ip_address})
                  </div>
                  {log.payload_after && (
                    <pre className="rounded-md bg-slate-100 p-2 text-[10px] text-slate-700 overflow-x-auto max-h-24">
                      {JSON.stringify(log.payload_after, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400">
              No audit records logged for this title yet.
            </div>
          )}
        </div>
      )}

      {/* Subtitle Upload Modal */}
      {isUploadSubtitleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="text-base font-semibold text-slate-900">Upload Subtitle Track</h3>
              <button onClick={() => setIsUploadSubtitleOpen(false)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubtitle} className="p-6 space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Language Code (ISO 639-1)</label>
                <input
                  type="text"
                  value={subLangCode}
                  onChange={(e) => setSubLangCode(e.target.value)}
                  placeholder="en, es, fr, hi..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Display Label</label>
                <input
                  type="text"
                  value={subLabel}
                  onChange={(e) => setSubLabel(e.target.value)}
                  placeholder="e.g. English [CC], Spanish (Latin America)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Subtitle WebVTT Content</label>
                <textarea
                  rows={6}
                  value={subContent}
                  onChange={(e) => setSubContent(e.target.value)}
                  placeholder="WEBVTT&#10;&#10;1&#10;00:00:01.000 --> 00:00:04.000&#10;Welcome to KMovie streaming."
                  className="w-full font-mono text-[11px] rounded-lg border border-slate-300 p-3 focus:border-purple-600 focus:outline-none leading-relaxed"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subIsDefault}
                  onChange={(e) => setSubIsDefault(e.target.checked)}
                  className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-slate-700">Set as default subtitle track</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUploadSubtitleOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700"
                >
                  {actionLoading ? 'Saving...' : 'Save Subtitle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Audio Track Modal */}
      {isAddAudioOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="text-base font-semibold text-slate-900">Add Alternate Audio Track</h3>
              <button onClick={() => setIsAddAudioOpen(false)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddAudio} className="p-6 space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Language Code</label>
                <input
                  type="text"
                  value={audioLangCode}
                  onChange={(e) => setAudioLangCode(e.target.value)}
                  placeholder="en, es, hi..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Track Label</label>
                <input
                  type="text"
                  value={audioLabel}
                  onChange={(e) => setAudioLabel(e.target.value)}
                  placeholder="e.g. Hindi Dubbed, Spanish 5.1"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Audio Codec</label>
                    <select
                      value={audioCodec}
                      onChange={(e) => setAudioCodec(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white focus:border-purple-600 focus:outline-none shadow-2xs"
                    >
                    <option value="aac">AAC</option>
                    <option value="ac3">AC-3 (Dolby Digital)</option>
                    <option value="eac3">E-AC-3 (Dolby Digital Plus)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Channels</label>
                    <select
                      value={audioChannels}
                      onChange={(e) => setAudioChannels(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white focus:border-purple-600 focus:outline-none shadow-2xs"
                    >
                    <option value="2">Stereo (2.0)</option>
                    <option value="6">5.1 Surround</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Audio Storage Key *</label>
                <input
                  type="text"
                  value={audioStorageKey}
                  onChange={(e) => setAudioStorageKey(e.target.value)}
                  placeholder="audio/audio_track_123.m4a"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none font-mono"
                  required
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={audioIsDefault}
                  onChange={(e) => setAudioIsDefault(e.target.checked)}
                  className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-slate-700">Set as default audio track</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddAudioOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700"
                >
                  {actionLoading ? 'Saving...' : 'Save Audio Track'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Publishing Modal */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="text-base font-semibold text-slate-900">Schedule Movie Release</h3>
              <button onClick={() => setIsScheduleModalOpen(false)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Release Date & Time</label>
                <input
                  type="datetime-local"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-purple-600 focus:outline-none"
                  required
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  At this exact timestamp, the background publishing worker will automatically transition status to LIVE.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSchedule}
                  disabled={actionLoading || !scheduleDate}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700"
                >
                  Confirm Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {isPreviewOpen && (
        <MoviePreviewModal movie={movie} onClose={() => setIsPreviewOpen(false)} />
      )}

      {isReplaceOpen && (
        <ReplaceVideoModal
          movie={movie}
          onClose={() => setIsReplaceOpen(false)}
          onSuccess={fetchMovie}
        />
      )}

      {isTMDBCompareOpen && (
        <TMDBComparisonModal
          movieId={movie.id}
          movieTitle={movie.title}
          onClose={() => setIsTMDBCompareOpen(false)}
          onRefreshed={fetchMovie}
        />
      )}

      {isEditOpen && (
        <MovieEditDrawer
          movie={movie}
          onClose={() => setIsEditOpen(false)}
          onSaved={fetchMovie}
        />
      )}
    </div>
  );
};
