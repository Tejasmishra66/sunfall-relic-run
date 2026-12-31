import * as THREE from 'three';

const SEGMENT_LENGTH = 32;
const SEGMENT_COUNT = 6;
const MODEL_PATHS = {
  tree: '/assets/models/tree.glb',
  ruins: '/assets/models/ruins.glb',
  rock: '/assets/models/rocks.glb'
};
const MODEL_HEIGHTS = { tree: 5.5, ruins: 3, rock: 1.5 };

export class Track {
  constructor(scene, assets, maxAnisotropy) {
    this.scene = scene;
    this.assets = assets;
    this.maxAnisotropy = maxAnisotropy;
    this.segments = [];
    this.decorSlots = { tree: [], ruins: [], rock: [] };
    this.materials = {
      stone: new THREE.MeshStandardMaterial({ color: '#897052', roughness: 1 }),
      path: new THREE.MeshStandardMaterial({ color: '#b89a6c', roughness: 1 }),
      moss: new THREE.MeshStandardMaterial({ color: '#586d43', roughness: 1 }),
      foliage: new THREE.MeshStandardMaterial({ color: '#315747', roughness: 1 }),
      gold: new THREE.MeshStandardMaterial({ color: '#c9894d', roughness: 0.9 })
    };
    for (let index = 0; index < SEGMENT_COUNT; index += 1) {
      const segment = this.createSegment();
      segment.position.z = -index * SEGMENT_LENGTH;
      scene.add(segment);
      this.segments.push(segment);
    }
    this.loadScenery();
    this.loadPathTexture();
  }

  addBox(parent, material, x, y, z, width, height, depth) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  addSlot(segment, type, x, z, scale, rotation = 0) {
    const slot = new THREE.Group();
    slot.position.set(x, 0, z);
    slot.scale.setScalar(scale);
    slot.rotation.y = rotation;
    slot.userData.type = type;
    slot.userData.fallback = this.createFallback(type);
    slot.add(slot.userData.fallback);
    segment.add(slot);
    this.decorSlots[type].push(slot);
  }

  createFallback(type) {
    const group = new THREE.Group();
    if (type === 'tree') {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.34, 3.2, 6),
        this.materials.gold
      );
      trunk.position.y = 1.6;
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(1.5, 2.6, 6),
        this.materials.foliage
      );
      crown.position.y = 3.8;
      group.add(trunk, crown);
    } else if (type === 'ruins') {
      this.addBox(group, this.materials.gold, 0, 1.1, 0, 0.42, 2.2, 0.48);
      this.addBox(group, this.materials.stone, 0, 2.28, 0, 0.75, 0.2, 0.68);
      this.addBox(group, this.materials.moss, 0.12, 2.42, 0, 0.58, 0.1, 0.68);
    } else {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.85, 0),
        this.materials.stone
      );
      rock.position.y = 0.52;
      rock.scale.set(1.3, 0.8, 1);
      group.add(rock);
    }
    group.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return group;
  }

  createSegment() {
    const segment = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.45, SEGMENT_LENGTH), this.materials.path);
    floor.position.y = -0.3;
    floor.receiveShadow = true;
    segment.add(floor);

    for (const side of [-1, 1]) {
      this.addBox(segment, this.materials.stone, side * 4.25, -0.12, 0, 0.55, 0.72, SEGMENT_LENGTH);
      for (const offset of [-10, 6]) {
        this.addSlot(segment, 'ruins', side * 5.25, offset + side * 3, 1, side < 0 ? 0.08 : -0.08);
        this.addSlot(segment, 'tree', side * (7.2 + (offset < 0 ? 0 : 0.8)), offset, 1, side * -0.1);
        this.addSlot(segment, 'rock', side * 6.3, offset + 5, 0.9, offset * 0.1);
      }
    }
    return segment;
  }

  loadScenery() {
    for (const [type, path] of Object.entries(MODEL_PATHS)) {
      this.assets.loadGLB(path).then((gltf) => {
        if (!gltf) return;
        for (const slot of this.decorSlots[type]) {
          const model = gltf.scene.clone(true);
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          if (!Number.isFinite(size.y) || size.y <= 0) {
            console.error(`${path} has no measurable height; keeping its placeholder.`);
            continue;
          }
          const scale = MODEL_HEIGHTS[type] / size.y;
          model.scale.setScalar(scale);
          model.position.y = -bounds.min.y * scale;
          model.traverse((object) => {
            if (object.isMesh) {
              object.castShadow = true;
              object.receiveShadow = true;
            }
          });
          slot.remove(slot.userData.fallback);
          slot.add(model);
        }
      });
    }
  }

  loadPathTexture() {
    this.assets.loadTexture('/assets/textures/stone_pathway_diff_1k.jpg').then((texture) => {
      if (!texture) return;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(1, 4);
      texture.anisotropy = this.maxAnisotropy;
      this.materials.path.map = texture;
      this.materials.path.color.set('#ffffff');
      this.materials.path.needsUpdate = true;
    });
  }

  update(delta, speed, runnerZ) {
    for (const segment of this.segments) {
      segment.position.z += speed * delta;
      if (segment.position.z > runnerZ + SEGMENT_LENGTH * 0.65) {
        const furthestAhead = Math.min(...this.segments.map((item) => item.position.z));
        segment.position.z = furthestAhead - SEGMENT_LENGTH;
      }
    }
  }

  reset(runnerZ) {
    const firstCenter = Math.floor(runnerZ / SEGMENT_LENGTH) * SEGMENT_LENGTH;
    this.segments.forEach((segment, index) => {
      segment.position.z = firstCenter - index * SEGMENT_LENGTH;
    });
  }
}
