import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbad5e2);
scene.fog = new THREE.Fog(0xbad5e2, 68, 125);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 250);
camera.position.set(52, 58, 68);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 2, 0);

const hemi = new THREE.HemisphereLight(0xdaf2ff, 0x657248, 2.1);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffefcf, 3.4);
sun.position.set(-32, 48, 26);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = sun.shadow.camera.bottom = -55;
sun.shadow.camera.right = sun.shadow.camera.top = 55;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 130;
scene.add(sun);

const M = {};
function mat(name, color, roughness = 1, extra = {}) {
  M[name] = new THREE.MeshStandardMaterial({ color, roughness, ...extra });
}

mat('grass', 0x66864d);
mat('grassDark', 0x4d753e);
mat('road', 0x555b5d, 0.95);
mat('concrete', 0xc9c4b4, 0.88);
mat('brick', 0xa3684a, 0.86);
mat('roof', 0x30383a, 0.86);
mat('glass', 0x86b6c4, 0.25, { transparent: true, opacity: 0.72, metalness: 0.08 });
mat('wood', 0x80684f, 0.9);
mat('water', 0x65a2a6, 0.28, { transparent: true, opacity: 0.88, metalness: 0.15 });
mat('track', 0xb56845, 0.95);
mat('white', 0xf2efe5, 0.75);
mat('blue', 0x397b91, 0.7);

function mesh(geometry, material, position = [0, 0, 0], parent = scene) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function box(w, h, d, material, position, parent) {
  return mesh(new THREE.BoxGeometry(w, h, d), material, position, parent);
}

function cylinder(rt, rb, h, segments, material, position, parent) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, segments), material, position, parent);
}

const cutawayRoofs = [];

box(92, 0.8, 70, M.grass, [0, -0.45, 0]);

const lakeShape = new THREE.Shape();
lakeShape.moveTo(-46, -36);
lakeShape.lineTo(-46, 34);
lakeShape.lineTo(-28, 34);
lakeShape.bezierCurveTo(-22, 21, -33, 12, -25, -2);
lakeShape.bezierCurveTo(-19, -15, -29, -27, -22, -36);
lakeShape.closePath();
const lakeGeometry = new THREE.ShapeGeometry(lakeShape);
lakeGeometry.rotateX(-Math.PI / 2);
mesh(lakeGeometry, M.water, [0, 0.02, 0]);

for (let i = 0; i < 26; i++) {
  const x = -46 + i * 3.7;
  const h = 3 + (i * 17 % 9) * 0.45;
  mesh(new THREE.ConeGeometry(4.2, h, 7), i % 3 ? M.grass : M.grassDark, [x, h / 2 - 0.2, -34]);
}

box(92, 0.55, 2.2, M.road, [0, 0.1, -39]);
box(92, 0.12, 0.18, M.white, [0, 0.42, -38.2]);
box(3.2, 0.09, 56, M.road, [16, 0.02, 0]);
box(48, 0.09, 3, M.road, [0, 0.03, 14]);
box(42, 0.09, 2.2, M.road, [-4, 0.03, -16]);
for (let z = -30; z < 14; z += 6) box(0.12, 0.02, 2.8, M.white, [16, 0.09, z]);

function building(x, z, w, d, h, style = 'concrete', levels = 3) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  const facade = style === 'brick' ? M.brick : M.concrete;
  const wallThickness = 0.36;
  box(w, h, wallThickness, facade, [0, h / 2, -d / 2], group);
  box(w, h, wallThickness, facade, [0, h / 2, d / 2], group);
  box(wallThickness, h, d - wallThickness * 2, facade, [-w / 2, h / 2, 0], group);
  box(wallThickness, h, d - wallThickness * 2, facade, [w / 2, h / 2, 0], group);
  const storyHeight = h / levels;
  for (let level = 0; level < levels; level++) {
    box(w - wallThickness * 2, 0.18, d - wallThickness * 2, M.concrete,
      [0, 0.18 + level * storyHeight, 0], group);
  }
  const roof = box(w + 0.8, 0.22, d + 0.8, M.roof, [0, h + 0.11, 0], group);
  cutawayRoofs.push(roof);
  const cols = Math.max(2, Math.floor(w / 3));
  for (let level = 0; level < levels; level++) {
    for (let col = 0; col < cols; col++) {
      box(
        1.25, 1.15, 0.12, M.glass,
        [-w / 2 + 2 + col * (w - 4) / (cols - 1 || 1), 0.85 + level * storyHeight, d / 2 + 0.07],
        group
      );
    }
  }
  box(w * 0.34, 0.18, 0.65, M.concrete, [0, 0.12, d / 2 + 0.42], group);
}

