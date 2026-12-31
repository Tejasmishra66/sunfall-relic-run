import * as THREE from 'three';

const LANE_SPACING = 2.25;
const MODEL_PATH = '/assets/models/player.glb';

export class Player {
  constructor(scene, assets) {
    this.group = new THREE.Group();
    this.group.position.set(0, 0, 2);
    this.position = this.group.position;
    this.avatar = new THREE.Group();
    this.group.add(this.avatar);
    this.lane = 0;
    this.jumpVelocity = 0;
    this.slideRemaining = 0;
    this.runTime = 0;
    this.fallTime = 0;
    this.isFalling = false;
    this.mixer = null;
    this.actions = {};
    this.activeAction = null;
    this.currentAnimation = '';
    this.baseModelScale = 1;
    this.rifleHand = null;

    this.fallback = this.createFallback();
    this.avatar.add(this.fallback);
    this.modelRifle = this.createRifle();
    this.modelRifle.position.set(0.43, 1.12, 0.2);
    this.avatar.add(this.modelRifle);
    this.modelRifle.visible = false;
    this.setShadows(this.fallback);
    scene.add(this.group);

    assets.loadGLB(MODEL_PATH).then((gltf) => {
      if (!gltf) return;
      this.useCharacterModel(gltf);
    });
  }

  createFallback() {
    const fallback = new THREE.Group();
    const materials = {
      skin: new THREE.MeshStandardMaterial({ color: '#ad704f', roughness: 0.84 }),
      shirt: new THREE.MeshStandardMaterial({ color: '#294c43', roughness: 0.9 }),
      vest: new THREE.MeshStandardMaterial({ color: '#786044', roughness: 0.92 }),
      pants: new THREE.MeshStandardMaterial({ color: '#34383a', roughness: 0.94 }),
      leather: new THREE.MeshStandardMaterial({ color: '#49352c', roughness: 0.83 }),
      wrap: new THREE.MeshStandardMaterial({ color: '#c29a5e', roughness: 0.88 }),
      hair: new THREE.MeshStandardMaterial({ color: '#30251f', roughness: 0.92 }),
      metal: new THREE.MeshStandardMaterial({ color: '#343b3c', metalness: 0.72, roughness: 0.35 })
    };
    const mesh = (parent, geometry, material, x, y, z) => {
      const object = new THREE.Mesh(geometry, material);
      object.position.set(x, y, z);
      parent.add(object);
      return object;
    };

    const torsoProfile = [
      new THREE.Vector2(0, 0), new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.25, 0.08), new THREE.Vector2(0.27, 0.3),
      new THREE.Vector2(0.34, 0.62), new THREE.Vector2(0.35, 0.76),
      new THREE.Vector2(0.27, 0.92), new THREE.Vector2(0.14, 1.02),
      new THREE.Vector2(0, 1.04)
    ];
    const torso = mesh(
      fallback,
      new THREE.LatheGeometry(torsoProfile, 16),
      materials.shirt,
      0,
      0.82,
      0
    );
    torso.scale.z = 0.72;

    mesh(fallback, new THREE.BoxGeometry(0.48, 0.25, 0.32), materials.pants, 0, 0.73, 0);
    mesh(fallback, new THREE.CylinderGeometry(0.095, 0.12, 0.22, 10), materials.skin, 0, 1.88, 0);
    const head = mesh(fallback, new THREE.SphereGeometry(0.25, 16, 12), materials.skin, 0, 2.08, 0);
    head.scale.set(0.9, 1.12, 0.88);
    const hairCap = mesh(fallback, new THREE.SphereGeometry(0.255, 16, 10), materials.hair, 0, 2.2, 0.015);
    hairCap.scale.set(1, 0.73, 0.97);
    mesh(fallback, new THREE.SphereGeometry(0.105, 10, 8), materials.hair, 0, 1.98, 0.2);
    mesh(fallback, new THREE.SphereGeometry(0.075, 10, 8), materials.skin, -0.24, 2.07, 0);
    mesh(fallback, new THREE.SphereGeometry(0.075, 10, 8), materials.skin, 0.24, 2.07, 0);

    const vest = mesh(fallback, new THREE.BoxGeometry(0.48, 0.7, 0.13), materials.vest, 0, 1.35, -0.16);
    vest.rotation.x = -0.04;
    mesh(fallback, new THREE.BoxGeometry(0.42, 0.52, 0.23), materials.leather, 0, 1.42, 0.25);
    mesh(fallback, new THREE.BoxGeometry(0.36, 0.17, 0.05), materials.wrap, 0, 1.69, 0.39);
    for (const side of [-1, 1]) {
      const strap = mesh(fallback, new THREE.BoxGeometry(0.075, 0.78, 0.08), materials.wrap, side * 0.19, 1.37, -0.22);
      strap.rotation.z = side * -0.12;
      mesh(fallback, new THREE.BoxGeometry(0.065, 0.72, 0.07), materials.wrap, side * 0.17, 1.42, 0.39);
      mesh(fallback, new THREE.BoxGeometry(0.16, 0.2, 0.08), materials.leather, side * 0.3, 1.23, -0.12);
    }
    mesh(fallback, new THREE.BoxGeometry(0.57, 0.1, 0.34), materials.leather, 0, 0.91, 0);
    mesh(fallback, new THREE.BoxGeometry(0.13, 0.12, 0.035), materials.wrap, 0, 0.91, -0.19);
    mesh(fallback, new THREE.BoxGeometry(0.48, 0.09, 0.15), materials.wrap, 0, 1.75, 0);

