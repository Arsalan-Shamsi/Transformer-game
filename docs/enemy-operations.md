# Enemy island patrols and supply missions

This update builds on GitHub commit `82a8020458a77fdbaa3f1ce3f11363ee85e30d59`, including the approved G1 models.

## What changes in play

- In Battle Mode, the opposing faction deploys across the mainland and Sunreach Island. This applies to Decepticon enemies and to Autobot enemies when you play as Decepticons, with all three roster presets.
- Enemies cycle through patrols, metal collection, Energon collection and deliveries. The old stationary planning state is removed. Collecting, unloading, transforming, medical support and exhausted units still require appropriate short stops.
- Patrol routes cover the grassland, Eastgate City, Northwood Forest, Sunreach Desert and Titanwood Redwoods. A ground expedition starts near the city bridgehead and physically drives across the Azure Sea Bridge. Later assignments revisit the other landmass; city Titans stay on their own landmass. Native aircraft can cross the sea in aircraft form.
- Enemies transform for travel and return to their normal ground form to collect supplies. Stationary cassette and weapon forms use a mobile robot form for travel instead. All initial spawns remain grounded, and ordinary robots never inherit jet flight.
- Supply missions reserve actual world pickups. Metal is collected into the worker's own inventory and delivered to its faction's field depot. Crates appear as metal accumulates. Each faction has a mainland and an island depot.
- Energon pieces and purple cubes enter the collecting enemy's personal inventory. The normal proximity collector includes living enemies, with the same single-owner and height limits as teammates. Pieces remain crafting ingredients; cubes can be consumed. This update does not add an enemy refinery.
- Low-energy enemies seek available Energon and drink their own cubes at the existing 35% threshold, restoring 25% maximum energy without restoring health. Nearby healthy couriers can deliver a real cube to an exhausted living teammate. Neither resource collection nor couriers revive destroyed units.
- Self-defense and repairs can interrupt a job; the job remains assigned. Long trips no longer expire because of the old 90-second planning timer. Blocked workers reroute and release inaccessible pickups for other workers. Searching for unavailable Energon cannot cancel a bridge crossing.
- The battle panel shows how many enemies are patrolling, gathering, delivering or engaging. A targeted enemy's readout names its current task and region.

Unprovoked skirmishes still use the existing global 3–7 minute schedule. Civilian raids retain their separate 15–30 minute schedule and apply only to Decepticons. Workers and units crossing the sea bridge are not diverted into random raids. Quiet patrols do not automatically shoot nearby opponents.

Inventories stay with their owners. Depot metal persists through faction redeployment during the same battle and resets with a new experience. Free Roam disables enemy operations and releases their resource reservations. No paid service, online model or new dependency is used.

## Review the game

Run `node scripts/package-review.mjs`, then open the generated `release/Transformers-Island-Patrols.html` in Chrome, Edge or Firefox with WebGL enabled. This standalone file includes the complete game, styles and vendored Three.js; it needs no server. Choose **Battle Mode** and a roster. To find island activity, follow the eastern tunnel through Eastgate City and take the eastbound road at z = 190 across the sea bridge. H opens the roster, M changes the experience, T transforms, and X fires.

The source version still runs with `python3 -m http.server 8000 --directory dist` (Windows: `py -m http.server 8000 --directory dist`), then open `http://localhost:8000`. Run `node scripts/package-review.mjs` to rebuild the standalone HTML.

## Verification

Run these from the project folder with a current Node.js installation; no package install is needed:

```sh
node tests/enemy-island-patrols.mjs
node tests/enemy-supply-jobs.mjs
node tests/enemy-work-recovery.mjs
node tests/enemy-work-game.mjs
node scripts/package-review.mjs
node tests/review-bundle.mjs
```

The island simulation uses the real world layout, road graph and battle movement to check physical bridge crossings in both directions for both factions. Supply tests check real pickup ownership, metal deliveries, inventory conservation, energy use and courier recovery. Recovery tests cover blocked resources, stationary alternate forms and unavailable supplies. The game integration test uses the actual Season 1 models and mission services, including faction handoffs, casualties and Free Roam cleanup. The packaged bundle also runs through startup and island deployment checks.

Existing combat, repairs, inventories, last-survivor control and convoy checks cover the surrounding systems. These tests exercise Three.js objects with a stub renderer; GPU/WebGL appearance has not been visually verified for this update.
