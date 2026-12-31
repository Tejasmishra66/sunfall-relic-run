import * as THREE from 'three';

const LANE_SPACING = 2.25;
const COIN_CAPACITY = 80;

export class Coins {
  constructor(scene) {
    this.scene = scene;
    this.active = [];
    this.pool = [];
    this.geometry = new THREE.TorusGeometry(0.35, 0.105, 8, 18);
    this.material = new THREE.MeshStandardMaterial({
      color: '#ffcf64',
      emissive: '#a65b0c',
      emissiveIntensity: 1.2,
      metalness: 0.65,
      roughness: 0.25
    });

    for (let index = 0; index < COIN_CAPACITY; index += 1) {
      const mesh = new THREE.Mesh(this.geometry, this.material);
      mesh.rotation.x = Math.PI / 2;
      mesh.castShadow = true;
      mesh.visible = false;
      scene.add(mesh);
      this.pool.push(mesh);
    }
  }

  addTrail(lane, startZ, count = 5) {
    for (let index = 0; index < count; index += 1) {
      const coin = this.pool.find((item) => !item.visible);
      if (!coin) {
        console.warn('Coin pool is full; skipped a coin trail.');
        return;
      }
      coin.position.set(lane * LANE_SPACING, 0.8, startZ + index * 1.35);
      coin.rotation.z = 0;
      coin.visible = true;
      this.active.push(coin);
    }
  }

  update(delta, speed, player, onCollect) {
    for (let index = this.active.length - 1; index >= 0; index -= 1) {
      const coin = this.active[index];
      coin.position.z += speed * delta;
      coin.rotation.z += delta * 3.2;
      coin.rotation.y += delta * 2;

      if (Math.abs(coin.position.x - player.position.x) < 0.95
        && Math.abs(coin.position.z - player.position.z) < 0.9
        && player.position.y < 1.1) {
        coin.visible = false;
        this.active.splice(index, 1);
        onCollect();
      } else if (coin.position.z > player.position.z + 5) {
        coin.visible = false;
        this.active.splice(index, 1);
      }
    }
  }

  reset() {
    for (const coin of this.active) coin.visible = false;
    this.active.length = 0;
  }
}
