import React, { useEffect, useState } from 'react';
import { ApiClient } from '../api/client';
import { Movie, ProcessingJob } from '../types';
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
  Lock
} from 'lucide-react';

interface Props {
  initialMovieId?: string;
}

export const UploadsView: React.FC<Props> = ({ initialMovieId }) => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [selectedMovieId, setSelectedMovieId] = useState<string>(initialMovieId || '');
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
            setSuccessMsg('HLS Transcoding & AES-128 Key Generation completed successfully! Movie is now in READY state.');
          } else if (job.status === 'FAILED') {
            setError(`Transcoding failed: ${job.error_message || 'Unknown processing error'}`);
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
      setSuccessMsg('Upload parts assembled and validated. Background Transcoding Job dispatched!');

      if (completeRes.processingJobId) {
        pollJobStatus(completeRes.processingJobId);
      }
    } catch (err: any) {
      setError(err.message || 'Upload failed');
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <UploadCloud className="h-5 w-5 text-red-500" />
          <h2 className="text-xl font-bold text-white tracking-tight">Zero-Trust Video Ingestion & HLS Transcoding</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Upload multi-gigabyte mezzanine video masters via chunked authorization. Videos are transcoded to multi-bitrate HLS (1080p, 720p, 480p, 360p) with AES-128 envelope encryption.
        </p>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Ingestion Form & Transcoding Pipeline Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Form */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Direct-to-Vault Upload</h3>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-300">Select Target Movie</label>
                <select
                  value={selectedMovieId}
                  onChange={(e) => setSelectedMovieId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                >
                  <option value="">-- Choose a movie from catalog --</option>
                  {movies.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">Mezzanine Master File (MP4, MKV, MOV)</label>
                <div className="mt-1.5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-800/40 p-6 hover:border-slate-600 transition-colors">
                  <FileVideo className="h-10 w-10 text-slate-500 mb-2" />
                  <input
                    type="file"
                    accept="video/mp4,video/x-matroska,video/quicktime,video/*"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setFile(e.target.files[0]);
                      }
                    }}
                    className="text-xs text-slate-400 file:mr-4 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-red-600 file:text-white hover:file:bg-red-500 cursor-pointer"
                  />
                  {file && (
                    <p className="mt-2 text-[11px] text-emerald-400 font-semibold">
                      Selected: {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                    </p>
                  )}
                </div>
              </div>

              {uploading && (
                <div className="space-y-2 rounded-xl bg-slate-800/50 p-3.5 border border-slate-800">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400 font-medium">
                      Uploading chunk {currentPart} of {totalParts}...
                    </span>
                    <span className="text-white font-bold">{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-red-600 to-amber-500 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleStartUpload}
            disabled={uploading || !file || !selectedMovieId}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 py-3 text-xs font-bold text-white shadow-lg shadow-red-950/40 hover:from-red-500 hover:to-red-600 transition-all disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Ingesting Master Video...
              </>
            ) : (
              <>
                <UploadCloud className="h-4 w-4" /> Start Secure Upload & Transcoding
              </>
            )}
          </button>
        </div>

        {/* Transcoder Queue & Log Terminal */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">HLS Worker Pipeline</h3>
              {activeJob && (
                <span className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping"></span>
                  Active Worker
                </span>
              )}
            </div>

            {activeJob ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-800 bg-slate-800/40 p-4">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Current Stage</span>
                    <span className="rounded-md bg-blue-500/20 px-2 py-0.5 font-bold text-blue-400 border border-blue-500/30">
                      {activeJob.current_stage}
                    </span>
                  </div>

                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Transcode Progress</span>
                      <span className="text-white font-bold">{activeJob.progress_percentage}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-700 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${activeJob.progress_percentage}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Pipeline Stages Stepper */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {[
                    { name: '1. Validation', icon: CheckCircle2 },
                    { name: '2. Probe Codecs', icon: Play },
                    { name: '3. HLS Renditions', icon: Layers },
                    { name: '4. AES-128 Crypt', icon: Lock },
                  ].map((s, idx) => (
                    <div key={idx} className="flex items-center gap-2 rounded-lg bg-slate-800/60 p-2 text-slate-300">
                      <s.icon className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{s.name}</span>
                    </div>
                  ))}
                </div>

                {/* Logs Terminal */}
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 mb-1.5">
                    <Terminal className="h-3.5 w-3.5" />
                    <span>Worker Execution Telemetry</span>
                  </div>
                  <pre className="h-36 overflow-y-auto rounded-xl border border-slate-800 bg-black/80 p-3 font-mono text-[10px] text-emerald-400 leading-relaxed">
                    {activeJob.logs || 'Transcoder initialized. Ingesting bitstream...'}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-8 text-center text-slate-500">
                <Clock className="h-10 w-10 text-slate-600 mb-2" />
                <p className="text-xs font-medium text-slate-400">Worker pipeline is idle.</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Upload a master video on the left to spawn an asynchronous transcoding worker.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 rounded-xl bg-slate-800/30 border border-slate-800/60 p-3 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Renditions Target: 1080p, 720p, 480p, 360p</span>
            <span className="text-emerald-400 font-medium">Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
};
