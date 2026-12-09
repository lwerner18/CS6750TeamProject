// Zero-dependency WebGL 3D First-Person Supermarket Engine for Greenway Market
// Maps 1:1 to the 780x350 floorplan coordinates in js/data.js (12 map units = 1 meter -> 65m x 29.2m store)

import { AISLE_BAYS, AISLES, ENTRANCE_POS, MAP_VIEWBOX, ZONES } from './data.js?v=20261208h';

const MAP_SCALE = 12; // 12 floorplan units = 1.0 meter
const STORE_W = MAP_VIEWBOX.width / MAP_SCALE;  // 65.0m
const STORE_D = MAP_VIEWBOX.height / MAP_SCALE; // 29.17m
const CEILING_H = 5.1;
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

function makeSolidTexture(gl, color) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 16, 16);
  return createTextureFromCanvas(gl, c, false);
}

function makeFloorTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Warm honed terrazzo supermarket tile
  ctx.fillStyle = '#eceee6';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#e6e9df';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);

  // Subtle tile specular sheen & clean grout seams
  ctx.strokeStyle = '#d7dcd0';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  ctx.strokeRect(129, 1, 126, 126);
  ctx.strokeRect(1, 129, 126, 126);
  ctx.strokeRect(129, 129, 126, 126);

  for (let i = 0; i < 220; i++) {
    const x = (i * 73) % 254;
    const y = (i * 139) % 254;
    const r = (i % 3) + 1;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(130,142,128,0.11)'
        : i % 3 === 1
        ? 'rgba(255,255,255,0.34)'
        : 'rgba(176,168,148,0.10)';
    ctx.fillRect(x, y, r, r);
  }

  return createTextureFromCanvas(gl, c, true);
}

function makeCeilingTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Bright modern architectural acoustic ceiling deck
  ctx.fillStyle = '#f2f3ed';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#e3e6dd';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);

  // Subtle ribbed ceiling deck lines
  ctx.strokeStyle = 'rgba(180,186,174,0.22)';
  ctx.lineWidth = 2;
  for (let x = 32; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  return createTextureFromCanvas(gl, c, true);
}

function makeWallTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Warm cream architectural market wall with forest-green upper valance & oak wainscoting
  ctx.fillStyle = '#f4f4ed';
  ctx.fillRect(0, 0, 256, 256);

  // Upper Greenway fascia band
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 0, 256, 46);
  ctx.fillStyle = '#d3ee78';
  ctx.fillRect(0, 46, 256, 4);

  // Architectural vertical wood slats in middle band
  ctx.strokeStyle = 'rgba(164,158,140,0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 50);
    ctx.lineTo(x, 198);
    ctx.stroke();
  }

  // Warm oak lower wainscoting & dark bumper rail
  ctx.fillStyle = '#d9ccb6';
  ctx.fillRect(0, 198, 256, 44);
  ctx.fillStyle = '#b9a585';
  ctx.fillRect(0, 196, 256, 4);
  ctx.fillStyle = '#2d4036';
  ctx.fillRect(0, 242, 256, 14);

  return createTextureFromCanvas(gl, c, true);
}

function makeStorefrontGlassTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Bright daylight outdoor sky/courtyard gradient seen through supermarket front glass
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#c8dfec');
  grad.addColorStop(0.55, '#e8f1eb');
  grad.addColorStop(0.72, '#cfd8c4');
  grad.addColorStop(1, '#bcc4b4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft outdoor trees silhouette
  ctx.fillStyle = 'rgba(90, 128, 86, 0.25)';
  for (let x = 35; x < 500; x += 82) {
    ctx.beginPath();
    ctx.arc(x, 168, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top Greenway fascia & dark bronze glass mullions
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#d3ee78';
  ctx.fillRect(0, 34, 512, 3);

  // Glass diagonal reflection streaks
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(40, 38); ctx.lineTo(110, 38); ctx.lineTo(60, 240); ctx.lineTo(0, 240);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(280, 38); ctx.lineTo(335, 38); ctx.lineTo(285, 240); ctx.lineTo(230, 240);
  ctx.closePath();
  ctx.fill();

  // Window mullions
  ctx.fillStyle = '#2d3b34';
  for (const mx of [0, 126, 254, 382, 504]) {
    ctx.fillRect(mx, 34, 8, 222);
  }
  ctx.fillRect(0, 118, 512, 6);
  ctx.fillRect(0, 236, 512, 20);

  return createTextureFromCanvas(gl, c, true);
}

function makeSignTexture(gl, topText, mainText, bgColor = '#1d362a', accentColor = '#d3ee78', textColor = '#ffffff', subText = '') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 176;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 176);

  // Crisp subtle inner border
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 496, 160);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (topText && subText) {
    ctx.fillStyle = accentColor;
    ctx.font = '700 28px Inter, -apple-system, sans-serif';
    ctx.fillText(topText, 256, 40);

    ctx.fillStyle = textColor;
    ctx.font = '800 48px Inter, -apple-system, sans-serif';
    ctx.fillText(mainText, 256, 94);

    ctx.fillStyle = 'rgba(255,255,255,0.74)';
    ctx.font = '600 21px Inter, -apple-system, sans-serif';
    ctx.fillText(subText, 256, 142);
  } else if (topText) {
    ctx.fillStyle = accentColor;
    ctx.font = '700 32px Inter, -apple-system, sans-serif';
    ctx.fillText(topText, 256, 54);

    ctx.fillStyle = textColor;
    ctx.font = '800 50px Inter, -apple-system, sans-serif';
    ctx.fillText(mainText, 256, 116);
  } else {
    ctx.fillStyle = textColor;
    ctx.font = '700 52px Inter, -apple-system, sans-serif';
    ctx.fillText(mainText, 256, 90);
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeEndcapTexture(gl, aisleId, label, sub, palette) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Deep forest green endcap header + realistic stacked feature display shelves
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 0, 256, 136);

  ctx.strokeStyle = 'rgba(211, 238, 120, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 120);

  // Top aisle pill
  ctx.fillStyle = '#d3ee78';
  ctx.fillRect(54, 22, 148, 34);
  ctx.fillStyle = '#1d362a';
  ctx.font = '800 22px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`AISLE ${aisleId}`, 128, 39);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px Inter, -apple-system, sans-serif';
  ctx.fillText(label.toUpperCase(), 128, 82);

  ctx.fillStyle = '#b9ccb9';
  ctx.font = '600 13px Inter, -apple-system, sans-serif';
  ctx.fillText(sub, 128, 110);

  // Lower feature display shelves right on the endcap
  ctx.fillStyle = '#ecece4';
  ctx.fillRect(0, 136, 256, 248);

  const shelves = [204, 272, 344];
  shelves.forEach((sy, r) => {
    ctx.fillStyle = 'rgba(25,40,30,0.08)';
    ctx.fillRect(0, sy - 54, 256, 12);
    for (let i = 0; i < 6; i++) {
      const col = palette[(i + r * 2) % palette.length];
      const bx = 14 + i * 39;
      const bh = 38 + ((i + r) % 2) * 8;
      ctx.fillStyle = col;
      ctx.fillRect(bx, sy - bh, 31, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.fillRect(bx + 3, sy - bh + 8, 25, 11);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(bx + 27, sy - bh, 4, bh);
    }
    ctx.fillStyle = '#c5cabf';
    ctx.fillRect(0, sy, 256, 9);
    // Yellow/lime feature price tag
    ctx.fillStyle = r === 0 ? '#d3ee78' : '#ffffff';
    ctx.fillRect(88, sy + 1, 80, 7);
  });

  // Kickplate
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 360, 256, 24);

  return createTextureFromCanvas(gl, c, false);
}

