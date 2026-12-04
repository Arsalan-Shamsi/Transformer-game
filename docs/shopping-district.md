# Eastgate shopping district

From Eastgate City, drive north along either outer avenue (x = 940 or x = 2080) past the city's northern row of intersections (z = -570). Signs lead into the shopping district. It is on the mainland, on the opposite side of the city from Willowbrook.

The 1,220 × 520 metre district covers 634,400 square metres: larger than Willowbrook's 200,880 square metres and smaller than Eastgate City's 1,890,000 square metres. It includes three distinct low-rise malls—Eastgate Centre, Aurora Mall and Cedar Galleria—and three grocery stores—Freshway Grocer, Sunrise Foods and Corner Basket.

Market West Avenue and Market East Avenue join the existing city grid. Market Boulevard, Shopping Centre Drive and Galleria Road connect them. These are real paved roads in the convoy graph, so ground companions can follow through the district. The middle road gives access to six parking lots with open central driveways, marked spaces and parked civilian cars. Store buildings and parked cars are solid. The stores are exterior scenery; this update does not add interior shopping or a new weapons shop.

Forty-eight additional civilians walk on the store promenades with animated arms and legs. Sixteen additional civilian vehicles, including a CityLink bus, travel the district and city connection. They use the existing signals, turn, spin their wheels and yield to pedestrians and nearby Transformers. The original 96 city vehicles and 225 city/neighborhood civilians remain. Lamp posts and storefront windows share the day/night system. Repeated windows, parking details and furniture use instanced geometry.

Malls have broad storefronts, named signs, entrance canopies, rooftop atriums and skylights. Grocers have their own signs, front promenades and cart corrals. Roof support includes the raised atriums, so flying Transformers can land on the visible roofs. Base construction cannot clear the district. Willowbrook's mansion and the shared Autobot/Decepticon weapon-upgrade rules are unchanged.

Run from the repository root:

```bash
python3 -m http.server 8000 --bind 0.0.0.0 --directory dist
```

Open forwarded port 8000 in Codespaces, or http://localhost:8000 locally. No package installation or paid service is required.

Checks: `node tests/shopping-district.mjs` covers relative size, stores, solid walls, dry roads, parking access, convoy connectivity, shopper paths, traffic and wheel rotation. `node tests/shopping-game.mjs` exercises actual startup, region HUD, world travel, visible roof rays/landing support, base protection and night lighting. Existing neighborhood, world, weapon-workshop and enemy-island checks cover the connected features.
