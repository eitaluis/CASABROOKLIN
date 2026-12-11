# Carter: caminhada ferida

The right-leg limp from [KinemIQ](https://kinemiq.app/animations/walk-limping-right/) was approved for Carter. It is a production interpretation, not a specific description from the source books; the Carter rig, look, combat, staff, and official posture were preserved. See [attribution](../assets/animations/carter-injury-source-credits.json).

Carter stays upright while idle. Moving while injured blends into the real asymmetric clip and slows physical movement; the player controller still owns position, heading, collisions and input. Defence, casting, hit reactions, staff and sitting remain separate actions that can interrupt locomotion. They return to the gait allowed by current vitality, without overriding gestures or crouched guard. The existing slouch walk is a nonblocking fallback for a missing pack.

The CC BY 4.0 motion is distributed separately from the CC0 movement pack; no source character mesh is included. Rebuild using the credited GLB:

```sh
work="$(mktemp -d)"
curl -fL 'https://kinemiq.app/wp-content/kinemiq-app/library/clips/limpright_fw.glb' -o "$work/source.glb"
node scripts/build-carter-injury-pack.mjs prepare "$work/source.glb" "$work/source"
npx --yes ara3d@0.18.1 pack "$work/source"
node scripts/build-carter-injury-pack.mjs finalize "$work/carter-injury.ara-pack.json" assets/animations/carter-injury.ara-pack.json
npx --yes ara3d@0.18.1 pack check assets/animations/carter-injury.ara-pack.json
node scripts/validate-carter-injury-gait.mjs /path/to/three.mjs
```
