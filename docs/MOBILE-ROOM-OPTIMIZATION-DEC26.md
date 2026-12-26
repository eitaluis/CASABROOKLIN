# Mobile room entry and creature loading (2026-12-26)

The iPhone user reported a Great Hall entry failure and delayed falcon/Freak appearance. This patch preserves existing visual assets and animation clips, separates Great Hall readiness from other rooms, and stages the first mobile GPU uploads behind the travel overlay. It reclaims exclusively-owned inactive-room resources in small batches, retains originals for later use, and provides visible pending/cancel and recovery paths. Repeated Great Hall static ornament geometry is instanced; no intentional visual redesign. A failed remote fridge download is replaced by the previously existing local fallback, and the resident rig exposes the expected face channel.

The companion prefetch patch buffers original falcon/Freak transfers after initial dock readiness, sequentially and without a background GPU upload. The controlled 8 Mbps transfer comparison (with prefetch complete) is documented separately; it is not a measurement of every device's total appearance latency.

## Verification
- Actual application in emulated iPhone 13 landscape WebKit (software renderer/local mirror): Great Hall first entry completed with only Hall marked ready; Training, Dock and Hall revisit also completed. First Hall entry took 28.72 s in this software rendering test; revisit 2.9 s. No reported page errors, warnings, or graphics context loss. First-entry pacing deliberately prioritizes stability over peak speed.
- An earlier iteration completed Hall, Training, Library, Bedroom and Dock with no page errors; the final iteration also removed three resident face-binding warnings.
- After leaving Training for Dock, reported GPU textures declined from 254 to 218 and geometries from 2009 to 1979 before revisiting Hall; counts vary with visible assets. This is not a guarantee of physical iPhone memory behavior.
- Unit checks: iOS room budget, dock warmup, entry and GPU budget, Hall roof/skylight/social layout, flight buffer/native view, indexed skin, resident exhibition/social. The pre-existing bedroom-annex check expects Carter's entry at z=0 and no door, contradicting the current explicit door at z=3.25 and wall; this patch does not change that geometry.
- Physical iPhone Safari retest is required; emulated WebKit is not physical-device validation.

No new flight animation is included: walking, sitting, and the existing flight remain unchanged pending approval of a body-motion donor.