function makeShelfTexture(gl, aisleId, label, palette, style = 'dry') {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d');

  const isChilled = style === 'chilled';
  const isWarm = style === 'coffee' || style === 'pantry';

  // Backboard
  ctx.fillStyle = isChilled ? '#d9e6ec' : isWarm ? '#ece7dc' : '#edede5';
  ctx.fillRect(0, 0, 1024, 384);

  // Top forest header rail with aisle & 6 bay numbers
  ctx.fillStyle = isChilled ? '#284855' : '#1d362a';
  ctx.fillRect(0, 0, 1024, 42);

  ctx.fillStyle = '#d3ee78';
  ctx.font = '800 19px Inter, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`AISLE ${aisleId} · ${label.toUpperCase()}`, 18, 21);

  ctx.fillStyle = '#cbd9d0';
  ctx.font = '600 14px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  for (let b = 0; b < 6; b++) {
    ctx.fillText(`BAY 0${b + 1}`, 86 + b * 170, 21);
  }

  // 5 realistic shelf tiers with varied grocery package silhouettes
  const rowYs = [104, 168, 232, 296, 358];
  for (let r = 0; r < rowYs.length; r++) {
    const shelfY = rowYs[r];

    // Under-shelf shadow cast onto top of bay
    ctx.fillStyle = isChilled ? 'rgba(30,70,92,0.11)' : 'rgba(25,38,28,0.09)';
    ctx.fillRect(0, shelfY - 56, 1024, 14);

    // Draw richly varied groceries across 6 bays
    let x = 10;
    let idx = r * 17 + Number(aisleId) * 5;
    while (x < 1006) {
      const col = palette[idx % palette.length];
      const kind = idx % 5; // 0: box, 1: bottle/jar, 2: pouch/bag, 3: stacked cans, 4: carton

      if (kind === 0) {
        // Tall crisp box (cereal / pasta / crackers)
        const w = 22 + ((idx * 7) % 14);
        const h = 38 + ((idx * 5) % 14);
        ctx.fillStyle = col;
        ctx.fillRect(x, shelfY - h, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.86)';
        ctx.fillRect(x + 3, shelfY - h + 7, w - 6, 12);
        ctx.fillStyle = 'rgba(29,54,42,0.25)';
        ctx.fillRect(x + 5, shelfY - h + 11, w - 10, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.fillRect(x + w - 3, shelfY - h, 3, h);
        x += w + 4;
      } else if (kind === 1) {
        // Glass bottle or sauce jar with metallic cap
        const w = 16 + ((idx * 3) % 8);
        const h = 32 + ((idx * 7) % 16);
        ctx.fillStyle = col;
        ctx.fillRect(x, shelfY - h + 8, w, h - 8);
        // Neck & cap
        ctx.fillStyle = col;
        ctx.fillRect(x + w * 0.25, shelfY - h + 2, w * 0.5, 7);
        ctx.fillStyle = '#d4d9d2';
        ctx.fillRect(x + w * 0.2, shelfY - h, w * 0.6, 4);
        // Label
        ctx.fillStyle = '#f8f5ec';
        ctx.fillRect(x + 2, shelfY - h + 15, w - 4, 13);
        x += w + 5;
      } else if (kind === 2) {
        // Tapered snack / coffee / granola pouch
        const w = 24 + ((idx * 5) % 10);
        const h = 34 + ((idx * 3) % 12);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x + 3, shelfY - h);
        ctx.lineTo(x + w - 3, shelfY - h);
        ctx.lineTo(x + w, shelfY);
        ctx.lineTo(x, shelfY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.fillRect(x + 5, shelfY - h + 11, w - 10, 10);
        x += w + 4;
      } else if (kind === 3) {
        // Stacked cans (2-high)
        const w = 18;
        const h = 21;
        for (let st = 0; st < 2; st++) {
          const cy = shelfY - h - st * (h + 1);
          ctx.fillStyle = col;
          ctx.fillRect(x, cy, w, h);
          ctx.fillStyle = '#cfd5d1';
          ctx.fillRect(x, cy, w, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.82)';
          ctx.fillRect(x + 2, cy + 5, w - 4, 9);
        }
        x += w + 4;
      } else {
        // Gable-top carton / chilled tub
        const w = 20 + (idx % 6);
        const h = 38 + (idx % 10);
        ctx.fillStyle = col;
        ctx.fillRect(x, shelfY - h + 6, w, h - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.moveTo(x, shelfY - h + 6);
        ctx.lineTo(x + w / 2, shelfY - h);
        ctx.lineTo(x + w, shelfY - h + 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(x + 3, shelfY - h + 13, w - 6, 11);
        x += w + 4;
      }
      idx++;
    }

    // Metal shelf lip & crisp white + occasional lime SALE price tags
    ctx.fillStyle = '#c5c9c0';
    ctx.fillRect(0, shelfY, 1024, 9);
    ctx.fillStyle = '#aeb4aa';
    ctx.fillRect(0, shelfY + 7, 1024, 2);
    for (let px = 16; px < 1000; px += 48) {
      const isPromo = (px + r * 31) % 7 === 0;
      ctx.fillStyle = isPromo ? '#d3ee78' : '#ffffff';
      ctx.fillRect(px, shelfY + 1, isPromo ? 26 : 20, 6);
      if (isPromo) {
        ctx.fillStyle = '#1d362a';
        ctx.fillRect(px + 3, shelfY + 3, 12, 2);
      }
    }
  }

  // Lower dark kickplate
  ctx.fillStyle = '#1f2b25';
  ctx.fillRect(0, 367, 1024, 17);

  // 6 bay vertical dividers
  ctx.fillStyle = isChilled ? 'rgba(62,102,118,0.42)' : 'rgba(55,68,58,0.22)';
  for (let b = 1; b < 6; b++) {
    ctx.fillRect(b * 170 - 2, 42, 4, 325);
  }

  // Refrigerated glass door frames & specular highlights on Milk/Frozen aisles
  if (isChilled) {
    ctx.strokeStyle = 'rgba(105, 136, 150, 0.65)';
    ctx.lineWidth = 4;
    for (let dx = 0; dx < 1024; dx += 170) {
      ctx.strokeRect(dx + 3, 44, 164, 320);
      // Chrome handle bar
      ctx.fillStyle = '#dde6ea';
      ctx.fillRect(dx + 150, 152, 5, 90);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (const gx of [45, 385, 725]) {
      ctx.beginPath();
      ctx.moveTo(gx, 42); ctx.lineTo(gx + 55, 42); ctx.lineTo(gx + 10, 366); ctx.lineTo(gx - 35, 366);
      ctx.closePath();
      ctx.fill();
    }
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeProduceTexture(gl, code, title, primaryFruitColors) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');

  // Natural oak wood produce display bin with slatted apron
  ctx.fillStyle = '#c8a577';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#b18c5d';
  for (let y = 0; y < 192; y += 18) {
    ctx.fillRect(0, y, 512, 3);
  }

  // Deep forest-green Greenway signage band
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 118, 512, 74);
  ctx.fillStyle = '#d3ee78';
  ctx.fillRect(0, 118, 512, 4);

  ctx.fillStyle = '#d3ee78';
  ctx.font = '800 22px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`PRODUCE · ${code}`, 256, 144);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 16px Inter, -apple-system, sans-serif';
  ctx.fillText(title, 256, 170);

  // Wooden crates packed with colorful produce
  for (let i = 0; i < 4; i++) {
    const cx = 14 + i * 124;
    ctx.fillStyle = '#6c5237';
    ctx.fillRect(cx, 12, 112, 94);
    ctx.strokeStyle = '#8b6d4b';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx + 2, 14, 108, 90);
    const fruitColor = primaryFruitColors[i % primaryFruitColors.length];
    for (let f = 0; f < 15; f++) {
      ctx.fillStyle = fruitColor;
      ctx.beginPath();
      ctx.arc(cx + 18 + (f % 5) * 19, 32 + Math.floor(f / 5) * 24, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(cx + 15 + (f % 5) * 19, 29 + Math.floor(f / 5) * 24, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return createTextureFromCanvas(gl, c, false);
}

function makePromoStackTexture(gl, palette) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Stacked retail promo cartons & sale band
  ctx.fillStyle = '#d9ccb4';
  ctx.fillRect(0, 0, 128, 128);

  // Two stacked rows of crisp retail cases
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const bx = 6 + col * 60;
      const by = 10 + row * 56;
      ctx.fillStyle = palette[(row * 2 + col) % palette.length];
      ctx.fillRect(bx, by, 54, 48);
      ctx.fillStyle = 'rgba(255,255,255,0.84)';
      ctx.fillRect(bx + 6, by + 10, 42, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(bx + 49, by, 5, 48);
    }
  }

  // Greenway lime promo ribbon
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 52, 128, 22);
  ctx.fillStyle = '#d3ee78';
  ctx.font = '800 13px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FEATURED', 64, 63);

  return createTextureFromCanvas(gl, c, false);
}

function makeProduceCrateTexture(gl, fruitColor, accentColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#75593c';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#997954';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);

  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const cx = 22 + col * 28 + ((r % 2) * 4 - 2);
      const cy = 22 + r * 28;
      ctx.fillStyle = (r + col) % 3 === 0 ? accentColor : fruitColor;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return createTextureFromCanvas(gl, c, false);
}

function makeBakeryTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Warm artisan tile & timber bakery backdrop
  ctx.fillStyle = '#e7d8c3';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle cream subway tile pattern
  ctx.strokeStyle = 'rgba(130, 102, 74, 0.14)';
  ctx.lineWidth = 1.5;
  for (let y = 46; y < 256; y += 22) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  ctx.fillStyle = '#533d2c';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillStyle = '#f8e6c8';
  ctx.font = '800 22px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BAKERY · B1  —  WARM SOURDOUGH & PASTRIES', 256, 23);

  // Wooden bread racks with golden scored loaves & croissants
  for (const sy of [108, 174, 240]) {
    ctx.fillStyle = '#8f643e';
    ctx.fillRect(10, sy, 492, 10);
    for (let lx = 22; lx < 476; lx += 54) {
      ctx.fillStyle = lx % 108 === 22 ? '#b87f42' : '#d2a25c';
      ctx.beginPath();
      ctx.ellipse(lx + 21, sy - 16, 22, 16, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f5e4c8';
      ctx.fillRect(lx + 9, sy - 22, 24, 3.5);
      // Kraft paper wrap band
      ctx.fillStyle = '#eadac0';
      ctx.fillRect(lx + 15, sy - 16, 12, 16);
    }
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeDeliTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Modern sage-slate tile deli & cafe counter backdrop
  ctx.fillStyle = '#e5e3da';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#2d3b35';
  ctx.fillRect(0, 0, 512, 48);
  ctx.fillStyle = '#d3ee78';
  ctx.font = '800 22px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DELI & CAFE · C1  —  FRESH PREPARED FOODS', 256, 24);

  // Chalkboard menu panels
  ctx.fillStyle = '#24302a';
  ctx.fillRect(24, 60, 220, 74);
  ctx.fillRect(268, 60, 220, 74);
  ctx.strokeStyle = '#b49464';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 60, 220, 74);
  ctx.strokeRect(268, 60, 220, 74);

  ctx.fillStyle = '#f4f0e4';
  ctx.font = '700 15px Inter, -apple-system, sans-serif';
  ctx.fillText('ARTISAN SANDWICHES · $9', 134, 86);
  ctx.fillText('ROASTED HUMMUS & DIPS', 134, 112);
  ctx.fillText('WARM SOUPS & SALADS', 378, 86);
  ctx.fillText('MEDITERRANEAN OLIVES', 378, 112);

  // Chilled deli display trays
  ctx.fillStyle = '#d4dde0';
  ctx.fillRect(14, 148, 484, 98);
  const trayColors = ['#7c9954', '#d9bf8e', '#c95e42', '#e4c96b', '#526e45', '#b8825a'];
  for (let i = 0; i < 6; i++) {
    const tx = 24 + i * 78;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tx, 166, 68, 66);
    ctx.fillStyle = trayColors[i];
    ctx.fillRect(tx + 6, 174, 56, 48);
  }
  // Glass sneeze guard reflection
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 148, 484, 98);

  return createTextureFromCanvas(gl, c, false);
}

function makeDairyTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#d6e5ec';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#254452';
  ctx.fillRect(0, 0, 512, 44);
  ctx.fillStyle = '#dbf3fc';
  ctx.font = '800 22px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DAIRY · D1  —  GREEK YOGURT, CHEESE & EGGS', 256, 22);

  const colors = ['#ffffff', '#3e6d9c', '#d87a8c', '#d9b543', '#b8a996', '#6ca0c9'];
  for (let r = 0; r < 3; r++) {
    const sy = 104 + r * 66;
    ctx.fillStyle = '#eef7fa';
    ctx.fillRect(8, sy, 496, 8);
    for (let x = 16; x < 488; x += 26) {
      ctx.fillStyle = colors[(x + r * 3) % colors.length];
      ctx.fillRect(x, sy - 34, 19, 34);
      ctx.fillStyle = 'rgba(29,54,42,0.18)';
      ctx.fillRect(x + 2, sy - 25, 15, 7);
    }
  }

  // Refrigerated glass door frames & chrome handles
  ctx.strokeStyle = '#6c8b99';
  ctx.lineWidth = 4;
  for (let dx = 0; dx < 512; dx += 128) {
    ctx.strokeRect(dx + 2, 44, 124, 210);
    ctx.fillStyle = '#e5eef2';
    ctx.fillRect(dx + 112, 114, 5, 74);
  }

  return createTextureFromCanvas(gl, c, false);
}

function makeFloralTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');

  // Natural cedar stand with bright fresh bouquets
  ctx.fillStyle = '#b48a5a';
  ctx.fillRect(0, 96, 256, 96);
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 126, 256, 46);
  ctx.fillStyle = '#d3ee78';
  ctx.font = '800 18px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FRESH FLOWERS', 128, 149);

  // Leafy foliage & blooms
  ctx.fillStyle = '#3d6e42';
  ctx.fillRect(0, 0, 256, 98);
  const blooms = ['#f5d753', '#e86f86', '#ffffff', '#f29f4b', '#c68de6'];
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = blooms[i % blooms.length];
    ctx.beginPath();
    ctx.arc(16 + (i % 9) * 28, 16 + Math.floor(i / 9) * 22, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  return createTextureFromCanvas(gl, c, false);
}

function makeFrontCounterTexture(gl) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#c8a97e';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#1d362a';
  ctx.fillRect(0, 0, 256, 36);
  ctx.fillStyle = '#d3ee78';
  ctx.fillRect(0, 36, 256, 4);
  ctx.fillStyle = '#b08f62';
  for (let x = 0; x < 256; x += 20) {
    ctx.fillRect(x, 40, 2, 88);
  }
  return createTextureFromCanvas(gl, c, false);
}

// =========================================================
// GEOMETRY BATCH BUILDER
// =========================================================

class MeshBuilder {
  constructor() {
    this.verts = []; // x, y, z, nx, ny, nz, u, v
  }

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

