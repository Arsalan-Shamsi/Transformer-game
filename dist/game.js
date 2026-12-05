const $ = (id) => document.getElementById(id);
const hudText=(id,value)=>{const node=$(id);if(String(node.textContent)!==String(value))node.textContent=value;};
function showError(error) {
  console.error(error);
  $('loading').classList.add('done');
  $('error').hidden = false;
  $('error-message').textContent = 'The 3D scene needs WebGL. Try enabling hardware acceleration in your browser, then reload.';
}

try {
  const THREE = await import('./vendor/three.module.min.js');
  const { createBlitzwing } = await import('./blitzwing.js');
  const { createIronhide } = await import('./ironhide.js');
  const { createMegatron } = await import('./megatron.js');
  const { createSeeker } = await import('./seekers.js');
  const { createAutobot } = await import('./autobots.js');
  const { createCassetteCharacter } = await import('./soundwave.js');
  const { createConstructicon, createDevastator, constructiconIds } = await import('./constructicons.js');
  const { createOmegaSupreme, createLaserCannon } = await import('./omega-supreme.js');
  const classicData = await import('./g1-catalog.js');
  const { createClassicRig } = await import('./g1-rigs.js');
  const { createClassicCombiner } = await import('./g1-combiners.js');
  const { createWorldLayout } = await import('./world-layout.js');
  const movementProfiles=await import('./movement-profiles.js');
  const { createExpandedWorld } = await import('./expanded-world.js');
  const { createDayNightCycle } = await import('./day-night.js');
  const { createRoadConvoy } = await import('./road-convoy.js');
  const { createOptimusTrailer } = await import('./optimus-trailer.js');
  const { createActorLod } = await import('./actor-lod.js');
  const { createStartupWarmup, createGpuWarmup } = await import('./startup-warmup.js');
  const { createFramePacing } = await import('./render-performance.js');
  const { createRosterPresets } = await import('./roster-modes.js');
  const { createMissionSystem } = await import('./missions.js');
  const { createBaseBuilding } = await import('./base-building.js');
  const { createVehicleHeadlights } = await import('./vehicle-headlights.js');
  const { createCharacterWeapons } = await import('./character-weapons.js');
  const { createOptimusJointTest } = await import('./optimus-joint-test.js');
  const { createBattleMode } = await import('./battle-mode.js');
  const { createTransformerBehavior } = await import('./transformer-behavior.js');
  start(THREE, createBlitzwing, createIronhide, createMegatron, createSeeker, createAutobot, createCassetteCharacter, createConstructicon, createDevastator, constructiconIds, createOmegaSupreme, createLaserCannon, classicData, createClassicRig, createClassicCombiner, createWorldLayout, createExpandedWorld, createDayNightCycle, createRoadConvoy, createOptimusTrailer, createActorLod, createRosterPresets, createMissionSystem, createBaseBuilding, createVehicleHeadlights, createTransformerBehavior, createBattleMode, createCharacterWeapons, createOptimusJointTest, movementProfiles, createStartupWarmup, createGpuWarmup, createFramePacing);
} catch (error) { showError(error); }

