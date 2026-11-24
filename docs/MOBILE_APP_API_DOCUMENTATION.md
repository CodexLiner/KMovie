# KMovie OTT Platform — Complete Mobile Application API Specification
## Netflix / Disney+ Hotstar-Style Content Discovery, Personalization & Playback

This document serves as the **single, comprehensive technical specification** for Android mobile engineers, frontend developers, and backend integrators building the KMovie mobile experience.

---

## Table of Contents

1. [Global Standards, Conventions & DTOs](#1-global-standards-conventions--dtos)
2. [Mobile Application Bootstrapping & Feature Flags (`/app/config`)](#2-mobile-application-bootstrapping--feature-flags)
3. [Unified Home Screen Feed (`/home`)](#3-unified-home-screen-feed)
4. [Composite Movie Details & Contextual Content (`/movies/:id`)](#4-composite-movie-details--contextual-content)
5. [Multi-Entity Search & Autocomplete (`/search`)](#5-multi-entity-search--autocomplete)
6. [Personalized Recommendations & Similarity Engine (`/recommendations`)](#6-personalized-recommendations--similarity-engine)
7. [Unified Content Discovery & Catalog Browsing (`/discover`)](#7-unified-content-discovery--catalog-browsing)
8. [People & Cross-Filmography (`/people/*`)](#8-people--cross-filmography)
9. [Continue Watching & Progress Heartbeat (`/users/me/continue-watching`, `/watch-progress`)](#9-continue-watching--progress-heartbeat)
10. [User Watchlist ("My List") (`/users/me/watchlist`)](#10-user-watchlist-my-list)
11. [Watch History Audit (`/users/me/watch-history`)](#11-watch-history-audit)
12. [Secure HLS Playback & DRM Key Protocol (`/playback/*`)](#12-secure-hls-playback--drm-key-protocol)
13. [Android ExoPlayer / Media3 Integration Recipe](#13-android-exoplayer--media3-integration-recipe)
14. [Postman Collection Integration](#14-postman-collection-integration)
15. [Real TMDB Catalog Seeding & Developer Scripts](#15-real-tmdb-catalog-seeding--developer-scripts)

---

## 1. Global Standards, Conventions & DTOs

### Base URLs
- **Local Dev Server**: `http://localhost:4000/api/v1`
- **Android Emulator**: `http://10.0.2.2:4000/api/v1`
- **Production Gateway**: `https://api.kmovie.com/api/v1`

### Authentication Model
- **Header**: `Authorization: Bearer <access_token>`
- **Optional Authentication**: Discovery endpoints (`/home`, `/movies/:id`, `/search`, `/discover/*`) accept optional credentials. Guests receive public catalog data; authenticated subscribers receive personalized states (`isInWatchlist`, `watchProgress`).
- **Required Authentication**: Playback sessions, Watchlist, Continue Watching, and Watch History require valid subscriber JWT tokens.

### Standard Response Envelope
```json
{
  "success": true,
  "data": { ... },
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 142,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  },
  "timestamp": "2026-11-24T00:00:00.000Z"
}
```

### Standard Error Response
```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Movie with ID '12ea94b3' was not found or is unpublished",
    "details": null
  },
  "timestamp": "2026-11-24T00:00:00.000Z"
}
```

### Universal `MovieCardDTO`
Returned across carousels, rails, search, and watchlist listings:
```typescript
export interface MovieCardDTO {
  id: string;
  title: string;
  originalTitle: string | null;
  overview: string | null;
  posterUrl: string | null;          // e.g. /api/v1/storage/asset/<asset_id>
  backdropUrl: string | null;        // e.g. /api/v1/storage/asset/<asset_id>
  releaseDate: string | null;        // YYYY-MM-DD
  releaseYear: number | null;
  runtime: number | null;            // Minutes
  genres: string[];
  language: string;
  ageRating: string;
  director: string | null;
  rating: number;                    // 0.0 - 10.0
  isPremium: boolean;
  isFeatured: boolean;
  isInWatchlist: boolean;
  isContinueWatching: boolean;
  watchProgress: {
    positionSeconds: number;
    totalDurationSeconds: number;
    progressPercentage: number;
  } | null;
  playbackAvailable: boolean;
  recommendationReason?: string;
}
```

---

## 2. Mobile Application Bootstrapping & Feature Flags

Used during app launch (splash screen) to verify version compatibility, fetch feature flags, buffer configs, and warm up catalog caches.

- **Endpoint**: `GET /api/v1/app/config`
- **Auth**: Public

### Response
```json
{
  "success": true,
  "data": {
    "app": {
      "minSupportedVersion": "1.0.0",
      "latestVersion": "1.2.0",
      "forceUpdate": false,
      "updateMessage": "A new version of KMovie is available. Update now for the best experience.",
      "storeUrl": "market://details?id=com.kmovie.app"
    },
    "playback": {
      "supportedQualities": ["360p", "480p", "720p", "1080p"],
      "defaultQuality": "auto",
      "heartbeatIntervalSeconds": 15,
      "bufferConfig": {
        "minBufferMs": 15000,
        "maxBufferMs": 50000,
        "bufferForPlaybackMs": 2500,
        "bufferForPlaybackAfterRebufferMs": 5000
      }
    },
    "features": {
      "downloadsEnabled": true,
      "pipEnabled": true,
      "backgroundPlaybackEnabled": false,
      "subtitlesEnabled": true,
      "offlineModeEnabled": true,
      "socialSharingEnabled": true
    },
    "localization": {
      "defaultLanguage": "en",
      "supportedLanguages": [
        { "code": "en", "name": "English" },
        { "code": "ko", "name": "Korean (한국어)" },
        { "code": "ja", "name": "Japanese (日本語)" },
        { "code": "es", "name": "Spanish (Español)" }
      ]
    },
    "contentCatalog": {
      "genres": [ { "id": 1, "name": "Action", "slug": "action" } ],
      "categories": [ { "id": 1, "name": "Blockbusters", "slug": "blockbusters" } ]
    },
    "maintenance": {
      "inMaintenance": false,
      "title": null,
      "message": null
    }
  }
}
```

---

## 3. Unified Home Screen Feed

Returns hero banners and dynamic, configurable content rails in a single request.

- **Endpoint**: `GET /api/v1/home`
- **Auth**: Optional

### Response Schema
```json
{
  "success": true,
  "data": {
    "hero": {
      "items": [
        {
          "movieId": "12ea94b3-c3c0-42d2-b1bf-3ced552a502f",
          "title": "Cosmic Odyssey: The Quantum Rift",
          "originalTitle": "Cosmic Odyssey",
          "description": "Explorers journey through a quantum rift to save humanity.",
          "posterUrl": "/api/v1/storage/asset/poster-01",
          "backdropUrl": "/api/v1/storage/asset/backdrop-01",
          "logoUrl": "/api/v1/storage/asset/logo-01",
          "releaseYear": 2025,
          "runtime": 152,
          "ageRating": "PG-13",
          "genres": ["Sci-Fi", "Adventure"],
          "rating": 8.9,
          "isPremium": false,
          "featuredLabel": "Exclusive Premiere",
          "trailer": {
            "id": "t-001",
            "title": "Official Trailer",
            "streamUrl": "/api/v1/storage/asset/trailer-01"
          },
          "primaryAction": { "type": "PLAY", "target": "12ea94b3-c3c0-42d2-b1bf-3ced552a502f" },
          "secondaryAction": { "type": "ADD_TO_WATCHLIST", "target": "12ea94b3-c3c0-42d2-b1bf-3ced552a502f" }
        }
      ]
    },
    "sections": [
      {
        "id": "continue_watching",
        "title": "Continue Watching",
        "type": "continue_watching",
        "displayOrder": 1,
        "items": [ ... ],
        "totalAvailable": 2,
        "hasMore": false,
        "destination": "/users/me/continue-watching"
      },
      {
        "id": "trending",
        "title": "Trending Now",
        "type": "movie_carousel",
        "displayOrder": 2,
        "items": [ ... ],
        "totalAvailable": 25,
        "hasMore": true,
        "destination": "/discover/trending"
      },
      {
        "id": "recently_added",
        "title": "Recently Added",
        "type": "movie_carousel",
        "displayOrder": 3,
        "items": [ ... ],
        "totalAvailable": 16,
        "hasMore": true,
        "destination": "/discover?type=latest"
      },
      {
        "id": "collections",
        "title": "Featured Collections & Franchises",
        "type": "collection_carousel",
        "displayOrder": 4,
        "items": [ ... ],
        "totalAvailable": 5,
        "hasMore": false,
        "destination": "/collections"
      },
      {
        "id": "popular",
        "title": "Popular Blockbusters",
        "type": "movie_carousel",
        "displayOrder": 5,
        "items": [ ... ],
        "totalAvailable": 20,
        "hasMore": true,
        "destination": "/discover/popular"
      },
      {
        "id": "recommended",
        "title": "Recommended For You",
        "type": "movie_carousel",
        "displayOrder": 6,
        "items": [ ... ],
        "totalAvailable": 20,
        "hasMore": true,
        "destination": "/recommendations"
      }
    ]
  }
}
```

### Section Pagination Endpoint
When the user clicks "See All" or scrolls horizontally to the end of a rail:
- **Endpoint**: `GET /api/v1/home/sections/:sectionId/items`
- **Query Params**: `page` (default: 1), `limit` (default: 20)
- **Auth**: Optional

---

## 4. Single-Call Composite Movie Details (BFF Pattern)

In production mobile OTT architectures (Netflix, Disney+, HBO Max), loading a movie detail screen via multiple sequential network requests creates waterfall latency, layout thrashing, and unnecessary cellular radio churn.

KMovie provides a **single consolidated composite endpoint** that delivers 100% of the Movie Detail Screen in a single HTTP request ($< 50$ ms):

- **Primary Endpoint**: `GET /api/v1/movies/:movieId`
- **Optional Query Params**: `similarLimit` (default: 10)
- **Auth**: Optional (delivers anonymous catalog or enriched personalized `userState` if Bearer token present)

### Response Schema
```json
{
  "success": true,
  "data": {
    "movie": {
      "id": "12ea94b3-c3c0-42d2-b1bf-3ced552a502f",
      "title": "Cosmic Odyssey: The Quantum Rift",
      "overview": "A team of explorers travel through a newly discovered quantum rift.",
      "releaseDate": "2025-07-20",
      "releaseYear": 2025,
      "runtime": 152,
      "originalLanguage": "en",
      "ageRating": "PG-13",
      "director": "Christopher Nolan",
      "writers": ["Christopher Nolan"],
      "rating": 8.9,
      "viewCount": 12500,
      "isFeatured": true,
      "isPremium": false,
      "genres": [{ "id": 1, "name": "Sci-Fi", "slug": "sci-fi" }],
      "categories": [{ "id": 1, "name": "Blockbusters", "slug": "blockbusters" }],
      "contentLabels": ["4K Ultra HD", "5.1 Audio", "HDR10"]
    },
    "images": {
      "posterUrl": "/api/v1/storage/asset/poster-01",
      "backdropUrl": "/api/v1/storage/asset/backdrop-01",
      "logoUrl": "/api/v1/storage/asset/logo-01"
    },
    "cast": [
      {
        "id": "c-001",
        "name": "Matthew McConaughey",
        "characterName": "Cooper",
        "profileUrl": "/api/v1/storage/asset/actor-01",
        "castOrder": 0
      }
    ],
    "media": {
      "playbackAvailable": true,
      "streamingQualities": ["1080p", "720p", "480p", "360p"],
      "audioLanguages": [
        { "code": "en", "label": "English (Original)", "codec": "aac", "channels": 6, "isDefault": true }
      ],
      "subtitleLanguages": [
        { "id": "sub-01", "code": "en", "label": "English [CC]", "isDefault": true }
      ],
      "trailers": [
        {
          "id": "tr-01",
          "title": "Official Theatrical Trailer",
          "durationSeconds": 145,
          "thumbnailUrl": "/api/v1/storage/asset/tr-01-thumb",
          "streamUrl": "/api/v1/storage/asset/tr-01.mp4",
          "isDefault": true
        }
      ],
      "requiresSubscription": false,
      "canPlay": true
    },
    "userState": {
      "isInWatchlist": true,
      "isCurrentlyWatching": true,
      "watchProgress": { "positionSeconds": 1500, "totalDurationSeconds": 9120, "progressPercentage": 16 },
      "isCompleted": false
    },
    "similar": [ ...MovieCardDTO ],
    "sections": [
      {
        "id": "more_like_this",
        "title": "More Like This",
        "recommendationType": "content_similarity",
        "reason": "Titles sharing similar genres, themes and creators",
        "items": [ ...MovieCardDTO ],
        "hasMore": true
      },
      {
        "id": "more_from_director",
        "title": "More from Christopher Nolan",
        "recommendationType": "director_filmography",
        "reason": "Other films directed by Christopher Nolan",
        "items": [ ...MovieCardDTO ],
        "hasMore": false
      }
    ]
  }
}
```

### Auxiliary / Overflow Endpoints
- `GET /api/v1/movies/:movieId/similar?limit=12&offset=10`: Optional horizontal pagination endpoint for when users scroll past the initial 10 similar titles.
- *(Note: Standalone cast filmographies are served cleanly by the unified person profile endpoint at `GET /api/v1/people/:id`).*

---

## 5. Multi-Entity Search & Autocomplete

### Full-Text Multi-Entity Search
- **Endpoint**: `GET /api/v1/search`
- **Query Params**:
  - `q` / `query`: Search term (matches titles, overview, cast, directors, genres)
  - `genre`, `language`, `releaseYear`, `minimumRating`, `isPremium`
  - `sortBy`: `relevance` (default), `rating`, `release_date`, `popularity`
  - `page`, `limit`
- **Note on Filters**: Filter facets (genres, year bounds, sorting options) are delivered directly inside `GET /api/v1/app/config` during app boot, eliminating extra network roundtrips when opening search. `GET /api/v1/search/filters` is also supported as an alias.

```json
{
  "success": true,
  "data": {
    "query": "Inception",
    "movies": { "items": [ ... ], "total": 1, "page": 1, "totalPages": 1 },
    "people": [ { "name": "Christopher Nolan", "movieCount": 3 } ],
    "collections": [ { "title": "Nolan Sci-Fi Anthology", "movieCount": 3 } ]
  }
}
```

### Instant Autocomplete Suggestions
- **Endpoint**: `GET /api/v1/search/suggestions?q={query}`
- Keystroke typeahead (100–300ms debounce) returning instant matches across titles, actors, directors, and genres within $< 25$ ms. Keeps keystroke bandwidth footprint under 1 KB.

---

## 6. Personalized Recommendations & Similarity Engine

### Scoring Formula
Candidate titles are evaluated using weighted multi-factor matching:

$$\text{Relevance} = 0.35 \cdot S_{\text{genre}} + 0.25 \cdot S_{\text{director}} + 0.20 \cdot S_{\text{cast}} + 0.10 \cdot S_{\text{year}} + 0.10 \cdot S_{\text{rating}}$$

- **Endpoint**: `GET /api/v1/recommendations`
- **Auth**: Optional
- Generates dynamic personalized carousels (`Top Picks For You`, `Because You Like Sci-Fi`, `Director Spotlight`).

---

## 7. Unified Content Discovery & Catalog Browsing

Instead of fragmenting discovery into 10+ disjointed endpoints, this unified industry-standard API merges discovery rails, genre catalog browsing, and editorial categories into a single composable interface modeled after TMDB, Netflix, and Disney+ Hotstar.

### Browsing Taxonomies Metadata
- **Endpoint**: `GET /api/v1/discover/taxonomies`
- Returns both genres and categories with active title counts for building mobile explore tabs and filter chips. (Also pre-bundled in `/app/config`).

### The Unified Composable Discovery Endpoint
- **Endpoint**: `GET /api/v1/discover`
- **Supported Query Parameters**:
  - `type` / `sort`: `trending` (default) | `popular` | `latest` | `top-rated` | `most-watched` | `hidden-gems`
  - `genre`: Genre slug or ID (e.g. `sci-fi`, `action`, `28`)
  - `category`: Category slug or ID (e.g. `blockbusters`, `originals`, `short-films`)
  - `language`: e.g. `en`, `ko`, `ja`
  - `year`: e.g. `2024`
  - `page`, `limit`: Standard pagination

```http
# 1. Platform Trending Rail
GET /api/v1/discover?type=trending&page=1&limit=20

# 2. Browse Sci-Fi Movies
GET /api/v1/discover?genre=sci-fi&page=1&limit=20

# 3. Browse Blockbusters Category
GET /api/v1/discover?category=blockbusters&page=1&limit=20

# 4. Composable Filter & Sort: Top Rated Sci-Fi Movies
GET /api/v1/discover?genre=sci-fi&type=top-rated&page=1&limit=20
```

*(Legacy aliases `GET /genres`, `GET /genres/:slug/movies`, `GET /categories`, `GET /categories/:slug/movies`, and `/discover/*` sub-routes are maintained for 100% backward compatibility).*

---

## 8. People & Filmography

### Unified Person Profile & Filmography
- **Endpoint**: `GET /api/v1/people/:personId`
- Returns person biography, photo, and **both Acting and Directing credits in a single call**:
```json
{
  "success": true,
  "data": {
    "person": {
      "id": "person-uuid-or-name",
      "name": "Christopher Nolan",
      "profileUrl": "/api/v1/storage/asset/nolan.jpg",
      "totalActingCredits": 1,
      "totalDirectingCredits": 8
    },
    "acting": [ ...MovieCardDTO ],
    "directing": [ ...MovieCardDTO ]
  }
}
```
*(Legacy endpoints `GET /people/:personId/movies` and `GET /people/:personId/directed-movies` are retained as aliases).*

---

## 9. Continue Watching & Progress Heartbeat

### Continue Watching Rail
- **Endpoint**: `GET /api/v1/users/me/continue-watching`
- **Auth**: Required
- Displays movies watched $>10$s where progress $< 92\%$.

### Progress Heartbeat
- **Endpoint**: `POST /api/v1/users/me/watch-progress`
- **Auth**: Required
- **Payload**:
  ```json
  {
    "movieId": "12ea94b3-c3c0-42d2-b1bf-3ced552a502f",
    "positionSeconds": 1500,
    "durationSeconds": 9120,
    "completed": false
  }
  ```
- **Auto-Complete Rule**: When $\frac{\text{positionSeconds}}{\text{durationSeconds}} \ge 0.90$, `completed` is marked `true`, automatically removing the title from Continue Watching.

### Manual Dismissal
- **Endpoint**: `DELETE /api/v1/users/me/continue-watching/:movieId`
- **Auth**: Required

---

## 10. User Watchlist ("My List")

- `GET /api/v1/users/me/watchlist?sort=added_at_desc`: Paginated watchlist (`added_at_desc`, `release_date_desc`, `title_asc`, `rating_desc`).
- `GET /api/v1/users/me/watchlist/:movieId`: Returns `{ inWatchlist: boolean, addedAt: string | null }`.
- `POST /api/v1/users/me/watchlist/:movieId`: Idempotently adds movie to watchlist.
- `DELETE /api/v1/users/me/watchlist/:movieId`: Removes movie from watchlist.

---

## 11. Watch History Audit

- `GET /api/v1/users/me/watch-history?page=1&limit=20`: Complete viewing history audit with completion flags and timestamps.
- `GET /api/v1/users/me/watch-history/:movieId`: Returns watch state for a single movie.
- `DELETE /api/v1/users/me/watch-history/:movieId`: Removes single movie from viewing history.
- `DELETE /api/v1/users/me/watch-history`: Clears entire viewing history.

---

## 12. Secure HLS Playback & DRM Key Protocol

```mermaid
sequenceDiagram
    autonumber
    actor App as Android ExoPlayer
    participant API as Playback Gateway
    participant KMS as KMS / Vault
    participant CDN as Encrypted HLS CDN

    App->>API: POST /api/v1/playback/session (movieId, deviceId)
    API->>API: Verify Subscription & Concurrent Stream Cap
    API-->>App: { sessionToken, streamUrl: "/playback/stream/:token/master.m3u8" }

    App->>CDN: GET /api/v1/playback/stream/:token/master.m3u8
    CDN-->>App: Multi-Variant Adaptive Playlist (360p - 1080p)

    App->>CDN: GET /api/v1/playback/stream/:token/720p/index.m3u8
    CDN-->>App: Media Segments + #EXT-X-KEY:METHOD=AES-128,URI=".../key"

    App->>API: GET /api/v1/playback/stream/:token/key
    API->>KMS: Decrypt Content Key
    API-->>App: 16-byte AES-128 binary key

    loop Every 15-30s
        App->>API: POST /api/v1/playback/heartbeat (sessionToken, position)
        API-->>App: { status: "HEARTBEAT_ACK" }
    end

    App->>API: POST /api/v1/playback/stop (sessionToken)
    API-->>App: Session Terminated
```

### Endpoints
1. `POST /api/v1/playback/session`: Authorizes streaming, enforces stream concurrency, and returns `sessionToken` + `streamUrl`.
2. `POST /api/v1/playback/heartbeat`: Renews session lease (`{ sessionToken, currentPositionSeconds, durationDeltaSeconds }`).
3. `GET /api/v1/playback/stream/:token/master.m3u8`: Bandwidth-tagged adaptive HLS manifest.
4. `GET /api/v1/playback/stream/:token/key`: Time-delimited AES-128 key retrieval.
5. `POST /api/v1/playback/stop`: Releases concurrent stream slot upon player dismissal.

---

## 13. Android ExoPlayer / Media3 Integration Recipe

```kotlin
// 1. Authorize Playback
val sessionRequest = PlaybackSessionRequest(movieId = movie.id, deviceId = deviceId)
val session = apiService.createPlaybackSession(sessionRequest).data

// 2. Configure ExoPlayer with Authenticated Data Source
val httpDataSourceFactory = DefaultHttpDataSource.Factory()
    .setDefaultRequestProperties(mapOf("Authorization" to "Bearer $userToken"))

val hlsMediaSource = HlsMediaSource.Factory(httpDataSourceFactory)
    .setAllowChunklessPreparation(true)
    .createMediaSource(MediaItem.fromUri("http://10.0.2.2:4000${session.streamUrl}"))

exoPlayer.setMediaSource(hlsMediaSource)
exoPlayer.prepare()
exoPlayer.playWhenReady = true

// 3. Periodic Heartbeat (Every 15s)
val heartbeatRunnable = object : Runnable {
    override fun run() {
        apiService.sendHeartbeat(
            sessionToken = session.sessionToken,
            currentPositionSeconds = (exoPlayer.currentPosition / 1000).toInt()
        )
        handler.postDelayed(this, 15000)
    }
}
handler.postDelayed(heartbeatRunnable, 15000)
```

---

## 14. Postman Collection Integration

The complete suite is packaged in a single importable Postman collection file:
- **Location**: [`docs/KMovie_OTT_Postman_Collection.json`](file:///Users/gopalmeena/AndroidStudioProjects/kmovie/docs/KMovie_OTT_Postman_Collection.json)
- **Schema**: Postman Collection v2.1.0 (`_postman_id: c1f7b82e-9d22-4467-91f8-958866184511`)
- **Total Endpoints**: 47 pre-configured requests across 13 folders with automatic variable chaining (`{{baseUrl}}`, `{{userToken}}`, `{{movieId}}`, `{{sessionToken}}`, `{{keyId}}`).

### Collection Folder Directory

| # | Folder Name | Requests Included |
| :--- | :--- | :--- |
| **1** | `🎬 1. Complete User Playback Flow (Run In Order)` | Viewer Login ➔ Browse Catalog ➔ Start Session ➔ Master Playlist ➔ 1080p Manifest ➔ **Fetch AES-128 DRM Key** ➔ Heartbeat ➔ Continue Watching ➔ Stop Session |
| **2** | `👑 2. Administrator Operations` | Admin Login ➔ TMDB Search ➔ Import TMDB Movie ➔ Publish Movie ➔ Platform Analytics ➔ Audit Trail Logs |
| **3** | `📱 3. Mobile App Bootstrap & Config` | App Versioning, CDN Hosts, Supported Qualities, Feature Flags, and **Pre-bundled Filter Facets** |
| **4** | `🏠 4. Home Screen APIs` | Unified Home Screen Feed + Dynamic Section Pagination (Trending, Popular...) |
| **5** | `🎬 5. Movie Details & Contextual Content` | Composite Movie Details, Similar Movies, Preview Trailers, and Cast Movies |
| **6** | `🔍 6. Multi-Entity Search & Autocomplete` | Sub-50ms Keystroke Autocomplete (`/search/suggestions`) + Multi-Entity Search (`/search?q=...`) |
| **7** | `🌟 7. Unified Content Discovery & Catalog Browsing` | **Browsing Taxonomies** (`/discover/taxonomies`) + Composable Catalog Queries (by Genre, by Category, by Sort Metric) |
| **8** | `🎭 8. People & Filmography` | Unified Composite Profile (`/people/:id`) returning Person Metadata + Acting Credits + Directing Credits |
| **9** | `🤖 9. Algorithmic Recommendations` | Personalized Recommendations Feed with Hybrid Weighted Affinity Scoring |
| **10** | `⏯️ 10. Continue Watching & Progress` | Get Rail, Record Heartbeat, $\ge 90\%$ Auto-Completion, and Manual Rail Dismissal |
| **11** | `📌 11. Watchlist (My List)` | Paginated Watchlist, Status Check, Idempotent Add, and Remove |
| **12** | `📜 12. Watch History` | Complete Audit History, Single Title History, Remove Entry, and Clear All History |
| **13** | `📚 13. Curated Collections` | List Curated Collections, List Featured Collections, and Get Collection Movies |

---

### How to Import
1. In Postman, click **Import**.
2. Select or drag-and-drop [`docs/KMovie_OTT_Postman_Collection.json`](file:///Users/gopalmeena/AndroidStudioProjects/kmovie/docs/KMovie_OTT_Postman_Collection.json).
3. The collection will import with all 13 folders and environment variables pre-configured. Select the collection to immediately start executing calls against `http://localhost:4000/api/v1`.

---

## 15. Real TMDB Catalog Seeding & Developer Scripts

To test the mobile discovery and streaming experience with rich, authentic production data, a dedicated seeding script is provided that imports real movies from The Movie Database (TMDB).

### Running the Seed Script
From the project root or backend directory, execute:
```bash
# From workspace root
npm run backend:seed:tmdb

# Or from backend directory
cd backend && npm run seed:tmdb
```

### What Gets Populated
1. **18 Standard TMDB Genres**: Action, Adventure, Animation, Comedy, Crime, Documentary, Drama, Family, Fantasy, History, Horror, Music, Mystery, Romance, Science Fiction, Thriller, War, Western.
2. **6 Editorial Categories**:
   - `blockbusters` (Blockbusters)
   - `critically-acclaimed` (Critically Acclaimed)
   - `originals` (KMovie Originals)
   - `family-favorites` (Family Favorites)
   - `mind-bending-thrillers` (Mind Benders)
   - `sci-fi-epics` (Sci-Fi Epics)
3. **4 Curated Thematic Collections**:
   - `christopher-nolan-universe` (*Inception, Interstellar, The Dark Knight, Oppenheimer, Memento*)
   - `marvel-avengers-saga` (*Avengers: Endgame, Infinity War, The Avengers*)
   - `sci-fi-masterpieces` (*Interstellar, Inception, The Matrix, Dune, Dune: Part Two*)
   - `oscar-best-picture-global-cinema` (*Parasite, The Shawshank Redemption, Pulp Fiction, Oppenheimer, Spirited Away*)
4. **16 Real TMDB Blockbuster Titles**:
   - Full titles, original titles, directors, synopsis, release dates, runtime, and ratings.
   - High-resolution TMDB posters and backdrops linked via `movie_assets`.
   - Complete cast filmographies with character names and portrait links.
   - Set to `LIVE` status with 4 playable adaptive HLS renditions (360p, 480p, 720p, 1080p) and theatrical trailers.


