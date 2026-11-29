import * as THREE from "three";
import type { DimSumId } from "../game/constants";
import { DIM_SUM } from "../game/constants";

/**
 * Ten hand-modelled dim sum, each assembled from primitives so the whole
 * catalogue ships without a single 3D asset file.
 */

const mat = (
  color: number | string,
  roughness = 0.62,
  extra: THREE.MeshStandardMaterialParameters = {},
): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, ...extra });

const M = {
  wheat: mat("#f6e9d8", 0.5),
  wheatShade: mat("#e6d3bd", 0.55),
  shrimp: mat("#ff8b5e", 0.42),
  siuMaiSkin: mat("#f0c04a", 0.62),
  siuMaiTop: mat("#a85732", 0.7),
  roe: mat("#ff7a2f", 0.4),
  bun: mat("#f4ebdc", 0.66),
  bbq: mat("#9c3b22", 0.6),
  custardBun: mat("#f3cf7e", 0.6),
  gold: mat("#f2b945", 0.35, { metalness: 0.35 }),
  tartShell: mat("#d8a05d", 0.72),
  custard: mat("#ffb63f", 0.28),
  brownCake: mat("#8b5a2b", 0.75),
  brownCakeTop: mat("#a9743a", 0.7),
  claw: mat("#7d3823", 0.62),
  sauce: mat("#4c1f12", 0.35),
  riceRoll: mat("#f6f1e3", 0.42),
  soy: mat("#3b2515", 0.3),
  scallion: mat("#5f8f3a", 0.6),
  roll: mat("#d69840", 0.55),
  rollDark: mat("#a86c22", 0.6),
} as const;

// These materials are shared by every instance, so never dispose them.
Object.values(M).forEach((material) => {
  material.userData.shared = true;
});

function mesh(
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number] = [0, 0, 0],
): THREE.Mesh {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...position);
  return m;
}

function harGow(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.34, 24, 16), M.wheatShade, [0, 0.14, 0]));
  const body = mesh(new THREE.SphereGeometry(0.32, 26, 18), M.wheat, [0, 0.19, 0]);
  body.scale.set(1.06, 0.66, 1);
  g.add(body);
  // hint of shrimp through the translucent wrapper
  const filling = mesh(new THREE.SphereGeometry(0.15, 16, 12), M.shrimp, [0, 0.2, 0.02]);
  filling.scale.set(1.2, 0.6, 1);
  g.add(filling);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const pleat = mesh(new THREE.CapsuleGeometry(0.028, 0.1, 4, 8), M.wheatShade);
    pleat.position.set(Math.cos(a) * 0.2, 0.31, Math.sin(a) * 0.18);
    pleat.rotation.set(Math.PI / 2.4, -a, 0);
    g.add(pleat);
  }
  return g;
}

function siuMai(): THREE.Group {
  const g = new THREE.Group();
  const skin = mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.26, 24), M.siuMaiSkin, [0, 0.13, 0]);
  g.add(skin);
  const frill = mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.05, 24, 1, true), M.siuMaiSkin, [0, 0.27, 0]);
  g.add(frill);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const ridge = mesh(new THREE.BoxGeometry(0.02, 0.24, 0.05), M.siuMaiSkin);
    ridge.position.set(Math.cos(a) * 0.27, 0.14, Math.sin(a) * 0.27);
    ridge.rotation.y = -a;
    g.add(ridge);
  }
  const top = mesh(new THREE.SphereGeometry(0.21, 18, 12), M.siuMaiTop, [0, 0.28, 0]);
  top.scale.set(1, 0.62, 1);
  g.add(top);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    g.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), M.roe, [Math.cos(a) * 0.09, 0.38, Math.sin(a) * 0.09]));
  }
  return g;
}

