# AWS deployment for Smart Campus

This deployment serves React and the Express API from one HTTPS origin. A Lightsail Ubuntu 24.04 server runs the application, PostgreSQL 16 and Caddy. Only ports 80/443 are public; SSH is restricted to the maintainer's current IP. PostgreSQL and the application port are not public.

## Cost and lifetime

The chosen Sydney bundle is `micro_3_2`: USD 7/month, 1 GB RAM and 40 GB disk. The account was verified on 12 December 2026 as Free plan, with USD 100 credits and an expiry date of 12 June 2027. This is credit-funded hosting, not a forever-free server. Other usage, backup services and excess transfer can consume credits. Do not upgrade to a paid plan unintentionally. The server is intended for a college demonstration, not a highly available institutional production system.

## GitHub release process

Push to `main` builds and tests the project in `.github/workflows/aws-release.yml`. GitHub publishes a Docker image archive and SHA-256 checksum under the immutable `aws-<commit>` release tag. A server timer polls the public repository every five minutes, verifies the checksum, loads the image, backs up the database, runs Prisma migrations and replaces the application. Failed application readiness rolls back to the previous image when one exists; database migrations are not automatically reversed. Never rename or republish an existing release tag. No AWS keys or server passwords are stored in GitHub Actions.

## Initial installation

1. Review `bootstrap.sh`, then use it as Lightsail user data on Ubuntu 24.04.
2. Attach a Lightsail static IP. Keep it attached to avoid an unattached-IP charge.
3. Install `compose.yaml`, `Caddyfile`, `deploy.sh`, `update-release.py` and `backup.sh` in `/opt/smart-campus` (root-only directory).
4. Create `/opt/smart-campus/.env` with a unique `DB_PASSWORD`, `JWT_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `APP_DOMAIN=smartcampuss.online`, `CORS_ORIGIN=https://smartcampuss.online`, `REFRESH_COOKIE_SAME_SITE=lax`, and the existing verified `RESEND_API_KEY` / `EMAIL_FROM`. Use hexadecimal database credentials so the connection URI needs no escaping. This file must remain mode 600 and must never enter Git.
5. Install the update service/timer under `/etc/systemd/system`, run `systemctl daemon-reload`, then `systemctl enable --now smart-campus-update.timer`. Run the service once to install the initial release.
6. Create the first admin using `docker compose run --rm --no-deps -e ADMIN_EMAIL -e ADMIN_PASSWORD app node create-admin.mjs`. Supply credentials securely as environment variables, never commit them. Existing accounts are not changed.
7. Point the domain's apex A record at the attached static IP. Remove conflicting A/AAAA records for the website only. Keep MX/TXT/email records unchanged. Caddy provisions and renews HTTPS automatically after DNS resolves.

## Operations

```sh
cd /opt/smart-campus
sudo docker compose ps
sudo docker compose logs --tail=100 app
sudo systemctl start smart-campus-update.service
sudo journalctl -u smart-campus-update.service -n 100 --no-pager
sudo /opt/smart-campus/backup.sh
```

Daily local backups retain seven days and pre-deployment backups are made before migrations. These are on the same disk: download an encrypted copy before important project changes or presentation milestones. Local backups do not protect against loss of the server disk. Never run `docker compose down -v` on this server.

`GET /health` checks the process; `GET /ready` checks database connectivity. API cookies require HTTPS. Demo logins are disabled in the production image. The initial production database is new; no local records are uploaded automatically. QR camera access requires HTTPS and browser permission. OTP delivery requires a valid Resend sender configuration.

## Rollback and cleanup

To roll back the application, run `sudo ./deploy.sh <previous-40-character-SHA>` only after checking database schema compatibility. Stop the update timer first or the newest release will be restored. Keep an off-server database backup before removing resources. After the project ends, remove the instance and its static IP, snapshots, and any optional storage resources after backing up data; stopping a Lightsail instance alone does not stop its bundle charges.
