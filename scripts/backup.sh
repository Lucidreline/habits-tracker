#!/usr/bin/env bash
# Postgres backup: daily dumps with 7-day daily retention + 4-week weekly retention.
# Usage: ./scripts/backup.sh
# Env: POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB, POSTGRES_HOST, BACKUP_DIR

set -euo pipefail

POSTGRES_USER="${POSTGRES_USER:-habits}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}"
POSTGRES_DB="${POSTGRES_DB:-habits}"
POSTGRES_HOST="${POSTGRES_HOST:-localhost}"
POSTGRES_PORT="${POSTGRES_PORT:-5432}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/habits}"

mkdir -p "$BACKUP_DIR"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
DAY_OF_WEEK=$(date +"%u")  # 1=Mon … 7=Sun
FILENAME="habits_${TIMESTAMP}.sql.gz"
FILEPATH="$BACKUP_DIR/$FILENAME"

PGPASSWORD="$POSTGRES_PASSWORD" pg_dump \
  -h "$POSTGRES_HOST" \
  -p "$POSTGRES_PORT" \
  -U "$POSTGRES_USER" \
  "$POSTGRES_DB" | gzip > "$FILEPATH"

echo "Backup written: $FILEPATH"

# Weekly copy (every Sunday)
if [ "$DAY_OF_WEEK" -eq 7 ]; then
  WEEKLY_DIR="$BACKUP_DIR/weekly"
  mkdir -p "$WEEKLY_DIR"
  cp "$FILEPATH" "$WEEKLY_DIR/"
  echo "Weekly backup saved: $WEEKLY_DIR/$FILENAME"

  # Prune weekly backups older than 4 weeks
  find "$WEEKLY_DIR" -name "*.sql.gz" -mtime +28 -delete
  echo "Pruned weekly backups older than 28 days"
fi

# Prune daily backups older than 7 days (non-weekly dir)
find "$BACKUP_DIR" -maxdepth 1 -name "*.sql.gz" -mtime +7 -delete
echo "Pruned daily backups older than 7 days"
