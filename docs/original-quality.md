# Smooth rendering at the original quality

The previous Smooth Gameplay build reduced resolution and changed character detail at 55–80 m. This build restores the earlier appearance and disables those automatic reductions.

## Restored settings

- Device pixel ratio is fixed at `min(devicePixelRatio || 1, 1.7)`, exactly as in Extended Loading. Slow frames cannot lower it.
- Characters use the original 115 m detail threshold. The selected character and aiming actors retain their original detailed treatment.
- Original material colors, metalness, roughness, emissive/glow properties and textures remain. There is no new flattened material or color conversion.
- Tone mapping, exposure, output color space, lights, fog, geometry, 2048-pixel soft shadow map, normals, HUD and controls retain their prior settings.
- Existing startup preparation and the 96 MiB prepared-pose budget remain.

## Performance changes that preserve the appearance

The CPU fixes from Smooth Gameplay remain: static-world transform caching, proxy-only matrix updates for distant cached poses, reuse of stable distant poses, and cached follower spacing data.

Repeated opaque scenery uses the exact original geometry and material in spatial instance batches. In this world, 1,238 source pieces form 148 batches. Original objects remain available to collisions, raycasts, clearing and inspection. Transparent, clearable, animated and signal-changing objects are excluded. Visibility is temporarily changed during drawing and restored in `finally`, including renderer errors.

The original animated civilian rigs also retain every visible part and their motion. Their 6,085 repeated opaque parts form 30 batches sharing the original geometry/materials. Matrices are taken after the same single scene update that Three.js normally performs. Hidden or removed civilians leave no ghost instances. Changed materials, mirrored parts and sheared normals fall back to the original mesh. No civilian, car, aircraft or train population is reduced. The submitted source-part totals are whole-world figures, not measured per-camera draw counts or GPU FPS.

Traffic broad-phase queries discard only impossible interactions. The existing steering, signal, braking and movement equations still run. HUD values update immediately when changed, without recreating identical text every frame.

## Validation

`original-quality-parity.json` records a deterministic comparison against Extended Loading after the same startup/movement/control input sequence. All 21,225 visible render objects match in geometry buffers, material properties, world transforms and render flags. Camera, background, fog, game clock and all 1,014 HUD elements match as well. Separate batching tests verify original vertex transforms, surface normals, materials, emissive values, shadows, visibility and cleanup during optimized draw submission.

The spatial-query simulation matches its exhaustive reference exactly over 700 frames, covering zero-duration frames, traffic crossings/braking, cell changes, congestion, large actors, panic and incapacitated civilians.

Game checks cover startup, prepared poses, nearby detail/gun restoration, transformations, driving, firing, combining/separating, cassette ejection, night headlights, builder visibility, battle lifecycle, protected transport areas, boarding/rail driving and standalone packaging.

This is scene-data and logic verification. A browser connection to the local build was unavailable, so pixel screenshots and actual GPU frame rate were not measured. CPU benchmarks use a renderer stub with real Three.js scene-matrix work; they are not GPU FPS estimates.

## Run and rebuild

Open `release/Transformers-Original-Quality.html` directly. All dependencies and styles are included. Rebuild with `node scripts/package-review.mjs`.

Targeted checks:

    node tests/runtime-performance.mjs
    node tests/scenery-batches.mjs
    node tests/civilian-batches.mjs
    node tests/civilian-spatial-parity.mjs
    node tests/smooth-loading-game.mjs
    node tests/g1-models-game.mjs
    node tests/headlights-personality-game.mjs
    node tests/battle-game.mjs
    node tests/transport-game.mjs
    node tests/review-bundle.mjs

CPU sampling: `node tests/benchmark-runtime.mjs`. Historical CPU reports refer to their named builds; the original-quality benchmark is recorded separately.

## CPU sample with original quality restored

| Scenario | Reference median | New median | Reference p95 | New p95 |
| --- | ---: | ---: | ---: | ---: |
| all-cast idle | 42.55 ms | 17.03 ms | 79.49 ms | 20.73 ms |
| all-cast driving | 45.26 ms | 17.07 ms | 58.65 ms | 25.73 ms |
| s1 idle | 12.42 ms | 9.97 ms | 18.55 ms | 14.44 ms |

These single-run local CPU samples are approximate. See `original-quality-benchmark.json` for the method and detailed counters. They do not measure GPU frame rate.
