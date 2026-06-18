# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Database backup system (PostgreSQL/MySQL) that creates local dumps and uploads to DigitalOcean Spaces (S3-compatible storage). The backup and upload are decoupled via a Redis-backed job queue (BullMQ).

## Commands

```bash
npm run backup   # Run backup with cron schedule (creates local dump, queues upload job)
npm run worker   # Process queued backup jobs (uploads to Spaces, cleans up local file)
npm test         # Syntax validation on all JavaScript files (not unit tests)
npm run format   # Format code with Prettier
```

## Architecture

The system consists of two independent processes:

1. **Backup Creator** (`src/app.js`) - Runs on a cron schedule, executes `pg_dump`/`mysqldump` to create local SQL files, dispatches upload jobs to Redis queue
2. **Worker** (`src/worker/worker.js`) - Listens to the Redis queue, validates file size (max 10GB), uploads to DigitalOcean Spaces, deletes local files

```
pg_dump → local .sql → Redis Queue → Worker → DigitalOcean Spaces
```

The backup creator runs an initial backup immediately on startup, then on the cron schedule.

## Configuration

All configuration via `.env` file (copy from `.env.example`). Validation runs at startup:

- **Database**: `DATABASE_CONNECTION` (postgresql/mysql), `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- **Redis**: `RD_HOST`, `RD_PORT`
- **DigitalOcean Spaces**: `DO_SPACES_KEY`, `DO_SPACES_SECRET`, `DO_SPACES_BUCKET`, `DO_SPACES_REGION`, `DO_SPACES_ENDPOINT`
- **Optional**: `BACKUP_STORAGE_DIR`, `CRON_SCHEDULE` (default: `0 2 * * *` - daily at 2am)

**Validation rules**: `DB_NAME` cannot contain path traversal characters (`/`, `\`, `..`)

## Key Modules

- `src/services/create-backup.js` - Routes to pg_dump or mysqldump based on DATABASE_CONNECTION
- `src/utils/pg-dump.js` - PostgreSQL backup utility
- `src/utils/mysql-dump.js` - MySQL backup utility
- `src/queue/backup-queue.js` - BullMQ queue setup with retry logic (3 attempts, exponential backoff)
- `src/config/space-client.js` - AWS SDK S3 client for DigitalOcean Spaces
- `src/utils/backup-paths.js` - Generates consistent paths for local and remote storage
- `src/utils/logger.js` - File-based logging to `logs/` directory (7-day auto-cleanup)
- `src/utils/env.js` - Environment variable validation at startup

## Output Format

- Local: `{BACKUP_STORAGE_DIR}/{database_type}/{database_name}/{YYYY-MM-DD}/{dbName}-{timestamp}.sql`
- Remote: `backups/{database_type}/{database_name}/{YYYY-MM-DD}/{dbName}-{timestamp}.sql`

The path structure organizes backups by database type (mysql/postgresql), database name, and date, allowing multiple databases in one DigitalOcean Space.
