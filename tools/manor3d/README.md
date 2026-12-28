# Menating Manor — first-person 3D
The production default for `/lab.html?g=manor` is the continuous first-person villa. The old rendered panoramas remain available as a compatibility mode. No server-side membership or payment changes.
- `manor-world-source.mjs` is the Three.js renderer and input/interaction engine.
- `manor-nav.mjs` defines the meter-based collision geometry, room transitions, and A* paths. X/Y match Blender; GLB uses X/-Z.
- `bake_manor.py` combines original Blender objects per zone, fixes actual apertures, retains the three pivoting door assemblies, bakes static diffuse illumination and BVH ambient occlusion into vertex colors, and exports optimized GLB.
- Runtime models are `public/manor3d/{hall,library,maproom,study}.glb.gz` (Meshopt + gzip). They are self-hosted with no third-party runtime requests.
- `public/lab/manor3d.js` supplies the game UI and server-backed puzzle logic.

## Rebuild
Run `npm install && npm run build` within this directory. Copy the separate full third-party license file into production whenever rebuilding.
For each original Blender file use:
```sh
blender -b -t 4 --python bake_manor.py -- SOURCE.blend ZONE /tmp/ZONE.glb
npx gltf-transform meshopt /tmp/ZONE.glb /tmp/ZONE.optimized.glb --level high
gzip -9 -n -c /tmp/ZONE.optimized.glb > ../../public/manor3d/ZONE.glb.gz
```
Sources: Manor_Hall.blend (hall), Manor_map.blend (maproom), Manor_study.blend (study), Menating_Library.blend (library). The original scene sources are preserved privately in the user's Library zip archives. No reconstructive external assets.

## Two-storey release (v4)
- The original stair pavilion is open. `hall-v4.glb.gz` replaces the hall model at runtime.
- `upper.glb.gz` adds a 20-tread, 3.2 m rise, landing, arched entrances, an upstairs letter room and a separate salon. The navigation mesh shares the exact Blender footprint and continuous stair height.
- `build_upper_villa.py` creates the editable upper Blender extension from original procedural geometry. Build and bake:
```sh
blender -b -t 4 --python build_upper_villa.py -- /tmp/Villa_Upper.blend
blender -b -t 4 --python bake_manor.py -- /tmp/Villa_Upper.blend upper /tmp/upper.glb
npx gltf-transform meshopt /tmp/upper.glb /tmp/upper.optimized.glb --level high
gzip -9 -n -c /tmp/upper.optimized.glb > ../../public/manor3d/upper.glb.gz
```
- Three tier-specific server-side question banks in `lib/lab/manor-questions.js`. The host selects `difficulty`; per-player assistance unlocks after 45/75/105 seconds of the current mission when outside its target room. Server validates the bonus answer; reward is either collision-safe client route arrows or relocation to the adjacent hallway/landing. The reward never solves a task or exposes its answer.
- Existing started tables retain their original archive challenge in the ground-floor study. The new game places the letter upstairs. Classic rendered fallback supports all locations and the rescue mechanism.
- Test with `node --test test/manor.test.js test/manor-nav.test.mjs`.
