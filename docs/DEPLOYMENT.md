# Deployment & Infrastructure Guide

## 1. Production Architecture Overview
The platform is designed to run in containerized environments (Docker / Kubernetes / AWS ECS) behind a high-availability reverse proxy (NGINX / Cloudflare) with a managed PostgreSQL instance and S3-compatible private object storage.

```mermaid
flowchart TD
    Internet([Public Internet]) --> Cloudflare[Cloudflare Edge / WAF]
    Cloudflare --> ALB[Application Load Balancer / NGINX]
    
    subgraph Container Cluster
        ALB --> API1[API Container Instance 1]
        ALB --> API2[API Container Instance 2]
        Worker1[Background Transcoding Worker 1]
        Worker2[Background Transcoding Worker 2]
    end

    API1 & API2 --> Redis[(Redis 7 - Sessions & Queues)]
    Worker1 & Worker2 --> Redis
    
    API1 & API2 --> Postgres[(Amazon Aurora / Managed Postgres 14+)]
    Worker1 & Worker2 --> Postgres

    API1 & API2 & Worker1 & Worker2 --> S3[(Private S3 / MinIO Storage)]
```

---

## 2. Environment Variables Configuration

| Variable Name | Type | Description | Production Example |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | String | Environment mode | `production` |
| `PORT` | Number | HTTP listener port | `4000` |
| `DATABASE_URL` | String | PostgreSQL connection string | `postgresql://kmovie_user:Pass@db:5432/kmovie` |
| `REDIS_URL` | String | Redis connection string | `redis://:RedisPass@redis:6379/0` |
| `JWT_SECRET` | String | Secret key for JWT signing | `c9f8a7b6...` (min 256 bits) |
| `JWT_ACCESS_TTL` | String | Access token expiration | `15m` |
| `JWT_REFRESH_TTL` | String | Refresh token expiration | `7d` |
| `MASTER_ENCRYPTION_KEY` | String | 32-byte hex for AES-256-GCM | `0123456789abcdef...` |
| `TMDB_API_KEY` | String | The Movie Database v3 API Key | `ac7ac72dcf4e27ef...` |
| `TMDB_ACCESS_TOKEN` | String | The Movie Database v4 Read Access Token (Bearer) | `eyJhbGciOiJIUzI1Ni...` |
| `STORAGE_DRIVER` | String | Storage engine (`s3` or `local`) | `s3` |
| `STORAGE_BUCKET` | String | Private S3 bucket name | `kmovie-private-vault` |
| `STORAGE_REGION` | String | AWS / S3 region | `us-east-1` |
| `STORAGE_ENDPOINT` | String | Custom S3 endpoint (MinIO / Cloudflare R2) | `https://s3.us-east-1.amazonaws.com` |
| `AWS_ACCESS_KEY_ID` | String | IAM credentials for storage | `AKIAIOSFODNN7EXAMPLE` |
| `AWS_SECRET_ACCESS_KEY` | String | IAM secret key | `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY` |

---

## 3. Production Deployment Checklist
1. **Database Migrations**: Run latest Prisma / SQL migrations before switching traffic.
2. **KMS Key Injection**: Verify `MASTER_ENCRYPTION_KEY` is securely injected and backed up (loss of this key permanently bricks all encrypted video renditions).
3. **Private Bucket Policy**: Confirm that object storage bucket ACL blocks all public read/write requests.
4. **FFmpeg Availability**: Confirm FFmpeg and FFprobe binary packages are installed in the container image.
5. **CORS Configuration**: Restrict allowed CORS origins strictly to Admin Dashboard and streaming domains.

