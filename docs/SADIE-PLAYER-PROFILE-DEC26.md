# Sadie selectable-player scaffolding (26 December)

## Current state and boundaries

The existing selector had Sadie Kane as a locked card, but the game actor gate
only permitted Carter; the bootstrap always instantiated Carter's Ara share.
No dedicated Sadie human model or portrait was found in the repository. This
change does not substitute another NPC model, copy Carter's body/clothing,
invent a new likeness, unlock an unapproved model, or claim a playable Sadie.
The character asset approval team handles Sadie's actual visual.

Source direction confirmed by the canon research task: Sadie's transformation
is the gray kite/milhafre with dark wing tips and golden eyes in *The Red
Pyramid*. Her white staff becomes a lioness during the duel with Zia in *The Red Pyramid*
and a giant kite in *Throne of Fire*. These are separate forms; Carter's falcon and leopard must not be reused. This profile
does not implement either bird; the actual 3D assets/rig and book scene review
are separate. Cream-color staff appearance remains pending approved asset
selection, not a recolor in this patch. The canon does not determine a HUD
layout. Existing approved UI styling and generic combat/camera controls are
retained; no new art or icon was introduced.

## Main routes

- `src/player-profiles.mjs`: fixed immutable profile per actor. Sadie
  `ready:false, source:null` until the approved Ara-compatible source and
  portrait are available. To unlock, supply explicit source (never Carter
  fallback), portrait and ready state. The actual creation of Carter remains
  unchanged and uses the previous source and accessories.
- Selector and bootstrap share that same profile gate. Confirmed player ID
  transfers before importing the engine; no entry if no character chosen. The
  game independently rejects unready profiles. Menu does not import the 3D
  engine; module import only loads small profile configuration.
- Generic human movement, double jump, duel, staff pulse and common magic
  routes are retained. Player-facing actor name is profile driven: formal duel,
  duel HUD, loading, inventory, generic messages. Internal duel actor slot
  `carter` is still the engine-owned player slot, not a visual identity.
  Sadie-specific spoken spell audio is not invented or routed through Carter.
- Carter-exclusive Horus avatar and KHEFA cannot activate on Sadie, including
  through keyboard or the direct cast route. Grimoire shows slots 9 and 0 as
  reserved/disabled; no new power assigned. Carter keeps both. Shared movement
  pack and rig mapping remain available for a future approved Sadie Ara model;
  the shared human casting/ward clips do not create falcon transforms.
- Sadie profile has separate pending `birdForm:'kite'` and
  `staffSummonChoices:['giant-kite']`, the sole form selected by Luis for this
  stage; it remains unavailable until licensed model and behavior are validated.
  Lioness remains a canon reference only, not an option in this version. Falcón T and mobile Falcão button are unavailable;
  no Carter bird asset construction/prefetch. Staff object button reads
  **Milhafre** disabled (pending approved asset),
  without borrowing leopard icon or invocation. Main
  refuses Carter's staff-summon route for Sadie, including input from inventory
  or F outside formal duels. Carter remains unchanged. Cera-guardian appears
  only when the profile permits it; Sadie flag is pending canon/inventory
  approval, so the card is not equippable and no summon appears on the wheel.
  The shared HA-WI pulse and generic projected spells remain the arena rules.
- Each mage's four quick slots persist under its own storage key; Carter's
  existing saved loadout is not erased.

## Verification

- Unit: player-profile safety and dispatch gating, 9/0 reserved, four shared
  spells, Carter unchanged, formal name. Existing Horus, mobile boot, duel
  loadout and formal-duel unit regressions passed.
- Actual browser HTML in Chromium iPhone 13 emulation portrait and landscape:
  Carter card available, Sadie locked, selection/entry handoff works. Separate
  Sadie profile DOM fixture shows the correct name, initial disabled staff-form control without
  callback, still routes generic primary attack and A'MAX callback, and
  grimoire reserved slots. Zero page errors. Fixture intentionally has no
  character art or live gameplay, since Sadie model approval remains pending.

## Owner-approved human visual — private native preview

Luis approved the first real distinct Sadie model. This private branch now
loads the exact compact native GLB, not Carter. The model was prepared by the
separate visual asset task using MakeHuman CC0 through Ara 0.28.0, based on the
official character text/HQ evidence and explicit visual approval. Original
compact file is 5,543,560 bytes, 69 joints, 34 morphs and 32,720 source triangles.
The exact source GLB, configuration and CC0/CMU license are retained locally
under `assets/models/sadie/`; manifest and OPEN-SOURCES record provenance.
The first portrait comes from the same approved model's actual studio capture,
not unrelated art. The exact jacket A remains pending; the native jacket is an
approved first-prototype visual only, not a permanent replacement.

