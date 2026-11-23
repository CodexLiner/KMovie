# Authentication & Authorization Specification

## 1. Authentication Lifecycle

### 1.1 Dual Audience Architecture
The backend services two distinct audience types with segregated credentials and permissions:
1. **Administrators (`administrators` table)**: Operational staff authenticating into the Admin Dashboard.
2. **Subscribers / Viewers (`users` table)**: End-users authenticating into Android apps or web clients.

```mermaid
flowchart TD
    LoginReq["User/Admin credentials (email, password, deviceId)"] --> RateCheck{"Rate limit check"}
    RateCheck -- Limit exceeded --> Reject429["429 Too Many Requests"]
    RateCheck -- OK --> FindUser["Lookup account in DB"]
    FindUser -- Not found --> Invalid401["401 Invalid credentials"]
    FindUser -- Suspended --> Suspended403["403 Account suspended"]
    FindUser -- Active --> VerifyPass{"Verify Argon2id hash"}
    VerifyPass -- Fail --> Invalid401
    VerifyPass -- Success --> GenTokens["Generate JWT Access Token (15m) & Refresh Token (7d)"]
    GenTokens --> StoreRefresh["Store hashed Refresh Token & bind Device"]
    StoreRefresh --> LogAudit["Record login event in Audit Logs"]
    LogAudit --> ReturnTokens["Return 200 OK with tokens"]
```

---

## 2. Token Specifications & Lifecycle

### 2.1 Access Token (JWT)
- **Algorithm**: HS256 (or RS256 for public verification)
- **TTL**: 15 minutes (900 seconds)
- **Payload Schema**:
```json
{
  "sub": "user_or_admin_uuid",
  "email": "user@example.com",
  "type": "ADMIN" | "USER",
  "role": "SUPER_ADMIN" | "ADMIN" | "EDITOR" | "UPLOADER" | "SUBSCRIBER",
  "isPremium": true,
  "deviceId": "pixel8-abc123xyz",
  "iat": 1732360000,
  "exp": 1732360900
}
```

### 2.2 Refresh Token
- **Format**: Cryptographically secure 256-bit random hex string (`crypto.randomBytes(32).toString('hex')`).
- **Storage**: Only SHA-256 hash of the refresh token is stored in `refresh_tokens`.
- **TTL**: 7 days.
- **Rotation**: Every refresh request revokes the old refresh token and issues a new pair (sliding window).

---

## 3. Role-Based Access Control (RBAC) Matrix

| Permission Key | Super Admin | Admin | Editor | Uploader | Subscriber |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `admin:manage_roles` | **YES** | NO | NO | NO | NO |
| `admin:view_audit_logs`| **YES** | **YES** | NO | NO | NO |
| `user:suspend_activate`| **YES** | **YES** | NO | NO | NO |
| `tmdb:import` | **YES** | **YES** | **YES** | NO | NO |
| `movie:create_edit` | **YES** | **YES** | **YES** | NO | NO |
| `movie:publish` | **YES** | **YES** | NO | NO | NO |
| `movie:archive` | **YES** | **YES** | NO | NO | NO |
| `video:upload_init` | **YES** | **YES** | **YES** | **YES** | NO |
| `video:reprocess` | **YES** | **YES** | **YES** | **YES** | NO |
| `stream:consume_free` | NO | NO | NO | NO | **YES** |
| `stream:consume_prem` | NO | NO | NO | NO | Entitled |

---

## 4. Session Governance & Concurrency Control
1. **Device Registration**:
   - Each login passes a persistent client `deviceId` and user-agent string.
   - Devices are tracked in `devices`. An account holder can list registered devices and remotely revoke individual devices.
2. **Concurrent Stream Limits**:
   - Active streams are tracked in `playback_sessions` with status `ACTIVE` and heartbeat within last 90 seconds.
   - Standard user: maximum 2 concurrent active playback sessions.
   - If a 3rd stream is initiated, the system either gracefully kicks the oldest idle session or returns `409 Stream Limit Exceeded`.

