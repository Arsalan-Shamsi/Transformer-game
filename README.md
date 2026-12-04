# Airport and Astrotrain railway

Eastgate now has a mainland airport southeast of the city and a rail station southwest of it. The airport includes a terminal, control tower, hangar, parked airliners, gates, taxiways and a lit runway. The station's glowing **Astrotrain / Locomotive Bay** boards Astrotrain onto a continuous double-track loop after he transforms. **W / Up** accelerates, **Down** reverses, **Space** brakes, **Shift** boosts, and changing form releases the rail lock. Two passenger services and a freight train travel the parallel track, stop at the station, depart and return. See [the transport guide](docs/transport.md) for directions, controls and checks.

The airport and railway update is included in this source. To create a standalone copy, run `node scripts/package-review.mjs`, then open `release/Transformers-Transport.html` in a browser with WebGL enabled. For Codespaces, use the source server command below.

# Eastgate shopping district

Drive north from Eastgate City along either outer avenue to a new mainland shopping district. Three malls and three grocery stores have signed storefronts, parking lots, promenades, 48 walking shoppers and 16 additional civilian vehicles. The connected district is larger than Willowbrook and smaller than Eastgate City, with solid buildings, rooftop landing surfaces and night lighting. See [the shopping district guide](docs/shopping-district.md) for directions and checks.

In Codespaces, run `python3 -m http.server 8000 --bind 0.0.0.0 --directory dist` from the repository root, then open forwarded port **8000** in your browser. If you already have the game open, stop the previous server with **Ctrl+C**, run `git pull --ff-only`, restart the server, then refresh the game tab.

# Willowbrook neighborhood and weapon upgrades

Eastgate City now connects to Willowbrook Avenue, with small and large houses, sidewalks, walking residents and a large white mansion at the end. Visit Dr. Vale outside the mansion and press E to exchange player-earned enemy defeat tokens for upgrades to the current Transformer's weapon. HIT/MISS messages use actual shot results near the top center of the screen.

Use the source launch commands below to play. To make an offline copy, run `node scripts/package-review.mjs`, then open the generated `release/Transformers-Transport.html` without a server. Autobots earn one token per Decepticon defeated; Decepticons earn one per Autobot defeated; one upgrade adds 10% of the weapon's original damage, up to ten levels. See [the Willowbrook guide](docs/willowbrook.md) for the route, controls, rules and checks.

# Enemy island patrols

Enemies now patrol both landmasses, drive across the sea bridge, and collect real metal and Energon into their own inventories. They deliver metal to field depots and can bring Energon to exhausted teammates. The old stationary planning state is removed; attacks retain their rare schedule. This applies to either opposing faction and all three roster presets.

Use the source launch commands below to play, then choose **Battle Mode** and a cast. For a standalone copy, run `node scripts/package-review.mjs` and open the generated `release/Transformers-Transport.html` in a browser with WebGL enabled. That generated file needs no server. See [the enemy operations guide](docs/enemy-operations.md) for behavior, routes, checks and limits.

# G1 model update

The playable game now uses the approved showroom designs: G1 robot silhouettes, distinct car and truck bodies, and different folding sequences for each vehicle family. Optimus and existing tank/jet forms are retained. Weapon grips, rolling wheels, cassettes, combiners and distant-model rendering are connected to the new rigs. See [the G1 model guide](docs/g1-models.md) for details and checks.

# Alternate-mode combat update

This source update adds firing from armed alternate modes on both factions, plus 25% extra maximum health in tank and drill-tank forms. It starts from GitHub commit `c8467736e8c44e1fbf3ac8bcc54301968b9dff70` and includes the ocean, island, longer Titan strides and combiner-casualty update. Updating this repository does not publish or change the live game.

To review it, extract the complete project and open a terminal in this folder. On Windows run `py -m http.server 8000 --directory dist`. On macOS/Linux run `python3 -m http.server 8000 --directory dist`. Open http://localhost:8000 in a browser with WebGL enabled. Keep the terminal running while playing. Opening index.html directly from a file browser will not load JavaScript modules correctly.

In Battle Mode, X or the Fire button shoots from an armed alternate form. Hold Shift and move the pointer to aim a tank's turret, then click or press X to fire. Aircraft show the actual cannon direction with a targeting square; X fires while Shift remains boost. Megatron's held gun uses his fusion-cannon damage and fires from its own barrel. Tank transformations preserve the percentage of health remaining, so transforming repeatedly cannot repair damage. See [the alternate-mode combat guide](docs/alternate-mode-combat.md) for coverage, balance and checks.

