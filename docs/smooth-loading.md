# Smooth loading review

## Launch behavior

The opening screen reports actual preparation progress. Play and joint testing are unavailable until the queued work completes and the preparation screen has been visible for at least twelve seconds, followed by a settling interval after preparation. There is no fixed timeout that starts an unfinished world. Loading takes longer on slower hardware. Combat, resource consumption, traffic schedules and world time do not advance during this phase.

Character base poses get priority, followed by up to three native alternate poses per character. Titans, combiners and the cassette-player carriers keep their existing detail behavior. Megatron's held-gun form retains its special handling. The warm cache is limited to 96 MiB and four poses per eligible actor. In the checked full roster, 365 poses were prepared using about 63.7 MiB, with none skipped for memory. Any uncommon pose outside the prepared set is baked during play at a maximum of one cold actor per frame; other distant actors retain their previous proxy until their turn.

On WebGL renderers, shader compilation uses the real scene's lighting. Character geometry and prepared proxy meshes are uploaded in small offscreen batches, sharing the existing geometry and materials. Temporary holders and the offscreen render target are removed after preparation; live actor transforms and visibility are preserved. The final scene is drawn before play unlocks. New shader variants caused by later lighting changes can still require compilation.

## Work reduced during play

Unchanged distant poses reuse their existing proxy without repeatedly walking the detailed model tree. Unarmed distant characters skip invisible gun mounting, finger and joint posing. Fire and aim restore detailed models; approaching an actor restores it before its gun is mounted, avoiding a blank weapon frame. Native limb metadata is cached instead of filtering and sorting it for every gun each frame. Far follower pose updates use staggered timers. Movement, patrols, missions, health, pickups, collision, civilians and flight schedules remain active during play.

## Verification

`node tests/smooth-loading.mjs` covers preparation budgets, async completion, launch gating, minimum time, progress, errors, bounded caches, repeated proxy reuse, native visibility and offscreen API cleanup. `node tests/startup.mjs` checks the full roster's loading completion, combat/flight pause, cache budget, movement and control handoffs. Existing flight and alternate-combat checks cover those features after the change. `node scripts/package-review.mjs` regenerates the offline build; `node tests/review-bundle.mjs` exercises that exact bundle.

CPU timings use the same 480-frame scenario before and after the update: idle, a squad transformation, and driving. The fixture performs real Three.js transforms and game logic but uses a renderer stub without the normal per-object assertion overhead. These are CPU diagnostics, not browser FPS or GPU measurements. Live WebGL smoothness must be checked on the player's device; GPU rendering is unavailable in this execution environment.

## Current standalone build

Run `node scripts/package-review.mjs` to regenerate `release/Transformers-Smooth-Movement.html`, or open the included standalone file directly. It includes the airport flight operations, original-quality rendering and directional movement optimizations. See [original-quality rendering](original-quality.md) and [movement updates](directional-movement.md) for later refinements.
