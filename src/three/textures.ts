import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

function makeTex(
  key: string,
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const fullKey = `${key}_${repeatX}_${repeatY}`;
  const existing = cache.get(fullKey);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(fullKey, tex);
  return tex;
}

export function getTropicalGrassTexture(repX = 6, repY = 6): THREE.CanvasTexture {
  return makeTex(
    'tropical_grass',
    128,
    (ctx, s) => {
      ctx.fillStyle = '#5e8c44';
      ctx.fillRect(0, 0, s, s);
      const greens = ['#6aa04d', '#54803c', '#74ab54', '#4d7636'];
      for (let i = 0; i < 220; i++) {
        ctx.fillStyle = greens[i % greens.length];
        const x = (i * 37) % s;
        const y = (i * 53) % s;
        ctx.fillRect(x, y, 4 + (i % 5), 3 + (i % 4));
      }
      ctx.fillStyle = '#85bd5d';
      for (let i = 0; i < 65; i++) {
        const x = (i * 29 + 11) % s;
        const y = (i * 41 + 7) % s;
        ctx.fillRect(x, y, 2, 5);
      }
    },
    repX,
    repY
  );
}

export function getSoilTexture(wet: boolean): THREE.CanvasTexture {
  return makeTex(
    wet ? 'soil_wet' : 'soil_dry',
    128,
    (ctx, s) => {
      ctx.fillStyle = wet ? '#4a2e19' : '#7b5231';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        ctx.fillStyle = wet ? '#3b2312' : '#654024';
        ctx.fillRect(0, y, s, 6);
        ctx.fillStyle = wet ? '#5a3a22' : '#8c603c';
        ctx.fillRect(0, y + 6, s, 5);
      }
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,230,200,0.08)';
        ctx.fillRect((i * 43) % s, (i * 61) % s, 3, 2);
      }
    },
    1,
    1
  );
}

export function getVillagePathTexture(repX = 1, repY = 8): THREE.CanvasTexture {
  return makeTex(
    'village_path',
    128,
    (ctx, s) => {
      ctx.fillStyle = '#b99d76';
      ctx.fillRect(0, 0, s, s);
      const tones = ['#c7b08e', '#a98e68', '#bda685', '#9e8462'];
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const ox = (row % 2) * 14;
          const x = (col * 32 + ox) % s;
          const y = row * 32 + 3;
          ctx.fillStyle = tones[(row * 4 + col) % tones.length];
          ctx.fillRect(x + 2, y + 2, 26, 24);
          ctx.strokeStyle = 'rgba(72, 54, 34, 0.25)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, 26, 24);
        }
      }
    },
    repX,
    repY
  );
}

export function getRoofTileTexture(baseHex: string): THREE.CanvasTexture {
  return makeTex(
    `roof_${baseHex}`,
    128,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(0, y + 13, s, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(0, y, s, 2);
        for (let x = (y % 32 === 0 ? 0 : 8); x < s; x += 16) {
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(x, y, 2, 16);
        }
      }
    },
    2,
    2
  );
}

export function getBambooWallTexture(baseHex: string): THREE.CanvasTexture {
  return makeTex(
    `wall_${baseHex}`,
    128,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 12) {
        ctx.fillStyle = 'rgba(60, 35, 15, 0.11)';
        ctx.fillRect(0, y, s, 2);
      }
      for (let x = 0; x < s; x += 16) {
        ctx.fillStyle = 'rgba(60, 35, 15, 0.08)';
        ctx.fillRect(x, 0, 2, s);
      }
    },
    2,
    2
  );
}

export function getWaterTexture(): THREE.CanvasTexture {
  return makeTex(
    'pond_water',
    128,
    (ctx, s) => {
      ctx.fillStyle = '#1f9bb8';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      for (let i = 0; i < 24; i++) {
        const x = (i * 31) % s;
        const y = (i * 23) % s;
        ctx.fillRect(x, y, 18, 2);
      }
      ctx.fillStyle = 'rgba(10, 60, 75, 0.14)';
      for (let i = 0; i < 18; i++) {
        const x = (i * 47) % s;
        const y = (i * 19) % s;
        ctx.fillRect(x, y, 14, 3);
      }
    },
    2,
    2
  );
}

/** Realistic dark-blue photovoltaic solar panel cell grid texture */
export function getSolarPanelTexture(): THREE.CanvasTexture {
  return makeTex(
    'solar_panel',
    128,
    (ctx, s) => {
      ctx.fillStyle = '#0f2557';
      ctx.fillRect(0, 0, s, s);
      const cols = 4;
      const rows = 6;
      const cw = s / cols;
      const ch = s / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#163578' : '#122c66';
          ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
        }
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.lineWidth = 2;
      for (let c = 1; c < cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cw, 0);
        ctx.lineTo(c * cw, s);
        ctx.stroke();
      }
      ctx.lineWidth = 1.5;
      for (let r = 1; r < rows; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * ch);
        ctx.lineTo(s, r * ch);
        ctx.stroke();
      }
    },
    1,
    1
  );
}