S and the Switch button cycle living, available teammates in the current faction. If you are the last survivor, you keep control and the squad panel says so; destroyed teammates are not reported as busy or waiting for Ratchet. Internal mission and casualty handoffs reject opposing-faction and destroyed characters. Temporary support medics stay outside the switch cycle, while deliberate faction buttons and roster selections still work. Reused character slots retain only their current robot model. Run `node tests/last-survivor-switch.mjs` for the Galvatron/Ratchet and Autobot regressions.

To reach the new island, take the east tunnel into Eastgate City, then follow the paved road east from the city at z = 190 onto the Azure Sea Bridge. The bridge leads to Sunreach Island, with a desert highway and a dirt trail through Titanwood's giant redwoods. Aircraft can cross the ocean directly. H opens the roster; choose All Transformers to try the Titans and all combiner teams.

In Battle Mode, losing a component forces an assembled combiner to separate immediately. Its surviving members stay playable with their own remaining health. Titans take distance-based, much longer steps. Other jets cruise at 576 km/h and boost to 1,440 km/h; Starscream, Thundercracker and Skywarp keep their established flight speeds. See [the update guide](docs/ocean-expansion.md) for details and checks.

The existing code-only combat engine, missions, repairs, inventories, roster choices and bases remain included. The engine uses local sight, short-term memory, cover, flanking roles, bounded obstacle navigation and actual weapon rays, with no model/API requests or extra dependencies. See [the engine guide](docs/combat-engine.md) for tuning and verification. Further GitHub uploads or live publication wait for the player's explicit go-ahead.

---

# Transformers · Grassland

A self-contained static Transformers game with a grassland, connected city and forest, day and night, articulated transformations and two factions. On startup, choose the main G1 cartoon/1986 movie cast (61 Autobots and 48 Decepticons), or All Transformers (all 184 individual characters and nine combined forms already added). Every model is preloaded; presets filter deployment and selection without deleting any character. Three.js is vendored locally, with no runtime network requests or player data storage.

## Play

- Choose a roster on the starting screen. M or the roster-mode button reopens it; Escape resumes a running game. Choosing a preset resets the selected faction in the clearing. The game pauses while this screen is open.
- H opens the searchable character roster, filtered to the selected preset.
- Select Optimus Prime or Blitzwing with the top-left buttons (keyboard: 1 / 2; while controlling Soundwave, 2 is reserved for his Rumble ejection chord).
- Both sides: W / A / D / Down Arrow move or drive. S (or the Switch button) hands control between teammates; repeat key presses are ignored, and switching waits until transformation finishes. Down Arrow reverses or reduces jet throttle.
- S cycles all deployed teammates in the selected faction and preset. Stored cassettes enter this cycle after ejection, and combined teams use their combined form until separated.
- Both Decepticon tanks can pivot in place.
- T or the Transform button: transform the Autobots between robot and vehicle forms, choose Megatron’s robot, gun or tank form, toggle a Seeker between robot and jet, or cycle Blitzwing through robot → tank → jet → robot. Seekers have gray/red, blue, and black/purple color schemes respectively. New Autobots have white/green/red racing colors, ambulance markings and roof lights, and a yellow compact body with short horns respectively.
- The form buttons select any form directly. Transformations lock repeat commands until complete.
- Hold Shift: sprint / boost. Space: brake on the ground.
- Jet: W / Down Arrow throttle, A / D turn, Space climb, C descend. Touch flight buttons are available on smaller screens.
- Jets take off automatically. Selecting a ground form first lands the jet, then performs the transformation. Seekers fly in formation while tanks remain on the ground. Switching between airborne jets preserves flight; switching Blitzwing's jet to Megatron first lands Blitzwing and transforms him into a tank. Switching sides returns the squad safely to the clearing in robot form.
- Drag the scene: orbit the camera. Scroll: zoom.
- Home: return to the clearing (after a transformation or ejection finishes). Touch direction buttons are available on smaller screens.
- Hold 2 (or numpad 2) and click the house/Build button, or hold 2 and press Home: create a separate three-floor base with a solid metal roof, stairs, a large sliding entrance and a road. Its location, coordinates and a world map appear for five real seconds, then the game returns to the same Transformer. First construction uses the existing 1,000 + 25,000 + 50,000 EC prices (76,000 EC total); subsequent uses show the saved base for free. Escape closes the location view early. The manual base is preserved.
- Sound and fullscreen can be toggled at the upper right.

