# Grassland, Eastgate and Northwood

The starting clearing connects to a region 5.2 km wide and 3 km deep. A paved road winds east through the grassland trees, passes through Eastgate Tunnel in the mountain ring and joins the city streets. A second winding paved road heads west through Northwood Tunnel, becoming a looping dirt trail in the forest. Home returns to the original clearing. The HUD shows the current region, map position and local time.

## City

Eastgate has a connected seven-by-seven street grid and 36 blocks, including three public parks. It contains 132 buildings, with varied tower and apartment heights, facade windows, doors, storefront signs, striped awnings, roof equipment and civic landmarks. Details include the hospital, fire station, primary school, transit depot, fountains, benches, trees, bus shelters, bins, bicycle racks, curbs, lane paint, marked crossings and traffic signals.

There are 96 animated civilian vehicles, including buses and vans, and 200 pedestrians. More activity is concentrated on the main avenue and around parks. Cars use road-aligned lanes and rounded turns, queue for red signals, brake for other cars and pedestrians, and yield to nearby Transformers. Pedestrians walk sidewalk and park circuits and wait for walk-start windows at crossings. Signal timing leaves enough time to finish a crossing. Civilian characters have no combat or damage system.

## Forest and tunnels

Northwood contains 6,200 tall trees, mostly pines with some broadleaf trees, in addition to ferns, gravel and fallen logs. Trees range from 28 to 72 metres tall, substantially taller than the original grassland trees. The dirt route has an open corridor through the forest and follows the rolling ground. Static trees and details are instanced in spatial chunks. A spatial collision index handles trunks and building footprints without scanning every object each frame.

Both opposite tunnels have actual open bores, arched roofs and ribs, paved shoulders, road markings, reflectors, lamps and portal signs. Their floors and approaches are graded. The mountain band channels ground travel through the two portals. Flight can climb to 1,400 m to cross the expanded terrain.

## Day and night

An automatic eight-minute cycle starts at 09:00. Sun position, sky, horizon, fog, clouds, ambient light and shadows change continuously. Night brings the moon, stars, lit facade windows, vehicle lamps and street lighting. Tunnel lighting stays on during the day. Nearby point lights are pooled to limit rendering cost.

## Character deployment

The later convoy update preloads both factions and deploys every individual in the chosen faction. Ground convoys route along the connected roads, aircraft fly above the city and mountain band, and building roofs support landing, transforming and walking. City Titan form locks remain in place. Existing cassette, combiner and Omega cannon controls are preserved.

## Verification

Checks cover continuous road centerlines, actual tunnel ray intersections, solid building footprints, trail clearance, traffic staying on streets, signal phases, pedestrian crossings, civilian yielding, travel beyond the former boundary, map/region HUD, the day/night loop, and full initial faction deployment. Existing vehicle, Titan, companion, combiner and cannon checks are also used. Offline scene renders inspect city streets, skyline, tunnels, forest and night windows. Live browser WebGL remains unverified in this environment.
