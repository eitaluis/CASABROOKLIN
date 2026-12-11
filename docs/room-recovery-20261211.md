# Casa Brooklin mobile room-loading and recovery pilot

Base: `4142b5061d2a0578a365c849308ad8798e07ceb4` (papyrus-boat release).
See staging `manifest.json` for exact base and edited asset/source hashes. No changes to the boat, Freak, or training resolution/culling. Do not overwrite the movement-pack data if a bot commit advanced main.

## Changes
- Record the last attempted room, first render and errors in per-tab session storage. If the player rejoins after a reload, offer a manual return to the previous room or staying on the dock. No auto-teleport, reload loop, network reporting or claim that a normal refresh is a crash.
- Don't attempt desktop Pointer Lock on touch-only devices. Mouse-equipped hybrid devices still support it on a fresh gesture. Handle the asynchronous rejection.
- Game inventory uses a same-origin copy of the exact approved Vinish Khopesh GLB (304284 bytes, asset has one mesh and Sword pivot; embedded CC BY 4.0). The author's host returned HTTP 200 with ACAO set to `https://vinish.dev` rather than the game origin. See `licenses/khopesh-vinish.txt`. No replacement model or visual retuning.
- Library retains every capsule, label and interaction. On touch devices only, far capsule sectors use lower polygon versions of the same geometry; close detail and desktop are unchanged. Original transforms, shadows, textures, labels, and triggers are retained.

## Verification (no physical iPhone)
- Geometry/frustum simulation on the game's Three.js 0.165.0: 1,900,800→667,200 capsule triangles at Library entrance and 1,579,200→553,600 looking up (-65%); close-up remains exactly 316,800. Instance counts, labels, colliders, stair paths and interaction names unchanged; desktop exact.
- Chromium iPhone-touch emulation on the earlier 9015a0c release plus candidate overlay, Library actual shortcut and render: 2,150,442→880,042 total submitted triangles (-59%), 530 draw calls and 55 GPU textures in both runs. Candidate did not report original Khopesh CORS or touch Pointer Lock rejection. This is not device FPS or proof the underlying room restart is fixed.
- Public WebKit on 9015a0c did fetch exact main JS, but could not complete startup in the test interval; provider CORS surfaced. Existing caught training scan “no mesh” warning resolves without a model, not with a page reload.
- Candidate Great Hall on 9015a0c overlay dispatched the touch but timed out waiting on the next animation-frame-based check. The existing hall texture loader logs update-before-image warnings. No document navigation, renderer crash or unhandled JS error was observed in that attempt.
- Native pointer logic and room breadcrumb/retry units checked with a mocked environment. Repeat complete sequence on a physical iPhone in both orientations.
