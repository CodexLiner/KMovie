import { exec } from 'child_process';
import { promisify } from 'util';
import { logger } from '../../core/logger';
import { config } from '../../config';
import { RenditionConfig } from './processing.service';

const execAsync = promisify(exec);

export type SupportedEncoder =
  | 'h264_nvenc'
  | 'h264_videotoolbox'
  | 'h264_qsv'
  | 'h264_amf'
  | 'h264_vaapi'
  | 'libx264';

export interface EncoderCapabilities {
  encoder: SupportedEncoder;
  isHardware: boolean;
  name: string;
  tested: boolean;
  error?: string;
}

export class HardwareAccelerationService {
  private static cachedEncoder: EncoderCapabilities | null = null;
  private static detectionPromise: Promise<EncoderCapabilities> | null = null;

  /**
   * Detects the best available video encoder, verifying capability with a lightweight probe.
   */
  static async getEncoderCapabilities(): Promise<EncoderCapabilities> {
    if (this.cachedEncoder) {
      return this.cachedEncoder;
    }

    if (this.detectionPromise) {
      return this.detectionPromise;
    }

    this.detectionPromise = this.probeBestEncoder();
    try {
      this.cachedEncoder = await this.detectionPromise;
      return this.cachedEncoder;
    } finally {
      this.detectionPromise = null;
    }
  }

  private static async probeBestEncoder(): Promise<EncoderCapabilities> {
    const configuredPref = config.transcoding.hardwareAcceleration;

    if (configuredPref === 'none') {
      logger.info('[HWACCEL] Hardware acceleration explicitly disabled in config. Using libx264 software encoder.');
      return {
        encoder: 'libx264',
        isHardware: false,
        name: 'libx264 (Software)',
        tested: true,
      };
    }

    let availableEncodersText = '';
    try {
      const { stdout } = await execAsync('ffmpeg -hide_banner -encoders');
      availableEncodersText = stdout;
    } catch (err: any) {
      logger.warn(`[HWACCEL] Failed to query ffmpeg -encoders: ${err.message}. Defaulting to libx264.`);
      return {
        encoder: 'libx264',
        isHardware: false,
        name: 'libx264 (Software)',
        tested: true,
        error: err.message,
      };
    }

    // Candidate list in priority order
    const candidateList: { id: SupportedEncoder; name: string }[] = [];

    if (configuredPref !== 'auto') {
      const specific = (configuredPref === 'nvenc' ? 'h264_nvenc' :
                        configuredPref === 'videotoolbox' ? 'h264_videotoolbox' :
                        configuredPref === 'qsv' ? 'h264_qsv' :
                        configuredPref === 'amf' ? 'h264_amf' :
                        configuredPref === 'vaapi' ? 'h264_vaapi' : null);
      if (specific) {
        candidateList.push({ id: specific as SupportedEncoder, name: specific });
      }
    } else {
      candidateList.push(
        { id: 'h264_nvenc', name: 'NVIDIA NVENC (h264_nvenc)' },
        { id: 'h264_videotoolbox', name: 'Apple VideoToolbox (h264_videotoolbox)' },
        { id: 'h264_qsv', name: 'Intel QuickSync (h264_qsv)' },
        { id: 'h264_amf', name: 'AMD AMF (h264_amf)' },
        { id: 'h264_vaapi', name: 'Linux VAAPI (h264_vaapi)' }
      );
    }

    for (const candidate of candidateList) {
      if (availableEncodersText.includes(candidate.id)) {
        // Probe test encode with a minimal synthetic frame
        try {
          await execAsync(
            `ffmpeg -y -f lavfi -i color=s=64x64:d=0.1 -c:v ${candidate.id} -f null -`,
            { timeout: 5000 }
          );
          logger.info(`[HWACCEL] Successfully initialized and verified hardware encoder: ${candidate.name}`);
          return {
            encoder: candidate.id,
            isHardware: true,
            name: candidate.name,
            tested: true,
          };
        } catch (testErr: any) {
          logger.warn(`[HWACCEL] Hardware encoder candidate ${candidate.id} detected in ffmpeg but initialization failed: ${testErr.message}. Trying next candidate.`);
        }
      }
    }

    logger.info('[HWACCEL] No operational hardware encoder available or preferred. Using high-performance libx264.');
    return {
      encoder: 'libx264',
      isHardware: false,
      name: 'libx264 (Software)',
      tested: true,
    };
  }

