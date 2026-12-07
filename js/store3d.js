// Zero-dependency WebGL 3D First-Person Supermarket Engine for Greenway Market
// Maps 1:1 to the 640x285 floorplan coordinates in js/data.js (16 map units = 1 meter)

import { AISLES, CHECKOUT_POS, ENTRANCE_POS, ZONES } from './data.js';
import { getAllShelfSections } from './shelves.js';

const MAP_SCALE = 16; // 16 floorplan units = 1.0 meter
const STORE_W = 640 / MAP_SCALE; // 40.0m
const STORE_D = 285 / MAP_SCALE; // 17.8125m
const CEILING_H = 4.35;
const EYE_H = 1.38;
const CART_RADIUS = 0.48;

function toWorld(mapVal) {
  return mapVal / MAP_SCALE;
}

function toMap(worldVal) {
  return worldVal * MAP_SCALE;
}

// =========================================================
// MINIMAL MATRIX MATH (Perspective + LookAt)
// =========================================================

function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4LookAt(eye, center, up) {
  let fx = center[0] - eye[0];
  let fy = center[1] - eye[1];
  let fz = center[2] - eye[2];
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl; fy /= fl; fz /= fl;

  let sx = fy * up[2] - fz * up[1];
  let sy = fz * up[0] - fx * up[2];
  let sz = fx * up[1] - fy * up[0];
  const sl = Math.hypot(sx, sy, sz) || 1;
  sx /= sl; sy /= sl; sz /= sl;

  const ux = sy * fz - sz * fy;
  const uy = sz * fx - sx * fz;
  const uz = sx * fy - sy * fx;

  return new Float32Array([
    sx, ux, -fx, 0,
    sy, uy, -fy, 0,
    sz, uz, -fz, 0,
    -(sx * eye[0] + sy * eye[1] + sz * eye[2]),
    -(ux * eye[0] + uy * eye[1] + uz * eye[2]),
    fx * eye[0] + fy * eye[1] + fz * eye[2],
    1,
  ]);
}

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[col * 4 + row] =
        a[0 * 4 + row] * b[col * 4 + 0] +
        a[1 * 4 + row] * b[col * 4 + 1] +
        a[2 * 4 + row] * b[col * 4 + 2] +
        a[3 * 4 + row] * b[col * 4 + 3];
    }
  }
  return out;
}

// =========================================================
// PROCEDURAL CANVAS2D TEXTURE GENERATORS
// =========================================================

function createTextureFromCanvas(gl, canvas, repeat = false) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, repeat ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (repeat) {
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  return tex;
}

function makeFloorTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#eceee6';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle terrazzo tile warmth
  ctx.fillStyle = '#e7eae0';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);

  // Crisp subtle grout lines
  ctx.strokeStyle = '#daded3';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  ctx.strokeRect(129, 1, 126, 126);
  ctx.strokeRect(1, 129, 126, 126);
  ctx.strokeRect(129, 129, 126, 126);

  // Tiny soft speckle
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130,142,128,0.10)' : 'rgba(255,255,255,0.28)';
    ctx.fillRect((i * 73) % 256, (i * 139) % 256, 2, 2);
  }

  return createTextureFromCanvas(gl, c, true);
}

function makeCeilingTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f3f4ee';
  ctx.fillRect(0, 0, 256, 256);

  // Recessed acoustic panel grid + warm supermarket LED strip
  ctx.strokeStyle = '#e5e7df';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(36, 108, 184, 40);
  ctx.strokeStyle = '#dfe5d9';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 108, 184, 40);

  return createTextureFromCanvas(gl, c, true);
}

function makeWallTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Bright warm cream wall with Greenway forest-green top crown & subtle baseboard
  ctx.fillStyle = '#f4f4ed';
  ctx.fillRect(0, 0, 256, 256);

  // Top fascia stripe
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 0, 256, 48);
  ctx.fillStyle = '#d3ee78';
  ctx.fillRect(0, 48, 256, 4);

  // Subtle vertical wood slat lines
  ctx.strokeStyle = 'rgba(170,176,164,0.18)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 52);
    ctx.lineTo(x, 240);
    ctx.stroke();
  }

  // Baseboard
  ctx.fillStyle = '#d6dad0';
  ctx.fillRect(0, 240, 256, 16);

  return createTextureFromCanvas(gl, c, true);
}

