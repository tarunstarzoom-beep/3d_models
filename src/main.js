import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import './style.css';

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdceaf1);
scene.fog = new THREE.Fog(0xdceaf1, 34, 72);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 150);
const defaultCameraPosition = new THREE.Vector3(18, 13, 22);
camera.position.copy(defaultCameraPosition);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.12,
  0.6,
  0.82
);
composer.addPass(bloomPass);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 3.4, 0);
controls.minDistance = 15;
controls.maxDistance = 42;
controls.maxPolarAngle = Math.PI * 0.48;
controls.update();

const hemiLight = new THREE.HemisphereLight(0xeaf6ff, 0x7e8d55, 2.2);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xfff2d2, 3.2);
sun.position.set(-12, 22, 16);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -24;
sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24;
sun.shadow.camera.bottom = -24;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 55;
sun.shadow.bias = -0.00015;
scene.add(sun);

const mats = {
  plaster: new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.78 }),
  plasterWarm: new THREE.MeshStandardMaterial({ color: 0xf2ede1, roughness: 0.82 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x8b8173, roughness: 0.92 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x625d54, roughness: 0.95 }),
  roof: new THREE.MeshStandardMaterial({
    color: 0x383d40,
    roughness: 0.78,
    side: THREE.DoubleSide,
  }),
  roofEdge: new THREE.MeshStandardMaterial({ color: 0x25282a, roughness: 0.84 }),
  trim: new THREE.MeshStandardMaterial({ color: 0xf7f4ea, roughness: 0.58 }),
  door: new THREE.MeshStandardMaterial({ color: 0x3d5c58, roughness: 0.58 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x80624a, roughness: 0.75 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0x8eb8c5,
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.16,
    transparent: true,
    opacity: 0.72
  }),
  ground: new THREE.MeshStandardMaterial({ color: 0x78985a, roughness: 1 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xbab6a8, roughness: 0.92 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x777875, roughness: 0.96 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x252929, roughness: 0.48, metalness: 0.25 }),
};

function mesh(geometry, material, position, rotation = null, parent = scene) {
  const object = new THREE.Mesh(geometry, material);
  if (position) object.position.set(...position);
  if (rotation) object.rotation.set(...rotation);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function box(size, material, position, rotation, parent) {
  return mesh(new THREE.BoxGeometry(...size), material, position, rotation, parent);
}

function cylinder(radiusTop, radiusBottom, height, segments, material, position, parent) {
  return mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    material,
    position,
    null,
    parent
  );
}

const house = new THREE.Group();
scene.add(house);

// Foundation and principal walls
box([12.8, 0.55, 9.1], mats.stoneDark, [0, 0.28, 0], null, house);
box([12.2, 0.18, 8.5], mats.concrete, [0, 0.64, 0], null, house);

// Front and rear walls stop below the gable.
box([12, 5.7, 0.28], mats.plasterWarm, [0, 3.52, 4.12], null, house);
box([12, 5.7, 0.28], mats.plaster, [0, 3.52, -4.12], null, house);
// Side walls
box([0.28, 5.7, 8.2], mats.plaster, [-5.86, 3.52, 0], null, house);
box([0.28, 5.7, 8.2], mats.plasterWarm, [5.86, 3.52, 0], null, house);

// Stone lower facade on the front-right and side.
box([5.45, 2.6, 0.34], mats.stone, [-3.38, 2.02, 4.1], null, house);
box([0.34, 2.6, 3.9], mats.stone, [5.84, 2.02, 2.05], null, house);
box([5.45, 0.16, 0.39], mats.stoneDark, [-3.38, 3.27, 4.12], null, house);

