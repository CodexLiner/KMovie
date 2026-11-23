import { ResolutionLabel } from '../../core/enums';

export interface RenditionProfile {
  label: ResolutionLabel;
  width: number;
  height: number;
  bitrateKbps: number;
  audioBitrateKbps: number;
  priority: number; // Lower number = higher priority for progressive availability
}

export const ALL_RENDITION_PROFILES: RenditionProfile[] = [
  { label: ResolutionLabel.RES_360P, width: 640, height: 360, bitrateKbps: 800, audioBitrateKbps: 64, priority: 1 },
  { label: ResolutionLabel.RES_480P, width: 854, height: 480, bitrateKbps: 1400, audioBitrateKbps: 96, priority: 2 },
  { label: ResolutionLabel.RES_720P, width: 1280, height: 720, bitrateKbps: 2800, audioBitrateKbps: 128, priority: 3 },
  { label: ResolutionLabel.RES_1080P, width: 1920, height: 1080, bitrateKbps: 5000, audioBitrateKbps: 192, priority: 4 },
];

export class RenditionProfileManager {
  /**
   * Filters rendition profiles to prevent upscaling beyond the source video resolution.
   * Ensures at least one rendition is always returned.
   */
  static getApplicableRenditions(
    sourceWidth: number,
    sourceHeight: number,
    allowUpscaling: boolean = false
  ): RenditionProfile[] {
    if (allowUpscaling || (!sourceWidth && !sourceHeight)) {
      return [...ALL_RENDITION_PROFILES];
    }

    const maxDim = Math.max(sourceWidth, sourceHeight);
    const minDim = Math.min(sourceWidth, sourceHeight);

    // Filter renditions where neither width nor height exceeds source with 5% tolerance for rounding
    const eligible = ALL_RENDITION_PROFILES.filter((p) => {
      const pMax = Math.max(p.width, p.height);
      const pMin = Math.min(p.width, p.height);
      return pMin <= minDim * 1.05 || pMax <= maxDim * 1.05;
    });

    if (eligible.length === 0) {
      // If source is very small (e.g. 320x240), retain the lowest profile (360p)
      return [ALL_RENDITION_PROFILES[0]];
    }

    return eligible;
  }

  /**
   * Identifies the primary playback rendition for progressive availability (Stage 1).
   * Typically 720p if available, otherwise the highest eligible rendition in Stage 1.
   */
  static getPrimaryRendition(eligible: RenditionProfile[]): RenditionProfile {
    const p720 = eligible.find((r) => r.label === ResolutionLabel.RES_720P);
    if (p720) return p720;

    const p480 = eligible.find((r) => r.label === ResolutionLabel.RES_480P);
    if (p480) return p480;

    return eligible[0];
  }
}

