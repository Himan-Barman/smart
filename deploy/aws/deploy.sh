#!/usr/bin/env bash
set -euo pipefail
cd /opt/smart-campus
exec 9>/run/lock/smart-campus-deploy.lock
flock -n 9 || exit 0
RELEASE_SHA="${1:?Pass a release commit SHA}"
[[ "$RELEASE_SHA" =~ ^[0-9a-f]{40}$ ]] || exit 1
export RELEASE_SHA
previous="$(cat current-release 2>/dev/null || true)"
docker compose up -d db
for attempt in $(seq 1 30); do
  if docker compose exec -T db pg_isready -U smart -d smart_campus >/dev/null 2>&1; then break; fi
  sleep 2
done
mkdir -p backups
chmod 700 backups
if [[ -n "$previous" ]]; then
  docker compose exec -T db pg_dump -U smart -d smart_campus -Fc > "backups/pre-deploy-$(date -u +%Y%m%dT%H%M%SZ).dump"
fi
docker compose run --rm --no-deps app node node_modules/prisma/build/index.js migrate deploy
docker compose up -d app proxy
for attempt in $(seq 1 30); do
  if curl --fail --silent http://127.0.0.1:4000/ready >/dev/null; then
    printf '%s\n' "$RELEASE_SHA" > current-release
    # Compose also needs the tag for subsequent operational commands.
    sed -i '/^RELEASE_SHA=/d' .env
    printf 'RELEASE_SHA=%s\n' "$RELEASE_SHA" >> .env
    docker image prune -f >/dev/null
    echo "Deployment healthy: $RELEASE_SHA"
    exit 0
  fi
  sleep 2
done
if [[ -n "$previous" ]]; then
  RELEASE_SHA="$previous" docker compose up -d app
fi
echo 'Deployment failed readiness check. Inspect container logs.' >&2
exit 1
