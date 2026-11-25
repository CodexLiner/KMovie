-- 007_ads_settings.sql
-- Singleton configuration table for Google IMA VAST / VMAP in-video ads

CREATE TABLE IF NOT EXISTS ads_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  ads_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  hide_for_premium BOOLEAN NOT NULL DEFAULT TRUE,
  provider VARCHAR(32) NOT NULL DEFAULT 'GOOGLE_IMA_VMAP',
  vast_ad_tag_url TEXT,
  vmap_ad_tag_url TEXT,
  pre_roll_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  mid_roll_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  post_roll_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  mid_roll_interval_seconds INTEGER NOT NULL DEFAULT 600,
  skip_offset_seconds INTEGER NOT NULL DEFAULT 5,
  updated_by UUID REFERENCES administrators(id) ON DELETE SET NULL,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO ads_settings (
  id,
  ads_enabled,
  hide_for_premium,
  provider,
  vast_ad_tag_url,
  vmap_ad_tag_url,
  pre_roll_enabled,
  mid_roll_enabled,
  post_roll_enabled,
  mid_roll_interval_seconds,
  skip_offset_seconds
) VALUES (
  1,
  FALSE,
  TRUE,
  'GOOGLE_IMA_VMAP',
  'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/single_preroll_skippable&sz=640x480&ciu_szs=300x250%2C728x90&gdfp_req=1&output=vast&unviewed_position_start=1&env=vp&impl=s&correlator=',
  'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/vmap_ad_samples&sz=640x480&cust_params=sample_ar%3Dpremidpost&ciu_szs=300x250&gdfp_req=1&ad_rule=1&output=vmap&unviewed_position_start=1&env=vp&impl=s&cmsid=496&vid=short_onecue&correlator=',
  TRUE,
  TRUE,
  FALSE,
  600,
  5
) ON CONFLICT (id) DO NOTHING;