The static entry point is `dist/index.html`. Serve the `dist` directory through a local HTTP server or your static host.

Three.js is distributed under the MIT license; see `dist/vendor/LICENSE.three.txt`.

## Checks

Run `node tests/autobots.mjs` and `node tests/companions.mjs` for startup, finite transforms, each five-character control cycle, initial squad spawn, position preservation, formation following, every new Autobot's walking/driving/steering/reverse and both transformation directions, every Seeker's flight and landing, ground/air handoffs, and faction changes. The harness covers zero-duration frames from Three.Clock; it does not verify WebGL rendering.

## Soundwave and Megatron gun mode

The Decepticon cycle continues after Skywarp with Soundwave → Ravage → Laserbeak → Rumble → Frenzy → Blitzwing. Soundwave folds into a small cassette-player form; the four companions fold into smaller tapes. Tape mode stays stationary, and T restores the deployed form. Laserbeak flies when deployed and lands before folding into a tape.

Megatron's robot-mode T action selects Gun; his Tank and Gun form buttons remain available. Gun transformation chooses the nearest visible teammate with a hand rig, lets that teammate finish unfolding, attaches Megatron to that hand, and automatically transfers control to the holder. Ravage and Laserbeak are excluded from holding because they have no hands. The weapon follows the arm animation; deliberate S switching keeps it with its original holder. The holder stays in robot form until G (or Return to Robot) detaches Megatron and animates him back to robot form nearby. Changing factions clears the attachment and pending transitions safely.

Run `node tests/soundwave-gun.mjs` for shrink/expand, all cassette forms, flight/landing, nearest eligible holder selection, automatic control transfer, hand attachment during movement, return animation and faction cleanup. This supplements the existing Autobot and flight/companion regressions.

## Soundwave chest ejection

Ravage, Laserbeak, Rumble and Frenzy begin as small tapes inside Soundwave's chest. Stored and currently ejecting cassettes stay out of the S cycle and cannot be picked as Megatron's holder. While controlling Soundwave in robot mode, R ejects Ravage, L ejects Laserbeak, holding 2 then pressing R ejects Rumble, and F ejects Frenzy. The 2+R chord also works with R pressed shortly before 2; R waits 180 ms to disambiguate that combination. Soundwave's modifier does not trigger the Decepticon faction shortcut. Repeated presses cannot duplicate a character.

The hinged chest door opens, the chosen tape launches from its actual stored position, unfolds, and joins the followers and S cycle. The four on-screen ejection buttons expose these actions on touch devices. Changing factions cancels unfinished launches and restores chest storage. Home replaces the previous R reset binding. Run `node tests/ejection.mjs` to verify the controls, both chord orders, storage, door motion, deployment, reset conflicts, repeats and cancellation.

## Roster presets and trailer grip

Classic selects a curated main G1 cartoon cast, including the 1986 animated movie, with complete available component teams. All Transformers preserves the entire existing roster, including the Titans and later additions. This expanded option does not claim to add new movie or cartoon characters. Presets apply consistently to spawn, H search, S switching, combined forms and cassette shortcuts. Both factions remain selectable in either preset.

Optimus’s trailer uses a rigid kingpin and rolling axle constraint, with small movement steps instead of time-smoothed yaw. Its tires resist lateral sliding, turn inside the tractor’s path, roll in reverse, stop without drifting, and follow terrain/roof height. The truck camera is raised and pulled back to see over the trailer.

Run `node tests/trailer-grip.mjs` for tire paths, stationary grip, reverse, slope contact, both winding roads and tunnel entrances. Run `node tests/roster-modes.mjs` for menu pause, both classic factions, full S cycling, excluded selection/ejection guards, full-roster restoration and truck camera framing. These use actual Three.js models and stub the WebGL renderer; live WebGL rendering remains a separate check.

## Missions, supplies, inventories and vitals

J opens mission control. Teammates can gather metal, gather Energon pieces, make Energon, or patrol the clearing, forest or city. They transform and travel independently. Metal missions deliver three loads to the metal reserve; Energon pieces remain in the collecting worker’s inventory. Patrols visit six checkpoints before returning. Selecting a worker through H recalls them and retains their supplies.

