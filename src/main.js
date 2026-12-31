import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import './style.css';
import { AssetLibrary } from './asset-library.js';
import { GameState } from './game-state.js';
import { Player } from './player.js';
import { Track } from './track.js';
import { Coins } from './coins.js';
import { Obstacles } from './obstacles.js';
import { Input } from './input.js';
import { UI } from './ui.js';

const mount = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
mount.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e99455');
scene.fog = new THREE.FogExp2('#e99455', 0.012);

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(180, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      horizon: { value: new THREE.Color('#f7ad69') },
      zenith: { value: new THREE.Color('#51405f') },
      sunColor: { value: new THREE.Color('#ffe2a0') }
    },
    vertexShader: `
      varying float vHeight;
      varying vec3 vDirection;
      void main() {
        vHeight = normalize(position).y;
        vDirection = normalize((modelMatrix * vec4(position, 0.0)).xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 horizon;
      uniform vec3 zenith;
      uniform vec3 sunColor;
      varying float vHeight;
      varying vec3 vDirection;
      void main() {
        float gradient = smoothstep(-0.28, 0.72, vHeight);
        float sunGlow = pow(max(dot(normalize(vDirection), normalize(vec3(-0.28, 0.16, -1.0))), 0.0), 18.0);
        vec3 skyColor = mix(horizon, zenith, gradient);
        gl_FragColor = vec4(skyColor + sunColor * sunGlow * 0.8, 1.0);
      }
    `
  })
);
sky.renderOrder = -100;
scene.add(sky);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 220);
camera.position.set(0, 5.2, 11);

scene.add(new THREE.HemisphereLight('#ffd9a0', '#403c36', 2.0));
const sun = new THREE.DirectionalLight('#ffe0a3', 3.2);
sun.position.set(-7, 14, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.radius = 4;
sun.shadow.camera.left = -12;
sun.shadow.camera.right = 12;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -12;
sun.shadow.normalBias = 0.04;
scene.add(sun);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.38,
  0.45,
  0.82
);
composer.addPass(bloom);

const assets = new AssetLibrary();
const track = new Track(scene, assets, renderer.capabilities.getMaxAnisotropy());
const player = new Player(scene, assets);
const state = new GameState();
const ui = new UI(state);
const input = new Input(renderer.domElement, player, state, ui);
let coinsCollected = 0;
const coins = new Coins(scene);
const obstacles = new Obstacles(scene, coins);

let previousTime = 0;
let distance = 0;
let speed = 12;
let cameraShake = 0;
let crashRemaining = 0;

function resetRun() {
  distance = 0;
  speed = 12;
  coinsCollected = 0;
  crashRemaining = 0;
  player.reset();
  track.reset(player.position.z);
  obstacles.reset(player.position.z);
  ui.update(distance, coinsCollected);
}

function crash() {
  if (!state.isPlaying) return;
  player.fall();
  cameraShake = 0.9;
  crashRemaining = 0.72;
  state.crash();
}

function updateCamera(delta) {
  const targetX = player.position.x * 0.34;
  camera.position.x += (targetX - camera.position.x) * Math.min(1, delta * 3.5);
  camera.position.y = 5.1 + player.position.y * 0.2;
  camera.position.z = player.position.z + 10.5;
  const shakeX = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake : 0;
  const shakeY = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake : 0;
  camera.position.x += shakeX;
  camera.position.y += shakeY;
  camera.lookAt(player.position.x * 0.18, 1.1 + player.position.y * 0.25, player.position.z - 8);
  cameraShake = Math.max(0, cameraShake - delta * 0.8);
}

function animate(time) {
  requestAnimationFrame(animate);
  const delta = previousTime === 0 ? 0 : Math.min((time - previousTime) / 1000, 0.05);
  previousTime = time;

  if (state.isPlaying && delta > 0) {
    speed = Math.min(22, speed + delta * 0.12);
    distance += speed * delta;
    player.update(delta, speed);
    track.update(delta, speed, player.position.z);
    obstacles.update(
      delta,
      speed,
      distance,
      player,
      () => { coinsCollected += 1; },
      crash
    );
    ui.update(distance, coinsCollected);
  } else if (state.current === 'crashing') {
    player.updateFall(delta);
    crashRemaining -= delta;
    if (crashRemaining <= 0) state.finish();
  }

  updateCamera(delta);
  composer.render();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloom.setSize(window.innerWidth, window.innerHeight);
});

ui.setOnStart(() => {
  resetRun();
  state.start();
});
ui.setOnRestart(() => {
  resetRun();
  state.start();
});
ui.setOnPause(() => state.pause());
ui.setOnResume(() => state.resume());
ui.setOnAction((action) => input.perform(action));
ui.setOnGraphics((lowGraphics) => {
  renderer.setPixelRatio(lowGraphics ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = !lowGraphics;
  sun.castShadow = !lowGraphics;
  bloom.enabled = !lowGraphics;
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

document.querySelector('#loading').classList.add('is-hidden');
ui.showStart();
requestAnimationFrame(animate);
