# 61 — Dọn tài nguyên Docker local trước đợt demo tiếp theo

Owner requested cleanup on 23/10/2026. Scope completed: **local Docker only**, not VPS production, not academic-data reset and not a release.

## Removed

- Five stopped legacy containers: `edupath-review-api-1`, `edupath-review-db-1`, `edupath-api-1`, `edupath-db-1`, `edupath-worker-1`. No volume deletion flags used.
- 72 dangling application images identified by `/app/edupath` entrypoint, without tags or container references.
- Nine obsolete image tags: security-check, security-tests, infra-check, old edupath-api, release-candidate, class-setup alias, unused postgres16 and MinIO images. The current QA image remains under the stable `edupath-app:acceptance` alias; no application rebuild/change was made for the alias switch.
- Unused build cache: Docker prune reported **12.31 GB** reclaimed (includes layers made reclaimable by the image cleanup; do not add this blindly to image-size savings).
- Two ignored temporary overrides under `data/review`: `class-setup.override.yml` and `ui-parity.override.yml`, only after no container referenced them.

## Retained and verified

- All nine data volumes, including older review/development DB/uploads and the isolated validation DB. Stopped validation container retained for upcoming integration tests. Never use volume prune to finish this cleanup.
- Pilot5180 and QA5181 API/DB: four healthy containers, same image digests and mount identities as before; HTTP root checks returned200. Current owner data and QA synthetic data stay separate.
- Review/local images retained to recover older environments, ui-parity retained as previous QA image, current pilot/acceptance images and useful scan/runtime images retained.
- Main `compose.yml` and all tracked production/pilot/review Compose templates retained: scripts still reference them or they are needed to recreate preserved environments. Compose files consume negligible disk and no runtime resources on their own.
- No VPS/SSH action, no production DB change, no reset, no image publication and no deployment.

## Current local usage

| Resource | Before | After |
|---|---:|---:|
| Images | 91 / 3.678 GB | 11 / 1.247 GB |
| Containers | 10 total / 4 running | 5 total / 4 running |
| Volumes | 9 / 1.111 GB | 9 / 1.111 GB |
| Build cache | 442 records / 11.19 GB | 0 / 0 B |

Docker logical storage was reclaimed; Windows may retain allocated space in its Docker virtual disk. No VHD compaction was attempted. First build after cache cleanup will be slower because cached layers must be rebuilt/downloaded.

## QA startup after cleanup

`deploy/compose.acceptance.yml` now consistently uses `edupath-app:acceptance` for API/migrate/bootstrap; temporary image overrides are no longer required.

```powershell
docker build -f deploy/Dockerfile -t edupath-app:acceptance .
docker compose --project-name edupath-acceptance --env-file data/pilot-setup-20261023/acceptance/acceptance.env -f deploy/compose.pilot-setup.yml -f deploy/compose.acceptance.yml up -d --no-build --wait api
```

The resolved QA config was checked for loopback5181, separate acceptance volumes, no published DB port and paid AI disabled. Private cleanup manifests/logs are in ignored `data/review/docker-cleanup-*`; they contain resource metadata, not environment secrets.
