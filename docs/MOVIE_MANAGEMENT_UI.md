# Movie Management Module: OTT Admin Dashboard Architecture & UI Specification

## 1. Executive Summary & Design System

The **Movie Management** module is the operational control plane for the KMovie Over-The-Top (OTT) platform. It provides administrators with complete governance over the entire movie lifecycle:
- Metadata ingestion & deduplication (TMDB / Manual)
- Multi-part resumable chunked video uploads
- Zero-downtime video master replacement with atomic activation
- Adaptive Bitrate (ABR) HLS transcoding & AES-128 envelope encryption
- Multi-lingual subtitle captioning (WebVTT / SRT) & alternate audio tracks
- Secure, token-authenticated admin video preview
- State machine publishing controls (DRAFT → READY → SCHEDULED / LIVE → UNPUBLISHED → ARCHIVED)
- Immutable administrative audit history & payload diffs

### Stripe-Inspired Visual Design System
The UI adheres strictly to a clean, minimal design system:
- **Theme**: Light theme with high-contrast, accessible typography.
- **Backgrounds**: Neutral surfaces (`#f8fafc`, `#ffffff`) with subtle hairline dividers (`border-slate-200`).
- **Data Presentation**: Table-first information density with horizontal scrolling and sticky headers.
- **Restrained Color Palette**:
  - Primary Action / Accent: Refined Purple (`#9333ea` / `#7e22ce`).
  - Status Indicators: Subtle semantic badges (Emerald for `LIVE`, Blue for `READY`, Amber for `PROCESSING`, Purple for `SCHEDULED`, Slate for `DRAFT`/`ARCHIVED`, Rose for `FAILED`).
  - Text: High-contrast Slate (`text-slate-900` for primary, `text-slate-500` for secondary metadata).
- **Component Consistency**: Unified drawers, modals, confirmation alerts, and contextual action menus. Avoids decorative cards, heavy gradients, and non-functional visual clutter.

---

## 2. Architecture & Component Hierarchy

```mermaid
flowchart TD
    App[App.tsx Dashboard Container] --> MoviesView[MoviesView.tsx Controller]
    
    MoviesView --> Table[MovieListingTable.tsx]
    Table --> Filters[Search & Multi-Filter Bar]
    Table --> BulkBar[Bulk Actions Bar]
    Table --> ContextMenu[Contextual Action Menu per Row]
    
    MoviesView --> Details[MovieDetailsView.tsx]
    Details --> Header[Movie Header & Quick Actions]
    Details --> Tab1[1. Overview Tab]
    Details --> Tab2[2. Metadata Tab]
    Details --> Tab3[3. Video & Media Tab]
    Details --> Tab4[4. Subtitles Tab]
    Details --> Tab5[5. Audio Tracks Tab]
    Details --> Tab6[6. Publishing State Machine Tab]
    Details --> Tab7[7. Activity History Tab]
    
    MoviesView --> EditDrawer[MovieEditDrawer.tsx Multi-Section Editor]
    MoviesView --> ReplaceModal[ReplaceVideoModal.tsx 10-Step Workflow]
    MoviesView --> PreviewModal[MoviePreviewModal.tsx Hls.js Player]
    MoviesView --> DiffModal[TMDBComparisonModal.tsx Diff & Overwrite]
```

---

## 3. Movie Listing Page (`MovieListingTable.tsx`)

### 3.1 Table Columns (13 Columns)
1. **Multi-Select Checkbox**: Header checkbox toggles all items on the current page; individual row checkboxes select items for bulk operations.
2. **Movie Poster**: 28x40px thumbnail preview with graceful fallback to generic film icon if image load fails.
3. **Movie Title & Metadata**: Primary title (clickable to open details view), director name, and TMDB external ID tag.
4. **Release Year**: Extracted 4-digit release year in monospace typography.
5. **Runtime**: Total duration in minutes (e.g. `148m`).
6. **Original Language**: 2-character ISO 639-1 code (e.g. `EN`, `FR`, `HI`).
7. **Genres**: Pill badges displaying top 2 genres.
8. **Top Video Quality**: Highest available transcoded variant label (e.g. `1080p`, `720p`, or `-` if pending).
9. **Video Transcode Status**: `Ready` (emerald), `Encoding` (amber pulsing), or `None`.
10. **Publication Status**: Badge displaying current state (`DRAFT`, `READY`, `PROCESSING`, `SCHEDULED`, `LIVE`, `UNPUBLISHED`, `ARCHIVED`, `FAILED`).
11. **Tier**: `PREMIUM` (purple border) vs `FREE` (slate neutral).
12. **Last Updated**: Date of last metadata or media mutation.
13. **Actions**: Quick-action icons (View Details, Play Preview) and a 3-dots contextual action menu.

