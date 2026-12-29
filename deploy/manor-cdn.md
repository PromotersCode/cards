# Villa static asset CDN (V11)
The game uses same-origin assets by default and does not depend on another
service. Its versioned assets are already cacheable for one year. To move
the heavy model traffic away from Cloud Run, an authorized project operator
can enable a dedicated Cloud CDN origin without changing the shop domain or
the private product-image bucket.

1. In Google Cloud Console, create a new **dedicated** Cloud Storage bucket
   containing public villa models only. Do not change the existing
   `<project>-shop-images` bucket's permissions or copy any private files.
   Follow the project's public-access policy; if public storage is forbidden,
   stop and configure an approved public-content architecture instead.
2. From the checked-out repository, run
   `bash deploy/upload-manor-assets.sh gs://YOUR_PUBLIC_ASSET_BUCKET`.
   The script uploads exactly six published *.glb.gz files with immutable
   cache metadata, no credentials or game data.
3. Configure bucket CORS for `https://menating.store` (and
   `https://www.menating.store` only if that hostname is used), allowing
   GET/HEAD and a reasonable CORS cache lifetime. Use Cloud CDN's
   [backend bucket instructions](https://cloud.google.com/cdn/docs/setting-up-cdn-with-bucket)
   to create a **separate** HTTPS external Application Load Balancer with
   Cloud CDN enabled for this bucket. Use an assets-only hostname and a TLS
   certificate, and configure its DNS. Do not reroute the main shop domain.
4. Confirm that the HTTPS assets hostname serves
   `/manor3d/hall-v7.glb.gz` with the expected content and CORS headers
   when requested from the game origin, and that a repeated request can be
   cached. Confirm that all six models are accessible.
5. Set Cloud Run's environment variable `MANOR_ASSET_BASE` to the confirmed
   HTTPS base URL including the folder, e.g.
   `https://assets.example.com/manor3d/` (example only; use the real hostname).
   Cloud Build preserves additional environment variables on deployment.
   There is no need to change the JavaScript. Only model filenames are sent
   to this origin, with credentials omitted. Any CDN failure reverts to the
   corresponding same-origin file for the rest of that game.
6. Verify actual CDN cache hits/traffic before considering the migration
   complete. To roll back, remove `MANOR_ASSET_BASE` from Cloud Run.
   Keep the same-origin model files available as a permanent fallback.

Cloud CDN, a load balancer and storage have usage costs. The V11 deployment
also sets the Cloud Run service minimum to one warm instance, which may incur
idle-instance charges. Check the project budget and billing alerts.

Reference:
- https://cloud.google.com/run/docs/configuring/min-instances
- https://cloud.google.com/cdn/docs/setting-up-cdn-with-bucket
