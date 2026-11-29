import * as THREE from "three";

/**
 * Procedural canvas textures — bamboo, wood, rice paper, harbour windows and a
 * soft particle sprite. Keeps the bundle free of binary assets.
 */

function canvas(size: number): { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const cv = document.createElement("canvas");
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return { cv, ctx };
}

function finish(cv: HTMLCanvasElement, repeat = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  return tex;
}

/** Split bamboo bound with dark rattan: the body of every steamer. */
export function bambooTexture(): THREE.CanvasTexture {
  const { cv, ctx } = canvas(256);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, "#c39a63");
  grad.addColorStop(0.5, "#d9b47c");
  grad.addColorStop(1, "#bd9058");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // vertical slats
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = "rgba(90, 58, 28, 0.32)";
    ctx.fillRect(x, 0, 2, 256);
    ctx.fillStyle = "rgba(255, 236, 199, 0.28)";
    ctx.fillRect(x + 3, 0, 1.5, 256);
  }
  // grain
  for (let i = 0; i < 420; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? "255, 240, 210" : "120, 80, 40"}, ${
      0.03 + Math.random() * 0.07
    })`;
    ctx.fillRect(x, y, 1 + Math.random() * 2, 6 + Math.random() * 22);
  }
  // bound bands top + bottom
  ctx.fillStyle = "rgba(84, 52, 24, 0.55)";
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillRect(0, 244, 256, 12);
  ctx.fillStyle = "rgba(255, 226, 180, 0.35)";
  ctx.fillRect(0, 13, 256, 2);
  ctx.fillRect(0, 243, 256, 2);

  return finish(cv, 2.6);
}

/** Dark rosewood teahouse table top. */
export function woodTexture(): THREE.CanvasTexture {
  const { cv, ctx } = canvas(512);
  ctx.fillStyle = "#5a3822";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i += 1) {
    ctx.strokeStyle = `rgba(${i % 2 ? "255, 210, 160" : "40, 20, 10"}, ${0.04 + Math.random() * 0.1})`;
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    const y = Math.random() * 512;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(140, y + (Math.random() - 0.5) * 26, 360, y + (Math.random() - 0.5) * 26, 512, y);
    ctx.stroke();
  }
  for (let i = 0; i < 900; i += 1) {
    ctx.fillStyle = `rgba(255, 220, 180, ${Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1, 1 + Math.random() * 3);
  }
  return finish(cv, 4);
}

/** Warm rice paper for the teahouse screens. */
export function paperTexture(): THREE.CanvasTexture {
  const { cv, ctx } = canvas(256);
  ctx.fillStyle = "#e8d3ac";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i += 1) {
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? "255, 250, 235" : "150, 120, 78"}, ${
      Math.random() * 0.09
    })`;
    const size = 1 + Math.random() * 3;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, size, size);
  }
  // lattice
  ctx.strokeStyle = "rgba(72, 44, 22, 0.5)";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return finish(cv, 1);
}

/** A dark harbour tower with a scatter of lit windows. */
export function windowTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 64;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  ctx.fillStyle = "#0a1020";
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 4; y < 256; y += 8) {
    for (let x = 4; x < 64; x += 8) {
      if (Math.random() > 0.52) {
        const warm = Math.random();
        ctx.fillStyle =
          warm > 0.72
            ? "rgba(180, 226, 255, 0.95)"
            : warm > 0.35
              ? "rgba(255, 214, 150, 0.92)"
              : "rgba(255, 246, 214, 0.85)";
        ctx.fillRect(x, y, 3, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Soft round sprite used for steam, dust and gold bursts. */
export function softCircleTexture(): THREE.CanvasTexture {
  const { cv, ctx } = canvas(128);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.35, "rgba(255, 255, 255, 0.55)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft shadow blob for contact shadows under steamers. */
export function shadowTexture(): THREE.CanvasTexture {
  const { cv, ctx } = canvas(128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.5)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.22)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  return tex;
}

/** Hanging teahouse sign: 「茶」 in gold on aged wood. */
export function signTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#3a2110");
  grad.addColorStop(1, "#241309");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "rgba(255, 207, 122, 0.55)";
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.fillStyle = "#f4c777";
  ctx.font = "bold 132px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("茶", 128, 122);
  ctx.font = "bold 26px serif";
  ctx.fillStyle = "rgba(255, 224, 170, 0.8)";
  ctx.fillText("TEA HOUSE", 128, 210);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
