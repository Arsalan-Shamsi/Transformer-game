# Armed alternate modes and tank armor

This source update is based on `Arsalan-Shamsi/Transformer-game` commit `c8467736e8c44e1fbf3ac8bcc54301968b9dff70`. It includes the previous ocean/island update. GitHub source updates and live-game publication are handled separately; updating this repository does not deploy the live game.

## Firing and controls

In Battle Mode, X or the on-screen Fire button fires the current form's weapon. Robots and combiners retain their existing guns, damage values, aiming and recoil. Armed alternate modes use vehicle-mounted weapons. Transforming blocks firing until the form is complete.

| Form | Aiming and visible weapons |
| --- | --- |
| Tanks | The actual cannon and turret turn toward the target. Hold Shift and move the pointer; click or press X to fire. The hull keeps its driving direction. |
| Jets, shuttles and spacecraft | X fires from the flight cannons. Guns have a limited forward aiming cone, with a targeting square showing their actual direction. Shift remains boost. |
| Helicopters, UFOs and armed flying creatures | Mounted cannons use the flight aiming cone and the same fire control. |
| Artillery trucks, armed road vehicles and hovercraft | Native artillery barrels or mounted blasters aim independently of the vehicle. Shift aims; click/X fires. |
| Gun and defense-platform forms | Their own barrels fire, with their existing character damage profile. |
| Megatron held by a teammate | The holder fires Megatron's actual gun barrel, using Megatron's 400-damage profile. The holder's ordinary handheld gun is hidden. G returns Megatron to robot mode. |

Native barrels are reused for the original Seekers, Megatron, Blitzwing, classic tanks, artillery and gun forms. Other armed vehicles receive mounted gun pods. Firing shows muzzle flashes and barrel recoil. Alternate forms keep their character's established shot damage; adding two barrels does not multiply the damage of one shot.

Shots originate at the vehicle's actual muzzle and follow its visible barrel direction. Walls, terrain, bases and intervening characters still affect the real ray. NPCs use the same physical weapons and armor as the player. Armed tanks and aircraft can continue fighting in those forms; enemies and companions can also return fire during a vehicle evasion when their current form is ready and their firing lane is clear. Explicit missions and medical responses retain their existing priority.

## Included forms

The shared capability table in `dist/alternate-combat.js` checks the character and actual alternate-form kind, so a form number by itself does not grant a weapon.

| Group | Examples covered |
| --- | --- |
| Original Seekers and other Decepticon aircraft | Starscream, Thundercracker, Skywarp, Ramjet, Dirge, Thrust, Blitzwing, Sixshot, Astrotrain, Octane, Blast Off, Vortex, Cyclonus, Scourge, Sweep, Triggerhappy, Misfire, Slugslinger, Apeface and Snapdragon |
| Autobot aircraft | Skyfire, Silverbolt, Air Raid, Skydive, Fireflight, Slingshot, Powerglide, Tracks, Cosmos, Blades, Springer, Sandstorm, Broadside, Sky Lynx, Devcon, Scattershot, Strafe, Brainstorm, Highbrow and Cloudraker |
| Tanks and drill tank | Megatron, Blitzwing, Brawl, Galvatron, Sixshot, Brunt, Warpath, Hardhead, Slammer and Nosecone |
| Native artillery and gun forms | Onslaught's twin cannons, Shockwave's gun, Sixshot's gun and Megatron's held gun |
| Autobot mounted road weapons | Optimus Prime, Ironhide, Ratchet, Wheeljack, Jazz, Sideswipe, Sunstreaker, Bluestreak, Prowl, Smokescreen, Red Alert, Hound, Trailbreaker, Tracks, Outback, Hot Rod, Rodimus Prime, Ultra Magnus, Kup, Blurr, Arcee, Springer, Sandstorm, Chromia, Elita One, Firestar, Moonracer, Greenlight, Lancer, Hot Spot, First Aid, Groove, Streetwise, Afterburner, Lightspeed, Chromedome, Pointblank, Sureshot, Crosshairs, Fastlane, Punch and Scamper |
| Decepticon mounted road weapons | Motormaster, Drag Strip, Dead End, Breakdown, Wildrider, Runabout, Runamuck, Counterpunch, Swindle and Sixshot |
| Other armed forms | Seaspray's hovercraft, Broadside's carrier, Cerebros and Six-Gun's battle stations, Scattershot's defense platform, Omega Supreme's rocket-base cannon, and armed winged/beast forms |

Stored tapes, cassette players, cameras and microscopes retain their utility behavior. Other unarmed road forms keep their robot weapons. This is a gameplay capability and balance table for the existing models, rather than a claim that every mounting and damage number is a canonical measurement. Roster presets continue to determine which characters are available.

## Tank health

Tank and drill-tank modes have **25% more maximum health** when fully transformed, on both factions. A small `TANK ARMOR · +25% HEALTH` label appears beside the health display. Jets, ordinary cars and other forms keep their established maximum health.

Transformation carries the same remaining-health percentage into the next form. For example, a robot at 600/1,000 HP becomes a tank at 750/1,250 HP. Taking 125 damage in that tank leaves 625/1,250 HP; returning to robot mode gives 500/1,000 HP. Repeated transformations cannot refill health or revive a destroyed character.

Ratchet can repair damage in either form under the existing repair rules. Repairs preserve the resulting percentage when changing form. Tank armor is removed during a transformation and when a tank becomes a combiner component, so it does not add an extra armor layer to Bruticus or another combined form. Component casualties, forced separation and surviving-member health are preserved.

## Verification

| Check | Coverage |
| --- | --- |
| `node tests/alternate-weapons.mjs` | Actual model mounts across both factions, physical cannon origins, pods, flashes/recoil, transition guards, independent turret aiming, forward aircraft cone and Megatron's held weapon |
| `node tests/tank-armor.mjs` | Health bonus, repeated-transform exploit prevention, transition behavior, repairs, combiner normalization and destroyed-unit protection |
| `node tests/alternate-npc-combat.mjs` | Enemy tank and jet ray hits/damage, native tank armor and an Autobot aircraft companion firing its mounted gun |
| `node tests/alternate-combat-game.mjs` | Actual UI/keyboard transformations, Brawl/Warpath armor, health HUD, turret aiming, jet boost/fire/reticle, held Megatron and Skyfire |

Existing startup, Shift aiming, battle combat, enemy defense, combat-brain, companion combat, Ratchet/health and combiner-casualty checks also pass. Tests use the bundled Three.js models and a stub renderer. Browser/GPU visual checks are unavailable in this environment, so appearance and frame rate still need live playtesting.

## Run the review

Extract the complete game and serve `dist`:

```sh
python3 -m http.server 8000 --bind 0.0.0.0 --directory dist
```

On Windows, use `py` instead of `python3`. Open `http://localhost:8000`. In a Codespace, open port 8000 through the Ports tab. Select Battle Mode and a roster that includes the character being tested. The source remains a static game with bundled dependencies and no paid inference services.
