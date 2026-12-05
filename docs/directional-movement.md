# North/south movement update

The user reported residual stutter only while moving north/south, with the original graphics restored. This update targets movement CPU work; it makes no rendering-quality changes.

## Findings

Directional movement profiling identified full-squad formation work as a major CPU cost. Off-road formation updates scanned all teammates for repulsion and again for separation. The existing vehicle-weapon pose path also updated each detailed actor's entire world-matrix subtree twice per frame, even though the renderer and muzzle/aim queries update the required transforms.

A separate road-query and view-submission check was used to assess other hypotheses. The observed ground movement did not trigger global road-query fallbacks; road lookup time was small. No road, terrain, camera or graphics changes were made for those hypotheses.

## Changes

Formation peers use a reusable spatial index. The original spacing radii, height checks and roster order remain. Titans are always considered. Index positions update after each actor moves. Separation re-queries if a push crosses into another cell and examines only later roster entries, reproducing the original sequential collision behavior. Numeric cell maps and reused buffers avoid allocating a fresh neighborhood structure per teammate.

Vehicle weapon poses update the model matrix without twice traversing its full hidden/detail subtree. Explicit muzzle and aiming queries still refresh the transform paths they require; the renderer retains its normal scene-matrix update.

Original resolution (device ratio capped at 1.7), 115 m actor-detail range, colors, materials, lights, shadows, geometry, animations, populations, controls and encounter schedules are unchanged. The repository source update is separate from publishing a live version.

## Verification

- Exact arithmetic parity for dense and sparse formations, coincident actors, vertical separation, giants/Titans, chained pushes across cells, roster ordering and world clamping.
- A 640-frame movement run per direction compares the player and every follower's positions, velocities and gait values byte-for-byte against the previous Original Quality build. All four trajectory hashes match.
- Alternate-weapon checks cover native cannon origins, mounted pods, recoil, flashes, transition guards, turret aiming, aircraft, Megatron's held gun, tank armor and live NPC/companion fire.
- Startup, cached poses, nearby detail restoration, convoy/roof behavior, battle lifecycle and offline standalone packaging are checked with the existing game fixtures.

`directional-movement-benchmark.json` records the CPU results and method. Those are approximate local Node logic/matrix timings, not GPU FPS or a guarantee for every computer. Actual rendering on the user's device still needs trying.

Open `release/Transformers-Smooth-Movement.html`. Rebuild with `node scripts/package-review.mjs`.

## Local directional CPU samples

| Direction | Previous median | New median | Previous p95 | New p95 |
| --- | ---: | ---: | ---: | ---: |
| north | 17.94 ms | 14.56 ms | 25.56 ms | 22.46 ms |
| south | 16.27 ms | 12.4 ms | 17.62 ms | 14.12 ms |
| east | 16.45 ms | 13.0 ms | 19.44 ms | 15.98 ms |
| west | 16.5 ms | 12.82 ms | 18.98 ms | 15.03 ms |

Single-run CPU samples include test instrumentation and exclude GPU drawing. The complete report includes maximum outliers; these measurements do not guarantee a frame rate on another computer.