function start(T, createBlitzwing, createIronhide, createMegatron, createSeeker, createAutobot, createCassetteCharacter, createConstructicon, createDevastator, constructiconIds, createOmegaSupreme, createLaserCannon, classicData, createClassicRig, createClassicCombiner, createWorldLayout, createExpandedWorld, createDayNightCycle, createRoadConvoy, createOptimusTrailer, createActorLod, createRosterPresets, createMissionSystem, createBaseBuilding, createVehicleHeadlights, createTransformerBehavior, createBattleMode, createCharacterWeapons, createOptimusJointTest, movementProfiles, createStartupWarmup, createGpuWarmup, createFramePacing) {
  const {isFastJet,titanGait,JET_CRUISE_SPEED,JET_BOOST_SPEED}=movementProfiles;
  const {CLASSIC_ROSTER,CLASSIC_BY_ID,COMBINERS,COMBINER_BY_MEMBER,kindLabel,isRoadKind}=classicData;
  const layout=createWorldLayout(T),roadConvoy=createRoadConvoy(T,layout);
  const canvas = $('world');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const framePacing=createFramePacing({renderer,devicePixelRatio:window.devicePixelRatio||1});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new T.Scene();scene.userData.performance=framePacing;
  scene.background = new T.Color('#a6d1e3');
  scene.fog = new T.FogExp2('#b8d5d3', .0024);
  const camera = new T.PerspectiveCamera(49, 1, .15, 32000);
  const hemi = new T.HemisphereLight('#e2f4ff', '#73854c', 2.15);
  scene.add(hemi);
  const sun = new T.DirectionalLight('#fff0cf', 3.5);
  sun.position.set(-65, 95, 55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 230 });
  sun.shadow.normalBias = .045;
  sun.shadow.bias = -.00015;
  scene.add(sun, sun.target);

  const sky = new T.Mesh(new T.SphereGeometry(22000, 24, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { topColor: { value: new T.Color('#65a9d4') }, bottomColor: { value: new T.Color('#dbe8d7') } },
    vertexShader: 'varying vec3 vPos; void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'varying vec3 vPos; uniform vec3 topColor; uniform vec3 bottomColor; void main(){float h=clamp(normalize(vPos).y,0.0,1.0);gl_FragColor=vec4(mix(bottomColor,topColor,pow(h,.55)),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
  }));
  scene.add(sky);

  let seed = 87;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const height = layout.height;
  const terrainGeometry = new T.PlaneGeometry(6500, 4200, 520, 336);
  terrainGeometry.rotateX(-Math.PI / 2);
  const positions = terrainGeometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const groundColor = new T.Color();
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    positions.setY(i, height(x, z) - .015);
    const variation = Math.sin(x * .043 + Math.sin(z * .02)) * Math.cos(z * .035) * .035 + random() * .025;
    if(layout.regionAt(x,z)==='MAINLAND COAST'&&height(x,z)<4)groundColor.setHSL(.105,.4,.58+variation);else groundColor.setHSL(.23 + variation * .3, .35, .365 + variation);
    groundColor.toArray(colors, i * 3);
  }
  terrainGeometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  terrainGeometry.computeVertexNormals();
  const ground = new T.Mesh(terrainGeometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true;
  scene.add(ground);
  ground.userData.laserSurface='grass';const laserSurfaces=[];

  // Three crossed, slightly bent blades per tuft. All tufts share one draw call.
  const grassVertices = [];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3, dx = Math.cos(a) * .085, dz = Math.sin(a) * .085;
    grassVertices.push(-dx, 0, -dz, dx, 0, dz, dx * .6, .48, dz * .6);
  }
  const grassGeometry = new T.BufferGeometry();
  grassGeometry.setAttribute('position', new T.Float32BufferAttribute(grassVertices, 3));
  grassGeometry.computeVertexNormals();
  const windTime = { value: 0 };
  const grassMaterial = new T.MeshLambertMaterial({ color: '#79994a', side: T.DoubleSide });
  grassMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = windTime;
    shader.vertexShader = 'uniform float windTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(windTime * 1.6 + instanceMatrix[3].x * .2 + instanceMatrix[3].z * .14) * position.y * position.y * .3;');
  };
  const grass = new T.InstancedMesh(grassGeometry, grassMaterial, 28000);
  const dummy = new T.Object3D();
  const tint = new T.Color();
  for (let i = 0; i < grass.count; i++) {
    let x,z;do{const angle=random()*Math.PI*2,radius=5+Math.sqrt(random())*330;x=Math.sin(angle)*radius;z=Math.cos(angle)*radius;}while(layout.isRoad(x,z,2));
    dummy.position.set(x, height(x, z), z);
    dummy.rotation.set(0, random() * Math.PI, 0);
    dummy.scale.setScalar(.6 + random() * 1.25);
    dummy.updateMatrix(); grass.setMatrixAt(i, dummy.matrix);
    tint.setHSL(.20 + random() * .065, .35 + random() * .2, .38 + random() * .17);
    grass.setColorAt(i, tint);
  }
  grass.instanceMatrix.needsUpdate = true;
  grass.receiveShadow = false;
  grass.userData.clearable=true;grass.userData.clearRadius=.5;
  scene.add(grass);

  const stemGeometry = new T.CylinderGeometry(.02, .025, .34, 4);
  const stems = new T.InstancedMesh(stemGeometry, new T.MeshLambertMaterial({ color: '#5b783b' }), 600);
  const blossoms = new T.InstancedMesh(new T.IcosahedronGeometry(.075, 0), new T.MeshLambertMaterial({ color: '#ffe3a1' }), 600);
  for (let i = 0; i < 600; i++) {
    let x,z;do{const a=random()*Math.PI*2,r=7+Math.sqrt(random())*105;x=Math.sin(a)*r;z=Math.cos(a)*r;}while(layout.isRoad(x,z,2));const y=height(x,z);
    dummy.position.set(x, y + .17, z); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); stems.setMatrixAt(i, dummy.matrix);
    dummy.position.y += .18; dummy.scale.set(1.7, .45, 1.7); dummy.updateMatrix(); blossoms.setMatrixAt(i, dummy.matrix);
    blossoms.setColorAt(i, new T.Color(i % 4 ? '#ffedaa' : '#f5f5e6'));
  }
  stems.userData.clearable=true;blossoms.userData.clearable=true;scene.add(stems, blossoms);

  const colliders = [];
  const trunkMaterial = new T.MeshStandardMaterial({ color: '#695747', roughness: 1 });
  const leafMaterials = ['#63834b', '#557447', '#729252'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
  function tree(x, z, scale = 1) {
    if(layout.isRoad(x,z,6))return;
    const group = new T.Group(); group.position.set(x, height(x, z), z); group.scale.setScalar(scale);
    const trunk = new T.Mesh(new T.CylinderGeometry(.25, .48, 4.5, 7), trunkMaterial); trunk.position.y = 2.25; trunk.castShadow = true; group.add(trunk);
    for (let i = 0; i < 5; i++) {
      const leaf = new T.Mesh(new T.IcosahedronGeometry(2.4, 1), leafMaterials[i % 3]);
      leaf.position.set(Math.sin(i * 2.4) * 1.5, 4.8 + (i === 0 ? 1.25 : random() * 1.1), Math.cos(i * 2.4) * 1.3);
      leaf.scale.set(1.1, .8 + random() * .25, 1); leaf.castShadow = true; leaf.receiveShadow = true; group.add(leaf);
    }
    scene.add(group);group.userData.laserSurface='tree';group.userData.clearable=true;group.userData.clearRadius=8*scale;laserSurfaces.push(group);colliders.push({ x, z, radius: .55 * scale + 1.15,height:9*scale,kind:'tree',object:group });
  }
  tree(-27, -32, 1.45); tree(39, -48, 1.15); tree(-46, 19, 1.1); tree(66, 23, 1.35);
  for (let i = 0; i < 38; i++) { const a = random() * Math.PI * 2, r = 90 + random() * 150; tree(Math.sin(a) * r, Math.cos(a) * r, .75 + random() * 1.4); }

  const rockMaterial = new T.MeshStandardMaterial({ color: '#909585', roughness: 1, flatShading: true });
  for (let i = 0; i < 65; i++) {
    const a = random() * Math.PI * 2, r = 18 + random() * 240;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    if(layout.isRoad(x,z,3))continue;
    const rock = new T.Mesh(new T.DodecahedronGeometry(1, 0), rockMaterial);
    rock.position.set(x, height(x, z) + .15, z); rock.scale.set(.4 + random() * 1.4, .35 + random() * .8, .5 + random() * 1.2);
    rock.rotation.set(random(), random() * 4, random()); rock.castShadow = true; rock.receiveShadow = true;rock.userData.clearable=true;rock.userData.clearRadius=2;scene.add(rock);rock.userData.laserSurface='rock';laserSurfaces.push(rock);
  }

  const cloudMaterial = new T.MeshLambertMaterial({ color: '#fffdf1', flatShading: false });
  for (let i = 0; i < 19; i++) {
    const cloud = new T.Group(); const a = random() * Math.PI * 2, r = 180 + random() * 360;
    cloud.position.set(Math.sin(a) * r, 70 + random() * 80, Math.cos(a) * r);
    for (let j = 0; j < 5; j++) {
      const puff = new T.Mesh(new T.SphereGeometry(1, 10, 7), cloudMaterial);
      puff.position.set(j * 12 - 24, Math.sin(j * 1.6) * 4, random() * 7);
      puff.scale.set(14 + random() * 8, 5 + random() * 6, 9 + random() * 7); cloud.add(puff);
    }
    scene.add(cloud);
  }

  const expandedWorld=createExpandedWorld(T,{scene,layout,colliders,laserSurfaces,terrainGeometry,canvasFactory:typeof document.createElement==='function'?(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;}:undefined});
  expandedWorld.sceneryBatches.install(renderer);
  expandedWorld.civilianBatches.install(renderer,scene);
  const dayNight=createDayNightCycle(T,{scene,sky,sun,hemi,renderer,cloudMaterial});
  scene.userData.expandedWorld=expandedWorld;scene.userData.layout=layout;scene.userData.dayNight=dayNight;
  const rail=expandedWorld.transport.rail;scene.userData.railway=rail;
  const flights=expandedWorld.transport.flights;flights.setCamera(camera);scene.userData.airportFlights=flights;

  const player = new T.Group(); scene.add(player);
  const materials = {
    red: new T.MeshStandardMaterial({ color: '#be3029', metalness: .36, roughness: .4 }),
    redLight: new T.MeshStandardMaterial({ color: '#e04b39', metalness: .28, roughness: .36 }),
    blue: new T.MeshStandardMaterial({ color: '#1c4175', metalness: .45, roughness: .38 }),
    blueLight: new T.MeshStandardMaterial({ color: '#28578f', metalness: .4, roughness: .4 }),
    chrome: new T.MeshStandardMaterial({ color: '#c0cbd0', metalness: .65, roughness: .28 }),
    dark: new T.MeshStandardMaterial({ color: '#273238', metalness: .45, roughness: .55 }),
    tire: new T.MeshStandardMaterial({ color: '#161e22', roughness: .94 }),
    glass: new T.MeshStandardMaterial({ color: '#477f91', metalness: .5, roughness: .17, emissive: '#286272', emissiveIntensity: .15 }),
    shine: new T.MeshStandardMaterial({ color: '#9acbd3', metalness: .5, roughness: .25 }),
    eye: new T.MeshStandardMaterial({ color: '#bbfaff', emissive: '#5fe9ff', emissiveIntensity: 2, roughness: .2 }),
    light: new T.MeshStandardMaterial({ color: '#fff6cc', emissive: '#ffe8a5', emissiveIntensity: .7 }),
    yellow: new T.MeshStandardMaterial({ color: '#e5bd62', metalness: .4, roughness: .4 }),
    tail: new T.MeshStandardMaterial({ color: '#f75636', emissive: '#f03a22', emissiveIntensity: .5 })
  };
  const parts = [];
  const zero = [0, 0, 0], unit = [1, 1, 1];
  const vec = (a) => new T.Vector3(...a);
  const quat = (a) => new T.Quaternion().setFromEuler(new T.Euler(...a));
  function register(mesh, r, v, opts = {}) {
    mesh.castShadow = true; mesh.receiveShadow = true; player.add(mesh);
    parts.push({ mesh, r: vec(r), v: vec(v), rs: vec(opts.rs || unit), vs: vec(opts.vs || unit), rq: quat(opts.rr || zero), vq: quat(opts.vr || zero), limb: opts.limb, joint: opts.joint, delay: opts.delay || 0, wheel: opts.wheel || false });
    return mesh;
  }
  function box(size, material, r, v, opts) {
    return register(new T.Mesh(new T.BoxGeometry(...size), materials[material]), r, v, opts);
  }
  const cylinderGeometry = (rt, rb, h, n = 12) => new T.CylinderGeometry(rt, rb, h, n);
  const halfPi = Math.PI / 2;
  // Cab / chest: the same windows, grille and red panels become the truck.
  box([2.35, 1.42, .98], 'red', [0, 4.83, 0], [0, 1.75, 1.12], { vs: [1, 1.18, 2.05], delay: .12 });
  box([2.5, .18, 1.1], 'redLight', [0, 5.58, .01], [0, 2.67, 1.1], { vs: [1, 1, 1.95], delay: .12 });
  box([2.32, .12, 1.05], 'chrome', [0, 4.13, .02], [0, .86, 1.15], { vs: [1, 1, 1.95], delay: .12 });
  for (const side of [-1, 1]) {
    box([1.01, .79, .075], 'dark', [side * .575, 5.02, .529], [side * .575, 2.1, 2.168], { delay: .12 });
    box([.88, .65, .04], 'glass', [side * .575, 5.03, .577], [side * .575, 2.11, 2.215], { delay: .12 });
    box([.68, .055, .017], 'shine', [side * .58, 5.27, .602], [side * .58, 2.35, 2.24], { rr: [0, 0, -.10], vr: [0, 0, -.10], delay: .12 });
    box([.07, .62, .08], 'chrome', [side * .94, 4.98, .6], [side * .94, 2.06, 2.23], { delay: .12 });
    box([.04, .67, .7], 'glass', [side * 1.19, 5.03, -.04], [side * 1.19, 2.11, 1.53], { vs: [1, 1, 1.4], delay: .12 });
    box([.13, .04, .17], 'chrome', [side * 1.22, 4.48, .3], [side * 1.22, 1.6, 1.5], { delay: .12 });
    box([.29, .2, .11], 'light', [side * .91, 4.31, .58], [side * .91, 1.13, 2.23], { delay: .12 });
    box([.19, .12, .17], 'yellow', [side * .91, 5.7, .44], [side * .91, 2.81, 1.89], { delay: .12 });
    box([.11, .46, .29], 'chrome', [side * 1.39, 5.17, .38], [side * 1.39, 2.24, 1.77], { delay: .12 });
    register(new T.Mesh(cylinderGeometry(.036, .036, .5, 6), materials.chrome), [side * 1.29, 5.1, .12], [side * 1.29, 2.19, 1.5], { delay: .12 });
  }
  box([1.27, .48, .11], 'chrome', [0, 4.36, .57], [0, 1.21, 2.23], { vs: [1, 1.35, 1], delay: .12 });
  for (let i = 0; i < 6; i++) box([1.13, .035, .025], 'dark', [0, 4.18 + i * .066, .639], [0, .97 + i * .094, 2.299], { delay: .12 });
  box([2.65, .22, .19], 'chrome', [0, 3.98, .54], [0, .66, 2.27], { delay: .15 });
  box([1.68, .8, .38], 'red', [0, 4.85, -.66], [0, 1.75, .07], { delay: .1 });
  box([1.92, 1.19, .25], 'blue', [0, 4.64, -.95], [0, 1.12, -1.48], { vs: [1.25, .19, 11], delay: .22 });

  // Helmet, tall blue antennae, cyan eyes, and a silver faceplate.
  box([.87, .81, .78], 'blue', [0, 6.07, 0], [0, 2.04, .75], { joint: 'neck', vs: [.07, .07, .07] });
  box([.27, .75, .87], 'blueLight', [0, 6.15, .02], [0, 2.09, .75], { joint: 'neck', vs: [.07, .07, .07] });
  box([.63, .49, .14], 'dark', [0, 5.97, .43], [0, 2.0, .77], { joint: 'neck', vs: [.07, .07, .07] });
  box([.6, .32, .18], 'chrome', [0, 5.82, .5], [0, 1.95, .77], { joint: 'neck', rr: [-.13, 0, 0], vs: [.07, .07, .07] });
  box([.055, .28, .025], 'shine', [0, 5.84, .604], [0, 1.95, .79], { joint: 'neck', vs: [.07, .07, .07] });
  for (const side of [-1, 1]) {
    box([.25, .085, .055], 'eye', [side * .185, 6.06, .514], [side * .02, 2.02, .78], { joint: 'neck', rr: [0, 0, side * .08], vs: [.07, .07, .07] });
    box([.2, .65, .49], 'blue', [side * .5, 6.03, -.03], [side * .05, 2.01, .73], { joint: 'neck', vs: [.07, .07, .07] });
    box([.105, 1.12, .16], 'blueLight', [side * .59, 6.27, -.01], [side * .06, 2.08, .74], { joint: 'neck', vs: [.07, .07, .07] });
    box([.06, .44, .09], 'chrome', [side * .59, 6.35, .08], [side * .06, 2.08, .76], { joint: 'neck', vs: [.07, .07, .07] });
  }

  box([1.25, .7, .8], 'dark', [0, 3.64, .01], [0, 1.05, -.1], { vs: [1, .4, 2], delay: .25 });
  for (let i = 0; i < 3; i++) box([1.08, .12, .13], 'chrome', [0, 3.43 + i * .2, .47], [0, 1 + i * .07, -.18], { vs: [1, .5, 1], delay: .25 });
  box([1.73, .44, .94], 'blue', [0, 3.12, 0], [0, .81, -.26], { vs: [1.15, .7, 1.5], delay: .28 });
  box([.56, .28, .1], 'chrome', [0, 3.14, .52], [0, .84, -.29], { delay: .28 });
  for (const side of [-1, 1]) {
    box([.29, .15, .1], 'yellow', [side * .63, 3.14, .52], [side * .63, .84, -.29], { delay: .28 });
    const limb = side === -1 ? 'leftArm' : 'rightArm';
    box([.86, .86, .95], 'redLight', [side * 1.65, 4.95, -.02], [side * 1.04, 1.27, -.15], { vs: [.65, 1, 1], limb, delay: .04 });
    box([.91, .1, 1], 'chrome', [side * 1.65, 5.34, -.02], [side * 1.04, 1.31, -.62], { vr: [halfPi, 0, 0], vs: [.65, 1, 1], limb, delay: .04 });
    box([.52, .67, .62], 'dark', [side * 1.68, 4.24, 0], [side * 1.06, 1.07, -.65], { vr: [halfPi, 0, 0], limb, delay: .08 });
    box([.74, .87, .81], 'red', [side * 1.7, 3.68, .05], [side * 1.05, .97, -1.04], { vr: [halfPi, 0, 0], vs: [.8, 1, .8], limb, joint: 'Elbow', delay: .12 });
    box([.5, .11, .08], 'chrome', [side * 1.7, 3.71, .5], [side * 1.04, 1.3, -1.09], { vr: [halfPi, 0, 0], limb, joint: 'Elbow', delay: .12 });
    box([.57, .43, .62], 'blue', [side * 1.7, 3.02, .1], [side * 1.05, .91, -1.63], { vr: [halfPi, 0, 0], limb, joint: 'Wrist', delay: .12 });
    for (let i = 0; i < 3; i++) box([.095, .16, .04], 'blueLight', [side * 1.7 - .17 + i * .17, 2.98, .43], [side * 1.05 - .17 + i * .17, 1.23, -1.7], { vr: [halfPi, 0, 0], limb, joint: 'Wrist', delay: .12 });
    // Tall stacks remain attached to the cab in either form.
    register(new T.Mesh(cylinderGeometry(.105, .105, 1.48), materials.chrome), [side * 1.39, 5.35, -.54], [side * 1.36, 2.05, .03], { delay: .08 });
    register(new T.Mesh(cylinderGeometry(.14, .14, .45), materials.dark), [side * 1.39, 4.88, -.54], [side * 1.36, 1.55, .03], { delay: .08 });
    register(new T.Mesh(cylinderGeometry(.085, .085, .03), materials.dark), [side * 1.39, 6.101, -.54], [side * 1.36, 2.801, .03], { delay: .08 });
  }

  function wheel(r, v, limb, radius = .48, joint) {
    const group = new T.Group();
    const tireGeometry = cylinderGeometry(radius, radius, .32, 20); tireGeometry.rotateZ(halfPi);
    const tire = new T.Mesh(tireGeometry, materials.tire); tire.castShadow = true; group.add(tire);
    const hubGeometry = cylinderGeometry(radius * .6, radius * .6, .345, 14); hubGeometry.rotateZ(halfPi);
    const hub = new T.Mesh(hubGeometry, materials.chrome); hub.castShadow = true; group.add(hub);
    const centerGeometry = cylinderGeometry(radius * .22, radius * .22, .365, 10); centerGeometry.rotateZ(halfPi);
    group.add(new T.Mesh(centerGeometry, materials.dark));
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const bolt = new T.Mesh(new T.BoxGeometry(.018, .07, .07), materials.dark);
      bolt.position.set(side * .177, Math.sin(i / 6 * Math.PI * 2) * radius * .43, Math.cos(i / 6 * Math.PI * 2) * radius * .43); group.add(bolt);
    }
    register(group, r, v, { limb, joint, delay: .2, wheel: true });
  }
  for (const side of [-1, 1]) {
    const limb = side === -1 ? 'leftLeg' : 'rightLeg';
    box([.68, 1.1, .74], 'chrome', [side * .61, 2.49, -.02], [side * .62, .8, -.82], { vr: [halfPi, 0, 0], limb, delay: .18 });
    box([.46, .8, .07], 'dark', [side * .61, 2.5, .39], [side * .62, 1.2, -.84], { vr: [halfPi, 0, 0], limb, delay: .18 });
    box([.83, .33, .97], 'blueLight', [side * .61, 1.99, .03], [side * .62, .76, -1.31], { vr: [halfPi, 0, 0], limb, joint: 'Knee', delay: .2 });
    box([.87, 1.28, .96], 'blue', [side * .61, 1.23, -.01], [side * .62, .69, -1.79], { vr: [halfPi, 0, 0], vs: [1, 1.15, .65], limb, joint: 'Knee', delay: .2 });
    box([.65, .81, .08], 'blueLight', [side * .61, 1.3, .51], [side * .62, 1.02, -1.86], { vr: [halfPi, 0, 0], limb, joint: 'Knee', delay: .2 });
    for (let i = 0; i < 3; i++) box([.47, .05, .04], 'chrome', [side * .61, 1.12 + i * .17, .565], [side * .62, 1.07, -1.68 - i * .17], { vr: [halfPi, 0, 0], limb, joint: 'Knee', delay: .2 });
    box([.99, .49, 1.39], 'blue', [side * .61, .26, .23], [side * .62, .75, -2.52], { vs: [1.05, .8, .45], limb, joint: 'Ankle', delay: .24 });
    box([.87, .14, .2], 'chrome', [side * .61, .15, .96], [side * .62, .65, -2.87], { limb, joint: 'Ankle', delay: .24 });
    box([.24, .15, .06], 'tail', [side * .61, .34, -.49], [side * 1.02, .83, -2.87], { limb, joint: 'Ankle', delay: .24 });
    wheel([side * 1.15, 1.53, -.06], [side * 1.31, .52, -1.3], limb, .5, 'Knee');
    wheel([side * 1.15, .63, -.06], [side * 1.31, .52, -2.35], limb, .5, 'Knee');
    wheel([side * 1.28, 4.22, -.16], [side * 1.31, .52, 1.35], null, .5);
    register(new T.Mesh(cylinderGeometry(.25, .25, 1.05, 16), materials.chrome), [side * .98, 2.66, -.08], [side * 1.05, .61, -.24], { vr: [halfPi, 0, 0], vs: [1, 1, 1], limb, delay: .2 });
  }
  // Fifth wheel on the rear chassis, folded against the backpack in robot mode.
  register(new T.Mesh(cylinderGeometry(.53, .53, .12, 16), materials.dark), [0, 4.65, -1.13], [0, 1.27, -1.75], { rr: [halfPi, 0, 0], delay: .2 });

  const optimus = new T.Group(); optimus.name = 'Optimus Prime';
  for (const part of parts) optimus.add(part.mesh);
  player.add(optimus); player.name = 'Player';player.userData.actor='optimus';
  const blitzwing = createBlitzwing(T); player.add(blitzwing.group); blitzwing.group.visible = false;
  const ironhide = createIronhide(T);
  const companion = new T.Group(); companion.name = 'Companion'; scene.add(companion); companion.add(ironhide.group);
  companion.position.set(0,height(0,-8),-8);
  const megatron=createMegatron(T);
  const seekerRigs=Object.fromEntries(['starscream','thundercracker','skywarp'].map(id=>[id,createSeeker(T,id)]));
  const reinforcementIds=['jazz','sideswipe','mirage','bluestreak','sunstreaker','brawn'];
  const botRigs=Object.fromEntries(['wheeljack','ratchet','bumblebee',...reinforcementIds].map(id=>[id,createAutobot(T,id)]));
  botRigs.omega=createOmegaSupreme(T);
  const omegaScale=botRigs.omega.group.scale.x;
  const omegaLaser=createLaserCannon(T,{scene,surfaces:laserSurfaces,terrainHeight:(x,z)=>scene.userData.baseBuilding?.groundHeight(x,z)??height(x,z)});
  let fireQueued=false,omegaAim=null;
  const cannonDirection=new T.Vector3(),muzzlePosition=new T.Vector3();
  const cassetteRigs=Object.fromEntries(['soundwave','ravage','laserbeak','rumble','frenzy'].map(id=>[id,createCassetteCharacter(T,id)]));
  const constructRigs=Object.fromEntries(constructiconIds.map(id=>[id,createConstructicon(T,id)]));
  const devastator=createDevastator(T,constructRigs);
  let devastatorActive=false,assembly=null,combineInitiator='scrapper',pendingCombine=null;
  const classicRigs={},comboRigs={devastator},combinedTeams=new Set(),combineInitiators={},actorLods={};
  const trailer=createOptimusTrailer(T);scene.add(trailer.group);
  scene.userData.roadConvoy=roadConvoy;scene.userData.trailer=trailer;
  const devTeam={id:'devastator',name:'Devastator',faction:'decepticon',team:'Constructicons',members:constructiconIds};
  const allTeams=[devTeam,...COMBINERS],teamById=Object.fromEntries(allTeams.map(team=>[team.id,team])),teamByMember={...COMBINER_BY_MEMBER,...Object.fromEntries(constructiconIds.map(id=>[id,devTeam]))};
  const classicReserve=new T.Group();classicReserve.name='Hangar reserve';
  const backstage=new T.Group();backstage.name='Inactive characters';backstage.visible=false;scene.add(backstage);backstage.add(megatron.group);
  const backstageMatrices=backstage.updateMatrixWorld;backstage.updateMatrixWorld=function(force){if(this.visible)backstageMatrices.call(this,force);};
  for(const rig of [...Object.values(seekerRigs),...Object.values(botRigs),...Object.values(cassetteRigs),...Object.values(constructRigs),devastator])backstage.add(rig.group);
  const models={optimus,ironhide:ironhide.group,blitzwing:blitzwing.group,megatron:megatron.group,devastator:devastator.group,...Object.fromEntries([...Object.entries(seekerRigs),...Object.entries(botRigs),...Object.entries(cassetteRigs),...Object.entries(constructRigs)].map(([id,rig])=>[id,rig.group]))};
  const names={optimus:'Optimus Prime',ironhide:'Ironhide',blitzwing:'Blitzwing',megatron:'Megatron',starscream:'Starscream',thundercracker:'Thundercracker',skywarp:'Skywarp',wheeljack:'Wheeljack',ratchet:'Ratchet',bumblebee:'Bumblebee',soundwave:'Soundwave',ravage:'Ravage',laserbeak:'Laserbeak',rumble:'Rumble',frenzy:'Frenzy'};
  Object.assign(names,{scrapper:'Scrapper',hook:'Hook',bonecrusher:'Bonecrusher',longhaul:'Long Haul',scavenger:'Scavenger',mixmaster:'Mixmaster',devastator:'Devastator',omega:'Omega Supreme'});
  Object.assign(names,{jazz:'Jazz',sideswipe:'Sideswipe',mirage:'Mirage',bluestreak:'Bluestreak',sunstreaker:'Sunstreaker',brawn:'Brawn'});
  const legacyAutobots=['optimus','ironhide','wheeljack','ratchet','bumblebee','omega',...reinforcementIds],legacyDecepticons=['blitzwing','megatron','starscream','thundercracker','skywarp','soundwave','ravage','laserbeak','rumble','frenzy',...constructiconIds];
  const autobots=[...legacyAutobots,...CLASSIC_ROSTER.filter(d=>d.faction==='autobot').map(d=>d.id)],decepticons=[...legacyDecepticons,...CLASSIC_ROSTER.filter(d=>d.faction==='decepticon').map(d=>d.id)];
  Object.assign(names,Object.fromEntries([...CLASSIC_ROSTER,...COMBINERS].map(d=>[d.id,d.name])));
  const isClassic=id=>id in CLASSIC_BY_ID,isCombined=id=>id in teamById,combinedMember=id=>!!teamByMember[id]&&combinedTeams.has(teamByMember[id].id);
  const storageFor=id=>isClassic(id)||(isCombined(id)&&id!=='devastator')?classicReserve:backstage;
  function ensureModel(id){if(models[id])return models[id];if(isClassic(id)){classicRigs[id]=createClassicRig(T,CLASSIC_BY_ID[id]);models[id]=classicRigs[id].group;classicReserve.add(models[id]);if(id==='blaster')for(const child of allCassetteIds.filter(key=>cassetteOwner[key]===id))dockCassette(child);return models[id];}if(isCombined(id)){const team=teamById[id];for(const member of team.members)ensureModel(member);comboRigs[id]=createClassicCombiner(T,team,classicRigs);models[id]=comboRigs[id].group;classicReserve.add(models[id]);return models[id];}throw new Error('Unknown character '+id);}
  const isConstructor=id=>constructiconIds.includes(id),combineKey=id=>!!teamByMember[id]||isCombined(id);
  const isGiant=id=>id==='omega'||(isCombined(id)&&id!=='reflector')||!!CLASSIC_BY_ID[id]?.titan;
  const isCityTitan=id=>!!CLASSIC_BY_ID[id]?.titan;
  const actorRadius=id=>isCityTitan(id)?models[id]?.userData.groundRadius||CLASSIC_BY_ID[id].scale*2:id==='omega'?16:isCombined(id)&&id!=='reflector'?8:3.5;
  const squadClearance=(a,b,fallback)=>isCityTitan(a)||isCityTitan(b)?actorRadius(a)+actorRadius(b)+4:fallback;
  const selectableTeam=id=>squadFor(id).flatMap(key=>{const team=teamByMember[key];return team&&combinedTeams.has(team.id)?(key===team.members[0]?[team.id]:[]):[key];});
  const isSeeker=id=>Object.hasOwn(seekerRigs,id),canFly=id=>id==='omega'||id==='blitzwing'||id==='laserbeak'||isSeeker(id)||CLASSIC_BY_ID[id]?.base===2||!!CLASSIC_BY_ID[id]?.alts.some(a=>a.mode===2&&classicData.isFlightKind(a.kind));
  const baseForm=id=>CLASSIC_BY_ID[id]?.base??(id==='laserbeak'?2:0),alternateForm=id=>CLASSIC_BY_ID[id]?.alts[0]?.mode??(id in cassetteRigs?3:isSeeker(id)?2:1);
  const cassetteIds=['ravage','laserbeak','rumble','frenzy'],allCassetteIds=[...cassetteIds,'buzzsaw','ratbat','slugfest','overkill','eject','rewind','steeljaw','ramhorn'];
  const cassetteOwner=Object.fromEntries(allCassetteIds.map(id=>[id,['eject','rewind','steeljaw','ramhorn'].includes(id)?'blaster':'soundwave']));
  const SEEKER_MACH_ONE=343,SEEKER_TOP_SPEED=SEEKER_MACH_ONE*3,isSupersonicSeeker=id=>isSeeker(id)||['ramjet','dirge','thrust'].includes(id);
  scene.userData.seekerFlight={ids:['starscream','thundercracker','skywarp','ramjet','dirge','thrust'],machOne:SEEKER_MACH_ONE,topSpeed:SEEKER_TOP_SPEED};
  const jet=id=>isFastJet(id,CLASSIC_BY_ID[id]),gait=id=>titanGait(CLASSIC_BY_ID[id],models[id]?.userData.height);
  const phaseDistance=(id,meters)=>meters*(gait(id)?.phasePerMeter||1.85);
  scene.userData.movementProfiles={jet,gait,jetCruise:JET_CRUISE_SPEED,jetBoost:JET_BOOST_SPEED};
  const cruiseHeight=id=>allCassetteIds.includes(id)?16:id==='omega'?220:65;
  const storedCassettes=new Set(allCassetteIds),ejectingCassettes=new Map(),doorHolds={soundwave:0,blaster:0},doorAmounts={soundwave:0,blaster:0};
  let pendingRavage=null,pendingCassetteOwner='soundwave',chestAmount=0,chestHold=0;
  const factionFor=id=>CLASSIC_BY_ID[id]?.faction||teamById[id]?.faction||(legacyAutobots.includes(id)?'autobot':'decepticon');
  const rosterPresets=createRosterPresets(autobots,decepticons,allTeams);
  let rosterMode='g1',modeMenuOpen=true,hasStarted=false,missions=null,baseBuilding=null,vehicleLights=null,minds=null,battle=null,weapons=null,experience='free';
  let jointTest = null, startup = null;
  const modeAllows=id=>rosterPresets[rosterMode].ids.has(id);
  const squadFor=id=>rosterPresets[rosterMode][factionFor(id)==='autobot'?'autobots':'decepticons'];
  function toggleRosterModes(open=true){
    if(!open&&!hasStarted)return;
    if(open)missions?.close();
    modeMenuOpen=open;$('roster-modes').hidden=!open;keys.clear();fireQueued=false;pendingRavage=null;dragging=false;
    if(open){toggleHangar(false);$('resume-roster-mode').hidden=!hasStarted;$('start-'+rosterMode).focus();}
    else canvas.focus({preventScroll:true});
  }
  function startRosterMode(mode){
    if(!startup?.ready||!rosterPresets[mode])return;
    flights.reset();
    const leader=factionFor(character)==='autobot'?'optimus':mode==='s1'?'megatron':'blitzwing';rosterMode=mode;hasStarted=true;modeMenuOpen=false;$('roster-modes').hidden=true;
    scene.userData.rosterMode=mode;scene.userData.activeRosters=rosterPresets[mode];
    battle?.setEnabled(false);chooseCharacter(leader,true);battle?.setEnabled(experience==='battle');filterHangar();notice(rosterPresets[mode].label+' · H chooses a Transformer · M changes roster');
  }
  const livingTeam=id=>selectableTeam(id).filter(key=>modeAllows(key)&&factionFor(key)===factionFor(id)&&(!battle?.enabled||battle.alive(key)));
  const switchableTeam=id=>livingTeam(id).filter(key=>!(heldMegatron&&key==='megatron')&&!storedCassettes.has(key)&&!ejectingCassettes.has(key)&&(!missions?.isAssigned(key)||key===id)&&(!missions?.isExhausted(key)||key===id));
  const buddyOf=id=>{const ids=switchableTeam(id);return ids.length?ids[(ids.indexOf(id)+1)%ids.length]:id;};
  function switchUnavailableMessage(id){
    const faction=factionFor(id)==='autobot'?'Autobot':'Decepticon',living=livingTeam(id);
    if(battle?.enabled&&!battle.alive(id))return'Your '+faction+' squad has been defeated. M → choose a roster to start a new battle.';
    if(battle?.enabled&&living.length===1&&living[0]===id)return names[id]+' is your last surviving '+faction+'. You stay in control.';
    const deployed=living.filter(key=>key!==id&&!storedCassettes.has(key)&&!ejectingCassettes.has(key)&&!(heldMegatron&&key==='megatron'));
    return deployed.length?'Your remaining '+faction+' teammates are on missions or recovering. You stay in control of '+names[id]+'.':'No other deployed '+faction+' is available to switch to. You stay in control of '+names[id]+'.';
  }
  const formsFor=id=>id==='omega'?[0,1,2]:isCityTitan(id)?[baseForm(id)]:isCombined(id)?[teamById[id].camera?3:0]:isClassic(id)?[...new Set([baseForm(id),...CLASSIC_BY_ID[id].alts.map(a=>a.mode)])]:id==='blitzwing'?[0,1,2]:id==='megatron'?[0,4,1]:id in cassetteRigs?[baseForm(id),3]:isSeeker(id)?[0,2]:[0,1];
  const nextForm=(id,f)=>{const forms=formsFor(id);return forms[(forms.indexOf(f)+1)%forms.length];};
  const simpleBlends={optimus:0,ironhide:0,soundwave:0,ravage:0,laserbeak:0,rumble:0,frenzy:0,wheeljack:0,ratchet:0,bumblebee:0,megatron:0,starscream:0,thundercracker:0,skywarp:0};
  for(const id of constructiconIds)simpleBlends[id]=0;
  simpleBlends.omega=0;
  for(const id of reinforcementIds)simpleBlends[id]=0;
  let blitzDesired=0,pendingSwitch=false,pendingGun=null,heldMegatron=null,megaReturning=false;
  const decepticon=()=>factionFor(character)==='decepticon';
  const followerStates=[{root:companion,velocity:new T.Vector3(),phase:0,wheel:0}];
  companion.userData.actor='ironhide';
  function addFollower(){const root=new T.Group();root.name='Formation '+(followerStates.length+1);root.visible=false;scene.add(root);const state={root,velocity:new T.Vector3(),phase:0,wheel:0,fallVelocity:0};followerStates.push(state);return state;}
  for(let i=0;i<Math.max(autobots.length,decepticons.length)+2;i++)addFollower();
  function put(root,id){
    // Reused slots may still contain a casualty or a temporary medic. Keep one actor per root without resetting its pose.
    for(const [other,model]of Object.entries(models))if(other!==id&&model.parent===root)storageFor(other).add(model);
    root.add(ensureModel(id));root.userData.actor=id;root.visible=true;
  }
  const nativeActorForm=id=>id==='omega'&&omegaFlight>.999?2:isCombined(id)?(teamById[id].camera?3:0):isClassic(id)?classicRigs[id]?.current??baseForm(id):id==='blitzwing'?blitzwing.current:id==='megatron'&&heldMegatron?4:id in simpleBlends?(simpleBlends[id]>.99999?alternateForm(id):baseForm(id)):baseForm(id);
  const actorForm=id=>{const value=nativeActorForm(id);return value===2&&!canFly(id)?baseForm(id):value;};
  const ready=id=>isClassic(id)?!classicRigs[id]?.transitioning:id==='megatron'&&megatron.specialActive?false:id==='blitzwing'?blitzwing.current===blitzDesired:id in simpleBlends?(simpleBlends[id]===0||simpleBlends[id]===1):true;
  function onField(id){return player.userData.actor===id||followerStates.some(state=>state.root.visible&&state.root.userData.actor===id);}
  function stageActor(id){
    if(!id||!models[id])return;storageFor(id).add(models[id]);models[id].position.set(0,0,0);models[id].quaternion.identity();
    if(isClassic(id))classicRigs[id].snap();else if(id in simpleBlends)simpleBlends[id]=0;
    if(id==='blitzwing'){blitzwing.snap(0);blitzDesired=0;}
  }
  function acquireFollower(protectedIds=new Set()){
    return followerStates.find(state=>!state.root.visible)||addFollower();
  }
  function ensureVisibleActor(id,protectedIds=new Set()){
    if(onField(id))return;ensureModel(id);const state=acquireFollower(protectedIds);put(state.root,id);const index=followerStates.indexOf(state),slot=squadSlot(id,Math.min(index,5)),offset=new T.Vector3(slot.side,0,-slot.back).applyAxisAngle(new T.Vector3(0,1,0),yaw);state.root.position.copy(player.position).add(offset);state.root.position.y=height(state.root.position.x,state.root.position.z)+(baseForm(id)===2?cruiseHeight(id):0);state.root.rotation.set(0,yaw,0);state.velocity.set(0,0,0);
  }
  function gatherTeam(team){const protectedIds=new Set(team.members);for(const id of team.members)if(id!==character)ensureVisibleActor(id,protectedIds);}
  let pendingRoster=null,hangarOpen=false,hangarFaction='all';
  function selectActor(id){
    if(modeMenuOpen||!modeAllows(id))return;
    if(battle?.enabled&&!battle.alive(id)){notice(names[id]+' has been destroyed. Start a new battle from M to reset.');return;}
    if(missions?.isExhausted(id)){notice(names[id]+' is waiting for Ratchet to stabilize them.');return;}
    if(transforming||assembly||megaReturning){notice('Finish transforming before selecting a character.');return;}
    if(missions?.isAssigned(id))missions.recall(id);
    const team=teamById[id],memberTeam=teamByMember[id];
    if(memberTeam&&combinedTeams.has(memberTeam.id)){combineInitiators[memberTeam.id]=id;selectActor(memberTeam.id);if(character===memberTeam.id)combineConstructicons();else pendingRoster=id;return;}
    if(team&&!combinedTeams.has(id)){selectActor(team.members[0]);if(character===team.members[0])combineConstructicons();else pendingRoster=id;return;}
    if(factionFor(id)!==factionFor(character))chooseCharacter(factionFor(id)==='autobot'?'optimus':'blitzwing');
    if(storedCassettes.has(id)){const owner=cassetteOwner[id];if(character!==owner){selectActor(owner);if(character!==owner){pendingRoster=id;toggleHangar(false);return;}}if(form!==0){pendingRoster=id;transform(0);toggleHangar(false);return;}pendingRoster=id;ejectCassette(id);toggleHangar(false);return;}
    if(id===character){toggleHangar(false);return;}
    if(form===2&&altitude>.1&&!canFly(id)){pendingRoster=id;transform(formsFor(character).includes(0)?0:3);toggleHangar(false);return;}
    ensureVisibleActor(id);if(!ready(id)){pendingRoster=id;toggleHangar(false);return;}takeControl(id);toggleHangar(false);
  }
  function toggleHangar(value=!hangarOpen){hangarOpen=value;$('hangar').hidden=!value;keys.clear();fireQueued=false;dragging=false;if(value){filterHangar();$('hangar-search').focus();}else canvas.focus({preventScroll:true});}
  function filterHangar(){const query=String($('hangar-search').value||'').trim().toLowerCase();let count=0;for(const id of [...autobots,...decepticons,...allTeams.map(team=>team.id)]){const data=CLASSIC_BY_ID[id]||teamById[id],text=[names[id],data?.team,...(data?.aliases||[])].join(' ').toLowerCase(),show=modeAllows(id)&&(hangarFaction==='all'||factionFor(id)===hangarFaction)&&text.includes(query);$('pick-'+id).hidden=!show;if(show)count++;}$('hangar-count').textContent=count+' CHARACTERS';}
  function promoteActor(actor){
    if(actor===character)return;
    const state=followerStates.find(state=>state.root.visible&&state.root.userData.actor===actor);
    if(!state||state.root===companion)return;
    const first=followerStates[0],a=companion.userData.actor,b=state.root.userData.actor,p=companion.position.clone(),q=companion.quaternion.clone();
    if(!companion.visible||!a){companion.position.copy(state.root.position);companion.quaternion.copy(state.root.quaternion);put(companion,b);state.root.visible=false;state.root.userData.actor=null;first.velocity.set(0,0,0);state.velocity.set(0,0,0);return;}
    companion.position.copy(state.root.position);companion.quaternion.copy(state.root.quaternion);state.root.position.copy(p);state.root.quaternion.copy(q);
    put(companion,b);put(state.root,a);first.velocity.set(0,0,0);state.velocity.set(0,0,0);
  }
  function promoteNext(){promoteActor(buddyOf(character));}
  function formationSlot(i){if(i===0)return{side:0,back:8};if(i<11){const row=Math.ceil(i/2);return{side:(i%2?-1:1)*(row%2?8:16),back:8+row*10};}const n=i-11;return{side:((n%12)-5.5)*14,back:100+Math.floor(n/12)*15};}
  function squadSlot(id,i,requestedForm=form){
    const slot=formationSlot(i),small=character==='soundwave'&&requestedForm===3&&id in cassetteRigs,giantSpace=character==='devastator'||id==='devastator'?1.6:1;
    let side=id==='omega'?0:slot.side*(small?.1:giantSpace),back=id==='omega'?88:(i===0?(form===2?13:form===1||form===6?9.5:8):slot.back)*(small?.1:giantSpace)+(character==='omega'?26:0);
    if(isCityTitan(id)){side={metroplex:-175,fortressmaximus:175,trypticon:-205,scorponok:190}[id]||160;back=id==='trypticon'?215:245;}
    else if(isCityTitan(character)){side*=1.35;back+=actorRadius(character)+20;}
    return{side,back};
  }
  const keys = new Set();
  const aimCursor=new T.Vector2(),aimRaycaster=new T.Raycaster();let wasAiming=false;
  function aiming(){const alternate=weapons?.alternateProfile(character);return (keys.has('ShiftLeft')||keys.has('ShiftRight'))&&(form===0||isCombined(character)&&form===3||alternate&&!alternate.aircraft)&&!transforming&&!assembly&&!modeMenuOpen&&!hangarOpen&&!missions?.isOpen()&&!baseBuilding?.active&&!battle?.workshop.isOpen()&&ready(character);}
  function aimPoint(){
    camera.updateMatrixWorld();aimRaycaster.setFromCamera(aiming()?aimCursor:new T.Vector2(),camera);const ray=aimRaycaster.ray;let point=ray.at(600,new T.Vector3()),nearest=600;
    const candidates=[...followerStates.filter(s=>s.root.visible&&s.root.userData.actor).map(s=>({id:s.root.userData.actor,root:s.root})),...(battle?.enabled?[...battle.actors.values()].filter(a=>a.root.visible):[])];
    for(const a of candidates){if(factionFor(a.id)===factionFor(character))continue;const h=Math.min(35,models[a.id].userData.height||6),hit=ray.intersectSphere(new T.Sphere(a.root.position.clone().add(new T.Vector3(0,h*.55,0)),Math.min(18,Math.max(3,h*.4))),new T.Vector3());if(hit&&ray.origin.distanceTo(hit)<nearest){nearest=ray.origin.distanceTo(hit);point=hit;}}
    if(decepticon())for(const person of expandedWorld.life.people){if(person.incapacitated)continue;const hit=ray.intersectSphere(new T.Sphere(person.model.position.clone().add(new T.Vector3(0,1,0)),1.1),new T.Vector3());if(hit&&ray.origin.distanceTo(hit)<nearest){nearest=ray.origin.distanceTo(hit);point=hit;}}
    const plane=flights.raycast(ray.origin,ray.direction,nearest);if(plane&&plane.distance<nearest){nearest=plane.distance;point=plane.point.clone();}
    aimRaycaster.far=nearest;const wall=aimRaycaster.intersectObjects(laserSurfaces,true)[0];if(wall&&wall.distance<nearest)point=wall.point.clone();return point;
  }
  function weaponTarget(){return weapons?.alternateProfile(character)?.aircraft?camera.getWorldPosition(new T.Vector3()).addScaledVector(camera.getWorldDirection(new T.Vector3()),900):aimPoint();}
  function syncAim(){const active=aiming(),flight=!!weapons?.alternateProfile(character)?.aircraft&&ready(character)&&!transforming&&!modeMenuOpen&&!hangarOpen&&!missions?.isOpen()&&!baseBuilding?.active;
    document.body.dataset.aiming=String(active||flight);$('aim-reticle').hidden=!(active||flight);$('aim-readout').hidden=!(active||flight);
    if(active||flight){const target=weaponTarget();weapons?.aim(character,target);let cursor=aimCursor;
      if(flight){const shot=weapons.shot(character,target);if(shot){const p=shot.from.clone().addScaledVector(shot.direction,250).project(camera);cursor=new T.Vector2(T.MathUtils.clamp(p.x,-.9,.9),T.MathUtils.clamp(p.y,-.85,.85));}else cursor=new T.Vector2();}
      $('aim-reticle').style.left=((cursor.x+1)*50)+'%';$('aim-reticle').style.top=((1-cursor.y)*50)+'%';const profile=weapons?.profileFor(character);$('aim-readout').textContent=(profile?.name||'Weapon')+' · '+(battle?.weaponDamageFor(character)||profile?.damage||0)+' DAMAGE · '+(flight?'X / FIRE · SHIFT BOOST':'Click / X to fire');}
    wasAiming=active;
  }
  scene.userData.aimControl={cursor:aimCursor,active:aiming,target:aimPoint};

  let character = 'optimus', form = 0, targetForm = 0, blend = 0, transforming = false, landing = false;
  let altitude = 0, yaw = 0, orbitYaw = .48, orbitPitch = .23, distance = 18.5, visualHeight = 3.2;
  let standingSupport=null,landingSupport=null,fallVelocity=0,takeoffStart=0,omegaFlight=0;
  let truckSpeed = 0, walkPhase = 0, wheelAngle = 0, soundEnabled = false;
  let dragging = false, dragPointer = null, lastX = 0, lastY = 0, lastLook = 0;
  let noticeTimer = 0, welcomeTimer = 0, uiTimer = 0, elapsed = 0, moved = false;
  const velocity = new T.Vector3(), wanted = new T.Vector3(), camTarget = new T.Vector3(0, 3, 0);
  const desiredCamera = new T.Vector3(), smoothTarget = new T.Vector3(0, 3, 0);
  const limbQuaternion = new T.Quaternion(), spinQuaternion = new T.Quaternion(), axisX = new T.Vector3(1, 0, 0);
  const limbPivots = { leftLeg: new T.Vector3(-.61, 3, 0), rightLeg: new T.Vector3(.61, 3, 0), leftArm: new T.Vector3(-1.65, 5.12, 0), rightArm: new T.Vector3(1.65, 5.12, 0) };
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
  const angleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const vehicleNames={optimus:'truck',ironhide:'van',wheeljack:'car',ratchet:'ambulance',bumblebee:'car',blitzwing:'tank',megatron:'tank'};
  Object.assign(vehicleNames,{scrapper:'loader',hook:'crane',bonecrusher:'bulldozer',longhaul:'dump truck',scavenger:'excavator',mixmaster:'mixer',omega:'rocket base'});
  Object.assign(vehicleNames,{jazz:'race car',sideswipe:'sports car',mirage:'formula racer',bluestreak:'sports coupe',sunstreaker:'supercar',brawn:'off-road'});
  const transformDuration=id=>id==='omega'?2.6:autobots.includes(id)?1.18:1.75;
  const classicAlt=(id,f)=>CLASSIC_BY_ID[id]?.alts.find(a=>a.mode===f);
  const stationary=(id,f)=>id==='omega'&&f===1||!!classicAlt(id,f)?.stationary||id==='reflector'||f===3;
  const fastRoadForm=(id,f)=>isClassic(id)&&isRoadKind(classicAlt(id,f)?.kind);
  const formName = (f) => character==='omega'&&f===2?'rocket flight':isClassic(character)?(f===0?'robot':classicAlt(character,f)?.label||(f===baseForm(character)?kindLabel(CLASSIC_BY_ID[character].kind):'robot')):character==='reflector'?'camera':f===3?'cassette':f===4?'gun':f===0?(character==='ravage'?'panther':'robot'):f===2?(character==='laserbeak'?'flight':'jet'):vehicleNames[character]||'vehicle';
  let audioContext;
  function tone(frequency, end, when, duration, gain, type = 'triangle') {
    if (!soundEnabled) return;
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    audioContext.resume().catch(() => {});
    const oscillator = audioContext.createOscillator(), volume = audioContext.createGain();
    const now = audioContext.currentTime + when;
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, now); oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    volume.gain.setValueAtTime(.001, now); volume.gain.exponentialRampToValueAtTime(gain, now + .015); volume.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(volume); volume.connect(audioContext.destination); oscillator.start(now); oscillator.stop(now + duration + .02);
  }
  function transformSound() {
    for (let i = 0; i < (character === 'blitzwing' ? 9 : 6); i++) tone(180 + i * 76, 65 + i * 42, i * .14, .18, .045, 'sawtooth');
    tone(85, 42, .7, .36, .11, 'triangle'); tone(510, 720, character === 'blitzwing' ? 1.45 : .96, .16, .035, 'sine');
  }
  function notice(message) { $('notice').textContent = message; $('notice').classList.add('visible'); noticeTimer = 4; }
  function hideWelcome() { if (!moved) { moved = true; $('welcome').classList.add('hidden'); } }
  function updateRailUI(){const prompt=rail.prompt(character,form,player.position),show=!!prompt&&!modeMenuOpen&&!hangarOpen&&!missions?.isOpen()&&!baseBuilding?.active&&!battle?.workshop.isOpen()&&!aiming();$('rail-panel').hidden=!show;if(show){$('rail-title').textContent=prompt.title;$('rail-hint').textContent=prompt.hint;}}
  const formButtons=[['robot-tab',0],['vehicle-tab',1],['jet-tab',2],['cassette-tab',3],['gun-tab',4],['beast-tab',5],['second-vehicle-tab',6],['third-form-tab',7],['fourth-form-tab',8]];
  function updateUI() {
    updateRailUI();
    const forms=formsFor(character),next=nextForm(character,form),nextBuddy=buddyOf(character),locked=transforming||megaReturning||!!assembly,combination=teamById[character]||teamByMember[character];
    document.body.dataset.faction=decepticon()?'decepticon':'autobot';document.body.dataset.character=character;document.body.dataset.form=formName(form);document.body.dataset.combiner=String(combineKey(character));
    $('roster-mode-label').textContent=rosterMode==='s1'?'G1 SEASON 1 + OMEGA':rosterMode==='g1'?'1986 G1':'ALL TRANSFORMERS';
    $('hangar-era').textContent=rosterPresets[rosterMode].label.toUpperCase();
    $('character-name').textContent=names[character].toUpperCase();$('vehicle-tab-label').textContent=(isClassic(character)?classicAlt(character,1)?.label:vehicleNames[character]||'vehicle')?.toUpperCase()||'VEHICLE';
    for(const [id,mode]of formButtons){$(id).hidden=!forms.includes(mode);$(id).classList.toggle('active',mode===form);$(id).setAttribute('aria-pressed',String(mode===form));$(id).disabled=locked||!!(heldMegatron&&heldMegatron.holderId===character);if(id!=='vehicle-tab')$(id).textContent=(isClassic(character)?(mode===0?'ROBOT':classicAlt(character,mode)?.label||kindLabel(CLASSIC_BY_ID[character].kind)):['ROBOT','VEHICLE',character==='omega'?'ROCKET FLIGHT':'JET','CASSETTE','GUN'][mode]||'FORM').toUpperCase();}
    for(const id of ['optimus','blitzwing']){const selected=squadFor(id)===squadFor(character);$('choose-'+id).classList.toggle('selected',selected);$('choose-'+id).setAttribute('aria-pressed',String(selected));}
    $('transform').hidden=isCombined(character)||!!assembly;$('transform').disabled=locked||forms.length<2||!!(heldMegatron&&heldMegatron.holderId===character);$('transform').classList.toggle('transforming',transforming);$('transform').querySelector('strong').textContent=landing?'LANDING':transforming?'TRANSFORMING':'TRANSFORM';
    $('transform-hint').textContent=isCityTitan(character)?'City transformation locked until world expansion':landing?'Returning safely to the field…':transforming?`Engaging ${formName(targetForm)} mode…`:forms.length<2?'Robot form':`Switch to ${formName(next)} mode`;
    $('transform').setAttribute('aria-label',`Transform into ${formName(next)} mode`);$('mode-label').textContent=assembly?(assembly.direction==='combine'?'COMBINING':'SEPARATING'):landing?'AUTO LANDING':transforming?'TRANSFORMING':isCombined(character)&&character!=='reflector'?'COMBINER MODE':formName(form).toUpperCase()+' MODE';
    $('move-label').textContent=stationary(character,form)?'Stationary':form===0||form===5?'Move':form===2?'Throttle / turn':'Drive / steer';$('boost-label').textContent=stationary(character,form)?'—':form===0?'Aim':form===5?'Sprint':'Boost';
    $('omega-status').hidden=character!=='omega';updateCannonUI();const titanHeight=isCityTitan(character)?models[character].userData.height:0,shadowSpan=character==='omega'?24*omegaScale:titanHeight?titanHeight*1.1:24;Object.assign(sun.shadow.camera,{left:-shadowSpan,right:shadowSpan,top:shadowSpan,bottom:-shadowSpan,far:Math.max(230,titanHeight*4)});sun.shadow.camera.updateProjectionMatrix();
    const readyTeammates=switchableTeam(character).filter(id=>id!==character),lastSurvivor=battle?.enabled&&battle.alive(character)&&livingTeam(character).length===1;
    $('squad-panel').hidden=false;$('buddy-name').textContent=nextBuddy===character?'NO TEAMMATE READY':names[nextBuddy].toUpperCase();
    $('buddy-status').textContent=lastSurvivor?'LAST SURVIVING '+(decepticon()?'DECEPTICON':'AUTOBOT'):readyTeammates.length?'S CYCLES · '+readyTeammates.length+' TEAMMATE'+(readyTeammates.length===1?'':'S')+' READY':'NO TEAMMATE AVAILABLE';
    $('switch-buddy').setAttribute('aria-label',nextBuddy===character?'No teammate available':'Switch control to '+names[nextBuddy]);$('switch-buddy').disabled=locked||nextBuddy===character;
    $('movement-keys').innerHTML='<kbd>W</kbd><kbd>A</kbd><kbd>↓</kbd><kbd>'+(combineKey(character)?'→':'D')+'</kbd>';
    $('combine-panel').hidden=!combination;$('combine').disabled=locked;$('combine-label').textContent=assembly?(assembly.direction==='combine'?'COMBINING…':'SEPARATING…'):isCombined(character)?'SEPARATE':'FORM '+(combination?.name||'').toUpperCase();$('combine-hint').textContent=combination?combination.members.length+' ORIGINAL COMPONENTS · → MOVES RIGHT':'';
    $('flight-controls').hidden=form!==2;$('altitude').hidden=form!==2;$('touch-flight').hidden=form!==2;
    $('weapon-panel').hidden=!heldMegatron&&!megaReturning;$('weapon-holder').textContent=megaReturning?'Megatron is returning to robot mode':'MEGATRON · HELD BY '+(heldMegatron?names[heldMegatron.holderId].toUpperCase():'');$('return-megatron').disabled=megaReturning;
    $('decepticon-roster').hidden=!decepticon();$('autobot-roster').hidden=decepticon();
    for(const id of [...autobots,...decepticons,...allTeams.map(team=>team.id)]){const row=$('roster-'+id),stored=storedCassettes.has(id),consumed=combinedMember(id);row.classList.toggle('stored',stored);row.classList.toggle('combined',consumed);row.classList.toggle('active',character===id);row.setAttribute('aria-current',character===id?'true':'false');row.hidden=!modeAllows(id)||(!onField(id)&&!stored&&!consumed);const card=$('pick-'+id);card.classList.toggle('active',character===id);card.disabled=locked;card.setAttribute('aria-pressed',String(character===id));$('pick-state-'+id).textContent=missions?.vitals.get(id)?.state==='broken'?'INCOMPLETE TEAM':battle?.enabled&&!battle.alive(id)?'DESTROYED':missions?.isAssigned(id)?'ON MISSION':missions?.isExhausted(id)?'NEEDS RATCHET':stored?'IN CHEST':consumed?'COMBINED':onField(id)?'IN THE FIELD':isCombined(id)?'ASSEMBLE TEAM':'READY';}
    $('ejection-panel').hidden=!['soundwave','blaster'].includes(character);for(const id of allCassetteIds){$('eject-'+id).hidden=!modeAllows(id)||cassetteOwner[id]!==character;$('eject-'+id).disabled=!storedCassettes.has(id)||transforming||megaReturning||form!==0;$('cassette-state-'+id).textContent=storedCassettes.has(id)?'IN CHEST':ejectingCassettes.has(id)?'EJECTING':'DEPLOYED';}
    filterHangar();
    $('roster-'+character).scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  function transform(requested) {
    if(modeMenuOpen||missions?.isExhausted(character)||transforming||megaReturning||assembly)return;
    if(form===2&&nextForm(character,form)!==2&&layout.isWater(player.position.x,player.position.z)){notice('Fly to land or the sea bridge before transforming.');return;}
    if(isCityTitan(character)){notice('City Titan transformations unlock after the world expands.');return;}
    if(isCombined(character)){notice('Press D to separate into '+teamById[character].members.length+' teammates.');return;}
    if(heldMegatron&&heldMegatron.holderId===character){notice('Press G to return Megatron to robot mode first.');return;}
    const next=requested===undefined?nextForm(character,form):requested;if(next===form||!formsFor(character).includes(next))return;
    if(rail.attached(character)&&next!==1)rail.detach(character);
    if(character==='megatron'&&next===4){const holder=nearestGunHolder();if(!holder){notice('A teammate with hands must be nearby.');return;}pendingGun={holderId:holder};megatron.beginSpecial(4);}
    hideWelcome();transforming=true;targetForm=next;truckSpeed=0;velocity.set(0,0,0);
    if(character==='omega')clearCannon();
    takeoffStart=altitude;
    landingSupport=canFly(character)&&form===2&&next!==2?expandedWorld.surfaceAt(player.position.x,player.position.z,player.position.y+.1,character==='omega'?9:1.5):null;
    landing=!!landingSupport&&player.position.y>landingSupport.y+.08;
    if(landingSupport&&!landing)standingSupport=landingSupport;
    if(character==='blitzwing'&&!landing){blitzwing.begin(next);blitzDesired=next;}if(isClassic(character)&&!landing){ensureModel(character);classicRigs[character].begin(next);}
    updateUI();if(landing)notice('Landing before transforming.');else transformSound();
  }
  function finishTransform() {
    transforming=false;form=targetForm;if(character in simpleBlends)simpleBlends[character]=blend;
    if(character==='astrotrain'&&form===1&&rail.board(character,player)){yaw=player.rotation.y;standingSupport={kind:'rail',y:player.position.y,roof:null};fallVelocity=0;}
    altitude=form===2?Math.max(cruiseHeight(character),altitude):Math.max(0,(standingSupport?.y??height(player.position.x,player.position.z))-height(player.position.x,player.position.z));landingSupport=null;updateUI();
    const right=combineKey(character)?'→':'D';
    notice(character==='omega'?(form===2?'Rocket flight · Space climbs · C descends · T lands in robot mode':form===1?'Rocket base deployed · Use the form buttons to choose robot or flight':'Omega Supreme · F fires the laser cannon · Drag to aim'):form===3?`${formName(form).toUpperCase()} mode · T expands to full size`:form===0?`Robot mode · W / A / ${right} / ↓ to move · S to switch teammate`:form===2?(isSupersonicSeeker(character)?'Jet mode · W + Shift boosts to Mach 3 · ↓ brakes · Space / C altitude':'Jet mode · W / ↓ throttle · Space climb · C descend · S next teammate'):`${formName(form).toUpperCase()} mode · W to drive · A / ${right} to steer`);
    lastLook=elapsed-1;if(pendingCombine){pendingCombine=null;combineConstructicons();}else if(pendingRoster){const id=pendingRoster;pendingRoster=null;selectActor(id);}else if(pendingSwitch){pendingSwitch=false;switchBuddy();}
    if(rail.attached(character))notice('Astrotrain boarded the railway · W accelerates · Space brakes · ↓ reverses · T changes form');
  }
  function reset(showNotice=true) {
    rail.reset();
    clearCannon();missions?.cancelAll();
    pendingRavage=null;
    player.position.set(0,0,0);standingSupport={kind:'terrain',y:0,roof:null};landingSupport=null;fallVelocity=0;yaw=0;truckSpeed=0;altitude=form===2?cruiseHeight(character):0;velocity.set(0,0,0);keys.clear();orbitYaw=.48;orbitPitch=.23;distance=18.5;lastLook=elapsed;
    $('speed').textContent=0;$('altitude-value').textContent=Math.round(altitude);$('speed-fill').style.width='0%';
    roadConvoy.reset(player.position,yaw);
    for(const [i,state]of followerStates.entries()){const id=state.root.userData.actor,slot=squadSlot(id,i);state.root.position.set(slot.side,height(slot.side,-slot.back),-slot.back);state.root.rotation.set(0,0,0);state.velocity.set(0,0,0);state.roadPath=null;state.basePath=null;state.navigatingBase=false;state.fallVelocity=0;}
    if(showNotice)notice('Back in the clearing. Ready to explore.');
  }
  function chooseCharacter(name,initial=false) {
    if(rosterMode==='s1'&&name==='blitzwing')name='megatron';
    if(!initial&&battle?.enabled&&!battle.alive(name)){const replacement=squadFor(name).find(id=>battle.alive(id)&&!allCassetteIds.includes(id));if(!replacement){notice('That faction has been defeated. Start a new battle from M.');return;}name=replacement;}
    if(character===name&&!initial)return;
    if(missions){for(const id of combinedTeams)missions.vitals.syncCombination(id,false);missions.cancelAll();}
    for(const lod of Object.values(actorLods))lod.restore();omegaFlight=0;
    clearCannon();
    assembly=null;pendingCombine=null;pendingRoster=null;combinedTeams.clear();devastatorActive=false;for(const rig of Object.values(comboRigs))rig.resetAnchors();
    clearGun();character=name;form=baseForm(name);targetForm=form;blend=0;transforming=false;landing=false;pendingSwitch=false;blitzDesired=0;
    for(const id in simpleBlends)simpleBlends[id]=0;
    pendingRavage=null;ejectingCassettes.clear();chestHold=0;chestAmount=0;cassetteRigs.soundwave.setDoor(0);storedCassettes.clear();for(const id of allCassetteIds)storedCassettes.add(id);doorHolds.soundwave=doorHolds.blaster=doorAmounts.soundwave=doorAmounts.blaster=0;
    for(const [id,model]of Object.entries(models)){storageFor(id).add(model);model.visible=modeAllows(id);model.position.set(0,0,0);model.quaternion.identity();}for(const rig of Object.values(classicRigs))rig.snap();
    for(const rig of Object.values(constructRigs))rig.update(0);
    for(const state of followerStates){state.root.visible=false;state.root.userData.actor=null;}
    put(player,name);const defaults=squadFor(name),others=defaults.filter(id=>id!==name&&!storedCassettes.has(id));for(const [i,id]of others.entries())put(followerStates[i].root,id);
    for(const id of allCassetteIds)if(cassetteOwner[id]==='soundwave'||models.blaster)dockCassette(id);
    blitzwing.snap(0);promoteNext();reset(false);battle?.reset();updateUI();if(!initial){hideWelcome();notice(rosterPresets[rosterMode].label+' · '+(decepticon()?'Decepticon':'Autobot')+' roster deployed · S switches teammates');}canvas.focus({preventScroll:true});
  }
  function takeControl(next){
    // Internal mission and casualty handoffs cannot change sides or select a destroyed actor.
    if(next===character||!modeAllows(next)||factionFor(next)!==factionFor(character)||battle?.enabled&&!battle.alive(next))return false;
    clearCannon();
    ensureVisibleActor(next);promoteActor(next);
    const old=character,oldPosition=player.position.clone(),oldYaw=yaw,oldSpeed=truckSpeed,newForm=actorForm(next);
    if(old in simpleBlends)simpleBlends[old]=blend;
    player.position.copy(companion.position);companion.position.copy(oldPosition);yaw=companion.rotation.y;companion.rotation.set(0,oldYaw,0);
    put(player,next);put(companion,old);if(battle?.enabled&&!battle.alive(old))companion.visible=false;character=next;form=targetForm=newForm;blend=simpleBlends[next]??(newForm===0?0:1);
    rail.park(old,companion);
    standingSupport=expandedWorld.surfaceAt(player.position.x,player.position.z,player.position.y+.6);fallVelocity=0;
    altitude=Math.max(0,player.position.y-height(player.position.x,player.position.z));if(newForm===2)altitude=Math.max(1.6,altitude);
    actorLods[next]?.restore();
    truckSpeed=newForm===2?oldSpeed:0;velocity.set(0,0,0);for(const state of followerStates){state.velocity.set(0,0,0);state.basePath=null;}keys.clear();lastLook=elapsed;
    promoteNext();updateUI();hideWelcome();notice(isCityTitan(character)?names[character]+' · CITY TITAN · Transformations locked until world expansion':character==='omega'?'Omega Supreme · F fires the laser cannon · Drag to aim':'Controlling '+names[character]+' · S switches to '+names[buddyOf(character)]);canvas.focus({preventScroll:true});return true;
  }
  function switchBuddy() {
    if(transforming||megaReturning||assembly){notice('Finish transforming before switching teammates.');return;}
    const next=buddyOf(character);
    if(next===character){updateUI();notice(switchUnavailableMessage(character));return;}
    if(canFly(character)&&form===2&&!canFly(next)){pendingSwitch=true;transform(character==='blitzwing'?1:formsFor(character).includes(0)?0:3);notice('Landing before switching to '+names[next]+'.');return;}
    ensureVisibleActor(next);if(!ready(next)){notice(names[next]+' is finishing a transformation.');return;}
    takeControl(next);
  }
  function handFor(id){
    if(id==='devastator')return devastator.hand;
    if(constructRigs[id])return constructRigs[id].hand;
    if(classicRigs[id])return classicRigs[id].hand;
    if(comboRigs[id])return comboRigs[id].hand;
    if(cassetteRigs[id]?.hand)return cassetteRigs[id].hand;
    const rig=id==='blitzwing'?blitzwing:seekerRigs[id]||botRigs[id]||(id==='ironhide'?ironhide:null);
    if(rig?.hand)return rig.hand;
    const entries=id==='optimus'?parts:rig?.parts;if(!entries)return null;
    let best=null,score=Infinity;
    for(const part of entries){if(part.g1Retired||part.limb!=='rightArm'||!part.mesh.isMesh||part.mesh.geometry.type!=='BoxGeometry')continue;const p=part.r?.p||part.poses?.[0]?.p||part.r;if(!p)continue;const value=Math.abs(p.y-3)+Math.abs(p.x-1.68)+Math.abs(p.z-.13);if(value<score){score=value;best=part.mesh;}}
    return best;
  }
  function nearestGunHolder(){
    player.updateMatrixWorld(true);scene.updateMatrixWorld(true);const origin=models.megatron.getWorldPosition(new T.Vector3());let nearest=null,distance=Infinity;
    for(const id of selectableTeam(character)){if(id==='megatron'||missions?.isAssigned(id)||missions?.isExhausted(id)||storedCassettes.has(id)||ejectingCassettes.has(id)||!handFor(id))continue;const model=models[id];if(!model)continue;let visible=true;for(let node=model;node;node=node.parent)if(!node.visible)visible=false;if(!visible)continue;const d=model.getWorldPosition(new T.Vector3()).distanceToSquared(origin);if(d<distance){distance=d;nearest=id;}}
    return nearest;
  }
  function completeGun(){
    const id=pendingGun.holderId,root=models[id].parent;
    if(!ready(id)||Math.abs(root.position.y-height(root.position.x,root.position.z))>.15)return;
    const hand=handFor(id);if(!hand)return;
    pendingGun=null;transforming=false;simpleBlends.megatron=0;heldMegatron={holderId:id,anchor:null};takeControl(id);
    const slot=followerStates.find(state=>state.root.userData.actor==='megatron');
    const anchor=new T.Group();anchor.name='Megatron hand mount';anchor.position.set(0,-.27,.1);hand.add(anchor);anchor.add(megatron.group);megatron.group.position.set(0,0,0);megatron.group.rotation.set(0,0,0);heldMegatron.anchor=anchor;
    if(slot){slot.root.visible=false;slot.root.userData.actor=null;}
    updateUI();notice(names[id]+' is holding Megatron · G returns him to robot mode');
  }
  function releaseMegatron(){
    if(!heldMegatron||megaReturning||transforming)return;
    actorLods[heldMegatron.holderId]?.restore();actorLods.megatron?.restore();
    const holder=models[heldMegatron.holderId].parent,state=followerStates.find(state=>!state.root.visible);
    if(!state)return;
    put(state.root,'megatron');const a=holder.rotation.y,x=holder.position.x+Math.cos(a)*5-Math.sin(a)*3,z=holder.position.z-Math.sin(a)*5-Math.cos(a)*3;
    state.root.position.set(x,height(x,z),z);state.root.rotation.set(0,a,0);state.velocity.set(0,0,0);
    megatron.group.position.set(0,0,0);megatron.group.rotation.set(0,0,0);heldMegatron.anchor.removeFromParent();heldMegatron=null;megaReturning=true;simpleBlends.megatron=0;megatron.beginSpecial(0);updateUI();
  }
  function clearGun(){
    if(heldMegatron){backstage.add(megatron.group);heldMegatron.anchor?.removeFromParent();}
    heldMegatron=null;pendingGun=null;megaReturning=false;megatron.reset();
  }
  function cannonReady(){return !missions?.isExhausted(character)&&!modeMenuOpen&&!hangarOpen&&!battle?.workshop.isOpen()&&character==='omega'&&form===0&&!transforming&&!assembly&&!megaReturning;}
  function updateCannonUI(){
    const active=cannonReady(),remaining=omegaLaser.cooldown;
    botRigs.omega.cannon.userData.enabled=active;
    $('omega-cannon-state').textContent=!active?'STOWED':remaining>0?'RECHARGING':'ONLINE';
    $('omega-fire').disabled=!active||remaining>0;
    $('omega-fire-label').textContent=!active?'ROBOT MODE REQUIRED':remaining>0?remaining.toFixed(1)+'s · RECHARGING':'FIRE LASER';
    if(!active)$('omega-reticle').hidden=true;
  }
  function clearCannon(){fireQueued=false;omegaAim=null;omegaLaser.clear();botRigs.omega.cannon.userData.enabled=false;$('omega-reticle').hidden=true;}
  function queueOmegaFire(){
    if(!cannonReady())return;
    if(omegaLaser.cooldown>0){notice('Laser cannon recharging.');return;}
    fireQueued=true;hideWelcome();
  }
  function updateCannon(dt){
    if(!cannonReady()){fireQueued=false;omegaLaser.update(dt);return;}
    if(aiming()){botRigs.omega.cannon.getWorldPosition(muzzlePosition);cannonDirection.copy(aimPoint()).sub(muzzlePosition).normalize();}else cannonDirection.set(-Math.sin(orbitYaw)*Math.cos(orbitPitch),-Math.sin(orbitPitch),-Math.cos(orbitYaw)*Math.cos(orbitPitch));
    const barrel=botRigs.omega.cannon,idleRotation=barrel.quaternion.clone(),idlePosition=barrel.position.clone();
    botRigs.omega.aimCannon(cannonDirection,omegaLaser.recoil);
    botRigs.omega.muzzle.getWorldPosition(muzzlePosition);omegaLaser.update(dt,muzzlePosition);
    omegaAim=omegaLaser.aim(muzzlePosition,cannonDirection);
    const robotHit=battle?.aimHit(muzzlePosition,cannonDirection,360);
    if(robotHit&&robotHit.distance<omegaAim.distance)omegaAim=robotHit;
    if(fireQueued){
      fireQueued=false;
      if(omegaLaser.fire(muzzlePosition,cannonDirection,omegaAim)){battle?.shoot({from:muzzlePosition,direction:cannonDirection,range:360,trace:false,external:true});const hit=omegaLaser.lastHit;if(hit?.object?.userData.baseStructureId)baseBuilding?.damage(hit.object.userData.baseStructureId,1200);tone(105,30,0,.32,.1,'sawtooth');tone(1200,180,0,.2,.045,'triangle');updateCannonUI();}
    }
    if(omegaLaser.cooldown===0){barrel.quaternion.copy(idleRotation);barrel.position.copy(idlePosition);barrel.updateWorldMatrix(false,true);}
  }
  function positionReticle(){
    if(!cannonReady()||!omegaAim){$('omega-reticle').hidden=true;return;}
    const point=omegaAim.point.clone().project(camera),visible=point.z>=-1&&point.z<=1&&Math.abs(point.x)<.98&&Math.abs(point.y)<.96;
    $('omega-reticle').hidden=!visible;
    if(visible){$('omega-reticle').style.left=((point.x*.5+.5)*window.innerWidth)+'px';$('omega-reticle').style.top=((-point.y*.5+.5)*window.innerHeight)+'px';$('omega-range').textContent=Math.round(omegaAim.distance)+' M';}
  }
  function combineConstructicons(){
    if(!combineKey(character)||assembly)return;
    const team=teamById[character]||teamByMember[character];
    if(battle?.enabled&&team.members.some(id=>!battle.alive(id))){notice('All component Transformers must be alive before combining.');return;}
    if(team.members.some(id=>missions?.isAssigned(id)||missions?.isExhausted(id))){notice('Recall and stabilize all team members before combining.');return;}
    if(transforming||megaReturning||pendingGun||ejectingCassettes.size){notice('Finish transforming before combining.');return;}
    if(heldMegatron&&(team.members.includes(heldMegatron.holderId)||heldMegatron.holderId===team.id)){notice('Press G to return Megatron before combining or separating.');return;}
    if(canFly(character)&&form===2&&altitude>.1){pendingCombine=team.id;transform(0);notice('Landing before forming '+team.name+'.');return;}
    hideWelcome();keys.clear();velocity.set(0,0,0);truckSpeed=0;altitude=0;
    for(const state of followerStates)state.velocity.set(0,0,0);
    if(isCombined(character)){beginSeparation(team);return;}
    combineInitiator=character;combineInitiators[team.id]=character;
    gatherTeam(team);ensureModel(team.id);for(const id of team.members)actorLods[id]?.restore();const rig=comboRigs[team.id],ids=team.members;
    scene.updateMatrixWorld(true);
    const origins=Object.fromEntries(ids.map(id=>[id,{p:models[id].getWorldPosition(new T.Vector3()),q:models[id].getWorldQuaternion(new T.Quaternion()),pose:componentRig(id).capture()}]));
    const giant=rig.group;scene.add(giant);giant.position.set(player.position.x,height(player.position.x,player.position.z),player.position.z);giant.rotation.set(0,yaw,0);giant.updateMatrixWorld(true);
    const inverse=giant.getWorldQuaternion(new T.Quaternion()).invert(),members={};
    for(const id of ids){
      const root=models[id].parent,anchor=rig.anchors[id],origin=origins[id];root.userData.actor=null;if(root!==player)root.visible=false;
      anchor.position.copy(giant.worldToLocal(origin.p));anchor.quaternion.copy(inverse).multiply(origin.q);
      anchor.add(models[id]);models[id].position.set(0,0,0);models[id].quaternion.identity();members[id]={p:anchor.position.clone(),q:anchor.quaternion.clone(),pose:origin.pose};
    }
    assembly={direction:'combine',time:0,members,team,rig};updateUI();notice(team.team+', unite!');transformSound();tone(65,30,.8,1.5,.13,'sawtooth');
  }
  function componentRig(id){return constructRigs[id]||classicRigs[id];}
  function forceSeparateCombiner(teamId){
    const team=teamById[teamId],rig=comboRigs[teamId],interrupted=assembly?.team.id===teamId;
    if(!team||!rig||!combinedTeams.has(teamId)&&!interrupted)return false;
    scene.updateMatrixWorld(true);
    const origin=rig.group.getWorldPosition(new T.Vector3()),rotation=rig.group.getWorldQuaternion(new T.Quaternion());
    const affected=character===teamId||interrupted&&team.members.includes(character);
    const survivors=team.members.filter(id=>missions.vitals.get(id).health>0);
    const preferred=combineInitiators[teamId]||combineInitiator;
    const control=survivors.includes(preferred)?preferred:survivors[0];
    missions.recall(teamId);missions.vitals.syncCombination(teamId,false);
    if(interrupted)assembly=null;
    const oldRoot=rig.group.parent;
    if(oldRoot&&oldRoot!==player&&oldRoot.userData.actor===teamId){oldRoot.userData.actor=null;oldRoot.visible=false;}
    combinedTeams.delete(teamId);devastatorActive=combinedTeams.has('devastator');
    for(const id of team.members){
      actorLods[id]?.restore();
      if(!survivors.includes(id)){stageActor(id);continue;}
      const index=survivors.indexOf(id),angle=index/Math.max(1,survivors.length)*Math.PI*2;
      const offset=affected&&id===control?new T.Vector3():new T.Vector3(Math.sin(angle)*18,0,Math.cos(angle)*18).applyQuaternion(rotation);
      const position=origin.clone().add(offset);position.y=expandedWorld.surfaceAt(position.x,position.z,origin.y+2).y;
      const root=affected&&id===control?player:acquireFollower(new Set(survivors)).root;
      put(root,id);root.position.copy(position);root.quaternion.copy(rotation);models[id].position.set(0,0,0);models[id].quaternion.identity();
      if(isClassic(id))classicRigs[id].snap(baseForm(id));else{simpleBlends[id]=0;componentRig(id).update(0);}
      const state=followerStates.find(s=>s.root===root);if(state){state.velocity.set(0,0,0);state.missionPath=null;state.roadPath=null;}
    }
    storageFor(teamId).add(rig.group);rig.group.position.set(0,0,0);rig.group.quaternion.identity();rig.resetAnchors();
    if(affected&&control){
      character=control;form=targetForm=baseForm(control);blend=0;transforming=false;landing=false;truckSpeed=0;velocity.set(0,0,0);keys.clear();walkPhase=0;
      const forward=new T.Vector3(0,0,1).applyQuaternion(rotation);yaw=Math.atan2(forward.x,forward.z);
      standingSupport=expandedWorld.surfaceAt(player.position.x,player.position.z,player.position.y+1);altitude=Math.max(0,player.position.y-height(player.position.x,player.position.z));fallVelocity=0;
    }else if(affected){
      const next=selectableTeam(team.members[0]).find(id=>id!==teamId&&missions.vitals.get(id)?.health>0&&onField(id));
      if(next){transforming=false;takeControl(next);}else{truckSpeed=0;velocity.set(0,0,0);}
    }
    promoteNext();updateUI();notice(team.name+' separated · '+survivors.length+' surviving components remain active.');return true;
  }
  function beginSeparation(team){
    const rig=comboRigs[team.id],giant=rig.group,initiator=combineInitiators[team.id]||team.members[0];combineInitiator=initiator;
    scene.updateMatrixWorld(true);scene.attach(giant);giant.updateMatrixWorld(true);
    const members={},others=team.members.filter(id=>id!==initiator),origin=giant.getWorldPosition(new T.Vector3()),rotation=giant.getWorldQuaternion(new T.Quaternion());
    for(const id of team.members){const anchor=rig.anchors[id],index=others.indexOf(id),a=index/others.length*Math.PI*2,offset=id===initiator?new T.Vector3():new T.Vector3(Math.sin(a)*12,0,Math.cos(a)*12).applyQuaternion(rotation),point=origin.clone().add(offset);point.y=height(point.x,point.z);members[id]={p:anchor.position.clone(),q:anchor.quaternion.clone(),pose:componentRig(id).capture(),target:giant.worldToLocal(point),targetQ:new T.Quaternion()};}
    assembly={direction:'split',time:0,members,team,rig};player.userData.actor=null;updateUI();notice(team.name+' separating into '+team.members.length+' teammates.');transformSound();
  }
  function updateAssembly(dt){
    if(!assembly)return;const {team,rig}=assembly,combining=assembly.direction==='combine';assembly.time=Math.min(1,assembly.time+dt/(combining?3.8:2.8));
    for(const [i,id]of team.members.entries()){const member=assembly.members[id],anchor=rig.anchors[id],f=ease((assembly.time-i*.025)/(1-i*.025));anchor.position.lerpVectors(member.p,combining?rig.rest[id].p:member.target,f);anchor.position.y+=Math.sin(f*Math.PI)*(combining?2.2:1.1);anchor.quaternion.slerpQuaternions(member.q,combining?rig.rest[id].q:member.targetQ,f);componentRig(id).poseFrom(member.pose,combining?'c':isClassic(id)?0:'r',f);}
    if(assembly.time<1)return;
    missions?.vitals.syncCombination(team.id,combining);
    if(combining){put(player,team.id);rig.group.position.set(0,0,0);rig.group.quaternion.identity();combinedTeams.add(team.id);character=team.id;rig.update(0,0);}
    else{
      scene.updateMatrixWorld(true);const endpoints=Object.fromEntries(team.members.map(id=>[id,{p:models[id].getWorldPosition(new T.Vector3()),q:models[id].getWorldQuaternion(new T.Quaternion())}]));
      for(const id of team.members){const root=id===combineInitiator?player:acquireFollower(new Set(team.members)).root;put(root,id);root.position.copy(endpoints[id].p);root.quaternion.copy(endpoints[id].q);models[id].position.set(0,0,0);models[id].quaternion.identity();if(isClassic(id))classicRigs[id].snap(0);else{constructRigs[id].update(0);simpleBlends[id]=0;}}
      character=combineInitiator;const facing=new T.Vector3(0,0,1).applyQuaternion(endpoints[character].q);yaw=Math.atan2(facing.x,facing.z);storageFor(team.id).add(rig.group);rig.group.position.set(0,0,0);rig.group.quaternion.identity();rig.resetAnchors();combinedTeams.delete(team.id);
    }
    devastatorActive=combinedTeams.has('devastator');assembly=null;form=targetForm=team.camera&&combining?3:0;blend=0;altitude=0;transforming=false;landing=false;walkPhase=0;keys.clear();velocity.set(0,0,0);promoteNext();updateUI();notice(combining?team.name.toUpperCase()+' · D to separate · S next teammate':'Controlling '+names[character]+' · T transforms · D forms '+team.name);
  }
  function dockCassette(id){
    actorLods[id]?.restore();
    const owner=cassetteOwner[id],ids=allCassetteIds.filter(key=>cassetteOwner[key]===owner),index=ids.indexOf(id),model=ensureModel(id);ensureModel(owner);
    if(isClassic(id))classicRigs[id].snap(3);else{cassetteRigs[id].update(1,0,0);simpleBlends[id]=1;}
    models[owner].add(model);model.position.set(index%2===0?-.4:.4,(owner==='soundwave'?4.85:4.5)+(index%4<2?.17:-.17)-.16,owner==='soundwave'?(index<4?.54:.24):.46);model.rotation.set(0,0,0);model.userData.stored=true;model.userData.ejecting=false;
  }
  function ejectCassette(id){
    const owner=cassetteOwner[id];if(modeMenuOpen||!modeAllows(id)||character!==owner)return;
    if(transforming||megaReturning||form!==0){notice(names[owner]+' must be in robot mode to eject cassettes.');return;}
    if(!storedCassettes.has(id)){notice(names[id]+' is already deployed.');return;}
    ensureModel(id);const state=acquireFollower(new Set([owner,...allCassetteIds]));
    scene.updateMatrixWorld(true);const start=models[id].getWorldPosition(new T.Vector3()),index=allCassetteIds.filter(key=>cassetteOwner[key]===owner).indexOf(id),side=(index%2?-1:1)*(2+Math.floor(index/2)*2),x=player.position.x+Math.sin(yaw)*6+Math.cos(yaw)*side,z=player.position.z+Math.cos(yaw)*6-Math.sin(yaw)*side;
    storedCassettes.delete(id);put(state.root,id);models[id].position.set(0,0,0);models[id].rotation.set(0,0,0);models[id].userData.stored=false;models[id].userData.ejecting=true;
    state.root.position.copy(start);state.root.rotation.set(0,yaw,0);state.velocity.set(0,0,0);const launch={state,start,end:new T.Vector3(x,height(x,z)+(baseForm(id)===2?cruiseHeight(id):0),z),time:0,owner};if(isClassic(id))launch.pose=classicRigs[id].capture();
    ejectingCassettes.set(id,launch);doorHolds[owner]=1.8;hideWelcome();updateUI();notice(names[id]+', eject!');tone(400,850,0,.2,.035,'sine');
  }
  function updateEjections(dt){
    if(pendingRavage&&elapsed>=pendingRavage){pendingRavage=null;ejectCassette(pendingCassetteOwner==='blaster'?'eject':'ravage');}
    for(const owner of ['soundwave','blaster']){doorHolds[owner]=Math.max(0,doorHolds[owner]-dt);const open=doorHolds[owner]>0||[...ejectingCassettes.values()].some(launch=>launch.owner===owner);doorAmounts[owner]+=(Number(open)-doorAmounts[owner])*damp(9,dt);(owner==='soundwave'?cassetteRigs.soundwave:classicRigs.blaster)?.setDoor(doorAmounts[owner]);}
    for(const [id,launch]of ejectingCassettes){launch.time=Math.min(1,launch.time+dt/1.4);const t=launch.time,f=ease(t);launch.state.root.position.lerpVectors(launch.start,launch.end,f);launch.state.root.position.y+=Math.sin(t*Math.PI)*.85;
      const unfold=ease((t-.25)/.75);if(isClassic(id))classicRigs[id].poseFrom(launch.pose,baseForm(id),unfold);else{simpleBlends[id]=1-unfold;cassetteRigs[id].update(simpleBlends[id],elapsed*5,0);}
      if(t===1){if(isClassic(id))classicRigs[id].snap();else simpleBlends[id]=0;models[id].userData.ejecting=false;ejectingCassettes.delete(id);updateUI();if(pendingRoster===id){pendingRoster=null;selectActor(id);}}
    }
  }
  for(const id of allCassetteIds)$('eject-'+id).addEventListener('click',()=>ejectCassette(id));
  $('open-hangar').addEventListener('click',()=>toggleHangar());$('close-hangar').addEventListener('click',()=>toggleHangar(false));$('hangar-search').addEventListener('input',filterHangar);
  for(const faction of ['all','autobot','decepticon'])$('hangar-'+faction).addEventListener('click',()=>{hangarFaction=faction;for(const key of ['all','autobot','decepticon'])$('hangar-'+key).setAttribute('aria-pressed',String(key===faction));filterHangar();});
  for(const id of [...autobots,...decepticons,...allTeams.map(team=>team.id)]){$('pick-'+id).addEventListener('click',()=>selectActor(id));$('roster-'+id).addEventListener('click',()=>selectActor(id));}
  $('open-roster-mode').addEventListener('click',()=>toggleRosterModes());
  $('resume-roster-mode').addEventListener('click',()=>toggleRosterModes(false));
  for(const mode of ['s1','g1','all'])$('start-'+mode).addEventListener('click',()=>startRosterMode(mode));
  for(const choice of ['free','battle'])$('experience-'+choice).addEventListener('click',()=>{experience=choice;for(const key of ['free','battle'])$('experience-'+key).setAttribute('aria-pressed',String(key===choice));$('experience-description').textContent=choice==='battle'?'Skirmishes, civilian evacuations, patrol reports and Energon logistics. Choose a cast below to begin a fresh battle.':'Explore, build and gather resources peacefully.';});
  $('battle-fire').addEventListener('click',()=>{battle?.shoot();canvas.focus({preventScroll:true});});
  $('return-megatron').addEventListener('click',releaseMegatron);
  $('omega-fire').addEventListener('click',()=>{queueOmegaFire();canvas.focus({preventScroll:true});});
  $('combine').addEventListener('click',()=>{combineConstructicons();canvas.focus({preventScroll:true});});
  $('switch-buddy').addEventListener('click',switchBuddy);
  $('choose-optimus').addEventListener('click', () => chooseCharacter('optimus'));
  $('choose-blitzwing').addEventListener('click', () => chooseCharacter('blitzwing'));
  for (const [id,mode] of formButtons) $(id).addEventListener('click', () => { transform(mode); canvas.focus({preventScroll:true}); });
  $('transform').addEventListener('click', () => { transform(); canvas.focus({preventScroll:true}); });
  $('reset').addEventListener('click', () => { if (transforming||assembly||ejectingCassettes.size) { notice('Finish transforming or ejecting before resetting.'); return; } reset(); canvas.focus({preventScroll:true}); });
  $('sound').addEventListener('click', () => {
    if (!window.AudioContext && !window.webkitAudioContext) { notice('Sound is unavailable in this browser.'); return; }
    soundEnabled = !soundEnabled;
    $('sound').setAttribute('aria-label', soundEnabled ? 'Turn sound off' : 'Turn sound on');
    $('sound').title = soundEnabled ? 'Turn sound off' : 'Turn sound on';
    $('sound-waves').setAttribute('d', soundEnabled ? 'M15 8a6 6 0 010 8m3-11a10 10 0 010 14' : 'M16 9l5 6m0-6l-5 6');
    if (soundEnabled) tone(420,580,0,.15,.035,'sine');
  });
  $('fullscreen').addEventListener('click', async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await $('game').requestFullscreen(); }
    catch { notice('Fullscreen is unavailable here. You can still play in this window.'); }
  });
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen';
    $('fullscreen').setAttribute('aria-label', label); $('fullscreen').title = label;
  });
  let pendingFactionTwo=false,baseModifierTwo=false;

  function closeJointTest() {
    jointTest.setActive(false);
    $('game').classList.remove('joint-test-open');
    $('roster-modes').hidden = false;
    $('open-joint-test').focus({ preventScroll: true });
  }

  function openJointTest() {
    if (!startup?.ready || !modeMenuOpen || baseBuilding?.active || jointTest?.active) return;
    jointTest ??= createOptimusJointTest(T, {
      parts,
      hands: weapons.entries.get('optimus').fingerHands,
      document,
      onExit: closeJointTest,
    });
    keys.clear();
    pendingFactionTwo = baseModifierTwo = fireQueued = dragging = false;
    pendingRavage = dragPointer = null;
    $('roster-modes').hidden = true;
    $('game').classList.add('joint-test-open');
    jointTest.setActive(true);
    jointTest.resize(window.innerWidth, window.innerHeight);
  }

  $('open-joint-test').addEventListener('click', openJointTest);
  const playableKeys = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight','Space','KeyC'];
  window.addEventListener('keydown', (event) => {
    if(!startup?.ready)return;
    if (jointTest?.active) {
      jointTest.keyDown(event);
      return;
    }
    if(battle?.workshop.keyDown(event))return;
    const typing=['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName);
    if(['Digit2','Numpad2'].includes(event.code)&&!typing&&!event.ctrlKey&&!event.metaKey&&!event.altKey)baseModifierTwo=true;
    if(event.code==='Home'&&baseModifierTwo&&!typing&&!event.ctrlKey&&!event.metaKey&&!event.altKey){event.preventDefault();pendingFactionTwo=false;pendingRavage=null;if(!event.repeat)baseBuilding?.generateBase();return;}
    if(baseBuilding?.active){baseBuilding.handleKey(event);return;}
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if(modeMenuOpen){
      if(event.code==='Escape'&&!event.repeat){event.preventDefault();toggleRosterModes(false);}
      if(event.code==='Tab'){const ids=['start-s1','start-g1','start-all','open-joint-test',...(hasStarted?['resume-roster-mode']:[])],current=ids.findIndex(id=>$(id)===document.activeElement),next=(current+(event.shiftKey?-1:1)+ids.length)%ids.length;event.preventDefault();$(ids[next]).focus();}
      return;
    }
    if(event.code==='KeyB'&&!event.repeat&&!['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName)){event.preventDefault();baseBuilding?.begin();return;}
    if(event.code==='KeyJ'&&!event.repeat&&!['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName)){event.preventDefault();toggleHangar(false);missions?.toggle();return;}
    if(event.code==='KeyI'&&!event.repeat&&!['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName)){event.preventDefault();toggleHangar(false);missions?.toggleInventory();return;}
    if(missions?.isOpen()){if(event.code==='Escape'){event.preventDefault();missions.close();}return;}
    if(event.code==='Escape'&&hangarOpen){event.preventDefault();toggleHangar(false);return;}
    if(['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName))return;
    if(event.code==='KeyM'&&!event.repeat){event.preventDefault();toggleRosterModes();return;}
    if(event.code==='KeyH'&&!event.repeat){event.preventDefault();toggleHangar();return;}
    if(hangarOpen)return;
    if(event.code==='KeyX'&&!event.repeat){event.preventDefault();battle?.shoot();return;}
    if(event.code==='KeyE'&&!event.repeat){event.preventDefault();if(!battle?.workshop.interact())missions?.interact();return;}
    if(event.code==='KeyQ'&&!event.repeat){event.preventDefault();missions?.drink();return;}
    if(event.code==='KeyF'&&character==='omega'){event.preventDefault();if(!event.repeat)queueOmegaFire();return;}
    if(event.code==='KeyD'&&combineKey(character)){event.preventDefault();if(!event.repeat)combineConstructicons();return;}
    if(event.code==='KeyT'&&(keys.has('Digit2')||keys.has('Numpad2'))){event.preventDefault();pendingFactionTwo=false;if(!event.repeat)missions?.toggleOmegaBase();return;}
    if(['Digit2','Numpad2'].includes(event.code)&&!['soundwave','blaster'].includes(character)){event.preventDefault();keys.add(event.code);if(!event.repeat)pendingFactionTwo=true;return;}
    if(['soundwave','blaster'].includes(character)&&['KeyR','KeyL','KeyF','Digit2','Numpad2','Digit3','Digit4','Digit5','Digit6'].includes(event.code)){
      event.preventDefault();keys.add(event.code);if(event.repeat)return;
      const blaster=character==='blaster',second=blaster?'steeljaw':'rumble';
      if(event.code==='Digit2'||event.code==='Numpad2'){if(pendingRavage&&keys.has('KeyR')){pendingRavage=null;ejectCassette(second);}return;}
      if(event.code==='KeyR'){if(keys.has('Digit2')||keys.has('Numpad2')){pendingRavage=null;ejectCassette(second);}else{pendingCassetteOwner=character;pendingRavage=elapsed+.18;}return;}
      if(event.code.startsWith('Digit')){if(!blaster)ejectCassette({Digit3:'buzzsaw',Digit4:'ratbat',Digit5:'slugfest',Digit6:'overkill'}[event.code]);return;}
      ejectCassette(event.code==='KeyL'?(blaster?'rewind':'laserbeak'):(blaster?'ramhorn':'frenzy'));return;
    }
    if(event.code==='KeyS'){event.preventDefault();if(!event.repeat)switchBuddy();return;}
    if(['ShiftLeft','ShiftRight'].includes(event.code)&&!event.repeat&&!keys.has('ShiftLeft')&&!keys.has('ShiftRight'))aimCursor.set(0,0);
    if (playableKeys.includes(event.code)) { event.preventDefault(); keys.add(event.code); hideWelcome(); }
    if(event.code==='KeyG'&&!event.repeat){event.preventDefault();releaseMegatron();}
    if (event.code === 'KeyT' && !event.repeat) { event.preventDefault(); transform(); }
    if(event.code==='Home'&&!event.repeat){event.preventDefault();if(!transforming&&!assembly&&!ejectingCassettes.size)reset();}
    if (event.code === 'Digit1' && !event.repeat) chooseCharacter('optimus');
  });
  window.addEventListener('keyup', (event) => {
    if (jointTest?.active) {
      jointTest.keyUp(event);
      return;
    }
    const wasHeld=keys.has(event.code);keys.delete(event.code);if(['Digit2','Numpad2'].includes(event.code))baseModifierTwo=false;if(baseBuilding?.active){baseBuilding.handleKeyUp(event);pendingFactionTwo=false;return;}if(['Digit2','Numpad2'].includes(event.code)){const switchFaction=pendingFactionTwo&&wasHeld;pendingFactionTwo=false;if(switchFaction&&!modeMenuOpen&&!hangarOpen&&!missions?.isOpen()&&!battle?.workshop.isOpen())chooseCharacter('blitzwing');}});
  window.addEventListener('blur', () => { jointTest?.releaseInput();baseBuilding?.releaseInput();baseModifierTwo=false;pendingFactionTwo=false;keys.clear();pendingRavage=null;fireQueued=false; dragging = false; dragPointer = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden){jointTest?.releaseInput();baseBuilding?.releaseInput();baseModifierTwo=false;pendingFactionTwo=false;keys.clear();pendingRavage=null;fireQueued=false;} });
  canvas.addEventListener('pointerdown', (event) => {
    if(baseBuilding?.active||battle?.workshop.isOpen())return;
    if (event.button !== 0) return;
    if(aiming()){event.preventDefault();battle?.shoot();return;}
    canvas.focus({preventScroll:true}); dragging = true; dragPointer = event.pointerId;
    lastX = event.clientX; lastY = event.clientY; lastLook = elapsed; canvas.setPointerCapture(event.pointerId); hideWelcome();
  });
  canvas.addEventListener('pointermove', (event) => {
    if(baseBuilding?.active||battle?.workshop.isOpen())return;
    if(aiming()){const rect=canvas.getBoundingClientRect?.()||{left:0,top:0,width:window.innerWidth,height:window.innerHeight};aimCursor.set(T.MathUtils.clamp((event.clientX-rect.left)/rect.width*2-1,-.92,.92),T.MathUtils.clamp(1-(event.clientY-rect.top)/rect.height*2,-.9,.9));dragging=false;return;}
    if (!dragging || event.pointerId !== dragPointer) return;
    orbitYaw -= (event.clientX - lastX) * .006;
    orbitPitch = T.MathUtils.clamp(orbitPitch + (event.clientY - lastY) * .004,battle?.enabled?-.35:.08,1.05);
    lastX = event.clientX; lastY = event.clientY; lastLook = elapsed;
  });
  const release = () => { dragging = false; dragPointer = null; lastLook = elapsed; };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (event) => { if(baseBuilding?.active)return;event.preventDefault(); distance = T.MathUtils.clamp(distance + event.deltaY*.014,10,36); lastLook = elapsed; }, {passive:false});
  document.querySelectorAll('[data-key]').forEach((button) => {
    button.addEventListener('pointerdown', (event) => { if(baseBuilding?.active||battle?.workshop.isOpen())return;event.preventDefault(); keys.add(button.dataset.key); button.setPointerCapture(event.pointerId); hideWelcome(); });
    const stop = () => keys.delete(button.dataset.key);
    button.addEventListener('pointerup',stop); button.addEventListener('pointercancel',stop); button.addEventListener('lostpointercapture',stop);
  });
  function animateOptimus(phase,speed,wheels,optBlend=blend) {
      const walking = Math.min(speed/5,1)*(1-ease(optBlend));
      for (const part of parts) {
        const f=ease((optBlend-part.delay)/(1-part.delay));
        part.mesh.position.lerpVectors(part.r,part.v,f);part.mesh.scale.lerpVectors(part.rs,part.vs,f);part.mesh.quaternion.slerpQuaternions(part.rq,part.vq,f);
        if(part.limb&&walking>.001){const angle=Math.sin(phase+(part.limb.startsWith('left')?0:Math.PI))*walking*(part.limb.endsWith('Leg')?.40:-.28);limbQuaternion.setFromAxisAngle(axisX,angle);part.mesh.position.sub(limbPivots[part.limb]).applyQuaternion(limbQuaternion).add(limbPivots[part.limb]);part.mesh.quaternion.premultiply(limbQuaternion);}
        if(part.wheel&&optBlend>.99){spinQuaternion.setFromAxisAngle(axisX,wheels);part.mesh.quaternion.multiply(spinQuaternion);}
      }
  }
  function wantsActorDetail(id){const lod=actorLods[id],range=lod?.proxy.visible?framePacing.detailNear:framePacing.detailFar;return id===character||weapons?.isAiming(id)||models[id].parent?.position.distanceToSquared(player.position)<range*range;}
  function needsDetailedPose(id){
    const lod=actorLods[id];if(!lod?.proxy.visible)return true;
    const near=wantsActorDetail(id);
    if(near){lod.restore();return true;}return false;
  }
  function stepClassic(id,dt,phase=0,speed=0,wheels=0){
    const rig=classicRigs[id];if(!rig)return false;
    if(!rig.transitioning&&!needsDetailedPose(id))return false;
    return rig.step(dt,phase,speed,wheels);
  }
  function animateActor(id,phase,speed,wheels=0){
    if(!needsDetailedPose(id)&&ready(id))return;
    if(id==='optimus')animateOptimus(phase,speed,wheels,id===character?blend:simpleBlends.optimus);
    else if(isCombined(id))comboRigs[id].update(phase*.55,speed);
    else if(id==='blitzwing')return;
    else if(id in constructRigs)constructRigs[id].update(simpleBlends[id],phase,speed,wheels);
    else if(id==='ironhide')ironhide.update(id===character?blend:simpleBlends.ironhide,phase,speed,wheels);
    else if(id in botRigs){botRigs[id].update(simpleBlends[id],phase,speed,wheels);if(id==='omega')botRigs.omega.applyFlight(omegaFlight);}
    else if(id in cassetteRigs)cassetteRigs[id].update(simpleBlends[id],id==='laserbeak'?phase+elapsed*3:phase,speed);
    else if(id==='megatron')megatron.update(simpleBlends.megatron,phase,speed);
    else if(isSeeker(id))seekerRigs[id].update(simpleBlends[id],phase,speed);
  }
  function followerForm(id,travel,requested){
    if(heldMegatron?.holderId===id)return 0;
    if(isCityTitan(id)||isCombined(id))return baseForm(id);
    if(allCassetteIds.includes(id)&&cassetteOwner[id]===character&&requested===3)return 3;
    if(travel&&canFly(id))return 2;
    if(!travel)return baseForm(id);
    if(isClassic(id))return CLASSIC_BY_ID[id].alts.find(a=>isRoadKind(a.kind))?.mode||CLASSIC_BY_ID[id].alts.find(a=>!a.stationary)?.mode||baseForm(id);
    if(id in cassetteRigs)return baseForm(id);
    return 1;
  }
  function updateMissionActor(state,dt,combatOrder=null){
    const root=state.root,id=root.userData.actor,order=combatOrder||missions.directive(id);if(!order)return;
    minds.prepare(state,elapsed);
    state.mind.idling=false;state.mind.label=missions.jobs.get(id)?.type==='repair'?'Responding to a damaged teammate':'Following mission orders';
    const goal=order.goal,remaining=Math.hypot(goal.x-root.position.x,goal.z-root.position.z),surface=expandedWorld.surfaceAt(root.position.x,root.position.z,root.position.y+.7);
    let desired=order.form??(remaining>18?followerForm(id,true,1):baseForm(id));
    if(actorForm(id)===2&&desired!==2&&layout.isWater(root.position.x,root.position.z))desired=2;
    const descending=actorForm(id)===2&&desired!==2&&root.position.y>surface.y+2;
    if(descending)desired=2;
    if(state.stairRouting&&!descending)desired=baseForm(id);
    if(isClassic(id)){if(classicRigs[id].target!==desired)classicRigs[id].begin(desired);stepClassic(id,dt,state.phase,state.velocity.length(),state.wheel);}
    else if(id==='blitzwing'){if(blitzDesired!==desired){blitzwing.begin(desired);blitzDesired=desired;}blitzwing.update(dt,state.phase,state.velocity.length());}
    else if(id in simpleBlends){const end=desired===baseForm(id)?0:1;simpleBlends[id]=T.MathUtils.clamp(simpleBlends[id]+Math.sign(end-simpleBlends[id])*dt/transformDuration(id),0,1);}
    if(id==='omega')omegaFlight=T.MathUtils.clamp(omegaFlight+Math.sign((desired===2?1:0)-omegaFlight)*dt/1.8,0,1);
    root.userData.desiredForm=desired;state.roadFollowing=false;root.userData.roadFollowing=false;
    const flying=canFly(id)&&desired===2&&actorForm(id)===2&&ready(id),maxSpeed=flying?(jet(id)?JET_CRUISE_SPEED:85):desired===0||desired===5?(gait(id)?.walkSpeed||(isGiant(id)?9:7)):fastRoadForm(id,desired)?48:30;
    let waypoint=goal;
    if(!flying&&!order.walking&&remaining>55){
      if(!state.missionPath||state.missionGoal.distanceTo(goal)>10){state.missionPath=[...roadConvoy.path(root.position,goal),goal.clone().setY(0)];state.missionIndex=0;state.missionGoal=goal.clone();}
      while(state.missionIndex<state.missionPath.length-1&&Math.hypot(root.position.x-state.missionPath[state.missionIndex].x,root.position.z-state.missionPath[state.missionIndex].z)<5)state.missionIndex++;
      waypoint=state.missionPath[state.missionIndex];
    }else if(remaining<18)state.missionPath=null;
    if(!flying){const stairGoal=minds.stairs(state,waypoint,goal.y);if(stairGoal)waypoint=stairGoal;if(baseBuilding?.hasStructures&&(!state.stairRouting||state.stairRoute.index===0))waypoint=baseBuilding.navigation.guide(state,waypoint);}
    if(combatOrder&&!flying&&!state.stairRouting&&!state.basePath?.length)waypoint=battle.combatWaypoint(state,waypoint);
    wanted.set(waypoint.x-root.position.x,0,waypoint.z-root.position.z);const travel=wanted.length();
    if(travel>(state.basePath?.length ? .3 : 1.5))wanted.normalize().multiplyScalar(Math.min(maxSpeed,travel*2));else wanted.set(0,0,0);
    if(order.stop||!ready(id)||missions.isExhausted(id)||descending)wanted.set(0,0,0);
    minds.steer(state,wanted,{time:elapsed,dt,travel:desired!==0,flying,goal:waypoint,actors:[{root:player},...followerStates.filter(s=>s.root.visible&&s.root.userData.actor)]});
    if(!flying&&!isCityTitan(id))expandedWorld.avoid(root.position,wanted,id==='omega'?5:1.1);
    if(order.stop||!ready(id)||missions.isExhausted(id))state.velocity.set(0,0,0);else state.velocity.lerp(wanted,damp(7,dt));
    root.position.addScaledVector(state.velocity,dt);
    if(!flying&&!isCityTitan(id))expandedWorld.resolve(root.position,id==='omega'?5:1.1,Math.max(0,root.position.y-height(root.position.x,root.position.z)));
    if(flying){const floor=descending||remaining<22?expandedWorld.surfaceAt(root.position.x,root.position.z,root.position.y+.7).y+(baseForm(id)===2?2:0):expandedWorld.flightFloor(root.position.x,root.position.z,cruiseHeight(id));root.position.y+=T.MathUtils.clamp(floor-root.position.y,-80*dt,80*dt);}
    else root.position.y=expandedWorld.surfaceAt(root.position.x,root.position.z,root.position.y+.7).y;
    const speed=state.velocity.length();if(speed>.2)root.rotation.y+=angleDiff(root.rotation.y,Math.atan2(state.velocity.x,state.velocity.z))*damp(8,dt);
    state.phase+=phaseDistance(id,speed*dt);state.wheel+=speed*dt/.5;layout.clampPosition(root.position);
    if(!isClassic(id)&&id!=='blitzwing')animateActor(id,state.phase,speed,state.wheel);
  }
  function updateCompanion(dt,leadBefore,speed){
    if(assembly)return;
    if(isClassic(character)){if(classicRigs[character].step(landing?0:dt,walkPhase,speed,wheelAngle)&&transforming)finishTransform();}
    else{if(character in simpleBlends&&!pendingGun)simpleBlends[character]=blend;animateActor(character,walkPhase,speed,wheelAngle);}
    const requested=landing?form:transforming?targetForm:form,travel=[1,2,6].includes(requested)||standingSupport?.kind==='roof';
    const visibleFollowers=followerStates.filter(s=>s.root.visible&&(!battle?.enabled||battle.alive(s.root.userData.actor))&&!ejectingCassettes.has(s.root.userData.actor));
    for(const state of visibleFollowers){const id=state.root.userData.actor;if(rail.attached(id)){rail.park(id,state.root);state.velocity.set(0,0,0);stepClassic(id,dt,state.phase,0,rail.stateFor(id).wheelAngle);}}
    const available=visibleFollowers.filter(s=>!rail.attached(s.root.userData.actor));
    for(const state of available)if(missions?.isAssigned(state.root.userData.actor)||missions?.isExhausted(state.root.userData.actor))updateMissionActor(state,dt);
    const fighters=available.filter(s=>!missions?.isAssigned(s.root.userData.actor)&&!missions?.isExhausted(s.root.userData.actor)&&battle?.enabled&&battle.companionOrder(s.root.userData.actor));
    for(const state of fighters)updateMissionActor(state,dt,battle.companionOrder(state.root.userData.actor));
    const active=available.filter(s=>!fighters.includes(s)&&!missions?.isAssigned(s.root.userData.actor)&&!missions?.isExhausted(s.root.userData.actor));
    const activeActors=[{id:character,root:player},...active];
    const spacing=active.map(state=>{const id=state.root.userData.actor;return{state,root:state.root,giant:isGiant(id),titan:isCityTitan(id),radius:actorRadius(id)};});
    minds.neighbors.rebuild(spacing);
    const nearRoad=roadConvoy.nearest(player.position),useRoad=travel&&(form===2||standingSupport?.kind==='roof'||nearRoad.distance<(layout.inCity(player.position.x,player.position.z)?18:13));
    if(useRoad)roadConvoy.record(player.position,yaw);
    let groundRank=0,airRank=0,convoyBack=character==='optimus'&&form===1?27:17;
    for(const [i,state]of active.entries()){
      const root=state.root,id=root.userData.actor,ownSpacing=spacing[i];minds.prepare(state,elapsed);const personality=minds.profile(id),desired=state.stairRouting?baseForm(id):followerForm(id,travel,requested),flying=canFly(id)&&desired===2&&actorForm(id)===2&&ready(id);
      const ownSurface=expandedWorld.surfaceAt(root.position.x,root.position.z,root.position.y+.7);
      const roadFollowing=useRoad&&!state.stairRouting&&!flying&&!isCityTitan(id)&&!isCombined(id)&&desired!==3&&ownSurface.kind!=='roof';
      state.roadFollowing=roadFollowing;root.userData.roadFollowing=roadFollowing;root.userData.desiredForm=desired;
      if(isClassic(id)){if(classicRigs[id].target!==desired)classicRigs[id].begin(desired);}
      else if(id==='blitzwing'){if(blitzDesired!==desired){blitzwing.begin(desired);blitzDesired=desired;}}
      else if(id in simpleBlends&&!(id==='megatron'&&megatron.specialActive)){const end=desired===baseForm(id)?0:1;simpleBlends[id]=T.MathUtils.clamp(simpleBlends[id]+Math.sign(end-simpleBlends[id])*dt/transformDuration(id),0,1);}
      if(id==='omega')omegaFlight=T.MathUtils.clamp(omegaFlight+Math.sign((desired===2?1:0)-omegaFlight)*dt/1.8,0,1);
      const slot=minds.formation(id,squadSlot(id,i,requested));let goal=new T.Vector3(player.position.x-Math.sin(yaw)*slot.back+Math.cos(yaw)*slot.side,player.position.y,player.position.z-Math.cos(yaw)*slot.back-Math.sin(yaw)*slot.side);
      if(roadFollowing){
        const back=convoyBack;convoyBack+=Math.max(14,personality.preferredGap);groundRank++;state.convoyGap=back;const final=roadConvoy.target(back),waypoint=roadConvoy.guide(state,final,dt),path=state.roadPath,index=state.roadIndex,direction=path?.length>1?(index<path.length-1?path[index+1].clone().sub(waypoint):waypoint.clone().sub(path[index-1])).setY(0).normalize():waypoint.clone().sub(root.position).setY(0).normalize(),lane=layout.inCity(waypoint.x,waypoint.z)?4.1:waypoint.x< -840?0:2.7;
        goal=waypoint.clone().add(new T.Vector3(-direction.z,0,direction.x).multiplyScalar(lane));
      }else state.roadPath=null;
      if(flying){const rank=airRank++;goal=new T.Vector3(player.position.x-Math.sin(yaw)*(35+Math.floor(rank/6)*25)+Math.cos(yaw)*((rank%6)-2.5)*23,0,player.position.z-Math.cos(yaw)*(35+Math.floor(rank/6)*25)-Math.sin(yaw)*((rank%6)-2.5)*23);state.flightRank=rank;}
      goal=minds.guide(state,goal,{time:elapsed,dt,player,speed,travel,flying,roadFollowing,actors:activeActors});
      if(!flying&&baseBuilding?.hasStructures){if(!state.stairRouting||state.stairRoute.index===0)goal=baseBuilding.navigation.guide(state,goal);state.navigatingBase=state.stairRouting||!!state.basePath;}
      const wanted=new T.Vector3(goal.x-root.position.x,0,goal.z-root.position.z),remaining=wanted.length(),maxSpeed=flying?(isSupersonicSeeker(id)?SEEKER_TOP_SPEED:jet(id)?JET_BOOST_SPEED:150):gait(id)?.walkSpeed|| (travel?92:14);
      if(remaining>.3)wanted.normalize().multiplyScalar(Math.min(maxSpeed,remaining*(roadFollowing?2.2:3)));
      if(!transforming&&!state.stairRouting&&!roadFollowing&&remaining<40&&dt>0){wanted.x+=(player.position.x-leadBefore.x)/dt;wanted.z+=(player.position.z-leadBefore.z)/dt;}
      const playerSpace=squadClearance(character,id,id==='omega'||character==='omega'?16:isGiant(id)||isGiant(character)?8:3.5);
      function repel(x,z,r){const dx=root.position.x-x,dz=root.position.z-z;if(dx*dx+dz*dz>=(r+3)*(r+3))return;const d=Math.hypot(dx,dz);if(d>.001){const f=(r+3-d)*7;wanted.x+=dx/d*f+dz/d*f*.5;wanted.z+=dz/d*f-dx/d*f*.5;}}
      if(roadFollowing){
        const direction=wanted.clone().normalize();let cap=maxSpeed;
        for(const other of activeActors){if(other.root===root||Math.abs(root.position.y-other.root.position.y)>5)continue;const dx=other.root.position.x-root.position.x,dz=other.root.position.z-root.position.z,along=dx*direction.x+dz*direction.z,across=Math.abs(dx*direction.z-dz*direction.x),gap=other.root===player&&character==='optimus'?22:personality.preferredGap;if(along>0&&along<gap+18&&across<3.4)cap=Math.min(cap,Math.max(0,(along-gap)*2));}
        wanted.clampLength(0,cap);
      }else if(!state.stairRouting){
        if(Math.abs(root.position.y-player.position.y)<5)repel(player.position.x,player.position.z,playerSpace);
        for(const other of minds.neighbors.near(ownSpacing,3))if(Math.abs(root.position.y-other.root.position.y)<5)repel(other.root.position.x,other.root.position.z,ownSpacing.titan||other.titan?ownSpacing.radius+other.radius+4:ownSpacing.giant||other.giant?16:4);
      }
      if(!flying&&!isCityTitan(id)&&ownSurface.kind!=='roof')expandedWorld.avoid(root.position,wanted,id==='omega'?5:1.1);
      if(transforming||(id==='megatron'&&megaReturning))wanted.set(0,0,0);
      minds.steer(state,wanted,{time:elapsed,dt,travel,flying,roadFollowing,goal,actors:activeActors});
      wanted.clampLength(0,maxSpeed);state.velocity.lerp(wanted,damp(6,dt));root.position.addScaledVector(state.velocity,dt);
      if(!flying&&!isCityTitan(id))expandedWorld.resolve(root.position,id==='omega'?5:1.1,Math.max(0,root.position.y-height(root.position.x,root.position.z)));
      if(roadFollowing&&!state.navigatingBase){const n=roadConvoy.nearest(root.position),limit=layout.inCity(root.position.x,root.position.z)?9.8:root.position.x< -840?4.3:6.3;if(n.distance<limit)state.roadJoined=true;if(state.roadJoined&&n.distance>limit&&n.distance<25)root.position.lerp(n.p,(n.distance-limit)/n.distance);}
      else if(!state.stairRouting){state.roadJoined=false;function separate(x,z,r){let dx=root.position.x-x,dz=root.position.z-z;if(dx*dx+dz*dz>=r*r)return;let d=Math.hypot(dx,dz);{if(d<.001){dx=1;dz=0;d=1;}root.position.x=x+dx/d*r;root.position.z=z+dz/d*r;}}if(Math.abs(root.position.y-player.position.y)<5)separate(player.position.x,player.position.z,playerSpace);minds.neighbors.move(ownSpacing);minds.neighbors.separate(ownSpacing,other=>{if(Math.abs(root.position.y-other.root.position.y)<5)separate(other.root.position.x,other.root.position.z,ownSpacing.titan||other.titan?ownSpacing.radius+other.radius+4:ownSpacing.giant||other.giant?16:4);});}
      layout.clampPosition(root.position);minds.neighbors.move(ownSpacing);const followSpeed=state.velocity.length();state.phase+=phaseDistance(id,followSpeed*dt);state.wheel+=followSpeed*dt/.5;
      if(followSpeed>.2){const facing=Math.atan2(state.velocity.x,state.velocity.z);root.rotation.set(0,root.rotation.y+angleDiff(root.rotation.y,facing)*damp(8,dt),0);}
      else if(!transforming&&!travel)minds.faceIdle(state,dt,player,elapsed);
      if(flying){const cassetteBird=allCassetteIds.includes(id),floor=cassetteBird?Math.max(height(root.position.x,root.position.z)+16,expandedWorld.surfaceAt(root.position.x,root.position.z).y+10):expandedWorld.flightFloor(root.position.x,root.position.z,cruiseHeight(id)),flightY=Math.max(floor,player.position.y+(form===2?30:0)+(state.flightRank%7)*(cassetteBird?3:18));root.position.y+=(flightY-root.position.y)*damp(2.4,dt);state.fallVelocity=0;}
      else{const surface=expandedWorld.surfaceAt(root.position.x,root.position.z,root.position.y+.6),dy=root.position.y-surface.y;if(dy>.8){state.fallVelocity=(state.fallVelocity||0)-45*dt;root.position.y=Math.max(surface.y,root.position.y+state.fallVelocity*dt);}else{root.position.y=surface.y;state.fallVelocity=0;}}
      if(isClassic(id)){state.poseTime=(state.poseTime??((followerStates.indexOf(state)*.019)%.07))+dt;if(root.position.distanceToSquared(player.position)<20000||state.poseTime>.07){stepClassic(id,state.poseTime,state.phase,transforming?0:followSpeed,state.wheel);state.poseTime=0;}}
      else if(id==='blitzwing')blitzwing.update(dt,state.phase,transforming?0:followSpeed);
      else animateActor(id,state.phase,followSpeed,state.wheel);
    }
  }
  function updateActorDetail(){
    let coldBudget=1;
    for(const id of [character,...followerStates.filter(s=>s.root.visible).map(s=>s.root.userData.actor),...(battle?.enabled?[...battle.actors.values()].filter(a=>a.root.visible).map(a=>a.id):[])]){
      if(!id||['soundwave','blaster'].includes(id)||isCombined(id)||isCityTitan(id)||storedCassettes.has(id))continue;
      if(!actorLods[id])actorLods[id]=createActorLod(T,models[id]);const root=models[id].parent,close=wantsActorDetail(id);
      if(actorLods[id].update(close,String(actorForm(id)),coldBudget>0))coldBudget--;
    }
  }
  function updatePlayerElevation(dt){
    const ground=Math.max(height(player.position.x,player.position.z),layout.isWater(player.position.x,player.position.z)?layout.seaLevel:-Infinity);
    if(form===1&&rail.attached(character)){standingSupport={kind:'rail',y:player.position.y,roof:null};altitude=Math.max(0,player.position.y-ground);fallVelocity=0;player.userData.support='rail';player.userData.surfaceY=player.position.y;return;}
    if(canFly(character)&&(form===2||landing||transforming&&targetForm===2)){player.position.y=ground+altitude;return;}
    const surface=expandedWorld.surfaceAt(player.position.x,player.position.z,player.position.y+.65,character==='omega'?9:1.2),dy=player.position.y-surface.y;
    if(dy>.75){fallVelocity-=45*dt;player.position.y=Math.max(surface.y,player.position.y+fallVelocity*dt);if(player.position.y<=surface.y+.02){standingSupport=surface;fallVelocity=0;}}
    else{standingSupport=surface;fallVelocity=0;player.position.y=surface.y;}
    altitude=Math.max(0,player.position.y-ground);if(form===0&&!transforming)player.position.y+=Math.abs(Math.sin(walkPhase))*.045*Math.min(velocity.length(),1);
    player.userData.support=standingSupport?.kind;player.userData.surfaceY=standingSupport?.y;
  }
  function resize() {
    const { innerWidth, innerHeight } = window;
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    jointTest?.resize(innerWidth, innerHeight);
  }
  for(const id of [...autobots,...decepticons,...allTeams.map(t=>t.id)])ensureModel(id);
  for(const rig of Object.values(classicRigs))rig.snap();
  for(const id of allCassetteIds)dockCassette(id);
  for(const team of allTeams)models[team.id].userData.height=team.camera?2:14;
  const actorDefinitions=[...autobots,...decepticons,...allTeams.map(t=>t.id)].map(id=>({id,name:names[id],faction:factionFor(id),...(CLASSIC_BY_ID[id]||{}),...(teamById[id]||{}),height:id==='omega'?35.4:models[id].userData.height}));
  minds=createTransformerBehavior(T,{definitions:actorDefinitions,world:expandedWorld,layout,getBase:()=>baseBuilding,vitals:()=>missions?.vitals,document});
  vehicleLights=createVehicleHeadlights(T,{scene,definitions:actorDefinitions,models,getForm:actorForm,isReady:ready,darkAt:p=>layout.regionAt(p.x,p.z).includes('TUNNEL')||expandedWorld.surfaceAt(p.x,p.z).y>p.y+4?1:0});scene.userData.personalities=minds;scene.userData.vehicleHeadlights=vehicleLights;
  const repairRootFor=id=>player.userData.actor===id?player:followerStates.find(s=>s.root.visible&&s.root.userData.actor===id)?.root||battle?.actors.get(id)?.root;
  missions=createMissionSystem(T,{scene,layout,people:expandedWorld.life.people,document,definitions:actorDefinitions,adapter:{
    isDestroyed:id=>battle?.enabled&&!battle.alive(id),
    detectPatrol:(id,p)=>battle?.detectPatrol(id,p),commanderPosition:()=>player.position,
    current:()=>character,name:id=>names[id],faction:()=>factionFor(character),baseForm,form:actorForm,ready,
    rootFor:id=>player.userData.actor===id?player:followerStates.find(s=>s.root.visible&&s.root.userData.actor===id)?.root,
    actorFaction:factionFor,
    repairRootFor,
    repairActors:()=>[{id:character},...followerStates.filter(s=>s.root.visible&&s.root.userData.actor).map(s=>({id:s.root.userData.actor})),...[...(battle?.actors.values()||[])].filter(s=>s.root.visible).map(s=>({id:s.id}))],
    repairAccessible:id=>{const r=repairRootFor(id),medic=repairRootFor('ratchet');if(!r)return false;const support=expandedWorld.surfaceAt(r.position.x,r.position.z,r.position.y+.7);return r.position.y-support.y<=3&&(support.kind!=='roof'||medic&&Math.abs(medic.position.y-r.position.y)<3);},
    repairReachable:(a,b)=>battle?.lineClear(a,b)??true,
    inventoryRoster:()=>selectableTeam(character),
    toggleControlledOmega:()=>transform(form===1?0:1),
    roster:()=>selectableTeam(character).filter(id=>onField(id)&&!storedCassettes.has(id)),
    actors:()=>[{id:character,moving:velocity.length()>.2||Math.abs(truckSpeed)>.2},...followerStates.filter(s=>s.root.visible&&s.root.userData.actor&&!storedCassettes.has(s.root.userData.actor)).map(s=>({id:s.root.userData.actor,moving:s.velocity.length()>.2}))],
    extraPickupActors:()=>battle?.enabled?[...battle.actors.values()].filter(a=>a.root.visible&&battle.alive(a.id)).map(a=>({id:a.id,root:a.root})):[],
    canAssign:id=>onField(id)&&id!==character&&modeAllows(id)&&!combinedMember(id)&&!storedCassettes.has(id)&&!ejectingCassettes.has(id)&&!rail.attached(id)&&ready(id)&&!transforming&&!assembly&&!(heldMegatron&&(id==='megatron'||id===heldMegatron.holderId)),
    clearRoute:id=>{const state=followerStates.find(s=>s.root.visible&&s.root.userData.actor===id)||battle?.actors.get(id);if(state){state.missionPath=null;state.roadPath=null;state.basePath=null;state.velocity.set(0,0,0);}},
    ensureMedic:depot=>{const temporary=!onField('ratchet');if(temporary){ensureVisibleActor('ratchet');models.ratchet.parent.position.copy(depot);}return temporary;},
    dismissMedic:()=>{const state=followerStates.find(s=>s.root.userData.actor==='ratchet');if(state){stageActor('ratchet');state.root.visible=false;state.root.userData.actor=null;}},
    rescuePoint:p=>p.y-height(p.x,p.z)>6||layout.inCity(p.x,p.z)&&!layout.cityStreet(p.x,p.z)?roadConvoy.nearest(p).p.clone():p.clone().add(new T.Vector3(0,0,-3)),
    prepareProduction:()=>{if(['hound','mirage','bluestreak','omega'].includes(character)&&!transforming&&!assembly)takeControl('optimus');},
    canRelinquish:()=>!transforming&&!assembly&&!megaReturning&&!heldMegatron,takeControl,notice,clearInput:()=>{keys.clear();dragging=false;fireQueued=false;},focus:()=>canvas.focus({preventScroll:true}),hangarOpen:()=>hangarOpen
  }});scene.userData.missions=missions;
  let baseStorage=null;try{baseStorage=window.localStorage||null;}catch{}
  baseBuilding=createBaseBuilding(T,{scene,layout,laserSurfaces,document,canvas,storage:baseStorage,adapter:{
    quickModifier:()=>baseModifierTwo,consumeQuickModifier:()=>{pendingFactionTwo=false;pendingRavage=null;},
    playerPosition:()=>player.position,faction:()=>factionFor(character),mayBuild:()=>hasStarted&&!modeMenuOpen,
    closePanels:()=>{toggleHangar(false);missions.close();battle?.workshop.close();keys.clear();pendingRavage=null;fireQueued=false;dragging=false;clearCannon();},
    hideActors:()=>{const objects=new Set([player,...followerStates.map(s=>s.root),...Object.values(models),vehicleLights.root,...(battle?[battle.root,battle.shotRoot]:[]),trailer.group,omegaLaser.group,missions.resources.outlet,...scene.children.filter(o=>o.name.endsWith('health and energy')||o.name==='Ratchet stabilization beam')]),visibility=new Map([...objects].map(o=>[o,o.visible]));for(const o of objects)o.visible=false;return()=>{for(const [o,visible]of visibility)o.visible=visible;for(const state of followerStates){state.basePath=null;state.navigatingBase=false;}};},
    actors:()=>[{position:player.position,faction:factionFor(character),radius:2},...followerStates.filter(s=>s.root.visible&&s.root.userData.actor).map(s=>({position:s.root.position,faction:s.root.userData.actor==='ratchet'&&['rescue','medic-return'].includes(missions.jobs.get('ratchet')?.type)?factionFor(character):factionFor(s.root.userData.actor),radius:2}))],
    canPlace:b=>{for(const o of expandedWorld.obstacles.nearby(b.x,b.z,Math.max(b.hx,b.hz)+5)){const hx=o.hx??o.radius,hz=o.hz??o.radius;if(Math.abs(b.x-o.x)<b.hx+hx&&Math.abs(b.z-o.z)<b.hz+hz)return false;}const p=new T.Vector3(b.x,height(b.x,b.z),b.z);return!expandedWorld.resolve(p,Math.min(b.hx,b.hz),0);},
    clearPlot:plan=>expandedWorld.clearance.apply(plan),
    canPrepare:b=>{if(!expandedWorld.transport.canPrepare(b))return false;for(const n of [layout.neighborhood.bounds,layout.shopping.bounds])if(b.maxX>n.minX&&b.minX<n.maxX&&b.maxZ>n.minZ&&b.minZ<n.maxZ)return false;for(const o of colliders)if(o.kind==='building'||o.kind==='fountain'){const hx=o.hx??o.radius,hz=o.hz??o.radius;if(o.x+hx>b.minX&&o.x-hx<b.maxX&&o.z+hz>b.minZ&&o.z-hz<b.maxZ)return false;}for(let x=b.minX;x<=b.maxX;x+=15)for(let z=b.minZ;z<=b.maxZ;z+=15){if(layout.isWater(x,z))return false;const r=Math.hypot(x,z);if(r>390&&r<780)return false;}return true;},
    canConnect:(a,b,width)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/12);for(let i=0;i<=n;i++){const t=i/Math.max(1,n),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(layout.railway.near(x,z))return false;for(const o of expandedWorld.obstacles.nearby(x,z,width/2+5)){if(o.kind!=='building'&&o.kind!=='fountain')continue;const hx=o.hx??o.radius,hz=o.hz??o.radius;if(Math.abs(x-o.x)<hx+width/2&&Math.abs(z-o.z)<hz+width/2)return false;}const r=Math.hypot(x,z);if(r>420&&r<740&&Math.abs(z)>36)return false;}return true;},
    groundActors:base=>{for(const root of [player,...followerStates.map(s=>s.root)]){const p=root.position,ground=height(p.x,p.z);if(p.y-ground<5)p.y=base.surfaceAt(p.x,p.z,p.y+.65).y;}standingSupport=expandedWorld.surfaceAt(player.position.x,player.position.z,player.position.y+.65);altitude=Math.max(0,player.position.y-height(player.position.x,player.position.z));fallVelocity=0;},
    focus:()=>canvas.focus({preventScroll:true}),notice
  }});scene.userData.baseBuilding=baseBuilding;
  expandedWorld.setBaseSupport((...args)=>baseBuilding.surfaceAt(...args));
  battle=createBattleMode(T,{scene,layout,world:expandedWorld,definitions:actorDefinitions,models,document,adapter:{
    storage:baseStorage,weaponName:id=>weapons?.profileFor(id)?.name||'Laser weapon',
    workshopAvailable:()=>!modeMenuOpen&&!hangarOpen&&!missions.isOpen()&&!baseBuilding.active&&!baseBuilding.previewing&&!jointTest?.active&&!transforming&&!assembly&&actorForm(character)!==2&&ready(character)&&(!battle?.enabled||battle.alive(character)),
    stopInput:()=>{keys.clear();truckSpeed=0;velocity.set(0,0,0);fireQueued=false;dragging=false;pendingFactionTwo=false;baseModifierTwo=false;battle?.feedback.clear();},focus:()=>canvas.focus({preventScroll:true}),
    resources:missions.resources,inventoryFor:id=>missions.bagFor(id),drinkEnergon:id=>missions.inventory.drink(id),
    profile:id=>minds.profile(id),busy:id=>missions.isAssigned(id)||!!combinedMember(id)||storedCassettes.has(id)||ejectingCassettes.has(id),
    groundWaypoint:(state,waypoint,goal)=>{minds.prepare(state,elapsed);const stair=minds.stairs(state,waypoint,goal.y);return stair||baseBuilding.hasStructures&&baseBuilding.navigation.guide(state,waypoint)||waypoint;},
    componentBounds:id=>combinedTeams.has(id)?teamById[id].members.filter(member=>missions.vitals.get(member).health>0).map(member=>{models[member].updateWorldMatrix(true,true);return{id:member,box:new T.Box3().setFromObject(models[member])};}):null,
    onCombinationBroken:forceSeparateCombiner,
    damageFor:id=>weapons?.damageFor(id)||150,
    weaponReady:id=>!missions.isExhausted(id)&&!['repair','rescue'].includes(missions.jobs.get(id)?.type)&&!(assembly&&[assembly.team.id,...assembly.team.members].includes(id))&&(weapons?.canFire(id)??false),
    form:actorForm,ready,combatForm:(id,options)=>weapons?.combatForm(id,options),canFireForm:(id,value)=>weapons?.canFireForm(id,value),shot:(id,target)=>weapons?.shot(id,target),playerShot:()=>weapons?.shot(character,weaponTarget()),mobile:(id,desired)=>!stationary(id,desired),
    evasionForm:id=>isCityTitan(id)||isCombined(id)?baseForm(id):id==='blitzwing'?1:id==='soundwave'?3:isClassic(id)?CLASSIC_BY_ID[id].alts.find(a=>!a.stationary)?.mode||CLASSIC_BY_ID[id].alts[0]?.mode||baseForm(id):followerForm(id,true,1),
    clearRoute:id=>missions.adapter.clearRoute(id),
    updateSupport:(state,dt)=>{if(missions.jobs.get(state.id)?.type==='repair'||missions.isReceivingRepair(state.id)){updateMissionActor(state,dt);return true;}return false;},
    fire:(id,target)=>weapons?.fire(id,target),muzzle:id=>weapons?.muzzle(id),
    blocked:(a,b)=>{const ray=new T.Raycaster(a,b.clone().sub(a).normalize(),.1,a.distanceTo(b)-.2);return ray.intersectObjects(laserSurfaces.filter(o=>o.userData.baseStructureId),true).length>0;},
    walkSpeed:id=>gait(id)?.walkSpeed||8,phaseAdvance:phaseDistance,flightSpeed:id=>jet(id)?JET_CRUISE_SPEED:85,
    canFly,airborne:(id,desired)=>canFly(id)&&desired===2&&actorForm(id)===2&&ready(id),current:()=>character,faction:()=>factionFor(character),player:()=>player,vitals:()=>missions.vitals,exhausted:id=>missions.isExhausted(id),baseForm,
    roster:side=>rosterPresets[rosterMode][side==='autobot'?'autobots':'decepticons'],
    allies:()=>[{id:character,root:player},...followerStates.filter(s=>s.root.visible&&s.root.userData.actor).map(s=>({id:s.root.userData.actor,root:s.root}))],
    store:stageActor,route:(state,goal,dt)=>roadConvoy.guide(state,goal,dt),travelForm:id=>{const native=followerForm(id,true,1);return native;},
    pose:(id,desired,dt,phase,speed,snap=false,wheels=0)=>{if(isClassic(id)){const rig=classicRigs[id];if(snap)rig.snap(desired);else{if(rig.target!==desired)rig.begin(desired);stepClassic(id,dt,phase,speed,wheels);}}else if(id==='blitzwing'){if(snap){blitzwing.snap(desired);blitzDesired=desired;}else{if(blitzDesired!==desired){blitzwing.begin(desired);blitzDesired=desired;}blitzwing.update(dt,phase,speed);}}else{const end=desired===baseForm(id)?0:1;simpleBlends[id]=snap?end:T.MathUtils.clamp(simpleBlends[id]+Math.sign(end-simpleBlends[id])*dt/transformDuration(id),0,1);if(id==='omega')omegaFlight=snap?0:T.MathUtils.clamp(omegaFlight+Math.sign((desired===2?1:0)-omegaFlight)*dt/1.8,0,1);animateActor(id,phase,speed,wheels);}},
    canFire:()=>!!weapons?.canFire(character)&&!modeMenuOpen&&!hangarOpen&&!missions.isOpen()&&!baseBuilding.active&&!battle?.workshop.isOpen()&&!transforming&&!assembly&&!missions.isExhausted(character),
    aim:()=>weapons?.shot(character,weaponTarget())?.direction||(aiming()?aimPoint().sub(weapons?.muzzle(character)||player.position.clone().add(new T.Vector3(0,3,0))).normalize():camera.getWorldDirection(new T.Vector3())),notice,
    onDestroyed:id=>{rail.detach(id);const team=teamByMember[id];if(team&&(combinedTeams.has(team.id)||assembly?.team.id===team.id))forceSeparateCombiner(team.id);missions.recall(id);const state=followerStates.find(s=>s.root.userData.actor===id);if(state)state.root.visible=false;if(id===character){const next=livingTeam(character).find(k=>k!==id&&onField(k)&&!storedCassettes.has(k));if(next){transforming=false;takeControl(next);const fallen=followerStates.find(s=>s.root.userData.actor===id);if(fallen)fallen.root.visible=false;}else{truckSpeed=0;velocity.set(0,0,0);notice(switchUnavailableMessage(character));}}updateUI();}
  }});scene.userData.battle=battle;
  weapons=createCharacterWeapons(T,{definitions:actorDefinitions,models,partsFor:id=>isCombined(id)?Object.entries(comboRigs[id].anchors).map(([key,mesh])=>({mesh,r:comboRigs[id].rest[key].p,limb:id==='devastator'?({scavenger:'rightArm',bonecrusher:'leftArm',mixmaster:'leftLeg',scrapper:'rightLeg'})[key]:teamById[id].roles[key],shoulderY:11.5})):id==='optimus'?parts:isClassic(id)?classicRigs[id].parts:id==='blitzwing'?blitzwing.parts:(seekerRigs[id]||botRigs[id]||cassetteRigs[id]||constructRigs[id]||(id==='megatron'?megatron:id==='ironhide'?ironhide:null))?.parts||[],getForm:actorForm,ready,rootFor:id=>id===character?player:followerStates.find(s=>s.root.visible&&s.root.userData.actor===id)?.root||battle.actors.get(id)?.root,handFor:(id,side=1)=>side>0?comboRigs[id]?.hand:id==='devastator'?constructRigs.bonecrusher.hand:classicRigs[teamById[id]?.members.find(k=>teamById[id].roles[k]==='leftArm')]?.parts.find(p=>p.tag==='combinerArmor'&&p.poses.c?.p.y<.5)?.mesh,nativeMuzzle:id=>id==='omega'?botRigs.omega.muzzle:null,lodFor:id=>actorLods[id],heldWeaponFor:id=>heldMegatron?.holderId===id?'megatron':null});scene.userData.weapons=weapons;
  chooseCharacter('optimus',true);
  for(const mode of ['s1','g1','all']){const preset=rosterPresets[mode];$('start-'+mode).disabled=true;$('count-'+mode).textContent=preset.autobots.length+' AUTOBOTS / '+preset.decepticons.length+' DECEPTICONS';}
  scene.userData.rosterMode=rosterMode;scene.userData.activeRosters=rosterPresets[rosterMode];toggleRosterModes();
  scene.userData.actorLods=actorLods;scene.userData.transformerModels=models;scene.userData.factionRosters={autobots,decepticons};scene.userData.followerStates=followerStates;
  window.addEventListener('resize',resize); resize(); updateUI();
  camera.position.set(8,8,17); camera.lookAt(camTarget);
  const clock = new T.Clock(); let firstFrame = true;
  const gpuWarmup=createGpuWarmup(T,{renderer,scene,camera}),warmJobs=[];
  const warmStats={cacheBytes:0,budgetBytes:96*1024*1024,preparedPoses:0,skippedPoses:0,worldViews:0,gpuUploads:gpuWarmup.supported};
  const warmIds=Object.keys(models).filter(id=>!['soundwave','blaster'].includes(id)&&!isCombined(id)&&!isCityTitan(id));
  const warmForms=id=>formsFor(id).filter(value=>value!==4).slice(0,4);
  function preparePose(id,value){
    if(warmStats.cacheBytes>=warmStats.budgetBytes){warmStats.skippedPoses++;return;}
    const model=models[id],position=model.position.clone(),rotation=model.quaternion.clone(),scale=model.scale.clone();
    const savedForm=nativeActorForm(id),savedBlend=blend,savedSimple=simpleBlends[id],savedOmega=omegaFlight;
    const savedBlitz=blitzDesired;
    const setPose=mode=>{
      if(isClassic(id))classicRigs[id].snap(mode);
      else if(id==='blitzwing'){blitzDesired=mode;blitzwing.snap(mode);}
      else{simpleBlends[id]=mode===baseForm(id)?0:1;if(id===character)blend=simpleBlends[id];if(id==='omega')omegaFlight=mode===2?1:0;animateActor(id,0,0,0);}
    };
    weapons.restore();setPose(value);
    try{
      weapons.update(0,[{id}],{includeHidden:true});
      actorLods[id]??=createActorLod(T,model);
      const lod=actorLods[id],bytes=lod.prepare(String(value));
      if(warmStats.cacheBytes+bytes>warmStats.budgetBytes){lod.cache.get(String(value))?.dispose();lod.cache.delete(String(value));warmStats.skippedPoses++;}
      else{warmStats.cacheBytes+=bytes;warmStats.preparedPoses++;}
    }finally{
      weapons.restore();setPose(savedForm);blend=savedBlend;simpleBlends[id]=savedSimple;omegaFlight=savedOmega;blitzDesired=savedBlitz;
      model.position.copy(position);model.quaternion.copy(rotation);model.scale.copy(scale);
    }
  }
  // Every base pose gets priority; extra forms stay within a fixed memory budget.
  for(let slot=0;slot<4;slot++)for(const id of warmIds){const value=warmForms(id)[slot];if(value!==undefined)warmJobs.push({label:'Preparing '+names[id]+' · '+(slot?'transformation':'base form'),run:()=>preparePose(id,value)});}
  warmJobs.push({label:'Preparing world lighting…',run:()=>{weapons.restore();weapons.update(0,Object.keys(models).map(id=>({id})),{includeHidden:true});return gpuWarmup.world();}});
  for(const [id,model]of Object.entries(models))warmJobs.push({label:'Preparing graphics · '+names[id],run:()=>gpuWarmup.actor(model,actorLods[id])});
  // Visit each district offscreen while simulation remains paused. This uploads
  // scenery that the opening camera would otherwise leave cold until travel.
  const warmAreas=[['Grassland',0,0],['Eastgate',1500,0],['Willowbrook',layout.neighborhood.centerX,900],['Shops',1510,-945],['Airport',layout.airport.terminal.x,layout.airport.terminal.z],['Rail station',layout.station.terminal.x,layout.station.terminal.z],['Sea bridge',5300,layout.bridge.z],['Sunreach Island',layout.island.x,0]];
  for(const [name,x,z]of warmAreas)for(const side of [-1,1])warmJobs.push({label:'Loading scenery · '+name,run:()=>{
    const y=height(x,z);gpuWarmup.view(new T.Vector3(x+side*100,y+60,z+side*100),new T.Vector3(x,y+8,z));warmStats.worldViews++;
  }});
  warmJobs.push({label:'Checking the world…',run:()=>{gpuWarmup.finish();weapons.restore();weapons.update(0,[{id:character},...followerStates.filter(s=>s.root.visible).map(s=>({id:s.root.userData.actor}))]);renderer.render(scene,camera);}});
  startup=createStartupWarmup({jobs:warmJobs,now:()=>window.performance?.now?.()??Date.now(),onProgress:({progress,label})=>{
    $('loading-status').textContent=label;$('loading-progress').value=progress;$('loading-percent').textContent=Math.round(progress*100)+'%';
  },onReady:()=>{for(const mode of ['s1','g1','all'])$('start-'+mode).disabled=false;$('open-joint-test').disabled=false;$('loading').classList.add('done');$('start-'+rosterMode).focus();},onError:error=>{gpuWarmup.finish();showError(error);$('error-message').textContent='World preparation stopped. Reload the game to try again.';}});
  $('open-joint-test').disabled=true;scene.userData.startup=startup;scene.userData.loadingStats=warmStats;

  function frame() {
    const frameSeconds=clock.getDelta(),dt=Math.min(frameSeconds,.04);
    if(!startup.ready){startup.step();if(!startup.error)requestAnimationFrame(frame);return;}
    if (jointTest?.active) {
      jointTest.render(renderer, dt);
      requestAnimationFrame(frame);
      return;
    }
    battle?.workshop.update();
    if(battle?.workshop.isOpen()){renderer.render(scene,camera);requestAnimationFrame(frame);return;}
    weapons?.restore();
    syncAim();
    if(baseBuilding.active){baseBuilding.update(dt,camera);renderer.render(scene,baseBuilding.active?baseBuilding.camera:camera);requestAnimationFrame(frame);return;}
    if(modeMenuOpen){renderer.render(scene,camera);if(firstFrame){firstFrame=false;$('loading').classList.add('done');}requestAnimationFrame(frame);return;}
    framePacing.sample(frameSeconds);
    elapsed += dt; windTime.value = elapsed;
    missions.update(dt);battle.update(dt);
    if(battle.enabled&&!battle.alive(character)){truckSpeed=0;velocity.set(0,0,0);keys.clear();}
    if(missions.isExhausted(character)){truckSpeed=0;velocity.set(0,0,0);if(form===2){const floor=expandedWorld.surfaceAt(player.position.x,player.position.z,player.position.y+.7).y-height(player.position.x,player.position.z);altitude=Math.max(floor,altitude-60*dt);}}
    const isBlitz = character === 'blitzwing',classic=isClassic(character);
    const leadBefore=player.position.clone();
    updateEjections(dt);
    updateAssembly(dt);
    if(megaReturning&&megatron.stepSpecial(dt)){megaReturning=false;simpleBlends.megatron=0;updateUI();notice('Megatron has returned to robot mode.');}
    if(pendingGun){if(megatron.specialActive)megatron.stepSpecial(dt);if(!megatron.specialActive)completeGun();}
    else if (landing) {
      const landingAltitude=Math.max(0,landingSupport.y-height(player.position.x,player.position.z));
      altitude=Math.max(landingAltitude,altitude-160*dt);
      if(altitude<=landingAltitude+.001){landing=false;standingSupport=landingSupport;fallVelocity=0;if(isBlitz){blitzwing.begin(targetForm);blitzDesired=targetForm;}if(classic)classicRigs[character].begin(targetForm);updateUI();transformSound();}
    } else if(transforming&&!isBlitz&&!classic){
      const end=targetForm===baseForm(character)?0:1;
      blend=T.MathUtils.clamp(blend+Math.sign(end-blend)*dt/transformDuration(character),0,1);
      if(character==='omega')omegaFlight=T.MathUtils.clamp(omegaFlight+Math.sign((targetForm===2?1:0)-omegaFlight)*dt/1.8,0,1);
      if(targetForm===2)altitude=T.MathUtils.lerp(takeoffStart,Math.max(cruiseHeight(character),takeoffStart+Math.min(45,cruiseHeight(character))),character==='omega'?ease(omegaFlight):end===0?1-ease(blend):ease(blend));
      if(blend===end&&(character!=='omega'||Math.abs(omegaFlight-(targetForm===2?1:0))<.0001))finishTransform();
    }else if(transforming&&targetForm===2)altitude+=(Math.max(cruiseHeight(character),takeoffStart+Math.min(45,cruiseHeight(character)))-altitude)*damp(2,dt);
    const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('ArrowDown'));
    const steer = Number((!combineKey(character)&&keys.has('KeyD')) || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    const boost = (keys.has('ShiftLeft') || keys.has('ShiftRight'))&&!aiming();
    const climb = Number(keys.has('Space')) - Number(keys.has('KeyC'));
    let speed = 0;
    if(form===1&&rail.attached(character)){
      const result=rail.control(character,player,dt,{throttle:forward,brake:keys.has('Space'),boost,enabled:!transforming&&!assembly&&!hangarOpen&&!missions.isOpen()&&!missions.isExhausted(character)&&(!battle.enabled||battle.alive(character))});
      speed=result.speed;truckSpeed=result.signedSpeed;wheelAngle=result.wheelAngle;yaw=result.yaw;velocity.set(0,0,0);
      if(speed>2&&!dragging&&elapsed-lastLook>1.8)orbitYaw+=angleDiff(orbitYaw,yaw+Math.PI)*damp(1.6,dt);
    } else if (!transforming&&!assembly&&!hangarOpen&&!missions.isOpen()&&!missions.isExhausted(character)&&!stationary(character,form)) {
      if (form === 0||form===5) {
        const stride=gait(character),topSpeed=stride?(boost?stride.boostSpeed:stride.walkSpeed):isGiant(character)?(boost?14:9):boost ? 11.5 : 7;
        wanted.set(steer*Math.cos(orbitYaw)-forward*Math.sin(orbitYaw),0,-steer*Math.sin(orbitYaw)-forward*Math.cos(orbitYaw));
        if (wanted.lengthSq()) wanted.normalize().multiplyScalar(topSpeed);
        velocity.lerp(wanted,damp(9,dt)); speed = velocity.length();
        if (speed > .05) yaw += angleDiff(yaw,Math.atan2(velocity.x,velocity.z))*damp(12,dt);
        player.position.addScaledVector(velocity,dt); walkPhase += phaseDistance(character,speed*dt);
      } else if (form === 2) {
        if(isSupersonicSeeker(character)){const cruise=isSeeker(character)?50:JET_CRUISE_SPEED,targetSpeed=forward<0?0:forward>0?(boost?SEEKER_TOP_SPEED:cruise):Math.min(truckSpeed,boost?SEEKER_TOP_SPEED:cruise);truckSpeed=T.MathUtils.clamp(truckSpeed+T.MathUtils.clamp(targetSpeed-truckSpeed,-240*dt,(boost?640:160)*dt),0,SEEKER_TOP_SPEED);}
        else if(jet(character)){const limit=boost?JET_BOOST_SPEED:JET_CRUISE_SPEED,target=forward<0?0:forward>0?limit:Math.min(truckSpeed,limit);truckSpeed=T.MathUtils.clamp(truckSpeed+T.MathUtils.clamp(target-truckSpeed,-140*dt,(boost?180:85)*dt),0,JET_BOOST_SPEED);}
        else{truckSpeed += (forward > 0 ? 19 : forward < 0 ? -30 : -truckSpeed*.035)*dt;truckSpeed = T.MathUtils.clamp(truckSpeed,0,boost ? 78 : 50);}
        yaw -= steer*dt*(isSupersonicSeeker(character)?1.05/(1+truckSpeed/240):1.05);
        altitude = T.MathUtils.clamp(altitude+climb*(boost ? 65 : 42)*dt,1.6,1400);
        const slices=Math.max(1,Math.ceil(truckSpeed*dt/4));for(let slice=0;slice<slices;slice++){player.position.x+=Math.sin(yaw)*truckSpeed*dt/slices;player.position.z+=Math.cos(yaw)*truckSpeed*dt/slices;if(expandedWorld.resolve(player.position,.8,altitude)||layout.clampPosition(player.position)){truckSpeed=0;break;}}
        speed = truckSpeed;
        if (speed > 2 && !aiming() && !dragging && elapsed-lastLook > 1.8) orbitYaw += angleDiff(orbitYaw,yaw+Math.PI)*damp(1.7,dt);
      } else if((form===1||form===6)&&character!=='omega') {
        const fastCar=fastRoadForm(character,form),topSpeed=fastCar?(boost?72:48):decepticon()?(boost?18:12):(boost?40:27);
        if (forward) truckSpeed += forward*(Math.sign(truckSpeed)!==Math.sign(forward) && Math.abs(truckSpeed)>.2 ? (fastCar?64:30) : fastCar?(boost?40:32):decepticon()?10:16)*dt;
        else truckSpeed *= Math.exp(-.62*dt);
        if (keys.has('Space')) truckSpeed = Math.sign(truckSpeed)*Math.max(0,Math.abs(truckSpeed)-(fastCar?84:58)*dt);
        truckSpeed = T.MathUtils.clamp(truckSpeed,fastCar?-16:decepticon()?-7:-9,topSpeed);
        if (Math.abs(truckSpeed)<.035) truckSpeed = 0;
        yaw -= steer*dt*(!fastCar&&decepticon()?1.0:Math.sign(truckSpeed)*Math.min(Math.abs(truckSpeed)/4,1)*(1.35-Math.min(Math.abs(truckSpeed)/(fastCar?110:55),fastCar?.65:.5)));
        player.position.x += Math.sin(yaw)*truckSpeed*dt; player.position.z += Math.cos(yaw)*truckSpeed*dt;
        speed = Math.abs(truckSpeed); wheelAngle += truckSpeed*dt/.5;
        if (speed>2 && !aiming() && !dragging && elapsed-lastLook>1.8) orbitYaw += angleDiff(orbitYaw,yaw+Math.PI)*damp(1.6,dt);
      }
    }
    if(!assembly&&!isCityTitan(character)){
      const padding=character==='omega'?6:isGiant(character)?2.5:form===0?1.8:form===1||form===6?1.3:.8;
      if(expandedWorld.resolve(player.position,padding,altitude)){truckSpeed*=form===2?0:-.15;velocity.multiplyScalar(.2);}
    }
    expandedWorld.resolveShoreline(player.position);
    if(layout.clampPosition(player.position)){truckSpeed=0;velocity.set(0,0,0);if(!noticeTimer)notice('The outer edge of the region. Follow the roads back toward the city or forest.');}
    updatePlayerElevation(dt);
    if(fireQueued&&cannonReady())yaw=orbitYaw+Math.PI;
    if(aiming()&&!weapons?.alternateProfile(character)?.turret){const target=aimPoint();yaw+=angleDiff(yaw,Math.atan2(target.x-player.position.x,target.z-player.position.z))*damp(9,dt);}
    player.rotation.set(form===2&&!transforming ? -climb*.12 : 0,yaw,form===2&&!transforming ? steer*.32 : form===1&&!transforming&&!decepticon() ? steer*Math.min(speed/32,1)*.035 : 0);
    if (isBlitz) {
      if (blitzwing.update(landing ? 0 : dt,walkPhase,!transforming ? speed : 0)) finishTransform();
    }
    updateCompanion(dt,leadBefore,speed);
    if(baseBuilding.hasStructures){
      const actorHeight=id=>{const f=actorForm(id);return f===1||f===6?3:f===2?2:id==='omega'?35.4:models[id].userData.height||((CLASSIC_BY_ID[id]?.scale||1)*6.5);};
      if(baseBuilding.resolve(player.position,form===1||form===6?1.3:1.8,actorHeight(character))){truckSpeed*=form===2?0:-.15;velocity.multiplyScalar(.2);}
      for(const state of followerStates)if(state.root.visible&&state.root.userData.actor){const id=state.root.userData.actor;baseBuilding.resolve(state.root.position,isCityTitan(id)?actorRadius(id):1.1,actorHeight(id));}
    }
    if(pendingRoster&&!transforming&&!assembly&&!storedCassettes.has(pendingRoster)&&!ejectingCassettes.has(pendingRoster)&&ready(pendingRoster)){const id=pendingRoster;pendingRoster=null;selectActor(id);}
    updateCannon(dt);
    trailer.update(dt,models.optimus,player.userData.actor==='optimus'?blend:simpleBlends.optimus,(x,z)=>expandedWorld.surfaceAt(x,z,models.optimus.getWorldPosition(new T.Vector3()).y+1).y);
    syncAim();
    // Restore nearby geometry before mounting guns so detail changes have no blank frame.
    for(const [id,lod]of Object.entries(actorLods))if(lod.proxy.visible){const root=models[id].parent;if(root?.visible&&models[id].visible&&wantsActorDetail(id))lod.restore();}
    weapons.update(dt,[{id:character,moving:speed,phase:walkPhase},...followerStates.filter(s=>s.root.visible&&s.root.userData.actor).map(s=>({id:s.root.userData.actor,moving:s.velocity.length(),phase:s.phase})),...(battle.enabled?[...battle.actors.values()].filter(a=>a.root.visible).map(a=>({id:a.id,moving:a.velocity.length(),phase:a.phase})):[])]);
    updateActorDetail();
    const giantView=assembly&&!assembly.team.camera?(assembly.direction==='combine'?ease(assembly.time):1-ease(assembly.time)):isCombined(character)&&character!=='reflector'?1:0;
    const tapeView=character in cassetteRigs;const robotFocus=character==='omega'?7*omegaScale:character==='ravage'?1:character==='laserbeak'?.8:character==='rumble'||character==='frenzy'?1.8:character==='bumblebee'||character==='brawn'?2.35:character in botRigs?2.9:3.2;
    const regularHeight=isBlitz ? [3.2,1.1,.75][transforming ? targetForm : form] : T.MathUtils.lerp(robotFocus,tapeView?.2:character==='omega'?3.3*omegaScale:character==='bumblebee'||character==='brawn'?.8:1.35,ease(blend));
    const classicScale=CLASSIC_BY_ID[character]?.scale||1,classicFocus=form===0?3.1:form===2?.85:form===5?2.0:form===3?.35:1.25,titanFocus=isCityTitan(character)?models[character].userData.focus:null;
    const truckFraming=character==='optimus'?T.MathUtils.smoothstep(blend,.72,1):0;
    const heightTarget=T.MathUtils.lerp(T.MathUtils.lerp(titanFocus?titanFocus.y:classic?classicScale*classicFocus:character==='reflector'?1:regularHeight,7.3,giantView),3.6,truckFraming);
    visualHeight += (heightTarget-visualHeight)*damp(3,dt);
    camTarget.set(player.position.x,player.position.y+visualHeight,player.position.z);camTarget.x+=Math.sin(yaw)*3.5*truckFraming;camTarget.z+=Math.cos(yaw)*3.5*truckFraming;if(titanFocus)camTarget.add(new T.Vector3(titanFocus.x,0,titanFocus.z).applyAxisAngle(new T.Vector3(0,1,0),yaw));smoothTarget.lerp(camTarget,damp(10,dt));
    const cameraDistance = T.MathUtils.lerp(classic?distance*Math.max(.65,classicScale)*(form===3?.48:1):character==='reflector'?8:(tapeView?T.MathUtils.lerp(distance,4.2,ease(blend)):distance*(character==='omega'?1.95*omegaScale:character==='bumblebee'||character==='brawn'?.85:1))+(form===2 ? 3+speed*.045 : form===1||form===6 ? speed*.09 : 0),distance*1.85,giantView)+truckFraming*8;
    desiredCamera.set(smoothTarget.x+Math.sin(orbitYaw)*Math.cos(orbitPitch)*cameraDistance,smoothTarget.y+Math.sin(orbitPitch)*cameraDistance,smoothTarget.z+Math.cos(orbitYaw)*Math.cos(orbitPitch)*cameraDistance);
    desiredCamera.y = Math.max(desiredCamera.y,player.position.y+8.5*truckFraming,height(desiredCamera.x,desiredCamera.z)+1.2);
    camera.position.lerp(desiredCamera,firstFrame ? 1 : damp(10,dt)); camera.lookAt(smoothTarget);
    camera.updateMatrixWorld();positionReticle();
    const region=layout.regionAt(player.position.x,player.position.z),day=dayNight.update(dt,{player,camera,titanHeight:titanFocus?models[character].userData.height:0,region});
    expandedWorld.update(dt,elapsed,player.position,actorRadius(character),day.night,followerStates.filter(s=>s.root.visible&&s.root.userData.actor).map(s=>({position:s.root.position,radius:actorRadius(s.root.userData.actor)})));
    updateRailUI();
    vehicleLights.update({playerId:character,camera,night:day.night,actors:[{id:character},...followerStates.filter(s=>s.root.visible&&s.root.userData.actor).map(s=>({id:s.root.userData.actor})),...(battle.enabled?[...battle.actors.keys()].map(id=>({id})):[])]});$('vehicle-light-status').hidden=!vehicleLights.isOn(character);hudText('vehicle-light-status',vehicleLights.isIlluminating(character)?'HEADLIGHTS · ON':'HEADLIGHTS · AUTO');minds.updateUI({playerId:character,time:elapsed,states:followerStates,playerPosition:player.position});
    hudText('world-location',region);hudText('world-time',day.time);hudText('world-phase',day.label);
    const mapX=12+(player.position.x-layout.bounds.minX)/(layout.bounds.maxX-layout.bounds.minX)*176,mapY=12+(player.position.z-layout.bounds.minZ)/(layout.bounds.maxZ-layout.bounds.minZ)*96;
    $('world-player').setAttribute('cx',mapX.toFixed(2));$('world-player').setAttribute('cy',mapY.toFixed(2));
    uiTimer += dt;
    if(uiTimer>.09){$('mach-readout').hidden=!(isSupersonicSeeker(character)&&form===2);hudText('mach-readout','MACH '+(speed/SEEKER_MACH_ONE).toFixed(2));hudText('speed',Math.round(speed*3.6));hudText('altitude-value',Math.round(altitude));$('speed-fill').style.width=`${Math.min(100,speed/(fastRoadForm(character,form)?72:form===2?(isSupersonicSeeker(character)?SEEKER_TOP_SPEED:jet(character)?JET_BOOST_SPEED:78):form===1||form===6?(decepticon()?18:40):11.5)*100)}%`;hudText('heading',['N','NE','E','SE','S','SW','W','NW'][((Math.round(yaw/(Math.PI/4))%8)+8)%8]);if(character==='omega')updateCannonUI();uiTimer=0;}
    if(noticeTimer>0){noticeTimer-=dt;if(noticeTimer<=0){noticeTimer=0;$('notice').classList.remove('visible');}}
    welcomeTimer += dt;if(welcomeTimer>10)$('welcome').classList.add('hidden');
    missions.updateWorldBars(camera);baseBuilding.update(dt,camera);
    renderer.render(scene,camera);if(firstFrame){firstFrame=false;$('loading').classList.add('done');}requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
