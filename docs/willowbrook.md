# Willowbrook neighborhood and weapon workshop

This update extends GitHub commit `ca72561970a25d6da3035d897e75a88c6311fd92`, retaining the approved G1 models, island patrols, resources, bases and existing combat.

## Find the neighborhood

In Eastgate City, take Willowbrook Avenue from the outer intersection at **x = 1510, z = 570**. The paved road continues through ten homes to a turning circle and the white mansion, Whitehaven Estate. Five homes are bungalows and five are larger two-storey houses. Their windows share the world's day/night lighting, with street lamps, driveways, gardens and continuous sidewalks.

Twenty-four new residents walk on the sidewalks with animated arms and legs. A separate workshop resident, **Dr. Vale**, stands outside the mansion near **x = 1530, z = 1139**. Approach in robot or ground vehicle mode and press **E**, or click **Talk** when the prompt appears. Aircraft must land first. The avenue joins the actual city road graph and its centerline and estate approach stay open to vehicles. The mansion has a solid roof usable by the existing landing system. Base clearing cannot replace the neighborhood.

## Bounties and upgrades

- Each Decepticon personally defeated by the controlled Autobot earns **one upgrade token**. Controlled Decepticons earn the same reward for personally defeating Autobots. Hits without a defeat, companion defeats, civilians and friendly units do not earn tokens.
- Each victim is rewarded once per battle. When a combiner breaks, only the destroyed individual components earn credit; its combined shell does not grant a second reward.
- Tokens form a shared player bank. At the mansion, spend **one token** to improve the current Transformer's weapon by **10% of its original damage**. Up to ten levels give a maximum 100% increase.
- Weapon levels stay with their individual Transformer. For example, Optimus's first upgrade raises his shot damage from 200 to 220 while Bumblebee's unmodified pistol remains at 75. Robot weapons, armed alternate modes and Omega's cannon use the same multiplier.
- Bank and weapon levels persist across switching, roster changes and new battles, and save in this browser when local storage is available. Private or restricted storage falls back to the current session. This is separate from Energon inventory and base credits.
- The shop displays the current weapon, rank, damage, token bank and next damage value. It requires proximity to the resident, checks the balance before every purchase and stops spending at maximum rank. Both factions use the same workshop, token cost, damage increase and level cap. NPCs do not purchase upgrades automatically.
- Gameplay pauses while the workshop is open. Movement, transformations, switching and firing remain blocked until **E**, **Escape** or the close button returns to play. Dr. Vale can flee danger and return to the service point, and remains available after attacks.

## Shot feedback

**HIT** appears near the top center only when a fired player shot actually damages an opponent. The second line shows the target and real damage, with a token notice for a qualifying defeat. **MISS** appears when the shot is aimed near an opponent but fails to damage it, including a blocked shot. Shooting empty sky, pressing fire during cooldown, transforming and companions firing do not fabricate results. Messages fade after 1.25 seconds and never intercept input.

The feedback works for both opposing factions; bounties reward player-controlled Transformers defeating members of the opposing faction. Omega's F cannon now resolves its battle shot when the visible beam fires, using the actual muzzle, barrel direction and the same target intersection for its impact and damage. His normal recoil, recharge, stowed-base restrictions and queued-shot cancellation remain intact.

## Run the game

Run `node scripts/package-review.mjs`, then open the generated `release/Transformers-Willowbrook.html` in a browser with WebGL enabled. It contains the complete game and all assets and needs no server. Choose **Battle Mode** to earn bounty tokens. For the source version, use:

```sh
python3 -m http.server 8000 --bind 0.0.0.0 --directory dist
```

Then open `http://localhost:8000` or the forwarded Codespaces port. Windows can use `py` instead of `python3`. Run `node scripts/package-review.mjs` to regenerate the standalone HTML from source.

## Checks and limits

```sh
node tests/neighborhood-world.mjs
node tests/weapon-workshop.mjs
node tests/decepticon-upgrades.mjs
node tests/shot-feedback.mjs
node tests/neighborhood-game.mjs
node scripts/package-review.mjs
node tests/review-bundle.mjs
```

World checks exercise the real road graph, dry ground, building collision, mansion size and color, the clear resident approach, walking routes and animated limbs. Workshop and shot checks cover ownership, real damage, duplicate rewards, component accounting, persistence, paid purchases, the level cap, blocked shots, actual misses and false-result prevention. The full-game check uses the real E and fire handlers, verifies pause and input isolation, buys an upgrade, fires a 220-damage Optimus shot and an 850-damage Omega beam, and tests the mansion roof and protected base footprint.

Existing world, traffic, last-survivor, cannon, alternate-mode combat and island-patrol checks cover surrounding behavior. The interface was inspected in a real browser at desktop and 390-pixel widths using the actual workshop and feedback modules, independently of scene rendering. A software render of the actual mesh geometry was also inspected. The test browser reports WebGL disabled, so live GPU appearance and 3D playtesting remain for user review. No paid API, model service or new runtime dependency is used.