building(-1, -3, 18, 8, 9, 'concrete', 3);
building(-1, -18, 24, 7, 7, 'brick', 2);
building(-22, -5, 12, 7, 8, 'concrete', 3);
building(10, -6, 10, 13, 10, 'brick', 4);
cylinder(4.2, 4.2, 1.1, 32, M.concrete, [-1, 4.8, 2.2]);
mesh(new THREE.SphereGeometry(4.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.roof, [-1, 5.35, 2.2]);

cylinder(7, 7, 1.1, 32, M.concrete, [20, 0.55, -16]);
mesh(new THREE.SphereGeometry(7, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.brick, [20, 1.1, -16]);
cylinder(0.9, 0.9, 3.1, 16, M.roof, [20, 5.1, -16]);
mesh(new THREE.SphereGeometry(1.1, 16, 8), M.roof, [20, 7, -16]);

box(17, 0.08, 11, M.grassDark, [-20, 0.08, 14]);
const track = new THREE.Shape();
track.absarc(0, 0, 10, 0, Math.PI * 2, false);
const hole = new THREE.Path();
hole.absarc(0, 0, 7.2, 0, Math.PI * 2, true);
track.holes.push(hole);
const trackGeometry = new THREE.ShapeGeometry(track);
trackGeometry.rotateX(-Math.PI / 2);
mesh(trackGeometry, M.track, [-20, 0.12, 14]);
box(14, 0.03, 7.8, M.grass, [-20, 0.16, 14]);

for (let i = 0; i < 8; i++) box(0.08, 0.025, 14.2, M.white, [-29 + i * 2.1, 0.17, 14]);
for (let i = 0; i < 2; i++) {
  box(7.2, 0.12, 10.5, M.blue, [31 + i * 9, 0.06, -22]);
  box(0.08, 0.06, 10.5, M.white, [31 + i * 9, 0.16, -22]);
  box(7.2, 0.06, 0.08, M.white, [31 + i * 9, 0.16, -22]);
  box(7.2, 0.06, 0.08, M.white, [31 + i * 9, 0.16, -16.8]);
}

for (let r = 0; r < 3; r++) {
  for (let c = 0; c < 4; c++) building(23 + c * 6, 2 + r * 7, 4.6, 5.2, 5.5, 'brick', 2);
}
for (let r = 0; r < 3; r++) {
  for (let c = 0; c < 4; c++) building(-34 + c * 5.2, 20 + r * 5.2, 4.2, 4.2, 3.6, 'concrete', 1);
}
for (let i = 0; i < 18; i++) {
  const x = 43 + (i % 3) * 3.8;
  const z = -28 + Math.floor(i / 3) * 10;
  const h = 5 + (i * 7 % 9);
  box(3.2, h, 3.2, M.concrete, [x, h / 2, z]);
}

box(8, 0.7, 5, M.concrete, [-39, 0.2, -11]);
box(5.5, 2.8, 3.8, M.wood, [-39, 1.8, -11]);
box(1.5, 3.4, 1.5, M.wood, [-36.5, 2, -11]);
box(1.5, 3.4, 1.5, M.wood, [-41.5, 2, -11]);
box(5.8, 0.3, 0.3, M.roof, [-39, 3.2, -11]);
box(4.5, 0.65, 3.2, M.concrete, [-34, 0.2, -29]);
cylinder(1.8, 2.2, 3.2, 12, M.brick, [-34, 1.65, -29]);
mesh(new THREE.ConeGeometry(2.1, 2.2, 12), M.roof, [-34, 4.4, -29]);

for (let i = 0; i < 24; i++) {
  cylinder(0.28, 0.28, 0.04, 12, M.grassDark,
    [-43 + (i * 13 % 16), 0.12, -31 + (i * 29 % 58)]);
}
for (const [x, z] of [[-31, -8], [-35, 7], [-28, 22]]) {
  cylinder(0.8, 0.65, 0.18, 16, M.wood, [x, 0.42, z]);
  box(1.7, 0.08, 0.08, M.wood, [x, 0.52, z]);
}

function tree(x, z, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  cylinder(0.18 * scale, 0.28 * scale, 2.4 * scale, 8, M.wood, [0, 1.2 * scale, 0], group);
  for (let i = 0; i < 7; i++) {
    mesh(
      new THREE.IcosahedronGeometry((0.9 + (i % 3) * 0.18) * scale, 1),
      i % 2 ? M.grass : M.grassDark,
      [Math.cos(i * 2.1) * 1.1 * scale, 2.3 * scale + (i % 2) * 0.45 * scale, Math.sin(i * 2.1) * 1.1 * scale],
      group
    );
  }
}

for (let i = 0; i < 42; i++) {
  const x = -44 + (i * 11 % 88);
  const z = -35 + (i * 17 % 61);
  if (x < -22 || z < -32 || z > 30) tree(x, z, 0.7 + (i % 4) * 0.12);
}

const landmarks = [
  { name: 'Main Building', pos: [-1, 10, -3], color: '#69d4e8', text: 'The historic central academic building and campus orientation point.' },
  { name: 'Convocation Hall', pos: [20, 9, -16], color: '#e8c66c', text: 'A domed auditorium used for convocations and major ceremonies.' },
  { name: 'Central Library', pos: [10, 11, -6], color: '#64cda6', text: 'The central academic library beside the campus spine.' },
  { name: 'Powai Lake', pos: [-34, 2, -2], color: '#62aef3', text: 'The western shoreline, wooded banks and boat access.' },
  { name: 'Hostels', pos: [34, 8, 9], color: '#aa91ef', text: 'Student residential blocks rising toward the northeast hillside.' },
  { name: 'Boat House', pos: [-39, 6, -11], color: '#ff8b73', text: 'Lakeside recreation and rowing facilities on the western peninsula.' }
];

const visited = new Set();
const waypoints = [];

for (const data of landmarks) {
  const group = new THREE.Group();
  group.position.set(...data.pos);
  scene.add(group);

  const ring = cylinder(0.65, 0.65, 0.12, 24, new THREE.MeshBasicMaterial({ color: data.color }), [0, 0, 0], group);
  ring.rotation.x = Math.PI / 2;
  cylinder(0.07, 0.07, 1.5, 10, new THREE.MeshBasicMaterial({ color: data.color }), [0, -0.8, 0], group);
  group.add(new THREE.PointLight(data.color, 1.5, 9));

  const element = document.createElement('button');
  element.className = 'waypoint';
  element.textContent = String(waypoints.length + 1);
  element.style.setProperty('--pin', data.color);
  element.title = data.name;
  element.addEventListener('click', () => openLandmark(data));
  document.querySelector('#waypoints').append(element);
  waypoints.push({ data, group, element });
}

const player = new THREE.Group();
player.position.set(16, 0.05, 26);
scene.add(player);

const skin = new THREE.MeshStandardMaterial({ color: 0xd5a276, roughness: 0.8 });
const shirt = new THREE.MeshStandardMaterial({ color: 0x2f84a0, roughness: 0.8 });
const pants = new THREE.MeshStandardMaterial({ color: 0x303944, roughness: 0.88 });

function playerBox(w, h, d, material, x, y, z) {
  const object = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  object.position.set(x, y, z);
  object.castShadow = true;
  player.add(object);
}

playerBox(0.75, 1.05, 0.38, shirt, 0, 1.55, 0);
playerBox(0.32, 0.95, 0.32, pants, -0.22, 0.48, 0);
playerBox(0.32, 0.95, 0.32, pants, 0.22, 0.48, 0);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), skin);
head.position.set(0, 2.25, 0);
head.castShadow = true;
player.add(head);
playerBox(0.62, 0.75, 0.18,
  new THREE.MeshStandardMaterial({ color: 0x20272b, roughness: 0.9 }),
  0, 1.55, -0.28);

