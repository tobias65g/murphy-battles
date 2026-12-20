import * as THREE from 'three';
import type { ProjectileEntity } from '../shared/combatEngine';
import { SkinThemeSpec, isNonDefaultTheme } from '../shared/skinThemes';
import { buildCrownMesh } from './FighterModels3D';

export interface AttackTextureSet {
  slashBrush: THREE.CanvasTexture;
  starburst: THREE.CanvasTexture;
  inkSplat: THREE.CanvasTexture;
  shockwaveRing: THREE.CanvasTexture;
  energyTrail: THREE.CanvasTexture;
  beamStripe: THREE.CanvasTexture;
  spiralAura: THREE.CanvasTexture;
  shieldHex: THREE.CanvasTexture;
  softGlow: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  rulerMarks: THREE.CanvasTexture;
  spiceSwirl: THREE.CanvasTexture;
  reticleTex: THREE.CanvasTexture;
  mysteryCrateTex: THREE.CanvasTexture;
  flameTrail: THREE.CanvasTexture;
  iceCrystal: THREE.CanvasTexture;
  sakuraPetal: THREE.CanvasTexture;
  dispose: () => void;
}

function makeTex(
  w: number,
  h: number,
  maxAniso: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  wrapS: THREE.Wrapping = THREE.ClampToEdgeWrapping,
  wrapT: THREE.Wrapping = THREE.ClampToEdgeWrapping
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.anisotropy = Math.min(4, Math.max(1, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

export function createAttackTextures(maxAniso = 4): AttackTextureSet {
  const all: THREE.CanvasTexture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  const slashBrush = reg(
    makeTex(256, 256, maxAniso, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      // Outer soft glow ribbon
      for (let l = 0; l < 5; l++) {
        ctx.beginPath();
        const rOut = 120 - l * 5;
        const rIn = 52 + l * 10;
        const a0 = -Math.PI * 0.48 + l * 0.035;
        const a1 = Math.PI * 0.46 - l * 0.025;
        ctx.arc(0, 0, rOut, a0, a1, false);
        ctx.arc(0, 0, rIn, a1, a0, true);
        ctx.closePath();
        ctx.fillStyle = `rgba(255,255,255,${l === 4 ? 1 : 0.3 + l * 0.2})`;
        ctx.fill();
      }
      // Sharp comic speed grooves carved inside the slash arc
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,0.58)';
      for (let i = 0; i < 6; i++) {
        ctx.lineWidth = 2 + (i % 3);
        ctx.beginPath();
        ctx.arc(0, 0, 64 + i * 9, -1.0 + i * 0.12, 0.78 - i * 0.09);
        ctx.stroke();
      }
      // Crisp trailing edge sparks & droplets
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#ffffff';
      for (let d = 0; d < 24; d++) {
        const a = -1.35 + (d / 23) * 2.65;
        const r = 100 + ((d * 19) % 22);
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, 4.2 + (d % 3) * 1.6, 1.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    })
  );

  const starburst = reg(
    makeTex(256, 256, maxAniso, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      // Soft radial bloom halo behind spikes
      const bloom = ctx.createRadialGradient(0, 0, 12, 0, 0, 124);
      bloom.addColorStop(0, 'rgba(255,255,255,0.95)');
      bloom.addColorStop(0.55, 'rgba(255,255,255,0.45)');
      bloom.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(0, 0, 124, 0, Math.PI * 2);
      ctx.fill();

      const spikes = 16;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? (i % 4 === 0 ? 122 : 102) : 30 + ((i * 7) % 14);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 122);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.48, 'rgba(255,255,255,0.98)');
      g.addColorStop(0.84, 'rgba(255,255,255,0.58)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.52)';
      ctx.lineWidth = 4.2;
      ctx.stroke();

      // Secondary inner 8-point comic star core
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + Math.PI / 8;
        const r = i % 2 === 0 ? 58 : 22;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    })
  );

  const inkSplat = reg(
    makeTex(256, 256, maxAniso, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r = (i % 2 === 0 ? 64 : 46) + Math.sin(a * 5) * 14 + Math.cos(a * 9 + 0.7) * 12;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      for (let d = 0; d < 20; d++) {
        const a = (d / 20) * Math.PI * 2 + (d % 3) * 0.16;
        const dist = 68 + ((d * 29) % 44);
        const rx = 3 + ((d * 11) % 7);
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * dist, Math.sin(a) * dist, rx, rx * 0.65, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    })
  );

  const shockwaveRing = reg(
    makeTex(256, 256, maxAniso, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      const g = ctx.createRadialGradient(0, 0, 56, 0, 0, 122);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.85)');
      g.addColorStop(0.72, '#ffffff');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 122, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.lineWidth = i % 2 === 0 ? 5 : 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 102 + (i % 2) * 8, a, a + 0.22);
        ctx.stroke();
      }
      ctx.restore();
    })
  );

  const energyTrail = reg(
    makeTex(256, 64, maxAniso, (ctx, w, h) => {
      const cy = h / 2;
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.4)');
      g.addColorStop(0.8, 'rgba(255,255,255,0.92)');
      g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.quadraticCurveTo(w * 0.65, cy - 26, w, cy - 4);
      ctx.lineTo(w, cy + 4);
      ctx.quadraticCurveTo(w * 0.65, cy + 26, 0, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.22, cy);
      ctx.lineTo(w, cy);
      ctx.stroke();
    })
  );

  const beamStripe = reg(
    makeTex(
      256,
      128,
      maxAniso,
      (ctx, w, h) => {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, h * 0.36, w, h * 0.28);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        for (let b = 0; b < 3; b++) {
          ctx.beginPath();
          const by = 18 + b * 44;
          for (let x = 0; x <= w; x += 16) {
            const y = by + Math.sin((x / w) * Math.PI * 4 + b * 2.1) * 14;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      },
      THREE.RepeatWrapping,
      THREE.RepeatWrapping
    )
  );

  const spiralAura = reg(
    makeTex(256, 256, maxAniso, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineCap = 'round';
      for (let arm = 0; arm < 4; arm++) {
        const base = (arm / 4) * Math.PI * 2;
        ctx.lineWidth = 8;
        ctx.beginPath();
        for (let s = 0; s <= 24; s++) {
          const t = s / 24;
          const r = 44 + t * 72;
          const a = base + t * Math.PI * 1.15;
          if (s === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.stroke();
      }
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    })
  );

  const shieldHex = reg(
    makeTex(
      256,
      256,
      maxAniso,
      (ctx, w, h) => {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.82)';
        ctx.lineWidth = 2.6;
        const r = 22;
        const dx = r * 1.5;
        const dy = r * Math.sqrt(3);
        for (let row = -1; row < h / dy + 2; row++) {
          for (let col = -1; col < w / dx + 2; col++) {
            const x = col * dx;
            const y = row * dy + (col % 2 === 0 ? 0 : dy / 2);
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
              else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.stroke();
          }
        }
      },
      THREE.RepeatWrapping,
      THREE.RepeatWrapping
    )
  );
  shieldHex.repeat.set(2, 1.5);

  const softGlow = reg(
    makeTex(128, 128, maxAniso, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.38, 'rgba(255,255,255,0.72)');
      g.addColorStop(0.75, 'rgba(255,255,255,0.18)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    })
  );

  const contactShadow = reg(
    makeTex(128, 128, maxAniso, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(15,23,42,0.78)');
      g.addColorStop(0.55, 'rgba(15,23,42,0.42)');
      g.addColorStop(1, 'rgba(15,23,42,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    })
  );

  const rulerMarks = reg(
    makeTex(256, 64, maxAniso, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#fde047');
      g.addColorStop(1, '#eab308');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      let num = 1;
      for (let x = 14; x < w - 10; x += 8) {
        const idx = Math.round((x - 14) / 8);
        ctx.fillRect(x, 2, idx % 5 === 0 ? 3 : 2, idx % 5 === 0 ? 24 : 13);
        if (idx % 5 === 0) ctx.fillText(String(num++), x + 1, 44);
      }
    })
  );

  const spiceSwirl = reg(
    makeTex(128, 128, maxAniso, (ctx, w, h) => {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = i % 4 === 0 ? '#bae6fd' : i % 2 === 0 ? '#22d3ee' : '#1e3a8a';
        ctx.beginPath();
        ctx.arc((i * 37) % w, (i * 61) % h, 1.5 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 24);
      ctx.lineTo(w, 96);
      ctx.stroke();
    })
  );

  const reticleTex = reg(
    makeTex(256, 256, maxAniso, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineCap = 'round';
      ctx.lineWidth = 10;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.arc(0, 0, 88, a - 0.36, a + 0.36);
        ctx.stroke();
      }
      ctx.lineWidth = 6;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
        ctx.lineTo(Math.cos(a) * 116, Math.sin(a) * 116);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    })
  );

  const mysteryCrateTex = reg(
    makeTex(256, 256, maxAniso, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0891b2');
      g.addColorStop(0.5, '#6d28d9');
      g.addColorStop(1, '#2563eb');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let x = -h; x < w + h; x += 38) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 14, 0);
        ctx.lineTo(x - h + 14, h);
        ctx.lineTo(x - h, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, w - 18, h - 18);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.strokeRect(20, 20, w - 40, h - 40);
      ctx.fillStyle = 'rgba(15,23,42,0.52)';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.font = '900 124px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText('?', w / 2, h / 2 + 6);
      ctx.fillText('?', w / 2, h / 2 + 6);
    })
  );

  const flameTrail = reg(
    makeTex(256, 96, maxAniso, (ctx, w, h) => {
      const cy = h / 2;
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(220,38,38,0)');
      g.addColorStop(0.28, 'rgba(239,68,68,0.85)');
      g.addColorStop(0.68, 'rgba(249,115,22,0.96)');
      g.addColorStop(1, '#fef08a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.quadraticCurveTo(w * 0.25, cy - 38, w * 0.48, cy - 16);
      ctx.quadraticCurveTo(w * 0.72, cy - 42, w, cy - 8);
      ctx.lineTo(w, cy + 8);
      ctx.quadraticCurveTo(w * 0.72, cy + 42, w * 0.48, cy + 16);
      ctx.quadraticCurveTo(w * 0.25, cy + 38, 0, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(254,249,195,0.95)';
      ctx.beginPath();
      ctx.ellipse(w * 0.84, cy, w * 0.16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    })
  );

  const iceCrystal = reg(
    makeTex(128, 128, maxAniso, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i / 6) * Math.PI * 2);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -52);
        ctx.stroke();
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(-12, -32);
        ctx.lineTo(0, -42);
        ctx.lineTo(12, -32);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    })
  );

  const sakuraPetal = reg(
    makeTex(128, 128, maxAniso, (ctx, w, h) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i / 5) * Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.ellipse(0, -34, 16, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    })
  );

  return {
    slashBrush,
    starburst,
    inkSplat,
    shockwaveRing,
    energyTrail,
    beamStripe,
    spiralAura,
    shieldHex,
    softGlow,
    contactShadow,
    rulerMarks,
    spiceSwirl,
    reticleTex,
    mysteryCrateTex,
    flameTrail,
    iceCrystal,
    sakuraPetal,
    dispose: () => {
      all.forEach((t) => t.dispose());
      all.length = 0;
    },
  };
}

