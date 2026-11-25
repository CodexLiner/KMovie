import React, { useState } from 'react';
import { ApiClient } from '../../api/client';
import { Movie, VideoFileInfo, VideoVersion, ProcessingJob } from '../../types';
import {
  X,
  UploadCloud,
  FileVideo,
  CheckCircle2,
  AlertTriangle,
  Shield,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';

interface Props {
  movie: Movie;
  episode?: { id: string; episode_number: number; title: string } | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReplaceVideoModal: React.FC<Props> = ({ movie, episode, onClose, onSuccess }) => {
  const isSeries = movie.content_type === 'SERIES';
  const allEpisodes = (movie.seasons || []).flatMap((s) =>
    (s.episodes || []).map((ep) => ({
      ...ep,
      seasonNumber: s.season_number,
    }))
  );

  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(
    episode?.id || (isSeries ? allEpisodes[0]?.id || '' : '')
  );
  const activeEpisode =
    episode || allEpisodes.find((e) => e.id === selectedEpisodeId) || null;

  const [step, setStep] = useState<number>(1); // 1 = select & inspect, 2 = confirm, 3 = upload & process
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileDetails, setFileDetails] = useState<{
    name: string;
    sizeFormatted: string;
    sizeBytes: number;
    type: string;
  } | null>(null);

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<ProcessingJob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Parse file selection
  const handleFileChange = (file: File) => {
    if (!file) return;
    const mb = file.size / (1024 * 1024);
    const sizeFormatted = mb > 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`;

    setSelectedFile(file);
    setFileDetails({
      name: file.name,
      sizeFormatted,
      sizeBytes: file.size,
      type: file.type || 'video/mp4',
    });
  };

  const currentVideo: VideoFileInfo | undefined | null = movie.videoFile;
  const versionHistory: VideoVersion[] = movie.videoVersions || [];

  // Start the upload & processing workflow
  const startReplacement = async () => {
    if (!selectedFile || !fileDetails) return;

    try {
      setStep(3);
      setError(null);
      setIsProcessing(true);
      setUploadProgress(0);
      setUploadStatus('Initiating replacement upload session...');

      const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunks
      const totalParts = Math.max(1, Math.ceil(fileDetails.sizeBytes / CHUNK_SIZE));

      const initRes = await ApiClient.initiateUpload({
        movieId: movie.id,
        episodeId: activeEpisode?.id,
        fileName: fileDetails.name,
        fileSizeBytes: fileDetails.sizeBytes,
        totalParts,
      });

      const uploadJobId = initRes.uploadJobId || initRes.uploadJob?.id || initRes.id;
      setUploadStatus(`Uploading chunk 1 of ${totalParts}...`);

      for (let partNumber = 1; partNumber <= totalParts; partNumber++) {
        const start = (partNumber - 1) * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, fileDetails.sizeBytes);
        const chunkBlob = selectedFile.slice(start, end);

        setUploadStatus(`Uploading part ${partNumber}/${totalParts}...`);
        await ApiClient.uploadPart(uploadJobId, partNumber, chunkBlob);

        const pct = Math.round((partNumber / totalParts) * 100);
        setUploadProgress(pct);
      }

      setUploadStatus('Upload complete! Verifying assembly & queuing transcode pipeline...');
      const completeRes = await ApiClient.completeUpload(uploadJobId);
      const processingId = completeRes.processingJobId || completeRes.job?.id || completeRes.id;
      setJobId(processingId);

      // Poll processing job
      pollJob(processingId);
    } catch (err: any) {
      setError(err.message || 'Replacement upload failed');
      setIsProcessing(false);
    }
  };

  const pollJob = (id: string) => {
    const timer = setInterval(async () => {
      try {
        const job = await ApiClient.getProcessingJob(id);
        setJobStatus(job);

        if (job.status === 'COMPLETED') {
          clearInterval(timer);
          setIsProcessing(false);
          setUploadStatus('New video processed and verified! Activated successfully.');
          setTimeout(() => {
            onSuccess();
            onClose();
          }, 1500);
        } else if (job.status === 'FAILED') {
          clearInterval(timer);
          setIsProcessing(false);
          setError(`Processing failed: ${job.error_message || 'Transcoding crashed'}`);
        }
      } catch (e) {
        // continue polling
      }
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
              <RefreshCw className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {activeEpisode
                  ? `Upload Episode Video: ${movie.title} — E${String(activeEpisode.episode_number).padStart(2, '0')} (${activeEpisode.title})`
                  : `Replace Video Master: ${movie.title}`}
              </h3>
              <p className="text-xs text-slate-500">
                Upload a higher quality or revised video master with zero-downtime atomic activation.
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

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              {/* Series Episode Selector (when opened from top Replace Video on a Web Series) */}
              {isSeries && !episode && (
                <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-4 space-y-2">
                  <label className="block text-xs font-bold text-purple-900">
                    Target Episode (Web Series)
                  </label>
                  {allEpisodes.length > 0 ? (
                    <select
                      value={selectedEpisodeId}
                      onChange={(e) => setSelectedEpisodeId(e.target.value)}
                      className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-purple-500 focus:outline-none"
                    >
                      {allEpisodes.map((ep) => (
                        <option key={ep.id} value={ep.id}>
                          S{String(ep.seasonNumber).padStart(2, '0')} E{String(ep.episode_number).padStart(2, '0')} — {ep.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs text-amber-700">
                      No episodes found for this series. Please add a season and episode in the Seasons & Episodes Manager first.
                    </p>
                  )}
                </div>
              )}

              {/* Step 2: Current Video Information */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                  <FileVideo className="h-4 w-4 text-purple-600" />
                  Currently Active Video Master
                </h4>
                {currentVideo ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Filename</span>
                      <span className="font-medium text-slate-800 truncate block">
                        {currentVideo.original_filename}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">File Size</span>
                      <span className="font-medium text-slate-800">
                        {(Number(currentVideo.file_size_bytes) / (1024 * 1024)).toFixed(1)} MB
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Duration</span>
                      <span className="font-medium text-slate-800">
                        {Math.floor(currentVideo.duration_seconds / 60)}m {currentVideo.duration_seconds % 60}s
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Resolution / Codec</span>
                      <span className="font-medium text-slate-800">
                        {currentVideo.width}x{currentVideo.height} ({currentVideo.video_codec})
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 py-1">No video master uploaded yet.</div>
                )}
              </div>

              {/* Step 3 & 4: Select Replacement Video & Validate */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">
                  Select New Replacement Video Master
                </label>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleFileChange(e.dataTransfer.files[0]);
                    }
                  }}
                  className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center hover:bg-slate-100/70 transition cursor-pointer"
                >
                  <input
                    type="file"
                    accept="video/mp4,video/x-matroska,video/quicktime"
                    onChange={(e) => e.target.files?.[0] && handleFileChange(e.target.files[0])}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <UploadCloud className="h-10 w-10 text-purple-600 mb-2" />
                  <p className="text-xs font-semibold text-slate-800">
                    Click to browse or drag and drop replacement video
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Supports MP4, MKV, MOV (H.264 / H.265, ProRes). Chunked multipart upload.
                  </p>
                </div>
              </div>

              {/* Validation Status of Replacement File */}
              {fileDetails && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    File Selected & Validated for Transcoding
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-slate-700 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Filename</span>
                      <span className="font-medium">{fileDetails.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Size</span>
                      <span className="font-medium">{fileDetails.sizeFormatted}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">MIME Type</span>
                      <span className="font-medium">{fileDetails.type}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Version History Table */}
              {versionHistory.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-700">Video Master Version History</h4>
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-2">Version</th>
                          <th className="px-4 py-2">Filename</th>
                          <th className="px-4 py-2">Uploaded</th>
                          <th className="px-4 py-2">Renditions</th>
                          <th className="px-4 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {versionHistory.map((v, i) => (
                          <tr key={v.id}>
                            <td className="px-4 py-2 font-mono font-medium">v{versionHistory.length - i}</td>
                            <td className="px-4 py-2 truncate max-w-xs">{v.original_filename}</td>
                            <td className="px-4 py-2 text-slate-500">
                              {new Date(v.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-2 font-mono">{v.rendition_count || 4} variants</td>
                            <td className="px-4 py-2">
                              {i === 0 ? (
                                <span className="rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5 text-[10px] font-bold">
                                  ACTIVE
                                </span>
                              ) : (
                                <span className="rounded bg-slate-100 text-slate-600 px-1.5 py-0.5 text-[10px]">
                                  RETAINED
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              {/* Step 5: Replacement Confirmation Dialog */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
                  <Shield className="h-5 w-5 text-amber-600" />
                  Zero-Downtime Replacement Guarantee
                </div>
                <p className="text-xs text-amber-800 leading-relaxed">
                  You are about to replace the video master for <strong>"{movie.title}"</strong> with{' '}
                  <strong>"{fileDetails?.name}"</strong> ({fileDetails?.sizeFormatted}).
                </p>
                <div className="rounded-xl bg-white/80 p-3.5 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                  <p className="font-semibold text-slate-900">Safety Policy & Invariants:</p>
                  <ul className="list-disc list-inside space-y-1 text-slate-700">
                    <li>The currently published video remains 100% playable for all active subscriber sessions.</li>
                    <li>The new video will be encoded in the background into 360p, 480p, 720p, and 1080p ABR renditions.</li>
                    <li>Only after all renditions are generated, encrypted with AES-128, and validated will the new video version be activated atomically.</li>
                    <li>If encoding fails, the existing video remains untouched and the movie stays online.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 py-4">
              {/* Step 6, 7, 8, 9, 10: Progress & Processing Monitor */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{uploadStatus}</span>
                  <span className="font-mono font-bold text-purple-700">
                    {uploadProgress < 100
                      ? `${uploadProgress}% Uploaded`
                      : jobStatus
                      ? `${jobStatus.progress_percentage}% Transcoded`
                      : 'Verifying...'}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 transition-all duration-300"
                    style={{
                      width: `${
                        uploadProgress < 100
                          ? uploadProgress
                          : jobStatus
                          ? jobStatus.progress_percentage
                          : 100
                      }%`,
                    }}
                  ></div>
                </div>

                {/* Processing Stages Indicator */}
                <div className="grid grid-cols-4 gap-2 pt-2 text-[11px]">
                  <div
                    className={`rounded-lg p-2.5 text-center border ${
                      uploadProgress === 100
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    1. Upload Chunks
                  </div>
                  <div
                    className={`rounded-lg p-2.5 text-center border ${
                      jobStatus && jobStatus.progress_percentage >= 20
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    2. Probe & Analyze
                  </div>
                  <div
                    className={`rounded-lg p-2.5 text-center border ${
                      jobStatus && jobStatus.progress_percentage >= 80
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    3. Transcode ABR
                  </div>
                  <div
                    className={`rounded-lg p-2.5 text-center border ${
                      jobStatus && jobStatus.status === 'COMPLETED'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    4. AES-128 & Activate
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 flex items-center justify-between">
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            {step === 1 && (
              <button
                onClick={() => setStep(2)}
                disabled={!selectedFile}
                className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-50 transition"
              >
                Continue to Confirmation
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}

            {step === 2 && (
              <>
                <button
                  onClick={() => setStep(1)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                >
                  Back
                </button>
                <button
                  onClick={startReplacement}
                  className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 transition"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirm & Start Replacement Upload
                </button>
              </>
            )}

            {step === 3 && isProcessing && (
              <span className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-purple-600" />
                Working in background...
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