function makeGable(z, front = false) {
  const geometry = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    -6, 6.36, z,
     6, 6.36, z,
     0, 9.35, z,
  ]);
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  const gable = mesh(geometry, front ? mats.plasterWarm : mats.plaster, null, null, house);
  gable.material = front ? mats.plasterWarm : mats.plaster;
  gable.side = THREE.DoubleSide;

  box([12.35, 0.28, 0.28], mats.trim, [0, 6.38, z], null, house);
  box([6.55, 0.28, 0.28], mats.trim, [-3.12, 7.83, z], [0, 0, -0.445], house);
  box([6.55, 0.28, 0.28], mats.trim, [3.12, 7.83, z], [0, 0, 0.445], house);
}
makeGable(4.26, true);
makeGable(-4.26, false);

// Gable roof with broad eaves.
function makeRoofPlane(slope) {
  const geometry = new THREE.BufferGeometry();
  const xInner = 0;
  const xOuter = slope > 0 ? 6.9 : -6.9;
  const z1 = -5.05;
  const z2 = 5.05;
  const yInner = 9.35;
  const yOuter = 6.1;
  const vertices = new Float32Array([
    xInner, yInner, z1, xOuter, yOuter, z1, xOuter, yOuter, z2,
    xInner, yInner, z1, xOuter, yOuter, z2, xInner, yInner, z2,
  ]);
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return mesh(geometry, mats.roof, null, null, house);
}
makeRoofPlane(1);
makeRoofPlane(-1);
box([0.32, 0.32, 10.35], mats.roofEdge, [0, 9.38, 0], null, house);

// Repeated roof shingles.
for (let y = 6.55; y < 9.15; y += 0.55) {
  const t = (y - 6.1) / 3.25;
  const x = 6.9 - t * 6.9;
  box([0.025, 0.025, 10.02], mats.roofEdge, [x, y, 0], [0, 0, -0.42], house);
  box([0.025, 0.025, 10.02], mats.roofEdge, [-x, y, 0], [0, 0, 0.42], house);
}

// Windows
function createWindow(x, y, z, width = 1.8, height = 2.2, rotationY = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotationY;
  house.add(group);

  box([width, height, 0.12], mats.trim, [0, 0, 0], null, group);
  box([width - 0.22, height - 0.22, 0.14], mats.glass, [0, 0, 0.02], null, group);
  box([0.09, height - 0.16, 0.16], mats.trim, [0, 0, 0.06], null, group);
  box([width - 0.16, 0.09, 0.16], mats.trim, [0, 0, 0.06], null, group);

  box([width + 0.32, 0.14, 0.26], mats.trim, [0, -height / 2 - 0.08, 0.06], null, group);
  box([width + 0.42, 0.18, 0.42], mats.stone, [0, -height / 2 - 0.28, 0.12], null, group);
  return group;
}

createWindow(-3.3, 4.15, 4.31, 1.95, 2.25);
createWindow(2.9, 4.15, 4.31, 2.15, 2.25);
createWindow(-3.9, 4.05, -4.31, 1.9, 2.2);
createWindow(6.03, 4.15, 1.8, 1.85, 2.25, Math.PI / 2);
createWindow(6.03, 4.15, -1.8, 1.85, 2.25, Math.PI / 2);
createWindow(0, 7.55, 4.31, 1.55, 1.25);

// Front door and porch
box([2.15, 3.25, 0.16], mats.trim, [0.55, 2.36, 4.35], null, house);
const frontDoor = new THREE.Group();
frontDoor.position.set(-0.31, 2.28, 4.46);
house.add(frontDoor);
const doorPanel = box([1.72, 2.82, 0.18], mats.door, [0.86, 0, 0], null, frontDoor);
doorPanel.userData.interactiveDoor = true;
box([0.09, 2.82, 0.22], mats.wood, [-0.31, 2.28, 4.52], null, house);
box([0.09, 2.82, 0.22], mats.wood, [1.41, 2.28, 4.52], null, house);
box([0.44, 0.44, 0.08], mats.glass, [0.55, 2.95, 4.58], null, house);
cylinder(0.055, 0.055, 0.12, 16, mats.darkMetal, [1.15, 2.28, 4.62], house);