Hold 2 (or numpad 2) and press T to remotely toggle Omega Supreme between robot and rocket-base forms while keeping control of the current Autobot. A remotely deployed base holds its location until recalled. Standalone 2 still selects the Decepticons; Soundwave and Blaster retain 2 + R. An on-screen Omega command button provides the same action. The command works in both roster presets.

I opens the inventory drawer, with separate metal, Energon piece and purple cube counts for each Transformer. The resource counters beside Missions show the controlled Transformer’s inventory. The metal reserve is shown separately in mission control. Inventories stay with their owners across S switching, factions and roster presets; Collected Energon remains in its owner’s inventory; finished refinery output waits in physical stacks until picked up.

World Energon pieces and cubes collect automatically within 3.2 metres horizontally and four metres vertically. The closest active Transformer claims each resource exactly once, with deterministic tie-breaking. Other members can claim a mission-targeted resource; that mission then finds another available item. Airborne jets cannot collect items far below them. Energon inventory has no pickup capacity limit.

A teammate at 35% energy or lower drinks one of their own cubes, restoring 25% maximum energy, capped at full. They never consume another member’s inventory. The controlled Transformer retains manual Q/Drink Energon control. Nearby ground cubes first enter their collector’s inventory. Inventory supplies are data only: no metal, pieces or cubes are attached to a Transformer’s hands or body. Drinking uses a brief absorption pulse. Ratchet still responds if someone has no energy and no usable personal cube.

Make Energon sends Hound, Mirage and Bluestreak to Omega Supreme. Each uses an inventory piece (gathering one first if needed) and walks to the base’s intake. E near an active base also feeds one of the controlled Transformer’s pieces into the refinery. Processing takes 3.5 seconds; an unfinished piece is refunded if the base closes or the contributor leaves.

Each processed piece creates one purple cube at a physical outlet on Omega’s base. The cube slides out into a three-high stack. Additional stacks spread around the base; collecting a lower cube lets the others settle down. Produced cubes never respawn, and remain in the world if Omega returns to robot mode. They enter personal inventory only after collection from a stack. A brief emergence delay and staggered pickup prevent one nearby character from instantly sweeping up an entire batch; when several characters are nearby, pickups favor those who have collected fewer cubes from that refinery.

When the commander is stationary for four seconds and the base is held deployed, up to three free teammates volunteer to bring their own inventory pieces to the intake. They process up to three pieces per visit and then rejoin the squad. Existing missions are never interrupted. Free teammates needing a cube reserve can also go to the stacks and collect one. E otherwise accepts civilian gifts, picks up metal or deposits metal at the reserve. The metal reserve remains separate from personal Energon inventories.

All 184 individual Transformers and nine combined forms have individual health and energy capacities. Energy remains slow: about 3.3% per minute of continuous movement, 1.2% at idle. Ratchet stabilizes a stranded Transformer for six seconds and restores 35% energy, with a personal emergency reserve if he is depleted himself. Combat damage and death remain for the later update.

`node tests/energon-inventories.mjs` checks closest ownership, single claims, both factions, height limits, private drinking, autonomous use, personal crafting and cancellation. `node tests/inventory-controls.mjs` checks actual remote transformation/return, inventory UI, E refining, S ownership, independent cube use, standalone 2, original 2 + R, numpad 2 and both presets. `node tests/missions.mjs` covers vitals, metal/piece gathering, production, rescue and cancellation. `node tests/missions-production.mjs` runs the real Omega/three-worker transformation and walking loop, checks empty hands, and verifies a physical three-high output stack. The harness stubs WebGL; live browser rendering remains a separate check.

`node tests/refinery-stacks.mjs` checks output animation, stack geometry and gap settling, output conservation, fair pickup and no inventory models. `node tests/refinery-idle.mjs` verifies autonomous input delivery, busy-worker exclusion, cancellation/refund, persistent outputs and separate player/teammate shares.

## Base building

The house button in the bottom-right telemetry panel, or B, opens the builder. All Transformer models are hidden and gameplay timers pause. Both stages use a free-moving perspective 3D camera: WASD / arrows move, Shift moves faster, Space / E rises, C / Q lowers, and dragging empty ground or right-dragging looks around. Scroll or the +/− buttons move along the viewing direction; Frame base returns to an elevated view that keeps the plot clear of the editor panels. Touch screens have movement and height buttons. T has no action in the editor.

