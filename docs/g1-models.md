# G1 designs in the playable game

This update integrates the approved G1 Transformation Studio designs into the existing game. The roster selection, world, missions, battle mode, energy, repairs, base building and control scheme continue to use the same game systems.

Robots now have character-specific helmet shapes, color placement, faceplates, visors, chest layouts, door wings, intakes and folded machinery. Mini-bots have shorter legs and larger heads relative to their bodies. Vehicle families have distinct bodywork and transformation order: coupes, low sports wedges, rounded Beetles, Formula racers, open jeeps, vans, pickups, cab-over trucks, semis with trailers, car carriers, tankers, construction vehicles, motorcycles and locomotives.

Optimus Prime's approved model and trailer are retained. Existing tank and fixed-wing aircraft geometry and poses are retained, including those belonging to triple changers. Triple changers receive the redesigned road forms alongside those original forms. Dedicated specialist mechanisms, including Omega Supreme, beasts, cassettes and construction vehicles, remain available.

## Gameplay connections

- Real weapon grips and articulated fingers use the new hands. Robot aiming uses the new joint positions, including the shorter mini-bot bodies.
- Tires roll around a horizontal axle using travel distance divided by tire radius. Hubs, spokes and lugs move with them.
- Combiners still assemble their actual individual team members. Separation restores those same redesigned robots and vehicles.
- Soundwave and the Constructicons use the showroom head designs while retaining their existing mechanisms. Devastator keeps his combined head.
- Blaster's new chest panels open during cassette ejection. Cassettes retain their inventory, storage, mass shifting and deployment behavior.
- Onslaught's alternate-mode cannon fires from the rebuilt visible barrel. Existing mounted guns, damage and tank armor remain connected.
- Completely retired meshes leave the render tree. Distant-model rendering tracks the active form's visibility and restores the correct detailed parts.

## Implementation

`g1-designs.js` holds the character design profiles and vehicle-family folding order. `g1-model-parts.js` constructs the geometry and poses. `g1-refit.js` connects those meshes to the existing classic and legacy rig controllers. `g1-dedicated-heads.js` adapts the cassette and construction heads without replacing their original mechanisms.

No showroom camera, fitted display scale or paused review timeline is used in the game. Characters keep their gameplay scales and move through the normal game controls and companion behavior.

## Verification

Run with Node.js:

```sh
node tests/g1-models.mjs
node tests/g1-models-game.mjs
node tests/last-survivor-switch.mjs
node tests/shift-aim.mjs
node tests/alternate-weapons.mjs
node tests/tank-armor.mjs
```

The model check covers every classic rig and form, the ten dedicated Autobot road rigs, every classic combination team, cassette and construction heads, wheel rotation, distant rendering, beast gait, cassette-door movement and a rebuilt native truck cannon. `protected-modes.json` records geometry/pose checksums from the published game for all 38 protected classic tank/aircraft forms.

The game check exercises selection, transformation, driving, alternate fire, robot aim, mini-bot joints, Motormaster's trailer body, Sixshot's car, Menasor's physical assembly/separation and Blaster's actual ejection controls. The other checks cover combat, armor and the earlier last-survivor faction-switch fix.

Browser startup was attempted, but the preview browser reports WebGL and its graphics renderer as disabled. Browser visual verification therefore remains pending; the Node checks exercise the actual geometry and game logic with a simulated renderer.