export interface ProjectileVisual {
  group: THREE.Group;
  spinPart?: THREE.Object3D;
  ringPart?: THREE.Object3D;
  addonPart?: THREE.Object3D;
  beamMat?: THREE.MeshBasicMaterial;
}

function addCrossedTrail(
  parent: THREE.Group,
  tex: AttackTextureSet,
  color: string,
  length: number,
  width: number,
  zOffset = -0.1,
  useFlame = false,
  normalBlend = false
): void {
  const mat = new THREE.MeshBasicMaterial({
    color: useFlame ? '#ffffff' : color,
    map: useFlame ? tex.flameTrail : tex.energyTrail,
    transparent: true,
    opacity: normalBlend || useFlame ? 0.92 : 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: normalBlend || useFlame ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  const geo = new THREE.PlaneGeometry(length, width);
  geo.rotateY(-Math.PI / 2);
  geo.translate(0, 0, zOffset - length * 0.5);
  const p1 = new THREE.Mesh(geo, mat);
  const p2 = new THREE.Mesh(geo, mat);
  p2.userData.sharedGeo = true;
  p2.userData.sharedMat = true;
  p2.rotation.z = Math.PI / 2;
  parent.add(p1, p2);
}

/** Attaches lightweight theme-specific 3D silhouette geometry so skin attacks are unmistakably unique. */
function addProjectileSkinAddon(
  parent: THREE.Group,
  tex: AttackTextureSet,
  theme: SkinThemeSpec,
  radius: number,
  isBeam: boolean
): THREE.Object3D | undefined {
  if (theme.projAddon === 'none') return undefined;
  const grp = new THREE.Group();
  const r = Math.max(0.36, radius * 1.05);

  if (theme.projAddon === 'flame' || theme.projAddon === 'chili') {
    const cGeo = new THREE.ConeGeometry(r * 0.42, r * 1.4, 6);
    cGeo.rotateX(-Math.PI / 2);
    const cMat = new THREE.MeshBasicMaterial({
      color: theme.projAddon === 'chili' ? '#ef4444' : '#f97316',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const yMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.94, depthWrite: false });
    const count = isBeam ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const m = new THREE.Mesh(cGeo, i === 0 ? yMat : cMat);
      m.userData.sharedGeo = i > 0;
      m.userData.sharedMat = i > 1;
      m.position.set(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.55, isBeam ? 1.8 - i * 1.2 : -r * 0.25);
      grp.add(m);
    }
    if (count <= 1) cMat.dispose();
  } else if (theme.projAddon === 'ice' || theme.projAddon === 'crystal') {
    const sGeo = new THREE.OctahedronGeometry(r * 0.34, 0);
    const sMat = new THREE.MeshBasicMaterial({
      color: theme.glowColor,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const s = new THREE.Mesh(sGeo, sMat);
      s.userData.sharedGeo = i > 0;
      s.userData.sharedMat = i > 0;
      s.scale.set(0.65, 1.55, 0.65);
      s.position.set(Math.cos(a) * r * 1.08, Math.sin(a) * r * 0.45, 0);
      grp.add(s);
    }
    const flake = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 3.1, r * 3.1),
      new THREE.MeshBasicMaterial({
        color: theme.secondaryColor,
        map: tex.iceCrystal,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    flake.rotation.x = -Math.PI / 2;
    grp.add(flake);
  } else if (theme.projAddon === 'cyber' || theme.projAddon === 'rune') {
    const hex = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.15, r * 0.14, 6, theme.projAddon === 'cyber' ? 6 : 8),
      new THREE.MeshBasicMaterial({ color: theme.glowColor, transparent: true, opacity: 0.92, depthWrite: false })
    );
    grp.add(hex);
  } else if (theme.projAddon === 'hyper' || theme.projAddon === 'rainbow') {
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.15, r * 0.13, 6, 18),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.92, depthWrite: false })
    );
    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.32, r * 0.11, 6, 18),
      new THREE.MeshBasicMaterial({ color: theme.projAddon === 'rainbow' ? '#facc15' : '#ec4899', transparent: true, opacity: 0.9, depthWrite: false })
    );
    ringB.rotation.x = Math.PI * 0.45;
    grp.add(ringA, ringB);
  } else if (theme.projAddon === 'sakura') {
    const pMat = new THREE.MeshBasicMaterial({
      color: theme.glowColor,
      map: tex.sakuraPetal,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.9, r * 2.9), pMat);
    disc.rotation.x = -Math.PI / 2;
    grp.add(disc);
  } else if (theme.projAddon === 'shadow') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.12, r * 0.16, 6, 16),
      new THREE.MeshBasicMaterial({ color: '#09090b', transparent: true, opacity: 0.88, depthWrite: false })
    );
    const spike = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 3.0, r * 3.0),
      new THREE.MeshBasicMaterial({ color: theme.glowColor, map: tex.starburst, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    spike.rotation.x = -Math.PI / 2;
    grp.add(ring, spike);
  } else if (theme.projAddon === 'toxic') {
    const bGeo = new THREE.SphereGeometry(r * 0.28, 8, 6);
    const bMat = new THREE.MeshBasicMaterial({ color: theme.glowColor, transparent: true, opacity: 0.86, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const b = new THREE.Mesh(bGeo, bMat);
      b.userData.sharedGeo = i > 0;
      b.userData.sharedMat = i > 0;
      b.position.set(Math.cos(a) * r * 1.05, (i % 2) * 0.18 - 0.08, Math.sin(a) * r * 1.05);
      grp.add(b);
    }
  } else {
    // gold, star, angel, bolt
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.08, r * 0.11, 6, 16),
      new THREE.MeshBasicMaterial({ color: theme.glowColor, transparent: true, opacity: 0.9, depthWrite: false })
    );
    const star = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 2.8, r * 2.8),
      new THREE.MeshBasicMaterial({ color: theme.secondaryColor, map: tex.starburst, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    star.rotation.x = -Math.PI / 2;
    grp.add(ring, star);
  }

  parent.add(grp);
  return grp;
}

