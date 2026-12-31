import * as THREE from 'three';

const LANE_SPACING = 2.25;
const SPAWN_AHEAD = 32;
const PATTERN_SPACING = 34;
const POOL_SIZE = 8;

const PATTERNS = [
  { safe: 0, obstacles: [[-1, 'wall'], [1, 'barrier']] },
  { safe: -1, obstacles: [[0, 'beam'], [1, 'wall']] },
  { safe: 1, obstacles: [[-1, 'barrier'], [0, 'beam']] },
  { safe: 0, obstacles: [[-1, 'beam'], [1, 'wall']] },
  { safe: -1, obstacles: [[0, 'barrier'], [1, 'beam']] },
  { safe: 1, obstacles: [[-1, 'wall'], [0, 'barrier']] }
];

export class Obstacles {
  constructor(scene, coins) {
    this.scene = scene;
    this.coins = coins;
    this.active = [];
    this.patternIndex = 0;
    this.nextPatternDistance = PATTERN_SPACING;
    this.pool = { barrier: [], beam: [], wall: [] };
    this.materials = {
      stone: new THREE.MeshStandardMaterial({ color: '#73624b', roughness: 0.95 }),
      moss: new THREE.MeshStandardMaterial({ color: '#526947', roughness: 0.9 }),
      gold: new THREE.MeshStandardMaterial({ color: '#c58a4d', roughness: 0.8 })
    };
    this.buildPools();
  }

  box(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  createObstacle(type) {
    const group = new THREE.Group();
    if (type === 'barrier') {
      this.box(group, new THREE.BoxGeometry(1.55, 0.72, 0.72), this.materials.stone, 0, 0.36, 0);
      this.box(group, new THREE.BoxGeometry(1.66, 0.12, 0.78), this.materials.moss, 0, 0.78, 0);
      for (const x of [-0.48, 0.48]) {
        this.box(group, new THREE.BoxGeometry(0.13, 0.77, 0.8), this.materials.gold, x, 0.39, 0);
      }
    } else if (type === 'beam') {
      for (const x of [-0.68, 0.68]) {
        this.box(group, new THREE.BoxGeometry(0.22, 1.85, 0.42), this.materials.stone, x, 0.92, 0);
      }
      this.box(group, new THREE.BoxGeometry(1.68, 0.35, 0.72), this.materials.moss, 0, 1.8, 0);
      this.box(group, new THREE.BoxGeometry(1.82, 0.13, 0.82), this.materials.gold, 0, 1.56, 0);
    } else {
      this.box(group, new THREE.BoxGeometry(1.85, 2.8, 0.85), this.materials.stone, 0, 1.4, 0);
      this.box(group, new THREE.BoxGeometry(2, 0.18, 0.95), this.materials.moss, 0, 2.82, 0);
      this.box(group, new THREE.BoxGeometry(0.18, 2.82, 0.95), this.materials.gold, -0.73, 1.41, 0);
    }
    group.visible = false;
    this.scene.add(group);
    return group;
  }

  buildPools() {
    for (const type of Object.keys(this.pool)) {
      for (let index = 0; index < POOL_SIZE; index += 1) {
        this.pool[type].push(this.createObstacle(type));
      }
    }
  }

  acquire(type, lane, z) {
    const mesh = this.pool[type].find((item) => !item.visible);
    if (!mesh) {
      console.warn(`Obstacle pool is full for ${type}; skipped this obstacle.`);
      return;
    }
    mesh.position.set(lane * LANE_SPACING, 0, z);
    mesh.visible = true;
    this.active.push({ mesh, lane, type });
  }

  spawnPattern(playerZ) {
    const pattern = PATTERNS[this.patternIndex % PATTERNS.length];
    const z = playerZ - SPAWN_AHEAD;
    for (const [lane, type] of pattern.obstacles) this.acquire(type, lane, z);
    this.coins.addTrail(pattern.safe, z - 7);
    this.patternIndex += 1;
  }

  reset(playerZ) {
    for (const item of this.active) item.mesh.visible = false;
    this.active.length = 0;
    this.coins.reset();
    this.patternIndex = 0;
    this.nextPatternDistance = PATTERN_SPACING;
    this.spawnPattern(playerZ);
  }

  update(delta, speed, distance, player, collectCoin, onCollision) {
    if (distance >= this.nextPatternDistance) {
      this.spawnPattern(player.position.z);
      this.nextPatternDistance += PATTERN_SPACING;
    }

    for (let index = this.active.length - 1; index >= 0; index -= 1) {
      const obstacle = this.active[index];
      const zDistance = obstacle.mesh.position.z - player.position.z;
      if (Math.abs(obstacle.lane * LANE_SPACING - player.position.x) < 1.05 && Math.abs(zDistance) < 0.72) {
        const hit = obstacle.type === 'wall'
          || (obstacle.type === 'barrier' && player.position.y < 0.8)
          || (obstacle.type === 'beam' && !player.isSliding);
        if (hit) {
          onCollision();
          return;
        }
      }

      obstacle.mesh.position.z += speed * delta;
      if (obstacle.mesh.position.z > player.position.z + 5) {
        obstacle.mesh.visible = false;
        this.active.splice(index, 1);
      }
    }

    this.coins.update(delta, speed, player, collectCoin);
  }
}
