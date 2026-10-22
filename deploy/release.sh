#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

image="${1:-}"
revision="${2:-}"
with_ai="${3:-}"
[[ "$image" =~ ^ghcr\.io/[a-z0-9][a-z0-9._/-]*@sha256:[a-f0-9]{64}$ ]] || { echo 'Use a GHCR image pinned by sha256 digest.' >&2; exit 2; }
[[ "$revision" =~ ^[a-f0-9]{40}$ ]] || { echo 'Supply the full source commit SHA.' >&2; exit 2; }
[[ -z "$with_ai" || "$with_ai" == '--with-ai' ]] || { echo 'Optional third argument: --with-ai.' >&2; exit 2; }
project_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
state_root="${EDUPATH_DEPLOY_ROOT:-$project_dir}"
mkdir -p -- "$state_root"
state_root="$(cd -- "$state_root" && pwd)"
[[ -s "$project_dir/.env" ]] || { echo 'Install the private production .env first.' >&2; exit 2; }
mode="$(stat -Lc '%a' "$project_dir/.env")"
(( (8#$mode & 077) == 0 )) || { echo 'Production .env must deny group/other access (chmod 600).' >&2; exit 2; }
exec 9> "$state_root/.deploy.lock"
flock -n 9 || { echo 'Another deployment is running.' >&2; exit 1; }
export EDUPATH_IMAGE="$image"
export EDUPATH_BACKUP_ROOT="${EDUPATH_BACKUP_ROOT:-$state_root/backups}"
compose() {
  docker compose --project-directory "$project_dir" --project-name edupath --env-file "$project_dir/.env" \
    -f "$project_dir/compose.yml" -f "$project_dir/deploy/compose.production.yml" "$@"
}
trap 'echo "Deployment did not complete. Inspect containers and last-attempt; no database or image rollback was performed." >&2' ERR
compose --profile ai --profile ops config --quiet
compose --profile ai --profile ops config --format json | python3 "$project_dir/deploy/check-compose.py"
compose pull api proxy
actual_revision="$(docker image inspect --format '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$image")"
[[ "$actual_revision" == "$revision" ]] || { echo 'Image revision does not match the deployment bundle.' >&2; exit 1; }
printf 'image=%s\nrevision=%s\nstarted_at=%s\n' "$image" "$revision" "$(date -u +%FT%TZ)" > "$state_root/last-attempt"
compose up -d --no-build --wait --wait-timeout 120 db
# Back up even an empty first installation. No bootstrap or demo seed runs automatically.
bash "$project_dir/deploy/backup.sh"
compose --profile ops run --rm --no-deps -T migrate
compose exec -T db psql -X -v ON_ERROR_STOP=1 -U edupath -d edupath < "$project_dir/deploy/database-role.sql"
services=(api proxy)
if [[ "$with_ai" == '--with-ai' ]]; then
  services+=(worker)
else
  compose --profile ai stop worker
fi
compose --profile ai up -d --no-build --wait --wait-timeout 120 "${services[@]}"
domain="$(compose --profile ai --profile ops config --format json | python3 -c 'import json,sys; print(json.load(sys.stdin)["services"]["proxy"]["environment"]["DOMAIN"])')"
[[ "$domain" =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$ ]] || { echo 'DOMAIN must be a hostname, without scheme/path/port.' >&2; exit 2; }
curl --fail --silent --show-error --max-time 15 --retry 5 --retry-delay 3 "https://$domain/api/health" > /dev/null
if [[ -s "$state_root/active-image" ]]; then cp -- "$state_root/active-image" "$state_root/previous-image"; fi
printf '%s\n' "$image" > "$state_root/active-image.tmp"
mv -- "$state_root/active-image.tmp" "$state_root/active-image"
printf '%s\n' "$revision" > "$state_root/active-revision.tmp"
mv -- "$state_root/active-revision.tmp" "$state_root/active-revision"
if [[ "$project_dir" == "$state_root/releases/$revision" ]]; then ln -sfn -- "$project_dir" "$state_root/current"; fi
printf 'Healthy release: %s\nSource: %s\n' "$image" "$revision"
