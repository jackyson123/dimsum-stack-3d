import * as THREE from "three";
import { paperTexture, shadowTexture, signTexture, softCircleTexture, windowTexture, woodTexture } from "./textures";

/**
 * The world around the stack: a warm Hong Kong teahouse at the bottom, and the
 * Victoria Harbour skyline at the top. `setProgress` crossfades one into the
 * other as the camera climbs with the tower.
 */

export const FLOOR_Y = -0.78;
export const CEILING_Y = 13.4;

const warmFog = new THREE.Color("#2a170e");
const nightFog = new THREE.Color("#050a15");
const warmSky = new THREE.Color("#1c0f07");
const nightSky = new THREE.Color("#03060d");

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (edge0: number, edge1: number, v: number) => {
  const t = clamp01((v - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export interface Environment {
  group: THREE.Group;
  lights: THREE.Object3D[];
  setProgress: (p: number) => void;
  update: (elapsed: number, cameraY: number) => void;
  /** Cached height where the transition is complete. */
  readonly skyProgress: number;
  dispose: () => void;
}

function createLantern(y: number, angle: number, radius: number, lights: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, Math.max(0.5, CEILING_Y - y), 6),
    new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.9 }),
  );
  cord.position.set(0, (CEILING_Y - y) / 2, 0);
  g.add(cord);

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xc22a16,
    emissive: new THREE.Color("#ff4a1c"),
    emissiveIntensity: 0.55,
    roughness: 0.55,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 16), bodyMaterial);
  body.scale.set(1, 1.2, 1);
  g.add(body);

  const capMaterial = new THREE.MeshStandardMaterial({ color: 0xd8a34a, roughness: 0.5, metalness: 0.4 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 14), capMaterial);
  top.position.y = 0.42;
  g.add(top);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 14), capMaterial);
  bottom.position.y = -0.4;
  g.add(bottom);
  for (let i = 0; i < 3; i += 1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.018, 6, 22), capMaterial);
    ring.position.y = -0.18 + i * 0.18;
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1, 1, 1);
    g.add(ring);
  }

  const light = new THREE.PointLight(0xff8a3d, 9, 11, 2);
  light.position.set(0, -0.05, 0);
  g.add(light);
  lights.push(light);

  g.position.set(x, y, z);
  return g;
}

function createTeaTable(
  x: number,
  z: number,
  wood: THREE.Texture,
  shadow: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: wood, color: 0xffffff, roughness: 0.62 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.1, 36), woodMat);
  top.position.y = FLOOR_Y + 0.78;
  g.add(top);

  const edge = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.045, 6, 40),
    new THREE.MeshStandardMaterial({ color: 0x3b2312, roughness: 0.5 }),
  );
  edge.position.y = FLOOR_Y + 0.78;
  edge.rotation.x = Math.PI / 2;
  g.add(edge);

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.3, 0.78, 12),
    new THREE.MeshStandardMaterial({ color: 0x37200f, roughness: 0.8 }),
  );
  pedestal.position.y = FLOOR_Y + 0.39;
  g.add(pedestal);

  const shadowDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.6),
    new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
  );
  shadowDecal.rotation.x = -Math.PI / 2;
  shadowDecal.position.y = FLOOR_Y + 0.012;
  g.add(shadowDecal);

  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf2ead9, roughness: 0.35 });
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.14, 12, 1, true), porcelain);
    cup.position.set(Math.cos(a) * 0.85, FLOOR_Y + 0.9, Math.sin(a) * 0.85);
    g.add(cup);
    const tea = new THREE.Mesh(
      new THREE.CircleGeometry(0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0x8a5418, roughness: 0.25 }),
    );
    tea.rotation.x = -Math.PI / 2;
    tea.position.set(Math.cos(a) * 0.85, FLOOR_Y + 0.88, Math.sin(a) * 0.85);
    g.add(tea);
  }

  const teapot = new THREE.Group();
  const potBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 12), porcelain);
  potBody.scale.set(1.2, 0.85, 1);
  teapot.add(potBody);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), porcelain);
  lid.position.y = 0.22;
  teapot.add(lid);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.34, 8), porcelain);
  spout.position.set(0.36, 0.06, 0);
  spout.rotation.z = -1.05;
  teapot.add(spout);
  teapot.position.set(0, FLOOR_Y + 0.95, 0);
  g.add(teapot);

  const stoolMat = new THREE.MeshStandardMaterial({ color: 0x4a2c17, roughness: 0.85 });
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.9;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.1, 14), stoolMat);
    seat.position.set(Math.cos(a) * 2.1, FLOOR_Y + 0.55, Math.sin(a) * 2.1);
    g.add(seat);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 8), stoolMat);
    leg.position.set(Math.cos(a) * 2.1, FLOOR_Y + 0.27, Math.sin(a) * 2.1);
    g.add(leg);
  }

  g.position.set(x, 0, z);
  return g;
}

