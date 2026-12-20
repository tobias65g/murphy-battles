import * as THREE from 'three';
import { SkinAuraKind, SkinThemeSpec, isNonDefaultTheme } from '../shared/skinThemes';

function markNoOutlineLocal(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    child.userData.noOutline = true;
  });
}

/**
 * Paints rich procedural surface detail (gradient + pattern) onto a fighter's
 * body CanvasTexture so non-default skins genuinely look like their theme.
 */
export function paintSkinSurface3D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: SkinThemeSpec,
  baseFill: string,
  overlayOnly = false
): void {
  if (!isNonDefaultTheme(theme)) return;

  ctx.save();
  const sc = Math.max(0.5, w / 128);
  if (!overlayOnly) {
    if (theme.pattern === 'rainbow') {
      const bands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
      const g = ctx.createLinearGradient(0, 0, w, h);
      bands.forEach((c, i) => g.addColorStop(i / (bands.length - 1), c));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (theme.pattern === 'flames') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, theme.gradTop);
      g.addColorStop(0.42, baseFill);
      g.addColorStop(1, theme.gradBot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, theme.gradTop);
      g.addColorStop(0.5, baseFill);
      g.addColorStop(1, theme.gradBot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, theme.gradTop);
    g.addColorStop(0.55, 'rgba(255,255,255,0)');
    g.addColorStop(1, theme.gradBot);
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  switch (theme.pattern) {
    case 'flames': {
      const drawLayer = (count: number, minY: number, maxAmp: number, col: string, alpha: number, phase: number) => {
        ctx.fillStyle = col;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(0, h);
        const step = w / count;
        for (let i = 0; i <= count; i++) {
          const x = i * step;
          const peak = minY - (Math.sin(i * 2.3 + phase) * 0.5 + 0.5) * maxAmp;
          const midX = x + step * 0.5;
          ctx.quadraticCurveTo(x + step * 0.2, peak + maxAmp * 0.35, midX, peak);
          ctx.quadraticCurveTo(x + step * 0.8, peak + maxAmp * 0.45, x + step, minY + maxAmp * 0.42);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      };
      drawLayer(6, h * 0.46, h * 0.29, '#dc2626', 0.86, 0.3);
      drawLayer(7, h * 0.6, h * 0.25, '#f97316', 0.92, 1.7);
      drawLayer(8, h * 0.74, h * 0.19, '#fde047', 0.95, 3.1);
      ctx.globalAlpha = 0.92;
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#fef9c3' : '#fb923c';
        ctx.beginPath();
        ctx.arc(((i * 43 + 7) % 128) * sc, ((i * 29 + 11) % 88) * (h / 128), (1.35 + (i % 3) * 0.85) * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'lava-cracks': {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const fissures = [
        [[0.12, 0], [0.22, 0.26], [0.15, 0.52], [0.34, 0.78], [0.28, 1]],
        [[0.52, 0], [0.46, 0.32], [0.64, 0.54], [0.58, 0.86], [0.7, 1]],
        [[0.84, 0], [0.78, 0.28], [0.92, 0.62], [0.82, 1]],
        [[0.22, 0.26], [0.46, 0.32], [0.78, 0.28]],
        [[0.15, 0.52], [0.42, 0.62], [0.64, 0.54]],
        [[0.34, 0.78], [0.58, 0.86], [0.86, 0.76]],
      ];
      const strokeAll = (col: string, lw: number, alpha: number) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.globalAlpha = alpha;
        for (const path of fissures) {
          ctx.beginPath();
          path.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px * w, py * h) : ctx.lineTo(px * w, py * h)));
          ctx.stroke();
        }
      };
      strokeAll('#1c1917', 7.4 * sc, 0.52);
      strokeAll(theme.glowColor || '#f97316', 5.2 * sc, 0.45);
      strokeAll(theme.glowColor || '#f97316', 3.4 * sc, 0.94);
      strokeAll('#fef08a', 1.45 * sc, 0.98);
      break;
    }
    case 'frost-facets':
    case 'prism': {
      const cols =
        theme.pattern === 'prism'
          ? ['rgba(34,211,238,0.38)', 'rgba(232,121,249,0.36)', 'rgba(250,204,21,0.34)', 'rgba(255,255,255,0.46)']
          : ['rgba(255,255,255,0.42)', 'rgba(186,230,253,0.32)', 'rgba(14,165,233,0.26)', 'rgba(255,255,255,0.2)'];
      const cell = Math.max(24 * sc, w / 4);
      let idx = 0;
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          ctx.fillStyle = cols[idx++ % cols.length];
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + cell, y);
          ctx.lineTo(x + cell * 0.45, y + cell);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = cols[idx++ % cols.length];
          ctx.beginPath();
          ctx.moveTo(x + cell, y);
          ctx.lineTo(x + cell, y + cell);
          ctx.lineTo(x + cell * 0.45, y + cell);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.68)';
      ctx.lineWidth = 1.6 * sc;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(((i * 29) % 128) * sc, 0);
        ctx.lineTo(((i * 29 + 52) % 128) * sc, h);
        ctx.stroke();
      }
      break;
    }
    case 'circuits': {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < 7; i++) {
        const y = ((i + 0.5) / 7) * h;
        const turnX = (((i * 47 + 20) % 104) + 12) * sc;
        const dy = (i % 2 === 0 ? 14 : -14) * sc;
        ctx.strokeStyle = theme.glowColor;
        ctx.lineWidth = 4.6 * sc;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(turnX, y);
        ctx.lineTo(turnX + 12 * sc, y + dy);
        ctx.lineTo(w, y + dy);
        ctx.stroke();

        ctx.lineWidth = 2.0 * sc;
        ctx.globalAlpha = 0.88;
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(turnX, y, 4.2 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = theme.glowColor;
        ctx.lineWidth = 1.4 * sc;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(turnX, y, 1.9 * sc, 0, Math.PI * 2);
        ctx.fill();
        if (i % 2 === 0) {
          ctx.fillStyle = theme.glowColor;
          ctx.globalAlpha = 0.4;
          ctx.fillRect(turnX - 18 * sc, y - 4 * sc, 9 * sc, 8 * sc);
        }
      }
      break;
    }
    case 'stars': {
      const ng = ctx.createRadialGradient(w * 0.34, h * 0.34, 4 * sc, w * 0.38, h * 0.38, w * 0.52);
      ng.addColorStop(0, 'rgba(244,63,94,0.48)');
      ng.addColorStop(0.5, 'rgba(139,92,246,0.34)');
      ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng;
      ctx.fillRect(0, 0, w, h);
      const ng2 = ctx.createRadialGradient(w * 0.72, h * 0.7, 3 * sc, w * 0.72, h * 0.7, w * 0.44);
      ng2.addColorStop(0, 'rgba(34,211,238,0.42)');
      ng2.addColorStop(0.55, 'rgba(99,102,241,0.22)');
      ng2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng2;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 52; i++) {
        const sx = ((i * 37 + 13) % 128) * sc;
        const sy = ((i * 61 + 7) % 128) * (h / 128);
        const big = i % 6 === 0;
        ctx.fillStyle = i % 5 === 0 ? '#fde047' : i % 3 === 0 ? '#67e8f9' : '#ffffff';
        ctx.globalAlpha = big ? 0.96 : 0.76;
        if (big) {
          ctx.fillRect(sx - 4.8 * sc, sy - 1 * sc, 9.6 * sc, 2 * sc);
          ctx.fillRect(sx - 1 * sc, sy - 4.8 * sc, 2 * sc, 9.6 * sc);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx, sy, 1.4 * sc, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, 1.25 * sc, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'sparkles': {
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.moveTo(w * 0.12, 0);
      ctx.lineTo(w * 0.34, 0);
      ctx.lineTo(w * 0.08, h);
      ctx.lineTo(-w * 0.14, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(w * 0.56, 0);
      ctx.lineTo(w * 0.64, 0);
      ctx.lineTo(w * 0.38, h);
      ctx.lineTo(w * 0.3, h);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 20; i++) {
        const sx = ((i * 41 + 11) % 128) * sc;
        const sy = ((i * 53 + 17) % 128) * (h / 128);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#fef08a';
        ctx.globalAlpha = 0.9;
        ctx.fillRect(sx - 4.4 * sc, sy - 0.9 * sc, 8.8 * sc, 1.8 * sc);
        ctx.fillRect(sx - 0.9 * sc, sy - 4.4 * sc, 1.8 * sc, 8.8 * sc);
      }
      break;
    }
    case 'rainbow': {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(w * 0.05, 0);
      ctx.lineTo(w * 0.24, 0);
      ctx.lineTo(w * 0.55, h);
      ctx.lineTo(w * 0.36, h);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 31 + 9) % 128) * sc;
        const sy = ((i * 47 + 13) % 128) * (h / 128);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = i % 3 === 0 ? 0.9 : 0.45;
        if (i % 3 === 0) {
          ctx.fillRect(sx - 3.6 * sc, sy - 0.8 * sc, 7.2 * sc, 1.6 * sc);
          ctx.fillRect(sx - 0.8 * sc, sy - 3.6 * sc, 1.6 * sc, 7.2 * sc);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2 * sc, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'bubbles': {
      for (let i = 0; i < 24; i++) {
        const bx = ((i * 37 + 9) % 128) * sc;
        const by = ((i * 51 + 13) % 128) * (h / 128);
        const r = (3.4 + (i % 4) * 2.5) * sc;
        ctx.fillStyle = 'rgba(255,255,255,0.24)';
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.72)';
        ctx.lineWidth = 1.3 * sc;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx - r * 0.32, by - r * 0.32, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'stripes': {
      const step = 24 * sc;
      for (let x = -h; x < w + h; x += step) {
        ctx.fillStyle = theme.glowColor;
        ctx.globalAlpha = 0.38;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 8.5 * sc, 0);
        ctx.lineTo(x - h * 0.4 + 8.5 * sc, h);
        ctx.lineTo(x - h * 0.4, h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(x + 11 * sc, 0);
        ctx.lineTo(x + 13 * sc, 0);
        ctx.lineTo(x - h * 0.4 + 13 * sc, h);
        ctx.lineTo(x - h * 0.4 + 11 * sc, h);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'petals': {
      for (let i = 0; i < 16; i++) {
        const px = ((i * 43 + 12) % 128) * sc;
        const py = ((i * 59 + 15) % 128) * (h / 128);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate((i * 1.1) % Math.PI);
        if (i % 4 === 0) {
          ctx.globalAlpha = 0.88;
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            ctx.fillStyle = k % 2 === 0 ? '#fce7f3' : '#f9a8d4';
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * 3.8 * sc, Math.sin(a) * 3.8 * sc, 3.2 * sc, 2.1 * sc, a, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(0, 0, 1.8 * sc, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#f472b6';
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.2 * sc, 2.6 * sc, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }
    case 'caramel-drip': {
      const cg = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      cg.addColorStop(0, '#fbbf24');
      cg.addColorStop(0.58, '#b45309');
      cg.addColorStop(1, '#78350f');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h * 0.36);
      const drips = 7;
      const step = w / drips;
      for (let i = drips; i >= 0; i--) {
        const x = i * step;
        const dropLen = h * (0.14 + (i % 3) * 0.09);
        ctx.quadraticCurveTo(x - step * 0.2, h * 0.36 + dropLen, x - step * 0.5, h * 0.36 + dropLen);
        ctx.quadraticCurveTo(x - step * 0.8, h * 0.36, x - step, h * 0.34);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      for (let i = 0; i < drips; i++) {
        const x = (i + 0.36) * step;
        const dropLen = h * (0.14 + ((i + 1) % 3) * 0.09);
        ctx.beginPath();
        ctx.ellipse(x, h * 0.35 + dropLen * 0.55, 2.1 * sc, dropLen * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const spCols = ['#f43f5e', '#fef08a', '#38bdf8', '#4ade80', '#ffffff'];
      for (let i = 0; i < 30; i++) {
        ctx.save();
        ctx.translate(((i * 29 + 5) % 128) * sc, ((i * 19 + 4) % 44) * (h / 128));
        ctx.rotate(((i * 0.7) % Math.PI) - Math.PI / 2);
        ctx.fillStyle = spCols[i % spCols.length];
        ctx.fillRect(-2.4 * sc, -1.1 * sc, 4.8 * sc, 2.2 * sc);
        ctx.restore();
      }
      break;
    }
    case 'guac-chunks': {
      for (let i = 0; i < 38; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#fde047' : '#dcfce7';
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(((i * 41 + 9) % 128) * sc, ((i * 57 + 11) % 128) * (h / 128), (2.4 + (i % 2) * 1.4) * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'brushed-metal': {
      const yStep = Math.max(1.5, 2.6 * sc);
      for (let y = 0; y < h; y += yStep) {
        ctx.fillStyle = Math.floor(y / yStep) % 2 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.14)';
        ctx.fillRect(0, y, w, yStep * 0.55);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.beginPath();
      ctx.moveTo(w * 0.16, 0);
      ctx.lineTo(w * 0.34, 0);
      ctx.lineTo(w * 0.14, h);
      ctx.lineTo(-w * 0.04, h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(15,23,42,0.38)';
      for (let i = 0; i < 6; i++) {
        const rx = ((i + 0.5) / 6) * w;
        ctx.beginPath();
        ctx.arc(rx, 8 * sc, 2.2 * sc, 0, Math.PI * 2);
        ctx.arc(rx, h - 8 * sc, 2.2 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'obsidian-shards': {
      for (let i = 0; i < 14; i++) {
        const x = ((i * 33 + 5) % 128) * sc;
        const y = ((i * 47 + 7) % 128) * (h / 128);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(15,23,42,0.5)' : 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 22 * sc, y + 8 * sc);
        ctx.lineTo(x + 10 * sc, y + 26 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = theme.glowColor;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.6 * sc;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      break;
    }
    case 'chalk-dust': {
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      for (let i = 0; i < 95; i++) {
        ctx.fillRect(((i * 37) % 128) * sc, ((i * 53) % 128) * (h / 128), (1.8 + (i % 3)) * sc, (1.8 + (i % 2)) * sc);
      }
      break;
    }
    case 'energy-veins': {
      ctx.strokeStyle = theme.glowColor;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        let x = (i / 5) * w + 10 * sc;
        ctx.moveTo(x, 0);
        for (let s = 1; s <= 5; s++) {
          x += (s % 2 === 0 ? 1 : -1) * 14 * sc;
          ctx.lineTo(x, (s / 5) * h);
        }
        ctx.lineWidth = 4.6 * sc;
        ctx.globalAlpha = 0.3;
        ctx.stroke();
        ctx.lineWidth = 2.0 * sc;
        ctx.globalAlpha = 0.9;
        ctx.stroke();
      }
      break;
    }
    case 'candy-dots': {
      for (let i = 0; i < 24; i++) {
        const cx = ((i * 43 + 8) % 128) * sc;
        const cy = ((i * 61 + 10) % 128) * (h / 128);
        const r = (3.4 + (i % 3) * 1.6) * sc;
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? theme.secondaryColor : theme.glowColor;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(cx - r * 0.32, cy - r * 0.32, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'citrus-glow': {
      for (let i = 0; i < 7; i++) {
        const cx = ((i * 47 + 16) % 128) * sc;
        const cy = ((i * 59 + 18) % 128) * (h / 128);
        const r = (11 + (i % 2) * 3) * sc;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalAlpha = 0.34;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6 * sc;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.stroke();
        }
        ctx.restore();
      }
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(((i * 31 + 5) % 128) * sc, ((i * 43 + 9) % 128) * (h / 128), 1.6 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'emerald-hex': {
      const r = 14 * sc;
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      for (let row = 0; row < h / dy + 1; row++) {
        for (let col = 0; col < w / dx + 1; col++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          if ((row + col) % 3 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.globalAlpha = 1;
            ctx.fill();
          }
          ctx.strokeStyle = theme.glowColor;
          ctx.lineWidth = 1.8 * sc;
          ctx.globalAlpha = 0.78;
          ctx.stroke();
        }
      }
      break;
    }
    default:
      break;
  }

  if (!overlayOnly) {
    // Rich three-stop studio sheen + crisp rim contrast for every themed skin
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(255,255,255,0.34)');
    shade.addColorStop(0.2, 'rgba(255,255,255,0.1)');
    shade.addColorStop(0.48, 'rgba(255,255,255,0)');
    shade.addColorStop(0.76, 'rgba(15,23,42,0.1)');
    shade.addColorStop(1, 'rgba(15,23,42,0.32)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);

    // Crisp angled lacquer/gloss reflection ribbon + secondary micro-ribbon
    const gloss = ctx.createLinearGradient(0, 0, w, h * 0.65);
    gloss.addColorStop(0, 'rgba(255,255,255,0)');
    gloss.addColorStop(0.32, 'rgba(255,255,255,0.22)');
    gloss.addColorStop(0.42, 'rgba(255,255,255,0.04)');
    gloss.addColorStop(0.68, 'rgba(255,255,255,0.12)');
    gloss.addColorStop(0.74, 'rgba(255,255,255,0)');
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, w, h);

    // Vibrant bounce-light accent rim along bottom edge + top catchlight hairline
    ctx.fillStyle = theme.glowColor || theme.secondaryColor;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, h - Math.max(5, h * 0.068), w, Math.max(5, h * 0.068));
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.34;
    ctx.fillRect(0, 0, w, Math.max(3, h * 0.032));
  }
  ctx.restore();
}

/** Dramatic 3-tiered roaring flame crown (deep red outer, bright orange mid, yellow-white core). */
export function buildRoaringFlameCrown3D(theme: SkinThemeSpec, bodyRadius: number): THREE.Group {
  const grp = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#b91c1c',
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const orgMat = new THREE.MeshStandardMaterial({
    color: theme.glowColor || '#f97316',
    emissive: '#f97316',
    emissiveIntensity: 0.86,
    roughness: 0.2,
  });
  const yelMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const coneGeo = new THREE.ConeGeometry(0.14, 0.44, 7);
  const spread = Math.max(0.18, bodyRadius * 0.56);

  const specs = [
    { x: 0, z: 0, s: 1.35, h: 1.48, mat: orgMat, tx: 0, tz: 0 },
    { x: 0, z: 0.06, s: 0.82, h: 1.05, mat: yelMat, tx: 0.05, tz: 0 },
    { x: -spread, z: 0.04, s: 0.96, h: 1.08, mat: redMat, tx: 0.05, tz: 0.34 },
    { x: spread, z: 0.04, s: 0.96, h: 1.08, mat: redMat, tx: 0.05, tz: -0.34 },
    { x: -spread * 0.58, z: -spread * 0.52, s: 0.88, h: 1.12, mat: orgMat, tx: -0.25, tz: 0.22 },
    { x: spread * 0.58, z: -spread * 0.52, s: 0.88, h: 1.12, mat: orgMat, tx: -0.25, tz: -0.22 },
    { x: 0, z: -spread * 0.82, s: 0.92, h: 1.02, mat: redMat, tx: -0.34, tz: 0 },
    { x: -spread * 0.55, z: spread * 0.48, s: 0.72, h: 0.82, mat: yelMat, tx: 0.2, tz: 0.2 },
    { x: spread * 0.55, z: spread * 0.48, s: 0.72, h: 0.82, mat: yelMat, tx: 0.2, tz: -0.2 },
  ];
  const usedMats = new Set<THREE.Material>();
  specs.forEach((c, i) => {
    const m = new THREE.Mesh(coneGeo, c.mat);
    m.userData.sharedGeo = i > 0;
    m.userData.sharedMat = usedMats.has(c.mat);
    usedMats.add(c.mat);
    m.scale.set(c.s, c.h, c.s);
    m.position.set(c.x, 0.16 * c.h, c.z);
    m.rotation.set(c.tx, i * 0.7, c.tz);
    grp.add(m);
  });
  markNoOutlineLocal(grp);
  return grp;
}

/** Cute blazing flame tuft replacing plain green leaves on fire/magma fruit skins. */
export function buildFlameWick3D(theme: SkinThemeSpec, yBase: number, scale = 1): THREE.Group {
  const grp = new THREE.Group();
  grp.position.set(0, yBase - 0.02, 0);
  const outer = new THREE.Mesh(
    new THREE.ConeGeometry(0.11 * scale, 0.34 * scale, 7),
    new THREE.MeshStandardMaterial({
      color: theme.glowColor || '#f97316',
      emissive: '#ea580c',
      emissiveIntensity: 0.88,
      roughness: 0.2,
    })
  );
  outer.position.y = 0.14 * scale;
  const inner = new THREE.Mesh(
    new THREE.ConeGeometry(0.062 * scale, 0.22 * scale, 6),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  inner.position.y = 0.11 * scale;
  const sideL = new THREE.Mesh(
    new THREE.ConeGeometry(0.065 * scale, 0.22 * scale, 6),
    new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#dc2626', emissiveIntensity: 0.78, roughness: 0.25 })
  );
  sideL.position.set(-0.08 * scale, 0.1 * scale, 0);
  sideL.rotation.z = 0.38;
  const sideR = new THREE.Mesh(sideL.geometry, sideL.material);
  sideR.userData.sharedGeo = true;
  sideR.userData.sharedMat = true;
  sideR.position.set(0.08 * scale, 0.1 * scale, 0);
  sideR.rotation.z = -0.38;
  grp.add(outer, inner, sideL, sideR);
  markNoOutlineLocal(grp);
  return grp;
}

/** Viking horned brow helmet for admiros-viking. */
export function buildVikingHelmet3D(bodyRadius: number): THREE.Group {
  const grp = new THREE.Group();
  const r = Math.max(0.32, bodyRadius * 0.98);
  const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.82, roughness: 0.24 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#b45309',
    emissiveIntensity: 0.22,
    metalness: 0.85,
    roughness: 0.18,
  });
  const hornMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.32, metalness: 0.08 });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), steelMat);
  dome.position.y = -0.02;
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, 0.045, 8, 20), goldMat);
  band.rotation.x = Math.PI / 2;
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, r * 1.9), goldMat);
  ridge.userData.sharedMat = true;
  ridge.position.y = r * 0.45;
  grp.add(dome, band, ridge);

  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * r * 0.88, 0.08, 0),
      new THREE.Vector3(s * (r + 0.24), 0.2, 0.05),
      new THREE.Vector3(s * (r + 0.34), 0.48, 0.12),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.062, 8, false), hornMat);
    horn.userData.sharedMat = s === 1;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.16, 8), hornMat);
    tip.userData.sharedMat = true;
    tip.position.set(s * (r + 0.36), 0.55, 0.14);
    tip.rotation.z = -s * 0.22;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.024, 6, 12), goldMat);
    cuff.userData.sharedMat = true;
    cuff.position.set(s * r * 0.92, 0.09, 0);
    cuff.rotation.y = Math.PI / 2;
    grp.add(horn, tip, cuff);
  }
  markNoOutlineLocal(grp);
  return grp;
}

/** Handcrafted bespoke 3D headgear/props for individual skins across all 15 fighters. */
export function buildCustomSkinProp3D(
  skinId: string,
  theme: SkinThemeSpec,
  bodyRadius: number
): { group: THREE.Group; replacesHat: boolean } | null {
  const grp = new THREE.Group();
  const r = Math.max(0.24, Math.min(0.46, bodyRadius * 0.94));
  const std = (color: string, roughness = 0.45, metalness = 0.08, emissive = '#000000', emissiveIntensity = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });
  const addShared = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    sharedGeo: boolean,
    sharedMat: boolean
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.sharedGeo = sharedGeo;
    m.userData.sharedMat = sharedMat;
    parent.add(m);
    return m;
  };

  let replacesHat = true;
  switch (skinId) {
    case 'admiros-chef': {
      const white = std('#f8fafc', 0.65, 0.02);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.82, 0.14, 16), white);
      band.position.y = 0.06;
      grp.add(band);
      const puffGeo = new THREE.SphereGeometry(r * 0.44, 12, 10);
      addShared(grp, puffGeo, white, false, true).position.set(0, 0.24, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = addShared(grp, puffGeo, white, true, true);
        p.scale.setScalar(0.84);
        p.position.set(Math.cos(a) * r * 0.56, 0.2, Math.sin(a) * r * 0.56);
      }
      break;
    }
    case 'admiros-wizard': {
      const hatMat = std('#312e81', 0.55, 0.12, '#4338ca', 0.18);
      const goldMat = std('#facc15', 0.22, 0.82, '#f59e0b', 0.35);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.38, r * 1.44, 0.045, 20), hatMat);
      brim.position.y = 0.02;
      const cone = addShared(grp, new THREE.ConeGeometry(r * 0.82, 0.66, 16), hatMat, false, true);
      cone.position.set(0.02, 0.34, -0.02);
      cone.rotation.z = -0.1;
      const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, 0.042, 8, 20), goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.06;
      const starGeo = new THREE.OctahedronGeometry(0.048, 0);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const st = addShared(grp, starGeo, goldMat, i > 0, true);
        st.position.set(Math.sin(a) * r * 0.46, 0.24 + (i % 2) * 0.16, Math.cos(a) * r * 0.46);
      }
      grp.add(brim, band);
      break;
    }
    case 'admiros-santa': {
      const red = std('#dc2626', 0.65, 0.04);
      const fluff = std('#ffffff', 0.9, 0.02);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, 0.08, 10, 20), fluff);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.02;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.86, 0.56, 14), red);
      cone.position.set(0.08, 0.28, -0.02);
      cone.rotation.z = -0.34;
      const pom = addShared(grp, new THREE.SphereGeometry(0.095, 10, 10), fluff, false, true);
      pom.position.set(0.28, 0.52, -0.03);
      grp.add(cuff, cone);
      break;
    }
    case 'admiros-lumber': {
      const red = std('#b91c1c', 0.82, 0.02);
      const dark = std('#1e293b', 0.82, 0.02);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.96, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), red);
      dome.position.y = -0.04;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, 0.075, 8, 20), dark);
      cuff.rotation.x = Math.PI / 2;
      const pom = addShared(grp, new THREE.SphereGeometry(0.088, 10, 10), red, false, true);
      pom.position.y = r * 0.94;
      grp.add(dome, cuff);
      break;
    }
    case 'admiros-referee': {
      const dark = std('#0f172a', 0.42, 0.1);
      const white = std('#f8fafc', 0.52, 0.05);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(r * 0.94, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), dark);
      crown.position.y = -0.03;
      const visor = addShared(grp, new THREE.CylinderGeometry(r * 0.88, r * 0.96, 0.03, 14, 1, false, -0.95, 1.9), dark, false, true);
      visor.position.set(0, 0.01, r * 0.48);
      visor.rotation.x = 0.08;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, r * 0.48, r * 1.82), white);
      stripe.position.y = r * 0.24;
      const button = addShared(grp, new THREE.SphereGeometry(0.045, 8, 8), white, false, true);
      button.position.y = r * 0.92;
      grp.add(crown, stripe);
      break;
    }
    case 'kregielon-pirate':
    case 'klucz-pirate': {
      const isKey = skinId === 'klucz-pirate';
      const hatMat = std(isKey ? '#1e293b' : '#0f172a', 0.55, 0.08);
      const trimMat = std(isKey ? '#38bdf8' : '#facc15', 0.25, 0.78);
      const boneMat = std('#f8fafc', 0.35, 0.05);
      const shape = new THREE.Shape();
      shape.moveTo(-r * 1.55, 0);
      shape.quadraticCurveTo(-r * 0.8, r * 1.25, 0, r * 1.32);
      shape.quadraticCurveTo(r * 0.8, r * 1.25, r * 1.55, 0);
      shape.lineTo(r * 1.25, -0.06);
      shape.quadraticCurveTo(0, r * 0.16, -r * 1.25, -0.06);
      shape.closePath();
      const front = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }),
        hatMat
      );
      front.position.set(0, 0.02, -0.11);
      const band = new THREE.Mesh(new THREE.BoxGeometry(r * 2.55, 0.055, 0.27), trimMat);
      band.position.y = 0.02;
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), boneMat);
      skull.position.set(0, r * 0.62, 0.14);
      skull.scale.set(1, 0.92, 0.6);
      const boneGeo = new THREE.BoxGeometry(0.22, 0.026, 0.026);
      const b1 = addShared(grp, boneGeo, boneMat, false, true);
      b1.position.set(0, r * 0.56, 0.13);
      b1.rotation.z = 0.55;
      const b2 = addShared(grp, boneGeo, boneMat, true, true);
      b2.position.set(0, r * 0.56, 0.13);
      b2.rotation.z = -0.55;
      grp.add(front, band, skull);
      break;
    }
    case 'kregielon-moss': {
      const capMat = std('#dc2626', 0.48, 0.04);
      const spotMat = std('#fef9c3', 0.6, 0.02);
      const stalkMat = std('#fef3c7', 0.72, 0.02);
      const mossMat = std('#15803d', 0.86, 0.02);
      const tuftGeo = new THREE.DodecahedronGeometry(0.11, 0);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const t = addShared(grp, tuftGeo, mossMat, i > 0, i > 0);
        t.position.set(Math.cos(a) * r * 0.52, -0.02, Math.sin(a) * r * 0.48);
        t.scale.set(1.2, 0.65, 1.1);
      }
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.09, 0.2, 10), stalkMat);
      stalk.position.set(0.1, 0.09, 0.02);
      stalk.rotation.z = -0.14;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
      cap.position.set(0.12, 0.17, 0.02);
      cap.rotation.z = -0.14;
      const spotGeo = new THREE.SphereGeometry(0.042, 8, 8);
      [
        [0.12, 0.4, 0.02],
        [0.29, 0.29, 0.12],
        [-0.02, 0.3, 0.14],
        [0.22, 0.31, -0.14],
        [0.02, 0.29, -0.11],
      ].forEach(([sx, sy, sz], i) => {
        const sp = addShared(grp, spotGeo, spotMat, i > 0, i > 0);
        sp.position.set(sx, sy, sz);
        sp.scale.set(1, 0.55, 1);
      });
      grp.add(stalk, cap);
      break;
    }
    case 'murphy-o-pineapple': {
      const leafA = std('#15803d', 0.48, 0.04);
      const leafB = std('#22c55e', 0.45, 0.04);
      const leafGeo = new THREE.ConeGeometry(0.075, 0.48, 5);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const inner = i % 2 === 0;
        const lf = addShared(grp, leafGeo, inner ? leafB : leafA, i > 0, i >= 2);
        lf.scale.set(inner ? 0.9 : 1.08, inner ? 1.15 : 0.88, 0.38);
        lf.position.set(Math.sin(a) * 0.08, 0.18, Math.cos(a) * 0.08);
        lf.rotation.order = 'YXZ';
        lf.rotation.y = a;
        lf.rotation.x = inner ? 0.24 : 0.58;
      }
      break;
    }
    case 'murphy-o-glacier': {
      const ice = std('#bae6fd', 0.08, 0.25, '#38bdf8', 0.42);
      const deepIce = std('#0284c7', 0.14, 0.35, '#0ea5e9', 0.28);
      const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.055, 8, 12), deepIce);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.03;
      const spireGeo = new THREE.ConeGeometry(0.085, 0.34, 4);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const tall = i % 2 === 0;
        const sp = addShared(grp, spireGeo, tall ? ice : deepIce, i > 0, i >= 2);
        sp.position.set(Math.sin(a) * r * 0.84, tall ? 0.2 : 0.13, Math.cos(a) * r * 0.84);
        sp.scale.set(tall ? 1.05 : 0.78, tall ? 1.25 : 0.78, tall ? 0.85 : 0.72);
        sp.rotation.order = 'YXZ';
        sp.rotation.y = a;
        sp.rotation.x = 0.18;
      }
      const center = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), ice);
      center.userData.sharedMat = true;
      center.position.set(0, 0.26, r * 0.56);
      center.scale.set(0.85, 1.35, 0.7);
      grp.add(band, center);
      break;
    }
    case 'murphy-o-obsidian': {
      const obs = std('#18181b', 0.16, 0.72, '#4c0519', 0.28);
      const ruby = std('#f43f5e', 0.1, 0.25, '#e11d48', 0.78);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.9, 0.11, 8), obs);
      rim.position.y = 0.04;
      const spikeGeo = new THREE.ConeGeometry(0.09, 0.36, 4);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const isFront = i === 0;
        const sp = addShared(grp, spikeGeo, obs, i > 0, true);
        sp.position.set(Math.sin(a) * r * 0.82, isFront ? 0.25 : 0.18, Math.cos(a) * r * 0.82);
        sp.scale.set(isFront ? 1.15 : 0.82, isFront ? 1.3 : 0.9, 0.75);
        sp.rotation.order = 'YXZ';
        sp.rotation.y = a;
        sp.rotation.x = -0.14;
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), ruby);
      gem.position.set(0, 0.16, r * 0.92);
      gem.scale.set(0.8, 1.3, 0.65);
      grp.add(rim, gem);
      break;
    }
    case 'murphy-o-shogun': {
      const lacquer = std('#991b1b', 0.24, 0.45, '#7f1d1d', 0.22);
      const darkSteel = std('#18181b', 0.28, 0.78);
      const gold = std('#facc15', 0.16, 0.88, '#f59e0b', 0.36);
      const gemMat = std('#fef08a', 0.1, 0.3, '#facc15', 0.9);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), lacquer);
      dome.position.y = -0.02;
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.08, r * 1.24, 0.08, 14, 1, false, -1.1, 2.2), darkSteel);
      visor.position.set(0, 0.04, r * 0.18);
      const guardGeo = new THREE.BoxGeometry(0.14, 0.26, 0.34);
      for (const s of [-1, 1]) {
        const g = addShared(grp, guardGeo, darkSteel, s === 1, true);
        g.position.set(s * (r * 1.06), -0.06, -0.04);
        g.rotation.z = s * -0.42;
      }
      // Iconic sweeping golden kabuto kuwagata crescent horns
      const hornGeo = new THREE.BoxGeometry(0.11, 0.56, 0.045);
      for (const s of [-1, 1]) {
        const h = addShared(grp, hornGeo, gold, s === 1, s === 1);
        h.position.set(s * 0.26, 0.32, r * 0.72);
        h.rotation.set(-0.22, s * -0.18, s * -0.62);
      }
      const crest = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), gemMat);
      crest.scale.set(1, 1, 0.42);
      crest.position.set(0, 0.2, r * 0.86);
      const topOrb = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 6), gold);
      topOrb.userData.sharedMat = true;
      topOrb.position.y = r * 1.04;
      grp.add(dome, visor, crest, topOrb);
      break;
    }
    case 'murphy-o-hyper': {
      const sunGold = std('#facc15', 0.12, 0.72, '#f97316', 0.75);
      const coreWhite = std('#fef9c3', 0.08, 0.2, '#fde047', 0.95);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, 0.042, 8, 20), sunGold);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.08;
      const rayGeo = new THREE.ConeGeometry(0.068, 0.32, 4);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const ray = addShared(grp, rayGeo, i % 2 === 0 ? coreWhite : sunGold, i > 0, i >= 2);
        ray.position.set(Math.sin(a) * r * 0.96, 0.22, Math.cos(a) * r * 0.96);
        ray.rotation.order = 'YXZ';
        ray.rotation.y = a;
        ray.rotation.x = 0.52;
      }
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), coreWhite);
      orb.userData.sharedMat = true;
      orb.position.set(0, 0.36, 0);
      grp.add(ring, orb);
      break;
    }
    case 'murphy-o-hyper-nova': {
      const cyan = std('#22d3ee', 0.08, 0.45, '#06b6d4', 0.88);
      const mag = std('#f0abfc', 0.08, 0.45, '#d946ef', 0.88);
      const haloA = new THREE.Mesh(new THREE.TorusGeometry(r * 1.16, 0.03, 8, 24), cyan);
      haloA.rotation.set(Math.PI * 0.42, 0.22, 0);
      haloA.position.y = 0.26;
      const haloB = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.026, 8, 24), mag);
      haloB.rotation.set(Math.PI * 0.54, -0.28, 0.25);
      haloB.position.y = 0.32;
      const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.145, 0), cyan);
      diamond.userData.sharedMat = true;
      diamond.scale.set(0.75, 1.45, 0.75);
      diamond.position.set(0, 0.44, 0);
      const shardGeo = new THREE.OctahedronGeometry(0.068, 0);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const sh = addShared(grp, shardGeo, i % 2 === 0 ? mag : cyan, i > 0, true);
        sh.position.set(Math.sin(a) * r * 0.92, 0.24 + (i % 2) * 0.14, Math.cos(a) * r * 0.92);
      }
      grp.add(haloA, haloB, diamond);
      break;
    }
    case 'murphy-o-coconut': {
      const stickMat = std('#d97706', 0.68, 0.04);
      const canopyMat = std('#fb7185', 0.42, 0.04, '#f43f5e', 0.15);
      const stripeMat = std('#fef08a', 0.4, 0.04);
      const holder = new THREE.Group();
      holder.position.set(0.14, 0, 0.02);
      holder.rotation.z = -0.32;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 6), stickMat);
      stick.position.y = 0.2;
      const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.16, 8, 1, true), canopyMat);
      umbrella.position.y = 0.42;
      umbrella.material.side = THREE.DoubleSide;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), stripeMat);
      tip.position.y = 0.5;
      holder.add(stick, umbrella, tip);
      grp.add(holder);
      break;
    }
    case 'murphy-o-tiger': {
      const orange = std('#f97316', 0.55, 0.02);
      const inner = std('#fef3c7', 0.65, 0.02);
      const stripe = std('#0f172a', 0.72, 0.02);
      const earGeo = new THREE.ConeGeometry(0.12, 0.22, 6);
      const inGeo = new THREE.ConeGeometry(0.068, 0.13, 5);
      for (const s of [-1, 1]) {
        const e = addShared(grp, earGeo, orange, s === 1, s === 1);
        e.position.set(s * r * 0.72, 0.08, 0);
        e.rotation.z = -s * 0.36;
        const inn = addShared(grp, inGeo, inner, s === 1, s === 1);
        inn.position.set(s * r * 0.72, 0.07, 0.048);
        inn.rotation.z = -s * 0.36;
      }
      const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.04), stripe);
      tuft.position.set(0, 0.06, r * 0.85);
      grp.add(tuft);
      break;
    }
    case 'murphy-jr-bee': {
      const dark = std('#0f172a', 0.35, 0.2);
      const gold = std('#facc15', 0.2, 0.4, '#eab308', 0.45);
      const wingMat = new THREE.MeshStandardMaterial({
        color: '#e0f2fe',
        emissive: '#bae6fd',
        emissiveIntensity: 0.3,
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.74,
        side: THREE.DoubleSide,
      });
      for (const s of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.08, 0, 0.04),
          new THREE.Vector3(s * 0.16, 0.2, 0.08),
          new THREE.Vector3(s * 0.22, 0.3, 0.14),
        ]);
        addShared(grp, new THREE.TubeGeometry(curve, 8, 0.016, 6, false), dark, false, s === 1);
        const bob = addShared(grp, new THREE.SphereGeometry(0.046, 8, 8), gold, false, s === 1);
        bob.position.set(s * 0.22, 0.31, 0.14);
        const wing = addShared(grp, new THREE.CircleGeometry(0.16, 10), wingMat, false, s === 1);
        wing.scale.set(1.4, 0.85, 1);
        wing.position.set(s * 0.24, -0.26, -r * 0.98);
        wing.rotation.y = s * -0.45;
      }
      break;
    }
    case 'murphy-jr-ghost': {
      const ghostMat = new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#bae6fd',
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.04,
        transparent: true,
        opacity: 0.92,
      });
      const curl = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.02, 0),
        new THREE.Vector3(0, 0.18, -0.02),
        new THREE.Vector3(0.12, 0.3, -0.06),
        new THREE.Vector3(0.02, 0.36, -0.04),
      ]);
      grp.add(new THREE.Mesh(new THREE.TubeGeometry(curl, 12, 0.065, 8, false), ghostMat));
      const tip = addShared(grp, new THREE.ConeGeometry(0.055, 0.14, 8), ghostMat, false, true);
      tip.position.set(-0.02, 0.38, -0.04);
      tip.rotation.z = 1.05;
      break;
    }
    case 'claytom-hazard': {
      const org = std('#f97316', 0.38, 0.08, '#ea580c', 0.18);
      const white = std('#f8fafc', 0.25, 0.1, '#ffffff', 0.22);
      const base = new THREE.Mesh(new THREE.BoxGeometry(r * 1.4, 0.06, r * 1.4), org);
      base.position.y = 0.03;
      const cone = addShared(grp, new THREE.ConeGeometry(r * 0.62, 0.56, 12), org, false, true);
      cone.position.y = 0.32;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.27, r * 0.44, 0.15, 12), white);
      stripe.position.y = 0.28;
      grp.add(base, stripe);
      break;
    }
    case 'claytom-steel': {
      const gold = std('#facc15', 0.18, 0.88, '#f59e0b', 0.28);
      const gem = std('#ef4444', 0.12, 0.3, '#ef4444', 0.72);
      const finGeo = new THREE.BoxGeometry(0.38, 0.065, 0.04);
      for (const s of [-1, 1]) {
        const f = addShared(grp, finGeo, gold, s === 1, s === 1);
        f.position.set(s * 0.18, 0.14, r * 0.42);
        f.rotation.z = s * 0.52;
      }
      const center = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), gem);
      center.position.set(0, 0.06, r * 0.46);
      grp.add(center);
      break;
    }
    case 'carlos-potion': {
      const cork = std('#b45309', 0.88, 0.02);
      const bubMat = new THREE.MeshStandardMaterial({
        color: theme.glowColor || '#a855f7',
        emissive: theme.glowColor || '#a855f7',
        emissiveIntensity: 0.75,
        roughness: 0.12,
        metalness: 0.05,
        transparent: true,
        opacity: 0.84,
      });
      const stopper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.2, 10), cork);
      stopper.position.y = 0.09;
      grp.add(stopper);
      const bGeo = new THREE.SphereGeometry(0.062, 10, 8);
      [
        [-0.14, 0.28, 0.04, 0.9],
        [0.12, 0.38, -0.02, 1.15],
        [0.0, 0.5, 0.06, 0.68],
      ].forEach(([bx, by, bz, bs], i) => {
        const b = addShared(grp, bGeo, bubMat, i > 0, i > 0);
        b.position.set(bx, by, bz);
        b.scale.setScalar(bs);
      });
      break;
    }
    case 'doublemark-watermelon': {
      const rind = std('#16a34a', 0.42, 0.04);
      const pith = std('#dcfce7', 0.55, 0.02);
      const flesh = std('#f43f5e', 0.36, 0.04, '#e11d48', 0.16);
      const seed = std('#0f172a', 0.2, 0.2);
      const mkSemi = (rad: number) => {
        const s = new THREE.Shape();
        s.absarc(0, 0, rad, 0, Math.PI, false);
        s.closePath();
        return s;
      };
      const outer = new THREE.Mesh(new THREE.ExtrudeGeometry(mkSemi(0.36), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 }), rind);
      outer.position.set(0, 0.02, -0.04);
      const mid = new THREE.Mesh(new THREE.ShapeGeometry(mkSemi(0.31), 16), pith);
      mid.position.set(0, 0.03, 0.058);
      mid.material.side = THREE.DoubleSide;
      const inn = new THREE.Mesh(new THREE.ShapeGeometry(mkSemi(0.275), 16), flesh);
      inn.position.set(0, 0.035, 0.064);
      inn.material.side = THREE.DoubleSide;
      const sGeo = new THREE.SphereGeometry(0.024, 6, 6);
      for (let i = 0; i < 4; i++) {
        const a = 0.48 + i * 0.72;
        const sd = addShared(grp, sGeo, seed, i > 0, i > 0);
        sd.scale.set(0.65, 1.35, 0.5);
        sd.position.set(Math.cos(a) * 0.16, 0.035 + Math.sin(a) * 0.16, 0.072);
        sd.rotation.z = a - Math.PI / 2;
      }
      grp.add(outer, mid, inn);
      break;
    }
    case 'woren-caramel': {
      const wood = std('#fde68a', 0.78, 0.02);
      const caramel = std('#d97706', 0.22, 0.14);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.56, 8), wood);
      stick.position.set(0.02, 0.24, 0);
      stick.rotation.z = -0.06;
      const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.036, 8, 16), caramel);
      swirl.rotation.x = Math.PI / 2;
      swirl.position.y = 0.02;
      grp.add(stick, swirl);
      break;
    }
    case 'marchew-guacamole': {
      const chip = std('#facc15', 0.62, 0.02);
      const speck = std('#b45309', 0.85, 0.02);
      const tri = new THREE.Shape();
      tri.moveTo(-0.24, 0);
      tri.lineTo(0.24, 0);
      tri.lineTo(0.02, 0.38);
      tri.closePath();
      const mesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(tri, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1 }),
        chip
      );
      mesh.position.set(0.08, -0.04, 0.04);
      mesh.rotation.set(0.18, 0.35, -0.28);
      grp.add(mesh);
      const dotGeo = new THREE.SphereGeometry(0.018, 6, 6);
      [
        [0.02, 0.1, 0.08],
        [0.12, 0.18, 0.06],
        [-0.04, 0.16, 0.09],
      ].forEach(([dx, dy, dz], i) => {
        const d = addShared(grp, dotGeo, speck, i > 0, i > 0);
        d.position.set(dx, dy, dz);
      });
      break;
    }
    case 'circle-vampire': {
      const dark = std('#18181b', 0.42, 0.12);
      const crimson = std('#b91c1c', 0.35, 0.15, '#991b1b', 0.35);
      const wShape = new THREE.Shape();
      wShape.moveTo(0, 0);
      wShape.lineTo(0.42, 0.24);
      wShape.quadraticCurveTo(0.32, 0.06, 0.38, -0.04);
      wShape.quadraticCurveTo(0.2, 0.02, 0.18, -0.1);
      wShape.quadraticCurveTo(0.08, -0.02, 0, -0.08);
      wShape.closePath();
      const wGeo = new THREE.ExtrudeGeometry(wShape, { depth: 0.03, bevelEnabled: false });
      for (const s of [-1, 1]) {
        const w = addShared(grp, wGeo, dark, s === 1, s === 1);
        w.scale.x = s;
        w.position.set(s * 0.12, 0.06, -0.04);
        w.rotation.y = s * -0.25;
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), crimson);
      gem.position.set(0, 0.06, 0.06);
      grp.add(gem);
      replacesHat = false;
      break;
    }
    case 'circle-brass':
    case 'circle-copper': {
      const metal = std(skinId === 'circle-copper' ? '#ea580c' : '#eab308', 0.24, 0.88, '#92400e', 0.15);
      const toothGeo = new THREE.BoxGeometry(0.055, 0.065, 0.05);
      for (const [gx, gy, gr, sIdx] of [
        [-0.14, 0.14, 0.13, 0],
        [0.14, 0.22, 0.1, 1],
      ] as const) {
        const gear = new THREE.Group();
        gear.position.set(gx, gy, -0.02);
        addShared(gear, new THREE.TorusGeometry(gr, 0.032, 6, 14), metal, false, sIdx > 0);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const t = addShared(gear, toothGeo, metal, !(sIdx === 0 && i === 0), true);
          t.position.set(Math.cos(a) * (gr + 0.032), Math.sin(a) * (gr + 0.032), 0);
          t.rotation.z = a;
        }
        grp.add(gear);
      }
      replacesHat = false;
      break;
    }
    case 'takis-dragon': {
      const hornMat = std('#991b1b', 0.34, 0.22, '#ef4444', 0.38);
      const tipMat = std('#facc15', 0.2, 0.5, '#f97316', 0.55);
      for (const s of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * r * 0.55, 0, 0),
          new THREE.Vector3(s * (r + 0.14), 0.22, -0.08),
          new THREE.Vector3(s * (r + 0.04), 0.44, -0.18),
        ]);
        addShared(grp, new THREE.TubeGeometry(curve, 10, 0.046, 7, false), hornMat, false, s === 1);
        const tip = addShared(grp, new THREE.ConeGeometry(0.048, 0.16, 6), tipMat, false, s === 1);
        tip.position.set(s * (r + 0.02), 0.51, -0.2);
        tip.rotation.z = s * 0.24;
      }
      replacesHat = false;
      break;
    }
    case 'ekierka-origami': {
      const paper = std('#f8fafc', 0.52, 0.02);
      const accent = std(theme.glowColor || '#ef4444', 0.42, 0.08);
      const tri = new THREE.Shape();
      tri.moveTo(-0.34, 0);
      tri.lineTo(0.34, 0);
      tri.lineTo(0, 0.34);
      tri.closePath();
      const body = new THREE.Mesh(
        new THREE.ExtrudeGeometry(tri, { depth: 0.14, bevelEnabled: false }),
        paper
      );
      body.position.set(0, -0.02, -0.07);
      const hornGeo = new THREE.BoxGeometry(0.32, 0.055, 0.025);
      for (const s of [-1, 1]) {
        const h = addShared(grp, hornGeo, accent, s === 1, s === 1);
        h.position.set(s * 0.16, 0.24, 0.08);
        h.rotation.z = s * 0.72;
      }
      grp.add(body);
      break;
    }
    case 'liner-blueprint': {
      const blue = std('#1d4ed8', 0.38, 0.12);
      const white = std('#f8fafc', 0.4, 0.05);
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.28, 0.032, 16, 1, false, -1.05, 2.1), blue);
      visor.position.set(0, 0.01, r * 0.52);
      visor.rotation.x = 0.14;
      const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.048, 8, 20), white);
      band.rotation.x = Math.PI / 2;
      grp.add(visor, band);
      break;
    }
    case 'klucz-dyrektor': {
      const black = std('#0f172a', 0.5, 0.08);
      const gold = std('#facc15', 0.22, 0.85);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.82, 0.12, 12), black);
      cap.position.y = 0.05;
      const board = addShared(grp, new THREE.BoxGeometry(0.62, 0.04, 0.62), black, false, true);
      board.position.y = 0.13;
      board.rotation.y = Math.PI / 4;
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), gold);
      btn.position.y = 0.16;
      const cord = addShared(grp, new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), gold, false, true);
      cord.position.set(0.32, 0.02, 0.12);
      const tassel = addShared(grp, new THREE.ConeGeometry(0.042, 0.12, 6), gold, false, true);
      tassel.position.set(0.32, -0.14, 0.12);
      grp.add(cap, btn);
      break;
    }
    case 'klucz-mateo': {
      // Backwards indigo snapback cap with mint brim + glowing gold star crest
      const indigo = std('#4f46e5', 0.32, 0.18, '#3730a3', 0.2);
      const mint = std('#34d399', 0.24, 0.25, '#10b981', 0.45);
      const gold = std('#facc15', 0.14, 0.82, '#fde047', 0.62);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), indigo);
      dome.position.y = -0.02;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.12, 0.04, 14, 1, false, Math.PI - 0.95, 1.9), mint);
      brim.position.set(0, 0.04, -r * 0.35);
      brim.rotation.x = -0.12;
      const strap = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.036, 6, 18), mint);
      strap.userData.sharedMat = true;
      strap.rotation.x = Math.PI / 2;
      strap.position.y = 0.03;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), gold);
      star.scale.set(1.1, 1.1, 0.42);
      star.position.set(0, 0.18, r * 0.9);
      const topBtn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), gold);
      topBtn.userData.sharedMat = true;
      topBtn.position.y = r * 1.0;
      grp.add(dome, brim, strap, star, topBtn);
      break;
    }
    case 'doublemark-hyper-omni': {
      const cyan = std('#22d3ee', 0.08, 0.45, '#06b6d4', 0.9);
      const mag = std('#e879f9', 0.08, 0.45, '#d946ef', 0.9);
      const gold = std('#fef08a', 0.1, 0.5, '#facc15', 0.9);
      const shardGeo = new THREE.OctahedronGeometry(0.12, 0);
      const left = new THREE.Mesh(shardGeo, cyan);
      left.position.set(-0.34, 0.24, 0);
      left.scale.set(0.75, 1.4, 0.75);
      left.rotation.z = 0.22;
      const right = addShared(grp, shardGeo, mag, true, false);
      right.position.set(0.34, 0.24, 0);
      right.scale.set(0.75, 1.4, 0.75);
      right.rotation.z = -0.22;
      const mid = addShared(grp, shardGeo, gold, true, false);
      mid.position.set(0, 0.36, 0.04);
      mid.scale.set(0.95, 1.65, 0.95);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.024, 8, 22), gold);
      arc.userData.sharedMat = true;
      arc.rotation.x = Math.PI * 0.46;
      arc.position.y = 0.22;
      grp.add(left, arc);
      break;
    }
    case 'takis-hyper-supernova': {
      replacesHat = false;
      const plasma = std('#e879f9', 0.08, 0.3, '#c026d3', 0.9);
      const gold = std('#facc15', 0.1, 0.65, '#facc15', 0.85);
      const hornGeo = new THREE.ConeGeometry(0.085, 0.44, 6);
      for (const s of [-1, 1]) {
        const h = addShared(grp, hornGeo, gold, s === 1, s === 1);
        h.position.set(s * 0.28, 0.2, 0.04);
        h.rotation.z = s * -0.52;
        h.rotation.x = 0.18;
      }
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), plasma);
      orb.position.set(0, 0.46, 0);
      grp.add(orb);
      break;
    }
    case 'murphy-jr-hyper': {
      // Astralna Burza: orbiting indigo storm ring, twin ice-cyan lightning horns & floating crystal diamond
      const indigo = std('#312e81', 0.14, 0.68, '#4f46e5', 0.62);
      const cyan = std('#22d3ee', 0.08, 0.38, '#06b6d4', 0.96);
      const violet = std('#a78bfa', 0.12, 0.45, '#8b5cf6', 0.8);
      const stormRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.026, 8, 24), violet);
      stormRing.rotation.x = Math.PI * 0.44;
      stormRing.position.y = 0.2;
      const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), cyan);
      diamond.scale.set(0.85, 1.55, 0.85);
      diamond.position.set(0, 0.38, 0);
      const shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), indigo);
      shell.scale.set(1.0, 0.65, 1.0);
      shell.position.set(0, 0.16, 0);
      const boltGeo = new THREE.ConeGeometry(0.058, 0.38, 4);
      for (const s of [-1, 1]) {
        const bolt = addShared(grp, boltGeo, cyan, true, s === 1);
        bolt.position.set(s * (r + 0.1), 0.22, 0.02);
        bolt.rotation.z = s * -0.58;
        const shard = addShared(grp, boltGeo, violet, true, true);
        shard.scale.set(0.62, 0.72, 0.62);
        shard.position.set(s * 0.32, 0.3, -0.14);
        shard.rotation.z = s * -0.32;
      }
      grp.add(stormRing, diamond, shell);
      break;
    }
    case 'doublemark-royal': {
      // Reworked Królewski Duet: crimson velvet dome cushion + arched 24K gold imperial crown + ruby/emerald/sapphire jewels + orb finial
      const velvet = std('#9f1239', 0.56, 0.08, '#881337', 0.24);
      const gold = std('#facc15', 0.12, 0.9, '#eab308', 0.46);
      const ruby = std('#ef4444', 0.08, 0.32, '#dc2626', 0.9);
      const emerald = std('#10b981', 0.1, 0.3, '#059669', 0.8);
      const sapphire = std('#3b82f6', 0.1, 0.3, '#2563eb', 0.8);
      const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.84, 0.056, 10, 24), gold);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.05;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(r * 0.8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        velvet
      );
      dome.scale.set(1, 0.72, 1);
      dome.position.y = 0.05;
      for (let i = 0; i < 4; i++) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.76, 0.028, 6, 18, Math.PI),
          gold
        );
        arch.userData.sharedMat = true;
        arch.position.y = 0.08;
        arch.rotation.y = (i * Math.PI) / 4;
        grp.add(arch);
      }
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), gold);
      orb.userData.sharedMat = true;
      orb.position.set(0, r * 0.68 + 0.08, 0);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.14, 0.032), gold);
      crossV.userData.sharedMat = true;
      crossV.position.set(0, r * 0.68 + 0.2, 0);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.032), gold);
      crossH.userData.sharedMat = true;
      crossH.position.set(0, r * 0.68 + 0.21, 0);
      const centerRuby = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), ruby);
      centerRuby.position.set(0, 0.06, r * 0.88);
      const leftGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), emerald);
      leftGem.position.set(-r * 0.56, 0.06, r * 0.64);
      const rightGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), sapphire);
      rightGem.position.set(r * 0.56, 0.06, r * 0.64);
      grp.add(band, dome, orb, crossV, crossH, centerRuby, leftGem, rightGem);
      break;
    }
    case 'doublemark-hyper': {
      // Midnight-cobalt imperial crown with burnished gold band & electric cyan lightning crests
      const cobalt = std('#1e3a8a', 0.16, 0.72, '#1d4ed8', 0.56);
      const gold = std('#facc15', 0.12, 0.86, '#eab308', 0.42);
      const cyan = std('#38bdf8', 0.08, 0.35, '#0ea5e9', 0.95);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.82, 0.05, 8, 22), gold);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.05;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.84, r * 0.74, 0.18, 12), cobalt);
      body.position.y = 0.12;
      const crestGeo = new THREE.ConeGeometry(0.062, 0.32, 4);
      const mid = addShared(grp, crestGeo, cobalt, true, false);
      mid.position.set(0, 0.32, r * 0.52);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 0), cyan);
      gem.position.set(0, 0.16, r * 0.78);
      for (const s of [-1, 1]) {
        const side = addShared(grp, crestGeo, gold, true, false);
        side.scale.set(0.8, 0.75, 0.8);
        side.position.set(s * 0.28, 0.26, r * 0.28);
        side.rotation.z = s * -0.28;
        const bolt = addShared(grp, crestGeo, cyan, true, true);
        bolt.scale.set(0.55, 0.85, 0.55);
        bolt.position.set(s * (r + 0.08), 0.18, -0.02);
        bolt.rotation.z = s * -0.58;
      }
      grp.add(rim, body, gem);
      break;
    }
    case 'mysi-crimson': {
      const straw = std('#f59e0b', 0.66, 0.08, '#b45309', 0.12);
      const sash = std('#be123c', 0.42, 0.12, '#e11d48', 0.28);
      const kasa = new THREE.Mesh(new THREE.ConeGeometry(r * 1.65, 0.36, 16), straw);
      kasa.position.y = 0.18;
      const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, 0.055, 8, 18), sash);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.12;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), sash);
      knob.userData.sharedMat = true;
      knob.position.y = 0.37;
      grp.add(kasa, band, knob);
      break;
    }
    case 'mysi-lotus': {
      const petalA = std('#f5d0fe', 0.26, 0.08, '#c084fc', 0.45);
      const petalB = std('#ffffff', 0.22, 0.05, '#e879f9', 0.35);
      const gold = std('#facc15', 0.2, 0.5, '#fde047', 0.7);
      const pGeo = new THREE.ConeGeometry(0.11, 0.26, 5);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pt = addShared(grp, pGeo, i % 2 === 0 ? petalA : petalB, i > 0, i >= 2);
        pt.scale.set(1.0, 1.0, 0.42);
        pt.position.set(Math.sin(a) * 0.16, 0.12, Math.cos(a) * 0.16);
        pt.rotation.order = 'YXZ';
        pt.rotation.y = a;
        pt.rotation.x = 0.72;
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), gold);
      core.position.y = 0.16;
      grp.add(core);
      break;
    }
    case 'mysi-kitsune': {
      const ivory = std('#fffbeb', 0.26, 0.08);
      const red = std('#ef4444', 0.3, 0.12, '#dc2626', 0.45);
      const gold = std('#facc15', 0.18, 0.72);
      const mask = new THREE.Group();
      mask.position.set(0.08, 0.16, r * 0.42);
      mask.rotation.set(-0.28, -0.22, -0.24);
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), ivory);
      face.scale.set(1.05, 0.92, 0.48);
      const earGeo = new THREE.ConeGeometry(0.075, 0.22, 4);
      for (const s of [-1, 1]) {
        const e = addShared(mask, earGeo, ivory, s === 1, true);
        e.position.set(s * 0.12, 0.19, 0);
        e.rotation.z = s * -0.2;
        const mark = addShared(mask, new THREE.BoxGeometry(0.07, 0.028, 0.02), red, s === 1, s === 1);
        mark.position.set(s * 0.08, 0.02, 0.092);
        mark.rotation.z = s * 0.35;
      }
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), gold);
      crest.position.set(0, 0.09, 0.095);
      mask.add(face, crest);
      grp.add(mask);
      break;
    }
    case 'mysi-emerald': {
      const bandMat = std('#10b981', 0.34, 0.14, '#059669', 0.22);
      const leafMat = std('#34d399', 0.28, 0.08, '#10b981', 0.26);
      const gemMat = std('#fef08a', 0.12, 0.42, '#facc15', 0.75);
      const band = new THREE.Mesh(new THREE.BoxGeometry(r * 1.88, 0.085, 0.16), bandMat);
      band.position.y = 0.05;
      const leafGeo = new THREE.ConeGeometry(0.09, 0.36, 5);
      for (const s of [-1, 1]) {
        const lf = addShared(grp, leafGeo, leafMat, s === 1, s === 1);
        lf.scale.set(1, 1, 0.38);
        lf.position.set(s * 0.18, 0.22, 0.04);
        lf.rotation.z = s * -0.52;
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), gemMat);
      gem.position.set(0, 0.07, r * 0.7);
      grp.add(band, gem);
      break;
    }
    case 'mysi-magma': {
      const iron = std('#7f1d1d', 0.46, 0.42, '#dc2626', 0.26);
      const redF = std('#dc2626', 0.14, 0.05, '#ef4444', 0.85);
      const orgF = std('#f97316', 0.12, 0.04, '#fb923c', 1.1);
      const yelF = std('#fef08a', 0.08, 0.02, '#fde047', 1.35);
      const band = new THREE.Mesh(new THREE.BoxGeometry(r * 1.86, 0.085, 0.18), iron);
      band.position.y = 0.05;
      const fGeo = new THREE.ConeGeometry(0.095, 0.42, 6);
      for (let i = 0; i < 5; i++) {
        const mat = i === 2 ? yelF : i % 2 === 1 ? orgF : redF;
        const f = addShared(grp, fGeo, mat, i > 0, i > 2);
        f.position.set((i - 2) * 0.14, 0.2 + (i === 2 ? 0.1 : i % 2 === 1 ? 0.05 : 0), 0.02);
        f.scale.set(0.85, i === 2 ? 1.25 : 0.88 + (i % 2) * 0.2, 0.85);
      }
      grp.add(band);
      break;
    }
    case 'mysi-amethyst': {
      const bandMat = std('#7e22ce', 0.24, 0.46, '#9333ea', 0.28);
      const shardA = std('#e879f9', 0.08, 0.36, '#d946ef', 0.78);
      const shardB = std('#f3e8ff', 0.08, 0.3, '#c084fc', 0.65);
      const band = new THREE.Mesh(new THREE.BoxGeometry(r * 1.85, 0.085, 0.16), bandMat);
      band.position.y = 0.05;
      const sGeo = new THREE.ConeGeometry(0.085, 0.42, 5);
      const center = new THREE.Mesh(sGeo, shardB);
      center.position.set(0, 0.28, 0.02);
      grp.add(band, center);
      for (const s of [-1, 1]) {
        const sh = addShared(grp, sGeo, shardA, true, s === 1);
        sh.position.set(s * 0.21, 0.22, 0.02);
        sh.scale.set(0.82, 0.78, 0.82);
        sh.rotation.z = s * -0.45;
      }
      break;
    }
    case 'mysi-jade-dragon': {
      const jade = std('#14b8a6', 0.16, 0.42, '#0d9488', 0.35);
      const gold = std('#facc15', 0.16, 0.8, '#eab308', 0.42);
      const pearl = std('#fef08a', 0.08, 0.2, '#fde047', 1.15);
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 0.92, 0.18, 12), jade);
      ridge.position.y = 0.09;
      const hGeo = new THREE.ConeGeometry(0.068, 0.46, 5);
      for (const s of [-1, 1]) {
        const h = addShared(grp, hGeo, gold, s === 1, s === 1);
        h.position.set(s * 0.27, 0.26, 0);
        h.rotation.z = s * -0.48;
      }
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), pearl);
      orb.position.set(0, 0.2, r * 0.56);
      grp.add(ridge, orb);
      break;
    }
    case 'mysi-gold-ronin': {
      const gold = std('#fbbf24', 0.14, 0.86, '#f59e0b', 0.34);
      const shine = std('#fef08a', 0.12, 0.65, '#fde047', 0.52);
      const kasa = new THREE.Mesh(new THREE.ConeGeometry(r * 1.56, 0.32, 14), gold);
      kasa.position.y = 0.17;
      const crestGeo = new THREE.ConeGeometry(0.072, 0.38, 4);
      for (const s of [-1, 1]) {
        const cr = addShared(grp, crestGeo, shine, s === 1, s === 1);
        cr.position.set(s * 0.24, 0.24, 0.16);
        cr.rotation.z = s * -0.58;
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), shine);
      gem.userData.sharedMat = true;
      gem.position.set(0, 0.34, 0);
      grp.add(kasa, gem);
      break;
    }
    case 'mysi-nova-hyper': {
      const gold = std('#fde047', 0.1, 0.68, '#facc15', 0.85);
      const rose = std('#f43f5e', 0.12, 0.42, '#fb7185', 0.9);
      const white = std('#ffffff', 0.06, 0.2, '#fef08a', 1.25);
      const spikeGeo = new THREE.ConeGeometry(0.075, 0.48, 4);
      const center = new THREE.Mesh(spikeGeo, rose);
      center.position.set(0, 0.28, 0.04);
      grp.add(center);
      for (const s of [-1, 1]) {
        const sp = addShared(grp, spikeGeo, gold, true, s === 1);
        sp.position.set(s * 0.24, 0.22, 0.04);
        sp.scale.set(0.84, 0.82, 0.84);
        sp.rotation.z = s * -0.48;
      }
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), white);
      star.position.set(0, 0.18, r * 0.54);
      grp.add(star);
      break;
    }
    case 'mysi-hyper': {
      const boltMat = std('#facc15', 0.08, 0.35, '#fde047', 0.95);
      const bGeo = new THREE.ConeGeometry(0.068, 0.38, 4);
      for (const s of [-1, 1]) {
        const b = addShared(grp, bGeo, boltMat, s === 1, s === 1);
        b.position.set(s * 0.26, 0.22, 0.04);
        b.rotation.z = s * -0.46;
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), boltMat);
      gem.userData.sharedMat = true;
      gem.position.set(0, 0.22, 0.08);
      grp.add(gem);
      break;
    }
    default:
      return null;
  }

  markNoOutlineLocal(grp);
  return { group: grp, replacesHat };
}

