#!/usr/bin/env bash
set -euo pipefail
cd /opt/smart-campus
mkdir -p backups
chmod 700 backups
umask 077
docker compose exec -T db pg_dump -U smart -d smart_campus -Fc > "backups/daily-$(date -u +%Y%m%dT%H%M%SZ).dump"
find /opt/smart-campus/backups -maxdepth 1 -type f -name '*.dump' -mtime +7 -delete