### 3.2 Filtering, Searching & Sorting
- **Title & Director Search**: Real-time filtering matching substring on title and director.
- **TMDB External ID Search**: Numeric search filtering by TMDB ID.
- **Status Filter**: Dropdown with options (`ALL`, `LIVE`, `READY`, `PROCESSING`, `DRAFT`, `SCHEDULED`, `UNPUBLISHED`, `ARCHIVED`, `FAILED`).
- **Tier Filter**: Filter by `FREE` or `PREMIUM`.
- **Featured Filter**: Filter by `FEATURED` (promoted on Android Hero rail) or `STANDARD`.
- **Language Filter**: Dropdown filtering by ISO language code.
- **Sorting**: Multi-column sorting supporting `created_at`, `updated_at`, `title`, and `release_date` with `ASC` / `DESC` toggle.
- **Pagination**: Configurable page sizes (10, 15, 25, 50) with previous/next controls and total record count.

### 3.3 Bulk Actions & Exports
- **Bulk Action Bar**: Appears dynamically when $\ge 1$ movies are checked:
  - `Bulk Publish`: Validates preconditions (`READY` status) and activates movies.
  - `Bulk Unpublish`: Prompts for reason and revokes public stream access.
  - `Bulk Archive`: Transitions selected movies to archived state.
  - `Bulk Delete`: Requires explicit confirmation modal before purging records.
- **Exporting**:
  - **CSV Export**: Downloads `kmovie_catalog_YYYY-MM-DD.csv` containing all filtered rows.
  - **JSON Export**: Downloads formatted `kmovie_catalog_YYYY-MM-DD.json` for external integrations.

---

## 4. Movie Details Page (`MovieDetailsView.tsx`)

Every movie has a dedicated details page structured into a summary header and 7 tabbed workspaces:

### 4.1 Header Section
- Poster thumbnail & release year.
- Title and original title (if localized).
- Badges: Publication status, Transcode status, Tier, Featured status, TMDB ID.
- Primary actions:
  - `Edit Movie`: Opens the multi-section metadata editor.
  - `Preview`: Launches the secure admin HLS player.
  - `Replace Video`: Launches the zero-downtime video replacement workflow.
  - `Publish / Unpublish`: Quick state transition button based on current lifecycle.

### 4.2 Details Tabs
1. **Overview Tab**:
   - Synopsis & plot overview.
   - Assigned genre pills.
   - Lead cast cards (name, character role, ordering) and Director.
   - Technical summary: Runtime, language, classification, available renditions, creation date.
2. **Metadata Tab**:
   - Comprehensive metadata readouts.
   - **Refresh from TMDB Action**: Queries TMDB API for the movie's `external_id`, opening the side-by-side comparison modal (`TMDBComparisonModal.tsx`). Overwrite requires explicit administrator confirmation.
   - **Edit Manually Action**: Opens `MovieEditDrawer.tsx`.
3. **Video & Media Tab**:
   - **Master Video Asset**: Displays original filename, file size, dimensions ($W \times H$), video codec, audio codec, and upload date. Raw storage keys and bucket credentials remain hidden.
   - **ABR Renditions Table**: Lists all generated HLS variants (e.g. 1080p, 720p, 480p, 360p) with bitrates, frame sizes, and `#EXT-X-KEY` AES-128 encryption status.
   - **Actions**: Reprocess video, retry failed jobs, or launch video replacement.
4. **Subtitles Tab**:
   - Subtitles table: Language name, ISO code, label, default indicator.
   - **Upload Subtitle Action**: Modal allowing direct submission of WebVTT (`.vtt`) or SubRip (`.srt`) caption data, language code, and default flag.
   - **Row Actions**: Set as default subtitle, remove subtitle.
5. **Audio Tracks Tab**:
   - Audio tracks table: Language, track label, audio codec (AAC / AC-3), channels (Stereo 2.0 / 5.1 Surround), default indicator.
   - **Add Audio Track Action**: Modal for registering alternate dubs.
   - **Row Actions**: Set as default audio track, remove track.
