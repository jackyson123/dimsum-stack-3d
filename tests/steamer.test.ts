import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { DIM_SUM, TUNING } from "@/lib/game/constants";
import { createSteamer, disposeSteamer, STEAMER_HEIGHT } from "@/lib/scene/steamer";

/**
 * The bamboo steamer wall has to be a solid shell. A single open-ended
 * cylinder (default `FrontSide`) culls its far wall, so the basket looked
 * transparent from the camera — the bug this suite guards against.
 */

const WALL = ["steamer-wall", "steamer-lining", "steamer-top-edge", "steamer-bottom-edge"];

function build(radius: number, dimSum: (typeof DIM_SUM)[number]["id"] = "har-gow"): THREE.Group {
  const steamer = createSteamer(radius, dimSum, new THREE.Texture());
  steamer.updateMatrixWorld(true);
  return steamer;
}

function wallMeshes(group: THREE.Group): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && WALL.includes(mesh.name)) meshes.push(mesh);
  });
  return meshes;
}

/** Ray hits on the wall only, sorted by distance from the ray origin. */
function wallHits(group: THREE.Group, ray: THREE.Raycaster): THREE.Intersection[] {
  return ray
    .intersectObject(group, true)
    .filter((hit) => WALL.includes((hit.object as THREE.Mesh).name));
}

describe("createSteamer", () => {
  it("closes the basket with an outer and an inner wall plus capped edges", () => {
    const group = build(TUNING.baseRadius);
    const meshes = wallMeshes(group);
    const names = meshes.map((mesh) => mesh.name).sort();
    expect(names).toEqual(
      ["steamer-bottom-edge", "steamer-lining", "steamer-top-edge", "steamer-wall"],
    );

    const sides = meshes.map((mesh) => (mesh.material as THREE.MeshStandardMaterial).side);
    expect(sides).toContain(THREE.BackSide);
  });

  it("keeps every wall material opaque and depth-writing", () => {
    for (const radius of [TUNING.baseRadius, 0.9, TUNING.minRadius]) {
      for (const mesh of wallMeshes(build(radius))) {
        const material = mesh.material as THREE.MeshStandardMaterial;
        expect(material.transparent).toBe(false);
        expect(material.opacity).toBe(1);
        expect(material.depthWrite).toBe(true);
        expect(material.alphaTest).toBe(0);
      }
    }
  });

  it("blocks the view through the far wall from every angle", () => {
    const radii = [TUNING.baseRadius, 0.9, TUNING.minRadius];
    for (const radius of radii) {
      const group = build(radius);
      const start = radius + 2;
      // Off-grid angles/heights: a ray aimed exactly down a geometry seam can
      // slip between two triangles without that meaning anything on screen.
      const heights = [0.21, 0.34, 0.49, 0.63, 0.79].map((f) => STEAMER_HEIGHT * f);
      for (let i = 0; i < 24; i += 1) {
        const angle = ((i + 0.37) / 24) * Math.PI * 2;
        for (const y of heights) {
          const origin = new THREE.Vector3(Math.cos(angle) * start, y, Math.sin(angle) * start);
          const direction = new THREE.Vector3(-Math.cos(angle), 0, -Math.sin(angle));
          const hits = wallHits(group, new THREE.Raycaster(origin, direction));
          const near = hits.some((hit) => hit.distance < start);
          const far = hits.some((hit) => hit.distance > start);
          // one hit on the near wall before the axis, one on the far wall after
          expect(near, `near wall missing at r=${radius} angle=${i}`).toBe(true);
          expect(far, `far wall see-through at r=${radius} angle=${i} y=${y}`).toBe(true);
        }
      }
      disposeSteamer(group);
    }
  });

  it("gives every basket the same height and a footprint on its radius", () => {
    const group = build(1.2);
    const box = new THREE.Box3().setFromObject(
      group.getObjectByName("steamer-wall") as THREE.Object3D,
    );
    expect(box.max.y - box.min.y).toBeCloseTo(STEAMER_HEIGHT * 0.86, 5);
    expect(Math.max(-box.min.x, box.max.x)).toBeCloseTo(1.2, 5);
    disposeSteamer(group);
  });
});
