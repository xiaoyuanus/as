#!/usr/bin/env bash
set -euo pipefail
umask 077

if [[ $# -ne 1 || "$1" != age1* ]]; then
  echo "Usage: $0 <age-public-recipient>" >&2
  exit 2
fi
recipient=$1

for command in docker age curl; do
  command -v "$command" >/dev/null || {
    echo "Missing required command: $command" >&2
    exit 1
  }
done

config="${POSTIZ_DEPLOY_STATE:-/opt/postiz-state}/deploy.env"
if [[ ! -r "$config" ]]; then
  echo "Cannot read deployment configuration: $config" >&2
  exit 1
fi

read_config() {
  sed -n "s/^$1=//p" "$config" | tail -n 1
}

account_id=$(read_config CLOUDFLARE_ACCOUNT_ID)
access_key=$(read_config CLOUDFLARE_ACCESS_KEY)
secret_key=$(read_config CLOUDFLARE_SECRET_ACCESS_KEY)
if [[ ! "$account_id" =~ ^[[:xdigit:]]{32}$ ||
      ! "$access_key" =~ ^[[:xdigit:]]{32}$ ||
      ! "$secret_key" =~ ^[[:xdigit:]]{64}$ ]]; then
  echo "Missing or invalid R2 credentials in deployment configuration." >&2
  exit 1
fi

work_dir=$(mktemp -d "${TMPDIR:-/tmp}/antares-db-backup.XXXXXXXX")
trap 'rm -f -- "$work_dir/database.dump.age"; rmdir -- "$work_dir"' EXIT

# Stream the dump into age so no unencrypted database file is saved.
docker exec postiz-postgres sh -ec '
  export PGPASSWORD="$POSTGRES_PASSWORD"
  exec pg_dump --no-password --format=custom --username="$POSTGRES_USER" --dbname="$POSTGRES_DB"
' | age --encrypt --recipient "$recipient" --output "$work_dir/database.dump.age"

timestamp=$(date -u +%Y%m%dT%H%M%SZ)
object="postgres/$timestamp-${work_dir##*.}.dump.age"
endpoint="https://$account_id.r2.cloudflarestorage.com"

# Keep credentials out of the curl command line and use the allowed VPS IPv4.
printf 'user = "%s:%s"\n' "$access_key" "$secret_key" |
  curl --ipv4 --silent --show-error --fail --output /dev/null \
    --aws-sigv4 'aws:amz:auto:s3' --config - \
    --upload-file "$work_dir/database.dump.age" \
    "$endpoint/antares-database/$object"

printf 'Backup uploaded to antares-database/%s\n' "$object"
