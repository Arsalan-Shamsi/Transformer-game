> Historical review notes. The current build preserves the original graphics settings; see [original quality](original-quality.md) and [directional movement](directional-movement.md).

# Smooth gameplay review

This revision addresses ongoing per-frame work in the Extended Loading build. GitHub and published builds were not updated.

- Cached distant actors update only their root/proxy render matrices. Explicit socket/weapon world queries and detailed restoration still work.
- Stable distant actors reuse prepared poses; their movement, mission orders, forms and combat logic continue. Active transformations and aiming continue to animate.
- Full detail returns at 65 m and remains until 80 m, preventing repeated switching at the boundary. Sustained load can tighten these distances to 55/70 m. The selected character stays detailed.
- Follower collision spacing values and actor lists are computed once per frame. Nearby separation retains its original radii, including Titans.
- Static scenery skips repetitive matrix updates. Cars, people, fountains, workshop marker, aircraft, flight effects, trains, and moving lights retain live transforms. Visibility, materials and instance buffers remain editable. Scenery roots are fixed in world space; call `renderOptimization.restore()` before moving a frozen scenery branch.
- Rendering starts at at most 1.25 device pixels per CSS pixel and adapts between 0.7 and 1.5 as supported by the display. Resolution drops only after sustained slow frames and rises after sustained recovery. This reduces pixel load without changing movement timing or controls.
- Existing 12-second startup, two-second settling interval, 365 prepared poses, world views, and preparation memory limit remain.

## Validation

Checks cover cached-pose correctness and zero idle bakes, dynamic world transforms, explicit hidden socket queries, same-frame nearby detail/guns, adaptive resolution stability/recovery, startup, movement, following, model transformations/combining, headlights, battle lifecycle, airport/railway driving, and standalone offline packaging.

The existing headlights integration test assumed that 135 simulated frames completed every classic transformation. It also failed on the previous build: current transformations take 2.2 seconds or more. It now waits, with a bounded deadline, for the real transformation completion before checking lamps.

## CPU benchmark

Run `node tests/benchmark-runtime.mjs`. This uses the same game and Three.js matrix updates with a renderer stub, excluding WebGL drawing and the exhaustive per-object assertions used by the regular correctness fixture. It samples 100 frames per scenario. Detailed results are in `runtime-benchmark.json`.

These are CPU measurements, not rendered FPS. Actual GPU performance and smoothness on the user's device were not verified; this environment has no usable Chromium executable.

## Deliverables

Open `release/Transformers-Smooth-Gameplay.html` directly; it includes all assets and does not require a server. To rebuild, run `node scripts/package-review.mjs`.
