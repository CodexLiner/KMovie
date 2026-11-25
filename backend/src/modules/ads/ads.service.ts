import { Database } from '../../database/pool';
import { AuditService } from '../audit/audit.service';
import { UpdateAdsSettingsDto } from './ads.dto';

export interface AdsSettingsDTO {
  adsEnabled: boolean;
  hideForPremium: boolean;
  provider: 'GOOGLE_IMA_VAST' | 'GOOGLE_IMA_VMAP';
  vastAdTagUrl: string | null;
  vmapAdTagUrl: string | null;
  preRollEnabled: boolean;
  midRollEnabled: boolean;
  postRollEnabled: boolean;
  midRollIntervalSeconds: number;
  skipOffsetSeconds: number;
  updatedAt: string;
}

export interface PlaybackAdConfigDTO {
  enabled: boolean;
  provider: 'GOOGLE_IMA_VAST' | 'GOOGLE_IMA_VMAP';
  adTagUrl: string | null;
  preRollEnabled: boolean;
  midRollEnabled: boolean;
  postRollEnabled: boolean;
  midRollIntervalSeconds: number;
  skipOffsetSeconds: number;
}

export class AdsService {
  private static mapRow(row: any): AdsSettingsDTO {
    return {
      adsEnabled: Boolean(row.ads_enabled),
      hideForPremium: Boolean(row.hide_for_premium),
      provider: row.provider === 'GOOGLE_IMA_VAST' ? 'GOOGLE_IMA_VAST' : 'GOOGLE_IMA_VMAP',
      vastAdTagUrl: row.vast_ad_tag_url || null,
      vmapAdTagUrl: row.vmap_ad_tag_url || null,
      preRollEnabled: Boolean(row.pre_roll_enabled),
      midRollEnabled: Boolean(row.mid_roll_enabled),
      postRollEnabled: Boolean(row.post_roll_enabled),
      midRollIntervalSeconds: Number(row.mid_roll_interval_seconds ?? 600),
      skipOffsetSeconds: Number(row.skip_offset_seconds ?? 5),
      updatedAt: row.updated_at,
    };
  }

  /**
   * Fetches the global ads settings singleton. Falls back to safe defaults if table is empty.
   */
  static async getSettings(): Promise<AdsSettingsDTO> {
    const res = await Database.query(`SELECT * FROM ads_settings WHERE id = 1`);
    if (res.rowCount && res.rowCount > 0) {
      return this.mapRow(res.rows[0]);
    }

    // Ensure singleton row exists
    const inserted = await Database.query(
      `INSERT INTO ads_settings (id) VALUES (1) ON CONFLICT (id) DO UPDATE SET id = 1 RETURNING *`
    );
    return this.mapRow(inserted.rows[0]);
  }

  /**
   * Updates global ads settings from Admin Dashboard with full audit logging.
   */
  static async updateSettings(
    adminId: string,
    dto: UpdateAdsSettingsDto,
    ipAddress: string = '127.0.0.1'
  ): Promise<AdsSettingsDTO> {
    const current = await this.getSettings();

    const nextVast = dto.vastAdTagUrl === '' ? null : dto.vastAdTagUrl !== undefined ? dto.vastAdTagUrl : current.vastAdTagUrl;
    const nextVmap = dto.vmapAdTagUrl === '' ? null : dto.vmapAdTagUrl !== undefined ? dto.vmapAdTagUrl : current.vmapAdTagUrl;

    const updatedRes = await Database.query(
      `UPDATE ads_settings
       SET ads_enabled = $1,
           hide_for_premium = $2,
           provider = $3,
           vast_ad_tag_url = $4,
           vmap_ad_tag_url = $5,
           pre_roll_enabled = $6,
           mid_roll_enabled = $7,
           post_roll_enabled = $8,
           mid_roll_interval_seconds = $9,
           skip_offset_seconds = $10,
           updated_by = $11,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING *`,
      [
        dto.adsEnabled ?? current.adsEnabled,
        dto.hideForPremium ?? current.hideForPremium,
        dto.provider ?? current.provider,
        nextVast,
        nextVmap,
        dto.preRollEnabled ?? current.preRollEnabled,
        dto.midRollEnabled ?? current.midRollEnabled,
        dto.postRollEnabled ?? current.postRollEnabled,
        dto.midRollIntervalSeconds ?? current.midRollIntervalSeconds,
        dto.skipOffsetSeconds ?? current.skipOffsetSeconds,
        adminId,
      ]
    );

    const updated = this.mapRow(updatedRes.rows[0]);

    await AuditService.log({
      adminId,
      action: 'UPDATE_ADS_SETTINGS',
      entityType: 'ADS_SETTINGS',
      entityId: '1',
      ipAddress,
      payloadBefore: current,
      payloadAfter: updated,
    });

    return updated;
  }

  /**
   * Resolves the playback ad configuration for a specific user session.
   * Respects global kill switch and VIP/Premium ad-free bypass.
   */
  static async getPlaybackAdConfig(isPremiumUser: boolean): Promise<PlaybackAdConfigDTO> {
    const settings = await this.getSettings();

    const shouldShowAds =
      settings.adsEnabled && !(settings.hideForPremium && isPremiumUser);

    const activeTagUrl =
      settings.provider === 'GOOGLE_IMA_VAST'
        ? settings.vastAdTagUrl
        : settings.vmapAdTagUrl || settings.vastAdTagUrl;

    const effectiveEnabled = shouldShowAds && Boolean(activeTagUrl);

    return {
      enabled: effectiveEnabled,
      provider: settings.provider,
      adTagUrl: effectiveEnabled ? activeTagUrl : null,
      preRollEnabled: settings.preRollEnabled,
      midRollEnabled: settings.midRollEnabled,
      postRollEnabled: settings.postRollEnabled,
      midRollIntervalSeconds: settings.midRollIntervalSeconds,
      skipOffsetSeconds: settings.skipOffsetSeconds,
    };
  }
}