const modeViews = [
  [52, 58, 68],
  [16, 5, 35],
  [-10, 38, 40],
  [-1, 19, 18]
];
const modeTargets = [
  [0, 2, 0],
  [16, 2, 20],
  [0, 0, 0],
  [-1, 3, -3]
];

let mode = 0;
let transition = null;

function setMode(next) {
  mode = (next + 4) % 4;
  for (const roof of cutawayRoofs) roof.visible = mode !== 3;
  document.querySelectorAll('.mode-tab').forEach((button, index) => {
    button.classList.toggle('active', index === mode);
  });
  transition = {
    fromPosition: camera.position.clone(),
    toPosition: new THREE.Vector3(...modeViews[mode]),
    fromTarget: controls.target.clone(),
    toTarget: new THREE.Vector3(...modeTargets[mode]),
    started: performance.now(),
    duration: 900
  };
}

document.querySelectorAll('.mode-tab').forEach((button) => {
  button.addEventListener('click', () => setMode(Number(button.dataset.mode)));
});

const card = document.querySelector('#landmarkCard');
function openLandmark(data) {
  document.querySelector('#landmarkName').textContent = data.name;
  document.querySelector('#landmarkText').textContent = data.text;
  card.hidden = false;
  if (!visited.has(data.name)) {
    visited.add(data.name);
    document.querySelector('#questCount').textContent = String(Math.min(visited.size, 5));
  }
}
document.querySelector('#closeCard').addEventListener('click', () => {
  card.hidden = true;
});

