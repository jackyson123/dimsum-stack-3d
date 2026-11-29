import * as THREE from "three";
import { TUNING, type DimSumId } from "../game/constants";
import { StackRun, type Mode, type RunEvent, type RunSnapshot } from "../game/engine";
import { SoundEngine } from "../game/audio";
import { createSteamer, disposeSteamer, STEAMER_HEIGHT } from "./steamer";
import { createEnvironment, FLOOR_Y, type Environment } from "./environment";
import { bambooTexture, shadowTexture, softCircleTexture } from "./textures";

/**
 * Everything you can see: the teahouse, the steamers, the camera climb to
 * Victoria Harbour and the impact effects. The rules live in `StackRun`; this
 * class only renders its state and forwards player input.
 */

const HOVER = 1.28;
const GRAVITY = 26;

export interface SceneCallbacks {
  onSnapshot: (snapshot: RunSnapshot | null) => void;
  onEvent: (event: RunEvent) => void;
}

interface Placed {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  baseY: number;
  squash: number;
  tiltX: number;
  tiltZ: number;
  tiltVX: number;
  tiltVZ: number;
  falling: boolean;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
}

class SoftParticles {
  readonly points: THREE.Points;
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly velocities: Float32Array;
  private readonly lives: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly base: THREE.Color;
  private readonly capacity: number;
  private cursor = 0;

  constructor(capacity: number, texture: THREE.Texture, color: string, size: number, additive: boolean) {
    this.capacity = capacity;
    this.base = new THREE.Color(color);
    this.positions = new Float32Array(capacity * 3);
    this.colors = new Float32Array(capacity * 3);
    this.velocities = new Float32Array(capacity * 3);
    this.lives = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);

