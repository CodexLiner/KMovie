# Development Guidelines & Standards

## 1. Project Organization & Modular Directory Structure
The backend follows a domain-driven modular structure:

```
src/
├── config/             # Environment, constants, and database configurations
├── core/               # Shared utilities, crypto, base error classes, logger
├── database/           # Prisma client, migrations, seeds
├── middleware/         # Auth guards, role guards, rate limiters, validation
├── modules/
│   ├── auth/           # Login, registration, token refresh, sessions
│   ├── audit/          # Admin audit logging service
│   ├── tmdb/           # TMDB v3 API client and metadata mapping
│   ├── movies/         # Movie CRUD, catalog queries, genres, cast
│   ├── collections/    # Featured, trending, and curated collections
│   ├── uploads/        # Chunked multipart upload coordination
│   ├── processing/     # FFmpeg transcoding, HLS packaging, AES-128
│   ├── storage/        # Private storage abstraction (Local/S3)
│   ├── publishing/     # Status transition engine and scheduled cron
│   ├── playback/       # Session tracking, key delivery, heartbeat
│   └── analytics/      # Dashboard metrics and telemetry
├── workers/            # Background worker entry points and queue listeners
├── types/              # Global TypeScript interfaces and declarations
├── app.ts              # Express application assembly
└── server.ts           # HTTP server bootstrapping
```

---

## 2. Coding & Style Conventions
1. **TypeScript Strict Mode**: `noImplicitAny: true`, `strictNullChecks: true`.
2. **Explicit Return Types**: All public service and controller methods must explicitly declare their return types.
3. **Async / Await**: Always use async/await rather than raw callback chains or unresolved promises.
4. **Validation First**: Every incoming controller request must be validated using Zod / Joi before touching business logic.
5. **Structured Logging**: Use Winston or Pino with JSON formatting in production and colorized output in development. Never use `console.log` for error reporting.

---

## 3. Error Handling & Git Workflow
- Always throw domain `AppError` subclasses from services.
- Never swallow errors silently without logging.
- Commit messages follow Conventional Commits format (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).