function charSiuBao(): THREE.Group {
  const g = new THREE.Group();
  const bun = mesh(new THREE.SphereGeometry(0.31, 26, 18), M.bun, [0, 0.2, 0]);
  bun.scale.set(1, 0.86, 1);
  g.add(bun);
  const filling = mesh(new THREE.SphereGeometry(0.1, 14, 10), M.bbq, [0, 0.42, 0]);
  filling.scale.set(1, 0.5, 1);
  g.add(filling);
  // the split top: three petals peeled open
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const petal = mesh(new THREE.ConeGeometry(0.1, 0.16, 10), M.bun);
    petal.position.set(Math.cos(a) * 0.12, 0.45, Math.sin(a) * 0.12);
    petal.rotation.set(Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9);
    g.add(petal);
  }
  return g;
}

function custardBun(): THREE.Group {
  const g = new THREE.Group();
  const bun = mesh(new THREE.SphereGeometry(0.28, 26, 18), M.custardBun, [0, 0.19, 0]);
  bun.scale.set(1, 0.82, 1);
  g.add(bun);
  const swirl = mesh(new THREE.TorusGeometry(0.085, 0.026, 8, 20), M.gold, [0, 0.36, 0]);
  swirl.rotation.x = Math.PI / 2;
  g.add(swirl);
  g.add(mesh(new THREE.SphereGeometry(0.04, 12, 10), M.gold, [0, 0.38, 0]));
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    g.add(
      mesh(new THREE.SphereGeometry(0.012, 6, 6), M.gold, [
        Math.cos(a) * 0.16,
        0.34 - Math.sin(i) * 0.03,
        Math.sin(a) * 0.16,
      ]),
    );
  }
  return g;
}

function eggTart(): THREE.Group {
  const g = new THREE.Group();
  const shell = mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.17, 26), M.tartShell, [0, 0.085, 0]);
  g.add(shell);
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const flute = mesh(new THREE.CapsuleGeometry(0.022, 0.14, 4, 6), M.tartShell);
    flute.position.set(Math.cos(a) * 0.29, 0.09, Math.sin(a) * 0.29);
    flute.rotation.z = Math.cos(a) * 0.12;
    flute.rotation.x = Math.sin(a) * 0.12;
    g.add(flute);
  }
  const custard = mesh(new THREE.CylinderGeometry(0.255, 0.235, 0.05, 26), M.custard, [0, 0.185, 0]);
  g.add(custard);
  return g;
}

function maLaiGo(): THREE.Group {
  const g = new THREE.Group();
  const cake = mesh(new THREE.BoxGeometry(0.46, 0.28, 0.46), M.brownCake, [0, 0.14, 0]);
  g.add(cake);
  g.add(mesh(new THREE.BoxGeometry(0.47, 0.03, 0.47), M.brownCakeTop, [0, 0.285, 0]));
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    g.add(
      mesh(new THREE.SphereGeometry(0.018, 8, 6), M.brownCakeTop, [
        Math.cos(a) * 0.16,
        0.11 + (i % 3) * 0.06,
        Math.sin(a) * 0.23,
      ]),
    );
  }
  return g;
}

function phoenixClaws(): THREE.Group {
  const g = new THREE.Group();
  const sauce = mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.05, 22), M.sauce, [0, 0.025, 0]);
  g.add(sauce);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const claw = new THREE.Group();
    const lower = mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.2, 10), M.claw, [0, 0.06, 0]);
    const knuckle = mesh(new THREE.SphereGeometry(0.05, 10, 8), M.claw, [0.02, 0.17, 0]);
    const toe = mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.16, 10), M.claw, [0.09, 0.23, 0]);
    toe.rotation.z = -0.9;
    claw.add(lower, knuckle, toe);
    claw.position.set(Math.cos(a) * 0.19, 0.05, Math.sin(a) * 0.19);
    claw.rotation.y = -a;
    g.add(claw);
  }
  return g;
}

function cheungFun(): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i += 1) {
    const roll = mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.48, 18), M.riceRoll, [
      0,
      0.11,
      (i - 1) * 0.16,
    ]);
    roll.rotation.z = Math.PI / 2;
    g.add(roll);
    const wrap = mesh(new THREE.TorusGeometry(0.106, 0.014, 6, 16), M.wheatShade, [
      0.12,
      0.11,
      (i - 1) * 0.16,
    ]);
    wrap.rotation.y = Math.PI / 2;
    g.add(wrap);
  }
  const soy = mesh(new THREE.BoxGeometry(0.42, 0.012, 0.4), M.soy, [0, 0.205, 0]);
  g.add(soy);
  for (let i = 0; i < 5; i += 1) {
    g.add(
      mesh(new THREE.BoxGeometry(0.05, 0.014, 0.02), M.scallion, [
        -0.15 + i * 0.075,
        0.215,
        (i % 2 ? 0.08 : -0.06),
      ]),
    );
  }
  return g;
}

