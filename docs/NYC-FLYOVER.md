# New York flight pilot

Built from the **NYC Office of Technology and Innovation — Building Footprints** open dataset ([source](https://data.cityofnewyork.us/City-Government/BUILDING/5zhs-2jue), [NYC Open Data use policy](https://cityofnewyork.github.io/opendatatsm/publicpolicies.html)). Feature snapshot retrieved December 17, 2026: source response and exact envelope are pinned in `src/nyc-footprints-data.mjs`.

This game uses a cropped, reduced set of 110 footprint polygons with source roof heights. Footprints were simplified and converted to local metres, then fitted to the existing game-scale East River and Williamsburg Bridge. Textures, roof surfaces, terrain, collisions and the game route are adaptations, not verified navigation data or an official reconstruction. No government endorsement is implied. No personal records are included; the game uses only building outlines, public identifiers and heights. No live municipal API request occurs during play.

Open with `?realNYC=1` to pilot the new Manhattan approach; the default URL retains the earlier route during testing. The experimental flight area does not cover the five boroughs.

Street/depth pass sources: [NYC OTI Roadbed](https://data.cityofnewyork.us/Transportation/NYC-Planimetric-Database-Roadbed/i36f-5ih7), via [public NYC DOT Road Bed layer](https://a841-dotweb01.nyc.gov/arcgis/rest/services/GAZETTEER/NYCDOTBaseMap_Light/MapServer/24), and [NYC Building Footprints](https://data.cityofnewyork.us/City-Government/BUILDING/5zhs-2jue). Curbs, crossings, facade details, and atmospheric treatment are artistic adaptations. Distant buildings sample real roof heights and approximate bounds, not exact surveyed roofs; they are backdrop beyond the currently connected flight region. The two banks are local fit and not intended for driving/navigation. See scripts/bake-nyc-street-depth.py for the data bake.

Near material detail: Poly Haven [Brick Wall 001](https://polyhaven.com/a/brick_wall_001) and [Asphalt 01](https://polyhaven.com/a/asphalt_01), CC0. Local 512 px grayscale adaptations, no runtime CDN use; two mipmapped images total under 90 KB. Near-depth windows and masonry are interpretive, not depicted in the city footprint dataset.

Non-colliding urban ground below the Roadbed uses [NYC DCP Borough Boundaries, water excluded](https://data.cityofnewyork.us/City-Government/Borough-Boundaries/gthc-hcne), clipped and fitted to the authored quay. Existing physical shore collisions and flight limits are unchanged. The grey void under distant towers is no longer filled by road ribbons alone.
