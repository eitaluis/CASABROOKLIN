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

## Opt-in Manhattan crossing (technical pilot)

`?manhattanFlight=1` opens the existing East River across to its already rendered
Manhattan bank, with the same reed boat, dock and flight controls. No art, new
city blocks, new shore walkway or secondary dock is being added. The first
flight is a near-shore overflight only: climb before the existing quay, and
use VOLTAR / E to return to the same dry Brooklyn dock. The minimap uses the
actual hull position across the river while aboard in the opt-in pilot.
The scan validates the existing city and bridge geometry; it fails closed
to the old local route if the current obstacles are incompatible. The default
route is unchanged. The river's game coordinates are not a survey map.

## Articulated tow handling

The existing Vinish Lion/native Falcon rig and approved papyrus canoe remain unchanged. This is motion work, not a new model or reconstruction. The model fits the approved visual direction of the two dorsal wing rows; a small procedural feather-root sweep and phase-offset twist accents the native clips, adapted from the approved movement-B study. The native wing-root weights and pinned shoulder seams stay in place. Hover, climbs and heavy turns call for flapping; straighter travel transitions to a glide without chattering.

Freak responds to lift and turns ahead of the boat. The canoe trails with softer pitch and bank, builds speed gradually and continues to coast briefly on release. Its sail-free deck and seated Carter share the same world-space seat transform. The two existing foredeck eyes remain tied to Freak; cable sag varies with load. Return to the original dry exit is still assisted, with slowed final touchdown and a level resting canoe. Sweeps include the tilt of the visible hull and rig and space for the two bowed ropes. Near shore the same route and controls are preserved; a separately extended water envelope can build more cruise speed out on open water without increasing the near-dock speed limit.

### Primeiros quarteirões aprovados

O piloto de Manhattan usa apenas os GLBs Vinish aprovados de tijolo com caixa
d'água e escritório de calcário, preservando suas fachadas e bases de passeio.
Seis lotes usam esses dois modelos alternados e escalados. Os arquivos são
carregados uma vez por sessão, somente quando a canoa se aproxima pelo rio;
as malhas são instanciadas por material e as texturas comprovadamente
idênticas são compartilhadas. Os quarteirões não estão habilitados fora do
piloto. O limite leste abre mais 35 unidades no mapa; a redução de velocidade
continua perto da margem, e a volta assistida sai reto da orla antes de
seguir de volta à doca. Não há pouso/desembarque em Manhattan nem acesso
a interiores nessa etapa.
