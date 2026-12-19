# Mobile stability after entry
- Technical correction only: no new visual direction, room, character model or mechanic.
- Mobile audio no longer loads and decodes the whole sound/voice library at entry. It serializes the fetch/decode pipeline with ambient audio, loads cues on demand, deduplicates overlapping cold triggers, and bounds the one-shot PCM cache to 6 MiB. Desktop keeps preloading short effects.
- Apple touch clients stay at a 0.65 render pixel ratio instead of reallocating up to 1.15 during startup; no shader sweep in the first moments, and staff warmup is deferred beyond the entry window. Staff remains available on demand through the inventory.
- The approved Innerscene CC0 satchel uses identical mesh/material bindings with the same five textures resampled 2048² → 1024² for mobile. Desktop uses the original GLB. Decoded RGBA texel estimate drops from 80 MiB to 20 MiB for those five images, excluding mipmaps/driver overhead; actual allocations may differ.
- A Linux WebKit or Chromium phone viewport is not a physical iPhone; Safari process termination on iOS cannot be ruled out by these checks.