function makeSignTexture(gl, topText, mainText, bgColor = '#1d362a', accentColor = '#d3ee78', textColor = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);

  // Crisp subtle inner border
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);

  if (topText) {
    ctx.fillStyle = accentColor;
    ctx.font = '700 34px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(topText, 256, 52);

    ctx.fillStyle = textColor;
    ctx.font = '700 50px Inter, -apple-system, sans-serif';
    ctx.fillText(mainText, 256, 110);
  } else {
    ctx.fillStyle = textColor;
    ctx.font = '700 54px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mainText, 256, 82);
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeEndcapTexture(gl, aisleId, label) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Deep forest green gondola endcap with warm trim
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(211, 238, 120, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 236);

  // Top aisle pill
  ctx.fillStyle = '#d3ee78';
  ctx.fillRect(46, 36, 164, 44);
  ctx.fillStyle = '#1d362a';
  ctx.font = '800 26px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`AISLE ${aisleId}`, 128, 58);

  // Category label
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px Inter, -apple-system, sans-serif';
  ctx.fillText(label.toUpperCase(), 128, 126);

  // Subtle Greenway Market footer
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(36, 172, 184, 2);
  ctx.fillStyle = '#a6bdad';
  ctx.font = '600 15px Inter, -apple-system, sans-serif';
  ctx.fillText('GREENWAY MARKET', 128, 206);

  return createTextureFromCanvas(gl, c, false);
}

