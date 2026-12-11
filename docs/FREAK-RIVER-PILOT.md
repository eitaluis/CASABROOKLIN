# Freak and the papyrus boat: first river route

The pilot uses the existing reed craft and the existing Freak composite. The book distinction and author/publisher sources are recorded in the existing Freak/boat research: Freak tows the reed craft after Walt summons it in The Throne of Fire, chapter 2. This is the approved river-only game adaptation, not Horus's war chariot. The craft model stays unchanged; its existing pilot seat, two prow eyelets, rope material, and existing shore tie are reused. The distant city and bridge layouts are unchanged.

- At the boat's existing east-bank mooring, approach the dry bank beside the bollard. Press E or tap INTERAGIR. The first request can prepare the exact native Freak rig; no placeholder can tow.
- Once seated, interact again to launch. Escape (keyboard) or selecting Doca in the world menu cancels while safely moored. This first trip is a **guided circuit** over the adjacent East River, not free flight or a city route. Carter cannot move, cast, teleport or dismount during carriage ownership. The camera follows the original craft. The exclusive Freak token does not allow another system to seize or restore the same rig.
- The swept test covers the canoe, griffin and two-cable corridor, tests the current outdoor colliders and rejects launch if any pilot turn or landing is obstructed. The runway stays west of x=74 and short of the Williamsburg Bridge. The route returns to the original mooring and only permits disembarking to tested dry footing.
- No new meshes/models/textures downloaded for the boat. Towing draws two thin cables using the modeled eyes and the approved rig's torso socket. Static mooring remains distinct.
- The patch requires the separately verified native Freak tow component and its exact GLB. If only the existing ground-only component is exposed, the interaction remains safely dormant.

Tests: `node scripts/test-freak-river-pilot.mjs` exercises load gating, dry boarding, every exact route leg and swept corridor, obstacles, return, safe exit and no airborne dismount.

The Three.js host test (`node scripts/test-freak-river-host.mjs /absolute/path/to/three.mjs`) also checks exclusive owner acquisition/rollback, safe cancellation while moored, and Carter's seating and movement restoration.
