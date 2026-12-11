# Freak and the papyrus boat: first river route

The pilot uses the existing reed craft and the existing Freak composite. The book distinction and author/publisher sources are recorded in the existing Freak/boat research: Freak tows the reed craft after Walt summons it in The Throne of Fire, chapter 2. This is the approved river-only game adaptation, not Horus's war chariot. The craft model stays unchanged; its existing pilot seat, two prow eyelets, rope material, and existing shore tie are reused. The distant city and bridge layouts are unchanged.

- At the boat's existing east-bank mooring, approach the dry bank beside the bollard. Press E or tap INTERAGIR. The first request can prepare the exact native Freak rig; no placeholder can tow.
- Once seated, interact again to launch. Escape (keyboard) or selecting Doca in the world menu cancels while safely moored. This first pilot stays over the adjacent East River. It does not open a city route. Carter cannot move, cast, teleport or dismount during carriage ownership. The camera follows the original craft. The exclusive Freak token does not allow another system to seize or restore the same rig.
- The swept test covers the canoe, griffin and two-cable corridor, tests the current outdoor colliders and rejects launch if any pilot turn or landing is obstructed. The runway stays west of x=74 and short of the Williamsburg Bridge. The route returns to the original mooring and only permits disembarking to tested dry footing.
- No new meshes/models/textures downloaded for the boat. Towing draws two thin cables using the modeled eyes and the approved rig's torso socket. Static mooring remains distinct.
- The patch requires the separately verified native Freak tow component and its exact GLB. If only the existing ground-only component is exposed, the interaction remains safely dormant.

## Manual controls and visibility update

When Carter approaches the mooring from dry ground, the same approved Freak rig begins loading and, once verified, appears just ahead of the canoe. The approach preview does not lock Carter's controls. Leaving the approach gives Freak back to its normal rooftop state; the existing roof shortcut still works.

- **Desktop:** WASD or arrows select a camera-relative heading; the hull turns into that direction. Aim the captured mouse up or down while moving to gain or lose altitude. Release movement to slow and hover. E requests assisted return; once tied up, E lets Carter disembark.
- **Mobile:** left joystick selects the camera-relative movement; right-side drag turns/tilts the view even while the joystick is held. Pitch up or down while moving to gain or lose altitude. VOLTAR requests the same assisted return. Tap INTERAGIR at the dock to board and then launch; tap it again on return to disembark.
- The manual envelope is still the local East River only, short of the Williamsburg Bridge and clear of the shore. Swept hull/puller/tow checks run during both modes. Lower height is constrained above the water. Assisted return aligns the craft before the original mooring, and returns manual control if a persistent obstruction prevents a safe path. No teleport or airborne dismount is used.
- Falcon and carriage retain exclusive control ownership and share only the existing input display when active. The native Freak asset and original canoe stay unchanged.

Tests: `node scripts/test-freak-river-pilot.mjs` exercises load gating, dry boarding, every exact route leg and swept corridor, obstacles, return, safe exit and no airborne dismount.

The Three.js host test (`node scripts/test-freak-river-host.mjs /absolute/path/to/three.mjs`) also checks exclusive owner acquisition/rollback, safe cancellation while moored, and Carter's seating and movement restoration.
