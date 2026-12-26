# Casa Brooklin stair ascent motion
The data used in this project was obtained from [mocap.cs.cmu.edu](https://mocap.cs.cmu.edu/). The database was created with funding from NSF EIA-0196217. Its terms permit use inside games, including commercial games; the data is not supplied as a standalone animation.
- Take CMU subject 83 trial 34: "walk forward and up stairs."
- [Public MotionBuilder BVH conversion](https://codewelt.com/dl/cmuconvert-mb2/83_34.bvh), original download SHA-256 `e2f1e77432fdb2697f895de05c7f625a0d3d57bfe7e3c4951ec886911889a174`.
- Source 120 fps. Studio conversion used frames 538–753 inclusive, every fifth frame in the source, centered relative to the pelvis. Data includes ankle forward and elevation and knee lead. Closing blend is limited to final/initial five samples, to bridge successive steps.
- The game preserves authored stair height and collision through its shared leg solver. Faster ascent re-times the same capture; it is not a separate recorded run. Descent remains the previously implemented procedural contact adaptation.

## Full-body stair parity update (2026-12-26)
- The exact original BVH was re-fetched from the linked source and verified against the SHA-256 above. The motion-only sampled vectors in `src/cmu-stair-body.mjs` use the same 538–753 capture window, every fifth frame: spine direction, four upper/lower arm directions, world-relative ankle contact speed, and ankle-to-toe pitch. They are used with the already approved ankle and knee trajectories from the same take. No raw source BVH is distributed.
- The source clip continues to supply ascending posture, not a procedural step or synthetic body bob. Contact anchors are a retargeting correction for the actual room's treads, actor proportions, and controller displacement. Descent remains the existing gait with improved tread-aware support; no recorded descent asserted.
- Ambient NPC schedules now route through `firstHallStairAnchors` matching the reconstructed Grand Hall and sample the real 90 lower-library treads rather than a coarse obsolete path. All 21 human resident bone trees were exercised under this same ascent layer and reset.
