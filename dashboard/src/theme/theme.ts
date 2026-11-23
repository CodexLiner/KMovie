import { useState, useEffect } from 'react';
import { ApiClient } from '../api/client';

export interface SystemThemeConfig {
  platformName: string;
  shortName: string;
  tagline: string;
  version: string;
  logo: {
    type: string;
    name: string;
    accentColor: string;
  };
  theme: {
    mode: string;
    primary: string;
    primaryHover: string;
    background: string;
    surface: string;
    border: string;
    textPrimary: string;
    textSecondary: string;
  };
}

export const DEFAULT_THEME_CONFIG: SystemThemeConfig = {
  platformName: 'KMovie',
  shortName: 'KMovie Console',
  tagline: 'OTT Administration Plane',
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
};

// Global in-memory cache for system config
let cachedConfig: SystemThemeConfig = DEFAULT_THEME_CONFIG;
const listeners: Array<(cfg: SystemThemeConfig) => void> = [];

export function useSystemConfig() {
  const [config, setConfig] = useState<SystemThemeConfig>(cachedConfig);

  useEffect(() => {
    const handler = (newCfg: SystemThemeConfig) => setConfig(newCfg);
    listeners.push(handler);

    // Fetch if default
    ApiClient.getSystemConfig()
      .then((data) => {
        if (data) {
          cachedConfig = {
            ...DEFAULT_THEME_CONFIG,
            ...data,
            theme: {
              ...DEFAULT_THEME_CONFIG.theme,
              ...(data.theme || {}),
            },
          } as SystemThemeConfig;
          listeners.forEach((fn) => fn(cachedConfig));
        }
      })
      .catch((err) => {
        console.warn('Could not load backend system config, using defaults:', err.message);
      });

    return () => {
      const idx = listeners.indexOf(handler);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }, []);

  return config;
}

// Convert asset storage keys into local backend served URLs
export function getAssetUrl(keyOrUrl?: string | null): string {
  if (!keyOrUrl) return '';
  if (keyOrUrl.startsWith('http://') || keyOrUrl.startsWith('https://') || keyOrUrl.startsWith('data:')) {
    return keyOrUrl;
  }
  if (keyOrUrl.startsWith('/api/v1/storage/asset/')) {
    return keyOrUrl;
  }
  const clean = keyOrUrl.replace(/^\/+/, '');
  return `/api/v1/storage/asset/${clean}`;
}

// Consistent Stripe-inspired UI utility classes
export const ui = {
  // Layout
  page: 'min-h-screen bg-slate-50/50 text-slate-900',
  container: 'p-8 max-w-7xl mx-auto space-y-6',
  header: 'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200/80',
  title: 'text-xl font-semibold tracking-tight text-slate-900',
  subtitle: 'text-sm text-slate-500 mt-0.5',

  // Panels & Cards
  panel: 'bg-white border border-slate-200/80 rounded-xl shadow-xs overflow-hidden',
  card: 'bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs',
  metricCard: 'bg-white border border-slate-200/80 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-all',

  // Buttons
  btnPrimary:
    'inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium bg-purple-600 text-white hover:bg-purple-700 active:bg-purple-800 transition-colors shadow-xs disabled:opacity-50 disabled:pointer-events-none',
  btnSecondary:
    'inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 active:bg-slate-100 transition-colors disabled:opacity-50 shadow-xs disabled:pointer-events-none',
  btnDanger:
    'inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 active:bg-rose-100 transition-colors disabled:opacity-50 shadow-xs disabled:pointer-events-none',
  btnIcon:
    'p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors disabled:opacity-40',

  // Forms
  input:
    'w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors shadow-xs',
  select:
    'w-full pl-3 pr-8 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors shadow-2xs cursor-pointer',
  label: 'block text-xs font-medium text-slate-700 mb-1.5',
  hint: 'text-xs text-slate-500 mt-1',

  // Tables
  table: 'w-full text-left border-collapse text-sm',
  tableHead: 'bg-slate-50/75 border-b border-slate-200/80 text-xs font-semibold text-slate-500 uppercase tracking-wider',
  tableRow: 'border-b border-slate-100 hover:bg-slate-50/50 transition-colors',
  tableCell: 'px-4 py-3 text-slate-700 align-middle',

  // Modals & Drawers
  overlay: 'fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4',
  modal: 'bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg overflow-hidden',
  drawer: 'fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-white border-l border-slate-200 shadow-2xl flex flex-col',

  // Status Badges
  badge: (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'LIVE' || s === 'ACTIVE' || s === 'COMPLETED' || s === 'SUCCESS' || s === 'READY') {
      return 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60';
    }
    if (s === 'PROCESSING' || s === 'UPLOADING' || s === 'PENDING') {
      return 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/60';
    }
    if (s === 'DRAFT' || s === 'UNPUBLISHED' || s === 'SCHEDULED') {
      return 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200/60';
    }
    if (s === 'FAILED' || s === 'ERROR' || s === 'BLOCKED' || s === 'SUSPENDED') {
      return 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200/60';
    }
    if (s === 'ARCHIVED') {
      return 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200/60';
    }
    return 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200/60';
  },
};
