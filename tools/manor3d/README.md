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
