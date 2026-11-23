# Testing Strategy & Quality Assurance

## 1. Testing Pyramid & Verification Principles
Testing ensures enterprise reliability across video pipelines, concurrency governance, and security-critical endpoints.

```
          / \
         /   \     E2E / Playback Integration (5%)
        /-----\
       /       \    API Integration Tests (25%)
      /---------\
     /           \   Unit Tests (70%)
    /_____________\
```

---

## 2. Test Suites & Focus Areas

### 2.1 Unit Testing (Domain & Business Logic)
- **Auth & Tokens**: Password hashing, JWT signing and verification, token expiration math, role hierarchy checks.
- **Movie State Machine**: State transitions (e.g. verifying `SCHEDULED` requires `READY`, `UNPUBLISHED` cancels live sessions).
- **Video Packaging**: Manifest rewriting, `#EXT-X-KEY` tag injection, rendition bitrate configurations.
- **Crypto & Security**: AES-128 encryption key generation, AES-256-GCM master key encryption/decryption.

### 2.2 Integration Testing (API & Database)
- **Database Transactions**: Concurrent upload part recording, atomic publishing state updates.
- **Authentication Routes**: Register, login, token refresh, duplicate email rejection.
- **Admin RBAC Enforcement**: Verifying that `EDITOR` cannot delete movies or manage admin roles; verifying `UPLOADER` can only initiate and upload video parts.
- **TMDB Mocking**: Ingestion test using mocked TMDB payloads ensuring genres and cast are created without external network dependence.

### 2.3 Playback Security & Concurrency Testing
- **Session Lifecycle**: Create session -> stream playlist -> fetch key -> send heartbeat -> stop session.
- **Concurrency Guard**: Spin up 3 concurrent sessions for the same user. Verify that session 3 either revokes session 1 or returns `409 Stream Limit Exceeded`.
- **Key Protection**: Verify that requesting an encryption key with an expired session token or incorrect movie ID returns `403 Forbidden`.
- **Heartbeat Timeout**: Simulate a missed heartbeat (> 90 seconds) and verify the session transitions to `EXPIRED`.

---

## 3. Test Automation & CI Execution
- **Test Runner**: Jest / Vitest with TypeScript support (`ts-node` or `ts-jest`).
- **Database Fixtures**: Isolated test database initialized with migrations before tests run.
- **Coverage Target**: Minimum 80% line coverage across services and utilities.