function springRoll(): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 2; i += 1) {
    const x = i === 0 ? -0.12 : 0.12;
    const roll = mesh(new THREE.CylinderGeometry(0.098, 0.088, 0.44, 16), M.roll, [x, 0.1, 0]);
    roll.rotation.x = Math.PI / 2;
    roll.rotation.z = 0.04 * (i ? 1 : -1);
    g.add(roll);
    g.add(mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.012, 16), M.rollDark, [x, 0.1, 0.22]));
    g.add(mesh(new THREE.CylinderGeometry(0.094, 0.094, 0.012, 16), M.rollDark, [x, 0.1, -0.22]));
  }
  return g;
}

function xiaoLongBao(): THREE.Group {
  const g = new THREE.Group();
  const bun = mesh(new THREE.SphereGeometry(0.27, 26, 18), M.wheat, [0, 0.19, 0]);
  bun.scale.set(1, 0.84, 1);
  g.add(bun);
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * Math.PI * 2;
    const pleat = mesh(new THREE.ConeGeometry(0.022, 0.13, 6), M.wheatShade);
    pleat.position.set(Math.cos(a) * 0.15, 0.35, Math.sin(a) * 0.15);
    pleat.rotation.set(-Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
    g.add(pleat);
  }
  const knot = mesh(new THREE.SphereGeometry(0.035, 12, 10), M.wheatShade, [0, 0.395, 0]);
  knot.scale.set(1, 0.7, 1);
  g.add(knot);
  return g;
}

const BUILDERS: Record<DimSumId, () => THREE.Group> = {
  "har-gow": harGow,
  "siu-mai": siuMai,
  "char-siu-bao": charSiuBao,
  "custard-bun": custardBun,
  "egg-tart": eggTart,
  "ma-lai-go": maLaiGo,
  "phoenix-claws": phoenixClaws,
  "cheung-fun": cheungFun,
  "spring-roll": springRoll,
  "xiao-long-bao": xiaoLongBao,
};

/** A fresh dim sum model, sitting on y = 0 and about 1.1 units across. */
export function createDimSum(id: DimSumId): THREE.Group {
  const group = BUILDERS[id]();
  group.name = `dimsum-${id}`;
  group.rotation.y = (id.length * 1.7) % (Math.PI * 2);
  return group;
}

/**
 * Render every dim sum once into a small offscreen renderer and hand back data
 * URLs for the codex cards. Safe to call more than once; failures are silent.
 */
export function renderDimSumThumbnails(size = 168): Record<string, string> {
  const out: Record<string, string> = {};
  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(size, size, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0.9, 1.05, 1.55);
    camera.lookAt(0, 0.18, 0);

    scene.add(new THREE.HemisphereLight(0xfff0d0, 0x3a1f10, 1.5));
    const key = new THREE.DirectionalLight(0xffd9a0, 2.4);
    key.position.set(2, 3, 2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffb066, 1.1);
    rim.position.set(-2, 1.2, -2);
    scene.add(rim);

    for (const item of DIM_SUM) {
      const model = createDimSum(item.id);
      scene.add(model);
      renderer.render(scene, camera);
      out[item.id] = renderer.domElement.toDataURL("image/png");
      scene.remove(model);
      model.traverse((child) => {
        const asMesh = child as THREE.Mesh;
        if (asMesh.isMesh) {
          asMesh.geometry.dispose();
          const material = asMesh.material;
          if (Array.isArray(material)) material.forEach((m) => m.dispose());
          else material.dispose();
        }
      });
    }
  } catch {
    return out;
  } finally {
    renderer?.dispose();
  }
  return out;
}
