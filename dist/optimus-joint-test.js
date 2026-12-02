// The workshop reuses the playable model's meshes and robot rest pose.
// Only these copies sit on the test pivots. The live Optimus stays in the game.
function buildTestRig(T, parts, hands) {
  const model = new T.Group();
  model.name = 'Optimus Prime · test rig';
  const body = { node: model, pivot: new T.Vector3() };
  const actions = new Map();
  const attachments = new Map();

  function joint(name, position, parent = body) {
    const node = new T.Group();
    const pivot = new T.Vector3(...position);
    node.name = name;
    node.position.copy(pivot).sub(parent.pivot);
    parent.node.add(node);
    return { node, pivot };
  }

  function copyPart(mesh, position, rotation, scale, parent) {
    const copy = mesh.clone(true);
    copy.traverse(object => {
      object.visible = true;
      object.castShadow = false;
      object.receiveShadow = false;
    });
    copy.position.copy(position).sub(parent.pivot);
    copy.quaternion.copy(rotation);
    copy.scale.copy(scale);
    parent.node.add(copy);
    return copy;
  }

  function bind(key, label, move, angle) {
    actions.set(key, {
      label,
      move,
      poses: [[0, 0], [.38, angle], [.84, 0]],
    });
  }

  const neck = joint('Neck', [0, 5.63, 0]);
  attachments.set('neck', neck);
  actions.set('N', {
    label: 'Neck',
    move: angle => { neck.node.rotation.y = angle; },
    poses: [[0, 0], [.48, .66], [1.17, -.66], [1.68, 0]],
  });

  for (const side of [-1, 1]) {
    const left = side < 0;
    const sideName = left ? 'left' : 'right';
    const label = left ? 'Left' : 'Right';
    const number = left ? 1 : 2;
    const arm = sideName + 'Arm';
    const leg = sideName + 'Leg';
    const shoulder = joint(label + ' shoulder', [side * 1.65, 5.12, 0]);
    const elbow = joint(label + ' elbow', [side * 1.68, 4.24, 0], shoulder);
    const wrist = joint(label + ' wrist', [side * 1.7, 3.24, .10], elbow);
    const hip = joint(label + ' hip', [side * .61, 3, 0]);
    const knee = joint(label + ' knee', [side * .61, 1.99, .03], hip);
    const ankle = joint(label + ' ankle', [side * .61, .48, -.03], knee);

    attachments.set(arm, shoulder);
    attachments.set(arm + 'Elbow', elbow);
    attachments.set(arm + 'Wrist', wrist);
    attachments.set(leg, hip);
    attachments.set(leg + 'Knee', knee);
    attachments.set(leg + 'Ankle', ankle);

    bind(number + '+E', elbow.node.name, angle => { elbow.node.rotation.x = angle; }, -.96);
    bind(number + '+S', shoulder.node.name, angle => { shoulder.node.rotation.z = angle; }, side * .58);
    bind(number + '+W', wrist.node.name, angle => { wrist.node.rotation.z = angle; }, side * .48);
    bind(number + '+H', hip.node.name, angle => { hip.node.rotation.z = angle; }, side * .35);
    bind((left ? 3 : 4) + '+N', knee.node.name, angle => { knee.node.rotation.x = angle; }, .78);
    bind(number + '+A', ankle.node.name, angle => { ankle.node.rotation.x = angle; }, -.42);

    // The first wrist part on either arm is its glove. Seat the same fingers
    // from the playable model on that glove in their open, unarmed pose.
    const glove = parts.find(part => part.limb === arm && part.joint === 'Wrist');
    const hand = hands.find(candidate => candidate.side === side);
    const fingers = copyPart(hand.group, glove.r, glove.rq, glove.rs, wrist);
    for (const [index, knuckle] of fingers.children.entries()) {
      const tip = knuckle.children.find(child => child.isGroup);
      knuckle.rotation.x = 0;
      tip.rotation.x = 0;
      if (index >= 3) continue;
      const fingerNumber = index + 1;
      knuckle.name = label + ' finger ' + fingerNumber;
      bind(String(fingerNumber + (left ? 0 : 3)), knuckle.name, angle => {
        knuckle.rotation.x = angle;
        tip.rotation.x = angle * .8;
      }, 1.14);
    }
  }

  for (const part of parts) {
    const attachment = part.joint === 'neck'
      ? 'neck'
      : (part.limb || '') + (part.joint || '');
    copyPart(part.mesh, part.r, part.rq, part.rs, attachments.get(attachment) || body);
  }

  return { model, actions };
}

