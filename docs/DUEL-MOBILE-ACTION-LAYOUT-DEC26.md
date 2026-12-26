# Mobile duel primary action and jump layout (26 December)

The owner explicitly requested the two existing actions to trade prominence in
the phone's duel HUD. The previous approved four-slot layout, joystick,
inventory, grimoire, character, assets, spell effects, and camera stay intact.
This is an interface preference, not a depiction of a new canonical object:
the books/HQs do not specify button layout. The current approved HUD and original
UI glyphs are the visual basis; no external asset is used.

- The existing item/combat button now sits in the large right-thumb circle.
  Its actual inventory callback is unchanged. With hands free or khopesh, the
  existing melee action is invoked; with staff, the existing item-use action
  transmutes the staff (subject to the existing gates); with wax the guardian
  action remains. The dynamic central caption and icon identify the action.
  Do not describe this as new universal staff-melee gameplay.
- The existing controller jump button sits in the small separate lower-right
  auxiliary circle, preserving its live remaining-jumps badge.
- The four independent spell buttons retain their original callbacks, icons, assignment
  dialog and keyboard shortcuts. Leopard and Guardian were removed from the
  spell picker because the central contextual action already handles them.
  Legacy loadouts preserve the valid unique spells in place and fill removed
  duplicates/item actions with unused defaults. Minor slot 2 spacing keeps the touch targets
  apart. Desktop, exploration and flights retain their prior layouts.
- Cache token of the changed CSS updated in index.html.

## Proposed, not implemented

Two pages, four configured slots per page. Page 1 defaults to A'MAX, HA-DI,
N'DAH and L'MUN; second page contains four empty spaces. HAH-RI and TAS
are candidates only, not active. No duplicated or invented spells. A two-state page toggle sits above
the skill wheel; the book configures all eight slots. User approval required
before production. The visual board is an HTML mockup over an actual training
room capture, not a screenshot of functional pagination.

## Verification

- Updated duel loadout tests passed, including legacy migration and each contextual action.
- Actual index/CSS + duel HUD module tested in Chromium iPhone 13 emulation in
  both portrait and landscape: all 10 visible touch targets at least 44px,
  within viewport, mutually non-overlapping. These are layout checks, not
  physical iPhone validation.
