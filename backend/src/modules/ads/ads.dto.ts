import { z } from 'zod';

export const UpdateAdsSettingsSchema = z.object({
  adsEnabled: z.boolean().optional(),
  hideForPremium: z.boolean().optional(),
  provider: z.enum(['GOOGLE_IMA_VAST', 'GOOGLE_IMA_VMAP']).optional(),
  vastAdTagUrl: z.string().url().or(z.literal('')).nullable().optional(),
  vmapAdTagUrl: z.string().url().or(z.literal('')).nullable().optional(),
  preRollEnabled: z.boolean().optional(),
  midRollEnabled: z.boolean().optional(),
  postRollEnabled: z.boolean().optional(),
  midRollIntervalSeconds: z.number().int().min(60).max(7200).optional(),
  skipOffsetSeconds: z.number().int().min(0).max(60).optional(),
});

export type UpdateAdsSettingsDto = z.infer<typeof UpdateAdsSettingsSchema>;

