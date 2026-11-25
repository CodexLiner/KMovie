import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Save,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Crown,
  Clock,
  Tv,
} from 'lucide-react';
import { ApiClient } from '../api/client';
import { Skeleton } from '../components/common/Skeleton';

const GOOGLE_TEST_VAST_URL =
  'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/single_preroll_skippable&sz=640x480&ciu_szs=300x250%2C728x90&gdfp_req=1&output=vast&unviewed_position_start=1&env=vp&impl=s&correlator=';

const GOOGLE_TEST_VMAP_URL =
  'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/vmap_ad_samples&sz=640x480&cust_params=sample_ar%3Dpremidpost&ciu_szs=300x250&gdfp_req=1&ad_rule=1&output=vmap&unviewed_position_start=1&env=vp&impl=s&cmsid=496&vid=short_onecue&correlator=';

interface AdsSettingsState {
  adsEnabled: boolean;
  hideForPremium: boolean;
  provider: 'GOOGLE_IMA_VAST' | 'GOOGLE_IMA_VMAP';
  vastAdTagUrl: string;
  vmapAdTagUrl: string;
  preRollEnabled: boolean;
  midRollEnabled: boolean;
  postRollEnabled: boolean;
  midRollIntervalSeconds: number;
  skipOffsetSeconds: number;
  updatedAt?: string;
}

