# New York flight pilot

Built from the **NYC Office of Technology and Innovation — Building Footprints** open dataset ([source](https://data.cityofnewyork.us/City-Government/BUILDING/5zhs-2jue), [NYC Open Data use policy](https://cityofnewyork.github.io/opendatatsm/publicpolicies.html)). Feature snapshot retrieved December 17, 2026: source response and exact envelope are pinned in `src/nyc-footprints-data.mjs`.

This game uses a cropped, reduced set of 110 footprint polygons with source roof heights. Footprints were simplified and converted to local metres, then fitted to the existing game-scale East River and Williamsburg Bridge. Textures, roof surfaces, terrain, collisions and the game route are adaptations, not verified navigation data or an official reconstruction. No government endorsement is implied. No personal records are included; the game uses only building outlines, public identifiers and heights. No live municipal API request occurs during play.

Open with `?realNYC=1` to pilot the new Manhattan approach; the default URL retains the earlier route during testing. The experimental flight area does not cover the five boroughs.