function createHarbour(windows: THREE.Texture): { group: THREE.Group; beacons: THREE.Mesh[] } {
  const group = new THREE.Group();
  const beacons: THREE.Mesh[] = [];

  const buildingMaterials: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 26; i += 1) {
    const width = 5 + Math.random() * 6;
    const depth = 5 + Math.random() * 6;
    const height = 9 + Math.pow(Math.random(), 1.6) * 34;
    const x = -118 + i * 9.4 + (Math.random() - 0.5) * 4;
    const z = -86 - Math.random() * 42;
    const tex = windows.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, Math.round(width / 6)), Math.max(1, Math.round(height / 8)));
    const material = new THREE.MeshStandardMaterial({
      color: 0x121c2e,
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.85,
      roughness: 0.8,
      metalness: 0.1,
    });
    buildingMaterials.push(material);
    const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    building.position.set(x, 2 + height / 2, z);
    group.add(building);

    if (height > 30 && i % 3 === 0) {
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff3b2f }),
      );
      beacon.position.set(x, 2 + height + 0.8, z);
      group.add(beacon);
      beacons.push(beacon);
    }
  }

  // IFC-like tower with a lit crown
  const ifc = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 4.2, 44, 4),
    new THREE.MeshStandardMaterial({ color: 0x16233a, roughness: 0.6, metalness: 0.3 }),
  );
  shaft.rotation.y = Math.PI / 4;
  shaft.position.y = 22;
  ifc.add(shaft);
  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 0.6, 4),
    new THREE.MeshBasicMaterial({ color: 0xdff1ff }),
  );
  crown.rotation.y = Math.PI / 4;
  crown.position.y = 44.4;
  ifc.add(crown);
  for (let i = 0; i < 4; i += 1) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 40, 0.3),
      new THREE.MeshBasicMaterial({ color: 0x9fd8ff }),
    );
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    band.position.set(Math.cos(a) * 3.6, 22, Math.sin(a) * 3.6);
    ifc.add(band);
  }
  ifc.position.set(26, 2, -104);
  group.add(ifc);

  // Bank-of-China-ish triangular tower
  const boc = new THREE.Group();
  for (let i = 0; i < 3; i += 1) {
    const prism = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6 - i * 0.5, 3.1 - i * 0.5, 12, 3),
      new THREE.MeshStandardMaterial({
        color: 0x1b2a44,
        roughness: 0.55,
        metalness: 0.35,
        emissive: new THREE.Color("#7fb4ff"),
        emissiveIntensity: 0.12,
      }),
    );
    prism.position.y = 6 + i * 12;
    prism.rotation.y = Math.PI / 6;
    boc.add(prism);
  }
  boc.position.set(-38, 2, -98);
  group.add(boc);

  // City glow
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = 16;
  glowCanvas.height = 128;
  const ctx = glowCanvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0, "rgba(255, 158, 74, 0.55)");
    grad.addColorStop(0.45, "rgba(255, 120, 60, 0.18)");
    grad.addColorStop(1, "rgba(255, 90, 40, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 128);
  }
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 60),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0.9 }),
  );
  glow.position.set(0, 26, -150);
  group.add(glow);

  // Water: a dark band with a few glints
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 130),
    new THREE.MeshStandardMaterial({ color: 0x061322, roughness: 0.35, metalness: 0.5 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 1.2, -120);
  group.add(water);

  // A scatter of near rooftops, so climbing out feels like leaving a building
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x241a16, roughness: 0.9 });
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    const dist = 26 + Math.random() * 20;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(6 + Math.random() * 8, 3 + Math.random() * 5, 6 + Math.random() * 8),
      roofMat,
    );
    roof.position.set(Math.cos(a) * dist, 12 + Math.random() * 6, Math.sin(a) * dist);
    group.add(roof);
  }

  return { group, beacons };
}