export function buildProjectileVisual(
  p: ProjectileEntity,
  tex: AttackTextureSet,
  skinTheme?: SkinThemeSpec | null
): ProjectileVisual {
  const group = new THREE.Group();
  const isHyper = Boolean(p.isHyper);
  const isFrost = Boolean(p.isFrost);
  const isBoom = Boolean(p.isBoom);
  const themed = isNonDefaultTheme(skinTheme) ? skinTheme : null;
  const isFireTheme = themed?.projAddon === 'flame' || themed?.projAddon === 'chili';
  const tint = isBoom
    ? '#f97316'
    : isFrost
      ? '#38bdf8'
      : themed
        ? themed.primaryColor
        : p.color;
  const glowTint = themed ? themed.glowColor : tint;
  const trailTint = themed ? themed.trailColor : tint;
  let spinPart: THREE.Object3D | undefined;
  let ringPart: THREE.Object3D | undefined;
  let addonPart: THREE.Object3D | undefined;
  let beamMat: THREE.MeshBasicMaterial | undefined;

  if (p.kind === 'beam') {
    const isTwin = Boolean(p.isTwinBeam);
    if (isTwin) {
      const rad = Math.max(0.42, p.radius * 0.56);
      const len = 8.4;
      const colA = isHyper ? '#facc15' : themed ? themed.primaryColor : '#7c3aed';
      const colB = isHyper ? '#f43f5e' : themed ? themed.glowColor : '#0284c7';
      const glowA = isHyper ? '#fde047' : themed ? themed.secondaryColor : '#d946ef';
      const glowB = isHyper ? '#fb7185' : themed ? themed.glowColor : '#22d3ee';
      const sheathCol = themed ? themed.darkColor : '#1e1b4b';

      // High-contrast dark ink mantle (NormalBlending) so the twin beam pops sharply on bright white paper!
      const sheathGeo = new THREE.CylinderGeometry(rad * 1.95, rad * 2.15, len + 0.5, 16, 1, true);
      sheathGeo.rotateX(Math.PI / 2);
      const sheathMat = new THREE.MeshBasicMaterial({
        color: sheathCol,
        transparent: true,
        opacity: 0.62,
        side: THREE.BackSide,
        depthWrite: false,
      });
      const sheath = new THREE.Mesh(sheathGeo, sheathMat);
      group.add(sheath);

      // Bold vivid outer twin cylinders (left & right parallel marker beams)
      const twinGroup = new THREE.Group();
      const beamGeo = new THREE.CylinderGeometry(rad * 0.92, rad * 1.05, len, 14, 1, true);
      beamGeo.rotateX(Math.PI / 2);
      const coreGeo = new THREE.CylinderGeometry(rad * 0.44, rad * 0.46, len + 0.2, 10);
      coreGeo.rotateX(Math.PI / 2);
      const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

      const matA = new THREE.MeshBasicMaterial({
        color: colA,
        map: tex.beamStripe,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const matB = new THREE.MeshBasicMaterial({
        color: colB,
        map: tex.beamStripe,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      beamMat = matA;

      const offset = rad * 0.86;
      const leftOuter = new THREE.Mesh(beamGeo, matA);
      leftOuter.position.x = -offset;
      const rightOuter = new THREE.Mesh(beamGeo, matB);
      rightOuter.userData.sharedGeo = true;
      rightOuter.position.x = offset;

      const leftCore = new THREE.Mesh(coreGeo, coreMat);
      leftCore.position.x = -offset;
      const rightCore = new THREE.Mesh(coreGeo, coreMat);
      rightCore.userData.sharedGeo = true;
      rightCore.userData.sharedMat = true;
      rightCore.position.x = offset;

      // Crossed horizontal & vertical luminous energy ribbons uniting both beams
      const ribGeo = new THREE.PlaneGeometry(len + 0.8, rad * 4.4);
      ribGeo.rotateY(-Math.PI / 2);
      const ribMat = new THREE.MeshBasicMaterial({
        color: glowA,
        map: tex.beamStripe,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ribH = new THREE.Mesh(ribGeo, ribMat);
      ribH.rotation.z = Math.PI / 2;
      const ribV = new THREE.Mesh(ribGeo, ribMat);
      ribV.userData.sharedGeo = true;
      ribV.userData.sharedMat = true;

      twinGroup.add(leftOuter, rightOuter, leftCore, rightCore, ribH, ribV);
      spinPart = twinGroup;
      group.add(twinGroup);

      // Blazing spearhead nose cone & accelerator shock rings along the beam shaft
      const ringsGroup = new THREE.Group();
      const noseGeo = new THREE.ConeGeometry(rad * 2.15, 2.1, 16, 1, true);
      noseGeo.rotateX(Math.PI / 2);
      const noseMat = new THREE.MeshBasicMaterial({
        color: glowB,
        map: tex.beamStripe,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const nose = new THREE.Mesh(noseGeo, noseMat);
      nose.position.z = len * 0.5 + 0.72;

      const noseTip = new THREE.Mesh(
        new THREE.ConeGeometry(rad * 0.92, 1.5, 10),
        new THREE.MeshBasicMaterial({ color: '#ffffff' })
      );
      noseTip.rotation.x = Math.PI / 2;
      noseTip.position.z = len * 0.5 + 0.65;

      const ringGeo = new THREE.TorusGeometry(rad * 1.95, rad * 0.24, 8, 22);
      const ringColors = ['#facc15', glowB, glowA];
      for (let i = 0; i < 3; i++) {
        const rg = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({
            color: ringColors[i],
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
          })
        );
        rg.userData.sharedGeo = i > 0;
        rg.position.z = -2.8 + i * 2.8;
        ringsGroup.add(rg);
      }

      const frontStar = new THREE.Mesh(
        new THREE.PlaneGeometry(rad * 7.2, rad * 7.2),
        new THREE.MeshBasicMaterial({
          color: '#fef08a',
          map: tex.starburst,
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      frontStar.position.z = len * 0.5 + 0.05;
      const rearStar = new THREE.Mesh(
        new THREE.PlaneGeometry(rad * 6.0, rad * 6.0),
        new THREE.MeshBasicMaterial({
          color: glowA,
          map: tex.starburst,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      rearStar.position.z = -len * 0.5;
      ringsGroup.add(nose, noseTip, frontStar, rearStar);
      ringPart = ringsGroup;
      group.add(ringsGroup);

      // Ground-projected dark-violet & cyan shadow ribbon so 3D depth/position is unmistakable on paper
      const groundGeo = new THREE.PlaneGeometry(len + 2.4, rad * 5.0);
      groundGeo.rotateX(-Math.PI / 2);
      groundGeo.rotateY(-Math.PI / 2);
      const groundRibbon = new THREE.Mesh(
        groundGeo,
        new THREE.MeshBasicMaterial({
          color: sheathCol,
          map: tex.energyTrail,
          transparent: true,
          opacity: 0.56,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -3,
        })
      );
      groundRibbon.position.y = -0.68;
      group.add(groundRibbon);
    } else {
      const rad = Math.max(0.32, p.radius * 0.58);
      const len = 5.4;
      const backSheathGeo = new THREE.CylinderGeometry(rad * 1.38, rad * 1.5, len + 0.2, 14, 1, true);
      backSheathGeo.rotateX(Math.PI / 2);
      const backSheath = new THREE.Mesh(
        backSheathGeo,
        new THREE.MeshBasicMaterial({
          color: '#0f172a',
          transparent: true,
          opacity: 0.42,
          side: THREE.BackSide,
          depthWrite: false,
        })
      );
      beamMat = new THREE.MeshBasicMaterial({
        color: isHyper ? '#facc15' : tint,
        map: tex.beamStripe,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const outerGeo = new THREE.CylinderGeometry(rad, rad * 1.14, len, 14, 1, true);
      outerGeo.rotateX(Math.PI / 2);
      const coreGeo = new THREE.CylinderGeometry(rad * 0.48, rad * 0.48, len + 0.12, 10);
      coreGeo.rotateX(Math.PI / 2);
      const noseGeo = new THREE.ConeGeometry(rad * 1.45, 1.2, 14, 1, true);
      noseGeo.rotateX(Math.PI / 2);
      const nose = new THREE.Mesh(noseGeo, beamMat);
      nose.userData.sharedMat = true;
      nose.position.z = len * 0.5 + 0.3;
      const rear = new THREE.Mesh(
        new THREE.PlaneGeometry(rad * 4.4, rad * 4.4),
        new THREE.MeshBasicMaterial({
          color: isHyper ? '#facc15' : tint,
          map: tex.starburst,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      rear.position.z = -len * 0.5;
      ringPart = rear;
      group.add(
        backSheath,
        new THREE.Mesh(outerGeo, beamMat),
        new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' })),
        nose,
        rear
      );
    }
  } else if (p.kind === 'pencil') {
    const body = new THREE.Group();
    const mk = (geo: THREE.BufferGeometry, col: string, z: number, em = '#000000', emI = 0) => {
      geo.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: emI, roughness: 0.3 }));
      m.position.z = z;
      return m;
    };
    body.add(
      mk(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 6), themed ? themed.weaponColor : '#facc15', 0, themed ? themed.glowColor : '#ca8a04', themed ? 0.5 : 0.25),
      mk(new THREE.ConeGeometry(0.14, 0.34, 6), '#fde68a', 0.64),
      mk(new THREE.ConeGeometry(0.055, 0.14, 6), '#0f172a', 0.78),
      mk(new THREE.CylinderGeometry(0.148, 0.148, 0.14, 8), '#e2e8f0', -0.54),
      mk(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 8), themed ? themed.glowColor : '#f472b6', -0.68)
    );
    spinPart = body;
    group.add(body);
    addCrossedTrail(group, tex, isHyper ? '#facc15' : trailTint, 1.95, 0.58, -0.4, isFireTheme, Boolean(themed));
  } else if (p.kind === 'ruler') {
    const rMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.1, 1.38),
      new THREE.MeshStandardMaterial({
        map: tex.rulerMarks,
        color: themed ? themed.glowColor : '#ffffff',
        emissive: themed ? themed.primaryColor : '#000000',
        emissiveIntensity: themed ? 0.38 : 0,
        roughness: 0.24,
      })
    );
    const wind = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshBasicMaterial({
        color: themed ? themed.glowColor : '#fef08a',
        map: tex.slashBrush,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: themed ? THREE.NormalBlending : THREE.AdditiveBlending,
      })
    );
    wind.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    group.add(rMesh, wind);
    addCrossedTrail(group, tex, trailTint, 1.85, 0.65, -0.2, isFireTheme, Boolean(themed));
  } else if (p.kind === 'shuriken') {
    const star = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({
      color: themed ? themed.secondaryColor : '#e0f2fe',
      emissive: themed ? themed.glowColor : '#38bdf8',
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.16,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 4), bladeMat);
      blade.userData.sharedMat = i > 0;
      blade.position.set(Math.sin(a) * 0.26, 0, Math.cos(a) * 0.26);
      blade.rotation.set(Math.cos(a) * Math.PI * 0.5, 0, -Math.sin(a) * Math.PI * 0.5);
      blade.scale.set(1, 1, 0.32);
      star.add(blade);
    }
    const hub = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.045, 8, 14),
      new THREE.MeshStandardMaterial({
        color: themed ? themed.primaryColor : '#1d4ed8',
        emissive: themed ? themed.glowColor : '#2563eb',
        emissiveIntensity: 0.6,
      })
    );
    hub.rotation.x = Math.PI / 2;
    const blur = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.6),
      new THREE.MeshBasicMaterial({
        color: themed ? themed.glowColor : '#60a5fa',
        map: tex.shockwaveRing,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: themed ? THREE.NormalBlending : THREE.AdditiveBlending,
      })
    );
    blur.rotation.x = -Math.PI / 2;
    star.add(hub, blur);
    spinPart = star;
    group.add(star);
    addCrossedTrail(group, tex, themed ? themed.trailColor : '#3b82f6', 2.05, 0.6, 0, isFireTheme, Boolean(themed));
  } else if (p.kind === 'triangle') {
    const tri = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.55);
    shape.lineTo(-0.52, -0.38);
    shape.lineTo(0.52, -0.38);
    shape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(0, 0.2);
    hole.lineTo(-0.22, -0.2);
    hole.lineTo(0.22, -0.2);
    hole.closePath();
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55),
      new THREE.MeshBasicMaterial({ color: glowTint, map: tex.shockwaveRing, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, blending: themed ? THREE.NormalBlending : THREE.AdditiveBlending })
    );
    ring.rotation.x = -Math.PI / 2;
    tri.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tint, emissive: glowTint, emissiveIntensity: 0.6, roughness: 0.22 })), ring);
    spinPart = tri;
    group.add(tri);
    addCrossedTrail(group, tex, trailTint, 1.9, 0.65, 0, isFireTheme, Boolean(themed));
  } else if (p.kind === 'spice') {
    const chip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.2, 1.05, 12),
      new THREE.MeshStandardMaterial({
        map: themed ? null : tex.spiceSwirl,
        color: themed ? themed.primaryColor : '#ffffff',
        emissive: themed ? themed.glowColor : '#0284c7',
        emissiveIntensity: 0.65,
        roughness: 0.42,
      })
    );
    chip.rotation.x = Math.PI / 2;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 16), new THREE.MeshBasicMaterial({ color: glowTint, transparent: true, opacity: 0.85 }));
    spinPart = chip;
    ringPart = halo;
    group.add(chip, halo);
    addCrossedTrail(group, tex, themed ? themed.trailColor : '#06b6d4', 2.05, 0.72, -0.2, isFireTheme, Boolean(themed));
  } else if (p.kind === 'key') {
    const keyGrp = new THREE.Group();
    const kMat = new THREE.MeshStandardMaterial({
      color: themed ? themed.primaryColor : '#facc15',
      emissive: glowTint,
      emissiveIntensity: 0.52,
      metalness: 0.85,
      roughness: 0.16,
    });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 14), kMat);
    bow.rotation.x = Math.PI / 2;
    bow.position.z = -0.34;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.72, 10), kMat);
    shaft.userData.sharedMat = true;
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.14;
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.12), kMat);
    t1.userData.sharedMat = true;
    t1.position.set(0.14, 0, 0.36);
    keyGrp.add(bow, shaft, t1);
    spinPart = keyGrp;
    group.add(keyGrp);
    addCrossedTrail(group, tex, themed ? themed.trailColor : '#fde047', 1.85, 0.56, -0.25, isFireTheme, Boolean(themed));
  } else if (p.kind === 'carrot') {
    const cGrp = new THREE.Group();
    const root = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 1.15, 10),
      new THREE.MeshStandardMaterial({
        color: themed ? themed.primaryColor : '#f97316',
        emissive: themed ? themed.glowColor : '#ea580c',
        emissiveIntensity: themed ? 0.48 : 0.35,
        roughness: 0.32,
      })
    );
    root.rotation.x = Math.PI / 2;
    const leafMat = new THREE.MeshStandardMaterial({ color: themed ? themed.leafColor : '#16a34a', roughness: 0.45 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 5), leafMat);
      leaf.userData.sharedMat = i > 0;
      leaf.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, -0.68);
      leaf.rotation.x = -Math.PI / 2;
      cGrp.add(leaf);
    }
    cGrp.add(root);
    spinPart = cGrp;
    group.add(cGrp);
    addCrossedTrail(group, tex, themed ? themed.trailColor : '#fb923c', 1.9, 0.62, -0.45, isFireTheme, Boolean(themed));
  } else if (p.kind === 'rune') {
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ color: tint, map: tex.spiralAura, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: themed ? THREE.NormalBlending : THREE.AdditiveBlending })
    );
    disc.rotation.x = -Math.PI / 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: themed ? themed.secondaryColor : '#fef08a', emissive: glowTint, emissiveIntensity: 0.9, roughness: 0.12 }));
    spinPart = disc;
    ringPart = gem;
    group.add(disc, gem);
    addCrossedTrail(group, tex, trailTint, 1.85, 0.64, 0, isFireTheme, Boolean(themed));
  } else if (p.kind === 'apple') {
    const apple = new THREE.Mesh(
      new THREE.SphereGeometry(p.radius * 0.72, 12, 10),
      new THREE.MeshStandardMaterial({ color: tint, emissive: glowTint, emissiveIntensity: themed ? 0.52 : 0.38, roughness: 0.18 })
    );
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 5), new THREE.MeshStandardMaterial({ color: themed ? themed.leafColor : '#22c55e', roughness: 0.5 }));
    leaf.position.set(0.08, p.radius * 0.72, 0);
    leaf.rotation.z = -0.45;
    group.add(apple, leaf);
  } else if (p.kind === 'boss-orb') {
    const orb = new THREE.Group();
    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(p.radius * 0.85, 0), new THREE.MeshStandardMaterial({ color: '#1e1b4b', emissive: '#a855f7', emissiveIntensity: 0.95, roughness: 0.18 }));
    const rim = new THREE.Mesh(
      new THREE.PlaneGeometry(p.radius * 3.1, p.radius * 3.1),
      new THREE.MeshBasicMaterial({ color: '#e879f9', map: tex.starburst, transparent: true, opacity: 0.86, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    rim.rotation.x = -Math.PI / 2;
    orb.add(core, rim);
    spinPart = orb;
    group.add(orb);
  } else {
    const r = p.radius * (isFireTheme ? 0.94 : 0.82);
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      new THREE.MeshStandardMaterial({
        color: isFireTheme ? '#fef08a' : tint,
        emissive: isFireTheme ? '#f97316' : glowTint,
        emissiveIntensity: isHyper || isFireTheme ? 0.95 : 0.65,
        roughness: 0.14,
      })
    );
    drop.scale.set(0.92, 0.92, 1.38);
    const outline = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.22, 10, 8),
      new THREE.MeshBasicMaterial({ color: themed ? themed.darkColor : '#0f172a', side: THREE.BackSide })
    );
    outline.scale.set(0.92, 0.92, 1.38);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(r * 0.28, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    glint.position.set(r * 0.28, r * 0.36, r * 0.42);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 4.0, r * 4.0),
      new THREE.MeshBasicMaterial({
        color: glowTint,
        map: isFireTheme ? tex.starburst : tex.softGlow,
        transparent: true,
        opacity: isFireTheme || themed ? 0.78 : 0.68,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: isFireTheme || themed ? THREE.NormalBlending : THREE.AdditiveBlending,
      })
    );
    glow.rotation.x = -Math.PI / 2;
    group.add(drop, outline, glint, glow);
    addCrossedTrail(group, tex, isHyper ? '#facc15' : trailTint, isFireTheme ? 2.4 : 1.9, r * (isFireTheme ? 2.2 : 1.8), -r * 0.15, isFireTheme, Boolean(themed));
  }

  if (themed && p.kind !== 'boss-orb') {
    addonPart = addProjectileSkinAddon(group, tex, themed, p.radius, p.kind === 'beam');
  }

  if (isHyper || isBoom) {
    const aura = new THREE.Mesh(
      new THREE.PlaneGeometry(p.radius * 3.4, p.radius * 3.4),
      new THREE.MeshBasicMaterial({ color: isBoom ? '#fb923c' : '#facc15', map: tex.spiralAura, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.05;
    if (!ringPart) ringPart = aura;
    group.add(aura);
  } else if (isFrost) {
    const frostRing = new THREE.Mesh(
      new THREE.PlaneGeometry(p.radius * 2.8, p.radius * 2.8),
      new THREE.MeshBasicMaterial({ color: '#67e8f9', map: tex.softGlow, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    frostRing.rotation.x = -Math.PI / 2;
    group.add(frostRing);
  }

  return { group, spinPart, ringPart, addonPart, beamMat };
}

export interface InkBossVisual {
  group: THREE.Group;
  body: THREE.Group;
  crown: THREE.Group;
  ring: THREE.Mesh;
  orbiters: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
}

export function buildInkBossMesh(tex: AttackTextureSet): InkBossVisual {
  const group = new THREE.Group();
  const body = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#1e1b4b',
    emissive: '#581c87',
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.25,
  });
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(1.55, 0.02),
    new THREE.Vector2(1.62, 0.22),
    new THREE.Vector2(1.38, 0.65),
    new THREE.Vector2(1.25, 1.35),
    new THREE.Vector2(1.05, 1.98),
    new THREE.Vector2(0.62, 2.38),
    new THREE.Vector2(0.001, 2.48),
  ];
  body.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), bodyMat));

  const puddle = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 4.8),
    new THREE.MeshBasicMaterial({ color: '#3b0764', map: tex.inkSplat, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.y = 0.03;
  group.add(puddle);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  for (const s of [-1, 1]) {
    const eShape = new THREE.Shape();
    eShape.moveTo(-0.26, -0.06);
    eShape.lineTo(0.26, -0.14);
    eShape.lineTo(0.04, 0.22);
    eShape.closePath();
    const eye = new THREE.Mesh(new THREE.ShapeGeometry(eShape), eyeMat);
    eye.userData.sharedMat = s === 1;
    eye.position.set(s * 0.44, 1.56, 1.18);
    eye.scale.x = s;
    eye.rotation.y = s * 0.3;
    body.add(eye);
  }
  const toothMat = new THREE.MeshBasicMaterial({ color: '#f5d0fe' });
  for (let i = 0; i < 5; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 4), toothMat);
    tooth.userData.sharedMat = i > 0;
    tooth.rotation.z = i % 2 === 0 ? Math.PI : 0;
    tooth.position.set(-0.44 + i * 0.22, 1.06 + (i % 2) * 0.04, 1.32);
    body.add(tooth);
  }

  const orbiters = new THREE.Group();
  orbiters.position.y = 1.45;
  const dropMat = new THREE.MeshStandardMaterial({ color: '#9333ea', emissive: '#d946ef', emissiveIntensity: 0.72, roughness: 0.16 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (i % 2) * 0.08, 10, 8), dropMat);
    d.userData.sharedMat = i > 0;
    d.position.set(Math.cos(a) * 1.95, Math.sin(i * 1.7) * 0.45, Math.sin(a) * 1.95);
    orbiters.add(d);
  }
  group.add(orbiters);

  const crown = buildCrownMesh(1.9, '#facc15', '#d946ef');
  crown.position.set(0.08, 2.48, 0.05);
  crown.rotation.z = -0.18;
  body.add(crown);

  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({ color: '#d946ef', map: tex.spiralAura, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.2),
    new THREE.MeshBasicMaterial({ map: tex.contactShadow, transparent: true, opacity: 0.72, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow, body);

  return { group, body, crown, ring, orbiters, bodyMat };
}
