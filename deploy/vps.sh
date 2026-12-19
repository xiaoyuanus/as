#!/usr/bin/env bash
set -euo pipefail

mode=${1:-}
if [[ "$mode" != init && "$mode" != update ]]; then
  echo "Usage: $0 init|update" >&2
  exit 2
fi

cd "$(dirname "${BASH_SOURCE[0]}")/.."
repo=$PWD
state=${POSTIZ_DEPLOY_STATE:-/opt/postiz-state}
mkdir -p "$state/releases"
exec 9>"$state/deploy.lock"
flock -n 9 || { echo "A deployment is already running." >&2; exit 1; }

if [[ ! -f "$state/deploy.env" ]]; then
  if [[ "$mode" != init ]]; then
    echo "Run init first." >&2
    exit 1
  fi
  (
    umask 077
    printf 'POSTIZ_URL=%s\nPOSTIZ_JWT_SECRET=%s\nPOSTIZ_DB_PASSWORD=%s\n' \
      "${POSTIZ_URL:-http://localhost:4007}" "$(openssl rand -hex 32)" "$(openssl rand -hex 24)" \
      > "$state/deploy.env.new"
    mv "$state/deploy.env.new" "$state/deploy.env"
  )
fi

if [[ "$(git branch --show-current)" != develop ]]; then
  echo "Run deployment from the develop checkout." >&2
  exit 1
fi
git pull --ff-only origin develop
revision=$(git rev-parse HEAD)
runtime=$(sha256sum deploy/Dockerfile.runtime | cut -c1-16)
export POSTIZ_RUNTIME_IMAGE="postiz-runtime:$runtime"
# Next.js embeds the public API URL at build time.
url_config=$(
  { sed -n '/^POSTIZ_URL=/p' "$state/deploy.env"; printf '%s\n' "${POSTIZ_URL:-}"; } |
    sha256sum | cut -c1-16
)
release="$revision-$url_config"
export POSTIZ_RELEASE_DIR="$state/releases/$release"

if [[ ! -e "$POSTIZ_RELEASE_DIR/.git" ]]; then
  git worktree add --detach "$POSTIZ_RELEASE_DIR" "$revision"
fi

if ! docker image inspect "$POSTIZ_RUNTIME_IMAGE" >/dev/null 2>&1; then
  docker build -f deploy/Dockerfile.runtime -t "$POSTIZ_RUNTIME_IMAGE" deploy
fi

compose=(docker compose --project-name postiz --env-file "$state/deploy.env"
  -f "$repo/docker-compose.yaml" -f "$repo/deploy/compose.vps.yaml")
"${compose[@]}" config --quiet

if [[ ! -f "$state/releases/$release.built" ]]; then
  "${compose[@]}" run --rm --no-deps postiz bash -ec '
    pnpm install --frozen-lockfile --store-dir /pnpm/store
    NODE_OPTIONS=--max-old-space-size=4096 NEXT_TELEMETRY_DISABLED=1 pnpm run build
  '
  touch "$state/releases/$release.built"
fi

"${compose[@]}" up -d --wait postiz-postgres postiz-redis temporal
"${compose[@]}" run --rm --no-deps postiz pnpm run prisma-db-push
"${compose[@]}" up -d --wait --wait-timeout 160 postiz

# Caddy serves the public legal documents from this directory on Antares Social.
legal_dir=${ANTARES_LEGAL_DIR:-/var/www/antares-legal}
if [[ -d "$legal_dir" ]]; then
  for legal_file in privacy.html termofuse.pdf; do
    install -m 644 "$POSTIZ_RELEASE_DIR/deploy/legal/$legal_file" "$legal_dir/$legal_file.new"
    mv "$legal_dir/$legal_file.new" "$legal_dir/$legal_file"
  done
fi

printf '%s\n' "$revision" > "$state/active-revision"
"${compose[@]}" ps
