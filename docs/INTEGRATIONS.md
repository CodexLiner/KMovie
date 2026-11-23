# Integrations Specification: The Movie Database (TMDB)

## 1. TMDB API Integration Overview
The platform leverages **The Movie Database (TMDB) v3 API** as the primary external metadata source, allowing administrators to search and import rich movie metadata, credits, crew, and high-resolution artwork with one click.

---

## 2. Required Credentials & Security
- **API Key (v3)**: `TMDB_API_KEY` passed as query parameter `api_key=...`.
- **Read Access Token (v4)**: `TMDB_ACCESS_TOKEN` passed as HTTP header `Authorization: Bearer ...`.
- **Base URL**: `https://api.themoviedb.org/3`
- **Image CDN Base**: `https://image.tmdb.org/t/p/`
- **Resilience & Timeout Policy**: External HTTP requests to TMDB enforce a 2500ms socket timeout with an automatic circuit-breaking fallback to maintain sub-100ms API responsiveness and prevent third-party network outages from freezing backend threads.

---

## 3. Core Integration Workflows

### 3.1 Movie Search Flow
```mermaid
sequenceDiagram
    actor Admin as Admin Dashboard
    participant API as Backend TMDB Controller
    participant TMDB as TMDB API v3
    participant DB as Local Database

    Admin->>API: GET /api/v1/admin/tmdb/search?query=Interstellar
    API->>TMDB: GET /search/movie?api_key=***&query=Interstellar&page=1
    TMDB-->>API: 200 OK (List of TMDB movie summaries)
    API->>DB: Query existing movies matching external_ids
    API-->>Admin: Return enriched search results with 'alreadyImported: true/false'
```

### 3.2 Movie Import & Asset Ingestion Flow
```mermaid
sequenceDiagram
    actor Admin as Admin Dashboard
    participant API as Backend TMDB Controller
    participant TMDB as TMDB API v3
    participant Storage as Storage Manager
    participant DB as Local Database

    Admin->>API: POST /api/v1/admin/tmdb/import { tmdbId: 157336 }
    API->>DB: Check if external_id = 157336 exists
    alt Already Imported
        API-->>Admin: 409 Conflict: Movie already imported
    else New Movie
        API->>TMDB: GET /movie/157336?append_to_response=credits,keywords,release_dates
        TMDB-->>API: Complete movie JSON
        API->>Storage: Download poster & backdrop images from TMDB CDN and save to private storage
        API->>DB: In a transaction:
        API->>DB: 1. Upsert Genres
        API->>DB: 2. Insert Movie record (status = 'DRAFT')
        API->>DB: 3. Insert Cast & Director
        API->>DB: 4. Link Assets (Poster, Backdrop)
        API-->>Admin: 201 Created (Imported Movie Details)
    end
```

---

## 4. API Limitations & Attribution Requirements
1. **Rate Limiting**: TMDB enforces rate limits (approx 40 requests per 10 seconds). The integration includes an in-memory leaky bucket or token bucket rate limiter to prevent HTTP 429 errors.
2. **Attribution Requirements**: Per TMDB Terms of Use:
   - The platform uses the TMDB API but is not endorsed or certified by TMDB.
   - The Admin Dashboard and Android Application display the official TMDB logo in the "About" or "Source" dialog.

