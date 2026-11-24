-- Migration 006: Optimize Home Feed Sections & Display Order
-- Industry-Standard OTT Hierarchy (Netflix, Disney+, Prime Video):
-- 1. Continue Watching (Immediate playback resumption)
-- 2. Trending Now (Urgent social proof / viral titles)
-- 3. Recently Added (New arrivals - critical for subscriber retention)
-- 4. Featured Collections & Franchises (Curated cinematic universes)
-- 5. Popular Blockbusters (High-budget crowd-pleasers)
-- 6. Recommended For You (Personalized hybrid recommendation engine)
-- 7. Top Rated Masterpieces (Critics choice / 8.0+ rating)
-- 8. Action & Adventure (High-octane genre rail)
-- 9. Sci-Fi Epics (Deep space & mind-bending wonders)
-- 10. Psychological Thrillers (Suspense & mystery)
-- 11. Acclaimed Dramas (Emotional storytelling)
-- 12. Hidden Gems & Cult Classics (Lesser-known high-affinity titles)
-- 13. Most Watched All-Time (Evergreen stream leaders)

-- Ensure sci_fi section exists
INSERT INTO home_sections (id, title, section_type, display_order, is_active, query_type, query_param)
VALUES ('sci_fi', 'Sci-Fi Epics', 'movie_carousel', 9, TRUE, 'genre', 'science-fiction')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active,
  query_type = EXCLUDED.query_type,
  query_param = EXCLUDED.query_param;

-- Optimize display orders and polish titles
UPDATE home_sections SET display_order = 1, is_active = TRUE, title = 'Continue Watching' WHERE id = 'continue_watching';
UPDATE home_sections SET display_order = 2, is_active = TRUE, title = 'Trending Now' WHERE id = 'trending';
UPDATE home_sections SET display_order = 3, is_active = TRUE, title = 'Recently Added' WHERE id = 'recently_added';
UPDATE home_sections SET display_order = 4, is_active = TRUE, title = 'Featured Collections & Franchises' WHERE id = 'collections';
UPDATE home_sections SET display_order = 5, is_active = TRUE, title = 'Popular Blockbusters' WHERE id = 'popular';
UPDATE home_sections SET display_order = 6, is_active = TRUE, title = 'Recommended For You' WHERE id = 'recommended';
UPDATE home_sections SET display_order = 7, is_active = TRUE, title = 'Top Rated Masterpieces' WHERE id = 'top_rated';
UPDATE home_sections SET display_order = 8, is_active = TRUE, title = 'Action & Adventure' WHERE id = 'action';
UPDATE home_sections SET display_order = 9, is_active = TRUE, title = 'Sci-Fi Epics' WHERE id = 'sci_fi';
UPDATE home_sections SET display_order = 10, is_active = TRUE, title = 'Psychological Thrillers' WHERE id = 'thriller';
UPDATE home_sections SET display_order = 11, is_active = TRUE, title = 'Acclaimed Dramas' WHERE id = 'drama';
UPDATE home_sections SET display_order = 12, is_active = TRUE, title = 'Hidden Gems & Cult Classics' WHERE id = 'hidden_gems';
UPDATE home_sections SET display_order = 13, is_active = TRUE, title = 'Most Watched All-Time' WHERE id = 'most_watched';

-- Deactivate redundant or sparse rails
UPDATE home_sections SET is_active = FALSE WHERE id IN ('latest', 'comedy', 'favorite_genres', 'premium', 'free');