    for (let i = 0; i < capacity; i += 1) {
      this.positions[i * 3 + 1] = -4000;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));
    const material = new THREE.PointsMaterial({
      size,
      map: texture,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexColors: true,
      sizeAttenuation: true,
      opacity: 0.9,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
  }

  emit(
    origin: THREE.Vector3,
    count: number,
    options: {
      spread?: number;
      speed?: number;
      rise?: number;
      life?: number;
      direction?: THREE.Vector3;
    } = {},
  ): void {
    const { spread = 0.3, speed = 1.4, rise = 0.8, life = 1.1, direction } = options;
    for (let i = 0; i < count; i += 1) {
      const index = this.cursor % this.capacity;
      this.cursor += 1;
      const i3 = index * 3;
      this.positions[i3] = origin.x + (Math.random() - 0.5) * spread;
      this.positions[i3 + 1] = origin.y + (Math.random() - 0.5) * spread * 0.6;
      this.positions[i3 + 2] = origin.z + (Math.random() - 0.5) * spread;
      const theta = Math.random() * Math.PI * 2;
      const radial = Math.random() * speed;
      this.velocities[i3] = Math.cos(theta) * radial + (direction ? direction.x : 0);
      this.velocities[i3 + 1] = Math.random() * rise + (direction ? direction.y : 0);
      this.velocities[i3 + 2] = Math.sin(theta) * radial + (direction ? direction.z : 0);
      const lifespan = life * (0.6 + Math.random() * 0.7);
      this.lives[index] = lifespan;
      this.maxLife[index] = lifespan;
    }
  }

  update(dt: number, buoyancy = 0): void {
    for (let i = 0; i < this.capacity; i += 1) {
      const i3 = i * 3;
      if (this.lives[i] <= 0) {
        this.colors[i3] = 0;
        this.colors[i3 + 1] = 0;
        this.colors[i3 + 2] = 0;
        this.positions[i3 + 1] = -4000;
        continue;
      }
      this.lives[i] -= dt;
      this.positions[i3] += this.velocities[i3] * dt;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * dt;
      this.positions[i3 + 2] += this.velocities[i3 + 2] * dt;
      this.velocities[i3 + 1] += buoyancy * dt;
      this.velocities[i3] *= 1 - dt * 0.6;
      this.velocities[i3 + 2] *= 1 - dt * 0.6;
      const ratio = Math.max(0, this.lives[i] / this.maxLife[i]);
      const fade = ratio * ratio;
      this.colors[i3] = this.base.r * fade;
      this.colors[i3 + 1] = this.base.g * fade;
      this.colors[i3 + 2] = this.base.b * fade;
    }
    const geometry = this.points.geometry;
    (geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    (geometry.getAttribute("color") as THREE.BufferAttribute).needsUpdate = true;
  }
}

export class GameScene {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly clock = new THREE.Clock();
  private readonly env: Environment;
  private readonly bamboo: THREE.Texture;
  private readonly towerGroup = new THREE.Group();
  private readonly placed: Placed[] = [];

  private readonly guide: THREE.Mesh;
  private readonly shadowDecal: THREE.Mesh;
  private readonly rings: THREE.Mesh[] = [];
  private readonly ringLife: number[] = [];

  private readonly steam: SoftParticles;
  private readonly gold: SoftParticles;
  private readonly dust: SoftParticles;

  private run: StackRun | null = null;
  private active: { group: THREE.Group; radius: number; dimSum: DimSumId } | null = null;
  private attract = true;
  private paused = false;
  private disposed = false;
  private elapsed = 0;
  private shake = 0;
  private snapshotTimer = 0;
  private lastSnapshotJson = "";
  private readonly cameraTarget = new THREE.Vector3(0, 1.2, 0);
  private readonly lookTarget = new THREE.Vector3(0, 1.2, 0);
  private readonly resizeObserver: ResizeObserver;
  private rafId = 0;

  readonly sound: SoundEngine;

  constructor(container: HTMLElement, callbacks: SceneCallbacks, muted = false) {
    this.container = container;
    this.callbacks = callbacks;
    this.sound = new SoundEngine(muted);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 700);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio : 1));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.setAttribute("data-testid", "game-canvas");
    this.renderer.domElement.setAttribute("aria-label", "點心疊疊樂 3D 遊戲畫面");
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.touchAction = "none";
    container.appendChild(this.renderer.domElement);

    this.env = createEnvironment(this.scene);
    this.scene.add(this.towerGroup);

    this.bamboo = bambooTexture();
    const shadow = shadowTexture();
    const soft = softCircleTexture();

    this.guide = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 3, 6, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffcf7a,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.scene.add(this.guide);

    this.shadowDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: shadow,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    this.shadowDecal.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadowDecal);

    for (let i = 0; i < 4; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.045, 8, 48),
        new THREE.MeshBasicMaterial({
          color: 0xffd57a,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.visible = false;
      this.scene.add(ring);
      this.rings.push(ring);
      this.ringLife.push(0);
    }

    this.steam = new SoftParticles(140, soft, "#fff1d6", 0.34, true);
    this.gold = new SoftParticles(90, soft, "#ffcf6a", 0.4, true);
    this.dust = new SoftParticles(110, soft, "#b08a5e", 0.5, true);
    this.scene.add(this.steam.points, this.gold.points, this.dust.points);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();

    this.showAttract();
    if (typeof window !== "undefined") {
      (window as unknown as Record<string, unknown>).__dimsum = {
        snapshot: () => this.run?.snapshot() ?? null,
        phase: () => this.run?.phase ?? (this.attract ? "attract" : "idle"),
        paused: () => this.paused,
        debug: () => this.debug(),
      };
    }
    this.loop();
  }

  // ---------------------------------------------------------------- public

  start(mode: Mode, seed?: number): void {
    this.clearTower();
    this.attract = false;
    this.paused = false;
    this.run = new StackRun(mode, seed);
    this.sound.unlock();
    this.spawnActive();
    this.pushSnapshot(true);
  }

  drop(): boolean {
    if (!this.run || this.paused || this.attract) return false;
    const accepted = this.run.drop();
    if (accepted) {
      this.sound.drop();
      this.pushSnapshot(true);
    }
    return accepted;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  isPaused(): boolean {
    return this.paused;
  }

  menu(): void {
    this.clearTower();
    this.run = null;
    this.showAttract();
    this.pushSnapshot(true);
  }

  setMuted(muted: boolean): void {
    this.sound.setMuted(muted);
  }

  snapshot(): RunSnapshot | null {
    return this.run ? this.run.snapshot() : null;
  }

  /** Diagnostics for tests and visual checks. */
  debug(): Record<string, unknown> {
    const canvas = this.renderer.domElement;
    const gl = this.renderer.getContext();
    return {
      camera: this.camera.position.toArray().map((value) => Number(value.toFixed(3))),
      look: this.lookTarget.toArray().map((value) => Number(value.toFixed(3))),
      skyProgress: Number(this.env.skyProgress.toFixed(3)),
      contextLost: gl.isContextLost(),
      canvas: [canvas.width, canvas.height],
      placed: this.placed.length,
    };
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.clearTower();
    this.env.dispose();
    this.bamboo.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  // ------------------------------------------------------------- internals

  private showAttract(): void {
    this.attract = true;
    this.paused = false;
    const demo: Array<[number, DimSumId]> = [
      [0, "har-gow"],
      [-0.1, "siu-mai"],
      [0.08, "char-siu-bao"],
    ];
    const wide =
      typeof window !== "undefined" &&
      window.innerWidth / Math.max(1, window.innerHeight) > 1.1;
    const baseX = wide ? 2.6 : 0;
    demo.forEach(([offset, id], index) => {
      const group = createSteamer(TUNING.baseRadius, id, this.bamboo);
      group.position.set(baseX + offset, index * STEAMER_HEIGHT, 0);
      this.towerGroup.add(group);
    });
    const active = createSteamer(TUNING.baseRadius, "custard-bun", this.bamboo);
    active.position.set(baseX + 0.55, demo.length * STEAMER_HEIGHT + HOVER * 0.8, 0);
    this.towerGroup.add(active);
    this.active = { group: active, radius: TUNING.baseRadius, dimSum: "custard-bun" };
  }

  private clearTower(): void {
    for (const picked of this.placed) {
      this.towerGroup.remove(picked.group);
      disposeSteamer(picked.group);
    }
    this.placed.length = 0;
    if (this.active) {
      this.towerGroup.remove(this.active.group);
      disposeSteamer(this.active.group);
      this.active = null;
    }
    this.towerGroup.clear();
  }

  private spawnActive(): void {
    if (!this.run) return;
    if (this.active) {
      this.towerGroup.remove(this.active.group);
      disposeSteamer(this.active.group);
      this.active = null;
    }
    const snapshot = this.run.snapshot();
    if (!snapshot.activeDimSum) return;
    const group = createSteamer(this.run.top.r, snapshot.activeDimSum, this.bamboo);
    group.position.set(this.run.activeX, this.run.towerTopY + HOVER, 0);
    this.towerGroup.add(group);
    this.active = { group, radius: this.run.top.r, dimSum: snapshot.activeDimSum };
  }

  private handleEvents(): void {
    if (!this.run) return;
    const events = this.run.drainEvents();
    for (const event of events) {
      if (event.type === "place") {
        if (event.kind === "miss") {
          this.sound.land("miss");
          this.shake = Math.max(this.shake, 0.5);
          this.noteMiss();
          continue;
        }
        const index = this.run.height - 1;
        const footprint = this.run.tower[this.run.height];
        const baseY = index * STEAMER_HEIGHT;
        if (this.active) {
          this.towerGroup.remove(this.active.group);
          disposeSteamer(this.active.group);
          this.active = null;
        }
        const group = createSteamer(footprint.r, event.dimSum, this.bamboo);
        group.position.set(footprint.x, baseY, footprint.z);
        group.scale.set(1.06, 0.8, 1.06);
        this.towerGroup.add(group);
        this.placed.push({
          group,
          baseX: footprint.x,
          baseZ: footprint.z,
          baseY,
          squash: 0.68,
          tiltX: 0,
          tiltZ: 0,
          tiltVX: (Math.random() - 0.5) * 0.42,
          tiltVZ: (Math.random() - 0.5) * 0.42,
          falling: false,
          velocity: new THREE.Vector3(),
          spin: new THREE.Vector3(),
        });

        const impact = new THREE.Vector3(footprint.x, baseY, footprint.z);
        if (event.kind === "perfect") {
          this.sound.land("perfect");
          this.sound.perfect(event.combo);
          this.gold.emit(impact, 26, { spread: 0.5, speed: 2.2, rise: 2.4, life: 0.9 });
          this.spawnRing(impact, footprint.r);
          this.shake = Math.max(this.shake, 0.16);
          if (event.stabilised) {
            this.sound.stabilise();
            this.spawnRing(impact, footprint.r * 1.35);
          }
        } else {
          this.sound.land("good");
          this.dust.emit(impact, 16, { spread: 0.7, speed: 1.4, rise: 0.7, life: 0.7 });
          this.shake = Math.max(this.shake, 0.08);
        }
        this.steam.emit(impact, 8, { spread: footprint.r * 1.3, speed: 0.3, rise: 1.1, life: 1.4 });
        this.pushSnapshot(true);
      } else if (event.type === "topple") {
        this.sound.topple();
        this.startCollapse();
        this.shake = 0.6;
      } else if (event.type === "milestone") {
        this.sound.milestone();
        this.gold.emit(
          new THREE.Vector3(this.run?.top.x ?? 0, this.run?.towerTopY ?? 0, 0),
          30,
          { spread: 1.2, speed: 2.6, rise: 3, life: 1.2 },
        );
      } else if (event.type === "unlock") {
        this.sound.unlockDimSum();
      }
      this.callbacks.onEvent(event);
    }
  }

  private noteMiss(): void {
    if (!this.run || !this.active) return;
    this.active.group.userData.missing = true;
  }

  private spawnRing(at: THREE.Vector3, radius: number): void {
    let slot = 0;
    let oldest = Infinity;
    for (let i = 0; i < this.rings.length; i += 1) {
      if (this.ringLife[i] <= 0) {
        slot = i;
        oldest = -1;
        break;
      }
      if (this.ringLife[i] < oldest) {
        oldest = this.ringLife[i];
        slot = i;
      }
    }
    const ring = this.rings[slot];
    ring.position.set(at.x, at.y + 0.02, at.z);
    ring.visible = true;
    ring.scale.setScalar(Math.max(0.4, radius));
    (ring.material as THREE.MeshBasicMaterial).opacity = 0.85;
    this.ringLife[slot] = 0.55;
  }

  private startCollapse(): void {
    for (const picked of this.placed) {
      picked.falling = true;
      const outward = Math.sign(picked.baseX) || (Math.random() > 0.5 ? 1 : -1);
      picked.velocity.set(
        outward * (0.4 + Math.random() * 1.6),
        1.2 + Math.random() * 2.4,
        (Math.random() - 0.5) * 1.6,
      );
      picked.spin.set(
        (Math.random() - 0.5) * 5,
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 5,
      );
    }
    if (this.active) {
      const missed = this.active;
      this.placed.push({
        group: missed.group,
        baseX: missed.group.position.x,
        baseZ: missed.group.position.z,
        baseY: missed.group.position.y,
        squash: 1,
        tiltX: 0,
        tiltZ: 0,
        tiltVX: 0,
        tiltVZ: 0,
        falling: true,
        velocity: new THREE.Vector3(0.5, 0, 0.3),
        spin: new THREE.Vector3(1.5, 0.4, 2),
      });
      this.active = null;
    }
    this.dust.emit(
      new THREE.Vector3(0, Math.max(0.4, (this.run?.towerTopY ?? 1) * 0.5), 0),
      40,
      { spread: 1.4, speed: 3, rise: 1.4, life: 1.4 },
    );
  }

  private updateGame(dt: number): void {
    const run = this.run;
    if (!run) return;
    if (!this.paused) {
      run.update(dt);
      this.handleEvents();
    }

    if (this.active) {
      const topY = run.towerTopY;
      if (run.phase === "aiming") {
        this.active.group.position.set(
          run.activeX,
          topY + HOVER + Math.sin(this.elapsed * 2.2) * 0.05,
          0,
        );
        this.active.group.rotation.y = Math.sin(this.elapsed * 0.9) * 0.05;
        this.active.group.scale.set(1, 1, 1);
      } else if (run.phase === "falling") {
        const t = run.fallProgress;
        const eased = t * t;
        this.active.group.position.set(
          run.activeX,
          THREE.MathUtils.lerp(topY + HOVER, topY, eased),
          0,
        );
        this.active.group.scale.set(1 - t * 0.04, 1 + t * 0.08, 1 - t * 0.04);
      } else if (run.phase === "collapsing") {
        const p = run.collapseProgress;
        this.active.group.position.y = Math.max(
          FLOOR_Y + 0.2,
          this.active.group.position.y - GRAVITY * 0.28 * dt - p * 0.02,
        );
        this.active.group.rotation.z += dt * 2.4;
        this.active.group.rotation.x += dt * 1.1;
      }
    }

    if (run.phase === "aiming" && !this.active && !this.paused) {
      this.spawnActive();
    }

    if (this.placed.length > 0) {
      for (const picked of this.placed) {
        if (picked.falling) {
          picked.velocity.y -= GRAVITY * dt;
          picked.group.position.x += picked.velocity.x * dt;
          picked.group.position.y += picked.velocity.y * dt;
          picked.group.position.z += picked.velocity.z * dt;
          picked.group.rotation.x += picked.spin.x * dt;
          picked.group.rotation.y += picked.spin.y * dt;
          picked.group.rotation.z += picked.spin.z * dt;
          if (picked.group.position.y < FLOOR_Y + 0.15) {
            picked.group.position.y = FLOOR_Y + 0.15;
            picked.velocity.y = Math.abs(picked.velocity.y) * 0.28;
            picked.velocity.x *= 0.6;
            picked.velocity.z *= 0.6;
            picked.spin.multiplyScalar(0.5);
            if (Math.abs(picked.velocity.y) < 0.6) {
              picked.velocity.y = 0;
              picked.falling = false;
            }
          }
          continue;
        }
        // damped wobble after landing: small fixed sub-steps keep the spring
        // stable even when a slow device hands us a long frame.
        picked.squash += (1 - picked.squash) * Math.min(1, dt * 11);
        const steps = Math.min(6, Math.max(1, Math.ceil(dt / 0.025)));
        const h = dt / steps;
        for (let step = 0; step < steps; step += 1) {
          picked.tiltVX += -picked.tiltX * 110 * h;
          picked.tiltVZ += -picked.tiltZ * 110 * h;
          picked.tiltVX *= 1 - h * 7;
          picked.tiltVZ *= 1 - h * 7;
          picked.tiltX += picked.tiltVX * h;
          picked.tiltZ += picked.tiltVZ * h;
        }
        picked.tiltX = THREE.MathUtils.clamp(picked.tiltX, -0.085, 0.085);
        picked.tiltZ = THREE.MathUtils.clamp(picked.tiltZ, -0.085, 0.085);
        const widen = 1 + (1 - picked.squash) * 0.34;
        picked.group.scale.set(widen, picked.squash, widen);
        picked.group.rotation.x = picked.tiltX;
        picked.group.rotation.z = picked.tiltZ;
        picked.group.position.y = picked.baseY + (1 - picked.squash) * 0.04;
      }
    }

    const top = run.snapshot();
    const topY = top.towerTopY;
    this.guide.position.set(top.topX, topY + 1.5, 0);
    const guideMaterial = this.guide.material as THREE.MeshBasicMaterial;
    guideMaterial.opacity = this.attract ? 0 : 0.13 + Math.sin(this.elapsed * 3) * 0.03;
    this.guide.visible = !this.attract;

    const activeX = run.activeX;
    const shadowScale = Math.max(0.8, run.top.r * 1.9);
    this.shadowDecal.position.set(activeX, topY + 0.012, 0);
    this.shadowDecal.scale.set(shadowScale, shadowScale, 1);
    (this.shadowDecal.material as THREE.MeshBasicMaterial).opacity =
      run.phase === "aiming" ? 0.34 : run.phase === "falling" ? 0.2 : 0;

    // gentle steam curling off the top of the stack
    if (Math.random() < 0.6) {
      this.steam.emit(new THREE.Vector3(top.topX, topY + 0.2, 0), 1, {
        spread: run.top.r * 1.5,
        speed: 0.12,
        rise: 1.5,
        life: 1.8,
      });
    }
  }

  private updateEffects(dt: number): void {
    this.steam.update(dt, 0.5);
    this.gold.update(dt, -1.2);
    this.dust.update(dt, -0.6);
    for (let i = 0; i < this.rings.length; i += 1) {
      if (this.ringLife[i] <= 0) continue;
      this.ringLife[i] -= dt;
      const ring = this.rings[i];
      const material = ring.material as THREE.MeshBasicMaterial;
      ring.scale.multiplyScalar(1 + dt * 3.2);
      material.opacity = Math.max(0, (this.ringLife[i] / 0.55) * 0.85);
      if (this.ringLife[i] <= 0) ring.visible = false;
    }
    this.shake *= Math.max(0, 1 - dt * 4.5);
  }

  private updateCamera(dt: number): void {
    const aspect = this.camera.aspect || 1;
    const portrait = aspect < 1;
    const fov = portrait ? 58 : 44;
    if (this.camera.fov !== fov) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    let topY = 4 * STEAMER_HEIGHT;
    let topX = 0;
    if (this.run) {
      topY = this.run.towerTopY;
      topX = this.run.top.x;
    }

    const progress = THREE.MathUtils.clamp((topY - 6.5) / 30, 0, 1);
    this.env.setProgress(progress);
    this.env.update(this.elapsed, this.camera.position.y);

    const tan = Math.tan((fov * Math.PI) / 360);
    const needH = 2.55;
    const reach = this.run ? this.run.swing + this.run.top.r + 0.2 : 3.1;
    const needW = reach * (1 + progress * 0.1);
    const distance = this.attract
      ? 14.5
      : Math.max(needH / tan, needW / (tan * aspect), 5.2) *
        (1 + progress * 0.14) *
        (this.run && this.run.phase === "collapsing" ? 1.12 : 1);

    const lookY = this.run ? Math.max(0.95, topY + 0.92) : 1.15;
    // On wide screens the attract scene sits right of the title card.
    const lookX = this.run ? topX * 0.85 : 0;
    this.lookTarget.lerp(new THREE.Vector3(lookX, lookY, 0), 1 - Math.exp(-dt * 4.2));

    let desired: THREE.Vector3;
    if (this.attract) {
      const a = 0.62 + Math.sin(this.elapsed * 0.12) * 0.16;
      desired = new THREE.Vector3(
        this.lookTarget.x + Math.sin(a) * distance,
        this.lookTarget.y + distance * 0.3,
        this.lookTarget.z + Math.cos(a) * distance,
      );
    } else {
      const dir = new THREE.Vector3(0.42, 0.28, 0.86).normalize();
      desired = new THREE.Vector3(
        this.lookTarget.x + dir.x * distance,
        this.lookTarget.y + dir.y * distance,
        this.lookTarget.z + dir.z * distance,
      );
    }

    this.cameraTarget.lerp(desired, 1 - Math.exp(-dt * 3.6));
    this.camera.position.copy(this.cameraTarget);

    if (this.shake > 0.001) {
      const amount = this.shake * this.shake * 0.4;
      this.camera.position.x += (Math.random() - 0.5) * amount;
      this.camera.position.y += (Math.random() - 0.5) * amount;
      this.camera.position.z += (Math.random() - 0.5) * amount * 0.4;
    }
    this.camera.lookAt(this.lookTarget);
  }

  private pushSnapshot(force = false): void {
    if (!force && this.snapshotTimer > 0) return;
    this.snapshotTimer = 0.1;
    const snapshot = this.run ? this.run.snapshot() : null;
    const signature = snapshot
      ? `${snapshot.phase}|${snapshot.score}|${snapshot.height}|${snapshot.combo}|${Math.ceil(
          snapshot.timeLeft,
        )}|${snapshot.activeX.toFixed(2)}`
      : "attract";
    if (signature === this.lastSnapshotJson) return;
    this.lastSnapshotJson = signature;
    this.callbacks.onSnapshot(snapshot);
  }

  private resize(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  private loop = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.2, this.clock.getDelta());
    this.elapsed += dt;
    this.snapshotTimer = Math.max(0, this.snapshotTimer - dt);

    if (this.attract) {
      if (this.active) {
        this.active.group.position.y =
          3 * STEAMER_HEIGHT + HOVER * 0.85 + Math.sin(this.elapsed * 1.6) * 0.12;
        this.active.group.rotation.y = Math.sin(this.elapsed * 0.8) * 0.16;
      }
      if (Math.random() < 0.35 && this.active) {
        this.steam.emit(new THREE.Vector3(0.4, 4 * STEAMER_HEIGHT + 0.4, 0), 1, {
          spread: 1.4,
          speed: 0.15,
          rise: 1.1,
          life: 2.2,
        });
      }
    } else {
      this.updateGame(dt);
    }

    this.updateEffects(dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
    this.pushSnapshot();
  };
}