function getAuraShaderMode(kind: SkinAuraKind): number {
  switch (kind) {
    case 'fire-ring':
    case 'ember-crown':
      return 1;
    case 'frost-crystals':
    case 'crystal-shards':
      return 2;
    case 'cyber-ring':
    case 'spark-bolts':
    case 'viking-rune':
      return 3;
    case 'void-vortex':
    case 'shadow-wisps':
      return 4;
    case 'hyper-prism':
    case 'rainbow-arc':
      return 5;
    case 'sakura-orbit':
    case 'leaf-orbit':
    case 'toxic-bubbles':
      return 6;
    default:
      return 0; // gold-halo, angel-wings, star-orbit
  }
}

/** Builds a smooth tapered energy crescent arc strip (wide in the center, sharp at both tips). */
function makeTaperedRibbonGeo(radius: number, maxHalfWidth: number, arcRad: number, segs = 22): THREE.BufferGeometry {
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const uvs = new Float32Array((segs + 1) * 2 * 2);
  const indices: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = (u - 0.5) * arcRad;
    const taper = Math.sin(u * Math.PI);
    const hw = maxHalfWidth * taper * taper;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const vi = i * 6;
    positions[vi] = ca * (radius - hw);
    positions[vi + 1] = 0;
    positions[vi + 2] = sa * (radius - hw);
    positions[vi + 3] = ca * (radius + hw);
    positions[vi + 4] = hw * 0.45;
    positions[vi + 5] = sa * (radius + hw);
    const ui = i * 4;
    uvs[ui] = u;
    uvs[ui + 1] = 0;
    uvs[ui + 2] = u;
    uvs[ui + 3] = 1;
    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const AURA_DISC_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURA_DISC_FRAG = `
  uniform float uTime;
  uniform float uBoost;
  uniform float uMode;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying vec2 vUv;

  vec3 rainbow(float x) {
    return 0.55 + 0.45 * cos(6.28318 * (x + vec3(0.0, 0.33, 0.67)));
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float d = length(p);
    if (d > 1.0) discard;
    float ang = atan(p.y, p.x);
    float t = uTime * (0.9 + uBoost * 0.35);

    // Soft glowing outer fade so there is never a harsh flat circle
    float outerFade = smoothstep(1.0, 0.3, d);
    float innerHole = smoothstep(0.06, 0.36, d);
    float coreMist = exp(-d * d * 3.8) * 0.56;
    float outerCrown = exp(-pow((d - 0.78) * 8.5, 2.0)) * (0.28 + 0.22 * sin(ang * 12.0 - t * 2.2));

    float pattern = 0.0;
    vec3 col = mix(uColorC, uColorA, smoothstep(0.18, 0.86, d));

    if (uMode < 0.5) {
      // Radiant golden/angelic/starlight aura with dual contra-rotating sunrays + sacred ring
      float rays = 0.5 + 0.5 * sin(ang * 8.0 + t * 1.6 - d * 3.8);
      float rays2 = 0.5 + 0.5 * sin(ang * 16.0 - t * 2.4 + d * 6.0);
      float halo = exp(-pow((d - 0.62) * 5.2, 2.0));
      float innerHalo = exp(-pow((d - 0.42) * 9.0, 2.0)) * 0.45;
      float runeDash = smoothstep(0.15, 0.85, sin(ang * 24.0 + t * 1.2));
      pattern = coreMist + (rays * 0.48 + rays2 * 0.3) * outerFade * innerHole + halo * (0.42 + 0.34 * rays) + innerHalo * runeDash + outerCrown * 0.6;
      col = mix(uColorB, uColorA, d * 0.78 + 0.22 * rays2);
      col = mix(col, vec3(1.0, 0.99, 0.92), innerHalo * runeDash * 0.65);
    } else if (uMode < 1.5) {
      // Roaring multi-octave swirling flame petals & incandescent ember ring
      float w1 = sin(ang * 7.0 - t * 3.8 + d * 7.5);
      float w2 = sin(ang * 13.0 + t * 3.1 - d * 10.5);
      float w3 = sin(ang * 19.0 - t * 4.6 + d * 5.0);
      float edge = 0.8 + 0.19 * (w1 * 0.55 + w2 * 0.3 + w3 * 0.15);
      float fire = smoothstep(edge, 0.16, d);
      float tongues = smoothstep(0.12, 0.88, 0.5 + 0.5 * (w1 * 0.58 + w2 * 0.28 + w3 * 0.14)) * innerHole * smoothstep(0.99, 0.44, d);
      float flareRing = exp(-pow((d - 0.52 + 0.06 * w1) * 7.0, 2.0)) * 0.55;
      pattern = fire * 0.52 + tongues * 0.68 + flareRing * 0.48;
      col = mix(vec3(1.0, 0.98, 0.75), uColorB, smoothstep(0.1, 0.34, d));
      col = mix(col, uColorA, smoothstep(0.32, 0.68, d));
      col = mix(col, uColorC, smoothstep(0.68, 0.96, d));
    } else if (uMode < 2.5) {
      // Faceted crystalline snowflake / prismatic frost star aura
      float star = 0.5 + 0.5 * cos(ang * 6.0 + t * 1.1);
      float star2 = 0.5 + 0.5 * cos(ang * 12.0 - t * 1.6 + 0.52);
      float rShape = 0.58 + 0.26 * pow(star, 2.0);
      float frost = exp(-pow((d - rShape) * 6.8, 2.0)) + pow(star2, 1.8) * 0.38 * outerFade * innerHole;
      float innerStar = exp(-pow((d - (0.34 + 0.1 * star2)) * 9.5, 2.0)) * 0.52;
      pattern = coreMist * 0.95 + frost * 0.76 + innerStar + outerCrown * 0.5;
      col = mix(vec3(1.0), uColorB, smoothstep(0.1, 0.42, d));
      col = mix(col, uColorA, smoothstep(0.38, 0.86, d));
    } else if (uMode < 3.5) {
      // Cyber/electric/rune pulsing energy arcs + dual scan waves
      float seg = smoothstep(0.05, 0.88, sin(ang * 6.0 - t * 3.4 + d * 6.0));
      float seg2 = smoothstep(0.2, 0.92, sin(ang * 10.0 + t * 2.6 - d * 4.0));
      float wave = exp(-pow((d - (0.58 + 0.08 * sin(ang * 6.0 + t * 4.2))) * 6.8, 2.0));
      float pulse = exp(-pow((d - fract(t * 0.68) * 0.94) * 8.5, 2.0)) * (1.0 - d) * 0.72;
      float pulse2 = exp(-pow((d - fract(t * 0.68 + 0.5) * 0.94) * 9.0, 2.0)) * (1.0 - d) * 0.5;
      pattern = coreMist * 0.85 + wave * (0.5 + 0.52 * seg) + pulse + pulse2 + seg2 * outerCrown * 0.75;
      col = mix(uColorC, uColorA, seg);
      col = mix(col, uColorB, clamp(pulse * 1.25 + seg2 * 0.25, 0.0, 1.0));
    } else if (uMode < 4.5) {
      // Deep void / shadow vortex spiral with bright accretion halo
      float spiral1 = 0.5 + 0.5 * sin(ang * 3.0 + d * 14.0 - t * 3.9);
      float spiral2 = 0.5 + 0.5 * sin(ang * 6.0 - d * 10.5 + t * 2.7);
      float arms = pow(spiral1, 1.6) * 0.68 + pow(spiral2, 1.8) * 0.34;
      float accretion = exp(-pow((d - 0.44) * 9.0, 2.0)) * (0.55 + 0.45 * spiral1);
      pattern = (coreMist * 1.15 + arms * outerFade + accretion * 0.62) * smoothstep(1.0, 0.24, d);
      col = mix(vec3(0.05, 0.01, 0.14), uColorC, smoothstep(0.14, 0.54, d));
      col = mix(col, uColorA, pow(spiral1, 1.9) * 0.95);
      col = mix(col, uColorB, clamp(pow(spiral1 * spiral2, 1.8) * 0.85 + accretion * 0.5, 0.0, 1.0));
    } else if (uMode < 5.5) {
      // Hyper-prism / rainbow iridescent cosmic supernova swirl
      float sw = 0.5 + 0.5 * sin(ang * 5.0 + d * 11.5 - t * 3.8);
      float rays = 0.5 + 0.5 * cos(ang * 12.0 - t * 2.8);
      float ringA = exp(-pow((d - 0.62) * 5.2, 2.0)) * (0.55 + 0.5 * sw);
      float ringB = exp(-pow((d - 0.4) * 8.0, 2.0)) * (0.4 + 0.45 * rays);
      pattern = coreMist * 1.1 + ringA * 0.78 + ringB * 0.6 + rays * 0.34 * outerFade * innerHole + outerCrown * 0.65;
      col = mix(rainbow(ang / 6.28318 + d * 0.75 - t * 0.28), uColorB, 0.22 + 0.24 * sw);
      col = mix(col, vec3(1.0), ringB * 0.42);
    } else {
      // Lush blooming petals / leaves / effervescent mist
      float bloom = 0.5 + 0.5 * sin(ang * 5.0 + t * 1.4 - d * 3.5);
      float bloom2 = 0.5 + 0.5 * cos(ang * 10.0 - t * 1.8 + d * 4.5);
      float rB = 0.58 + 0.22 * bloom;
      float soft = smoothstep(rB + 0.28, 0.12, d);
      pattern = soft * (0.52 + 0.38 * bloom) + outerCrown * bloom2 * 0.55;
      col = mix(uColorB, uColorA, smoothstep(0.16, 0.8, d));
    }

    // Crisp twinkling star-dust sparkles inside the aura
    float sp = pow(max(0.0, sin(ang * 17.0 + t * 2.5) * sin(d * 26.0 - t * 4.8)), 8.0);
    float sp2 = pow(max(0.0, cos(ang * 23.0 - t * 3.2) * sin(d * 19.0 + t * 3.6)), 10.0);
    col = mix(col, vec3(1.0), clamp(sp * 0.75 + sp2 * 0.8, 0.0, 1.0));
    float alpha = clamp((pattern + sp * 0.45 + sp2 * 0.4) * (0.66 + 0.2 * min(uBoost, 2.2)), 0.0, 0.9) * outerFade;
    gl_FragColor = vec4(col, alpha);
  }
`;

const AURA_VEIL_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURA_VEIL_FRAG = `
  uniform float uTime;
  uniform float uBoost;
  uniform float uIsPrism;
  uniform float uIsFire;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  vec3 rainbow(float x) {
    return 0.55 + 0.45 * cos(6.28318 * (x + vec3(0.0, 0.33, 0.67)));
  }

  void main() {
    float t = uTime * (1.2 + uBoost * 0.46);
    float ang = vUv.x * 6.28318;
    if (uIsFire > 0.5) {
      float f1 = 0.5 + 0.5 * sin(ang * 7.0 + sin(vUv.y * 6.5 - t * 6.8) * 1.8);
      float f2 = 0.5 + 0.5 * sin(ang * 12.0 - vUv.y * 9.5 + t * 5.8);
      float f3 = 0.5 + 0.5 * sin(ang * 5.0 - t * 4.5 + vUv.y * 4.2);
      float tongue = f1 * 0.46 + f2 * 0.34 + f3 * 0.2;
      float fireH = 0.4 + 0.6 * tongue;
      float mask = smoothstep(fireH, fireH - 0.36, vUv.y) * smoothstep(0.0, 0.08, vUv.y);
      float flicker = 0.8 + 0.2 * sin(t * 17.5 + ang * 3.0);
      vec3 fCol = mix(vec3(1.0, 0.98, 0.72), vec3(1.0, 0.48, 0.08), smoothstep(0.08, 0.46, vUv.y));
      fCol = mix(fCol, vec3(0.88, 0.12, 0.1), smoothstep(0.42, 0.92, vUv.y));
      float alpha = mask * flicker * (0.58 + 0.22 * min(uBoost, 2.2));
      if (alpha < 0.02) discard;
      gl_FragColor = vec4(fCol, alpha);
      return;
    }
    float w1 = 0.5 + 0.5 * sin(ang * 5.0 + vUv.y * 6.2 - t * 3.2);
    float w2 = 0.5 + 0.5 * sin(ang * 10.0 - vUv.y * 8.0 - t * 4.4);
    float streak = pow(w1 * 0.56 + w2 * 0.44, 1.9);
    float sparkle = pow(max(0.0, sin(ang * 16.0 - t * 3.5) * sin(vUv.y * 14.0 - t * 4.2)), 10.0);
    float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
    vec3 col = mix(uColorA, uColorB, vUv.y * 0.72 + w2 * 0.28);
    if (uIsPrism > 0.5) {
      col = mix(col, rainbow(vUv.x + vUv.y * 0.52 - t * 0.22), 0.78);
    }
    col = mix(col, vec3(1.0), sparkle * 0.75);
    float alpha = (streak * 0.9 + sparkle * 0.55) * vFade * (0.3 + 0.16 * min(uBoost, 2.2));
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

/** Builds the animated 3D skin aura group mounted on bodyGroup (GLSL ground energy field, rising wisp veil, tapered ribbons & orbiting accents). */
export function buildSkinFx3D(theme: SkinThemeSpec, topY: number, bodyRadius: number): THREE.Group | null {
  if (!isNonDefaultTheme(theme) || theme.aura === 'none') return null;

  const grp = new THREE.Group();
  const r = Math.max(0.58, bodyRadius * 1.5);
  const midY = Math.max(0.6, topY * 0.5);
  const mode = getAuraShaderMode(theme.aura);
  const isPrism = theme.aura === 'hyper-prism' || theme.aura === 'rainbow-arc';
  const colA = new THREE.Color(theme.aura === 'leaf-orbit' ? theme.leafColor : theme.glowColor || theme.primaryColor);
  const colB = new THREE.Color(theme.secondaryColor || '#fef08a');
  const colC = new THREE.Color(theme.primaryColor || theme.glowColor);

  // 1. Lush animated GLSL ground energy aura disc (replaces plain flat circles!)
  const discSize = r * (theme.aura === 'hyper-prism' || theme.aura === 'void-vortex' || theme.aura === 'fire-ring' ? 3.85 : 3.28);
  const discMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 1 },
      uMode: { value: mode },
      uColorA: { value: colA },
      uColorB: { value: colB },
      uColorC: { value: colC },
    },
    vertexShader: AURA_DISC_VERT,
    fragmentShader: AURA_DISC_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(discSize, discSize), discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.055;
  disc.userData.fxRole = 'shaderDisc';
  grp.add(disc);

  // 2. Soft rising swirling energy veil wrapping around high-energy auras
  if (
    theme.aura !== 'leaf-orbit' &&
    theme.aura !== 'sakura-orbit' &&
    theme.aura !== 'toxic-bubbles' &&
    theme.aura !== 'angel-wings'
  ) {
    const isFireAura = theme.aura === 'fire-ring' || theme.aura === 'ember-crown';
    const veilH = Math.max(isFireAura ? 1.55 : 1.25, topY * (isFireAura ? 1.15 : 1.02));
    const veilMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBoost: { value: 1 },
        uIsPrism: { value: isPrism ? 1 : 0 },
        uIsFire: { value: isFireAura ? 1 : 0 },
        uColorA: { value: colA.clone() },
        uColorB: { value: colB.clone() },
      },
      vertexShader: AURA_VEIL_VERT,
      fragmentShader: AURA_VEIL_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const veil = new THREE.Mesh(
      new THREE.CylinderGeometry(r * (isFireAura ? 1.22 : 1.18), r * 0.9, veilH, 24, 1, true),
      veilMat
    );
    veil.position.y = veilH * 0.5 + 0.04;
    veil.userData.fxRole = 'shaderVeil';
    grp.add(veil);
  }

  // 3. Theme-specific 3D accents (tapered crescent ribbons, flames, wings, crystals, petals, embers)
  if (theme.aura === 'fire-ring' || theme.aura === 'ember-crown') {
    const isFullFire = theme.aura === 'fire-ring';
    const flameGeo = new THREE.ConeGeometry(0.145, 0.62, 6);
    const outerMat = new THREE.MeshBasicMaterial({ color: '#dc2626', transparent: true, opacity: 0.88, depthWrite: false });
    const innerMat = new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.92, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.96, depthWrite: false });
    const used = new Set<THREE.Material>();
    const count = isFullFire ? 10 : 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const mat = i % 3 === 0 ? coreMat : i % 2 === 0 ? innerMat : outerMat;
      const fMesh = new THREE.Mesh(flameGeo, mat);
      fMesh.userData.sharedGeo = i > 0;
      fMesh.userData.sharedMat = used.has(mat);
      used.add(mat);
      const sy = isFullFire ? 0.92 + (i % 3) * 0.36 : 0.62 + (i % 2) * 0.24;
      const baseY = isFullFire ? 0.28 + (i % 2) * 0.14 : 0.22;
      const radMul = mat === coreMat ? 0.86 : mat === innerMat ? 0.96 : 1.04;
      fMesh.position.set(Math.cos(a) * r * radMul, baseY, Math.sin(a) * r * radMul);
      fMesh.scale.set(0.95, sy, 0.95);
      fMesh.userData.fxRole = 'flame';
      fMesh.userData.fxIdx = i;
      fMesh.userData.fxBaseSy = sy;
      fMesh.userData.fxBaseY = baseY;
      fMesh.userData.fxAngle = a;
      fMesh.userData.fxRad = r * radMul;
      grp.add(fMesh);
    }
    const emberGeo = new THREE.OctahedronGeometry(0.062, 0);
    const emberMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.96, depthWrite: false });
    const emberHotMat = new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.92, depthWrite: false });
    const emberCount = isFullFire ? 12 : 8;
    for (let i = 0; i < emberCount; i++) {
      const a = (i / emberCount) * Math.PI * 2;
      const eMat = i % 2 === 0 ? emberMat : emberHotMat;
      const e = new THREE.Mesh(emberGeo, eMat);
      e.userData.sharedGeo = i > 0;
      e.userData.sharedMat = i >= 2;
      e.userData.fxRole = 'ember';
      e.userData.fxIdx = i;
      e.userData.fxAngle = a;
      e.userData.fxRad = r * (0.82 + (i % 3) * 0.18);
      e.userData.fxBaseY = topY + 0.65;
      grp.add(e);
    }
    if (!used.has(outerMat)) outerMat.dispose();
    if (!used.has(innerMat)) innerMat.dispose();
    if (!used.has(coreMat)) coreMat.dispose();
  } else if (theme.aura === 'angel-wings') {
    const wShape = new THREE.Shape();
    wShape.moveTo(0, 0);
    wShape.quadraticCurveTo(0.32, 0.44, 0.82, 0.48);
    wShape.quadraticCurveTo(0.68, 0.25, 0.74, 0.16);
    wShape.quadraticCurveTo(0.58, 0.06, 0.6, -0.06);
    wShape.quadraticCurveTo(0.42, -0.11, 0.44, -0.24);
    wShape.quadraticCurveTo(0.18, -0.2, 0, -0.08);
    wShape.closePath();
    const wGeo = new THREE.ExtrudeGeometry(wShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    const wMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: theme.secondaryColor || '#fef08a',
      emissiveIntensity: 0.6,
      roughness: 0.2,
      side: THREE.DoubleSide,
    });
    const wingL = new THREE.Mesh(wGeo, wMat);
    wingL.position.set(0.12, midY + 0.12, -bodyRadius * 0.82);
    wingL.rotation.y = -0.38;
    wingL.userData.fxRole = 'wingL';
    const wingR = new THREE.Mesh(wGeo, wMat);
    wingR.userData.sharedGeo = true;
    wingR.userData.sharedMat = true;
    wingR.scale.x = -1;
    wingR.position.set(-0.12, midY + 0.12, -bodyRadius * 0.82);
    wingR.rotation.y = 0.38;
    wingR.userData.fxRole = 'wingR';
    grp.add(wingL, wingR);

    const moteGeo = new THREE.OctahedronGeometry(0.048, 0);
    const moteMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.9, depthWrite: false });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      m.userData.sharedGeo = i > 0;
      m.userData.sharedMat = i > 0;
      m.userData.fxRole = 'ember';
      m.userData.fxIdx = i;
      m.userData.fxAngle = (i / 6) * Math.PI * 2;
      m.userData.fxRad = r * 0.98;
      m.userData.fxBaseY = topY + 0.4;
      grp.add(m);
    }
  } else if (theme.aura === 'rainbow-arc') {
    const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
    const arch = new THREE.Group();
    arch.position.set(0, midY * 0.92, -bodyRadius * 0.92);
    colors.forEach((col, i) => {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(r * 1.18 + i * 0.048, 0.026, 6, 24, Math.PI),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false })
      );
      arch.add(band);
    });
    arch.userData.fxRole = 'arc';
    grp.add(arch);

    const spGeo = new THREE.OctahedronGeometry(0.056, 0);
    const spMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.94, depthWrite: false });
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(spGeo, spMat);
      sp.userData.sharedGeo = i > 0;
      sp.userData.sharedMat = i > 0;
      sp.userData.fxRole = 'ember';
      sp.userData.fxIdx = i;
      sp.userData.fxAngle = (i / 5) * Math.PI * 2;
      sp.userData.fxRad = r * 1.12;
      sp.userData.fxBaseY = topY + 0.48;
      grp.add(sp);
    }
  } else if (
    theme.aura === 'hyper-prism' ||
    theme.aura === 'cyber-ring' ||
    theme.aura === 'void-vortex' ||
    theme.aura === 'viking-rune'
  ) {
    // Sweeping tapered dual energy crescent ribbons (instead of rigid torus hoops!)
    const ribGeoA = makeTaperedRibbonGeo(r * 1.12, 0.165, 2.55, 24);
    const ribMatA = new THREE.MeshBasicMaterial({
      color: theme.glowColor,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ribA1 = new THREE.Mesh(ribGeoA, ribMatA);
    ribA1.position.y = midY;
    ribA1.rotation.set(0.28, 0, 0.22);
    ribA1.userData.fxRole = 'ribbonA';
    const ribA2 = new THREE.Mesh(ribGeoA, ribMatA);
    ribA2.userData.sharedGeo = true;
    ribA2.userData.sharedMat = true;
    ribA2.position.y = midY;
    ribA2.rotation.set(-0.28, Math.PI, -0.22);
    ribA2.userData.fxRole = 'ribbonB';
    grp.add(ribA1, ribA2);

    if (theme.aura === 'hyper-prism' || theme.aura === 'void-vortex' || theme.aura === 'cyber-ring') {
      const ribGeoB = makeTaperedRibbonGeo(r * 1.28, 0.125, 2.15, 22);
      const ribMatB = new THREE.MeshBasicMaterial({
        color: theme.secondaryColor,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ribB = new THREE.Mesh(ribGeoB, ribMatB);
      ribB.position.y = midY + 0.14;
      ribB.rotation.set(-0.42, 1.2, 0.36);
      ribB.userData.fxRole = 'ribbonB';
      ribB.userData.fxIdx = 1;
      grp.add(ribB);
    }

    const satGeo = new THREE.OctahedronGeometry(0.088, 0);
    const satMat = new THREE.MeshBasicMaterial({
      color: theme.aura === 'hyper-prism' ? '#fef08a' : theme.secondaryColor,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const satCount = theme.aura === 'hyper-prism' ? 8 : 6;
    for (let i = 0; i < satCount; i++) {
      const a = (i / satCount) * Math.PI * 2;
      const sat = new THREE.Mesh(satGeo, satMat);
      sat.userData.sharedGeo = i > 0;
      sat.userData.sharedMat = i > 0;
      sat.scale.set(0.75, 1.58, 0.75);
      sat.userData.fxRole = 'orbit';
      sat.userData.fxIdx = i;
      sat.userData.fxAngle = a;
      sat.userData.fxRad = r * (1.06 + (i % 2) * 0.16);
      sat.userData.fxBaseY = midY + ((i % 3) - 1) * 0.3;
      grp.add(sat);
    }
  } else {
    // Orbiting themed sprites + tapered flowing swoosh ribbon for gold/star auras
    const count =
      theme.aura === 'frost-crystals' || theme.aura === 'sakura-orbit' || theme.aura === 'star-orbit'
        ? 8
        : theme.aura === 'shadow-wisps'
          ? 7
          : 6;
    let geo: THREE.BufferGeometry;
    if (theme.aura === 'toxic-bubbles') {
      geo = new THREE.SphereGeometry(0.088, 10, 8);
    } else if (theme.aura === 'sakura-orbit' || theme.aura === 'leaf-orbit') {
      const p = new THREE.Shape();
      p.moveTo(0, -0.105);
      p.quadraticCurveTo(0.105, 0, 0, 0.105);
      p.quadraticCurveTo(-0.105, 0, 0, -0.105);
      geo = new THREE.ShapeGeometry(p);
    } else if (theme.aura === 'shadow-wisps') {
      geo = new THREE.ConeGeometry(0.085, 0.34, 5);
    } else {
      geo = new THREE.OctahedronGeometry(0.09, 0);
    }
    const matA = new THREE.MeshBasicMaterial({
      color: theme.aura === 'leaf-orbit' ? theme.leafColor : theme.glowColor,
      transparent: true,
      opacity: theme.aura === 'toxic-bubbles' ? 0.88 : 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const matB = new THREE.MeshBasicMaterial({
      color: theme.aura === 'shadow-wisps' ? '#312e81' : theme.secondaryColor,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const used = new Set<THREE.Material>();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const mat = i % 2 === 0 ? matA : matB;
      const obj = new THREE.Mesh(geo, mat);
      obj.userData.sharedGeo = i > 0;
      obj.userData.sharedMat = used.has(mat);
      used.add(mat);
      if (theme.aura === 'frost-crystals' || theme.aura === 'crystal-shards') {
        obj.scale.set(0.72, 1.78, 0.72);
      } else if (theme.aura === 'gold-halo' || theme.aura === 'star-orbit') {
        obj.scale.set(0.84, 1.48, 0.84);
      }
      obj.userData.fxRole = theme.aura === 'shadow-wisps' || theme.aura === 'toxic-bubbles' ? 'ember' : 'orbit';
      obj.userData.fxIdx = i;
      obj.userData.fxAngle = a;
      obj.userData.fxRad = r * (0.98 + (i % 2) * 0.16);
      obj.userData.fxBaseY =
        theme.aura === 'shadow-wisps' || theme.aura === 'toxic-bubbles'
          ? topY + 0.42
          : midY + ((i % 3) - 1) * 0.3;
      grp.add(obj);
    }
    if (
      theme.aura === 'star-orbit' ||
      theme.aura === 'gold-halo' ||
      theme.aura === 'spark-bolts' ||
      theme.aura === 'frost-crystals' ||
      theme.aura === 'crystal-shards'
    ) {
      const rib = new THREE.Mesh(
        makeTaperedRibbonGeo(r * 1.12, 0.135, 2.35, 22),
        new THREE.MeshBasicMaterial({
          color: theme.glowColor,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      rib.position.y = midY;
      rib.rotation.set(0.24, 0, 0.28);
      rib.userData.fxRole = 'ribbonA';
      grp.add(rib);

      const ribInner = new THREE.Mesh(
        makeTaperedRibbonGeo(r * 0.94, 0.095, 1.95, 20),
        new THREE.MeshBasicMaterial({
          color: theme.secondaryColor || '#fef9c3',
          transparent: true,
          opacity: 0.68,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ribInner.position.y = midY + 0.12;
      ribInner.rotation.set(-0.32, Math.PI * 0.7, -0.24);
      ribInner.userData.fxRole = 'ribbonB';
      ribInner.userData.fxIdx = 2;
      grp.add(ribInner);
    }
    // Subtle rising luminous motes for all non-default orbiting auras
    const sparkGeo = new THREE.OctahedronGeometry(0.048, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: theme.aura === 'leaf-orbit' ? theme.leafColor : theme.secondaryColor || theme.glowColor,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(sparkGeo, sparkMat);
      sp.userData.sharedGeo = i > 0;
      sp.userData.sharedMat = i > 0;
      sp.userData.fxRole = 'ember';
      sp.userData.fxIdx = i;
      sp.userData.fxAngle = (i / 6) * Math.PI * 2 + 0.3;
      sp.userData.fxRad = r * (0.86 + (i % 2) * 0.22);
      sp.userData.fxBaseY = topY + 0.55;
      grp.add(sp);
    }
    if (!used.has(matA)) matA.dispose();
    if (!used.has(matB)) matB.dispose();
  }

  // 4. Floating angled radiant halo ring wrapping every themed skin for instant silhouette readability
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(r * 1.12, theme.aura === 'hyper-prism' ? 0.036 : 0.026, 8, 36),
    new THREE.MeshBasicMaterial({
      color: theme.aura === 'leaf-orbit' ? theme.leafColor : theme.secondaryColor || theme.glowColor,
      transparent: true,
      opacity: theme.aura === 'hyper-prism' || theme.aura === 'gold-halo' ? 0.72 : 0.5,
      depthWrite: false,
    })
  );
  haloRing.position.y = midY * 0.92;
  haloRing.rotation.set(Math.PI * 0.46, 0.25, 0.16);
  haloRing.userData.fxRole = 'haloRing';
  grp.add(haloRing);

  // Subtle top zenith halo shimmer for high-tier auras
  if (
    theme.aura === 'hyper-prism' ||
    theme.aura === 'gold-halo' ||
    theme.aura === 'angel-wings' ||
    theme.aura === 'void-vortex' ||
    theme.aura === 'fire-ring'
  ) {
    const crownHalo = new THREE.Mesh(
      new THREE.TorusGeometry(Math.max(0.28, bodyRadius * 0.78), 0.024, 8, 28),
      new THREE.MeshBasicMaterial({
        color: theme.glowColor || '#fef08a',
        transparent: true,
        opacity: 0.76,
        depthWrite: false,
      })
    );
    crownHalo.position.y = topY + 0.34;
    crownHalo.rotation.x = Math.PI / 2;
    crownHalo.userData.fxRole = 'crownHalo';
    crownHalo.userData.fxBaseY = topY + 0.34;
    grp.add(crownHalo);
  }

  // 5. Sculpted floating back energy fins for unmistakable heroic silhouette on themed skins
  if (
    theme.aura === 'hyper-prism' ||
    theme.aura === 'fire-ring' ||
    theme.aura === 'ember-crown' ||
    theme.aura === 'frost-crystals' ||
    theme.aura === 'cyber-ring' ||
    theme.aura === 'void-vortex' ||
    theme.aura === 'gold-halo' ||
    theme.aura === 'spark-bolts' ||
    theme.aura === 'crystal-shards' ||
    theme.aura === 'viking-rune'
  ) {
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.quadraticCurveTo(0.24, 0.32, 0.54, 0.54);
    finShape.quadraticCurveTo(0.36, 0.14, 0.42, -0.06);
    finShape.quadraticCurveTo(0.18, -0.18, 0, -0.06);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 1,
    });
    const finMat = new THREE.MeshBasicMaterial({
      color: theme.glowColor || theme.primaryColor,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const finL = new THREE.Mesh(finGeo, finMat);
    finL.position.set(bodyRadius * 0.55, midY + 0.08, -bodyRadius * 0.72);
    finL.rotation.y = -0.52;
    finL.userData.fxRole = 'finL';
    const finR = new THREE.Mesh(finGeo, finMat);
    finR.userData.sharedGeo = true;
    finR.userData.sharedMat = true;
    finR.scale.x = -1;
    finR.position.set(-bodyRadius * 0.55, midY + 0.08, -bodyRadius * 0.72);
    finR.rotation.y = 0.52;
    finR.userData.fxRole = 'finR';
    grp.add(finL, finR);
  }

  // 6. Dual counter-rotating diagonal energy sub-halo, breathing ground rune ring & orbiting gem satellites for dramatic skin presence
  {
    const isElite =
      theme.aura === 'hyper-prism' ||
      theme.aura === 'gold-halo' ||
      theme.aura === 'angel-wings' ||
      theme.aura === 'void-vortex' ||
      theme.aura === 'fire-ring' ||
      theme.aura === 'frost-crystals' ||
      theme.aura === 'cyber-ring' ||
      theme.aura === 'crystal-shards' ||
      theme.aura === 'spark-bolts';

    const innerPulse = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.68, r * 0.92, 36),
      new THREE.MeshBasicMaterial({
        color: theme.glowColor || theme.secondaryColor || theme.primaryColor,
        transparent: true,
        opacity: isElite ? 0.56 : 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    innerPulse.rotation.x = -Math.PI / 2;
    innerPulse.position.y = 0.045;
    innerPulse.userData.fxRole = 'innerPulse';
    grp.add(innerPulse);

    const subHalo = new THREE.Mesh(
      new THREE.TorusGeometry(r * (isElite ? 1.24 : 1.12), theme.aura === 'hyper-prism' ? 0.028 : isElite ? 0.02 : 0.015, 6, 36),
      new THREE.MeshBasicMaterial({
        color: theme.glowColor || theme.primaryColor,
        transparent: true,
        opacity: theme.aura === 'hyper-prism' ? 0.72 : isElite ? 0.5 : 0.36,
        depthWrite: false,
      })
    );
    subHalo.position.y = midY * 1.04;
    subHalo.rotation.set(Math.PI * 0.34, -0.4, 0.55);
    subHalo.userData.fxRole = 'subHalo';
    grp.add(subHalo);

    const gemCount = theme.aura === 'hyper-prism' ? 5 : isElite ? 3 : 2;
    const gemGeo = new THREE.OctahedronGeometry(theme.aura === 'hyper-prism' ? 0.11 : isElite ? 0.088 : 0.072, 0);
    const gemMat = new THREE.MeshBasicMaterial({
      color: theme.secondaryColor || theme.glowColor,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    for (let i = 0; i < gemCount; i++) {
      const gem = new THREE.Mesh(gemGeo, gemMat);
      gem.userData.sharedGeo = i > 0;
      gem.userData.sharedMat = i > 0;
      gem.userData.fxRole = 'ringOrb';
      gem.userData.fxIdx = i;
      gem.userData.fxAngle = (i / gemCount) * Math.PI * 2;
      gem.userData.fxRad = r * (isElite ? 1.22 : 1.14);
      gem.userData.fxBaseY = midY * (0.88 + (i % 2) * 0.28);
      grp.add(gem);
    }
  }

  markNoOutlineLocal(grp);
  return grp;
}

/** Zero-allocation per-frame animation for a fighter's 3D skin aura. */
export function animateSkinFx3D(
  group: THREE.Group,
  kind: SkinAuraKind,
  t: number,
  isMoving: boolean,
  isAttacking: boolean
): void {
  const boost = isAttacking ? 2.15 : isMoving ? 1.38 : 1.0;
  const children = group.children;
  for (let i = 0; i < children.length; i++) {
    const c = children[i];
    const role = c.userData.fxRole as string | undefined;
    if (!role) continue;
    const idx = (c.userData.fxIdx as number) || 0;
    if (role === 'shaderDisc' || role === 'shaderVeil') {
      const sm = (c as THREE.Mesh).material as THREE.ShaderMaterial;
      if (sm && sm.uniforms) {
        sm.uniforms.uTime.value = t;
        sm.uniforms.uBoost.value = boost;
      }
      if (role === 'shaderDisc') {
        const s = 1 + Math.sin(t * 3.8) * 0.045 + (isAttacking ? 0.14 : isMoving ? 0.05 : 0);
        c.scale.setScalar(s);
      } else {
        c.scale.set(1 + (isAttacking ? 0.1 : 0), 1 + Math.sin(t * 4.4) * 0.06 + (isAttacking ? 0.14 : 0), 1 + (isAttacking ? 0.1 : 0));
      }
    } else if (role === 'flame') {
      const baseA = (c.userData.fxAngle as number) || 0;
      const rad = (c.userData.fxRad as number) || 0.7;
      const baseSy = (c.userData.fxBaseSy as number) || 1;
      const baseY = (c.userData.fxBaseY as number) || 0.25;
      const a = baseA + t * 1.55 * boost;
      const flick = 0.78 + Math.sin(t * 14.5 + idx * 1.9) * 0.34;
      c.position.set(Math.cos(a) * rad, baseY + Math.sin(t * 11 + idx) * 0.05, Math.sin(a) * rad);
      c.scale.set(0.92 + Math.cos(t * 13 + idx) * 0.14, baseSy * flick * (isAttacking ? 1.4 : 1), 0.92);
    } else if (role === 'ember') {
      const baseA = (c.userData.fxAngle as number) || 0;
      const rad = (c.userData.fxRad as number) || 0.7;
      const maxH = (c.userData.fxBaseY as number) || 2.0;
      const cycle = (t * 0.92 * boost + idx * 0.16) % 1;
      const a = baseA + t * 1.95 + cycle * 1.3;
      c.position.set(Math.cos(a) * rad * (1 - cycle * 0.2), 0.18 + cycle * maxH, Math.sin(a) * rad * (1 - cycle * 0.2));
      const s = Math.sin(cycle * Math.PI) * (isAttacking ? 1.42 : 1.0);
      c.scale.setScalar(Math.max(0.01, s));
      c.rotation.y = a * 1.6;
    } else if (role === 'orbit') {
      const baseA = (c.userData.fxAngle as number) || 0;
      const rad = (c.userData.fxRad as number) || 0.8;
      const baseY = (c.userData.fxBaseY as number) || 0.9;
      const speed = kind === 'hyper-prism' ? 3.2 : kind === 'sakura-orbit' || kind === 'leaf-orbit' ? 1.45 : 2.15;
      const a = baseA + t * speed * boost;
      c.position.set(
        Math.cos(a) * rad,
        baseY + Math.sin(t * 3.6 + idx * 1.4) * 0.18,
        Math.sin(a) * rad
      );
      c.rotation.y = a + t * 2.6;
      c.rotation.x = Math.sin(t * 2.8 + idx) * 0.5;
    } else if (role === 'ribbonA') {
      c.rotation.y = t * (kind === 'hyper-prism' ? 3.6 : 2.2) * boost;
      c.rotation.x = 0.24 + Math.sin(t * 2.1) * 0.14;
      c.scale.setScalar(1 + Math.sin(t * 4.8) * 0.05 * boost);
    } else if (role === 'ribbonB') {
      c.rotation.y = -t * (idx > 0 ? 3.1 : 2.5) * boost + idx * 1.2;
      c.rotation.x = -0.34 + Math.cos(t * 2.3 + idx) * 0.16;
      c.scale.setScalar(1 + Math.cos(t * 4.2 + idx) * 0.05 * boost);
    } else if (role === 'wingL') {
      c.rotation.y = -0.36 - Math.sin(t * (isMoving ? 10 : 5.2)) * (isAttacking ? 0.44 : 0.24);
    } else if (role === 'wingR') {
      c.rotation.y = 0.36 + Math.sin(t * (isMoving ? 10 : 5.2)) * (isAttacking ? 0.44 : 0.24);
    } else if (role === 'arc') {
      c.rotation.z = Math.sin(t * 2.8) * 0.11;
      c.scale.setScalar(1 + Math.sin(t * 4.8) * 0.06);
    } else if (role === 'haloRing') {
      c.rotation.z = t * (isAttacking ? 3.8 : 1.55) * boost;
      c.rotation.x = Math.PI * 0.46 + Math.sin(t * 2.4) * 0.16;
      const hs = 1 + Math.sin(t * 4.2) * 0.05 + (isAttacking ? 0.18 : isMoving ? 0.06 : 0);
      c.scale.setScalar(hs);
    } else if (role === 'crownHalo') {
      const baseY = (c.userData.fxBaseY as number) || 1.8;
      c.position.y = baseY + Math.sin(t * 3.8) * 0.08 + (isAttacking ? 0.12 : 0);
      c.rotation.z = -t * 2.8 * boost;
      c.scale.setScalar(1 + Math.sin(t * 5.2) * 0.06 + (isAttacking ? 0.22 : 0));
    } else if (role === 'finL') {
      c.rotation.y = -0.52 - Math.sin(t * (isMoving ? 8.5 : 3.6)) * (isAttacking ? 0.42 : 0.18);
      c.rotation.z = Math.sin(t * 4.2) * 0.08 + (isAttacking ? 0.22 : 0);
      c.scale.set(1 + (isAttacking ? 0.28 : 0), 1 + (isAttacking ? 0.26 : 0), 1);
    } else if (role === 'finR') {
      c.rotation.y = 0.52 + Math.sin(t * (isMoving ? 8.5 : 3.6)) * (isAttacking ? 0.42 : 0.18);
      c.rotation.z = -Math.sin(t * 4.2) * 0.08 - (isAttacking ? 0.22 : 0);
      c.scale.set(-1 - (isAttacking ? 0.28 : 0), 1 + (isAttacking ? 0.26 : 0), 1);
    } else if (role === 'innerPulse') {
      const ip = 1 + Math.sin(t * 4.8) * 0.08 + (isAttacking ? 0.28 : isMoving ? 0.08 : 0);
      c.scale.setScalar(ip);
      c.rotation.z = t * 1.2 * boost;
      const im = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
      if (im) {
        im.opacity = (isAttacking ? 0.85 : isMoving ? 0.56 : 0.42) + Math.sin(t * 5.2) * 0.08;
      }
    } else if (role === 'subHalo') {
      c.rotation.z = -t * (isAttacking ? 4.2 : 1.85) * boost;
      c.rotation.x = Math.PI * 0.34 + Math.cos(t * 2.2) * 0.18;
      c.rotation.y = Math.sin(t * 1.4) * 0.32;
      const ss = 1 + Math.cos(t * 4.5) * 0.06 + (isAttacking ? 0.24 : isMoving ? 0.08 : 0);
      c.scale.setScalar(ss);
    } else if (role === 'ringOrb') {
      const baseA = (c.userData.fxAngle as number) || 0;
      const rad = ((c.userData.fxRad as number) || 1.0) * (isAttacking ? 1.22 : 1.0);
      const baseY = (c.userData.fxBaseY as number) || 0.9;
      const a = -baseA - t * 2.75 * boost;
      c.position.set(
        Math.cos(a) * rad,
        baseY + Math.sin(t * 4.6 + idx * 1.9) * 0.24,
        Math.sin(a) * rad
      );
      c.rotation.x = t * 3.4 + idx;
      c.rotation.y = -t * 2.6 + idx * 0.7;
      const gs = 0.92 + Math.sin(t * 6.4 + idx) * 0.2 + (isAttacking ? 0.36 : 0);
      c.scale.setScalar(gs);
    }
  }
}
