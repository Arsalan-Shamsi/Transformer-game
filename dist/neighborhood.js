// Residential buildings share the world's collision, lighting and laser surfaces.
export function createNeighborhood(T, {root, layout, colliders, laserSurfaces, lamps, sign, windowMats}) {
  const spec = layout.neighborhood;
  const group = new T.Group();
  group.name = 'Willowbrook Neighborhood';
  root.add(group);
  const houses = [], buildings = [], sidewalks = [], visitorSurfaces = [];
  const material = (color, extra = {}) => new T.MeshStandardMaterial({color, roughness: .8, ...extra});
  const walls = ['#dec9ab', '#9aaeb8', '#c0b9a8', '#9aafa1', '#c9a494'].map(c => material(c));
  const trim = material('#f0eee5'), white = material('#f2f0e8'), stone = material('#b7b4a8');
  const roof = material('#43525b'), path = material('#c6c4b8'), curb = material('#acb2aa');
  const lawn = material('#71905e'), hedge = material('#436447'), wood = material('#674b39');
  const dark = material('#263943'), asphalt = material('#37434a'), gold = material('#d6ba73', {metalness: .55});
  const unit = new T.BoxGeometry(1, 1, 1), hipRoof = new T.ConeGeometry(1, 1, 4);
  hipRoof.rotateY(Math.PI / 4);
  function box(parent, name, size, mat, at) {
    const mesh = new T.Mesh(unit, mat);
    mesh.name = name; mesh.scale.fromArray(size); mesh.position.fromArray(at);
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  }
  function surface(mesh, kind = 'building') {
    mesh.userData.laserSurface = kind; laserSurfaces.push(mesh); return mesh;
  }
  function block(x, z, width, depth, height, label, walkableRoof = false) {
    const collider = {x, z, hx: width / 2, hz: depth / 2, height, kind: 'building', walkableRoof};
    colliders.push(collider); buildings.push({x, z, width, depth, height, label, special: 'residential'});
    return collider;
  }
  function streetLamp(x, z) {
    const pole = new T.Mesh(new T.CylinderGeometry(.12, .2, 7, 7), dark);
    pole.position.set(x, 3.5, z); pole.name = 'Willowbrook street lamp'; group.add(pole);
    box(group, 'Lamp arm', [1.6, .12, .16], dark, [x + .7, 6.9, z]);
    box(group, 'Lamp lantern', [.85, .2, .6], gold, [x + 1.3, 6.8, z]);
    lamps.push({x: x + 1.3, y: 6.6, z, always: false});
  }
  for (const side of [-1, 1]) {
    const x = spec.centerX + side * spec.sidewalkOffset;
    const length = spec.endZ - spec.sidewalkStart;
    const mesh = surface(box(group, 'Willowbrook continuous sidewalk', [spec.sidewalkWidth, .2, length], path,
      [x, .13, spec.sidewalkStart + length / 2]), 'concrete');
    mesh.castShadow = false; sidewalks.push(mesh);
    box(group, 'Low avenue curb', [.3, .25, length], curb, [spec.centerX + side * 12, .14, spec.sidewalkStart + length / 2]);
    for (let z = 718; z < 1100; z += 64) streetLamp(spec.centerX + side * 22, z);
    for (let z = 710; z < 1100; z += 12) box(group, 'Sidewalk expansion joint', [7.9, .014, .06], stone, [x, .237, z]);
  }
  const turning = new T.Mesh(new T.CylinderGeometry(28, 28, .12, 48), asphalt);
  turning.name = 'Willowbrook turning circle'; turning.position.set(spec.centerX, .08, spec.endZ);
  turning.receiveShadow = true; group.add(turning); surface(turning, 'asphalt');
  surface(box(group, 'Estate open approach', [64, .12, 57], path, [spec.centerX, .1, 1138]), 'concrete');
  visitorSurfaces.push({minX: spec.centerX - 32, maxX: spec.centerX + 32, minZ: 1110, maxZ: 1166, y: .16});

  for (const [row, z] of spec.houseRows.entries()) for (const side of [-1, 1]) {
    const large = (row + (side > 0 ? 1 : 0)) % 2 === 0;
    const width = large ? 49 : 34, depth = large ? 34 : 25, height = large ? 9.2 : 4.8;
    const x = spec.centerX + side * 78, home = new T.Group();
    home.name = large ? 'Willowbrook two-storey house' : 'Willowbrook bungalow';
    home.position.set(x, 0, z); home.rotation.y = -side * Math.PI / 2; group.add(home);
    const paint = walls[(row * 2 + (side > 0 ? 1 : 0)) % walls.length];
    box(group, 'Private garden lawn', [108, .1, 69], lawn, [spec.centerX + side * 76, .06, z]);
    surface(box(home, 'House foundation', [width + 1.5, .55, depth + 1.5], stone, [0, .32, 0]));
    surface(box(home, 'House walls', [width, height, depth], paint, [0, height / 2 + .55, 0]));
    const canopy = new T.Mesh(hipRoof, roof);
    canopy.name = 'Hipped house roof'; canopy.position.y = height + 2.05;
    canopy.scale.set((width + 3) / Math.SQRT2, 3, (depth + 3) / Math.SQRT2);
    canopy.castShadow = canopy.receiveShadow = true; home.add(canopy); surface(canopy);
    for (let floor = 0; floor < (large ? 2 : 1); floor++) for (const face of [-1, 1]) for (const col of [-1, 0, 1]) {
      if (floor === 0 && face === 1 && col === 0) continue;
      const wx = col * width * .29, wy = 2.6 + floor * 4.3, wz = face * (depth / 2 + .08);
      box(home, 'White window frame', [3.8, 2.3, .19], trim, [wx, wy, wz]);
      box(home, 'House window', [3.35, 1.92, .12], windowMats[row % windowMats.length], [wx, wy, wz + face * .12]);
      box(home, 'Window mullion', [.12, 1.95, .15], trim, [wx, wy, wz + face * .21]);
    }
    box(home, 'Front door', [2.05, 2.8, .2], wood, [0, 1.95, depth / 2 + .15]);
    box(home, 'Door handle', [.12, .28, .18], gold, [.7, 1.8, depth / 2 + .3]);
    box(home, 'Porch steps', [6, .28, 3.6], stone, [0, .2, depth / 2 + 2]);
    box(home, 'Front path', [2.8, .1, 62 - depth / 2], path, [0, .12, (62 + depth / 2) / 2]);
    box(home, 'Chimney', [2.4, 4.5, 2.4], stone, [-width * .3, height + 2.1, -depth * .2]);
    const garageX = large ? width * .3 : -width * .3;
    box(home, 'Garage door', [6.4, 3.1, .15], trim, [garageX, 2.0, depth / 2 + .11]);
    for (let slat = 0; slat < 5; slat++) box(home, 'Garage panel seam', [6.2, .045, .16], stone, [garageX, .65 + slat * .62, depth / 2 + .2]);
    box(home, 'Driveway', [7.2, .1, 66 - depth / 2], path, [garageX, .12, (66 + depth / 2) / 2]);
    for (const direction of [-1, 1]) box(group, 'Garden hedge', [65, 1.2, 1.7], hedge, [x, .65, z + direction * 33]);
    const mailboxX = spec.centerX + side * 25;
    box(group, 'Mailbox post', [.16, 1.3, .16], wood, [mailboxX, .65, z + 17]);
    box(group, 'Residential mailbox', [.55, .45, .65], dark, [mailboxX, 1.45, z + 17]);
    block(x, z, depth + 2, width + 2, height + 3.55, home.name);
    houses.push({group: home, x, z, large, width: depth + 2, depth: width + 2, height: height + 3.55});
  }

  const mansion = new T.Group(); mansion.name = 'Whitehaven white mansion';
  mansion.position.set(spec.mansion.x, 0, spec.mansion.z); group.add(mansion);
  function wing(x, z, width, depth, height, name) {
    surface(box(mansion, name, [width, height, depth], white, [x, height / 2, z]));
    surface(box(mansion, 'White roof parapet', [width + 1.6, .65, depth + 1.6], trim, [x, height + .32, z]));
    box(mansion, 'Stone mansion plinth', [width + 2, .8, depth + 2], stone, [x, .4, z]);
    for (const face of [-1, 1]) for (let floor = 0; floor < 3; floor++) for (let col = 0; col < Math.floor(width / 9); col++) {
      const wx = x + (col - (Math.floor(width / 9) - 1) / 2) * 8, wy = 3.1 + floor * 5.1;
      if (wy > height - 1.6 || x === 0 && face === -1 && Math.abs(wx) < 9 && floor === 0) continue;
      box(mansion, 'Mansion window surround', [3.4, 3.5, .24], stone, [wx, wy, z + face * (depth / 2 + .13)]);
      box(mansion, 'Mansion illuminated window', [2.85, 2.9, .18], windowMats[1], [wx, wy, z + face * (depth / 2 + .28)]);
      box(mansion, 'Mansion window crossbar', [2.9, .12, .2], trim, [wx, wy, z + face * (depth / 2 + .4)]);
    }
    block(spec.mansion.x + x, spec.mansion.z + z, width + 1.6, depth + 1.6, height + .19, name, true);
  }
  wing(0, 0, 86, 60, 20, 'Whitehaven central mansion');
  wing(-64, -7, 42, 72, 13, 'Whitehaven west wing');
  wing(64, -7, 42, 72, 13, 'Whitehaven east wing');
  surface(box(mansion, 'Mansion portico roof', [51, .9, 16], trim, [0, 11.8, -36]));
  for (const x of [-22, -13, 13, 22]) {
    const column = new T.Mesh(new T.CylinderGeometry(.8, 1.1, 11.2, 12), white);
    column.name = 'White mansion column'; column.position.set(x, 5.8, -40); mansion.add(column); surface(column);
    colliders.push({x: spec.mansion.x + x, z: spec.mansion.z - 40, radius: 1.1, height: 11.4, kind: 'column'});
  }
  box(mansion, 'Double entrance doors', [7, 6, .35], wood, [0, 3.3, -30.3]);
  for (const x of [-2.2, 2.2]) box(mansion, 'Entrance door glass', [1.6, 3.9, .12], windowMats[0], [x, 3.8, -30.55]);
  for (let step = 0; step < 3; step++) box(mansion, 'Mansion entrance step', [48, .22, 3.7 - step * .6], stone, [0, .13 + step * .2, -43 + step * 1.2]);
  for (const side of [-1, 1]) {
    surface(box(group, 'Estate gate pillar', [3.3, 7, 3.3], white, [spec.centerX + side * 43, 3.5, 1145]));
    colliders.push({x: spec.centerX + side * 43, z: 1145, hx: 1.65, hz: 1.65, height: 7, kind: 'building', walkableRoof: false});
    box(group, 'Estate front hedge', [45, 2.2, 3.5], hedge, [spec.centerX + side * 67, 1.15, 1145]);
  }
  sign(group, 'WILLOWBROOK  /  RESIDENTIAL', 25, 2.4, [1480, 5, 707], Math.PI);
  sign(group, 'WHITEHAVEN  /  WEAPON WORKSHOP', 29, 2.3, [spec.centerX, 7.2, 1155], Math.PI);
  sign(group, 'DECEPTICON BOUNTIES', 12, 1.4, [spec.resident.x, 4.4, spec.resident.z + 1], Math.PI, '#24473e', '#e6d49a');
  const marker = new T.Mesh(new T.OctahedronGeometry(.65), new T.MeshStandardMaterial({color: '#e5cd83', emissive: '#b79232', emissiveIntensity: .4}));
  marker.name = 'Weapon workshop marker'; marker.position.set(spec.resident.x, 3.2, spec.resident.z); group.add(marker);
  return {root: group, houses, buildings, sidewalks, mansion, marker, visitorSurfaces, resident: null, spec,
    update(dt, elapsed) { marker.rotation.y += dt * .8; marker.position.y = 3.2 + Math.sin(elapsed * 1.7) * .12; }};
}
