# Security Architecture & Threat Model

## 1. Security Architecture Principles
1. **Least Privilege**: Services, database users, and administrators have only the minimal permissions required for their roles.
2. **Defense in Depth**: Security controls operate at the network layer, API gateway, application controller, database, and storage origin.
3. **Zero Plaintext Secrets**: Passwords are hashed with Argon2id; API tokens and refresh tokens are hashed with SHA-256; internal encryption keys are stored encrypted using AES-256-GCM.

---

## 2. Threat Modeling & Mitigations

| Threat | Risk | Impact | Mitigation Strategy |
| :--- | :---: | :---: | :--- |
| **Direct Video Ripping / Download** | High | Critical | Segments are encrypted with AES-128; keys are served only over authenticated endpoints tied to active playback sessions; master MP4 URLs are never exposed. |
| **Credential Stuffing / Brute Force** | High | High | IP and account-based rate limiting (5 attempts/15min on login); Argon2id password hashing with custom salt and high memory cost. |
| **Token Hijacking & Session Replay** | Medium | High | Short access token TTL (15m); refresh token rotation; playback session bound to IP and User-Agent fingerprint. |
| **Cross-Site Scripting (XSS)** | High | High | Strict Content-Security-Policy; output escaping; HTTP-only, secure, SameSite cookies for tokens. |
| **SQL Injection (SQLi)** | High | Critical | Parameterized queries via Prisma / TypeORM / pg-promise; zero dynamic raw string query concatenation. |
| **Denial of Service (DoS)** | High | Medium | Global rate limiter (100 req/min/IP); Redis-based request throttling; strict file size limits on upload endpoints. |
| **Privilege Escalation** | High | Critical | Role-Based Access Control guards applied at controller route level; admin roles verified against database before every sensitive mutation. |
| **Storage Origin Exposure** | High | High | Object storage buckets (S3/GCS) configured with private ACLs; storage host names and bucket names are never returned in public JSON payloads. |

---

## 3. Secret Management & Cryptographic Standards
- **Master KMS Key**: 256-bit AES master encryption key (`MASTER_KEY_ENCRYPTION_SECRET`), injected via environment variable or hardware security module (AWS KMS / HashiCorp Vault in production).
- **Argon2id Hashing**: Memory cost 65536 KB, iterations 3, parallelism 1.
- **JWT Signing**: HMAC-SHA256 with minimum 256-bit cryptographically random secret.