export function createOptimusJointTest(T, { parts, hands, document, onExit }) {
  const room = document.getElementById('joint-test');
  const stage = document.getElementById('joint-test-viewport');
  const exit = document.getElementById('joint-test-exit');
  const bodyView = document.getElementById('joint-test-body-view');
  const handsView = document.getElementById('joint-test-hands-view');
  const status = document.getElementById('joint-test-status');
  const current = document.getElementById('joint-test-current');
  const scene = new T.Scene();
  scene.name = 'Optimus joint test';
  scene.background = new T.Color('#080a0e');
  const camera = new T.PerspectiveCamera(38, 1, .05, 100);
  const rig = buildTestRig(T, parts, hands);
  scene.add(rig.model, new T.HemisphereLight('#e4f4ff', '#3c465c', 1.05));
  const key = new T.DirectionalLight('#fff2df', 3.3);
  key.position.set(4, 8, 6);
  const fill = new T.DirectionalLight('#a7cdff', 1.8);
  fill.position.set(-5, 4, 3);
  const rim = new T.DirectionalLight('#79a4f7', 2.6);
  rim.position.set(1, 5, -5);
  scene.add(key, fill, rim);

  const platform = new T.Mesh(
    new T.CylinderGeometry(3.1, 3.1, .12, 64),
    new T.MeshStandardMaterial({ color: '#161c25', roughness: .78 }),
  );
  platform.position.y = -.06;
  scene.add(platform);
  const platformRing = new T.Mesh(
    new T.RingGeometry(2.91, 2.94, 64),
    new T.MeshBasicMaterial({ color: '#354653' }),
  );
  platformRing.rotation.x = -Math.PI / 2;
  platformRing.position.y = .002;
  scene.add(platformRing);

  const heldNumbers = new Map();
  const pending = [];
  const letterKeys = new Set(['KeyE', 'KeyS', 'KeyW', 'KeyN', 'KeyH', 'KeyA']);
  let active = false;
  let view = 'body';
  let width = 1;
  let height = 1;
  let playback = null;

  function frameCamera() {
    const bounds = stage.getBoundingClientRect?.();
    const visibleWidth = bounds?.width || width * .7;
    const visibleHeight = bounds?.height || height * .72;
    const centerX = (bounds?.left || 0) + visibleWidth / 2;
    const centerY = (bounds?.top ?? height * .14) + visibleHeight / 2;
    const handsOnly = view === 'hands';
    const targetHeight = handsOnly ? 2.99 : 3.42;
    const yaw = handsOnly ? .04 : .34;
    const pitch = handsOnly ? .025 : .08;
    const span = Math.max(
      (handsOnly ? 4.55 : 5.15) / visibleWidth,
      (handsOnly ? 1.52 : 7.35) / visibleHeight,
    );
    const distance = span * height / (2 * Math.tan(camera.fov * Math.PI / 360)) + .7;
    camera.setViewOffset(width, height, width / 2 - centerX, height / 2 - centerY, width, height);
    camera.position.set(
      Math.sin(yaw) * distance,
      targetHeight + Math.sin(pitch) * distance,
      Math.cos(yaw) * distance,
    );
    camera.lookAt(0, targetHeight, 0);
  }

  function setView(next) {
    view = next;
    bodyView.setAttribute('aria-pressed', String(view === 'body'));
    handsView.setAttribute('aria-pressed', String(view === 'hands'));
    if (active) frameCamera();
  }

  function startNext() {
    const input = pending.shift();
    if (!input) return;
    const action = rig.actions.get(input);
    playback = { action, elapsed: 0 };
    current.textContent = action.label;
    status.textContent = input.replace('+', ' + ') + ' · Moving';
    status.dataset.moving = 'true';
  }

  function queue(input) {
    pending.push(input);
    if (!playback) startNext();
  }

  function releaseInput() {
    heldNumbers.clear();
  }

  function setActive(open) {
    active = open;
    room.hidden = !open;
    releaseInput();
    pending.length = 0;
    if (playback) playback.action.move(0);
    playback = null;
    current.textContent = 'Choose a joint';
    status.textContent = 'Ready';
    status.dataset.moving = 'false';
    if (open) {
      setView('body');
      exit.focus({ preventScroll: true });
    }
  }

  function keyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Escape') {
      event.preventDefault();
      if (!event.repeat) onExit();
      return;
    }

    const digit = /^(?:Digit|Numpad)([1-6])$/.exec(event.code);
    if (digit) {
      event.preventDefault();
      if (!event.repeat && !heldNumbers.has(event.code)) {
        heldNumbers.set(event.code, { number: digit[1], used: false });
      }
      return;
    }

    if (!letterKeys.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;

    const letter = event.code.slice(-1);
    const numbers = [...heldNumbers.values()];
    if (numbers.length === 0) {
      if (letter === 'N') queue(letter);
      return;
    }
    const match = numbers.reverse().find(held => rig.actions.has(held.number + '+' + letter));
    for (const held of numbers) held.used = true;
    if (match) queue(match.number + '+' + letter);
  }

  function keyUp(event) {
    const held = heldNumbers.get(event.code);
    if (!held) return;
    event.preventDefault();
    heldNumbers.delete(event.code);
    if (!held.used && !event.ctrlKey && !event.metaKey && !event.altKey) queue(held.number);
  }

  function render(renderer, dt) {
    if (playback) {
      const { action } = playback;
      playback.elapsed += dt;
      const poses = action.poses;
      const end = poses.findIndex(([time]) => time > playback.elapsed);
      if (end < 0) {
        action.move(0);
        playback = null;
        status.textContent = 'At rest';
        status.dataset.moving = 'false';
        startNext();
      } else {
        const [startTime, startAngle] = poses[end - 1];
        const [endTime, endAngle] = poses[end];
        const t = (playback.elapsed - startTime) / (endTime - startTime);
        action.move(T.MathUtils.lerp(startAngle, endAngle, t * t * (3 - 2 * t)));
      }
    }

    const exposure = renderer.toneMappingExposure;
    renderer.toneMappingExposure = 1.18;
    try {
      renderer.render(scene, camera);
    } finally {
      renderer.toneMappingExposure = exposure;
    }
  }

  exit.addEventListener('click', onExit);
  bodyView.addEventListener('click', () => setView('body'));
  handsView.addEventListener('click', () => setView('hands'));

  return {
    get active() { return active; },
    setActive,
    keyDown,
    keyUp,
    releaseInput,
    render,
    resize(nextWidth, nextHeight) {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      if (active) frameCamera();
    },
  };
}
