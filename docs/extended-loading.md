> Historical review notes. The current build preserves the original graphics settings; see [original quality](original-quality.md) and [directional movement](directional-movement.md).

# Extended loading review

Extends the existing Smooth Loading build without publishing or changing GitHub.

- Startup lasts at least 12 seconds; unfinished work can extend it further.
- Graphics get at least two seconds to settle after the final preparation job.
- Preparation runs one job per animation frame by default, keeping the loading UI responsive between jobs. Individual synchronous jobs can still exceed the frame budget.
- Sixteen offscreen scenery views cover the grassland, city, neighborhood, shops, airport, rail station, sea bridge and island. They reuse a temporary 32-pixel render target and preserve the player's camera.
- Existing character pose preparation, memory limit, GPU uploads and async shader compilation remain active.
- Play stays locked and combat/transport schedules stay paused until every job and both timing gates finish. Progress reaches 100% only at readiness.

Validation: loading timing, late asynchronous completion, progress, offscreen render setup/cleanup, camera preservation, model caches, game startup/movement/control handoffs and packaged offline bundle.

This reduces cold-start work. It does not guarantee a particular frame rate on the player's hardware. Actual WebGL/FPS verification was unavailable here because the installed Chromium launcher has no browser executable.

Run:

    node tests/smooth-loading.mjs
    node tests/smooth-loading-game.mjs
    node scripts/package-review.mjs
    node tests/review-bundle.mjs

The standalone output is release/Transformers-Extended-Loading.html. It includes all dependencies and can be opened directly.
