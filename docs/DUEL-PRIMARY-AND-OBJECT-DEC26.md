# Duel primary attack and separate held-object action

Owner superseded the earlier contextual-primary HUD in
DUEL-MOBILE-ACTION-LAYOUT-DEC26.md: keep **ATACAR** prominent, use the held
staff for a repeatable magical pulse, and show a separate smaller invocation
button only when staff or modelling wax is held. This is an interface/layout
choice; the novel/HQ does not specify touchscreen controls. Existing approved
icons and the current art direction were retained; new glyphs are original SVG,
no external asset imports. The earlier page-two proposal is not implemented.

## Gameplay integration

- `#duelPrimaryAttack` is always visible in an active touch duel; its icon
  reflects hand, sword or staff pulse. Callback `onMainAttack` dispatches to
  `inventory.useMelee()` (unarmed, wax, khopesh) or `waltPilot.castHawi()`
  (staff). The pulse method is supplied by the separate approved arena engine
  work, not implemented, simulated or billed here. Until that method exists,
  the dispatcher reports unavailable instead of accidentally invoking leopard.
- `#duelObjectAction` is present only with staff (Leopardo) or wax (Guardião),
  and temporarily disabled during equipment transitions. `onObjectUse` calls
  `inventory.use()`, preserving the existing gameplay, costs, animation,
  callbacks/gates. Inventory/gear actions remain unchanged outside a duel.
- On keyboard, F invokes primary attack and R invokes Object in active duels.
  The inventory footer reflects the object action with R while equipped.
  Exploration F remains unchanged. Dialog capture blocks both.
- The four configured spells remain independent. No duplicate invocations, no
  second page. Fixes a pre-existing non-staff button disabled-style bug by
  explicitly normalizing staff requirement to Boolean.
- Auxiliary Jump remains the original controller button (2×, real remaining
  jumps) and joystick/run/bag stay at left.

## QA

- Node loadout and staff rules tests passed.
- Actual index/CSS and HUD module rendered in Chromium iPhone13 emulated
  portrait and landscape with all four equipment states. Max 11 touch targets
  >=44px, all in viewport, no intersecting boxes; tested primary and object
  callback separation, hidden/disabled object state, jump pointer, selected
  spell callback and original four-option grimoire, blocked clicks while open.
- Board uses real training room capture behind actual HUD HTML fixture. This is
  UI verification, not a gameplay/physical iPhone test. Full arena HA-WI
  playback requires the combined arena-engine integration.