Drag any of the four gold corner handles to resize a true square, or drag the center to move it. Handles have a fixed screen size and a generous screen-space grab area; dragging uses a plane at the grabbed handle's height with an offset to prevent jumping. The size slider supports 80–600 metre sides. The first top-center Verify preserves the camera and spends 1,000 EC to prepare a new footprint: it clears trees, grass, shrubs and rocks, flattens the pad, and automatically builds a metal ground floor, a complete perimeter, a faction-sensitive hangar gate and an access road to the nearest reachable external road. City buildings and the mountain ring remain protected. Re-verifying an unchanged footprint is free. Cancel restores the prior landscape and committed credits.

Automatic perimeter wall sections have 5,000 HP each and stay inside the exact plot boundary. Each storey is 44 metres high; the ground gate has a clear opening 32 metres wide and over 37 metres high, enough for ordinary robots, road vehicles and Omega Supreme. Doors begin opening at a distance and stay open while occupied. Metal floors have 50,000 HP and stairs have 25,000 HP. Floors, slabs, walls, stairs and door panels use physical collision; short swept checks prevent fast vehicles from crossing a wall in one frame.

The Second floor button beside Verify automatically adds the next metal slab, its perimeter walls and a two-flight staircase. It costs 25,000 EC for floor two, 50,000 for floor three, 100,000 for floor four, doubling thereafter. Stairwells are actual openings in upper slabs, with traversable steps and landings for ascent and descent. The editing-floor selector reveals the selected level and hides levels above it while building; the free camera moves to the selected level. Undo and Cancel roll back floor purchases. The camera, controls and release-to-place behavior remain available for every floor.

You start with 1,000,000,000 Energon credits. Older saved bases receive the full billion once, with their structures and health preserved; subsequent saves retain the remaining balance. Normal wall: 500 EC, 5,000 HP, 12 × 8 × 1.5 m. Defense wall: 5,000 EC, 50,000 HP, 12 × 10 × 3 m, with a brick core and Cybertronian steel. Big wall: 2,500 EC, 25,000 HP, 60 × 40 × 7.5 m—five times the normal wall’s dimensions. Mega wall: 100,000,000 EC, 5,000,000 HP, 30 × 28 × 6 m, with heavy steel and brick armor. Sliding door: 7,500 EC, 40,000 HP, 20 × 14 × 3 m.

Choose a catalog piece and click the selected floor to place it. R rotates by 90 degrees. Select lets you move, rotate or remove custom pieces; automatic floors, stairs and perimeter sections follow the base dimensions. Pieces must fit inside the perimeter, avoid other pieces and leave the stairwell clear. The final top-center Verify commits the layout, restores the squads, and grounds nearby actors on the new floor. Multi-storey layout, wall damage, destroyed shell sections and remaining credits save in this browser with migration from older bases.

Resizing or moving a previously built base carries its custom pieces into the new footprint. Pieces that need adjustment move to the nearest valid space; any that cannot fit receive their normal health-adjusted removal refund. The preparation status and final notice report these changes. Final Verify also repairs stale invalid placements, so older pieces cannot trap the builder in its placement stage. Extra Verify clicks after completion have no effect. Cancel still restores the committed layout and wallet.

Walls and closed door panels block movement; ground companions route around walls and through openings. A door opens for the currently selected faction, including responding medical support, and stays open while someone is in its opening. Its steel panels telescope into the frame. Walls and doors retain their targeted health readout; floors and stairs keep their health and collision but hide their floating bars and aimed HP labels during normal play. The builder can still inspect those structures. Omega Supreme’s existing laser damages structures by 1,200 HP per shot. At zero health, the structure is removed from rendering, collision, navigation and laser targeting. Removing a damaged structure while editing refunds the undamaged fraction of its price.

`node tests/base-building.mjs` checks square resizing, both Verify stages, prices, 5× dimensions, credit accounting, placement validation, undo/cancel, faction doors, collision, destruction, save/load, cannon hits and navigation through a gate. `node tests/base-building-game.mjs` checks the actual house button, hidden/restored squads, paused timers, camera, pointer corner dragging, credit spending, keyboard cancel, faction changes and narrow-screen camera fitting.

`node tests/base-shell.mjs` checks automatic clearing and exact geometry, prices and doubling, physical hangar clearance, connected drivable paving, ascending and descending real stairs, slab openings, swept collision, undo/cancel, persistent structure damage and multi-storey save/load. `node tests/base-shell-game.mjs` exercises the real controls, instanced foliage, floor buttons and camera, early door opening, collision-free driveway, controlled stair movement and cancelled landscape changes. Offline renders inspect the actual Three.js shell and stair meshes; WebGL rendering remains a separate verification limit.