box([5.5, 0.28, 2.6], mats.concrete, [0.55, 0.82, 5.42], null, house);
box([5.85, 0.22, 3.05], mats.roof, [0.55, 5.05, 5.55], null, house);
box([5.85, 0.18, 0.22], mats.trim, [0.55, 4.82, 7.02], null, house);

for (const x of [-2.02, 3.12]) {
  cylinder(0.13, 0.17, 4.15, 18, mats.trim, [x, 2.95, 6.75], house);
  cylinder(0.19, 0.19, 0.12, 18, mats.stone, [x, 0.88, 6.75], house);
}

// Porch steps
for (let i = 0; i < 3; i++) {
  box([3.7 - i * 0.25, 0.18, 0.55], mats.concrete, [0.55, 0.72 - i * 0.12, 7.05 + i * 0.42], null, house);
}

// Chimney
box([1.15, 4.2, 1.15], mats.stone, [-3.7, 9.25, -1.9], null, house);
box([1.35, 0.28, 1.35], mats.stoneDark, [-3.7, 11.4, -1.9], null, house);

// Porch lamps
for (const x of [-0.85, 1.95]) {
  box([0.12, 0.62, 0.12], mats.darkMetal, [x, 3.95, 4.64], null, house);
  box([0.42, 0.52, 0.42], mats.glass, [x, 3.35, 4.64], null, house);
  box([0.5, 0.08, 0.5], mats.darkMetal, [x, 3.08, 4.64], null, house);
}

// Grounds
const ground = mesh(new THREE.CircleGeometry(38, 64), mats.ground, [0, 0, 0], [-Math.PI / 2, 0, 0]);
ground.receiveShadow = true;

// Driveway and walkways
box([5.2, 0.12, 15], mats.asphalt, [-9.2, 0.04, 10], null, house.parent);
box([1.9, 0.10, 6.2], mats.concrete, [0.55, 0.07, 9.2], null, house.parent);

// Garden beds
for (const x of [-4.8, -1.7, 4.2]) {
  box([2.05, 0.18, 0.55], mats.stoneDark, [x, 0.11, 5.35], null, house.parent);
}

function createShrub(x, z, scale = 1) {
  const shrub = new THREE.Group();
  shrub.position.set(x, 0.45, z);
  scene.add(shrub);
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x4f713d, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x658948, roughness: 1 }),
  ];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const radius = i === 0 ? 0 : 0.38;
    mesh(
      new THREE.IcosahedronGeometry(0.48 * scale, 1),
      leafMats[i % 2],
      [Math.cos(angle) * radius, i === 0 ? 0.5 * scale : 0.25 * scale, Math.sin(angle) * radius],
      null,
      shrub
    );
  }
}

for (const [x, z, s] of [
  [-4.95, 5.5, 0.85], [-3.8, 5.55, 0.75], [-1.75, 5.55, 0.7],
  [4.15, 5.55, 0.75], [5.15, 5.4, 0.65], [7.2, 3.2, 0.9],
]) createShrub(x, z, s);

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  scene.add(tree);
  cylinder(0.28 * scale, 0.38 * scale, 3.4 * scale, 10, mats.wood, [0, 1.7 * scale, 0], tree);
  const foliage = new THREE.MeshStandardMaterial({ color: 0x527842, roughness: 1 });
  for (let i = 0; i < 3; i++) {
    mesh(
      new THREE.ConeGeometry((1.9 - i * 0.32) * scale, 2.2 * scale, 9),
      foliage,
      [0, (3.1 + i * 0.75) * scale, 0],
      null,
      tree
    );
  }
}
createTree(-12, -8, 1.15);
createTree(11.5, -9, 0.95);

// Fence
for (let x = -17; x <= 17; x += 1.5) {
  if (x > -7 && x < 7) continue;
  box([0.12, 1.25, 0.12], mats.wood, [x, 0.62, -13.8], null, house.parent);
}
box([34, 0.12, 0.12], mats.wood, [0, 0.95, -13.8], null, house.parent);
box([34, 0.12, 0.12], mats.wood, [0, 0.42, -13.8], null, house.parent);

