# Production release execution — 23/10/2026

## Live checkpoint — supersedes preparation notes below

Production is live at https://edupath-ai.id.vn/ with valid HTTPS. PR #1 merged after passing CI. Source revision: `d1bfcf8d211b881c416e12284dab037976b07591`. Deployed immutable image: `ghcr.io/lhducc/edu-path-ai@sha256:b84668d4dfbe0c4b70881d92044050e1ce74de22cc346e457a38d43d12e8e620`. Release run: https://github.com/lhducc/edu-path-ai/actions/runs/39938577713, successful after rerunning the failed deploy job.

Owner explicitly approved uploading the configured local SSH private key into production/VPS_SSH_KEY. The corrected key works; no key value entered source or chat. Five SSH secrets remain; no passphrase variable is required. This explicit approval supersedes the earlier instruction below not to overwrite the owner-supplied value.

Original5180 database/uploads were frozen, checksummed and restored; QA5181 was excluded. Migration021 is applied. Verification passed for68 students, two classes, two lessons, eight published sources, teacher question bank, student published page images, and denial of student admin access. Existing accounts retain the owner's scoped first-login demo exception. No synthetic academic records or paid AI probes were created. Existing AI key, $0.05 ceiling and prior ledger were preserved. Credentials and detailed verification receipts remain in ignored private data.

Browser verification: teacher login, assigned classes, published Bài3–4 and ten reviewed bank questions render on the real HTTPS application. All three containers are healthy; only proxy80/443 are published, database/API ports remain internal. Complete DB/uploads backups exist before migration/release; active image/revision markers now match this release. Resource readings are a point-in-time observation, not a50-user VPS load certification.

Operational limits: merge builds/scans/publishes a private image; deployment still requires an explicit manual run with deploy=true on main. GitHub plan does not enforce protected main or required environment reviewers. Single-instance replacement can interrupt requests. Off-VPS backup restore and production50-user load have not been verified. Paid AI quality on production remains for owner testing; worker is not enabled for document processing. First Caddy startup briefly failed HTTPS while issuing its certificate; a subsequent verified rerun succeeded. Backlog: make the HTTPS probe retry initial TLS errors with a bounded total timeout. UI contrast polish remains deferred until after deployment/CI setup.

Owner authorized implementing the agreed release/deployment plan. Work is on `chore/production-release`; UI-polish backlog remains deferred. This document supersedes historical “not authorized to push/deploy” statements for this execution, without claiming completion before actual results.

## Verified infrastructure and access

- Original approved data remains on local5180; acceptance5181 has synthetic load-test records and is excluded from deployment.
- SSH alias `edupath` connects as `deploy`, strict host-key checking against the existing trusted local known_hosts. Target reports Ubuntu24.04, Docker29.9.2, Compose5.6.1, ~2GB RAM and25GB free disk, initially no running containers. This is a point-in-time read, not a load certification.
- `deploy` has Docker access but no passwordless sudo. Install under `/home/deploy/edupath`, without modifying host sudo/SSH policies.
- GitHub production environment created and restricted to main. Branch protection returned403 (billing-plan restriction), required environment reviewers returned422 (unsupported plan). Keep repository private; do not claim these two protections are enforced. Production still requires explicit workflow_dispatch with deploy=true on main. Upgrade decisions remain with the owner.
- Dedicated CI SSH key stays encrypted with a strong random passphrase, separate from the personal SSH key. Six environment secrets: VPS_HOST, VPS_PORT, VPS_USER, VPS_SSH_KEY, VPS_SSH_PASSPHRASE, VPS_KNOWN_HOSTS. Raw values and local handover files are excluded from Git. SSH agent unlock exists only on the CI runner; temporary registry authentication on VPS is removed at the end of the release command.

## Pipeline changes

Build/load once, scan that artifact for Go vulnerabilities, image secrets and fixable HIGH/CRITICAL image vulnerabilities, require private repository/package, then push the same artifact. Record registry digest, source SHA and OCI revision label. Image secret findings go to a runner-private report, not console output or uploaded artifacts. The Docker load exporter does not retain registry attestations, so Buildx provenance/SBOM attachment is disabled for this flow; digest and commit labeling remain. Do not describe this release as having attached attestations.

Deploy uses the job-scoped read:packages GITHUB_TOKEN for the private pull, not a long-lived write token saved on the VPS. The production environment gates the deploy job; individual personal credentials are not embedded in image/source.

## Verification and remaining steps

11 infrastructure/release-policy tests passed in Linux.2 source-snapshot tests passed locally with Git installed (the minimal Python Linux container lacks Git, so that test run was repeated on the local Python/Git runtime). Previous application verification remains in docs54. CI on GitHub, final image publication, original-data restore, DNS/Caddy HTTPS and real-browser production acceptance are still pending at this checkpoint.

Cloudflare nameservers are configured per owner; root A record is being entered manually by the owner. Caddy requires domain routing and reachable80/443 before HTTPS acceptance. Do not enable paid AI quality probes without separate authorization; normal owner usage retains the existing key and $0.05 application ceiling/ledger.

Automatic approval review rejected removing the CI key passphrase as persistent security weakening. Safer implementation retains encryption and strengthens the passphrase; no security-policy bypass was used.

Owner subsequently replaced the GitHub SSH configuration and explicitly confirmed that VPS_SSH_PASSPHRASE is no longer used. The workflow now uses the owner's configured key directly in BatchMode with strict host-key checking and five SSH environment secrets. The locally generated encrypted key was not decrypted or weakened; the earlier six-secret/agent description above records the superseded preparation step. Verify the current owner-supplied key in the actual deployment job; do not overwrite its secret value.

First PR CI passed application/infra/source-secret checks but the image gate caught cached libexpat1 2.5.0-1+deb12u4 with fixable HIGH advisories. The Debian security repository offers deb12u5. Runtime image builds now refresh/upgrade Debian packages without reusing the runtime-stage cache on PR or release builds. Scanner remains blocking; no advisory ignored or gate disabled. Recheck CI before merging.