Roads now have 238 metal guardrail sections on exposed shoulders, outer bends and tunnel approaches. Their posts and beams have collision and metal laser surfaces; junctions, drivable centerlines and tunnel bores stay open. Clearing a new driveway removes intersecting guardrail sections to provide an open junction. `node tests/road-guardrails.mjs` checks the geometry, placement and centerline clearance; `node tests/world-expansion.mjs` covers the existing roads, tunnels, city traffic, pedestrians and world travel.

`node tests/base-verify-shortcut.mjs` reproduces the blocked second Verify after resizing, checks relocation/refunds, and verifies separate generated-base persistence, physical roofs, shared collision, combined clearings and the exact five-second deadline. `node tests/base-shortcut-game.mjs` covers the actual 2 + Home and numpad chords, countdown/location/map UI, narrow-screen framing, original camera and actor restoration, paused mission/energy clocks, builder exit, repeated free previews and unchanged standalone Home/2 controls. The preview uses a real-time deadline, so low frame rates do not extend it.

## Headlights and Transformer personalities

All legacy road vehicles and every classic road alternate form have front lamps, including motorcycles, Formula cars and secondary car modes such as Sixshot's. Lamps remain visible by day; forward road lighting and short beam effects activate at night, in tunnels and beneath base floors. The controlled vehicle gets priority among three nearby vehicles sharing six real, unshadowed spotlights. Lamp transforms follow the live model matrix independently of distant-pose rendering. Transforming, stored or hidden characters do not leave floating lights, and building/previewing a base hides vehicle lighting with the squad. The HUD shows the controlled vehicle's automatic-light status. No existing cassette key is reassigned.

All 193 playable individual and combined characters have explicit traits, original radio lines, a role and individual movement preferences. These are gameplay interpretations. Optimus keeps a protective formation, Ratchet watches low-energy teammates, Bumblebee checks nearby ground, Wheeljack inspects his surroundings, Soundwave observes, and Starscream flies a wider formation. Each character's profile appears beneath their name, with occasional short radio subtitles rather than a stream of messages. Titans stay still when idle.

Profiles influence convoy gaps, driving pace, reactions and idle patrol size. Free teammates anticipate road obstacles and civilian traffic, yield and wait, and discard stale routes when stuck. Missions, medical rescues, energy use and other assigned work take priority. Normal-size ground teammates use the real two-flight stairs to reach or leave upper floors; ascent and descent use different sides, with queues instead of crowd repulsion on the stairs. Large guardians and combined giants retain their ground or aerial escort behavior.

`node tests/transformer-personalities.mjs` checks every profile and dialogue asset. `node tests/vehicle-headlights.mjs` checks all road forms, real light direction, turning, heights, hidden/transforming characters and the light pool. `node tests/transformer-behavior.mjs` covers formation preferences, patrols, traffic braking, slot changes, recovery, actual stair ascent/descent and radio cooldowns. `node tests/headlights-personality-game.mjs` exercises the real game controls, both factions, legacy/classic cars, night lighting, lamp alignment across distant poses, selected-character traits and radio, builder hiding and clean interior floors. Browser/WebGL lighting remains a separate verification limit.


### Battle mode and original Season 1 cast
- On the opening roster screen, choose **Battle Mode** or **Free Roam**, then pick the cast. **G1 Season 1 + Omega Supreme** uses the original 1984 cartoon's Season 1 characters, including the full Constructicons/Reflector and Dinobots, with Omega as the requested refinery exception. The broader two presets remain available.
- Both sides deploy in battle. Opponents patrol the mainland and island, gather resources and deliver supplies. Rare raids can interrupt local patrols. Teammates defend against nearby hostiles; Decepticon raids threaten civilians, who run away. Casualties have no graphic effects.
- Drag to aim using the central crosshair. **X** or the **FIRE** button fires a blaster. Omega retains **F** for his cannon, and Soundwave's cassette keys remain unchanged. Friendly fire is ignored. Decepticon players can shoot opposing Autobots and civilians. Walls, buildings and terrain obstruct shots.
- Health damage and destroyed major characters persist in the current battle, including faction switching. A defeated controlled unit hands off to a surviving teammate. Choose a cast again from **M** to start a fresh battle. Free roam keeps combat disabled.
- Resources, personal Energon inventories, production and energy depletion stay active. Autobot patrols that see a nearby Decepticon report the region and return to the commander's current position.
- Robot spawns are grounded; native aircraft use their actual aircraft models and only rise after transformation completes. Ordinary jets take off at about 65m; Omega's rocket keeps its own 220m flight profile. Aircraft still clear obstacles and support rooftop landings. Car/robot forms cannot inherit another character's flight state.
- Checks: `node tests/battle-combat.mjs`, `node tests/battle-game.mjs`, `node tests/convoy-roofs.mjs`, `node tests/missions-production.mjs`. The harness exercises native Three.js scene objects with a stub renderer; live WebGL visual QA remains unavailable in this environment.


