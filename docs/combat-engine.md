# Combat engine review build

This review build is based on published game version 32. Uploading its source to GitHub does not publish or change the live game. Further GitHub updates and live publication require the player's explicit go-ahead.

## What changes in play

- Enemies and companions react to direct hits and close misses with the existing physical transformations. Ground vehicles evade on the ground, aircraft finish transforming before taking off and descend before becoming robots, and stationary/locked forms retain their restrictions.
- Guards strafe and protect firing space; scouts and restless characters try wider flanks; observers prefer longer ranges; medics and engineers favor support positions. Character assignments reuse the existing personality system.
- A unit must see a hostile target to aim and shoot at it. After losing sight it searches a stored position for up to nine seconds. Nearby incoming fire gives it a six-second remembered direction, never a target lock through walls.
- Units seek actual cover behind world obstacles, reserve separate cover positions, pause under cover and try a short peek when a clear shot is available. Low health or energy favors retreat. This does not grant health or energy regeneration.
- Companions protect the player, reposition, change form when evading and return when the fight takes them too far from the player. An explicit resource mission, medical response or repair has priority over combat movement. The engine never moves or transforms the controlled player character.
- AI shots use the real gun muzzle, the character’s existing damage profile, a reaction delay, a shot cooldown and a small aiming error. Moving targets receive a short lead based on what the unit has actually observed. Ray hits determine damage; a missed beam does not automatically damage its intended target.
- Units check allied bodies before firing. Autobots also avoid a civilian standing in the firing lane. Buildings, terrain and base structures block shots. Friendly bodies can intercept a shot without taking friendly-fire damage.
- The battle panel displays up to two companions’ current decisions, such as flanking, evading, taking cover or regrouping. Normal formation following resumes after the engagement is forgotten.

The existing globally rare encounters remain 3–7 minutes apart; civilian raids retain their separate 15–30 minute schedule, plus travel time. Quiet proximity alone does not provoke a fight. Existing health, Energon, weapons, cassettes, combiners, bases and roster choices remain in the game.

## How the small engine works

`dist/combat-brain.js` scores perceived targets and chooses a movement and firing order. Per-character seeded random values make reaction and shot timing reproducible. Its exported `COMBAT_RULES` object holds the main difficulty settings.

`dist/combat-navigation.js` supplies local detours around inflated obstacle rectangles. It examines at most 16 nearby obstacles, builds a small corner graph, searches at most 66 nodes and reuses routes for 1.4 seconds. Existing roads and base stair navigation handle longer or multilevel routes. A blocked local route stops or chooses a reachable corner instead of walking through a wall.

`dist/enemy-tactics.js` supplies the transformation/evasion state machine. Separate instances now run it for enemies and companions. They use the same native forms, transformation readiness and cooldown rules.

`dist/battle-mode.js` connects perception, native movement and real weapon raycasts. `dist/game.js` lets companion combat orders share the existing movement/animation code while excluding mission-assigned and controlled characters. No new rendering library is required.

## Main tuning values

| Setting | Default |
| --- | --- |
| Maximum sight distance | 260 world units, with line of sight |
| Remembered sighting | 9 seconds |
| Remembered incoming fire | 6 seconds |
| Decision interval | 0.18–0.288 seconds per character |
| Initial aiming delay | 0.32–0.62 seconds |
| NPC shot interval | 1.15–2.35 seconds |
| Retreat threshold | Below 30% health or 12% energy |
| Companion target radius from player | 135 units |
| Companion return distance | 145 units |

These are game rules rather than a learning model. They can be adjusted without training anything or paying for inference. Changing them can affect difficulty and performance; start with one setting at a time.

## Verification

The focused `node tests/combat-brain.mjs` test exercises peaceful defaults, sight occlusion, last-known-position search and expiry, hearing, roles, cover and peeking, friendly/civilian firing lanes, companion return distance, mission priority, retreat, decision throttling and navigation around a solid wall.

`node tests/combat-engine-game.mjs` uses the actual game scene and character rigs to verify companion combat movement, weapon firing, the status panel, transformation evasion, mission priority, control handoff and free-roam reset.

Existing `battle-combat`, `enemy-defense`, `battle-game`, `battle-defense-game`, `weapons-rare`, `ratchet-health`, and mission-production checks cover integration with the established game behavior. Test scripts use the bundled Three.js code and Node.js; no package installation is needed. The scene harness uses a stub renderer and does not verify GPU/WebGL visuals.

## Limits

This is a first combat-engine iteration. It does not learn new tactics, plan a campaign or communicate with an online model. Local paths are bounded; very complex obstacles can still require an existing road/base route or another local decision. The rules improve tactical movement and firing, but playtesting is still needed to tune how difficult and enjoyable the encounters feel.
