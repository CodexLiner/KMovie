# Technical & Domain Glossary: KMovie OTT Backend

## 1. Streaming & Video Terminology
- **ABR (Adaptive Bitrate Streaming)**: A video delivery technique where the video player dynamically switches between different resolution and bitrate renditions depending on the viewer's network bandwidth and CPU capabilities.
- **HLS (HTTP Live Streaming)**: An adaptive bitrate HTTP-based media streaming communications protocol developed by Apple. It breaks streams into a sequence of small HTTP-based file downloads (`.ts` or fMP4).
- **Master Playlist (`master.m3u8`)**: The root HLS playlist specifying available variant streams (resolutions, bitrates, codecs) and audio/subtitle tracks.
- **Variant Playlist (`index.m3u8`)**: A playlist containing the direct sequential URLs and durations of media segments for a single resolution.
- **Media Segment (`.ts` / `.m4s`)**: A short chunk of media (typically 2 to 6 seconds) containing synchronized video and audio frames.
- **GOP (Group of Pictures)**: A collection of consecutive frames in a digital video stream, starting with an IDR/keyframe (I-frame). Consistent GOP size across renditions is mandatory for smooth ABR switching.
- **AES-128 Envelope Encryption**: Encryption of individual video segments using the Advanced Encryption Standard with a 128-bit key in CBC mode with an Initialization Vector (IV).
- **DRM (Digital Rights Management)**: Hardware-backed content protection systems (Google Widevine, Apple FairPlay, Microsoft PlayReady) providing hardware-level secure media pipelines and CDM (Content Decryption Module) protection.

---

## 2. Architecture & Backend Terminology
- **Zero-Trust Storage**: An architectural paradigm where internal storage buckets and file systems are completely isolated and never directly exposed to client applications.
- **Chunked Multipart Upload**: Uploading large multi-gigabyte media files by dividing them into independent, numbered byte chunks, enabling parallel transmission and fault-tolerant resumption.
- **Argon2id**: The password-hashing function winner of the Password Hashing Competition (PHC), optimized to resist GPU/ASIC cracking and side-channel attacks.
- **RBAC (Role-Based Access Control)**: Restricting system access based on the roles assigned to authenticated administrators and users.
- **Audit Trail**: An immutable, chronological record of system security events, mutations, and user activities.
- **Playback Session**: A stateful server-tracked entity representing an authorized active viewing stream, enforcing concurrency limits, device verification, and progress synchronization.
- **Heartbeat**: A periodic ping sent by the video player back to the server to prove active playback, update watch history, and keep the session alive.
- **TMDB (The Movie Database)**: A popular community-built movie and TV database providing REST APIs for rich metadata and artwork ingestion.

