# Ocean, island and movement update

This source update starts from `Arsalan-Shamsi/Transformer-game` commit `cdb58bc8c8f2bc6ad81d77a7da6cb595bb1218b7`. It contains the previous combat-engine update. GitHub source updates and live-game publication are handled separately; updating this repository does not deploy the live game.

## What changes

### Combiner casualties

Every assembled combiner retains its individual component health. Real weapon rays hit the bounds of the component they strike. When one component reaches zero health, the combiner separates immediately and the surviving members become independent active Transformers. The player returns to a surviving member when controlling that combiner; a companion combiner separates without taking control away from the player.

Survivors keep their remaining health. Combining, separating and emergency separation do not refill it. Ratchet's existing repair system continues to repair living members. The existing combined-health bonus remains, and damage and repairs are translated consistently between combined and component health. A destroyed component prevents that team from reassembling; starting a fresh battle resets the roster as before. This also handles a casualty during assembly and includes Devastator, Reflector and the other component teams.

### Titan strides

Titan walking now advances the leg animation according to distance traveled. A half-cycle covers approximately 28% of the Titan's height, with a minimum step length of 28 world metres. Walking and sprint speeds scale with size. Player, escort, mission and combat movement use the same profiles. Robot Titans also swing their legs farther, and Trypticon's beast gait has its own phase compensation. Their current transformation restriction remains in place.

### Faster jets

| Aircraft | Cruise | Boost |
| --- | --- | --- |
| Starscream, Thundercracker, Skywarp | Existing 180 km/h | Existing Mach 3, 3,704 km/h |
| Ramjet, Dirge, Thrust | 576 km/h | Existing Mach 3, 3,704 km/h |
| Other jet, Concorde, shuttle and spaceship forms; Blitzwing's jet | 576 km/h | 1,440 km/h |

Flight acceleration and deceleration reach these speeds smoothly. Escort and mission flight use the increased profiles too. Helicopters, bird forms and Omega Supreme keep their existing movement profiles. Aircraft maintain clearance above the water and trees. Fly over land or the sea bridge to select a ground form.

### Azure Ocean and Sunreach Island

The playable bounds grow to 18.5 × 13 kilometres. The original clearing, two tunnels, Eastgate City and Northwood remain connected. A deep animated ocean surrounds the mainland and separates it from a new island about five kilometres across, centered near x = 10,200, z = 0.

- Sunreach Desert has rolling dunes, sandstone mesas, rock formations, cacti, beaches and a paved highway loop.
- Titanwood Redwood Forest covers the northern and eastern island. Its 2,400 redwoods have 120–225 metre height profiles, broad layered crowns, branches and solid trunks. A winding dirt trail connects with the island highway.
- The Azure Sea Bridge connects Eastgate City's eastern street at z = 190 with the island. It has a raised road deck, approach ramps, suspension towers, piers, cables and continuous physical guardrails.
- The road graph connects the mainland, bridge and both island routes, so ground escorts can use the bridge. Aircraft can fly across the water. Open water blocks ground travel and ground-form transformations.
- The map and region HUD identify the ocean, bridge, desert, coast and redwoods. Day/night lighting and visibility extend across the enlarged world.
- Base plots on the island clear redwoods, cacti and rocks, flatten the island terrain and restore vegetation and terrain if the build is canceled. Existing base prices and floor rules apply.

From the clearing, head east through the city tunnel. In Eastgate, follow the road east along z = 190 and cross the long bridge. Approximate destinations: desert x = 9,800, z = 1,000; redwoods x = 10,400, z = -1,200.

## Run the review

Extract the complete project and open a terminal in its folder:

```sh
# Windows
py -m http.server 8000 --directory dist

# macOS / Linux
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000` in a browser with WebGL enabled and keep the terminal open. H opens the roster; M changes the game and roster modes. All Transformers includes all Titans and component teams. Existing controls remain: W/A/D/Down Arrow move, S switches teammates, T transforms, D combines/separates a component team, Shift boosts aircraft and X fires in Battle Mode.

## Verification

New focused checks:

| Command | Coverage |
| --- | --- |
| `node tests/combiner-component-health.mjs` | Component damage, health preservation, combined repairs, destroyed-member assembly lock |
| `node tests/combiner-casualty-game.mjs` | Actual Superion, Devastator and Reflector splits; independent survivors; control handoff; interrupted assembly |
| `node tests/movement-profiles.mjs` | Jet classification and distance-based Titan step profiles |
| `node tests/ocean-movement-game.mjs` | Actual Titan travel, faster Skyfire/Blitzwing, flight clearance, bridge support, water restrictions and HUD |
| `node tests/ocean-world.mjs` | Ocean/island geometry, vegetation, roads/rails, mainland-to-island road paths and reversible island base clearing |

Existing startup, world expansion, Seeker Mach 3, combat-engine game, battle combat, enemy defense, Ratchet/health, missions and base-shell checks pass. These checks use the bundled Three.js models and a stub renderer. The available preview browser reports WebGL disabled, so GPU rendering, visual appearance and live frame rate remain unverified in this environment. The new forest uses spatially chunked instancing to reduce draw calls.

## Changed modules

`ocean-layout.js` defines terrain, water, biome and bridge support queries. `ocean-world.js` builds the ocean, island, vegetation and bridge. `movement-profiles.js` shares jet speeds and Titan gait distances. Existing world, road, clearance, combat, health and character modules connect these systems to play. The implementation uses bundled code and geometry, with no paid services or external asset downloads.