function makeShelfTexture(gl, aisleId, label, palette, isChilled = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Backboard
  ctx.fillStyle = isChilled ? '#dbe7ec' : '#ecece4';
  ctx.fillRect(0, 0, 512, 256);

  // Top forest header rail with aisle & bay labels
  ctx.fillStyle = isChilled ? '#2c4c57' : '#1d362a';
  ctx.fillRect(0, 0, 512, 34);

  ctx.fillStyle = '#d3ee78';
  ctx.font = '700 16px Inter, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`AISLE ${aisleId} · ${label.toUpperCase()}`, 14, 17);

  ctx.fillStyle = '#c8d6cd';
  ctx.font = '600 13px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('BAY 01   BAY 02   BAY 03   BAY 04', 498, 17);

  // 4 realistic shelf rows
  const rowYs = [86, 138, 190, 240];
  for (let r = 0; r < rowYs.length; r++) {
    const shelfY = rowYs[r];
    // Soft shadow inside bay
    ctx.fillStyle = isChilled ? 'rgba(40,80,100,0.08)' : 'rgba(30,45,35,0.07)';
    ctx.fillRect(0, shelfY - 46, 512, 12);

    // Draw colorful products across 4 bays
    let x = 10;
    let idx = r * 7;
    while (x < 496) {
      const col = palette[idx % palette.length];
      const w = 18 + ((idx * 13) % 16);
      const h = 26 + ((idx * 7) % 16);
      // Product box/carton
      ctx.fillStyle = col;
      ctx.fillRect(x, shelfY - h, w, h);
      // Product label band
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.fillRect(x + 2, shelfY - h + 6, w - 4, Math.min(10, h * 0.35));
      // Subtle edge shading
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x + w - 3, shelfY - h, 3, h);
      x += w + 5;
      idx++;
    }

    // Metal shelf edge with price tag strips
    ctx.fillStyle = '#c9cdc4';
    ctx.fillRect(0, shelfY, 512, 8);
    ctx.fillStyle = '#ffffff';
    for (let px = 16; px < 490; px += 46) {
      ctx.fillRect(px, shelfY + 1, 20, 5);
    }
  }

  // Bay vertical stanchions
  ctx.fillStyle = isChilled ? 'rgba(65,105,120,0.35)' : 'rgba(60,72,62,0.22)';
  for (const bx of [128, 256, 384]) {
    ctx.fillRect(bx - 2, 34, 4, 222);
  }

  // Subtle chilled glass reflections for milk/frozen aisles
  if (isChilled) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(40, 34); ctx.lineTo(95, 34); ctx.lineTo(50, 256); ctx.lineTo(5, 256);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(300, 34); ctx.lineTo(345, 34); ctx.lineTo(300, 256); ctx.lineTo(255, 256);
    ctx.closePath();
    ctx.fill();
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeProduceTexture(gl, code, primaryFruitColors) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Natural oak wood produce display bin
  ctx.fillStyle = '#c8a679';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#b49063';
  for (let y = 0; y < 128; y += 16) {
    ctx.fillRect(0, y, 256, 3);
  }

  // Dark sage lower panel & produce top strip
  ctx.fillStyle = '#2d4738';
  ctx.fillRect(0, 82, 256, 46);
  ctx.fillStyle = '#d3ee78';
  ctx.font = '700 22px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`PRODUCE · ${code}`, 128, 105);

  // Fruit crates peek along top edge
  const crateW = 74;
  for (let i = 0; i < 3; i++) {
    const cx = 10 + i * 81;
    ctx.fillStyle = '#6c5439';
    ctx.fillRect(cx, 8, crateW, 64);
    const fruitColor = primaryFruitColors[i % primaryFruitColors.length];
    for (let f = 0; f < 10; f++) {
      ctx.fillStyle = fruitColor;
      ctx.beginPath();
      ctx.arc(cx + 14 + (f % 5) * 11, 24 + Math.floor(f / 5) * 20, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeProduceTopTexture(gl, colors) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#bfa074';
  ctx.fillRect(0, 0, 256, 256);

  // 6 neatly arranged wooden fruit crates seen from above
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const x = 10 + col * 80;
      const y = 12 + row * 118;
      ctx.fillStyle = '#73583c';
      ctx.fillRect(x, y, 72, 106);
      const color = colors[(row * 3 + col) % colors.length];
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x + 14 + (i % 3) * 22 + ((i * 3) % 5), y + 16 + Math.floor(i / 3) * 15, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeBakeryTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#e5d7c4';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#5a4332';
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = '#f8e9d2';
  ctx.font = '700 22px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BAKERY · B1  —  FRESH WARM LOAVES & PASTRIES', 256, 21);

  // Wooden bread shelves with golden sourdough loaves
  for (const sy of [104, 168, 232]) {
    ctx.fillStyle = '#9c7149';
    ctx.fillRect(10, sy, 492, 10);
    for (let lx = 24; lx < 470; lx += 56) {
      ctx.fillStyle = lx % 112 === 24 ? '#b98245' : '#cfa05d';
      ctx.beginPath();
      ctx.ellipse(lx + 22, sy - 15, 22, 15, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f3e3c9';
      ctx.fillRect(lx + 8, sy - 20, 26, 4);
    }
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeDairyTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#d7e4e9';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#2b4754';
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = '#dff3fa';
  ctx.font = '700 22px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DAIRY · D1  —  CHILLED YOGURT, CHEESE & EGGS', 256, 21);

  const colors = ['#ffffff', '#3e6d9c', '#d87a8c', '#d4af37', '#b8a996', '#6ca0c9'];
  for (let r = 0; r < 3; r++) {
    const sy = 104 + r * 64;
    ctx.fillStyle = '#eef6f9';
    ctx.fillRect(8, sy, 496, 8);
    for (let x = 18; x < 486; x += 28) {
      ctx.fillStyle = colors[(x + r * 3) % colors.length];
      ctx.fillRect(x, sy - 32, 20, 32);
      ctx.fillStyle = 'rgba(29,54,42,0.18)';
      ctx.fillRect(x + 2, sy - 24, 16, 6);
    }
  }

  // Refrigerated glass door frames
  ctx.strokeStyle = '#75909c';
  ctx.lineWidth = 4;
  for (let dx = 0; dx < 512; dx += 128) {
    ctx.strokeRect(dx + 2, 42, 124, 212);
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeCheckoutTexture(gl, laneNum) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#2d3531';
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillStyle = '#d3ee78';
  ctx.font = '700 24px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`CHECKOUT · LANE 0${laneNum}`, 128, 76);

  return createTextureFromCanvas(gl, c, false);
}

// =========================================================
// GEOMETRY BATCH BUILDER
// =========================================================

class MeshBuilder {
  constructor() {
    this.verts = []; // x, y, z, nx, ny, nz, u, v
  }

  // Push a textured quad with 4 counter-clockwise vertices
  addQuad(p0, p1, p2, p3, normal, uMax = 1, vMax = 1) {
    const [nx, ny, nz] = normal;
    const pts = [
      [...p0, nx, ny, nz, 0, 0],
      [...p1, nx, ny, nz, uMax, 0],
      [...p2, nx, ny, nz, uMax, vMax],
      [...p0, nx, ny, nz, 0, 0],
      [...p2, nx, ny, nz, uMax, vMax],
      [...p3, nx, ny, nz, 0, vMax],
    ];
    for (const v of pts) {
      this.verts.push(...v);
    }
  }

  // Add an axis-aligned 3D box [x0..x1, y0..y1, z0..z1]
  addBox(x0, y0, z0, x1, y1, z1, faces = { all: true }) {
    const all = faces.all;
    // +Z (South)
    if (all || faces.south) {
      this.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    }
    // -Z (North)
    if (all || faces.north) {
      this.addQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    }
    // +X (East)
    if (all || faces.east) {
      this.addQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    }
    // -X (West)
    if (all || faces.west) {
      this.addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    }
    // +Y (Top)
    if (all || faces.top) {
      this.addQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    }
    // -Y (Bottom)
    if (all || faces.bottom) {
      this.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
    }
  }

  upload(gl, texture, tint = [1, 1, 1]) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const data = new Float32Array(this.verts);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return {
      buffer,
      count: this.verts.length / 8,
      texture,
      tint,
    };
  }
}

// =========================================================
// MAIN 3D STORE CONTROLLER
// =========================================================

export class Store3DEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.gl = null;
    this.program = null;
    this.meshes = [];
    this.colliders = [];
    this.active = true;

    // Player / cart state in world meters
    this.x = toWorld(ENTRANCE_POS.x);
    this.z = toWorld(ENTRANCE_POS.y);
    this.yaw = 0; // 0 = facing North (-Z) into store
    this.speed = 0;
    this.turnVel = 0;
    this.totalDistanceM = 0;

    // Input state
    this.keys = new Set();
    this.padInput = { forward: 0, turn: 0 };
    this.isPointerDragging = false;
    this.lastPointerX = 0;
    this.pointerMoved = false;

    this.lastFrameTime = performance.now();
    this.lastNearbyId = null;
    this.rafId = null;

    this.buildColliders();
    this.initWebGL();
    this.bindInputs();
    this.startLoop();
  }

  buildColliders() {
    this.colliders = [];
    // Produce islands P1, P2
    for (const z of [ZONES.produceP1, ZONES.produceP2]) {
      this.colliders.push({
        id: z.id,
        x0: toWorld(z.x),
        z0: toWorld(z.y),
        x1: toWorld(z.x + z.w),
        z1: toWorld(z.y + z.h),
      });
    }
    // Bakery & Dairy
    for (const z of [ZONES.bakery, ZONES.dairy]) {
      this.colliders.push({
        id: z.id,
        x0: toWorld(z.x),
        z0: toWorld(z.y),
        x1: toWorld(z.x + z.w),
        z1: toWorld(z.y + z.h),
      });
    }
    // Aisles 01 - 06
    for (const a of AISLES) {
      this.colliders.push({
        id: `aisle${a.id}`,
        x0: toWorld(a.x),
        z0: toWorld(a.y),
        x1: toWorld(a.x + a.w),
        z1: toWorld(a.y + a.h),
      });
    }
    // Checkouts
    ZONES.checkouts.forEach((lane, i) => {
      this.colliders.push({
        id: `checkout-${i + 1}`,
        x0: toWorld(lane.x),
        z0: toWorld(lane.y),
        x1: toWorld(lane.x + lane.w),
        z1: toWorld(lane.y + lane.h),
      });
    });
  }

  initWebGL() {
    const gl =
      this.canvas.getContext('webgl', { antialias: true, alpha: false }) ||
      this.canvas.getContext('experimental-webgl');

    if (!gl) {
      console.warn('WebGL unavailable; falling back to map-only mode.');
      return;
    }

    this.gl = gl;

    const vsSrc = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec2 aUv;
      uniform mat4 uMvp;
      varying vec3 vNorm;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vNorm = aNorm;
        vUv = aUv;
        vWorldPos = aPos;
        gl_Position = uMvp * vec4(aPos, 1.0);
      }
    `;

    const fsSrc = `
      precision mediump float;
      varying vec3 vNorm;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      uniform sampler2D uTex;
      uniform vec3 uTint;
      uniform vec3 uCamPos;
      void main() {
        vec4 texColor = texture2D(uTex, vUv);
        vec3 n = normalize(vNorm);
        // Bright warm supermarket overhead + soft directional fill lighting
        vec3 lightDir = normalize(vec3(0.35, 0.92, 0.25));
        float diff = max(dot(n, lightDir), 0.0);
        float hemi = 0.5 + 0.5 * n.y;
        float shade = 0.64 + 0.24 * diff + 0.14 * hemi;
        vec3 col = texColor.rgb * uTint * shade;

        // Gentle atmospheric depth fog for warm spacious supermarket feel
        float dist = length(vWorldPos - uCamPos);
        float fog = clamp((dist - 12.0) / 34.0, 0.0, 0.42);
        vec3 fogCol = vec3(0.935, 0.942, 0.915);
        col = mix(col, fogCol, fog);
        gl_FragColor = vec4(col, texColor.a);
      }
    `;

    const vs = this.compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    this.program = program;
    this.locs = {
      aPos: gl.getAttribLocation(program, 'aPos'),
      aNorm: gl.getAttribLocation(program, 'aNorm'),
      aUv: gl.getAttribLocation(program, 'aUv'),
      uMvp: gl.getUniformLocation(program, 'uMvp'),
      uTex: gl.getUniformLocation(program, 'uTex'),
      uTint: gl.getUniformLocation(program, 'uTint'),
      uCamPos: gl.getUniformLocation(program, 'uCamPos'),
    };

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0.935, 0.942, 0.915, 1.0);

    this.buildStoreScene(gl);
  }

  compileShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }

  buildStoreScene(gl) {
    this.meshes = [];

    const floorTex = makeFloorTexture(gl);
    const ceilTex = makeCeilingTexture(gl);
    const wallTex = makeWallTexture(gl);
    const whiteTex = makeSignTexture(gl, '', '', '#ffffff', '#ffffff', '#ffffff');

    // 1. Floor
    const floorB = new MeshBuilder();
    floorB.addQuad(
      [0, 0, STORE_D],
      [STORE_W, 0, STORE_D],
      [STORE_W, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      STORE_W * 0.75,
      STORE_D * 0.75
    );
    this.meshes.push(floorB.upload(gl, floorTex));

    // 2. Ceiling
    const ceilB = new MeshBuilder();
    ceilB.addQuad(
      [0, CEILING_H, 0],
      [STORE_W, CEILING_H, 0],
      [STORE_W, CEILING_H, STORE_D],
      [0, CEILING_H, STORE_D],
      [0, -1, 0],
      STORE_W * 0.3,
      STORE_D * 0.3
    );
    this.meshes.push(ceilB.upload(gl, ceilTex));

    // 3. Perimeter store walls (facing inward)
    const wallB = new MeshBuilder();
    // North wall (z = 0)
    wallB.addQuad([0, 0, 0], [STORE_W, 0, 0], [STORE_W, CEILING_H, 0], [0, CEILING_H, 0], [0, 0, 1], STORE_W / 3, 1);
    // South wall (z = STORE_D)
    wallB.addQuad([STORE_W, 0, STORE_D], [0, 0, STORE_D], [0, CEILING_H, STORE_D], [STORE_W, CEILING_H, STORE_D], [0, 0, -1], STORE_W / 3, 1);
    // West wall (x = 0)
    wallB.addQuad([0, 0, STORE_D], [0, 0, 0], [0, CEILING_H, 0], [0, CEILING_H, STORE_D], [1, 0, 0], STORE_D / 3, 1);
    // East wall (x = STORE_W)
    wallB.addQuad([STORE_W, 0, 0], [STORE_W, 0, STORE_D], [STORE_W, CEILING_H, STORE_D], [STORE_W, CEILING_H, 0], [-1, 0, 0], STORE_D / 3, 1);
    this.meshes.push(wallB.upload(gl, wallTex));

    // 4. Produce Islands P1 & P2 (low oak produce tables + fruit crates + standing signs)
    const produceSpecs = [
      { zone: ZONES.produceP1, colors: ['#e8c93a', '#c9413b', '#e58624', '#8ab84e', '#e8c93a', '#efd341'] },
      { zone: ZONES.produceP2, colors: ['#3c5733', '#2e6b38', '#c73e34', '#5fa440', '#3c5733', '#e07a2c'] },
    ];
    for (const spec of produceSpecs) {
      const z = spec.zone;
      const x0 = toWorld(z.x), z0 = toWorld(z.y);
      const x1 = toWorld(z.x + z.w), z1 = toWorld(z.y + z.h);
      const sideTex = makeProduceTexture(gl, z.label, spec.colors);
      const topTex = makeProduceTopTexture(gl, spec.colors);

      const sides = new MeshBuilder();
      sides.addBox(x0, 0, z0, x1, 1.05, z1, { north: true, south: true, east: true, west: true });
      this.meshes.push(sides.upload(gl, sideTex));

      const top = new MeshBuilder();
      top.addBox(x0, 0, z0, x1, 1.05, z1, { top: true });
      this.meshes.push(top.upload(gl, topTex));

      // Hanging Produce sign above each island
      const signTex = makeSignTexture(gl, 'PRODUCE', `ISLAND ${z.label}`, '#2d4738', '#d3ee78');
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const signB = new MeshBuilder();
      signB.addBox(cx - 1.0, 2.55, cz - 0.08, cx + 1.0, 3.15, cz + 0.08, { all: true });
      this.meshes.push(signB.upload(gl, signTex));
    }

    // 5. Bakery · B1 counter & shelves along North wall
    {
      const b = ZONES.bakery;
      const x0 = toWorld(b.x), z0 = toWorld(b.y);
      const x1 = toWorld(b.x + b.w), z1 = toWorld(b.y + b.h);
      const bakTex = makeBakeryTexture(gl);
      const bakB = new MeshBuilder();
      bakB.addBox(x0, 0, z0, x1, 2.35, z1, { all: true });
      this.meshes.push(bakB.upload(gl, bakTex));

      // Overhead Bakery sign
      const signTex = makeSignTexture(gl, 'FRESH DAILY', 'BAKERY · B1', '#6e523c', '#f7dfb8');
      const cx = (x0 + x1) / 2;
      const signB = new MeshBuilder();
      signB.addBox(cx - 2.1, 2.75, z1 - 0.1, cx + 2.1, 3.45, z1 + 0.08, { all: true });
      this.meshes.push(signB.upload(gl, signTex));
    }

    // 6. Dairy · D1 illuminated glass-door cases along North-East wall
    {
      const d = ZONES.dairy;
      const x0 = toWorld(d.x), z0 = toWorld(d.y);
      const x1 = toWorld(d.x + d.w), z1 = toWorld(d.y + d.h);
      const dairyTex = makeDairyTexture(gl);
      const dairyB = new MeshBuilder();
      dairyB.addBox(x0, 0, z0, x1, 2.45, z1, { all: true });
      this.meshes.push(dairyB.upload(gl, dairyTex));

      const signTex = makeSignTexture(gl, 'CHILLED', 'DAIRY · D1', '#2c4c57', '#d2f0ff');
      const cx = (x0 + x1) / 2;
      const signB = new MeshBuilder();
      signB.addBox(cx - 2.1, 2.75, z1 - 0.1, cx + 2.1, 3.45, z1 + 0.08, { all: true });
      this.meshes.push(signB.upload(gl, signTex));
    }

    // 7. Aisles 01 - 06 double-sided supermarket gondolas + overhead hanging aisle signs
    const aislePalettes = {
      '01': ['#d9a441', '#3e8e8b', '#5b8cc4', '#a83c3c', '#b08b64', '#4a3228'],
      '02': ['#345937', '#c43b31', '#c4a96a', '#548c4d', '#6e9644', '#472a36'],
      '03': ['#28589c', '#ba3b38', '#d67431', '#dfb243', '#734b8c', '#5a8248'],
      '04': ['#c79f66', '#3a5d8a', '#bf4c37', '#8f3f58', '#254336', '#d9a441'],
      '05': ['#cfc8ba', '#6ca0d1', '#7da174', '#c74c4c', '#eb8c23', '#eef2f5'],
      '06': ['#6b3e82', '#e5a324', '#4f994a', '#b83d33', '#ebe2cc', '#5187b8'],
    };

    const poleBuilder = new MeshBuilder();

    for (const a of AISLES) {
      const x0 = toWorld(a.x), z0 = toWorld(a.y);
      const x1 = toWorld(a.x + a.w), z1 = toWorld(a.y + a.h);
      const isChilled = a.id === '05' || a.id === '06';
      const shelfTex = makeShelfTexture(gl, a.id, a.label, aislePalettes[a.id], isChilled);
      const aisleEndcapTex = makeEndcapTexture(gl, a.id, a.label);

      // Long East & West shelf faces
      const shelfSides = new MeshBuilder();
      shelfSides.addBox(x0, 0, z0, x1, 2.28, z1, { east: true, west: true });
      this.meshes.push(shelfSides.upload(gl, shelfTex));

      // Gondola endcaps with crisp square aisle number + category sign
      const caps = new MeshBuilder();
      caps.addBox(x0, 0, z0, x1, 2.28, z1, { north: true, south: true });
      this.meshes.push(caps.upload(gl, aisleEndcapTex));

      const topCap = new MeshBuilder();
      topCap.addBox(x0, 0, z0, x1, 2.28, z1, { top: true });
      this.meshes.push(topCap.upload(gl, whiteTex, [0.85, 0.87, 0.83]));

      // Overhead hanging aisle signs at South & North ends (readable from the concourse!)
      const signTex = makeSignTexture(gl, `AISLE ${a.id}`, a.label.toUpperCase(), '#1d362a', '#d3ee78');
      const cx = (x0 + x1) / 2;
      for (const sz of [z1 - 0.15, z0 + 0.15]) {
        const sB = new MeshBuilder();
        sB.addBox(cx - 1.05, 2.75, sz - 0.08, cx + 1.05, 3.45, sz + 0.08, { all: true });
        this.meshes.push(sB.upload(gl, signTex));

        // Thin ceiling suspension rods
        poleBuilder.addBox(cx - 0.72, 3.45, sz - 0.025, cx - 0.67, CEILING_H, sz + 0.025, { all: true });
        poleBuilder.addBox(cx + 0.67, 3.45, sz - 0.025, cx + 0.72, CEILING_H, sz + 0.025, { all: true });
      }
    }

    // 8. Front Checkout Counters (Lanes 01 - 03) + Checkouts Overhead Banner
    ZONES.checkouts.forEach((lane, i) => {
      const x0 = toWorld(lane.x), z0 = toWorld(lane.y);
      const x1 = toWorld(lane.x + lane.w), z1 = toWorld(lane.y + lane.h);
      const chkTex = makeCheckoutTexture(gl, i + 1);
      const chkB = new MeshBuilder();
      chkB.addBox(x0, 0, z0, x1, 1.02, z1, { all: true });
      this.meshes.push(chkB.upload(gl, chkTex));

      // Illuminated lane number post
      const laneSign = makeSignTexture(gl, 'OPEN', `0${i + 1}`, '#1d362a', '#d3ee78');
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      poleBuilder.addBox(cx - 0.03, 1.02, cz - 0.03, cx + 0.03, 2.15, cz + 0.03, { all: true });
      const lB = new MeshBuilder();
      lB.addBox(cx - 0.32, 2.15, cz - 0.08, cx + 0.32, 2.55, cz + 0.08, { all: true });
      this.meshes.push(lB.upload(gl, laneSign));
    });

    // Overhead Checkouts banner
    {
      const signTex = makeSignTexture(gl, 'FRONT LANES', 'CHECKOUTS', '#1d362a', '#d3ee78');
      const cx = toWorld(CHECKOUT_POS.x);
      const cz = toWorld(252);
      const sB = new MeshBuilder();
      sB.addBox(cx - 2.3, 2.85, cz - 0.1, cx + 2.3, 3.55, cz + 0.1, { all: true });
      this.meshes.push(sB.upload(gl, signTex));
    }

    // Entrance welcome banner on South-West wall
    {
      const signTex = makeSignTexture(gl, 'GREENWAY MARKET', 'WELCOME · ENTRANCE', '#1d362a', '#d3ee78');
      const sB = new MeshBuilder();
      sB.addBox(2.2, 2.6, STORE_D - 0.15, 7.6, 3.35, STORE_D - 0.02, { all: true });
      this.meshes.push(sB.upload(gl, signTex));
    }

    this.meshes.push(poleBuilder.upload(gl, whiteTex, [0.55, 0.59, 0.57]));
  }

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        if (this.active) {
          this.keys.add(k);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.padInput.forward = 0;
      this.padInput.turn = 0;
    });

    // Drag canvas horizontally to smoothly steer/look left & right
    this.canvas.addEventListener('pointerdown', (e) => {
      this.isPointerDragging = true;
      this.lastPointerX = e.clientX;
      this.pointerMoved = false;
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isPointerDragging) return;
      const dx = e.clientX - this.lastPointerX;
      if (Math.abs(dx) > 3) this.pointerMoved = true;
      this.lastPointerX = e.clientX;
      this.yaw -= dx * 0.0055;
      this.notifyPose();
    });

    const endDrag = () => {
      this.isPointerDragging = false;
    };
    this.canvas.addEventListener('pointerup', (e) => {
      const wasDrag = this.pointerMoved;
      endDrag();
      // Clicking directly on the 3D view opens the nearby shelf if standing next to one
      if (!wasDrag && this.callbacks.onSceneClick) {
        const nearby = this.getNearbyInteraction();
        if (nearby) {
          this.callbacks.onSceneClick(nearby);
        }
      }
    });
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  setActive(isActive) {
    this.active = isActive;
    if (!isActive) {
      this.keys.clear();
      this.padInput.forward = 0;
      this.padInput.turn = 0;
    }
  }

  setPadInput(forward, turn) {
    this.padInput.forward = forward;
    this.padInput.turn = turn;
  }

  setMapPosition(mapX, mapY, yaw = null) {
    this.x = Math.max(0.9, Math.min(STORE_W - 0.9, toWorld(mapX)));
    this.z = Math.max(0.9, Math.min(STORE_D - 0.9, toWorld(mapY)));
    if (yaw !== null) {
      this.yaw = yaw;
    }
    this.notifyPose();
  }

  resetToEntrance() {
    this.x = toWorld(ENTRANCE_POS.x);
    this.z = toWorld(ENTRANCE_POS.y);
    this.yaw = 0.08; // slight natural angle toward Produce P1 & main aisles
    this.speed = 0;
    this.turnVel = 0;
    this.totalDistanceM = 0;
    this.notifyPose();
  }

  getMapPose() {
    return {
      x: toMap(this.x),
      y: toMap(this.z),
      yaw: this.yaw,
      distanceM: this.totalDistanceM,
      speed: this.speed,
      turnVel: this.turnVel,
    };
  }

  notifyPose() {
    if (this.callbacks.onPoseChange) {
      this.callbacks.onPoseChange(this.getMapPose());
    }
  }

  // Smooth circle-vs-AABB collision check with sliding
  collides(nx, nz) {
    if (nx < CART_RADIUS + 0.3 || nx > STORE_W - CART_RADIUS - 0.3) return true;
    if (nz < CART_RADIUS + 0.3 || nz > STORE_D - CART_RADIUS - 0.3) return true;

    for (const box of this.colliders) {
      const closestX = Math.max(box.x0, Math.min(nx, box.x1));
      const closestZ = Math.max(box.z0, Math.min(nz, box.z1));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      if (dx * dx + dz * dz < CART_RADIUS * CART_RADIUS) {
        return true;
      }
    }
    return false;
  }

  // Find closest browsable shelf section or checkout lane within reach
  getNearbyInteraction() {
    const reachM = 2.45;
    const fx = Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);

    let best = null;
    let bestScore = Infinity;

    for (const section of getAllShelfSections()) {
      const r = section.worldRect;
      const x0 = toWorld(r.x), z0 = toWorld(r.y);
      const x1 = toWorld(r.x + r.w), z1 = toWorld(r.y + r.h);
      const cx = Math.max(x0, Math.min(this.x, x1));
      const cz = Math.max(z0, Math.min(this.z, z1));
      const dx = cx - this.x;
      const dz = cz - this.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= reachM) {
        // Favor shelves you're actually facing toward
        const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
        const score = dist - dot * 0.85;
        if (score < bestScore) {
          bestScore = score;
          best = { type: 'shelf', section, dist };
        }
      }
    }

    // Check proximity to Front Checkouts
    const chkX = toWorld(CHECKOUT_POS.x);
    const chkZ = toWorld(252);
    const chkDist = Math.hypot(this.x - chkX, this.z - chkZ);
    if (chkDist <= 3.6) {
      const score = chkDist - 0.6;
      if (score < bestScore) {
        best = { type: 'checkout', dist: chkDist };
      }
    }

    return best;
  }

  updatePhysics(dt) {
    if (!this.active) return;

    let fwdInput = this.padInput.forward;
    let turnInput = this.padInput.turn;

    if (this.keys.has('w') || this.keys.has('arrowup')) fwdInput += 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) fwdInput -= 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) turnInput -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) turnInput += 1;

    fwdInput = Math.max(-1, Math.min(1, fwdInput));
    turnInput = Math.max(-1, Math.min(1, turnInput));

    const maxSpeed = 4.6; // comfortable brisk grocery cart pushing speed (m/s)
    const maxTurn = 2.15; // rad/s

    const targetSpeed = fwdInput * maxSpeed;
    const targetTurn = turnInput * maxTurn;

    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 10);
    this.turnVel += (targetTurn - this.turnVel) * Math.min(1, dt * 12);

    let moved = false;
    if (Math.abs(this.turnVel) > 0.002) {
      this.yaw += this.turnVel * dt;
      moved = true;
    }

    if (Math.abs(this.speed) > 0.005) {
      const dx = Math.sin(this.yaw) * this.speed * dt;
      const dz = -Math.cos(this.yaw) * this.speed * dt;
      const oldX = this.x;
      const oldZ = this.z;

      if (!this.collides(this.x + dx, this.z + dz)) {
        this.x += dx;
        this.z += dz;
      } else if (!this.collides(this.x + dx, this.z)) {
        this.x += dx;
      } else if (!this.collides(this.x, this.z + dz)) {
        this.z += dz;
      } else {
        this.speed *= 0.25;
      }

      const stepDist = Math.hypot(this.x - oldX, this.z - oldZ);
      if (stepDist > 0.0005) {
        this.totalDistanceM += stepDist;
        moved = true;
      }
    }

    if (moved) {
      this.notifyPose();
    }

    const nearby = this.getNearbyInteraction();
    const nearbyKey = nearby ? (nearby.type === 'checkout' ? 'checkout' : nearby.section.id) : null;
    if (nearbyKey !== this.lastNearbyId) {
      this.lastNearbyId = nearbyKey;
      if (this.callbacks.onNearbyChange) {
        this.callbacks.onNearbyChange(nearby);
      }
    }
  }

  resizeIfNeeded() {
    const gl = this.gl;
    if (!gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  render() {
    const gl = this.gl;
    if (!gl) return;

    this.resizeIfNeeded();
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const proj = mat4Perspective((62 * Math.PI) / 180, aspect, 0.12, 65);

    const fx = Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    // Slight natural subtle pitch downward so both aisle shelves & floor walkways feel grounded
    const eye = [this.x, EYE_H, this.z];
    const center = [this.x + fx, EYE_H - 0.055, this.z + fz];
    const view = mat4LookAt(eye, center, [0, 1, 0]);
    const mvp = mat4Multiply(proj, view);

    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.locs.uMvp, false, mvp);
    gl.uniform3f(this.locs.uCamPos, eye[0], eye[1], eye[2]);
    gl.uniform1i(this.locs.uTex, 0);

    const stride = 8 * 4;
    for (const mesh of this.meshes) {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.enableVertexAttribArray(this.locs.aPos);
      gl.vertexAttribPointer(this.locs.aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(this.locs.aNorm);
      gl.vertexAttribPointer(this.locs.aNorm, 3, gl.FLOAT, false, stride, 3 * 4);
      gl.enableVertexAttribArray(this.locs.aUv);
      gl.vertexAttribPointer(this.locs.aUv, 2, gl.FLOAT, false, stride, 6 * 4);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mesh.texture);
      gl.uniform3fv(this.locs.uTint, mesh.tint);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
  }

  startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.updatePhysics(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
