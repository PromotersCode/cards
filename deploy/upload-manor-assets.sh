#!/usr/bin/env bash
# Upload ONLY the six versioned, already-public Blender geometry packages to
# a dedicated static asset bucket. Must be run by an authorized cloud operator.
set -euo pipefail
cd "$(dirname "$0")/.."
bucket="${1:?Usage: bash deploy/upload-manor-assets.sh gs://DEDICATED-PUBLIC-ASSET-BUCKET}"
[[ "$bucket" =~ ^gs://[a-z0-9][a-z0-9._-]+$ ]] || { echo "Pass a bucket root (not a path)."; exit 1; }
[[ "$bucket" != *-shop-images ]] || { echo "Refusing to use the private product-images bucket."; exit 1; }
for model in hall library maproom study upper third; do
  file="public/manor3d/${model}-v7.glb.gz"
  test -f "$file"
done
for model in hall library maproom study upper third; do
  file="public/manor3d/${model}-v7.glb.gz"
  # These are gzip files decoded explicitly by the game, not HTTP content encoding.
  gcloud storage cp "$file" "$bucket/manor3d/" --content-type=application/gzip --cache-control='public,max-age=31536000,immutable'
done
echo "Uploaded six public assets only. Configure CORS + HTTPS Cloud CDN origin as described in deploy/manor-cdn.md."
