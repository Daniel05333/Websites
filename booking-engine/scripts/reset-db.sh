#!/usr/bin/env bash
# Drops and recreates a local database, then migrates. Local development only.
set -euo pipefail
DB="${1:?usage: reset-db.sh <database-name>}"
su postgres -c "dropdb --if-exists $DB && createdb -O booking $DB && psql -q -d $DB -c 'CREATE EXTENSION IF NOT EXISTS btree_gist; CREATE EXTENSION IF NOT EXISTS citext; CREATE EXTENSION IF NOT EXISTS pgcrypto;'"
DATABASE_URL="postgres://booking:booking@localhost:5432/$DB" npx tsx scripts/migrate.ts
