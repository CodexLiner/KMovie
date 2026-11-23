# Playback Security & Digital Rights Management (DRM)

## 1. Playback Security Architecture
Protecting commercial video assets requires defense-in-depth across the entire delivery chain:

```
+-----------------------------------------------------------------------------+
|                               DEFENSE-IN-DEPTH                              |
|                                                                             |
|  1. Entitlement Verification (User subscription, status, geo-restriction)   |
|  2. Device Binding & Concurrency Limits (Max 2 concurrent streams per user) |
|  3. Ephemeral Playback Sessions (Short TTL, regular heartbeats)             |
|  4. In-Memory Key Delivery (AES-128 keys served only to active sessions)   |
|  5. Origin Obfuscation (No direct storage URLs or master MP4 endpoints)    |
|  6. Dynamic Manifest Rewriting with Tokenized Segment URLs                  |
+-----------------------------------------------------------------------------+
```

---

## 2. Playback Session Lifecycle

```mermaid
stateDiagram-v2
    [*] --> INITIALIZING : POST /playback/session
    INITIALIZING --> ACTIVE : Entitlement & Concurrency OK
    INITIALIZING --> REJECTED : Entitlement failed or Concurrency exceeded

    ACTIVE --> ACTIVE : Heartbeat received (every 30s)
    ACTIVE --> EXPIRED : Heartbeat missed (> 90s)
    ACTIVE --> TERMINATED : Client stops video (POST /playback/stop)
    ACTIVE --> REVOKED : Admin revocation or another device exceeds limit

    EXPIRED --> [*]
    TERMINATED --> [*]
    REVOKED --> [*]
```

### 2.1 Concurrency Enforcement
1. When a user requests a playback session for movie $M$ on device $D$:
   - Check all active playback sessions for that user where `last_heartbeat_at > NOW() - INTERVAL '90 seconds'`.
   - If active count $\ge$ `user.max_concurrent_streams` (default 2), check if the current device $D$ already owns one of the active sessions (in which case it's a resume/refresh).
   - If it is a new device and count is at the limit:
     - Policy A (Default): Terminate the oldest session and allow the new device.
     - Policy B (Strict): Return `409 Conflict: Concurrent stream limit reached`.
2. Every heartbeat updates `last_heartbeat_at`, current playback position, and increments watched seconds.

---

## 3. AES-128 Key Delivery Protocol
1. Each variant playlist references a key URL:
   `#EXT-X-KEY:METHOD=AES-128,URI="/api/v1/playback/keys/{keyId}?token={sessionToken}",IV=0x...`
2. When the media player (ExoPlayer on Android) requests the key:
   - Validate that `token` exists in database and has status `ACTIVE`.
   - Validate that the session has not timed out (`expires_at > NOW()`).
   - Validate client IP / user-agent against session record (prevents URL sharing across networks).
   - Lookup the rendition's encrypted key, decrypt it using the server's Master KMS key, and return the 16 bytes raw binary key.
   - Set HTTP response headers: `Content-Type: application/octet-stream`, `Cache-Control: no-store, private`.

---

## 4. Threat Model & Limitations Disclosure

> [!IMPORTANT]
> **Clear Statement on DRM Protection**:
> Ordinary AES-128 envelope encryption protects content against direct URL sharing, unauthorized downloads, and unauthenticated scrapers. However, **AES-128 is NOT equivalent to hardware-backed Digital Rights Management (DRM)** such as Google Widevine Modular (L1/L3), Apple FairPlay, or Microsoft PlayReady.
> In AES-128, the decrypted video frames and clear keys are accessible in application memory. For studio-grade 4K/UHD requirements, the architecture is designed to interface with Widevine CWIP license servers, replacing the `#EXT-X-KEY` envelope with Widevine `cenc` Content Protection headers.

