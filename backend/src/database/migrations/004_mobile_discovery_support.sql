-- Migration 004: Mobile Discovery, Recommendations & Rich Content Support

DO $$ BEGIN
    ALTER TYPE asset_type_enum ADD VALUE IF NOT EXISTS 'TRAILER';
    ALTER TYPE asset_type_enum ADD VALUE IF NOT EXISTS 'LOGO';
EXCEPTION WHEN others THEN null; END $$;

-- Movie Schema Extensions
ALTER TABLE movies
    ADD COLUMN IF NOT EXISTS logo_asset_id UUID,
    ADD COLUMN IF NOT EXISTS keywords TEXT[] DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS view_count INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS rating NUMERIC(3, 1) DEFAULT 7.5;

-- Categories Support
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS movie_categories (
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (movie_id, category_id)
);

-- Home Screen Configurable Sections
CREATE TABLE IF NOT EXISTS home_sections (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    section_type VARCHAR(50) NOT NULL DEFAULT 'movie_carousel',
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    query_type VARCHAR(50) NOT NULL,
    query_param VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Trailers
CREATE TABLE IF NOT EXISTS trailers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movie_id UUID NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL DEFAULT 'Official Trailer',
    duration_seconds INT NOT NULL DEFAULT 120,
    storage_key VARCHAR(500),
    thumbnail_key VARCHAR(500),
    is_default BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_trailers_movie ON trailers(movie_id);

-- Performance Indexes for Discovery and Recommendations
CREATE INDEX IF NOT EXISTS idx_movies_director ON movies(director);
CREATE INDEX IF NOT EXISTS idx_movies_published_at ON movies(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_movies_created_at ON movies(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movies_is_featured ON movies(is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_movies_is_premium ON movies(is_premium);
CREATE INDEX IF NOT EXISTS idx_movies_rating ON movies(rating DESC);
CREATE INDEX IF NOT EXISTS idx_movies_view_count ON movies(view_count DESC);

-- Seed Default Home Screen Configurable Sections
INSERT INTO home_sections (id, title, section_type, display_order, is_active, query_type, query_param)
VALUES 
    ('continue_watching', 'Continue Watching', 'continue_watching', 1, TRUE, 'continue_watching', NULL),
    ('trending', 'Trending Now', 'movie_carousel', 2, TRUE, 'trending', NULL),
    ('recommended', 'Recommended For You', 'movie_carousel', 3, TRUE, 'recommended', NULL),
    ('popular', 'Popular Movies', 'movie_carousel', 4, TRUE, 'popular', NULL),
    ('latest', 'Latest Releases', 'movie_carousel', 5, TRUE, 'latest', NULL),
    ('top_rated', 'Top Rated Movies', 'movie_carousel', 6, TRUE, 'top_rated', NULL),
    ('most_watched', 'Most Watched Movies', 'movie_carousel', 7, TRUE, 'most_watched', NULL),
    ('action', 'Action Movies', 'movie_carousel', 8, TRUE, 'genre', 'action'),
    ('comedy', 'Comedy Movies', 'movie_carousel', 9, TRUE, 'genre', 'comedy'),
    ('thriller', 'Thriller Movies', 'movie_carousel', 10, TRUE, 'genre', 'thriller'),
    ('drama', 'Drama Movies', 'movie_carousel', 11, TRUE, 'genre', 'drama'),
    ('recently_added', 'Recently Added', 'movie_carousel', 12, TRUE, 'recently_added', NULL),
    ('hidden_gems', 'Hidden Gems', 'movie_carousel', 13, TRUE, 'hidden_gems', NULL),
    ('favorite_genres', 'More From Your Favorite Genres', 'movie_carousel', 14, TRUE, 'favorite_genres', NULL),
    ('premium', 'Premium Movies', 'movie_carousel', 15, TRUE, 'premium', NULL),
    ('free', 'Free Movies', 'movie_carousel', 16, TRUE, 'free', NULL),
    ('collections', 'Curated Collections', 'collection_carousel', 17, TRUE, 'collections', NULL)
ON CONFLICT (id) DO NOTHING;

-- Seed Default Categories
INSERT INTO categories (name, slug, description, display_order)
VALUES
    ('Originals', 'originals', 'Exclusive platform originals', 1),
    ('Blockbusters', 'blockbusters', 'Worldwide high-budget blockbusters', 2),
    ('Critically Acclaimed', 'critically-acclaimed', 'Award-winning cinema and high-rated classics', 3),
    ('Short Films', 'short-films', 'Captivating stories under 45 minutes', 4)
ON CONFLICT (slug) DO NOTHING;
