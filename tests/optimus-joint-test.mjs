import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import { dispatchWindow, frames, getElement, getScene, key } from './startup.mjs';

function tap(code) {
  key(code);
  key(code, false);
}

function chord(number, letter) {
  key(number);
  tap(letter);
  key(number, false);
}

const game = getScene();
const player = game.getObjectByName('Player');
const liveOptimus = game.userData.transformerModels.optimus;

// Enter from the roster menu while the playable model is in truck form.
tap('KeyT');
frames(100);
assert.equal(getElement('mode-label').textContent, 'TRUCK MODE');
const playerPosition = player.position.clone();
const livePose = liveOptimus.children.map(part => part.matrix.clone());
tap('KeyM');
getElement('open-joint-test').events.get('click')();
frames(2);

const lab = getScene();
const model = lab.getObjectByName('Optimus Prime · test rig');
assert.notEqual(lab, game);
assert(model, 'test room contains the existing Optimus robot');
assert.equal(getElement('joint-test').hidden, false);
assert.equal(getElement('roster-modes').hidden, true);
assert.equal(getElement('game').classList.contains('joint-test-open'), true);

const liveGeometries = new Set();
liveOptimus.traverse(part => {
  if (part.isMesh) liveGeometries.add(part.geometry);
});
model.traverse(part => {
  assert(!part.userData.weapon, 'no weapons or muzzle effects enter the room');
  if (part.isMesh) assert(liveGeometries.has(part.geometry), 'the test rig reuses playable meshes');
});
assert(new T.Box3().setFromObject(model).max.y > 6.7, 'test figure has the robot pose even from truck mode');
assert.equal(model.getObjectByName('Left wrist').parent.name, 'Left elbow');
assert.equal(model.getObjectByName('Right ankle').parent.name, 'Right knee');

const cases = [
  ['Digit1', null, 'Left finger 1'],
  ['Digit2', null, 'Left finger 2'],
  ['Digit3', null, 'Left finger 3'],
  ['Digit4', null, 'Right finger 1'],
  ['Digit5', null, 'Right finger 2'],
  ['Digit6', null, 'Right finger 3'],
  ['Digit1', 'KeyE', 'Left elbow'],
  ['Digit2', 'KeyE', 'Right elbow'],
  ['Digit1', 'KeyS', 'Left shoulder'],
  ['Digit2', 'KeyS', 'Right shoulder'],
  ['Digit1', 'KeyW', 'Left wrist'],
  ['Digit2', 'KeyW', 'Right wrist'],
  ['Digit1', 'KeyH', 'Left hip'],
  ['Digit2', 'KeyH', 'Right hip'],
  ['Digit3', 'KeyN', 'Left knee'],
  ['Digit4', 'KeyN', 'Right knee'],
  ['Digit1', 'KeyA', 'Left ankle'],
  ['Digit2', 'KeyA', 'Right ankle'],
];
const neck = model.getObjectByName('Neck');
const rest = new Map([
  ...cases.map(([, , name]) => {
    const part = model.getObjectByName(name);
    assert(part, name + ' pivot exists');
    return [part, part.quaternion.clone()];
  }),
  [neck, neck.quaternion.clone()],
]);

// The close view enlarges the hands, and a held number waits for a letter.
const firstFinger = model.getObjectByName('Left finger 1');
const fingertip = firstFinger.children.find(child => child.isGroup);
const camera = lab.userData.testCamera;
const shoulder = model.getObjectByName('Right shoulder');
const bodyScale = shoulder.getWorldPosition(new T.Vector3()).project(camera).x;
getElement('joint-test-hands-view').events.get('click')();
frames(1);
assert(shoulder.getWorldPosition(new T.Vector3()).project(camera).x > bodyScale);
const openTip = fingertip.getWorldPosition(new T.Vector3()).project(camera);
key('Digit1');
frames(5);
assert.equal(firstFinger.rotation.x, 0);
key('Digit1', false);
frames(5);
const earlyCurl = firstFinger.rotation.x;
frames(16);
assert(earlyCurl > 0 && earlyCurl < firstFinger.rotation.x && firstFinger.rotation.x < 1.14);
assert(fingertip.getWorldPosition(new T.Vector3()).project(camera).distanceTo(openTip) > .012);
frames(65);
assert.equal(firstFinger.rotation.x, 0);
getElement('joint-test-body-view').events.get('click')();

for (const [number, letter, label] of cases) {
  if (letter) chord(number, letter);
  else tap(number);
  frames(21);
  assert.equal(getElement('joint-test-current').textContent, label);
  for (const [part, neutral] of rest) {
    const angle = part.quaternion.angleTo(neutral);
    if (part.name === label) assert(angle > .1, label + ' moves');
    else assert(angle < 1e-7, part.name + ' does not rotate with ' + label);
  }
  frames(64);
  assert.equal(getElement('joint-test-status').textContent, 'At rest');
}

tap('KeyN');
frames(34);
assert(neck.rotation.y > .35, 'neck looks right first');
frames(49);
assert(neck.rotation.y < -.35, 'neck looks left next');
frames(50);
assert.equal(neck.rotation.y, 0, 'neck returns to center');
chord('Digit1', 'KeyN');
frames(20);
assert.equal(neck.rotation.y, 0, 'an invalid number combination does not activate the neck');
assert.equal(firstFinger.rotation.x, 0, 'an invalid number combination does not activate a finger');
key('Numpad2');
dispatchWindow('blur');
key('Numpad2', false);
frames(20);
assert.equal(getElement('joint-test-status').textContent, 'At rest', 'a lost focus clears pending number keys');
key('KeyW');
tap('KeyT');
frames(30);
key('KeyW', false);
assert.deepEqual(model.position.toArray(), [0, 0, 0], 'test figure stays in place');
assert(player.position.equals(playerPosition), 'the paused gameplay position is preserved');
for (const [index, part] of liveOptimus.children.entries()) {
  assert(part.matrix.equals(livePose[index]), 'test motions never alter the original truck pose');
}

tap('Escape');
assert.equal(getElement('joint-test').hidden, true);
assert.equal(getElement('roster-modes').hidden, false);
getElement('resume-roster-mode').events.get('click')();
frames(2);
assert.equal(getScene(), game);
assert.equal(getElement('mode-label').textContent, 'TRUCK MODE');

console.log('PASS: all 19 joint tests, smooth finger and neck motion, input isolation, exact model reuse, and return to the paused game.');