6. **Publishing Tab**:
   - State Machine visual overview.
   - **Preconditions Checklist**:
     - $\checkmark$ Title & Metadata complete
     - $\checkmark$ At least one genre assigned
     - $\checkmark$ Master video transcoded & AES-128 renditions verified
   - State transition controls: `Publish Immediately`, `Schedule Future Release` (with date-time picker), `Unpublish Title` (with reason prompt), `Archive`, `Restore`.
7. **Activity History Tab**:
   - Real-time audit trail querying `/api/v1/auth/admin/audit-logs?entityType=MOVIE&entityId=:id`.
   - Displays action name (`MOVIE_CREATE`, `MOVIE_UPDATE`, `TMDB_IMPORT`, `VIDEO_REPLACEMENT_ACTIVATED`, `MOVIE_PUBLISH`, etc.), acting administrator, IP address, timestamp, and expandable JSON payload diffs.

---

## 5. Dedicated Movie Editor (`MovieEditDrawer.tsx`)

The editor is organized into focused, accessible sections rather than a single sprawling form:
1. **Basic Information**: Title (required), Original Title, Director, Plot Overview, Release Date, Runtime, Age Rating (G, PG, PG-13, R, NC-17, TV-MA), Original Language.
2. **Images**: Poster image URL & Backdrop image URL with aspect ratio guidance.
3. **Classification**: Interactive genre tags selector, Featured Title toggle (promotes to Hero rail), Premium Tier Only toggle (locks behind subscriber paywall).
4. **Cast and Crew**: Reorderable cast list. Administrators can add new actors, specify actor names, character roles, and delete individual cast members.
5. **External Metadata**: Read-only TMDB ID (protects deduplication integrity) and editable IMDb ID.

### Editing Behavior & Validation
- **Unsaved Changes Guard**: Prompts confirmation if the user attempts to close with unsaved edits.
- **Field-Specific Validation**: Highlights missing required fields with inline alerts.
- **Duplicate Prevention**: Disables the save button and shows a loading spinner during network requests.
- **Non-destructive**: Updating metadata does not trigger media transcoding.

---

## 6. Zero-Downtime Video Replacement Workflow (`ReplaceVideoModal.tsx`)

Replacing a video master is an enterprise workflow executed through a 10-step process:

```
[ Step 1: Open Replace Video Modal ]
                │
                ▼
[ Step 2: Display Current Active Video Specs ]
(Filename, duration, size, codec, resolution)
                │
                ▼
[ Step 3 & 4: Select Replacement File & Validate ]
(Drag-and-drop file selection, MIME type check, chunk sizing)
                │
                ▼
[ Step 5: Replacement Confirmation Modal ]
(Explicit notice: Current video remains 100% playable until new version is verified)
                │
                ▼
[ Step 6: Chunked Multipart Upload (5MB Chunks) ]
(Live progress bar, speed counter, part-by-part verification)
                │
                ▼
[ Step 7: Automatic Transcoding Trigger ]
(Master assembly -> SHA-256 verification -> FFmpeg worker queuing)
                │
                ▼
[ Step 8: Multi-Stage Processing Monitor ]
(Probing -> Transcoding 360p-1080p -> HLS Packaging -> AES-128 Encryption)
                │
                ▼
[ Step 9: Asset Validation Checkpoint ]
(Verifies master.m3u8 and rendition playlists exist on disk)
                │
                ▼
[ Step 10: Atomic Version Activation ]
(Switches video_file pointer, logs VIDEO_REPLACEMENT_ACTIVATED audit record)
```

### Replacement Invariants
- **Zero Playback Disruption**: If a movie is `LIVE`, its status is **never** downgraded to `UPLOADING` or `PROCESSING`.
- **Fail-Safe Fallback**: If transcoding the replacement fails, the processing job is marked `FAILED`, but the movie remains `LIVE` and playable on its previous video version.
- **Version History Table**: Retains previous video versions for auditing and potential rollback.

---

## 7. Secure Admin Video Preview (`MoviePreviewModal.tsx`)

- **Player Engine**: Implemented using `Hls.js` with HTML5 `<video>` fallback for native Safari playback.
- **Authentication**: Requests an ephemeral admin playback session via `POST /api/v1/playback/admin/preview-session`.
- **Unpublished Movie Preview**: Administrators can preview movies in `DRAFT`, `READY`, `SCHEDULED`, or `UNPUBLISHED` states without publishing them to subscribers.
- **Quality Selector**: Allows manual switching between auto-adaptive bitrate and specific renditions (1080p, 720p, 480p, 360p).
- **AES-128 Decryption**: Player securely fetches AES decryption keys from `/api/v1/playback/keys/:keyId?token=pst_adm_...` with `Cache-Control: no-store`.

