# Airport and Astrotrain railway

Eastgate Airport is southeast of the mainland city. Drive south on the city's outer eastern avenue (x = 2080), then follow Airport Approach to the terminal. There is a signed passenger terminal, glass control tower, hangar, three scheduled civilian airliners, gates and jet bridges, apron, taxiways, runway markings and runway lights. Twenty-four additional travelers walk outside the terminal. The terminal and tower roofs support aircraft landings, and the runway is a ground landing surface. Aircraft taxi, take off, cruise and return; see [flight operations](airport-flights.md) for their 1,000 HP and impact behavior.

Eastgate Rail Station is southwest of the city, west of Willowbrook. Drive south from the intersection at x = 1130, z = 570, following Rail Station Approach to Station Square. The clock hall has side paths to its rear concourse and covered platform, with benches, lamps, signs and sixteen walking rail passengers.

## Board Astrotrain

1. Choose Astrotrain from the roster (**H**), using the **1986 G1** or **All Transformers** cast. His existing train and shuttle forms remain.
2. Walk into the glowing blue **ASTROTRAIN / LOCOMOTIVE BAY** behind the station hall, at x = 1140, z = 1220.
3. Choose **Locomotive**, or press **T** while in robot mode. After the transformation animation finishes, Astrotrain snaps to the adjoining inner track facing along the line.
4. **W / Up** accelerates, **Down** brakes into reverse, **Space** brakes, and **Shift** boosts. The track steers automatically. Drag to look around as usual.
5. Select **Robot** or **Shuttle** to leave the rail lock. **T** follows Astrotrain's existing robot → locomotive → shuttle cycle. **Home** clears the rail attachment and returns to the grassland.

The continuous double-track railway loops around the mainland's city, shopping district, neighborhood and airport area. It stays on dry land and outside the mountain ring. Astrotrain uses the inner line; civilian services use the parallel outer line. His train form outside the boarding box keeps its previous free-driving behavior. Airborne transforms above the box do not teleport onto the rails.

Switching with **S** parks Astrotrain on the rails while another teammate is controlled. Selecting him again resumes control in place. A parked rail attachment is kept out of automatic convoy transforms and mission assignments. Leaving train mode, changing experience/faction, returning Home or destruction clears the attachment. Energy exhaustion stops rail movement and uses the game's existing repair/stabilization system.

## Other trains

Two passenger services—Eastgate Local and Aurora Express—and one four-car Mainland Freight service travel the outer line. Each has visible carriages, rotating wheels, lights and its own pace. They stop at the station for twelve seconds, depart, complete the loop and return. They keep separation and yield to actors or civilian vehicles occupying their track at a crossing. Their moving carriages have collision; aircraft can fly above them.

There are railway warning lights and clear physical crossings near the Eastgate tunnel approach and the mainland end of the sea bridge. Guardrail openings match the track corridor in both the geometry and collision system. The railway stays separate from the road-convoy graph, and both hubs have normal paved road connections for companions. Base clearing reserves the two transport hubs and the continuous railway corridor.

## Review and checks

The standalone **Transformers-Transport.html** contains the whole current game, including the shopping district, both-faction weapon upgrades and island patrols. Open it in a browser with WebGL enabled. To regenerate it, run `node scripts/package-review.mjs`. For the source version, run:

```bash
python3 -m http.server 8000 --bind 0.0.0.0 --directory dist
```

`node tests/railway.mjs` verifies both hubs' road connections, the closed dry rail loop, bay-only boarding, complete-loop driving, braking/reverse, NPC station stops/departures, separation, crossing yielding and moving collision. `node tests/transport-game.mjs` exercises the actual game's transformation, boarding, train inputs, character handoff/resume, robot exit, Home reset, NPC pause in the base builder, hub scenery/passengers, landing surfaces and rail-corridor protection. Existing road, ocean, shopping, workshop, switching and enemy-patrol regressions cover the connected systems. These automated checks exercise real Three.js geometry and game state without verifying live GPU rendering.
