// Shared geometry keeps the malls' repeated windows, parking paint and street
// furniture instanced. Buildings use the same solid collision/laser surfaces as
// the city; no unseen interiors or new shop interactions are implied.
export function createShoppingDistrict(T, {root, layout, colliders, laserSurfaces, lamps, signals, sign, windowMats}) {
  const spec = layout.shopping;
  const group = new T.Group(); group.name = 'Eastgate Shopping District'; root.add(group);
  const unit = new T.BoxGeometry(1, 1, 1), dummy = new T.Object3D(), batches = new Map();
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({color, roughness: .78, ...extra});
  const concrete = mat('#bac2bd'), pale = mat('#e6e9df'), dark = mat('#30464d'), asphalt = mat('#39454b');
  const yellow = mat('#ead087'), wood = mat('#88694b'), green = mat('#547a52'), glass = windowMats[1];
  const roof = mat('#64747a'), chrome = mat('#aab8b6', {metalness: .6, roughness: .35});
  const rubber = mat('#253038'), carPaint = ['#aa5446', '#698595', '#d9d5bd', '#5c7766', '#b6984f'].map(c => mat(c, {metalness: .25}));
  const buildings = [], malls = [], groceries = [], sidewalks = [], parkingLots = [], parkedCars = [], pedestrianRoutes = [], junctions = [];
  function box(name, size, material, at, {surface = false, shadow = true} = {}) {
    const m = new T.Mesh(unit, material); m.name = name; m.scale.fromArray(size); m.position.fromArray(at);
    m.castShadow = shadow; m.receiveShadow = true; group.add(m);
    if (surface) {m.userData.laserSurface = surface; laserSurfaces.push(m);}
    return m;
  }
  function detail(name, material, size, at) {
    const key = name + ':' + material.uuid;
    if (!batches.has(key)) batches.set(key, {name, material, items: []});
    batches.get(key).items.push({size, at});
  }
  function pavement(name, x, z, width, depth, material = concrete) {
    const m = box(name, [width, .14, depth], material, [x, .15, z], {surface: material === asphalt ? 'asphalt' : 'concrete', shadow: false});
    sidewalks.push({mesh: m, minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2});
    return m;
  }
  function lamp(x, z) {
    detail('Shopping lamp poles', dark, [.22, 9, .22], [x, 4.5, z]);
    detail('Shopping lamp arms', dark, [3.2, .18, .3], [x, 8.9, z]);
    detail('Shopping lamp lanterns', pale, [1.4, .2, .7], [x + 1.2, 8.7, z]);
    lamps.push({x: x + 1.2, y: 8.5, z, always: false});
  }
  function bench(x, z, facing) {
    detail('Shopping bench seats', wood, [4, .18, 1], [x, .8, z]);
    detail('Shopping bench backs', wood, [4, .7, .16], [x, 1.22, z - facing * .5]);
    for (const side of [-1, 1]) detail('Shopping bench legs', dark, [.18, .7, .85], [x + side * 1.5, .4, z]);
  }
  function parkedCar(x, z, i) {
    detail('Parked civilian bodies', carPaint[i % carPaint.length], [2.1, .7, 4.5], [x, .8, z]);
    detail('Parked civilian cabins', glass, [1.8, .65, 2.4], [x, 1.45, z]);
    detail('Parked civilian roofs', carPaint[i % carPaint.length], [1.85, .12, 2.5], [x, 1.83, z]);
    for (const side of [-1, 1]) for (const end of [-1, 1]) detail('Parked civilian wheels', rubber, [.25, .6, .6], [x + side * 1.02, .42, z + end * 1.42]);
    for (const side of [-1, 1]) detail('Parked civilian lights', pale, [.36, .16, .08], [x + side * .65, .9, z + 2.28]);
    colliders.push({x, z, hx: 1.08, hz: 2.3, height: 1.9, kind: 'parked-car'});
    parkedCars.push({x, z});
  }
  function parking(store, i) {
    const mall = store.kind === 'mall', z = mall ? -994 : -909, depth = mall ? 54 : 34, width = store.width + 24;
    pavement(store.name + ' parking lot', store.x, z, width, depth, asphalt);
    pavement(store.name + ' open driveway', store.x, (spec.aisle + z) / 2, 22, Math.abs(z - spec.aisle) + 8, asphalt);
    const lot = {store: store.id, x: store.x, z, width, depth, drivewayX: store.x, bays: []}; parkingLots.push(lot);
    // A wide, unparked center aisle connects each entrance to Centre Drive.
    for (const rowZ of mall ? [-1007, -979] : [-906]) for (let offset = -width / 2 + 14; offset < width / 2 - 12; offset += 11) {
      if (Math.abs(offset) < 23) continue;
      detail('Parking bay paint', pale, [.12, .025, 11], [store.x + offset - 5, .235, rowZ]);
      detail('Parking bay stops', concrete, [4.6, .17, .28], [store.x + offset, .28, rowZ + (mall && rowZ < z ? -5 : 5)]);
      lot.bays.push({x: store.x + offset, z: rowZ});
      if ((lot.bays.length + i) % 4 === 0) parkedCar(store.x + offset, rowZ, lot.bays.length + i);
    }
    sign(group, 'P  /  FREE PARKING', 15, 2, [store.x + 18, 3.2, spec.aisle + (mall ? -21 : 21)], mall ? 0 : Math.PI);
    for (const side of [-1, 1]) lamp(store.x + side * (width / 2 - 7), z);
  }
  // The boulevard sidewalks join the city at both northern grid corners.
  for (const x of [spec.west, spec.east]) for (const side of [-1, 1]) {
    pavement('Shopping avenue sidewalk', x + side * 22, -880, 10, 640);
    for (let z = -1140; z < -600; z += 90) lamp(x + side * 30, z);
  }
  for (const z of [spec.south, spec.north, spec.aisle]) for (const side of [-1, 1]) {
    // Driveway openings in the central sidewalks stay paved and accessible.
    pavement('Shopping boulevard sidewalk', 1510, z + side * 22, 1184, 10);
  }
  for (const [i, store] of spec.stores.entries()) {
    const {x, z, width, depth, height, facing} = store, mall = store.kind === 'mall', front = z + facing * depth / 2;
    const wall = mat(store.color), accent = mat(store.accent);
    box(store.name + ' walls', [width, height, depth], wall, [x, height / 2 + .22, z], {surface: 'building'});
    box(store.name + ' flat roof', [width + .8, .5, depth + .8], roof, [x, height + .47, z], {surface: 'building'});
    const roofY = height + .72;
    colliders.push({x, z, hx: (width + .8) / 2, hz: (depth + .8) / 2, height: roofY - .455, kind: 'building', walkableRoof: true});
    const record = {...store, label: store.name, special: 'shopping', roofY};
    buildings.push(record); (mall ? malls : groceries).push(record);
    detail('Shopping foundation bands', concrete, [width + .8, .55, depth + .8], [x, .3, z]);
    for (const side of [-1, 1]) detail('Mall parapet trims', pale, [width + .8, .6, .3], [x, height + 1.02, z + side * depth / 2]);
    box(store.name + ' fascia', [width + .5, mall ? 4.4 : 3.3, .6], accent, [x, mall ? 11 : 7.1, front + facing * .4]);
    const windowLevels = mall ? [4.1, 16] : [3.2];
    for (const y of windowLevels) for (let column = -Math.floor(width / 22) / 2; column <= Math.floor(width / 22) / 2; column++) {
      const wx = x + column * 21;
      detail('Shopping illuminated storefronts', windowMats[(i + (y > 10 ? 1 : 0)) % windowMats.length], [17, mall ? 5.6 : 3.8, .16], [wx, y, front + facing * .32]);
      detail('Shopping window frames', pale, [.4, mall ? 6.1 : 4.2, .3], [wx + 8.7, y, front + facing * .44]);
    }
    // The glass entrance and canopy give each low, wide mall a clear silhouette.
    box(store.name + ' entrance glazing', [mall ? 26 : 14, mall ? 8 : 4.8, .25], glass, [x, mall ? 4.4 : 2.8, front + facing * .55]);
    for (const side of [-1, 1]) detail('Shopping entrance door handles', chrome, [.14, 1.5, .3], [x + side * 1.7, 2.4, front + facing * .8]);
    box(store.name + ' entrance canopy', [mall ? 58 : 38, .7, mall ? 10 : 6], accent, [x, mall ? 8.9 : 5.7, front + facing * 3]);
    if (mall) {
      box(store.name + ' upper atrium', [62, 3.6, 48], accent, [x, roofY + 1.8, z]);
      detail('Mall atrium skylights', glass, [55, .25, 41], [x, roofY + 3.68, z]);
      colliders.push({x, z, hx: 31, hz: 24, height: roofY + 3.6 - .455, kind: 'building', walkableRoof: true});
      colliders.push({x, z, hx: 27.5, hz: 20.5, height: roofY + 3.805 - .455, kind: 'building', walkableRoof: true});
      for (const side of [-1, 1]) {
        const tx = x + side * (width / 2 - 9), tz = front + facing * 2;
        detail('Mall entrance towers', accent, [7, height + 2, 11], [tx, (height + 2) / 2, tz]);
        colliders.push({x: tx, z: tz, hx: 3.5, hz: 5.5, height: height + 2 - .455, kind: 'building', walkableRoof: true});
      }
    } else {
      // Empty cart corrals sit at the ends of grocery promenades.
      for (const side of [-1, 1]) {
        const cx = x + side * (width / 2 - 9), cz = front + facing * 6;
        for (const edge of [-1, 1]) detail('Grocery cart corral rails', chrome, [.12, 1, 4.2], [cx + edge * 1.5, .8, cz]);
        for (let c = 0; c < 3; c++) {
          detail('Grocery shopping cart baskets', chrome, [.8, .55, 1], [cx, .98, cz + c * .7 - .7]);
          detail('Grocery shopping cart handles', dark, [.9, .12, .12], [cx, 1.35, cz + c * .7 - 1.2]);
        }
      }
    }
    for (const side of [-1, 1]) {
      detail('Shopping roof ventilation', dark, [11, 2, 9], [x + side * width * .3, roofY + 1, z - facing * 15]);
      detail('Shopping roof vent tops', chrome, [9, .2, 7], [x + side * width * .3, roofY + 2.1, z - facing * 15]);
    }
    sign(group, store.name, mall ? 69 : 47, mall ? 3.7 : 2.5, [x, mall ? 11 : 7.1, front + facing * .78], facing === 1 ? 0 : Math.PI, store.accent);
    if (mall) sign(group, 'FASHION  /  FOOD COURT  /  SHOPS', 57, 1.7, [x, 20, front + .62], 0, store.color, '#273d49');
    const walkZ = front + facing * 8;
    pavement(store.name + ' front promenade', x, walkZ, width + 18, 14);
    const halfWalk = width / 2 - 21;
    pedestrianRoutes.push({points: [[x - halfWalk, walkZ - 2], [x + halfWalk, walkZ - 2], [x + halfWalk, walkZ + 2], [x - halfWalk, walkZ + 2]], crossing: false, shopping: true, store: store.id});
    for (const side of [-1, 1]) {
      bench(x + side * width * .29, walkZ + facing * 5.8, facing);
      const px = x + side * (width / 2 + 4), pz = walkZ;
      detail('Shopping raised planters', concrete, [5, 1, 5], [px, .6, pz]);
      detail('Shopping planter shrubs', green, [4.4, 1.3, 4.4], [px, 1.6, pz]);
    }
    parking(store, i);
  }
  // Shared signals at the ring's T junctions match the civilian traffic clock.
  const signalMaterials = {red: new T.MeshBasicMaterial({color: '#ff5748'}), amber: new T.MeshBasicMaterial({color: '#ffca62'}), green: new T.MeshBasicMaterial({color: '#79e4b1'})};
  const off = new T.MeshBasicMaterial({color: '#253633'}), bulb = new T.SphereGeometry(.18, 8, 6);
  for (const x of [spec.west, spec.east]) for (const z of [spec.south, spec.aisle, spec.north]) {
    junctions.push({x, z});
    for (const [dx, dz, axis, yaw] of [[-19, 18, 'ew', -Math.PI / 2], [19, -18, 'ew', Math.PI / 2], [-18, -19, 'ns', Math.PI], [18, 19, 'ns', 0]]) {
      const signal = new T.Group(); signal.name = 'Shopping traffic signal'; signal.position.set(x + dx, 0, z + dz); signal.rotation.y = yaw; group.add(signal);
      const pole = new T.Mesh(unit, dark); pole.scale.set(.16, 6.5, .16); pole.position.y = 3.25; signal.add(pole);
      const housing = new T.Mesh(unit, dark); housing.scale.set(.65, 1.8, .44); housing.position.set(0, 6.05, .15); signal.add(housing);
      const bulbs = {}; for (const [i, color] of ['red', 'amber', 'green'].entries()) {const m = new T.Mesh(bulb, off); m.position.set(0, 6.58 - i * .52, .4); signal.add(m); bulbs[color] = m;}
      signals.push({axis, bulbs, materials: signalMaterials, off});
    }
    for (const side of [-1, 1]) for (let k = -5; k <= 5; k++) {
      detail('Shopping crosswalk paint', pale, [1.2, .025, 4.8], [x + k * 2.3, .105, z + side * 20]);
      detail('Shopping crosswalk paint', pale, [4.8, .025, 1.2], [x + side * 20, .106, z + k * 2.3]);
    }
  }
  for (const x of [spec.west, spec.east]) sign(group, 'SHOPPING DISTRICT  /  MALLS & GROCERIES', 35, 3.2, [x + 30, 7, -688], 0, '#2f586b');
  sign(group, 'EASTGATE CITY', 22, 2.8, [spec.east + 29, 6.4, -711], Math.PI);
  for (const b of batches.values()) {
    const mesh = new T.InstancedMesh(unit, b.material, b.items.length); mesh.name = b.name; mesh.castShadow = !/paint|window|storefront|skylight/i.test(b.name); mesh.receiveShadow = true;
    for (const [i, item] of b.items.entries()) {dummy.position.fromArray(item.at); dummy.scale.fromArray(item.size); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);}
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); group.add(mesh);
  }
  return {root: group, spec, malls, groceries, buildings, sidewalks, parkingLots, parkedCars, pedestrianRoutes, junctions};
}