---

## 8. API Dependencies & Backend Endpoints

| Method | Endpoint | Description | Auth Guard |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/movies/admin/list` | Filtered, sorted, paginated movie catalog | `SUPER_ADMIN`, `ADMIN`, `EDITOR`, `UPLOADER` |
| `GET` | `/api/v1/movies/admin/:id` | Full movie details with renditions, subtitles, video file | `SUPER_ADMIN`, `ADMIN`, `EDITOR`, `UPLOADER` |
| `POST` | `/api/v1/movies/admin` | Create movie record in `DRAFT` status | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `PUT` | `/api/v1/movies/admin/:id` | Update metadata, cast, genres | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `DELETE` | `/api/v1/movies/admin/:id` | Delete movie and cascade purge media assets | `SUPER_ADMIN`, `ADMIN` |
| `POST` | `/api/v1/movies/admin/:id/duplicate` | Clone movie metadata into a new `DRAFT` record | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `POST` | `/api/v1/movies/admin/bulk` | Bulk publish, unpublish, archive, delete | `SUPER_ADMIN`, `ADMIN` |
| `POST` | `/api/v1/movies/admin/:id/subtitles` | Upload WebVTT subtitle track | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `DELETE` | `/api/v1/movies/admin/:id/subtitles/:subId` | Remove subtitle track | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `PATCH` | `/api/v1/movies/admin/:id/subtitles/:subId/default` | Set subtitle track as default | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `POST` | `/api/v1/movies/admin/:id/audio` | Add alternate audio track | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `DELETE` | `/api/v1/movies/admin/:id/audio/:audioId` | Remove audio track | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `PATCH` | `/api/v1/movies/admin/:id/audio/:audioId/default` | Set audio track as default | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `POST` | `/api/v1/admin/movies/:id/publish` | Immediately publish movie to `LIVE` | `SUPER_ADMIN`, `ADMIN` |
| `POST` | `/api/v1/admin/movies/:id/schedule` | Schedule future publishing | `SUPER_ADMIN`, `ADMIN` |
| `POST` | `/api/v1/admin/movies/:id/unpublish` | Unpublish movie and revoke active streams | `SUPER_ADMIN`, `ADMIN` |
| `POST` | `/api/v1/admin/movies/:id/archive` | Transition movie to `ARCHIVED` | `SUPER_ADMIN`, `ADMIN` |
| `GET` | `/api/v1/admin/tmdb/compare/:movieId` | Side-by-side diff with incoming TMDB metadata | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `POST` | `/api/v1/admin/tmdb/refresh/:movieId` | Overwrite local metadata from TMDB | `SUPER_ADMIN`, `ADMIN`, `EDITOR` |
| `POST` | `/api/v1/playback/admin/preview-session` | Generate secure admin HLS preview session | `SUPER_ADMIN`, `ADMIN`, `EDITOR`, `UPLOADER` |
| `GET` | `/api/v1/auth/admin/audit-logs` | Filter audit records by `entityId` | `SUPER_ADMIN`, `ADMIN` |

---

## 9. Error Handling & Edge Cases

| Scenario | UI Behavior & Recovery |
| :--- | :--- |
| **Duplicate Movie Import** | TMDB search results display an `Already Imported` tag; import attempts return HTTP 409 with link to existing record. |
| **Missing Video Master** | Preview button is disabled with tooltip: *"Upload and transcode video before previewing"*; Publishing tab disables "Publish" button and marks checklist with red $\times$. |
| **Video Replacement Processing Failure** | Existing playable stream remains active; processing monitor shows failed stage with actionable error log; admin can click "Retry Processing" without re-uploading chunks. |
| **Unsaved Form Edits** | Browser and component display confirmation prompt before navigating away or closing drawer. |
| **Network Interruption during Chunked Upload** | Upload coordinator resumes from the last confirmed part number rather than restarting from chunk 1. |
| **Unpublishing with Active Playback Sessions** | Server immediately terminates active sessions in database; next heartbeat or key request returns HTTP 403 `Movie has been unpublished`. |