export const AdsSettingsView: React.FC = () => {
  const [settings, setSettings] = useState<AdsSettingsState>({
    adsEnabled: false,
    hideForPremium: true,
    provider: 'GOOGLE_IMA_VMAP',
    vastAdTagUrl: '',
    vmapAdTagUrl: '',
    preRollEnabled: true,
    midRollEnabled: true,
    postRollEnabled: false,
    midRollIntervalSeconds: 600,
    skipOffsetSeconds: 5,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await ApiClient.getAdsSettings();
      if (data) {
        setSettings({
          adsEnabled: Boolean(data.adsEnabled),
          hideForPremium: Boolean(data.hideForPremium),
          provider: data.provider === 'GOOGLE_IMA_VAST' ? 'GOOGLE_IMA_VAST' : 'GOOGLE_IMA_VMAP',
          vastAdTagUrl: data.vastAdTagUrl || '',
          vmapAdTagUrl: data.vmapAdTagUrl || '',
          preRollEnabled: Boolean(data.preRollEnabled),
          midRollEnabled: Boolean(data.midRollEnabled),
          postRollEnabled: Boolean(data.postRollEnabled),
          midRollIntervalSeconds: Number(data.midRollIntervalSeconds ?? 600),
          skipOffsetSeconds: Number(data.skipOffsetSeconds ?? 5),
          updatedAt: data.updatedAt,
        });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to load ads settings' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const updated = await ApiClient.updateAdsSettings({
        adsEnabled: settings.adsEnabled,
        hideForPremium: settings.hideForPremium,
        provider: settings.provider,
        vastAdTagUrl: settings.vastAdTagUrl.trim() || null,
        vmapAdTagUrl: settings.vmapAdTagUrl.trim() || null,
        preRollEnabled: settings.preRollEnabled,
        midRollEnabled: settings.midRollEnabled,
        postRollEnabled: settings.postRollEnabled,
        midRollIntervalSeconds: Number(settings.midRollIntervalSeconds),
        skipOffsetSeconds: Number(settings.skipOffsetSeconds),
      });
      if (updated) {
        setSettings({
          adsEnabled: Boolean(updated.adsEnabled),
          hideForPremium: Boolean(updated.hideForPremium),
          provider: updated.provider === 'GOOGLE_IMA_VAST' ? 'GOOGLE_IMA_VAST' : 'GOOGLE_IMA_VMAP',
          vastAdTagUrl: updated.vastAdTagUrl || '',
          vmapAdTagUrl: updated.vmapAdTagUrl || '',
          preRollEnabled: Boolean(updated.preRollEnabled),
          midRollEnabled: Boolean(updated.midRollEnabled),
          postRollEnabled: Boolean(updated.postRollEnabled),
          midRollIntervalSeconds: Number(updated.midRollIntervalSeconds ?? 600),
          skipOffsetSeconds: Number(updated.skipOffsetSeconds ?? 5),
          updatedAt: updated.updatedAt,
        });
        setMessage({ type: 'success', text: 'Ads configuration saved and published to playback APIs.' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to save ads settings' });
    } finally {
      setSaving(false);
    }
  };

  const activeTagUrl =
    settings.provider === 'GOOGLE_IMA_VAST'
      ? settings.vastAdTagUrl
      : settings.vmapAdTagUrl || settings.vastAdTagUrl;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-3.5 w-96" />
          </div>
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-14 w-full rounded-lg" />
              <Skeleton className="h-14 w-full rounded-lg" />
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <Skeleton className="h-4 w-48" />
              <div className="grid grid-cols-2 gap-3">
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          </div>
          <div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-56 w-full rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-purple-600" />
            In-Video Ads & Monetization (Google IMA)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure VAST / VMAP video ad tags, frequency rules, and VIP ad-free bypass for ExoPlayer.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-xs font-medium ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Main Config */}
        <div className="lg:col-span-2 space-y-6">
          {/* Global Switches */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Tv className="w-4 h-4 text-slate-500" />
              Playback Ad Controls
            </h2>

            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
              <div>
                <div className="text-xs font-semibold text-slate-900">Enable In-Video Ads</div>
                <div className="text-[11px] text-slate-500">
                  Master kill switch. When enabled, `/playback/session` returns the active IMA ad tag URL.
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.adsEnabled}
                  onChange={(e) => setSettings({ ...settings, adsEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
              <div className="flex items-start gap-2.5">
                <Crown className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">Ad-Free for Premium Subscribers</div>
                  <div className="text-[11px] text-slate-500">
                    Automatically suppress `adTagUrl` when `user.is_premium` is true.
                  </div>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.hideForPremium}
                  onChange={(e) => setSettings({ ...settings, hideForPremium: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-10 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>
          </div>

          {/* Ad Tag URLs & Provider */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              Google IMA Tag Configuration
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Active Ad Protocol
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, provider: 'GOOGLE_IMA_VMAP' })}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    settings.provider === 'GOOGLE_IMA_VMAP'
                      ? 'border-purple-600 bg-purple-50/70 ring-1 ring-purple-600'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">VMAP Schedule (Recommended)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Supports Pre-roll, Mid-roll & Post-roll cues in one XML.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, provider: 'GOOGLE_IMA_VAST' })}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    settings.provider === 'GOOGLE_IMA_VAST'
                      ? 'border-purple-600 bg-purple-50/70 ring-1 ring-purple-600'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">VAST Tag (Pre-Roll Only)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Plays a single skippable/linear ad before the movie begins.
                  </div>
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">VMAP Ad Tag URL</label>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, vmapAdTagUrl: GOOGLE_TEST_VMAP_URL })}
                  className="text-[11px] font-semibold text-purple-600 hover:text-purple-700"
                >
                  Load Google Test VMAP
                </button>
              </div>
              <textarea
                rows={2}
                value={settings.vmapAdTagUrl}
                onChange={(e) => setSettings({ ...settings, vmapAdTagUrl: e.target.value })}
                placeholder="https://pubads.g.doubleclick.net/gampad/ads?output=vmap..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">VAST Ad Tag URL</label>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, vastAdTagUrl: GOOGLE_TEST_VAST_URL })}
                  className="text-[11px] font-semibold text-purple-600 hover:text-purple-700"
                >
                  Load Google Test VAST
                </button>
              </div>
              <textarea
                rows={2}
                value={settings.vastAdTagUrl}
                onChange={(e) => setSettings({ ...settings, vastAdTagUrl: e.target.value })}
                placeholder="https://pubads.g.doubleclick.net/gampad/ads?output=vast..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:border-purple-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Placement & Timing */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              Break Positions & Timing Rules
            </h2>

            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'preRollEnabled', label: 'Pre-Roll (00:00)' },
                { key: 'midRollEnabled', label: 'Mid-Roll Breaks' },
                { key: 'postRollEnabled', label: 'Post-Roll (End)' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 bg-slate-50/50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={(settings as any)[item.key]}
                    onChange={(e) =>
                      setSettings({ ...settings, [item.key]: e.target.checked })
                    }
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span className="text-xs font-medium text-slate-800">{item.label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mid-Roll Interval (seconds)
                </label>
                <input
                  type="number"
                  min={60}
                  max={7200}
                  value={settings.midRollIntervalSeconds}
                  onChange={(e) =>
                    setSettings({ ...settings, midRollIntervalSeconds: Number(e.target.value) || 600 })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-purple-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">Default: 600s (every 10 minutes)</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Skip Offset Hint (seconds)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={settings.skipOffsetSeconds}
                  onChange={(e) =>
                    setSettings({ ...settings, skipOffsetSeconds: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-purple-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">Default: 5s before Skip Ad appears</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live API Payload Preview */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-slate-100 rounded-xl p-5 space-y-3 border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
                Live Playback API Preview
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  settings.adsEnabled && activeTagUrl
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {settings.adsEnabled && activeTagUrl ? 'ADS ACTIVE' : 'ADS OFF'}
              </span>
            </div>

            <p className="text-[11px] text-slate-400">
              Payload returned by <code className="text-purple-300">POST /api/v1/playback/session</code> for a{' '}
              <strong className="text-white">Free User</strong>:
            </p>

            {!settings.adsEnabled && (
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-[11px] text-amber-300">
                <strong>Ads are currently OFF.</strong> Turn on <em>"Enable In-Video Ads"</em> and click Save to start serving{' '}
                <code className="text-amber-200">adTagUrl</code> in API responses.
              </div>
            )}

            <pre className="bg-slate-950 rounded-lg p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">
{JSON.stringify(
  {
    adTagUrl: settings.adsEnabled && activeTagUrl ? activeTagUrl : null,
    adConfig: {
      enabled: settings.adsEnabled && Boolean(activeTagUrl),
      provider: settings.provider,
      preRollEnabled: settings.preRollEnabled,
      midRollEnabled: settings.midRollEnabled,
      postRollEnabled: settings.postRollEnabled,
      midRollIntervalSeconds: settings.midRollIntervalSeconds,
      skipOffsetSeconds: settings.skipOffsetSeconds,
    },
  },
  null,
  2
)}
            </pre>

            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 space-y-1.5">
              <div>
                <strong className="text-slate-200">Saved Active Tag:</strong>{' '}
                <span className="text-slate-300 break-all font-mono text-[10px]">
                  {activeTagUrl || 'None configured'}
                </span>
              </div>
              <div>
                <strong className="text-slate-200">Premium Users:</strong>{' '}
                {settings.hideForPremium ? (
                  <span className="text-emerald-400">
                    Ad-free (returns <code>adTagUrl: null</code> for <code>is_premium=true</code> accounts; turn off <em>Ad-Free for Premium</em> to test ads with VIP accounts)
                  </span>
                ) : (
                  <span className="text-amber-400">Will also see ads (testing mode)</span>
                )}
              </div>
              {settings.updatedAt && (
                <div>
                  <strong className="text-slate-200">Last Updated:</strong>{' '}
                  {new Date(settings.updatedAt).toLocaleString()}
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