  addBox(x0, y0, z0, x1, y1, z1, faces = { all: true }) {
    const all = faces.all;
    if (all || faces.south) {
      this.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    }
    if (all || faces.north) {
      this.addQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    }
    if (all || faces.east) {
      this.addQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    }
    if (all || faces.west) {
      this.addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    }
    if (all || faces.top) {
      this.addQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    }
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
    this.yaw = 0.08;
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

    // Produce islands P1, P2, P3
    for (const z of [ZONES.produceP1, ZONES.produceP2, ZONES.produceP3]) {
      this.colliders.push({
        id: z.id,
        x0: toWorld(z.x),
        z0: toWorld(z.y),
        x1: toWorld(z.x + z.w),
        z1: toWorld(z.y + z.h),
      });
    }

    // Back wall departments: Bakery B1, Deli C1, Dairy D1 (including front glass counters)
    for (const z of [ZONES.bakery, ZONES.deli, ZONES.dairy]) {
      this.colliders.push({
        id: z.id,
        x0: toWorld(z.x),
        z0: toWorld(z.y),
        x1: toWorld(z.x + z.w),
        z1: toWorld(z.y + z.h + 5),
      });
    }

    // Aisles 01 - 09 split into North & South gondola blocks with clear 3.0m center cross-aisle
    for (const a of AISLES) {
      for (const [suffix, by, bh] of [
        ['N', AISLE_BAYS.northY, AISLE_BAYS.northH],
        ['S', AISLE_BAYS.southY, AISLE_BAYS.southH],
      ]) {
        this.colliders.push({
          id: `aisle${a.id}-${suffix}`,
          x0: toWorld(a.x),
          z0: toWorld(by - 3),
          x1: toWorld(a.x + a.w),
          z1: toWorld(by + bh + 3),
        });
      }
    }

    // Decorative front counters along South wall
    ZONES.frontCounters.forEach((lane, i) => {
      this.colliders.push({
        id: `front-counter-${i + 1}`,
        x0: toWorld(lane.x),
        z0: toWorld(lane.y),
        x1: toWorld(lane.x + lane.w),
        z1: toWorld(lane.y + lane.h),
      });
    });

    // Entrance floral stand tucked along South-West corner
    this.colliders.push({
      id: 'floral-stand',
      x0: toWorld(26),
      z0: toWorld(304),
      x1: toWorld(86),
      z1: toWorld(330),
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
        vec3 lightDir = normalize(vec3(0.32, 0.92, 0.24));
        float diff = max(dot(n, lightDir), 0.0);
        float hemi = 0.5 + 0.5 * n.y;
        float shade = 0.66 + 0.22 * diff + 0.14 * hemi;
        vec3 col = texColor.rgb * uTint * shade;

        // Subtle airy distance haze across the 65-meter store
        float dist = length(vWorldPos - uCamPos);
        float fog = clamp((dist - 22.0) / 56.0, 0.0, 0.36);
        vec3 fogCol = vec3(0.94, 0.945, 0.92);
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
    gl.clearColor(0.94, 0.945, 0.92, 1.0);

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
    const glassWallTex = makeStorefrontGlassTexture(gl);
    const whiteTex = makeSolidTexture(gl, '#ffffff');
    const woodTex = makeSolidTexture(gl, '#b99364');
    const darkGreenTex = makeSolidTexture(gl, '#1d362a');
    const warmLightTex = makeSolidTexture(gl, '#fffdf4');

    // 1. Floor (65m x 29.2m terrazzo)
    const floorB = new MeshBuilder();
    floorB.addQuad(
      [0, 0, STORE_D],
      [STORE_W, 0, STORE_D],
      [STORE_W, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      STORE_W * 0.65,
      STORE_D * 0.65
    );
    this.meshes.push(floorB.upload(gl, floorTex));

    // Subtle welcome mat just inside the entrance
    const matB = new MeshBuilder();
    matB.addQuad(
      [toWorld(108), 0.015, STORE_D - 0.5],
      [toWorld(164), 0.015, STORE_D - 0.5],
      [toWorld(164), 0.015, STORE_D - 2.6],
      [toWorld(108), 0.015, STORE_D - 2.6],
      [0, 1, 0]
    );
    this.meshes.push(matB.upload(gl, darkGreenTex, [0.95, 1, 0.95]));

    // 2. Ceiling
    const ceilB = new MeshBuilder();
    ceilB.addQuad(
      [0, CEILING_H, 0],
      [STORE_W, CEILING_H, 0],
      [STORE_W, CEILING_H, STORE_D],
      [0, CEILING_H, STORE_D],
      [0, -1, 0],
      STORE_W * 0.25,
      STORE_D * 0.25
    );
    this.meshes.push(ceilB.upload(gl, ceilTex));

    // 3. Perimeter Store Walls (North, West, East warm market walls + South daylight glass storefront)
    const wallB = new MeshBuilder();
    // North wall (z = 0)
    wallB.addQuad([0, 0, 0], [STORE_W, 0, 0], [STORE_W, CEILING_H, 0], [0, CEILING_H, 0], [0, 0, 1], STORE_W / 3.4, 1);
    // West wall (x = 0)
    wallB.addQuad([0, 0, STORE_D], [0, 0, 0], [0, CEILING_H, 0], [0, CEILING_H, STORE_D], [1, 0, 0], STORE_D / 3.4, 1);
    // East wall (x = STORE_W)
    wallB.addQuad([STORE_W, 0, 0], [STORE_W, 0, STORE_D], [STORE_W, CEILING_H, STORE_D], [STORE_W, CEILING_H, 0], [-1, 0, 0], STORE_D / 3.4, 1);
    this.meshes.push(wallB.upload(gl, wallTex));

    // South sunlit glass storefront wall (z = STORE_D)
    const southB = new MeshBuilder();
    southB.addQuad([STORE_W, 0, STORE_D], [0, 0, STORE_D], [0, CEILING_H, STORE_D], [STORE_W, CEILING_H, STORE_D], [0, 0, -1], STORE_W / 6.5, 1);
    this.meshes.push(southB.upload(gl, glassWallTex));

    // 4. Architectural Steel Roof Trusses, Suspended Linear LED Light Fixtures & Timber Produce Pergola
    const trussB = new MeshBuilder();
    const lightB = new MeshBuilder();
    const poleB = new MeshBuilder();
    const timberB = new MeshBuilder();

    // Cross-store dark green ceiling beams
    for (let bz = 4.5; bz < STORE_D - 2; bz += 6.2) {
      trussB.addBox(0.1, CEILING_H - 0.24, bz - 0.12, STORE_W - 0.1, CEILING_H, bz + 0.12, { all: true });
    }

    // Suspended warm linear LED light fixtures running down every walkway & main concourse
    const walkwayXs = [136, 218, 284, 350, 416, 482, 548, 614, 680, 754];
    for (const wx of walkwayXs) {
      const mx = toWorld(wx);
      for (const segZ of [
        [toWorld(96), toWorld(162)],
        [toWorld(186), toWorld(252)],
      ]) {
        const z0 = segZ[0], z1 = segZ[1];
        // Metal housing
        trussB.addBox(mx - 0.12, CEILING_H - 0.82, z0, mx + 0.12, CEILING_H - 0.72, z1, { all: true });
        // Bright glowing LED lens underneath
        lightB.addQuad(
          [mx - 0.10, CEILING_H - 0.83, z0],
          [mx + 0.10, CEILING_H - 0.83, z0],
          [mx + 0.10, CEILING_H - 0.83, z1],
          [mx - 0.10, CEILING_H - 0.83, z1],
          [0, -1, 0]
        );
        // Suspension wires
        poleB.addBox(mx - 0.015, CEILING_H - 0.72, z0 + 0.5, mx + 0.015, CEILING_H, z0 + 0.53, { all: true });
        poleB.addBox(mx - 0.015, CEILING_H - 0.72, z1 - 0.53, mx + 0.015, CEILING_H, z1 - 0.5, { all: true });
      }
    }

    // Bright linear LED light run along the wide East-West center cross-aisle (H_MID)
    {
      const midZ = toWorld(178);
      for (let bx = toWorld(150); bx < toWorld(740); bx += 9.5) {
        const bx1 = Math.min(toWorld(748), bx + 7.2);
        trussB.addBox(bx, CEILING_H - 0.82, midZ - 0.12, bx1, CEILING_H - 0.72, midZ + 0.12, { all: true });
        lightB.addQuad(
          [bx, CEILING_H - 0.83, midZ - 0.10],
          [bx1, CEILING_H - 0.83, midZ - 0.10],
          [bx1, CEILING_H - 0.83, midZ + 0.10],
          [bx, CEILING_H - 0.83, midZ + 0.10],
          [0, -1, 0]
        );
        poleB.addBox(bx + 0.4, CEILING_H - 0.72, midZ - 0.015, bx + 0.43, CEILING_H, midZ + 0.015, { all: true });
        poleB.addBox(bx1 - 0.43, CEILING_H - 0.72, midZ - 0.015, bx1 - 0.4, CEILING_H, midZ + 0.015, { all: true });
      }
    }

    // Warm oak pergola slats suspended over the Produce market wing!
    for (let pz = toWorld(64); pz <= toWorld(282); pz += 1.45) {
      timberB.addBox(toWorld(12), 3.72, pz, toWorld(114), 3.92, pz + 0.14, { all: true });
    }
    timberB.addBox(toWorld(108), 3.64, toWorld(64), toWorld(114), 3.96, toWorld(282), { all: true });

    // 5. Produce Islands P1, P2, P3 (Multi-tier oak tables + raised 3D fruit crates + chalkboard signs)
    const produceSpecs = [
      {
        zone: ZONES.produceP1,
        colors: ['#e8c93a', '#c9413b', '#e58624', '#8ab84e'],
        crates: [
          ['#ecd03e', '#d6b229'],
          ['#c9413b', '#e36e5b'],
          ['#e88b26', '#f2aa44'],
        ],
        signSub: 'BANANAS · APPLES · CITRUS',
      },
      {
        zone: ZONES.produceP2,
        colors: ['#3c5733', '#2e6b38', '#5fa440', '#c73e34'],
        crates: [
          ['#3c5733', '#5a7c45'],
          ['#2e6b38', '#519450'],
          ['#5fa440', '#8dc765'],
        ],
        signSub: 'HASS AVOCADOS · SALADS',
      },
      {
        zone: ZONES.produceP3,
        colors: ['#d4732c', '#7c4569', '#4f8c44', '#c9a66b'],
        crates: [
          ['#3a7a40', '#63a85c'],
          ['#d4732c', '#e59449'],
          ['#87476d', '#a6688a'],
        ],
        signSub: 'BABY SPINACH · HERBS · ROOTS',
      },
    ];

    for (const spec of produceSpecs) {
      const z = spec.zone;
      const x0 = toWorld(z.x), z0 = toWorld(z.y);
      const x1 = toWorld(z.x + z.w), z1 = toWorld(z.y + z.h);
      const sideTex = makeProduceTexture(gl, z.label, spec.zone.title, spec.colors);

      // Oak lower display base
      const baseB = new MeshBuilder();
      baseB.addBox(x0, 0, z0, x1, 0.96, z1, { north: true, south: true, east: true, west: true });
      this.meshes.push(baseB.upload(gl, sideTex));

      // Top wooden table deck
      timberB.addBox(x0 - 0.06, 0.94, z0 - 0.06, x1 + 0.06, 1.02, z1 + 0.06, { all: true });

      // 3D raised wooden produce crates arranged in 2 rows x 3 cols on top of the table!
      const cw = (x1 - x0 - 0.55) / 3;
      const cd = (z1 - z0 - 0.45) / 2;
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          const cx0 = x0 + 0.16 + col * (cw + 0.11);
          const cz0 = z0 + 0.14 + row * (cd + 0.16);
          const pair = spec.crates[(row + col) % spec.crates.length];
          const crateTex = makeProduceCrateTexture(gl, pair[0], pair[1]);
          const crateB = new MeshBuilder();
          crateB.addBox(cx0, 1.02, cz0, cx0 + cw, 1.26, cz0 + cd, { all: true });
          this.meshes.push(crateB.upload(gl, crateTex));
        }
      }

      // Hanging Produce Market sign above island
      const signTex = makeSignTexture(gl, `PRODUCE · ${z.label}`, z.title, '#1d362a', '#d3ee78', '#ffffff', spec.signSub);
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const signB = new MeshBuilder();
      signB.addBox(cx - 1.35, 2.75, cz - 0.08, cx + 1.35, 3.45, cz + 0.08, { all: true });
      this.meshes.push(signB.upload(gl, signTex));
      poleB.addBox(cx - 0.9, 3.45, cz - 0.02, cx - 0.86, 3.72, cz + 0.02, { all: true });
      poleB.addBox(cx + 0.86, 3.45, cz - 0.02, cx + 0.9, 3.72, cz + 0.02, { all: true });
    }

    // 6. Back-Wall Perimeter Departments: Bakery B1, Deli & Cafe C1, Dairy D1
    // Bakery B1
    {
      const b = ZONES.bakery;
      const x0 = toWorld(b.x), z0 = toWorld(b.y);
      const x1 = toWorld(b.x + b.w), z1 = toWorld(b.y + b.h);
      const bakTex = makeBakeryTexture(gl);
      const bakB = new MeshBuilder();
      bakB.addBox(x0, 0, z0, x1, 2.65, z1, { all: true });
      this.meshes.push(bakB.upload(gl, bakTex));

      // Protruding front pastry showcase counter & warm oak awning canopy
      const counterTex = makeFrontCounterTexture(gl);
      const cntB = new MeshBuilder();
      cntB.addBox(x0 + 0.3, 0, z1, x1 - 0.3, 1.04, z1 + 0.42, { all: true });
      this.meshes.push(cntB.upload(gl, counterTex));
      timberB.addBox(x0 - 0.15, 2.65, z1 - 0.2, x1 + 0.15, 2.82, z1 + 0.65, { all: true });

      const signTex = makeSignTexture(gl, 'FRESH DAILY', 'BAKERY · B1', '#5a402c', '#f7dfb8', '#ffffff', 'Sourdough · Croissants · Baguettes');
      const cx = (x0 + x1) / 2;
      const signB = new MeshBuilder();
      signB.addBox(cx - 2.6, 3.05, z1 - 0.08, cx + 2.6, 3.85, z1 + 0.1, { all: true });
      this.meshes.push(signB.upload(gl, signTex));
    }

    // Deli & Cafe C1 (NEW!)
    {
      const d = ZONES.deli;
      const x0 = toWorld(d.x), z0 = toWorld(d.y);
      const x1 = toWorld(d.x + d.w), z1 = toWorld(d.y + d.h);
      const deliTex = makeDeliTexture(gl);
      const deliB = new MeshBuilder();
      deliB.addBox(x0, 0, z0, x1, 2.65, z1, { all: true });
      this.meshes.push(deliB.upload(gl, deliTex));

      const counterTex = makeFrontCounterTexture(gl);
      const cntB = new MeshBuilder();
      cntB.addBox(x0 + 0.3, 0, z1, x1 - 0.3, 1.06, z1 + 0.42, { all: true });
      this.meshes.push(cntB.upload(gl, counterTex));
      trussB.addBox(x0 - 0.15, 2.65, z1 - 0.2, x1 + 0.15, 2.82, z1 + 0.62, { all: true });

      const signTex = makeSignTexture(gl, 'PREPARED FRESH', 'DELI & CAFE · C1', '#273830', '#d3ee78', '#ffffff', 'Sandwiches · Hummus · Hot Soup');
      const cx = (x0 + x1) / 2;
      const signB = new MeshBuilder();
      signB.addBox(cx - 2.6, 3.05, z1 - 0.08, cx + 2.6, 3.85, z1 + 0.1, { all: true });
      this.meshes.push(signB.upload(gl, signTex));
    }

    // Dairy D1
    {
      const d = ZONES.dairy;
      const x0 = toWorld(d.x), z0 = toWorld(d.y);
      const x1 = toWorld(d.x + d.w), z1 = toWorld(d.y + d.h);
      const dairyTex = makeDairyTexture(gl);
      const dairyB = new MeshBuilder();
      dairyB.addBox(x0, 0, z0, x1, 2.7, z1, { all: true });
      this.meshes.push(dairyB.upload(gl, dairyTex));

      // Cool illuminated upper valance
      lightB.addBox(x0, 2.66, z1 - 0.05, x1, 2.74, z1 + 0.22, { all: true });

      const signTex = makeSignTexture(gl, 'CHILLED', 'DAIRY · D1', '#254452', '#d2f0ff', '#ffffff', 'Greek Yogurt · Eggs · Cheese');
      const cx = (x0 + x1) / 2;
      const signB = new MeshBuilder();
      signB.addBox(cx - 2.8, 3.05, z1 - 0.08, cx + 2.8, 3.85, z1 + 0.1, { all: true });
      this.meshes.push(signB.upload(gl, signTex));
    }

    // 7. Nine Detailed Double-Sided Supermarket Gondola Aisles (01 - 09) + Endcap Displays + Overhead Signs
    const aislePalettes = {
      '01': ['#d9a441', '#3e8e8b', '#5b8cc4', '#a83c3c', '#b08b64', '#4a3228'],
      '02': ['#345937', '#c43b31', '#c4a96a', '#548c4d', '#6e9644', '#472a36'],
      '03': ['#28589c', '#ba3b38', '#d67431', '#dfb243', '#734b8c', '#5a8248'],
      '04': ['#b83830', '#4f7a42', '#d4822e', '#63384a', '#d9b543', '#2e5d75'],
      '05': ['#c79f66', '#3a5d8a', '#bf4c37', '#8f3f58', '#254336', '#d9a441'],
      '06': ['#4a3228', '#8c5a3c', '#264538', '#b88b5a', '#6e3838', '#d4b896'],
      '07': ['#3f7d6e', '#5ca2c9', '#d46a33', '#7ba646', '#c74861', '#e8c43a'],
      '08': ['#cfc8ba', '#6ca0d1', '#7da174', '#c74c4c', '#eb8c23', '#eef2f5'],
      '09': ['#6b3e82', '#e5a324', '#4f994a', '#b83d33', '#ebe2cc', '#5187b8'],
    };

    for (const a of AISLES) {
      const x0 = toWorld(a.x);
      const x1 = toWorld(a.x + a.w);
      const style = a.id === '08' || a.id === '09' ? 'chilled' : a.id === '06' ? 'coffee' : 'dry';
      const palette = aislePalettes[a.id];

      const shelfTex = makeShelfTexture(gl, a.id, a.label, palette, style);
      const endcapTex = makeEndcapTexture(gl, a.id, a.label, a.sub, palette);
      const promoStackTex = makePromoStackTexture(gl, palette);

      // Build twin North & South gondola blocks separated by the open center cross-aisle!
      for (const [by, bh] of [
        [AISLE_BAYS.northY, AISLE_BAYS.northH],
        [AISLE_BAYS.southY, AISLE_BAYS.southH],
      ]) {
        const z0 = toWorld(by);
        const z1 = toWorld(by + bh);

        const shelfSides = new MeshBuilder();
        shelfSides.addBox(x0, 0, z0, x1, 2.48, z1, { east: true, west: true });
        this.meshes.push(shelfSides.upload(gl, shelfTex));

        const caps = new MeshBuilder();
        caps.addBox(x0, 0, z0, x1, 2.48, z1, { north: true, south: true });
        this.meshes.push(caps.upload(gl, endcapTex));

        const topCap = new MeshBuilder();
        topCap.addBox(x0, 0, z0, x1, 2.48, z1, { top: true });
        this.meshes.push(topCap.upload(gl, whiteTex, [0.85, 0.87, 0.83]));

        // Compact 3D Promo Base Pedestals at ends (kept shallow so cross-aisle stays 3m wide!)
        const promoB = new MeshBuilder();
        promoB.addBox(x0 + 0.35, 0, z1, x1 - 0.35, 0.58, z1 + 0.24, { all: true });
        promoB.addBox(x0 + 0.35, 0, z0 - 0.24, x1 - 0.35, 0.58, z0, { all: true });
        this.meshes.push(promoB.upload(gl, promoStackTex));
      }

      // Double-sided hanging overhead aisle signs at South, Center Cross-Aisle, and North ends
      const signTex = makeSignTexture(gl, `AISLE ${a.id}`, a.label.toUpperCase(), '#1d362a', '#d3ee78', '#ffffff', a.sub);
      const cx = (x0 + x1) / 2;
      const zNorth = toWorld(AISLE_BAYS.northY) + 0.2;
      const zSouth = toWorld(AISLE_BAYS.southY + AISLE_BAYS.southH) - 0.2;
      for (const sz of [zSouth, zNorth]) {
        const sB = new MeshBuilder();
        sB.addBox(cx - 1.15, 2.82, sz - 0.08, cx + 1.15, 3.55, sz + 0.08, { all: true });
        this.meshes.push(sB.upload(gl, signTex));

        poleB.addBox(cx - 0.78, 3.55, sz - 0.025, cx - 0.73, CEILING_H, sz + 0.025, { all: true });
        poleB.addBox(cx + 0.73, 3.55, sz - 0.025, cx + 0.78, CEILING_H, sz + 0.025, { all: true });
      }
    }

    // 8. Entrance Fresh Floral Display Stand & Decorative Front Counters (non-interactive scenery)
    {
      const floralTex = makeFloralTexture(gl);
      const fx0 = toWorld(26), fz0 = toWorld(304);
      const fx1 = toWorld(86), fz1 = toWorld(330);
      const floralB = new MeshBuilder();
      floralB.addBox(fx0, 0, fz0, fx1, 1.32, fz1, { all: true });
      this.meshes.push(floralB.upload(gl, floralTex));

      // Upper tiered bloom box
      const tierB = new MeshBuilder();
      tierB.addBox(fx0 + 0.4, 1.32, fz0 + 0.4, fx1 - 0.4, 1.65, fz1 - 0.3, { all: true });
      this.meshes.push(tierB.upload(gl, floralTex));
    }

    const frontCounterTex = makeFrontCounterTexture(gl);
    for (const lane of ZONES.frontCounters) {
      const x0 = toWorld(lane.x), z0 = toWorld(lane.y);
      const x1 = toWorld(lane.x + lane.w), z1 = toWorld(lane.y + lane.h);
      const cB = new MeshBuilder();
      cB.addBox(x0, 0, z0, x1, 0.98, z1, { all: true });
      this.meshes.push(cB.upload(gl, frontCounterTex));
    }

    // Welcome banner over Entrance on South-West storefront
    {
      const signTex = makeSignTexture(gl, 'GREENWAY MARKET', 'WELCOME · ENTRANCE', '#1d362a', '#d3ee78', '#ffffff', 'Riverside Flagship Market');
      const sB = new MeshBuilder();
      sB.addBox(toWorld(92), 3.0, STORE_D - 0.22, toWorld(182), 3.85, STORE_D - 0.04, { all: true });
      this.meshes.push(sB.upload(gl, signTex));
    }

    // Upload batched architectural trim & lighting geometry
    this.meshes.push(trussB.upload(gl, darkGreenTex, [1, 1, 1]));
    this.meshes.push(timberB.upload(gl, woodTex, [1, 1, 1]));
    this.meshes.push(lightB.upload(gl, warmLightTex, [1.22, 1.22, 1.18]));
    this.meshes.push(poleB.upload(gl, whiteTex, [0.58, 0.62, 0.60]));
  }

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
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

    // Drag canvas horizontally to gently steer/look left & right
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
      this.yaw -= dx * 0.0052;
      this.notifyPose();
    });

    const endDrag = () => {
      this.isPointerDragging = false;
    };
    this.canvas.addEventListener('pointerup', (e) => {
      const wasDrag = this.pointerMoved;
      endDrag();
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
    this.yaw = 0.08;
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
    if (nx < CART_RADIUS + 0.35 || nx > STORE_W - CART_RADIUS - 0.35) return true;
    if (nz < CART_RADIUS + 0.35 || nz > STORE_D - CART_RADIUS - 0.35) return true;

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

  // Find the closest grocery list item within reach
  getNearbyInteraction() {
    const items = this.callbacks.getCandidateItems ? this.callbacks.getCandidateItems() : [];
    const selectedId = this.callbacks.getSelectedId ? this.callbacks.getSelectedId() : null;
    const reachM = 3.2;

    let bestItem = null;
    let bestScore = Infinity;

    for (const item of items) {
      const ix = toWorld(item.accessPoint.x);
      const iz = toWorld(item.accessPoint.y);
      const dist = Math.hypot(this.x - ix, this.z - iz);
      if (dist <= reachM) {
        const score = dist - (item.id === selectedId ? 0.65 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestItem = { type: 'item', item, dist };
        }
      }
    }

    return bestItem;
  }

  refreshNearby() {
    const nearby = this.getNearbyInteraction();
    const nearbyKey = nearby ? `item:${nearby.item.id}` : null;
    if (nearbyKey !== this.lastNearbyId) {
      this.lastNearbyId = nearbyKey;
      if (this.callbacks.onNearbyChange) {
        this.callbacks.onNearbyChange(nearby);
      }
    }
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

    // Balanced, smooth shopping-cart speed & agile cornering across the 65m store (Shift boosts faster)
    const boost = this.keys.has('shift') ? 1.3 : 1.0;
    const maxSpeedForward = 3.55 * boost; // m/s
    const maxSpeedReverse = 2.2 * boost;  // m/s
    const maxTurn = 2.0;                  // rad/s

    const targetSpeed = fwdInput >= 0 ? fwdInput * maxSpeedForward : fwdInput * maxSpeedReverse;
    const targetTurn = turnInput * maxTurn;

    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 10.5);
    this.turnVel += (targetTurn - this.turnVel) * Math.min(1, dt * 12.5);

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

    this.refreshNearby();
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
    // Keep horizontal FOV natural whether panoramic top split or narrower viewport
    let vFovDeg = 62;
    if (aspect < 1.28) {
      vFovDeg = Math.min(76, 62 + (1.28 - aspect) * 34);
    } else if (aspect > 2.0) {
      vFovDeg = Math.max(46, 62 - (aspect - 2.0) * 13);
    }
    const proj = mat4Perspective((vFovDeg * Math.PI) / 180, aspect, 0.12, 110);

    const fx = Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const eye = [this.x, EYE_H, this.z];
    const center = [this.x + fx, EYE_H - 0.05, this.z + fz];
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
