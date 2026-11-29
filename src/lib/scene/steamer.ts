import * as THREE from "three";
import type { DimSumId } from "../game/constants";
import { TUNING } from "../game/constants";
import { createDimSum } from "./dimsum";

/**
 * One bamboo steamer basket with a dim sum sitting inside. Built around the
 * origin with its base at y = 0 so the stack logic can place it directly.
 *
 * The wall is a real solid shell — an outer face, an inner face and a capped
 * top/bottom edge — so no camera angle can see through the basket. A single
 * open-ended cylinder renders the far wall with its back face culled, which is
 * exactly what made the sides look transparent.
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

/** Wall thickness in world units, kept visibly thick as the basket shrinks. */
function wallThickness(radius: number): number {
  return THREE.MathUtils.clamp(radius * 0.075, 0.022, 0.1);
}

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
    side: THREE.FrontSide,
  });

  // A touch darker inside the basket so the cavity reads as depth, not a hole.
  const cavityMaterial = new THREE.MeshStandardMaterial({
    map: bamboo,
    color: 0xc9ac84,
    roughness: 0.88,
    side: THREE.BackSide,
  });

  const thickness = wallThickness(radius);
  const bodyBottom = h * 0.07;
  const bodyTop = h * 0.93;
  const bodyHeight = bodyTop - bodyBottom;
  const outerTop = radius;
  const outerBottom = radius * 0.965;
  const innerTop = outerTop - thickness;
  const innerBottom = outerBottom - thickness;

  /** Inner wall radius at a given height inside the basket. */
  const innerRadiusAt = (y: number): number => {
    const t = THREE.MathUtils.clamp((y - bodyBottom) / bodyHeight, 0, 1);
    return innerBottom + (innerTop - innerBottom) * t;
  };

  // outer face of the wall
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(outerTop, outerBottom, bodyHeight, 48, 1, true),
    bodyMaterial,
  );
  body.name = "steamer-wall";
  body.position.y = h * 0.5;
  group.add(body);

  // inner face of the wall (normals turned inward so the cavity stays solid)
  const lining = new THREE.Mesh(
    new THREE.CylinderGeometry(innerTop, innerBottom, bodyHeight, 48, 1, true),
    cavityMaterial,
  );
  lining.name = "steamer-lining";
  lining.position.y = h * 0.5;
  group.add(lining);

  // top edge of the wall, closing the gap between outer and inner face
  const topEdge = new THREE.Mesh(
    new THREE.RingGeometry(innerTop, outerTop, 48, 1),
    bodyMaterial,
  );
  topEdge.name = "steamer-top-edge";
  topEdge.rotation.x = -Math.PI / 2;
  topEdge.position.y = bodyTop;
  group.add(topEdge);

  // bottom edge of the wall
  const bottomEdge = new THREE.Mesh(
    new THREE.RingGeometry(innerBottom, outerBottom, 48, 1),
    bodyMaterial,
  );
  bottomEdge.name = "steamer-bottom-edge";
  bottomEdge.rotation.x = Math.PI / 2;
  bottomEdge.position.y = bodyBottom;
  group.add(bottomEdge);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.93, radius * 0.9, h * 0.16, 40),
    baseMaterial,
  );
  base.name = "steamer-base";
  base.position.y = h * 0.08;
  group.add(base);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.995, h * 0.1, 10, 48),
    rimMaterial,
  );
  rim.name = "steamer-rim";
  rim.position.y = h * 0.9;
  rim.rotation.x = Math.PI / 2;
  group.add(rim);

  const foot = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.94, h * 0.055, 8, 36),
    rimMaterial,
  );
  foot.name = "steamer-foot";
  foot.position.y = h * 0.05;
  foot.rotation.x = Math.PI / 2;
  group.add(foot);

  // the bamboo mat the dim sum rests on: overlap the lining so no sliver of
  // background can show through the seam.
  const floorRadius = innerRadiusAt(h * 0.2) + 0.008;
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(floorRadius, floorRadius, h * 0.06, 40),
    innerMaterial,
  );
  inner.name = "steamer-mat";
  inner.position.y = h * 0.2;
  group.add(inner);

  const food = createDimSum(dimSum);
  const scale = (radius / 0.62) * 0.86;
  food.scale.setScalar(scale);
  food.name = "steamer-food";
  food.position.y = h * 0.22;
  group.add(food);

  return group;
}

/** Free every geometry and material a steamer owns. */
export function disposeSteamer(group: THREE.Object3D): void {
  const disposed = new Set<THREE.Material>();
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry.dispose();
      const material = mesh.material;
      const list = Array.isArray(material) ? material : [material];
      for (const entry of list) {
        if (entry.userData.shared === true || disposed.has(entry)) continue;
        disposed.add(entry);
        entry.dispose();
      }
    }
  });
}