    const leftLeg = this.createLeg(fallback, -1, materials, mesh);
    const rightLeg = this.createLeg(fallback, 1, materials, mesh);
    const leftArm = this.createArm(fallback, -1, materials, mesh, false);
    const rightArm = this.createArm(fallback, 1, materials, mesh, true);
    rightArm.hand.add(this.createRifle());
    fallback.userData.limbs = { leftLeg, rightLeg, leftArm, rightArm };
    return fallback;
  }

  createLeg(parent, side, materials, addMesh) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15, 0.68, 0);
    addMesh(hip, new THREE.CapsuleGeometry(0.14, 0.33, 4, 8), materials.pants, 0, -0.2, 0);
    const knee = new THREE.Group();
    knee.position.y = -0.36;
    hip.add(knee);
    addMesh(knee, new THREE.SphereGeometry(0.13, 10, 8), materials.leather, 0, 0, -0.015);
    addMesh(knee, new THREE.CapsuleGeometry(0.115, 0.34, 4, 8), materials.pants, 0, -0.19, 0);
    addMesh(knee, new THREE.BoxGeometry(0.23, 0.14, 0.37), materials.leather, 0, -0.39, -0.045);
    parent.add(hip);
    return hip;
  }

  createArm(parent, side, materials, addMesh, holdingRifle) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.35, 1.61, 0);
    shoulder.rotation.x = holdingRifle ? 0.7 : 0;
    addMesh(shoulder, new THREE.SphereGeometry(0.17, 12, 10), materials.vest, 0, -0.02, 0);
    addMesh(shoulder, new THREE.CapsuleGeometry(0.12, 0.32, 4, 8), materials.shirt, 0, -0.2, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, holdingRifle ? -0.08 : 0);
    elbow.rotation.x = holdingRifle ? -0.15 : 0;
    shoulder.add(elbow);
    addMesh(elbow, new THREE.CapsuleGeometry(0.095, 0.3, 4, 8), materials.skin, 0, -0.17, 0);
    addMesh(elbow, new THREE.BoxGeometry(0.22, 0.12, 0.22), materials.leather, 0, -0.05, 0);
    const hand = new THREE.Group();
    hand.position.set(0, -0.33, holdingRifle ? -0.12 : 0);
    elbow.add(hand);
    addMesh(hand, new THREE.SphereGeometry(0.095, 10, 8), materials.skin, 0, -0.025, 0);
    parent.add(shoulder);
    return { shoulder, elbow, hand };
  }

  createRifle() {
    const rifle = new THREE.Group();
    const receiver = new THREE.MeshStandardMaterial({ color: '#565a56', metalness: 0.72, roughness: 0.38 });
    const stock = new THREE.MeshStandardMaterial({ color: '#765239', roughness: 0.82 });
    const brass = new THREE.MeshStandardMaterial({ color: '#d2a15f', metalness: 0.58, roughness: 0.4 });
    const add = (geometry, material, x, y, z, rotationX = 0) => {
      const piece = new THREE.Mesh(geometry, material);
      piece.position.set(x, y, z);
      piece.rotation.x = rotationX;
      piece.castShadow = true;
      piece.receiveShadow = true;
      rifle.add(piece);
    };

    add(new THREE.BoxGeometry(0.15, 0.15, 0.42), receiver, 0, 0, -0.16);
    add(new THREE.BoxGeometry(0.14, 0.12, 0.2), stock, 0, 0, 0.16);
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 10), receiver, 0, 0.015, -0.61, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.054, 0.054, 0.09, 10), brass, 0, 0.015, -0.88, Math.PI / 2);
    add(new THREE.BoxGeometry(0.09, 0.25, 0.11), stock, 0, -0.17, -0.03, -0.18);
    add(new THREE.BoxGeometry(0.12, 0.22, 0.16), receiver, 0, -0.17, -0.21, -0.1);
    add(new THREE.BoxGeometry(0.1, 0.055, 0.28), receiver, 0, 0.1, -0.23);
    add(new THREE.BoxGeometry(0.035, 0.07, 0.04), brass, 0, 0.16, -0.3);
    rifle.rotation.y = -0.5;
    rifle.scale.setScalar(1.1);
    return rifle;
  }

  setShadows(root) {
    root.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }

  useCharacterModel(gltf) {
    const model = gltf.scene;
    const bounds = new THREE.Box3().setFromObject(model, true);
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) {
      console.error(`${MODEL_PATH} has no measurable height; keeping the placeholder runner.`);
      return;
    }
    this.baseModelScale = 2.15 / size.y;
    model.scale.setScalar(this.baseModelScale);
    model.position.y = -bounds.min.y * this.baseModelScale;
    model.rotation.y = Math.PI;
    this.setShadows(model);
    this.fallback.visible = false;
    this.modelRifle.visible = true;
    this.avatar.add(model);
    this.rifleHand = model.getObjectByName('Wrist.R');
    this.updateModelRifle();

    this.mixer = new THREE.AnimationMixer(model);
    const clips = gltf.animations || [];
    const clipFor = (terms) => clips.find((clip) => terms.some((term) => clip.name.toLowerCase().includes(term)));
    const run = clipFor(['run', 'running', 'walk']) || clips[0];
    const jump = clipFor(['jump']);
    const slide = clipFor(['slide', 'crouch']);
    const fall = clipFor(['fall', 'death']);
    if (!run) console.warn(`${MODEL_PATH} has no animation clips; using the animated root pose fallback.`);
    if (!jump || !slide) {
      console.info(`${MODEL_PATH} does not contain every run/jump/slide clip; missing actions use the runner's motion pose.`);
    }
    this.actions.run = run ? this.mixer.clipAction(run) : null;
    this.actions.jump = jump ? this.mixer.clipAction(jump) : null;
    this.actions.slide = slide ? this.mixer.clipAction(slide) : null;
    this.actions.fall = fall ? this.mixer.clipAction(fall) : null;
    this.playAnimation('run');
  }

  playAnimation(name, once = false) {
    const action = this.actions[name] || this.actions.run;
    if (!action || action === this.activeAction) return;
    if (once) {
      action.reset();
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    } else {
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.clampWhenFinished = false;
    }
    action.enabled = true;
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1);
    if (this.activeAction) action.crossFadeFrom(this.activeAction, 0.18, true);
    action.play();
    this.activeAction = action;
  }

  moveLane(direction) {
    if (direction !== -1 && direction !== 1) return;
    this.lane = THREE.MathUtils.clamp(this.lane + direction, -1, 1);
  }

  jump() {
    if (this.position.y <= 0.02) {
      this.jumpVelocity = 8.2;
      this.slideRemaining = 0;
      this.playAnimation('jump', true);
    }
  }

  slide() {
    if (this.position.y <= 0.02) {
      this.slideRemaining = 0.8;
      this.playAnimation('slide');
    }
  }

  get isSliding() {
    return this.slideRemaining > 0;
  }

  updateModelRifle() {
    if (!this.rifleHand) return;
    this.group.updateMatrixWorld(true);
    const handPosition = this.rifleHand.getWorldPosition(new THREE.Vector3());
    this.avatar.worldToLocal(handPosition);
    this.modelRifle.position.copy(handPosition);
    this.modelRifle.position.x += 0.16;
    this.modelRifle.position.y += 0.17;
    this.modelRifle.position.z += 0.06;
  }

  update(delta, speed) {
    this.runTime += delta * (5.5 + speed * 0.22);
    const targetX = this.lane * LANE_SPACING;
    this.position.x += (targetX - this.position.x) * Math.min(1, delta * 11);

    if (this.jumpVelocity !== 0 || this.position.y > 0) {
      this.position.y = Math.max(0, this.position.y + this.jumpVelocity * delta);
      this.jumpVelocity = this.position.y === 0 ? 0 : this.jumpVelocity - 21 * delta;
    }

    this.slideRemaining = Math.max(0, this.slideRemaining - delta);
    this.avatar.scale.y += ((this.isSliding ? 0.66 : 1) - this.avatar.scale.y) * Math.min(1, delta * 14);
    if (this.mixer) {
      this.mixer.update(delta);
      if (!this.isSliding && this.position.y === 0) this.playAnimation('run');
      this.updateModelRifle();
    } else {
      const stride = this.isSliding || this.position.y > 0 ? 0 : Math.sin(this.runTime * 2) * 0.7;
      const limbs = this.fallback.userData.limbs;
      limbs.leftLeg.rotation.x = stride;
      limbs.rightLeg.rotation.x = -stride;
      limbs.leftArm.shoulder.rotation.x = -stride * 0.55;
      limbs.rightArm.shoulder.rotation.x = 0.7 + Math.sin(this.runTime) * 0.035;
    }
  }

  fall() {
    this.isFalling = true;
    this.fallTime = 0;
    this.playAnimation('fall', true);
  }

  updateFall(delta) {
    if (!this.isFalling) return;
    this.fallTime += delta;
    this.group.rotation.z = -Math.min(1.2, this.fallTime * 2);
    this.group.position.y = Math.max(-0.45, -this.fallTime * 0.45);
    if (this.mixer) this.mixer.update(delta);
  }

  reset() {
    this.lane = 0;
    this.position.set(0, 0, 2);
    this.group.rotation.set(0, 0, 0);
    this.avatar.scale.set(1, 1, 1);
    this.jumpVelocity = 0;
    this.slideRemaining = 0;
    this.runTime = 0;
    this.fallTime = 0;
    this.isFalling = false;
    this.playAnimation('run');
  }
}
