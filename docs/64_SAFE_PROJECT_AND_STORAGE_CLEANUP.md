# Safe project and local storage cleanup — 24/10/2026

Owner approved cleanup after the read-only audit, preserving current functionality and recovery data. No production deploy, DB reset or VPS resource deletion was performed in this cleanup. See docs63 for the production baseline.

## Removed

- 17 allowlisted workspace targets: obsolete scanner cache, source snapshots, extracted scanner binaries, exported image archives, historical untracked screenshot folder and the previous FE cleanup copy. Total file length removed: 2,347,391,252 bytes (about 2.19 GiB). All recursive targets were resolved inside E:\EduPath and checked for reparse points before deletion. Git history, raw textbook/Word/roster inputs, runtime configs, current release backups and useful current QA/UX references were retained.
- Native Windows Go build/module caches and npm cache at the three audited paths under the owner profile. No source, node_modules, .codex history/runtime or general Temp purge. These shared caches can be regenerated and subsequent installs/builds may download again.
- Four unused EduPath images (ui-parity, review, local and dangling0a0a8e3f71e5), only after checking application entrypoint and absence of container references. Current pilot/acceptance images, scanner/base images and all nine volumes retained. Build cache 479.1 MB reported reclaimed; do not add it to VHD compaction/free-space savings as if independent storage.
- Unused @playwright/test dev dependency and its two transitive packages. No managed test/script imports it. No runtime dependency, feature or CSS rule was removed; uncertain CSS/dynamic selectors remain for targeted verification during the UI work.

## Docker VHD compaction

Administrator elevation was accepted through Windows UAC. Before compaction, the two local APIs and three DB containers were cleanly stopped; all nine volumes received cold tar.gz backups, archive-read verification and SHA256 manifests. The one verified backup set is retained privately for recovery, about 184 MiB, not as a redundant source snapshot.

Docker Desktop and only the docker-desktop WSL distribution were stopped; the separate stopped Ubuntu distribution was untouched. The exact reviewed docker_data.vhdx path was checked for links and exclusive access, then DiskPart compacted it without deleting/replacing the disk or volumes. File size decreased 28,353,495,040→8,834,252,800 bytes (26.41→8.23GiB, about18.18GiB reclaimed).

The helper's automatic Desktop restart did not complete, so Docker Desktop and the original five containers were explicitly restarted from the normal user session. Health and data checks below establish the final recovered state; helper completion alone was not treated as acceptance. Temporary elevated helper/diskpart scripts and its verbose transcript were removed after verification; small manifests/results and the verified cold backup remain in ignored private data/cleanup-20261024.

## Verified outcome

- C free space approximately 18.58→43.31GiB (+24.73GiB observed). E approximately 11.77→13.86GiB (+2.09GiB). These are point-in-time free-space readings, not sums of cache file lengths; background disk use can vary.
- Same five original container identities and same nine volume names. Pilot 5180 and QA 5181 API/DB healthy; validation DB running. Both local health endpoints 200.
- Pilot database: 70 users, two classes, two lessons/eight published sources. QA: 120 users, three classes, two lessons/eight published sources. The synthetic QA data remains isolated.
- Production HTTPS health 200, unchanged release/image and no cleanup operations on VPS. Production data, secrets, spending ledger, previous release image and pre-reset backups retained.
- 131 frontend tests and TypeScript/Vite build passed after dependency removal. No backend/schema code changed; no paid AI call. No backend rebuild was run merely to refill the cleaned Go caches.
- README's obsolete local-only deployment claims replaced with the current verified release reference. Historical screenshot paths in older notes no longer imply retained local evidence.

## Retained deliberately

Do not volume-prune the old local DBs based solely on Docker's reclaimable label. Do not delete .env/key files, the financial ledger, current production backup, local pilot/QA data or the owner's deferred UI notes. Frontend node_modules remains ready for the next update. Further removal of CSS, historical workflow helpers or business requirement documents requires reference/behavior checks, not a filename-age heuristic.

This is local cleanup, not a new production release. Dependency/document changes require the usual PR/CI before any later release.