  /**
   * Generates optimized FFmpeg video encoding arguments based on the active encoder.
   */
  static getVideoEncoderArgs(
    encoderCap: EncoderCapabilities,
    rendition: RenditionConfig,
    gopSize: number = 48,
    presetOverride?: string
  ): string {
    const { encoder } = encoderCap;
    const preset = presetOverride || config.transcoding.preset || 'veryfast';

    switch (encoder) {
      case 'h264_nvenc':
        return [
          `-c:v h264_nvenc`,
          `-preset p4`,
          `-profile:v high`,
          `-level 4.1`,
          `-b:v ${rendition.bitrateKbps}k`,
          `-maxrate ${Math.round(rendition.bitrateKbps * 1.15)}k`,
          `-bufsize ${Math.round(rendition.bitrateKbps * 2)}k`,
          `-g ${gopSize}`,
          `-keyint_min ${gopSize}`,
          `-sc_threshold 0`,
          `-pix_fmt yuv420p`,
        ].join(' ');

      case 'h264_videotoolbox':
        return [
          `-c:v h264_videotoolbox`,
          `-profile:v high`,
          `-level 4.1`,
          `-b:v ${rendition.bitrateKbps}k`,
          `-maxrate ${Math.round(rendition.bitrateKbps * 1.15)}k`,
          `-bufsize ${Math.round(rendition.bitrateKbps * 2)}k`,
          `-g ${gopSize}`,
          `-keyint_min ${gopSize}`,
          `-sc_threshold 0`,
          `-pix_fmt yuv420p`,
        ].join(' ');

      case 'h264_qsv':
        return [
          `-c:v h264_qsv`,
          `-profile:v high`,
          `-level 4.1`,
          `-preset ${preset}`,
          `-b:v ${rendition.bitrateKbps}k`,
          `-maxrate ${Math.round(rendition.bitrateKbps * 1.15)}k`,
          `-bufsize ${Math.round(rendition.bitrateKbps * 2)}k`,
          `-g ${gopSize}`,
          `-keyint_min ${gopSize}`,
          `-sc_threshold 0`,
          `-pix_fmt yuv420p`,
        ].join(' ');

      case 'h264_amf':
      case 'h264_vaapi':
        return [
          `-c:v ${encoder}`,
          `-b:v ${rendition.bitrateKbps}k`,
          `-maxrate ${Math.round(rendition.bitrateKbps * 1.15)}k`,
          `-bufsize ${Math.round(rendition.bitrateKbps * 2)}k`,
          `-g ${gopSize}`,
          `-keyint_min ${gopSize}`,
          `-sc_threshold 0`,
          `-pix_fmt yuv420p`,
        ].join(' ');

      case 'libx264':
      default:
        return [
          `-c:v libx264`,
          `-profile:v high`,
          `-level 4.1`,
          `-preset ${preset}`,
          `-b:v ${rendition.bitrateKbps}k`,
          `-maxrate ${Math.round(rendition.bitrateKbps * 1.15)}k`,
          `-bufsize ${Math.round(rendition.bitrateKbps * 2)}k`,
          `-g ${gopSize}`,
          `-keyint_min ${gopSize}`,
          `-sc_threshold 0`,
          `-flags +cgop`,
          `-pix_fmt yuv420p`,
        ].join(' ');
    }
  }

  /**
   * Resets cached encoder (useful for tests or runtime configuration switches).
   */
  static resetCache() {
    this.cachedEncoder = null;
    this.detectionPromise = null;
  }
}