function createStars(): THREE.Points {
  const count = 700;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.85);
    const radius = 220 + Math.random() * 60;
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    positions[i * 3 + 1] = Math.cos(phi) * radius * 0.75 + 30;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xdfe9ff,
    size: 1.5,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  return new THREE.Points(geo, material);
}

export function createEnvironment(scene: THREE.Scene): Environment {
  const group = new THREE.Group();
  scene.add(group);

  const wood = woodTexture();
  const paper = paperTexture();
  const shadow = shadowTexture();
  const windows = windowTexture();
  const lights: THREE.Object3D[] = [];

  // ---- room -------------------------------------------------------------
  const room = new THREE.Group();
  group.add(room);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(30, 48),
    new THREE.MeshStandardMaterial({ map: wood, color: 0xa7815a, roughness: 0.8 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  room.add(floor);

  const lazySusan = new THREE.Mesh(
    new THREE.CylinderGeometry(3.25, 3.2, 0.07, 48),
    new THREE.MeshStandardMaterial({ map: wood, color: 0xffd9b0, roughness: 0.5 }),
  );
  lazySusan.position.y = -0.035;
  room.add(lazySusan);
  const lsRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.25, 0.05, 6, 60),
    new THREE.MeshStandardMaterial({ color: 0x2e1a0d, roughness: 0.4, metalness: 0.3 }),
  );
  lsRing.rotation.x = Math.PI / 2;
  lsRing.position.y = 0.005;
  room.add(lsRing);
  const lsStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.8, 0.8, 20),
    new THREE.MeshStandardMaterial({ color: 0x33200f, roughness: 0.8 }),
  );
  lsStem.position.y = FLOOR_Y / 2 - 0.06;
  room.add(lsStem);

  const tableAngles = [2.0, 2.9, 4.0, 4.9, 5.7];
  tableAngles.forEach((angle, index) => {
    const dist = 6.6 + (index % 2) * 1.6;
    room.add(
      createTeaTable(Math.cos(angle) * dist, Math.sin(angle) * dist, wood, shadow),
    );
  });

  const wallMaterial = new THREE.MeshStandardMaterial({
    map: paper,
    color: 0xe6c9a0,
    emissive: new THREE.Color("#ff9d4d"),
    emissiveIntensity: 0.16,
    roughness: 0.95,
    side: THREE.BackSide,
    transparent: true,
    opacity: 1,
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(21, 21, 20, 48, 1, true), wallMaterial);
  wall.position.y = 6;
  room.add(wall);

  // ceiling lattice, fades away as the camera climbs through it
  const ceiling = new THREE.Group();
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.9, transparent: true });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x1c1009, roughness: 0.9, transparent: true });
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 9.6), panelMat);
      panel.position.set(-15 + i * 10, CEILING_Y, -15 + j * 10);
      ceiling.add(panel);
    }
  }
  for (let i = 0; i < 5; i += 1) {
    const beamX = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 42), beamMat);
    beamX.position.set(-20 + i * 10, CEILING_Y - 0.2, 0);
    ceiling.add(beamX);
  }
  room.add(ceiling);

  // dark wooden wainscot under the paper screens
  const wainscot = new THREE.Mesh(
    new THREE.CylinderGeometry(20.85, 20.85, 2.4, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2b180d, roughness: 0.85, side: THREE.BackSide }),
  );
  wainscot.position.y = FLOOR_Y + 1.2;
  room.add(wainscot);
  const wainscotLip = new THREE.Mesh(
    new THREE.TorusGeometry(20.8, 0.12, 6, 60),
    new THREE.MeshStandardMaterial({ color: 0x4a2c17, roughness: 0.7 }),
  );
  wainscotLip.rotation.x = Math.PI / 2;
  wainscotLip.position.y = FLOOR_Y + 2.4;
  room.add(wainscotLip);

  // hanging house sign
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.4, 0.12),
    [
      new THREE.MeshStandardMaterial({ color: 0x2a1709, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x2a1709, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x2a1709, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x2a1709, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.7, emissive: new THREE.Color("#ff9d4d"), emissiveIntensity: 0.18 }),
      new THREE.MeshStandardMaterial({ color: 0x2a1709, roughness: 0.8 }),
    ],
  );
  sign.position.set(-3.4, 4.9, -16.8);
  sign.lookAt(0, 4.9, 0);
  room.add(sign);

  // red banners along the far screens
  const bannerMaterial = new THREE.MeshStandardMaterial({ color: 0xa8261a, roughness: 0.8 });
  [1.3, 2.45, 3.9, 5.15].forEach((angle) => {
    const banner = new THREE.Mesh(new THREE.BoxGeometry(1.25, 3.6, 0.07), bannerMaterial);
    banner.position.set(Math.cos(angle) * 20.3, 4.6, Math.sin(angle) * 20.3);
    banner.lookAt(0, 4.6, 0);
    room.add(banner);
  });

  // teapot and cups on the hero table
  const heroSet = new THREE.Group();
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.32 });
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), porcelain);
  pot.scale.set(1.25, 0.82, 1);
  pot.position.y = 0.24;
  heroSet.add(pot);
  const potLid = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), porcelain);
  potLid.position.y = 0.44;
  heroSet.add(potLid);
  const potHandle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 16), porcelain);
  potHandle.position.set(-0.34, 0.26, 0);
  potHandle.rotation.y = Math.PI / 2;
  heroSet.add(potHandle);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.32, 8), porcelain);
  spout.position.set(0.36, 0.28, 0);
  spout.rotation.z = -1.0;
  heroSet.add(spout);
  for (let i = 0; i < 3; i += 1) {
    const a = 2.2 + i * 0.5;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.15, 12, 1, true), porcelain);
    cup.position.set(Math.cos(a) * 2.25, 0.1, Math.sin(a) * 2.25);
    heroSet.add(cup);
    const tea = new THREE.Mesh(
      new THREE.CircleGeometry(0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0x8a5418, roughness: 0.2 }),
    );
    tea.rotation.x = -Math.PI / 2;
    tea.position.set(Math.cos(a) * 2.25, 0.08, Math.sin(a) * 2.25);
    heroSet.add(tea);
  }
  heroSet.position.set(0, 0.02, 0);
  room.add(heroSet);

  const postMaterial = new THREE.MeshStandardMaterial({ color: 0x3a2213, roughness: 0.82 });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 20, 10), postMaterial);
    post.position.set(Math.cos(a) * 20.4, 1, Math.sin(a) * 20.4);
    room.add(post);
    for (let j = 0; j < 2; j += 1) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 3.6), postMaterial);
      beam.position.set(Math.cos(a) * 19, 4.2 + j * 4.4, Math.sin(a) * 19);
      beam.lookAt(0, 4.2 + j * 4.4, 0);
      beam.rotateY(Math.PI / 2);
      room.add(beam);
    }
  }

  const lanterns = [
    { y: 6.2, angle: 0.75, r: 4.6 },
    { y: 4.6, angle: 2.5, r: 5.4 },
    { y: 7.1, angle: 4.1, r: 4.9 },
    { y: 4.1, angle: 5.4, r: 4.2 },
    { y: 6.6, angle: 3.4, r: 6.6 },
  ];
  lanterns.forEach((entry) => room.add(createLantern(entry.y, entry.angle, entry.r, lights)));

  // ---- harbour ----------------------------------------------------------
  const harbour = createHarbour(windows);
  harbour.group.visible = false;
  group.add(harbour.group);

  const stars = createStars();
  stars.visible = false;
  group.add(stars);

  // Moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(7, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff2d2 }),
  );
  moon.position.set(78, 118, -210);
  moon.visible = false;
  group.add(moon);
  const moonGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: softCircleTexture(),
      color: 0xffe6b0,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  );
  moonGlow.scale.setScalar(46);
  moonGlow.position.copy(moon.position);
  moonGlow.visible = false;
  group.add(moonGlow);

  // ---- lighting ---------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xffe0bc, 0x3a1c0c, 1.35);
  scene.add(hemi);
  lights.push(hemi);

  const key = new THREE.DirectionalLight(0xffd6a2, 2.5);
  key.position.set(7, 15, 9);
  scene.add(key);
  lights.push(key);

  const fill = new THREE.DirectionalLight(0xc7d4ff, 0.42);
  fill.position.set(-9, 6, -10);
  scene.add(fill);
  lights.push(fill);

  const hero = new THREE.SpotLight(0xffbf78, 140, 30, 0.72, 0.7, 1.5);
  hero.position.set(1.6, 11, 4.5);
  hero.target.position.set(0, 0.2, 0);
  scene.add(hero);
  scene.add(hero.target);
  lights.push(hero, hero.target);

  const moonLight = new THREE.DirectionalLight(0xbcd6ff, 0.0);
  moonLight.position.set(40, 80, -60);
  scene.add(moonLight);
  lights.push(moonLight);

  const fog = new THREE.Fog(warmFog.clone(), 34, 120);
  scene.fog = fog;
  scene.background = warmSky.clone();

  let progress = 0;
  const prv = {
    setProgress(p: number) {
      progress = clamp01(p);
      const sky = smooth(0.12, 0.92, progress);

      room.visible = sky < 0.999;
      wallMaterial.opacity = 1 - smooth(0.35, 0.8, progress);
      panelMat.opacity = 1 - smooth(0.4, 0.72, progress);
      beamMat.opacity = 1 - smooth(0.42, 0.74, progress);
      panelMat.depthWrite = panelMat.opacity > 0.5;
      beamMat.depthWrite = beamMat.opacity > 0.5;

      harbour.group.visible = sky > 0.01;
      stars.visible = sky > 0.15;
      moon.visible = sky > 0.25;
      moonGlow.visible = sky > 0.25;
      (stars.material as THREE.PointsMaterial).opacity = smooth(0.25, 0.9, progress);
      moonGlow.material.opacity = 0.5 * smooth(0.25, 0.9, progress);
      moonLight.intensity = 0.9 * sky;

      (scene.background as THREE.Color).copy(warmSky).lerp(nightSky, sky);
      fog.color.copy(warmFog).lerp(nightFog, sky);
      fog.near = 34 + sky * 26;
      fog.far = 120 + sky * 130;
      hemi.intensity = 1.35 - sky * 0.8;
      key.intensity = 2.5 - sky * 1.5;
      fill.intensity = 0.42 + sky * 0.6;
    },
    update(elapsed: number, cameraY: number) {
      // lanterns sway a touch
      room.children.forEach((child) => {
        if (child instanceof THREE.Group && child.children.some((c) => c instanceof THREE.PointLight)) {
          child.rotation.z = Math.sin(elapsed * 0.6 + child.position.x) * 0.012;
        }
      });
      const blink = 0.35 + (Math.sin(elapsed * 2.2) > 0 ? 0.65 : 0);
      harbour.beacons.forEach((beacon) => {
        (beacon.material as THREE.MeshBasicMaterial).color.setRGB(blink, 0.12, 0.08);
      });
      if (cameraY > CEILING_Y + 2 && harbour.group.visible === false) {
        harbour.group.visible = true;
      }
    },
  };

  return {
    group,
    lights,
    setProgress: prv.setProgress,
    update: prv.update,
    get skyProgress() {
      return progress;
    },
    dispose() {
      scene.remove(group);
      scene.remove(hemi);
      scene.remove(key);
      scene.remove(fill);
      scene.remove(moonLight);
      group.traverse((child) => {
        const asMesh = child as THREE.Mesh;
        if (asMesh.isMesh) {
          asMesh.geometry.dispose();
          const material = asMesh.material;
          if (Array.isArray(material)) material.forEach((m) => m.dispose());
          else material.dispose();
        }
      });
      wood.dispose();
      paper.dispose();
      shadow.dispose();
      windows.dispose();
    },
  };
}
