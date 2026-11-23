import { Router, Request, Response } from 'express';
import { ResponseUtil } from '../../core/response';

export const systemRouter = Router();

systemRouter.get('/config', (req: Request, res: Response) => {
  return ResponseUtil.success(res, {
    platformName: 'KMovie',
    shortName: 'KMovie Console',
    tagline: 'OTT Streaming Administration Plane',
    version: '1.0.0',
    logo: {
      type: 'icon',
      name: 'Film',
      accentColor: '#9333ea',
    },
    theme: {
      mode: 'light',
      primary: '#9333ea',
      primaryHover: '#7e22ce',
      background: '#f8fafc',
      surface: '#ffffff',
      border: '#e2e8f0',
      textPrimary: '#0f172a',
      textSecondary: '#64748b',
    },
    features: {
      hlsEncryption: 'AES-128',
      zeroTrustOrigin: true,
      concurrencyLimit: 2,
    },
  });
});

