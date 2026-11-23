import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ApiClient } from '../api/client';
import { Movie, ProcessingJob } from '../types';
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
} from 'lucide-react';

interface Props {
  initialMovieId?: string;
}

export const UploadsView: React.FC<Props> = ({ initialMovieId }) => {
  const { movieId: routeMovieId } = useParams<{ movieId?: string }>();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [selectedMovieId, setSelectedMovieId] = useState<string>(initialMovieId || routeMovieId || '');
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
    if (routeMovieId) {
      setSelectedMovieId(routeMovieId);
    }
  }, [routeMovieId]);

  useEffect(() => {
    ApiClient.listMovies().then((list) => {
      setMovies(list || []);
      if (!selectedMovieId && list && list.length > 0) {
        setSelectedMovieId(list[0].id);
      }
    });
    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, []);

  const pollJobStatus = (jobId: string) => {
    const timer = setInterval(async () => {
      try {
        const job = await ApiClient.getProcessingJob(jobId);
        setActiveJob(job);
        if (job.status === 'COMPLETED' || job.status === 'FAILED' || job.status === 'CANCELLED') {
          clearInterval(timer);
          setPollInterval(null);
          if (job.status === 'COMPLETED') {
            setSuccessMsg('HLS Transcoding completed successfully. Movie is now READY.');
          } else if (job.status === 'FAILED') {
            setError(`Transcoding failed: ${job.error_message || 'Processing error'}`);
          }
        }
      } catch (e) {
        // keep polling
      }
    }, 2000);
    setPollInterval(timer);
  };

  const handleStartUpload = async () => {
    if (!file || !selectedMovieId) {
      setError('Please select a target movie and video file.');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setSuccessMsg(null);
      setUploadProgress(0);

      // 5MB chunk size for upload parts
      const CHUNK_SIZE = 5 * 1024 * 1024;
      const parts = Math.ceil(file.size / CHUNK_SIZE) || 1;
      setTotalParts(parts);

      // 1. Initiate upload
      const initRes = await ApiClient.initiateUpload({
        movieId: selectedMovieId,
        fileName: file.name,
        fileSizeBytes: file.size,
        totalParts: parts,
      });

      const uploadJobId = initRes.uploadJobId || initRes.uploadJob?.id || initRes.id;
      if (!uploadJobId) {
        throw new Error('Failed to obtain upload session ID from backend.');
      }

      // 2. Upload chunks sequentially
      for (let i = 1; i <= parts; i++) {
        setCurrentPart(i);
        const start = (i - 1) * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        await ApiClient.uploadPart(uploadJobId, i, chunk);
        const pct = Math.round((i / parts) * 100);
        setUploadProgress(pct);
      }

      // 3. Complete Upload & trigger pipeline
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Upload & Transcoding</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload mezzanine masters and transcode to multi-bitrate HLS with AES-128 encryption.
          </p>
        </div>
      </div>

      {/* Notifications */}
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

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Form */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Video Upload</h3>

            <div>
              <label className={ui.label}>Target Movie</label>
              <select
                value={selectedMovieId}
                onChange={(e) => setSelectedMovieId(e.target.value)}
                className={ui.select}
              >
                <option value="">-- Select a movie --</option>
                {movies.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.status})
                  </option>
                ))}
              </select>
            </div>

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
            disabled={uploading || !file || !selectedMovieId}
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

        {/* Transcoder Queue & Pipeline Monitor */}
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

                {/* Pipeline Stages */}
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

                {/* Logs Terminal */}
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
                  Select a movie and master video file to start transcoding.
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
