import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import { ApiClient } from '../../api/client';
import { Movie, Episode } from '../../types';
import {
  ArrowLeft,
  ListVideo,
  Cast,
  Camera,
  Volume2,
  VolumeX,
  RotateCw,
  RotateCcw,
  Music,
  Subtitles,
  Gauge,
  Settings,
  Lock,
  Unlock,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Maximize,
  Minimize,
  Check,
  X,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface Props {
  movie: Movie;
  episode?: Episode | null;
  onClose: () => void;
}

type ActiveMenu = 'none' | 'audio' | 'subtitles' | 'speed' | 'quality' | 'playlist';
type VideoFit = 'contain' | 'cover' | 'fill';

export const MoviePreviewModal: React.FC<Props> = ({ movie, episode, onClose }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Stream & Loading State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playbackStatus, setPlaybackStatus] = useState<string>('Initializing player...');
  const [sessionToken, setSessionToken] = useState<string>('');

  // Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [videoFit, setVideoFit] = useState<VideoFit>('contain');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Arch Player UI State
  const [showControls, setShowControls] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [activeMenu, setActiveMenu] = useState<ActiveMenu>('none');
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [quickSeekNotice, setQuickSeekNotice] = useState<string | null>(null);

  // Quality, Subtitles, Audio Tracks
  const [qualities, setQualities] = useState<Array<{ index: number; label: string; height: number; bitrate: number }>>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1); // -1 = Auto
  const [hlsSubtitles, setHlsSubtitles] = useState<Array<{ index: number; label: string; lang: string }>>([]);
  const [selectedSubtitle, setSelectedSubtitle] = useState<number>(-1); // -1 = Off
  const [hlsAudioTracks, setHlsAudioTracks] = useState<Array<{ index: number; label: string; lang: string }>>([]);
  const [selectedAudio, setSelectedAudio] = useState<number>(0);

  // Helper: Format seconds to HH:MM:SS
  const formatTime = (seconds: number): string => {
    if (isNaN(seconds) || seconds < 0) return '00:00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  };

  // Autohide controls management
  const resetHideTimer = useCallback(() => {
    if (isLocked) return;
    setShowControls(true);
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current);
    }
    if (isPlaying) {
      hideControlsTimerRef.current = setTimeout(() => {
        if (activeMenu === 'none' && !isScrubbing) {
          setShowControls(false);
        }
      }, 3500);
    }
  }, [isPlaying, isLocked, activeMenu, isScrubbing]);

  const handleMouseMove = () => {
    resetHideTimer();
  };

  // Initialize HLS Player & Session
  const initPlayer = async () => {
    try {
      setLoading(true);
      setError(null);
      setPlaybackStatus('Requesting secure preview stream...');

      const session = await ApiClient.createAdminPreviewSession(movie.id, episode?.id);
      setSessionToken(session.sessionToken);
      setPlaybackStatus('Connecting to HLS engine...');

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
          xhrSetup: (xhr) => {
            xhr.setRequestHeader('Authorization', `Bearer ${ApiClient.getToken()}`);
          },
        });

        hlsRef.current = hls;
        hls.loadSource(session.streamUrl);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
          setLoading(false);
          const levels = data.levels.map((lvl, index) => ({
            index,
            label: `${lvl.height}p (${Math.round(lvl.bitrate / 1000)} kbps)`,
            height: lvl.height,
            bitrate: lvl.bitrate,
          }));
          setQualities(levels);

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
            // Autoplay may need user gesture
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

        hls.on(Hls.Events.FRAG_LOADED, () => {
          setError(null);
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          // Non-fatal subtitle track failures must never kill playback
          if ((data.details as string) === 'subtitleTrackLoadError' || (data.details as string) === 'subtitleTrackLoadTimeout') {
            console.warn('Subtitle track failed to load, falling back to disabled:', data);
            if (hlsRef.current) {
              hlsRef.current.subtitleTrack = -1;
            }
            setSelectedSubtitle(-1);
            return;
          }

          if (data.fatal) {
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                setError('Network issue reading encrypted video stream.');
                hls.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                setError('Decoding media buffer issue. Recovering...');
                hls.recoverMediaError();
                break;
              default:
                setError(`Playback error: ${data.details || 'Unable to play stream'}`);
                hls.destroy();
                break;
            }
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = session.streamUrl;
        video.addEventListener('loadedmetadata', () => {
          setLoading(false);
          video.play().catch(() => {});
        });
      } else {
        setError('HLS playback is not supported on this device.');
        setLoading(false);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to initialize preview stream');
      setLoading(false);
    }
  };

  useEffect(() => {
    initPlayer();
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
      if (hideControlsTimerRef.current) {
        clearTimeout(hideControlsTimerRef.current);
      }
    };
  }, [movie.id]);

  // Video event listeners (timeupdate, play, pause, progress)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      if (!isScrubbing) {
        setCurrentTime(video.currentTime);
      }
      if (video.buffered.length > 0 && video.duration > 0) {
        const bufferedEnd = video.buffered.end(video.buffered.length - 1);
        setBuffered((bufferedEnd / video.duration) * 100);
      }
    };

    const handleDurationChange = () => {
      setDuration(video.duration || 0);
    };

    const handlePlay = () => {
      setIsPlaying(true);
      resetHideTimer();
    };

    const handlePause = () => {
      setIsPlaying(false);
      setShowControls(true);
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('durationchange', handleDurationChange);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('durationchange', handleDurationChange);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, [isScrubbing, resetHideTimer]);

  // Play / Pause toggle
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  };

  // Seek by offset (+/- 10s)
  const seekOffset = (offset: number) => {
    const video = videoRef.current;
    if (!video) return;
    const target = Math.max(0, Math.min(video.duration || 0, video.currentTime + offset));
    video.currentTime = target;
    setCurrentTime(target);
    setQuickSeekNotice(`${offset > 0 ? '+' : ''}${offset}s`);
    setTimeout(() => setQuickSeekNotice(null), 800);
    resetHideTimer();
  };

  // Scrubber drag / click
  const handleScrubberClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !videoRef.current || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = pos * duration;
    videoRef.current.currentTime = targetTime;
    setCurrentTime(targetTime);
    resetHideTimer();
  };

  const handleScrubberMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsScrubbing(true);
    handleScrubberClick(e);
  };

  // Toggle Mute & Change Volume
  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const newMuted = !isMuted;
    video.muted = newMuted;
    setIsMuted(newMuted);
    resetHideTimer();
  };

  const handleVolumeChange = (newVolume: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = newVolume;
    setVolume(newVolume);
    if (newVolume === 0) {
      video.muted = true;
      setIsMuted(true);
    } else if (isMuted) {
      video.muted = false;
      setIsMuted(false);
    }
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Close open popovers when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (activeMenu === 'none') return;
      const target = e.target as HTMLElement;
      if (menuRef.current && menuRef.current.contains(target)) return;
      if (target.closest('[data-menu-trigger]')) return;
      setActiveMenu('none');
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [activeMenu]);

  // Snapshot / Frame capture
  const takeSnapshot = () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1920;
      canvas.height = video.videoHeight || 1080;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `${movie.title.replace(/[^a-zA-Z0-9]/g, '_')}_${Math.floor(currentTime)}s.png`;
        a.click();
        setQuickSeekNotice('Snapshot saved');
        setTimeout(() => setQuickSeekNotice(null), 1000);
      }
    } catch (e) {
      console.error('Failed to take screenshot', e);
    }
  };

  // Cycle Aspect Ratio Fit (Contain -> Cover -> Fill)
  const cycleAspectFit = () => {
    const nextFit: Record<VideoFit, VideoFit> = {
      contain: 'cover',
      cover: 'fill',
      fill: 'contain',
    };
    const fit = nextFit[videoFit];
    setVideoFit(fit);
    setQuickSeekNotice(`Fit: ${fit.toUpperCase()}`);
    setTimeout(() => setQuickSeekNotice(null), 1000);
  };

  // Speed selection
  const handleSpeedChange = (speed: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
    setPlaybackSpeed(speed);
    setActiveMenu('none');
    resetHideTimer();
  };

  // Quality selection
  const handleQualityChange = (levelIndex: number) => {
    if (hlsRef.current) {
      if (levelIndex === -1) {
        hlsRef.current.currentLevel = -1;
      } else {
        hlsRef.current.nextLevel = levelIndex;
      }
      setCurrentQuality(levelIndex);
    }
    setActiveMenu('none');
    resetHideTimer();
  };

  // Subtitle selection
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
    setActiveMenu('none');
    resetHideTimer();
  };

  // Audio track selection
  const handleAudioChange = (trackIndex: number) => {
    setSelectedAudio(trackIndex);
    if (hlsRef.current && hlsRef.current.audioTracks && hlsRef.current.audioTracks.length > 0) {
      hlsRef.current.audioTrack = trackIndex;
    }
    setActiveMenu('none');
    resetHideTimer();
  };

  // Available lists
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
            label: `Original Audio (${(movie.original_language || 'EN').toUpperCase()})`,
            lang: movie.original_language || 'en',
          },
        ];

  const currentQualityLabel =
    currentQuality === -1
      ? 'Auto'
      : qualities.find((q) => q.index === currentQuality)?.label.split(' ')[0] || 'Auto';

  // Video Fit CSS
  const getVideoFitClass = () => {
    switch (videoFit) {
      case 'cover':
        return 'object-cover';
      case 'fill':
        return 'object-fill';
      case 'contain':
      default:
        return 'object-contain';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-2 sm:p-4 select-none animate-fadeIn">
      {/* Phone/Tablet Landscape Frame or Fullscreen Canvas */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onClick={() => {
          if (activeMenu !== 'none') {
            setActiveMenu('none');
          } else if (!isLocked) {
            setShowControls((prev) => !prev);
          }
        }}
        className="relative w-full max-w-5xl aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/10 flex items-center justify-center group"
      >
        {/* Raw Video Canvas */}
        <video
          ref={videoRef}
          playsInline
          crossOrigin="anonymous"
          className={`w-full h-full ${getVideoFitClass()} pointer-events-auto`}
        >
          {/* Only attach native <track> elements when Hls.js is NOT active (e.g. Safari native HLS fallback) to prevent duplicate cues and track desync */}
          {!Hls.isSupported() && (movie.subtitles || []).map((sub, idx) => (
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

        {/* Loading Spinner */}
        {loading && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/70 backdrop-blur-xs text-white p-6 space-y-3">
            <div className="h-10 w-10 animate-spin rounded-full border-3 border-purple-500 border-t-transparent"></div>
            <p className="text-xs font-medium text-slate-300">{playbackStatus}</p>
          </div>
        )}

        {/* Playback Error Overlay */}
        {error && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/90 text-white p-6 space-y-3">
            <AlertCircle className="h-10 w-10 text-rose-500" />
            <div className="text-center max-w-md">
              <h4 className="text-sm font-semibold text-white">Playback Error</h4>
              <p className="mt-1 text-xs text-rose-300">{error}</p>
            </div>
            <button
              onClick={initPlayer}
              className="mt-2 flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-medium text-white hover:bg-purple-700 transition"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry Playback
            </button>
          </div>
        )}

        {/* Center Quick Seek Indicator Notice (e.g. +10s, -10s, Snapshot) */}
        {quickSeekNotice && (
          <div className="absolute z-20 pointer-events-none rounded-2xl bg-black/60 backdrop-blur-md border border-white/15 px-5 py-2.5 text-sm font-semibold text-white tracking-wide shadow-2xl animate-scaleUp">
            {quickSeekNotice}
          </div>
        )}

        {/* Screen Lock Toggle (Only visible button when locked) */}
        {isLocked && (
          <div className="absolute top-6 left-6 z-40">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsLocked(false);
                setShowControls(true);
              }}
              className="flex items-center gap-2 rounded-2xl bg-black/60 backdrop-blur-md border border-white/20 px-4 py-2 text-xs font-medium text-white shadow-xl hover:bg-black/80 transition"
            >
              <Unlock className="h-4 w-4 text-purple-400" />
              <span>Tap to Unlock</span>
            </button>
          </div>
        )}

        {/* Controls Overlay (Top, Side Rail, Scrubber, Bottom Dock) */}
        {!isLocked && (
          <div
            onClick={(e) => e.stopPropagation()}
            className={`absolute inset-0 z-20 flex flex-col justify-between p-5 transition-opacity duration-300 ${
              showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between text-white drop-shadow-md">
              {/* Top Left: Back & Playlist/Episode */}
              <div className="flex items-center gap-3">
                <button
                  onClick={onClose}
                  title="Close Preview"
                  className="rounded-full p-2 hover:bg-white/15 active:scale-95 transition text-white/90"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <button
                  data-menu-trigger="playlist"
                  onClick={() => setActiveMenu((prev) => (prev === 'playlist' ? 'none' : 'playlist'))}
                  title="Media Information & Versions"
                  className={`rounded-full p-2 hover:bg-white/15 active:scale-95 transition ${
                    activeMenu === 'playlist' ? 'bg-white/20 text-purple-400' : 'text-white/90'
                  }`}
                >
                  <ListVideo className="h-5 w-5" />
                </button>
              </div>

              {/* Top Center: Movie Title */}
              <div className="text-center">
                <h3 className="text-xs sm:text-sm font-medium tracking-wide text-white/95">
                  {episode
                    ? `${movie.title} — E${String(episode.episode_number).padStart(2, '0')}: ${episode.title}`
                    : movie.title}
                </h3>
                {movie.release_date && (
                  <p className="text-[10px] text-white/60 font-mono">
                    {new Date(movie.release_date).getFullYear()} • {movie.runtime_minutes || 0}m
                  </p>
                )}
              </div>

              {/* Top Right: Cast, Camera, Mute, Orientation/Fit */}
              <div className="flex items-center gap-2 sm:gap-3 text-white/90">
                <button
                  onClick={() => {
                    setQuickSeekNotice('Cast ready');
                    setTimeout(() => setQuickSeekNotice(null), 1000);
                  }}
                  title="Cast / Stream"
                  className="rounded-full p-2 hover:bg-white/15 active:scale-95 transition"
                >
                  <Cast className="h-4.5 w-4.5" />
                </button>
                <button
                  onClick={takeSnapshot}
                  title="Capture Frame Snapshot"
                  className="rounded-full p-2 hover:bg-white/15 active:scale-95 transition"
                >
                  <Camera className="h-4.5 w-4.5" />
                </button>
                <div className="relative group/vol flex items-center">
                  <button
                    onClick={toggleMute}
                    title={isMuted ? 'Unmute' : 'Mute'}
                    className="rounded-full p-2 hover:bg-white/15 active:scale-95 transition"
                  >
                    {isMuted || volume === 0 ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
                  </button>
                  <div className="hidden group-hover/vol:flex items-center absolute right-0 top-10 bg-black/80 backdrop-blur-md rounded-xl px-2.5 py-1.5 shadow-xl border border-white/15 z-30">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                      className="w-20 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                  </div>
                </div>
                <button
                  onClick={cycleAspectFit}
                  title="Cycle Aspect Ratio (Contain / Cover / Fill)"
                  className="rounded-full p-2 hover:bg-white/15 active:scale-95 transition"
                >
                  <RotateCw className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Right Side Floating Quick Action Rail (Audio, Subtitles, Speed, Settings) */}
            <div className="self-end flex flex-col items-center gap-3.5 my-auto text-white/90">
              {/* Audio Tracks */}
              <button
                data-menu-trigger="audio"
                onClick={() => setActiveMenu((prev) => (prev === 'audio' ? 'none' : 'audio'))}
                title="Audio Tracks"
                className={`rounded-full p-2 hover:bg-white/20 active:scale-95 transition ${
                  activeMenu === 'audio' ? 'bg-white/25 text-purple-400 ring-1 ring-purple-400' : ''
                }`}
              >
                <Music className="h-4.5 w-4.5" />
              </button>

              {/* Subtitles (CC) */}
              <button
                data-menu-trigger="subtitles"
                onClick={() => setActiveMenu((prev) => (prev === 'subtitles' ? 'none' : 'subtitles'))}
                title="Subtitles"
                className={`relative flex items-center justify-center h-8 w-8 rounded-lg border border-white/60 hover:bg-white/20 active:scale-95 transition font-bold text-[10px] ${
                  activeMenu === 'subtitles'
                    ? 'bg-white/25 text-purple-400 border-purple-400 ring-1 ring-purple-400'
                    : selectedSubtitle !== -1
                    ? 'border-purple-400 text-purple-400'
                    : 'text-white/90'
                }`}
              >
                CC
              </button>

              {/* Playback Speed */}
              <button
                data-menu-trigger="speed"
                onClick={() => setActiveMenu((prev) => (prev === 'speed' ? 'none' : 'speed'))}
                title="Playback Speed"
                className={`rounded-full p-2 hover:bg-white/20 active:scale-95 transition ${
                  activeMenu === 'speed' ? 'bg-white/25 text-purple-400 ring-1 ring-purple-400' : ''
                }`}
              >
                <Gauge className="h-4.5 w-4.5" />
              </button>

              {/* Settings / Stream Quality */}
              <button
                data-menu-trigger="quality"
                onClick={() => setActiveMenu((prev) => (prev === 'quality' ? 'none' : 'quality'))}
                title="Stream Quality"
                className={`rounded-full p-2 hover:bg-white/20 active:scale-95 transition ${
                  activeMenu === 'quality' ? 'bg-white/25 text-purple-400 ring-1 ring-purple-400' : ''
                }`}
              >
                <Settings className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Bottom Controls Area (Timeline & Glassmorphism Dock) */}
            <div className="flex flex-col gap-3">
              {/* Timeline & Scrubber Bar */}
              <div className="flex items-center gap-3 text-xs font-mono text-white/80">
                <span className="w-16 text-left">{formatTime(currentTime)}</span>

                <div
                  ref={progressBarRef}
                  onClick={handleScrubberClick}
                  onMouseDown={handleScrubberMouseDown}
                  onMouseUp={() => setIsScrubbing(false)}
                  className="relative flex-1 h-1.5 hover:h-2.5 bg-white/20 rounded-full cursor-pointer transition-all duration-200 group/bar flex items-center"
                >
                  {/* Buffer Progress */}
                  <div
                    className="absolute left-0 top-0 bottom-0 bg-white/40 rounded-full transition-all"
                    style={{ width: `${buffered}%` }}
                  ></div>

                  {/* Played Progress */}
                  <div
                    className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-purple-500 to-white rounded-full"
                    style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                  ></div>

                  {/* Scrubber Thumb */}
                  <div
                    className="absolute h-3.5 w-3.5 bg-white rounded-full shadow-lg transform -translate-x-1/2 group-hover/bar:scale-125 transition-transform"
                    style={{ left: `${(currentTime / (duration || 1)) * 100}%` }}
                  ></div>
                </div>

                <span className="w-16 text-right">{formatTime(duration)}</span>
              </div>

              {/* Floating Center Glassmorphic Dock (Arch Player Signature) */}
              <div className="flex items-center justify-center">
                <div className="flex items-center gap-4 sm:gap-6 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 px-5 sm:px-7 py-2.5 shadow-2xl text-white">
                  {/* Lock Screen */}
                  <button
                    onClick={() => {
                      setIsLocked(true);
                      setShowControls(false);
                      setActiveMenu('none');
                    }}
                    title="Lock Controls"
                    className="p-1 hover:text-purple-300 active:scale-90 transition text-white/85"
                  >
                    <Lock className="h-4.5 w-4.5" />
                  </button>

                  {/* Rewind 10s */}
                  <button
                    onClick={() => seekOffset(-10)}
                    title="Rewind 10s"
                    className="relative p-1 hover:text-purple-300 active:scale-90 transition text-white/90"
                  >
                    <RotateCcw className="h-5 w-5" />
                    <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold">10</span>
                  </button>

                  {/* Previous / Beginning */}
                  <button
                    onClick={() => {
                      if (videoRef.current) {
                        videoRef.current.currentTime = 0;
                        resetHideTimer();
                      }
                    }}
                    title="Restart"
                    className="p-1 hover:text-purple-300 active:scale-90 transition text-white/90"
                  >
                    <SkipBack className="h-5 w-5 fill-current" />
                  </button>

                  {/* Play / Pause (Large Central Button) */}
                  <button
                    onClick={togglePlay}
                    title={isPlaying ? 'Pause' : 'Play'}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white shadow-md active:scale-95 transition"
                  >
                    {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current ml-0.5" />}
                  </button>

                  {/* Next */}
                  <button
                    onClick={() => seekOffset(30)}
                    title="Fast Forward 30s"
                    className="p-1 hover:text-purple-300 active:scale-90 transition text-white/90"
                  >
                    <SkipForward className="h-5 w-5 fill-current" />
                  </button>

                  {/* Forward 10s */}
                  <button
                    onClick={() => seekOffset(10)}
                    title="Forward 10s"
                    className="relative p-1 hover:text-purple-300 active:scale-90 transition text-white/90"
                  >
                    <RotateCw className="h-5 w-5" />
                    <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold">10</span>
                  </button>

                  {/* Fullscreen */}
                  <button
                    onClick={toggleFullscreen}
                    title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                    className="p-1 hover:text-purple-300 active:scale-90 transition text-white/85"
                  >
                    {isFullscreen ? <Minimize className="h-4.5 w-4.5" /> : <Maximize className="h-4.5 w-4.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Popover Menus (Audio, Subtitles, Speed, Quality, Playlist) */}
        {activeMenu !== 'none' && !isLocked && (
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            className="absolute right-16 top-1/2 -translate-y-1/2 z-30 w-64 rounded-2xl bg-black/80 backdrop-blur-2xl border border-white/15 p-4 shadow-2xl text-white animate-scaleUp"
          >
            {/* Audio Menu */}
            {activeMenu === 'audio' && (
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
                    <Music className="h-3.5 w-3.5" /> Audio Languages
                  </div>
                  <button onClick={() => setActiveMenu('none')} className="text-white/60 hover:text-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                  {availableAudio.map((a) => (
                    <button
                      key={a.index}
                      onClick={() => handleAudioChange(a.index)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                        selectedAudio === a.index ? 'bg-purple-600/40 text-purple-200 border border-purple-500/30' : 'hover:bg-white/10 text-white/80'
                      }`}
                    >
                      <span>{a.label}</span>
                      {selectedAudio === a.index && <Check className="h-3.5 w-3.5 text-purple-400" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Subtitles Menu */}
            {activeMenu === 'subtitles' && (
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
                    <Subtitles className="h-3.5 w-3.5" /> Subtitles
                  </div>
                  <button onClick={() => setActiveMenu('none')} className="text-white/60 hover:text-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                  <button
                    onClick={() => handleSubtitleChange(-1)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                      selectedSubtitle === -1 ? 'bg-purple-600/40 text-purple-200 border border-purple-500/30' : 'hover:bg-white/10 text-white/80'
                    }`}
                  >
                    <span>Off</span>
                    {selectedSubtitle === -1 && <Check className="h-3.5 w-3.5 text-purple-400" />}
                  </button>
                  {availableSubtitles.map((s) => (
                    <button
                      key={s.index}
                      onClick={() => handleSubtitleChange(s.index)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                        selectedSubtitle === s.index ? 'bg-purple-600/40 text-purple-200 border border-purple-500/30' : 'hover:bg-white/10 text-white/80'
                      }`}
                    >
                      <span>{s.label} ({s.lang.toUpperCase()})</span>
                      {selectedSubtitle === s.index && <Check className="h-3.5 w-3.5 text-purple-400" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Speed Menu */}
            {activeMenu === 'speed' && (
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
                    <Gauge className="h-3.5 w-3.5" /> Playback Speed
                  </div>
                  <button onClick={() => setActiveMenu('none')} className="text-white/60 hover:text-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1">
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                    <button
                      key={s}
                      onClick={() => handleSpeedChange(s)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                        playbackSpeed === s ? 'bg-purple-600/40 text-purple-200 border border-purple-500/30' : 'hover:bg-white/10 text-white/80'
                      }`}
                    >
                      <span>{s === 1 ? '1.0x (Normal)' : `${s}x`}</span>
                      {playbackSpeed === s && <Check className="h-3.5 w-3.5 text-purple-400" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quality Menu */}
            {activeMenu === 'quality' && (
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
                    <Settings className="h-3.5 w-3.5" /> Stream Resolution
                  </div>
                  <button onClick={() => setActiveMenu('none')} className="text-white/60 hover:text-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                  <button
                    onClick={() => handleQualityChange(-1)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                      currentQuality === -1 ? 'bg-purple-600/40 text-purple-200 border border-purple-500/30' : 'hover:bg-white/10 text-white/80'
                    }`}
                  >
                    <span>Auto (Adaptive Bitrate)</span>
                    {currentQuality === -1 && <Check className="h-3.5 w-3.5 text-purple-400" />}
                  </button>
                  {qualities.map((q) => (
                    <button
                      key={q.index}
                      onClick={() => handleQualityChange(q.index)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                        currentQuality === q.index ? 'bg-purple-600/40 text-purple-200 border border-purple-500/30' : 'hover:bg-white/10 text-white/80'
                      }`}
                    >
                      <span>{q.label}</span>
                      {currentQuality === q.index && <Check className="h-3.5 w-3.5 text-purple-400" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Playlist / Media Info Menu */}
            {activeMenu === 'playlist' && (
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
                    <ListVideo className="h-3.5 w-3.5" /> Media Information
                  </div>
                  <button onClick={() => setActiveMenu('none')} className="text-white/60 hover:text-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Title:</span>
                    <span className="font-medium text-white truncate max-w-[140px]">{movie.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Quality:</span>
                    <span className="font-medium text-white">{currentQualityLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Subtitles:</span>
                    <span className="font-medium text-white">{availableSubtitles.length} Available</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Audio:</span>
                    <span className="font-medium text-white">{availableAudio.length} Tracks</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Protection:</span>
                    <span className="font-medium text-emerald-400">AES-128 HLS</span>
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-slate-400 pt-2 border-t border-white/10">
                    <span>Session:</span>
                    <span className="truncate max-w-[120px]">{sessionToken.slice(0, 16)}...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
