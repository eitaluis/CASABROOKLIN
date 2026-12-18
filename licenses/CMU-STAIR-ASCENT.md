# Casa Brooklin stair ascent motion
The data used in this project was obtained from [mocap.cs.cmu.edu](https://mocap.cs.cmu.edu/). The database was created with funding from NSF EIA-0196217. Its terms permit use inside games, including commercial games; the data is not supplied as a standalone animation.
- Take CMU subject 83 trial 34: "walk forward and up stairs."
- [Public MotionBuilder BVH conversion](https://codewelt.com/dl/cmuconvert-mb2/83_34.bvh), original download SHA-256 `e2f1e77432fdb2697f895de05c7f625a0d3d57bfe7e3c4951ec886911889a174`.
- Source 120 fps. Studio conversion used frames 538–753 inclusive, every fifth frame in the source, centered relative to the pelvis. Data includes ankle forward and elevation and knee lead. Closing blend is limited to final/initial five samples, to bridge successive steps.
- The game preserves authored stair height and collision through its shared leg solver. Faster ascent re-times the same capture; it is not a separate recorded run. Descent remains the previously implemented procedural contact adaptation.
