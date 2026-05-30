# PostgreSQL Backup Script

Automated PostgreSQL database backup system with local dump creation and cloud upload to DigitalOcean Spaces (S3-compatible storage).

## Overview

This script performs two operations:

1. **Backup Creation** - Dumps a PostgreSQL database to a local SQL file using `pg_dump`
2. **Cloud Upload** - Queues the backup for upload to DigitalOcean Spaces, then deletes the local file

The backup and upload are decoupled via a Redis-backed job queue (BullMQ), allowing the worker to run on a different machine or at a different time.

## Architecture

```
┌─────────────────┐     ┌─────────────┐     ┌─────────────────┐
│  Create Backup  │────▶│    Redis    │────▶│     Worker      │
│  (pg_dump)      │     │   (Queue)   │     │  (S3 Upload)    │
└─────────────────┘     └─────────────┘     └─────────────────┘
        │                                           │
        ▼                                           ▼
  local .sql file                            DigitalOcean
                                               Spaces
```

- **app.js** - Creates local backup and dispatches upload job
- **worker/worker.js** - Processes queued jobs, uploads to Spaces, cleans up
- **queue/** - BullMQ queue for job management
- **config/** - Database, Redis, and Spaces clients
- **utils/** - Path generation, pg_dump wrapper, env validation

## Requirements

- Node.js 18+
- PostgreSQL client (`pg_dump`) installed on the system
- Redis server
- DigitalOcean Spaces bucket (or any S3-compatible storage)

## Installation

```bash
npm install
```

## Configuration

Copy `.env.example` to `.env` and configure the following variables:

### PostgreSQL

| Variable      | Description                     |
| ------------- | ------------------------------- |
| `DB_HOST`     | PostgreSQL host                 |
| `DB_PORT`     | PostgreSQL port (default: 5432) |
| `DB_NAME`     | Database name to backup         |
| `DB_USER`     | Database username               |
| `DB_PASSWORD` | Database password               |

### Redis

| Variable  | Description                |
| --------- | -------------------------- |
| `RD_HOST` | Redis host                 |
| `RD_PORT` | Redis port (default: 6379) |

### DigitalOcean Spaces

| Variable             | Description                  |
| -------------------- | ---------------------------- |
| `DO_SPACES_KEY`      | Spaces access key            |
| `DO_SPACES_SECRET`   | Spaces secret key            |
| `DO_SPACES_BUCKET`   | Spaces bucket name           |
| `DO_SPACES_REGION`   | Spaces region (e.g., `nyc3`) |
| `DO_SPACES_ENDPOINT` | Spaces endpoint URL          |

### Optional

| Variable             | Description                                                    |
| -------------------- | -------------------------------------------------------------- |
| `BACKUP_STORAGE_DIR` | Local directory for temp backup files (default: `src/storage`) |
| `CRON_SCHEDULE`      | Cron schedule expression (default: `* * * * *` - every minute) |

## Usage

### Run the Backup (with Cron)

Starts the backup script with a cron schedule. The process runs continuously and executes backups according to `CRON_SCHEDULE`:

```bash
npm run backup
```

An initial backup runs immediately on startup.

### Cron Schedule Examples

| Schedule      | Description                        |
| ------------- | ---------------------------------- |
| `* * * * *`   | Every minute (default for testing) |
| `0 * * * *`   | Every hour                         |
| `0 2 * * *`   | Daily at 2:00 AM                   |
| `0 */6 * * *` | Every 6 hours                      |

### Run the Worker

Processes queued backup jobs (upload to Spaces + local cleanup):

```bash
npm run worker
```

### Run Both

For simple setups, run both in the background or as separate processes:

```bash
npm run backup &   # Start backup first
npm run worker     # Then start worker
```

## Testing

```bash
npm test
```

Runs syntax validation on all JavaScript files.

## File Structure

```
src/
├── app.js                    # Main entry point - creates backup + dispatches job
├── config/
│   ├── env.js               # Environment variable exports
│   ├── db-connection.js     # PostgreSQL client
│   ├── redis-connection.js  # Redis client
│   └── space-client.js      # DigitalOcean Spaces (S3) client
├── queue/
│   ├── backup-queue.js      # BullMQ queue setup
│   └── constants.js         # Queue name constant
├── services/
│   └── create-backup.js     # Local pg_dump execution
├── worker/
│   └── worker.js             # Job processor - uploads to Spaces
└── utils/
    ├── backup-paths.js      # Path generation for backup files
    ├── env.js               # Environment validation
    └── pg-dump.js           # pg_dump wrapper
```

## Output Format

Local backups are saved as:

```
{storage_dir}/{YYYY-MM-DD}/{dbName}-{timestamp}.sql
```

Spaces object keys follow:

```
backups/{YYYY-MM-DD}/{dbName}-{timestamp}.sql
```

## License

ISC
