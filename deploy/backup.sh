#!/usr/bin/env bash
set -euo pipefail
umask 077

project_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
state_root="${EDUPATH_DEPLOY_ROOT:-$project_dir}"
if [[ -z "${EDUPATH_IMAGE:-}" && -s "$state_root/active-image" ]]; then
  export EDUPATH_IMAGE="$(cat -- "$state_root/active-image")"
fi
backup_root="${EDUPATH_BACKUP_ROOT:-$project_dir/data/backups}"
mkdir -p -- "$backup_root"
destination="$(mktemp -d "$backup_root/edupath-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXX")"
compose() {
  docker compose --project-directory "$project_dir" --project-name edupath --env-file "$project_dir/.env" \
    -f "$project_dir/compose.yml" -f "$project_dir/deploy/compose.production.yml" "$@"
}

compose exec -T db pg_dump -U edupath -d edupath --format=custom > "$destination/database.dump"
compose exec -T db pg_restore --list < "$destination/database.dump" > /dev/null
compose run --rm --no-deps -T --entrypoint tar api -C /data -czf - . > "$destination/uploads.tar.gz"
tar -tzf "$destination/uploads.tar.gz" > /dev/null
(cd -- "$destination" && sha256sum database.dump uploads.tar.gz > SHA256SUMS)
touch "$destination/COMPLETE"
printf 'Backup written to %s\nCopy it encrypted outside this host and test restoration before relying on it.\n' "$destination"