const keys = {};
let verticalVelocity = 0;
window.addEventListener('keydown', (event) => {
  keys[event.code] = true;
  if (event.key.toLowerCase() === 'v') setMode(mode + 1);
  if (event.key.toLowerCase() === 'm') {
    document.querySelector('#miniPanel').classList.toggle('collapsed');
  }
  if (event.code === 'Space' && player.position.y <= 0.06) {
    event.preventDefault();
    verticalVelocity = 7;
  }
});
window.addEventListener('keyup', (event) => {
  keys[event.code] = false;
});

document.querySelector('#collapseMap').addEventListener('click', () => {
  document.querySelector('#miniPanel').classList.toggle('collapsed');
});

document.querySelector('#timeSlider').addEventListener('input', (event) => {
  const h = Number(event.target.value);
  const hh = Math.floor(h);
  const mm = h % 1 ? 30 : 0;
  document.querySelector('#timeText').textContent =
    `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const t = (h - 6) / 14;
  sun.intensity = 1.1 + Math.sin(t * Math.PI) * 2.4;
  sun.position.set(-32 + Math.cos(t * Math.PI) * 38, 10 + Math.sin(t * Math.PI) * 45, 26);
  scene.background.setHSL(0.58, 0.38, 0.57 + Math.sin(t * Math.PI) * 0.12);
  scene.fog.color.copy(scene.background);
  hemi.intensity = 1.3 + Math.sin(t * Math.PI) * 0.9;
  document.querySelector('#weatherText').textContent =
    h < 8 || h > 18 ? 'Golden Hour' : 'Clear Afternoon';
});

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}
window.addEventListener('resize', resize);

function drawMiniMap() {
  const canvasMap = document.querySelector('#miniMap');
  const ctx = canvasMap.getContext('2d');
  ctx.clearRect(0, 0, 240, 154);
  ctx.fillStyle = '#1a6f70';
  ctx.fillRect(0, 0, 58, 154);
  ctx.fillStyle = '#4d783d';
  ctx.fillRect(58, 0, 182, 154);
  ctx.strokeStyle = 'rgba(255,255,255,.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(58, 74);
  ctx.lineTo(228, 74);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(174, 12);
  ctx.lineTo(174, 145);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(105, 50, 48, 18);
  ctx.fillRect(155, 65, 45, 24);

  for (const data of landmarks) {
    ctx.fillStyle = data.color;
    ctx.beginPath();
    ctx.arc((data.pos[0] + 46) / 92 * 240, (data.pos[2] + 36) / 72 * 154, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc((player.position.x + 46) / 92 * 240, (player.position.z + 36) / 72 * 154, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#63dbe9';
  ctx.stroke();
}

let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (transition) {
    const progress = Math.min((now - transition.started) / transition.duration, 1);
    const eased = progress * progress * (3 - 2 * progress);
    camera.position.lerpVectors(transition.fromPosition, transition.toPosition, eased);
    controls.target.lerpVectors(transition.fromTarget, transition.toTarget, eased);
    if (progress >= 1) transition = null;
  }

  if (mode !== 0 || keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD) {
    const speed = keys.ShiftLeft || keys.ShiftRight ? 11 : 6;
    let dx = 0;
    let dz = 0;
    if (keys.KeyW) dz -= 1;
    if (keys.KeyS) dz += 1;
    if (keys.KeyA) dx -= 1;
    if (keys.KeyD) dx += 1;
    if (dx || dz) {
      const length = Math.hypot(dx, dz);
      dx /= length;
      dz /= length;
      player.position.x += dx * speed * dt;
      player.position.z += dz * speed * dt;
      player.rotation.y = Math.atan2(dx, dz);
    }
    player.position.x = THREE.MathUtils.clamp(player.position.x, -43, 43);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -34, 32);
  }

  if (player.position.y > 0.05 || verticalVelocity > 0) {
    verticalVelocity -= 18 * dt;
    player.position.y += verticalVelocity * dt;
    if (player.position.y < 0.05) {
      player.position.y = 0.05;
      verticalVelocity = 0;
    }
  }

  if (mode === 1) {
    camera.position.lerp(player.position.clone().add(new THREE.Vector3(7, 5, 9)), 0.08);
    controls.target.lerp(player.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 0.08);
  } else if (mode === 2) {
    camera.position.x = Math.sin(now * 0.00008) * 42;
    camera.position.z = Math.cos(now * 0.00008) * 42;
    camera.position.y = 38;
    controls.target.set(0, 0, 0);
  }

  for (const { data, group, element } of waypoints) {
    group.rotation.y = now * 0.0015;
    const projected = group.position.clone().project(camera);
    const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    element.style.opacity =
      projected.z > -1 && projected.z < 1 && group.position.distanceTo(camera.position) < 70 ? '1' : '0';
    if (group.position.distanceTo(player.position) < 4) openLandmark(data);
  }

  drawMiniMap();
  controls.update();
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
setMode(0);
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    document.querySelector('#loading').classList.add('done');
  });
});