### Rare encounters and visible weapons
- Unprovoked world skirmishes use a single global 3–7 minute timer (up to 3 raiders), and civilian city raids have a separate 15–30 minute timer (up to 2 raiders), plus travel time. Quiet patrols do not acquire combat targets. Opposition begins active patrol or supply work, and autonomous units can still retaliate when shot. Civilian panic responds to actual threats rather than every nearby Decepticon.
- All 193 character definitions have equipped G1-inspired weapon props, hidden during alternate forms/transformations. Season 1 silhouettes include Optimus's long dark rifle, Megatron's large arm cannon, Shockwave's left-arm laser, Seeker twin arm weapons, Hound's compact pistol, and Dinobot red blasters. Omega retains his existing cannon. Nonhumanoid cassettes use mounted weapons. These are procedural game interpretations, not scans or exact production-model replicas.
- Added shoulder aiming, elbow bend, wrist recovery, knee/ankle flex, neck tracking and waist twist on top of existing hip/limb walking. Reversible additive posing leaves transformation poses intact. Shots trigger muzzle flashes and kickback, with arm recoil and recovery; firing actors retain animated detail instead of flattened distant LOD.
- References consulted: original/anniversary Hasbro instruction scan at https://www.transformertoys.co.uk/images/instruction-scans/hasbro/Transformers_20th_Anniversary_Optimus_Prime.pdf and Hound reference at https://transformers-universe.com/en/reviews/original-series/generation-1/hound . Other weapon names/silhouettes are game interpretations of G1 equipment.
- Verification: `node tests/weapons-rare.mjs`, `node tests/battle-combat.mjs`, `node tests/battle-game.mjs`. Live WebGL visual QA remains unavailable.


### Seeker Mach 3 boost
Starscream, Thundercracker, Skywarp, Ramjet, Dirge and Thrust can reach Mach 3 in jet mode by holding W + Shift. The game uses a fixed 343 m/s Mach reference, so maximum speed is 1,029 m/s (about 3,704 km/h). Normal throttle stays at 50 m/s; releasing boost decelerates smoothly, and down-arrow brakes. High-speed steering widens and movement collision checks run every 4 m. Seeker escorts can catch up at the same speed; other aircraft and Omega retain their prior speed limits. The small map's outer boundary still stops flight.


### Shift aiming, articulated hands and weapon strength
In robot mode (and combined Reflector mode), hold **Shift** to aim. Move the mouse/trackpad without dragging to move the small screen-space targeting square. The visible barrel tracks that square's 3D target, the character turns toward it, and **left click** or **X** fires in battle mode. Release Shift for normal camera control. In jet mode Shift remains boost, including Seeker Mach 3.

Both humanoid hands have a thumb and four fingers, each with knuckle and distal joints. Fingers grip while aiming and flex with recoil; shoulder/elbow/wrist and hip/knee/ankle motions remain additive and restore before each normal animation/transform step. Combined arms use their component joint anchors, and their guns attach to their actual fists. All nine combined forms, including Reflector, have weapons. Omega retains his existing arm cannon and aims it at the target square.

Weapon strengths are game balance values, not canonical measurements: Bumblebee 75, Ratchet 90, Optimus 200, Megatron 400, Omega 850 damage per shot. Other characters vary by weapon profile. Combiners range from Reflector 250 through Predaking 800, with separate named cannons/rifles. AI and player damage use the same per-character weapon profile; existing encounter timers remain rare.

Verification: `node tests/shift-aim.mjs`, `node tests/combiner-aim.mjs`, `node tests/battle-combat.mjs`, `node tests/seeker-mach.mjs`. The Three.js logic/geometry harness does not verify actual WebGL rendering; live visual QA remains unavailable.