The profile is now ready for native-model entry, with `sourceKind:'native-glb'`.
Carter's existing Ara source remains separate. The native importer receives the
shared human motion packs. The Sadie inventory's staff equipment remains locked
and skips Carter staff preloading; no provisional Carter staff is equipped.
Both bird forms remain pending: Sadie human → milhafre, Sadie white staff →
giant milhafre. Horus avatar/fists remain disabled/reserved. No public release.

### White staff (owner-approved separate native model)

The staff from the approved visual board is added byte-identically, no Carter
staff is borrowed. Original GLB retains real white wooden shaft, engraved
Egyptian bird-like head, no blue gem. Model axis +Y; physical shaft midpoint
at `[.002167,.91,.002993]` is the hand grip; highest carved tip at
`[0,1.972813,-.011]` supplies the muzzle marker. Existing hand-socket and
cast-contact code own orientation; the marker's local offset is derived from
these two source coordinates. Carter's original default source/grip/muzzle
remain unchanged. White staff has its own inventory description.

The native-player adapter retains the complete approved GLB scene/rig/materials,
because the 0.18 Ara native importer re-exported 313,920 repeated vertices and
changed the visible result. Its motion clips are bound to the original rig by
normalized names rather than mixing skin bind matrices. Donor geometry/material
resources are released; matching facial influence channels remain driven by
the existing expressions. Runtime QA is essential to validate each visible
pose rather than relying on name coverage alone.

### Final native motion and distinct kite forms

The runtime no longer creates the expensive conversion donor at all. An
isolated pinned Ara 0.18.1 fixture generated the exact 45 shared motion
clips against Sadie's own native model. Each sampled quaternion, translation
and face-array channel was checked against the native hierarchy. The root
translation offset and differing face-joint rest rotations were corrected
by native/donor bind transforms. Only absent targets were removed. Native
bone names (including WeaponR) and geometry are preserved. The binary bank
stores deduplicated time arrays and Float32 samples, with constant tracks
reduced to one point; it is 1,352,540 bytes. No motion source or visible
vertex/texture was added or removed. The source GLB remains byte-identical.
The compact offline bank is loaded directly with the original native GLTF
scene, without the 313,920-vertex expanded import or its 170 MB temporaries.
See scripts/pack-sadie-native-motion.py for deterministic binary packing
from the pinned fixture's AnimationClip.toJSON exports and rest bones.

The player profile now enables the user-approved natural milhafre and
separate giant staff milhafre, the sole allowed staff form for Sadie. The
same exact approved kite GLB is used by both, with independent rigs and
ownership. User-facing control reads Milhafre; summon uses existing spell
energy/circle rules and real thrown staff contact. Carter's existing falcon,
leopard, staff and Horus remain unchanged. The 4.6m giant is independent
of the small player transformation. No wax guardian assigned to Sadie
until separately approved.

Real WebKit mobile-emulated full game entry: selected Sadie in actual
menu, rendered dock, 69 bones, 34 morph channels, 20,928 vertices, 45
motion clips; no Carter staff equipped, white-staff grip/tip validated,
grimoire slots 9/0 locked; two real mobile jump events produced stage 2,
landing reset; zero page errors. This is not a physical iPhone test.

Second full-game WebKit mobile-emulated session: real on-screen Milhafre
button reached flight; returned to human with a QA abort (normal landing is
tested by the isolated kite module); equipped actual white staff, used
the existing inventory action, deferred asset finished, native giant
milhafre appeared in materializing state at the actual thrown staff
position (4.6m wingspan, health 3, Fly clip). Explicit QA recall returned
the real staff to hand. Zero page errors. Combat damage/energy and normal
landing are independently covered by the isolated module; the host's full
formal-duel energy route requires separate QA. Physical iPhone not tested.

Follow-up: the approved KayKit one-handed staff stab was retargeted separately
against Sadie's exact same native model by the pinned fixture. Bone rest
positions/rotations/scales were numerically identical to the 45-clip bank.
The 46th clip is 1.60s, 70 tracks, source pack
carter-kaykit-stab/one_hand_stab. The complete prior 45 clip metadata and
Float32 sample payload are byte-identical; only new tracks were appended.
The original KayKit source credits remain in the combined release's manifest.
Carter also passed actual desktop Chromium entry, separate source/rig and
existing falcon/leopard constructor routes, zero page errors.
