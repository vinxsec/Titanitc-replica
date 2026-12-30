import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createOcean } from './ocean.js';
import { createHull } from './hull.js';
import { createSuperstructure } from './decks.js';
import { createDetails } from './details.js';
import { createBuoyancyController } from './buoyancy.js';

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

// Scene & night mist
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c1724');
scene.fog = new THREE.FogExp2('#0c1724', 0.0022);

// Camera
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.5, 2000);
camera.position.set(165, 68, 220);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.495; // Keep camera above the waterline
controls.minDistance = 40;
controls.maxDistance = 650;
controls.target.set(0, 10, 0);

// Lighting (cool moonlight + subtle warm fill so black hull & teak stay readable)
const hemiLight = new THREE.HemisphereLight('#7fa4c9', '#141a22', 0.65);
scene.add(hemiLight);

const moonLight = new THREE.DirectionalLight('#cfe2ff', 1.85);
moonLight.position.set(-140, 190, -210);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.near = 20;
moonLight.shadow.camera.far = 700;
const d = 190;
moonLight.shadow.camera.left = -d;
moonLight.shadow.camera.right = d;
moonLight.shadow.camera.top = d;
moonLight.shadow.camera.bottom = -d;
scene.add(moonLight);

// Ocean
const ocean = createOcean();
scene.add(ocean.mesh);

// Assemble Titanic from scratch (waterline anchored at y = 0)
const titanicGroup = new THREE.Group();
titanicGroup.name = 'rms-titanic';
titanicGroup.add(createHull());
titanicGroup.add(createSuperstructure());
titanicGroup.add(createDetails());
scene.add(titanicGroup);

const updateBuoyancy = createBuoyancyController({
  halfLength: 115.0,
  halfWidth: 12.5,
  heaveLerp: 0.05,
  tiltLerp: 0.04,
  pitchScale: 0.35,
  rollScale: 0.35,
});

// Resize handling
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  ocean.update(elapsed);
  updateBuoyancy(titanicGroup, elapsed, delta);

  controls.update();
  renderer.render(scene, camera);
}

animate();
