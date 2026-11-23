# Error Handling Specification: KMovie OTT Backend

## 1. Unified Error Architecture
All API errors return a uniform JSON error envelope with deterministic HTTP status codes, machine-readable error codes, human-readable descriptions, and optional field validation details.

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Invalid request parameters provided.",
    "details": [
      {
        "field": "email",
        "issue": "Must be a valid email address format"
      }
    ]
  },
  "timestamp": "2026-11-23T11:20:00.000Z"
}
```

---

## 2. Standard Error Codes Matrix

| HTTP Status | Error Code | Description / Trigger Scenario |
| :---: | :--- | :--- |
| **400** | `BAD_REQUEST` | Malformed JSON syntax or missing mandatory request headers. |
| **400** | `VALIDATION_FAILED` | Request schema validation failed (invalid email, range, etc.). |
| **401** | `UNAUTHORIZED` | Missing, expired, or invalid Bearer token. |
| **401** | `INVALID_CREDENTIALS` | Password mismatch or unknown email address. |
| **403** | `FORBIDDEN` | Valid token, but user lacks necessary RBAC permissions. |
| **403** | `ACCOUNT_SUSPENDED` | Account has been flagged or suspended by an administrator. |
| **404** | `RESOURCE_NOT_FOUND` | Movie, user, rendition, or session ID does not exist. |
| **409** | `RESOURCE_CONFLICT` | TMDB movie already imported, or email already registered. |
| **409** | `STREAM_LIMIT_EXCEEDED` | User reached maximum concurrent active playback streams. |
| **422** | `UNPROCESSABLE_ENTITY` | File checksum mismatch, corrupt video container, or invalid state transition. |
| **429** | `TOO_MANY_REQUESTS` | Rate limiter threshold exceeded. |
| **500** | `INTERNAL_SERVER_ERROR` | Unhandled exception or unexpected database error (masked in production). |
| **502** | `INTEGRATION_ERROR` | External service (TMDB, AWS S3) unreachable or returned 5xx. |
| **504** | `PROCESSING_TIMEOUT` | Transcoding or assembly timed out. |

---

## 3. Implementation Details: `AppError` Hierarchy
A custom `AppError` extends Node's `Error`:
```typescript
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details: any = null
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}
```
All controllers and services throw `AppError` (or subclasses: `NotFoundError`, `UnauthorizedError`, `ConflictError`, `ValidationError`). A centralized Express error-handling middleware catches all thrown errors, logs stack traces in non-production environments, and sends the standardized JSON payload.

