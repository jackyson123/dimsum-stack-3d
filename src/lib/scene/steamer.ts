import * as THREE from "three";
import type { DimSumId } from "../game/constants";
import { TUNING } from "../game/constants";
import { createDimSum } from "./dimsum";

/**
 * One bamboo steamer basket with a dim sum sitting inside. Built around the
 * origin with its base at y = 0 so the stack logic can place it directly.
 */

const innerMaterial = new THREE.MeshStandardMaterial({
  color: 0x3a2414,
  roughness: 0.95,
});

const baseMaterial = new THREE.MeshStandardMaterial({
  color: 0x9a6f3f,
  roughness: 0.85,
});

const rimMaterial = new THREE.MeshStandardMaterial({
  color: 0xb3844b,
  roughness: 0.7,
});

[innerMaterial, baseMaterial, rimMaterial].forEach((material) => {
  material.userData.shared = true;
});

export const STEAMER_HEIGHT = TUNING.steamerHeight;

export function createSteamer(
  radius: number,
  dimSum: DimSumId,
  bamboo: THREE.Texture,
): THREE.Group {
  const group = new THREE.Group();
  const h = STEAMER_HEIGHT;

  const bodyMaterial = new THREE.MeshStandardMaterial({
    map: bamboo,
    color: 0xffffff,
    roughness: 0.82,
  });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.965, h * 0.86, 40, 1, true),
    bodyMaterial,
  );
  body.position.y = h * 0.5;
  group.add(body);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.93, radius * 0.9, h * 0.16, 32),
    baseMaterial,
  );
  base.position.y = h * 0.08;
  group.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.995, h * 0.1, 8, 40), rimMaterial);
  rim.position.y = h * 0.9;
  rim.rotation.x = Math.PI / 2;
  group.add(rim);

  const foot = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.94, h * 0.055, 6, 32), rimMaterial);
  foot.position.y = h * 0.05;
  foot.rotation.x = Math.PI / 2;
  group.add(foot);

  const inner = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius * 0.9, h * 0.06, 28), innerMaterial);
  inner.position.y = h * 0.2;
  group.add(inner);

  const food = createDimSum(dimSum);
  const scale = (radius / 0.62) * 0.86;
  food.scale.setScalar(scale);
  food.position.y = h * 0.22;
  group.add(food);

  return group;
}

/** Free every geometry and material a steamer owns. */
export function disposeSteamer(group: THREE.Object3D): void {
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry.dispose();
      const material = mesh.material;
      if (Array.isArray(material)) {
        material.forEach((m) => m.dispose());
      } else if (material.userData.shared !== true) {
        material.dispose();
      }
    }
  });
}
