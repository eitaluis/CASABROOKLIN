# Performance and visibility — CASABROOKLIN

Architecture adapted from the ELEA project. Visibility is not game state.

- Same world, assets, geometry, interactions and simulation on mobile and desktop.
- Keep the active room isolated from inactive rooms. Do not remove gameplay state, characters, objects, missions or collisions because they are off-screen.
- Use Three.js per-mesh frustum culling and spatial batches for static scenery. Camera cells have a safety margin and an always-active nearby radius. Retain the visible skyline at any distance within the camera clipping range.
- The waterfront implementation groups bounded fixed meshes into 64 m cells and splits the existing window instance batches by cell, preserving all instance transforms.
- The first conservative GPU reclamation pass only disposes uniquely owned static primitive geometry buffers when cells have been off-screen for at least 15 seconds and are more than 160 m away. CPU geometry remains resident; it is reuploaded by Three.js when visible. Do not dispose shared materials/textures, GLB resources, instanced geometry, gameplay or collision resources.
- Telemetry in browser: `window.brooklynPerformance()` reports cells, GPU geometry evictions, draw calls, triangles, and renderer memory counters (counts, not byte sizes).
- Next steps: profile real devices, spatially batch immutable interior decoration, implement safe reference-counted texture/GLB streaming and asset residency budgets. Never remove interactive content or use camera visibility to pause combat AI.
- This is a technical optimization only; no new visual assets, narrative content or design changes. Browser FPS, memory usage and visual QA still pending.