// Warm window and porch lights for night mode
const nightLights = [];
function addWindowLight(x, y, z) {
  const light = new THREE.PointLight(0xffb85c, 0, 5.5, 2);
  light.position.set(x, y, z);
  scene.add(light);
  nightLights.push(light);
}
addWindowLight(-3.3, 4.15, 4.7);
addWindowLight(2.9, 4.15, 4.7);
addWindowLight(6.1, 4.15, 1.8);
nightLights.push(
  new THREE.PointLight(0xffb85c, 0, 8, 2),
  new THREE.PointLight(0xffb85c, 0, 8, 2)
);
nightLights[3].position.set(-0.85, 3.4, 5.2);
nightLights[4].position.set(1.95, 3.4, 5.2);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let doorOpen = false;

canvas.addEventListener('pointerup', (event) => {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObject(frontDoor, true);
  if (hits.some((hit) => hit.object.userData.interactiveDoor)) {
    doorOpen = !doorOpen;
  }
});

const views = {
  exterior: {
    position: new THREE.Vector3(18, 13, 22),
    target: new THREE.Vector3(0, 3.4, 0),
  },
  porch: {
    position: new THREE.Vector3(7.5, 5.3, 13.5),
    target: new THREE.Vector3(0.55, 2.8, 4.8),
  },
  garden: {
    position: new THREE.Vector3(-15, 7.5, 16),
    target: new THREE.Vector3(-8, 1.4, 4),
  },
};

let cameraTransition = null;
function transitionCamera(position, target, duration = 1400) {
  cameraTransition = {
    started: performance.now(),
    duration,
    fromPosition: camera.position.clone(),
    toPosition: position.clone(),
    fromTarget: controls.target.clone(),
    toTarget: target.clone(),
  };
  controls.autoRotate = false;
  document.querySelector('#auto-rotate').checked = false;
}

function activateView(name) {
  const view = views[name];
  if (!view) return;
  document.querySelectorAll('.view-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.view === name);
  });
  transitionCamera(view.position, view.target);
}

document.querySelectorAll('.view-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    stopGuidedTour();
    activateView(tab.dataset.view);
  });
});

const tourButton = document.querySelector('#tour-view');
let tourTimer = null;
let tourStep = 0;
const tourNames = ['exterior', 'porch', 'garden'];

function stopGuidedTour() {
  if (tourTimer) clearTimeout(tourTimer);
  tourTimer = null;
  tourButton.setAttribute('aria-label', 'Start guided tour');
  tourButton.title = 'Start guided tour';
}

tourButton.addEventListener('click', () => {
  if (tourTimer) {
    stopGuidedTour();
    return;
  }
  tourButton.setAttribute('aria-label', 'Stop guided tour');
  tourButton.title = 'Stop guided tour';
  tourStep = 0;
  const playNext = () => {
    activateView(tourNames[tourStep]);
    tourStep = (tourStep + 1) % tourNames.length;
    tourTimer = setTimeout(playNext, 4200);
  };
  playNext();
});

const hotspotData = [
  {
    id: 'roof',
    label: '01',
    position: new THREE.Vector3(-3.7, 10.8, 0),
    title: 'Gabled roof',
    body: 'A steep, dark architectural roof with broad eaves and a proportioned dormer profile.',
  },
  {
    id: 'porch',
    label: '02',
    position: new THREE.Vector3(0.55, 5.25, 6.9),
    title: 'Covered entry',
    body: 'A four-column porch, layered stone plinth, and sheltered landing create a welcoming arrival.',
  },
  {
    id: 'facade',
    label: '03',
    position: new THREE.Vector3(5.9, 3.8, 1.8),
    title: 'Textured facade',
    body: 'Warm plaster, detailed trim, and locally weighted stone veneer provide visual depth.',
  },
];

