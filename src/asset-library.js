import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';

export class AssetLibrary {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    this.textureLoader = new THREE.TextureLoader();
  }

  loadGLB(path) {
    return new Promise((resolve) => {
      this.gltfLoader.load(
        path,
        resolve,
        undefined,
        (error) => {
          console.error(`Could not load ${path}; using placeholder geometry.`, error);
          resolve(null);
        }
      );
    });
  }

  loadTexture(path) {
    return new Promise((resolve) => {
      this.textureLoader.load(
        path,
        resolve,
        undefined,
        (error) => {
          console.error(`Could not load ${path}; using the plain stone material.`, error);
          resolve(null);
        }
      );
    });
  }
}
