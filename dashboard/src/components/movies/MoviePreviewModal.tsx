import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { ApiClient } from '../../api/client';
import { Movie } from '../../types';
import { X, Play, AlertCircle, Shield, Settings, Volume2, Subtitles, RefreshCw } from 'lucide-react';

interface Props {
  movie: Movie;
  onClose: () => void;
}

export const MoviePreviewModal: React.FC<Props> = ({ movie, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionData, setSessionData] = useState<{
    sessionToken: string;
    streamUrl: string;
    expiresAt: string;
  } | null>(null);

  const [qualities, setQualities] = useState<Array<{ index: number; label: string; height: number; bitrate: number }>>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1); // -1 = Auto
  const [playbackStatus, setPlaybackStatus] = useState<string>('Initializing secure playback session...');

  // Subtitles & Audio Tracks state
  const [hlsSubtitles, setHlsSubtitles] = useState<Array<{ index: number; label: string; lang: string }>>([]);
  const [selectedSubtitle, setSelectedSubtitle] = useState<number>(-1); // -1 = Off
  const [hlsAudioTracks, setHlsAudioTracks] = useState<Array<{ index: number; label: string; lang: string }>>([]);
  const [selectedAudio, setSelectedAudio] = useState<number>(0);

  const initPlayer = async () => {
    try {
      setLoading(true);
      setError(null);
      setPlaybackStatus('Requesting authorized admin preview session...');

      const session = await ApiClient.createAdminPreviewSession(movie.id);
      setSessionData(session);
      setPlaybackStatus('Connecting to encrypted HLS stream...');

      const video = videoRef.current;
      if (!video) return;

      if (Hls.isSupported()) {
        if (hlsRef.current) {
          hlsRef.current.destroy();
        }

        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 30,
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          capLevelToPlayerSize: false,
          autoStartLoad: true,
          abrEwmaDefaultEstimate: 5000000,
          abrBandWidthFactor: 0.9,
          abrBandWidthUpFactor: 0.7,
          xhrSetup: (xhr, _url) => {
            // Include token header for defense-in-depth
            xhr.setRequestHeader('Authorization', `Bearer ${ApiClient.getToken()}`);
          },
        });

        hlsRef.current = hls;
        hls.loadSource(session.streamUrl);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
          setLoading(false);
          setPlaybackStatus('HLS Manifest parsed. AES-128 stream ready.');
          const levels = data.levels.map((lvl, index) => ({
            index,
            label: `${lvl.height}p (${Math.round(lvl.bitrate / 1000)} kbps)`,
            height: lvl.height,
            bitrate: lvl.bitrate,
          }));
          setQualities(levels);

          // Populate initial subtitles and audio tracks from manifest
          if (hls.subtitleTracks && hls.subtitleTracks.length > 0) {
            setHlsSubtitles(
              hls.subtitleTracks.map((t, idx) => ({
                index: idx,
                label: t.name || t.lang || `Track ${idx + 1}`,
                lang: t.lang || '',
              }))
            );
          }
          if (hls.audioTracks && hls.audioTracks.length > 0) {
            setHlsAudioTracks(
              hls.audioTracks.map((t, idx) => ({
                index: idx,
                label: t.name || t.lang || `Audio ${idx + 1}`,
                lang: t.lang || '',
              }))
            );
          }

          video.play().catch(() => {
            // Autoplay might be blocked by browser policy until user click
          });
        });

        hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (_event, data) => {
          setHlsSubtitles(
            data.subtitleTracks.map((t, idx) => ({
              index: idx,
              label: t.name || t.lang || `Track ${idx + 1}`,
              lang: t.lang || '',
            }))
          );
        });

        hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_event, data) => {
          setHlsAudioTracks(
            data.audioTracks.map((t, idx) => ({
              index: idx,
              label: t.name || t.lang || `Audio ${idx + 1}`,
              lang: t.lang || '',
            }))
          );
        });

        hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
          setCurrentQuality(data.level);
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                setError('Network error encountered while loading video segments or AES key.');
                hls.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                setError('Media decoding error occurred. Attempting recovery.');
                hls.recoverMediaError();
                break;
              default:
                setError(`Fatal stream error: ${data.details || 'Unable to play video'}`);
                hls.destroy();
                break;
            }
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        // Native Safari HLS
        video.src = session.streamUrl;
        video.addEventListener('loadedmetadata', () => {
          setLoading(false);
          setPlaybackStatus('Native HLS stream ready.');
          video.play().catch(() => {});
        });
      } else {
        setError('HLS playback is not supported on this browser.');
        setLoading(false);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to initialize preview session');
      setLoading(false);
    }
  };

  useEffect(() => {
    initPlayer();
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
    };
  }, [movie.id]);

  const handleQualityChange = (levelIndex: number) => {
    if (hlsRef.current) {
      if (levelIndex === -1) {
        // Auto (Adaptive Bitrate) mode
        hlsRef.current.currentLevel = -1;
      } else {
        // Seamless transition at next segment boundary without buffer wipe (YouTube behavior)
        hlsRef.current.nextLevel = levelIndex;
      }
      setCurrentQuality(levelIndex);
    }
  };

  const handleSubtitleChange = (trackIndex: number) => {
    setSelectedSubtitle(trackIndex);
    if (hlsRef.current && hlsRef.current.subtitleTracks && hlsRef.current.subtitleTracks.length > 0) {
      hlsRef.current.subtitleTrack = trackIndex;
    }
    if (videoRef.current && videoRef.current.textTracks) {
      const tracks = videoRef.current.textTracks;
      for (let i = 0; i < tracks.length; i++) {
        tracks[i].mode = i === trackIndex ? 'showing' : 'disabled';
      }
    }
  };

  const handleAudioChange = (trackIndex: number) => {
    setSelectedAudio(trackIndex);
    if (hlsRef.current && hlsRef.current.audioTracks && hlsRef.current.audioTracks.length > 0) {
      hlsRef.current.audioTrack = trackIndex;
    }
  };

  const availableSubtitles =
    hlsSubtitles.length > 0
      ? hlsSubtitles
      : (movie.subtitles || []).map((s, idx) => ({
          index: idx,
          label: s.label,
          lang: s.language_code,
        }));

  const availableAudio =
    hlsAudioTracks.length > 0
      ? hlsAudioTracks
      : (movie.audioTracks && movie.audioTracks.length > 0)
      ? movie.audioTracks.map((a, idx) => ({
          index: idx,
          label: a.label,
          lang: a.language_code,
        }))
      : [
          {
            index: 0,
            label: `Default Audio (${(movie.original_language || 'EN').toUpperCase()})`,
            lang: movie.original_language || 'en',
          },
        ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
              <Play className="h-4 w-4 fill-current" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-semibold text-slate-900">{movie.title}</h3>
                <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {movie.status}
                </span>
                <span className="flex items-center gap-1 rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700">
                  <Shield className="h-3 w-3" /> Admin Preview
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Secure ephemeral playback session (AES-128 dynamic key delivery)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Video Player Canvas */}
        <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            controls
            playsInline
            crossOrigin="anonymous"
            className="w-full h-full object-contain"
          >
            {(movie.subtitles || []).map((sub, idx) => (
              <track
                key={sub.id || idx}
                kind="subtitles"
                src={`/api/v1/storage/asset/${sub.storage_key}`}
                srcLang={sub.language_code}
                label={sub.label}
                default={sub.is_default}
              />
            ))}
          </video>

          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white p-6 space-y-3">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-purple-500 border-t-transparent"></div>
              <p className="text-xs font-medium text-slate-300">{playbackStatus}</p>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-white p-6 space-y-3">
              <AlertCircle className="h-10 w-10 text-rose-500" />
              <div className="text-center max-w-md">
                <h4 className="text-sm font-semibold text-white">Playback Error</h4>
                <p className="mt-1 text-xs text-rose-300">{error}</p>
              </div>
              <button
                onClick={initPlayer}
                className="mt-2 flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-700 transition"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry Playback
              </button>
            </div>
          )}
        </div>

        {/* Controls & Stream Telemetry */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            {/* Quality Selector */}
            <div className="flex items-center gap-1.5 text-slate-700">
              <Settings className="h-3.5 w-3.5 text-slate-500" />
              <span className="font-medium">Quality:</span>
              <select
                value={currentQuality}
                onChange={(e) => handleQualityChange(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 py-1 text-xs font-medium text-slate-800 focus:border-purple-500 focus:outline-none shadow-2xs"
              >
                <option value={-1}>Auto</option>
                {qualities.map((q) => (
                  <option key={q.index} value={q.index}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Subtitles Selector */}
            <div className="flex items-center gap-1.5 text-slate-700">
              <Subtitles className="h-3.5 w-3.5 text-slate-500" />
              <span className="font-medium">Subtitles:</span>
              <select
                value={selectedSubtitle}
                onChange={(e) => handleSubtitleChange(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 py-1 text-xs font-medium text-slate-800 focus:border-purple-500 focus:outline-none shadow-2xs"
              >
                <option value={-1}>Off</option>
                {availableSubtitles.map((s) => (
                  <option key={s.index} value={s.index}>
                    {s.label} ({s.lang.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* Audio Track Selector */}
            <div className="flex items-center gap-1.5 text-slate-700">
              <Volume2 className="h-3.5 w-3.5 text-slate-500" />
              <span className="font-medium">Audio:</span>
              <select
                value={selectedAudio}
                onChange={(e) => handleAudioChange(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 py-1 text-xs font-medium text-slate-800 focus:border-purple-500 focus:outline-none shadow-2xs"
              >
                {availableAudio.map((a) => (
                  <option key={a.index} value={a.index}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-500 font-mono text-[11px]">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500"></span>
            <span>Session: {sessionData ? sessionData.sessionToken.slice(0, 16) + '...' : 'pending'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