const hotspotsRoot = document.querySelector('#hotspots');
const hotspotElements = hotspotData.map((item) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hotspot';
  button.textContent = item.label;
  button.setAttribute('aria-label', `View ${item.title}`);
  button.addEventListener('click', () => {
    document.querySelector('#feature-kicker').textContent = 'Architectural feature';
    document.querySelector('#feature-title').textContent = item.title;
    document.querySelector('#feature-body').textContent = item.body;
    document.querySelector('#feature-card').hidden = false;
  });
  hotspotsRoot.append(button);
  return { item, element: button };
});

document.querySelector('#close-feature').addEventListener('click', () => {
  document.querySelector('#feature-card').hidden = true;
});

document.querySelector('#show-hotspots').addEventListener('change', (event) => {
  hotspotsRoot.style.display = event.target.checked ? '' : 'none';
});

document.querySelector('#fullscreen').addEventListener('click', async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen?.();
  } else {
    await document.exitFullscreen?.();
  }
});

document.addEventListener('fullscreenchange', () => {
  const button = document.querySelector('#fullscreen');
  button.setAttribute(
    'aria-label',
    document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'
  );
});

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  composer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const dayButton = document.querySelector('#day-mode');
const nightButton = document.querySelector('#night-mode');
let isNight = false;

function setTimeOfDay(night) {
  isNight = night;
  dayButton.classList.toggle('active', !night);
  nightButton.classList.toggle('active', night);
  dayButton.setAttribute('aria-pressed', String(!night));
  nightButton.setAttribute('aria-pressed', String(night));

  scene.background.set(night ? 0x17263d : 0xdceaf1);
  scene.fog.color.set(night ? 0x17263d : 0xdceaf1);
  hemiLight.intensity = night ? 0.35 : 2.2;
  sun.intensity = night ? 0.12 : 3.2;
  sun.color.set(night ? 0x8094bd : 0xfff2d2);
  renderer.toneMappingExposure = night ? 0.78 : 1.05;
  bloomPass.strength = night ? 0.38 : 0.12;
  bloomPass.threshold = night ? 0.72 : 0.82;
  nightLights.forEach((light) => { light.intensity = night ? 10 : 0; });
  mats.glass.emissive = new THREE.Color(night ? 0xff9f45 : 0x000000);
  mats.glass.emissiveIntensity = night ? 0.55 : 0;
}

dayButton.addEventListener('click', () => setTimeOfDay(false));
nightButton.addEventListener('click', () => setTimeOfDay(true));

document.querySelector('#auto-rotate').addEventListener('change', (event) => {
  controls.autoRotate = event.target.checked;
  controls.autoRotateSpeed = 0.65;
});

document.querySelector('#reset-view').addEventListener('click', () => {
  stopGuidedTour();
  document.querySelectorAll('.view-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.view === 'exterior');
  });
  transitionCamera(defaultCameraPosition, new THREE.Vector3(0, 3.4, 0));
});

function animate() {
  const now = performance.now();
  if (cameraTransition) {
    const progress = THREE.MathUtils.clamp(
      (now - cameraTransition.started) / cameraTransition.duration,
      0,
      1
    );
    const eased = progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    camera.position.lerpVectors(
      cameraTransition.fromPosition,
      cameraTransition.toPosition,
      eased
    );
    controls.target.lerpVectors(
      cameraTransition.fromTarget,
      cameraTransition.toTarget,
      eased
    );
    if (progress >= 1) cameraTransition = null;
  }

  const desiredDoorAngle = doorOpen ? -Math.PI * 0.58 : 0;
  frontDoor.rotation.y = THREE.MathUtils.lerp(frontDoor.rotation.y, desiredDoorAngle, 0.09);

  hotspotElements.forEach(({ item, element }) => {
    const point = item.position.clone().project(camera);
    const visible = point.z > -1 && point.z < 1;
    const x = (point.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-point.y * 0.5 + 0.5) * window.innerHeight;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    element.style.opacity = visible ? '1' : '0';
    element.style.pointerEvents = visible ? 'auto' : 'none';
  });

  controls.update();
  composer.render();
  requestAnimationFrame(animate);
}
animate();

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    document.querySelector('#loading').classList.add('done');
  });
});
