#!/usr/bin/env bash
set -Eeuo pipefail
image="${1:?Supply the exact image digest or local test image}"
output_dir="${2:?Supply a private output directory}"
mkdir -p -- "$output_dir"
output_dir="$(cd -- "$output_dir" && pwd)"
container="$(docker create "$image")"
[[ "$container" =~ ^[a-f0-9]{64}$ ]]
trap 'docker rm "$container" > /dev/null' EXIT
docker cp "$container:/app/edupath" "$output_dir/edupath"
go run golang.org/x/vuln/cmd/govulncheck@v1.9.0 -mode=binary "$output_dir/edupath"
# Scanning and vulnerability DB downloads run locally; no hosted scan upload.
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
  -v "$output_dir:/reports" \
  -e TRIVY_USERNAME -e TRIVY_PASSWORD \
  aquasec/trivy@sha256:790fd66d1697395d8693d1acaa1ea702406a20f109b6fc7bac8db623eca6c06c \
  image --scanners secret --exit-code 1 --format json --output /reports/image-secrets.json "$image"
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
  -e TRIVY_USERNAME -e TRIVY_PASSWORD \
  aquasec/trivy@sha256:790fd66d1697395d8693d1acaa1ea702406a20f109b6fc7bac8db623eca6c06c \
  image --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 "$image"
