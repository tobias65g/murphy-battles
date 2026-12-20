import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ARENA_HALF_D,
  ARENA_HALF_W,
  ArenaEffectEntity,
  CrateEntity,
  FighterRuntimeState,
  HazardEntity,
  HotZoneState,
  InkBossState,
  MapPickupEntity,
  MatchState,
  ProjectileEntity,
  getArena3DGeometry,
} from '../shared/combatEngine';
import {
  ArenaMapDefinition,
  getMapById,
  getSkinForFighter,
} from '../shared/gameData';
import { buildCrownMesh, buildFighter3DParts } from './FighterModels3D';
import {
  AttackTextureSet,
  InkBossVisual,
  ProjectileVisual,
  buildInkBossMesh,
  buildProjectileVisual,
  createAttackTextures,
} from './AttackTextures3D';
import {
  SkinAuraKind,
  SkinThemeSpec,
  getSkinTheme,
  isNonDefaultTheme,
} from '../shared/skinThemes';
import { animateSkinFx3D } from './SkinFx3D';

export interface ProjectedFighterLabel {
  slot: number;
  x: number;
  y: number;
  visible: boolean;
}

export interface ProjectedEffectLabel {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  opacity: number;
}

export interface ProjectedCrateLabel {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  kind: CrateEntity['kind'];
}

export interface ProjectedPickupLabel {
  id: string;
  x: number;
  y: number;
  kind: MapPickupEntity['kind'];
}

export interface ArenaVisualSettings {
  fighterHighlight: boolean;
  graphicsQuality: 'high' | 'medium' | 'low';
  theme: 'light' | 'dark';
  cameraShake: boolean;
}

interface FighterRig {
  group: THREE.Group;
  bodyWrapper: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Object3D | null;
  rightLeg: THREE.Object3D | null;
  leftArm: THREE.Object3D | null;
  weaponArm: THREE.Object3D | null;
  altPart: THREE.Object3D | null;
  secondaryPart: THREE.Object3D | null;
  browL: THREE.Object3D | null;
  browR: THREE.Object3D | null;
  mouthMesh: THREE.Object3D | null;
  normalEyesGroup: THREE.Group | null;
  hitEyesGroup: THREE.Group | null;
  slashArc: THREE.Mesh;
  slashMat: THREE.MeshBasicMaterial;
  slashEcho: THREE.Mesh;
  slashEchoMat: THREE.MeshBasicMaterial;
  slashBaseColor: string;
  bountyCrown: THREE.Group;
  topY: number;
  outlineMeshes: THREE.Mesh[];
  shieldMesh: THREE.Mesh;
  auraMesh: THREE.Mesh;
  hyperAura: THREE.Mesh;
  frostShell: THREE.Mesh;
  speedRing: THREE.Mesh;
  cubeOrbsGroup: THREE.Group;
  cubeOrbs: THREE.Mesh[];
  stunRing: THREE.Group;
  playerRing: THREE.Mesh;
  ringBacker: THREE.Mesh;
  aimArrow: THREE.Mesh;
  contactShadow: THREE.Mesh;
  hitMaterials: THREE.MeshStandardMaterial[];
  baseColors: THREE.Color[];
  baseEmissives: THREE.Color[];
  baseEmissiveIntensities: number[];
  skinFxGroup: THREE.Group | null;
  skinFxKind: SkinAuraKind;
  skinTheme: SkinThemeSpec;
  lastFighterKey: string;
  fighterId: string;
  bankAngle: number;
  walkPhase: number;
  runBlend: number;
  lastStrideSign: number;
  wasGrounded: boolean;
  baseLeftArmX: number;
  baseLeftArmZ: number;
  baseWeaponArmX: number;
  baseWeaponArmZ: number;
  baseLeftLegY: number;
  baseRightLegY: number;
  baseLeftLegZ: number;
  baseRightLegZ: number;
  baseAltPartX: number;
  baseAltPartY: number;
  baseBrowLZ: number;
  baseBrowRZ: number;
  textures: THREE.Texture[];
}

interface FighterAnimProfile {
  cadence: number;
  lean: number;
  hop: number;
  swayRoll: number;
  hipShift: number;
  twistYaw: number;
  legAmp: number;
  footLift: number;
  armAmp: number;
  armFlare: number;
  armBackBias: number;
  squashAmp: number;
}

function getFighterAnimProfile(fighterId: string): FighterAnimProfile {
  switch (fighterId) {
    case 'mysi-ninja':
      return { cadence: 2.38, lean: 0.13, hop: 0.19, swayRoll: 0.02, hipShift: 0.014, twistYaw: 0.16, legAmp: 1.02, footLift: 0.13, armAmp: 0.34, armFlare: 0.24, armBackBias: 0.78, squashAmp: 0.1 };
    case 'murphy-jr':
      return { cadence: 2.55, lean: 0.09, hop: 0.42, swayRoll: 0.055, hipShift: 0.024, twistYaw: 0.16, legAmp: 0, footLift: 0, armAmp: 0, armFlare: 0, armBackBias: 0, squashAmp: 0.22 };
    case 'murphy-o':
      return { cadence: 1.72, lean: 0.075, hop: 0.34, swayRoll: 0.048, hipShift: 0.022, twistYaw: 0.14, legAmp: 0, footLift: 0, armAmp: 0, armFlare: 0, armBackBias: 0, squashAmp: 0.2 };
    case 'kregielon':
      return { cadence: 1.62, lean: 0.085, hop: 0.12, swayRoll: 0.045, hipShift: 0.028, twistYaw: 0.15, legAmp: 0.62, footLift: 0.09, armAmp: 0.68, armFlare: 0.16, armBackBias: 0, squashAmp: 0.12 };
    case 'doublemark':
      return { cadence: 1.98, lean: 0.07, hop: 0.11, swayRoll: 0.022, hipShift: 0.016, twistYaw: 0.12, legAmp: 0.72, footLift: 0.095, armAmp: 0.78, armFlare: 0.18, armBackBias: 0, squashAmp: 0.08 };
    case 'woren':
      return { cadence: 1.96, lean: 0.068, hop: 0.18, swayRoll: 0.028, hipShift: 0.018, twistYaw: 0.13, legAmp: 0.74, footLift: 0.105, armAmp: 0.66, armFlare: 0.18, armBackBias: 0, squashAmp: 0.11 };
    case 'sensei-ekierka':
      return { cadence: 2.02, lean: 0.09, hop: 0.11, swayRoll: 0.02, hipShift: 0.015, twistYaw: 0.17, legAmp: 0.76, footLift: 0.1, armAmp: 0.78, armFlare: 0.16, armBackBias: 0.12, squashAmp: 0.08 };
    case 'liner':
      return { cadence: 2.18, lean: 0.085, hop: 0.1, swayRoll: 0.018, hipShift: 0.014, twistYaw: 0.14, legAmp: 0.84, footLift: 0.1, armAmp: 0.72, armFlare: 0.14, armBackBias: 0, squashAmp: 0.075 };
    case 'admiros':
      return { cadence: 1.72, lean: 0.05, hop: 0.09, swayRoll: 0.02, hipShift: 0.014, twistYaw: 0.11, legAmp: 0.6, footLift: 0.08, armAmp: 0.56, armFlare: 0.12, armBackBias: 0, squashAmp: 0.065 };
    case 'circle-master':
      return { cadence: 1.88, lean: 0.07, hop: 0.1, swayRoll: 0.022, hipShift: 0.016, twistYaw: 0.14, legAmp: 0.68, footLift: 0.085, armAmp: 0.64, armFlare: 0.15, armBackBias: 0, squashAmp: 0.07 };
    case 'takis':
      return { cadence: 2.16, lean: 0.1, hop: 0.18, swayRoll: 0.032, hipShift: 0.022, twistYaw: 0.18, legAmp: 0.88, footLift: 0.115, armAmp: 0.82, armFlare: 0.18, armBackBias: 0, squashAmp: 0.12 };
    case 'klucz':
      return { cadence: 1.86, lean: 0.075, hop: 0.11, swayRoll: 0.024, hipShift: 0.018, twistYaw: 0.15, legAmp: 0.68, footLift: 0.09, armAmp: 0.7, armFlare: 0.16, armBackBias: 0, squashAmp: 0.08 };
    case 'carlos':
      return { cadence: 1.76, lean: 0.072, hop: 0.13, swayRoll: 0.03, hipShift: 0.022, twistYaw: 0.14, legAmp: 0.64, footLift: 0.09, armAmp: 0.66, armFlare: 0.16, armBackBias: 0, squashAmp: 0.1 };
    case 'claytom':
      return { cadence: 1.66, lean: 0.064, hop: 0.12, swayRoll: 0.034, hipShift: 0.024, twistYaw: 0.12, legAmp: 0.6, footLift: 0.085, armAmp: 0.62, armFlare: 0.14, armBackBias: 0, squashAmp: 0.1 };
    default:
      return { cadence: 1.94, lean: 0.07, hop: 0.12, swayRoll: 0.024, hipShift: 0.016, twistYaw: 0.13, legAmp: 0.72, footLift: 0.095, armAmp: 0.7, armFlare: 0.16, armBackBias: 0, squashAmp: 0.085 };
  }
}

interface BushCluster {
  group: THREE.Group;
  x: number;
  z: number;
  w: number;
  d: number;
  materials: THREE.MeshStandardMaterial[];
}

export function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

let cachedSoftwareGl: boolean | null = null;
function isSoftwareGlDevice(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    cachedSoftwareGl = detectSoftwareGl(probeGl);
    probeGl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    cachedSoftwareGl = false;
  }
  return cachedSoftwareGl;
}

function makeFloorTexture(mapId: ArenaMapDefinition['id'], maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (mapId === 'zeszyt') {
    // Soft warm-cool sketchbook paper so bright attacks and white fighters retain crisp contrast
    const bg = ctx.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, '#f4f8fe');
    bg.addColorStop(0.5, '#f9fbff');
    bg.addColorStop(1, '#edf3fc');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic paper fiber grain
    for (let i = 0; i < 950; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(100,116,139,0.055)' : i % 3 === 1 ? 'rgba(59,130,246,0.04)' : 'rgba(255,255,255,0.22)';
      ctx.fillRect((i * 73) % 512, (i * 137) % 512, (i % 2) + 1, 2);
    }

    // Crisp fine notebook quad grid
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Stronger major quad grid lines + faint intersection ticks
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.22)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Subtle red double school margin & shaded hole punch
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.34)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.lineTo(512, 62);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 68);
    ctx.lineTo(512, 68);
    ctx.stroke();

    ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.beginPath();
    ctx.arc(256, 30, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Faint hand-drawn pencil corner doodles (very low opacity so gameplay stays crisp)
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.11)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(156, 188);
    ctx.lineTo(172, 188);
    ctx.moveTo(164, 180);
    ctx.lineTo(164, 196);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(396, 344);
    ctx.lineTo(412, 372);
    ctx.lineTo(380, 372);
    ctx.closePath();
    ctx.stroke();
    // Little notebook star doodle & dashed underline
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.11)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let s = 0; s < 5; s++) {
      const a = -Math.PI / 2 + (s * 4 * Math.PI) / 5;
      const sx = 104 + Math.cos(a) * 11;
      const sy = 412 + Math.sin(a) * 11;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.stroke();
    // Extra left-margin spiral hole-punch ring shadow
    ctx.fillStyle = 'rgba(148, 163, 184, 0.36)';
    ctx.beginPath();
    ctx.arc(104, 30, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(408, 30, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(104, 30, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(408, 30, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    // Delicate translucent highlighter accent swipe & crisp drafting crosshairs on notebook paper
    ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
    ctx.fillRect(68, 128, 168, 14);
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.16)';
    ctx.lineWidth = 1.6;
    for (const [cx, cy] of [[128, 256], [384, 256], [256, 384]] as const) {
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy);
      ctx.lineTo(cx + 8, cy);
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx, cy + 8);
      ctx.stroke();
    }
    // Soft diagonal notebook highlight sheen
    const sheen = ctx.createLinearGradient(0, 0, 512, 512);
    sheen.addColorStop(0, 'rgba(255,255,255,0.2)');
    sheen.addColorStop(0.46, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(191,219,254,0.16)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 512, 512);
  } else if (mapId === 'biurko') {
    const plankTones = ['#b96420', '#c9742b', '#a95619', '#c16c24', '#b45e1c', '#ce7a30', '#af5a1b', '#c46f26'];
    for (let idx = 0; idx < 8; idx++) {
      const y = idx * 64;
      ctx.fillStyle = plankTones[idx];
      ctx.fillRect(0, y, 512, 64);
      // Warm sunlit plank gradient
      const pGrad = ctx.createLinearGradient(0, y, 0, y + 64);
      pGrad.addColorStop(0, 'rgba(254, 243, 199, 0.16)');
      pGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.0)');
      pGrad.addColorStop(1, 'rgba(69, 26, 3, 0.22)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(0, y, 512, 64);
      // Warm top bevel highlight & dark seam groove
      ctx.fillStyle = 'rgba(254, 243, 199, 0.18)';
      ctx.fillRect(0, y + 1, 512, 4);
      ctx.fillStyle = 'rgba(69, 26, 3, 0.36)';
      ctx.fillRect(0, y + 60, 512, 4);
      // Staggered vertical plank end-joint
      const jx = ((idx * 173 + 96) % 440) + 36;
      ctx.fillStyle = 'rgba(69, 26, 3, 0.26)';
      ctx.fillRect(jx, y, 2.5, 61);
      ctx.fillStyle = 'rgba(254, 243, 199, 0.12)';
      ctx.fillRect(jx + 2.5, y, 1.5, 61);
    }
    // Fine layered wood grain ribbons
    for (let i = 0; i < 46; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(254, 243, 199, 0.14)' : 'rgba(69, 26, 3, 0.13)';
      ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.2;
      const by = i * 11.2 + 3;
      ctx.beginPath();
      ctx.moveTo(0, by);
      ctx.bezierCurveTo(160, by + Math.sin(i * 1.1) * 8, 340, by - Math.cos(i * 0.9) * 8, 512, by);
      ctx.stroke();
    }
    // Concentric wood knots
    const drawKnot = (kx: number, ky: number, rx: number, ry: number, rot: number) => {
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(rot);
      for (let r = 1; r <= 3; r++) {
        ctx.strokeStyle = `rgba(69, 26, 3, ${0.3 - r * 0.06})`;
        ctx.lineWidth = r === 1 ? 2.6 : 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * r * 0.45, ry * r * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawKnot(142, 96, 20, 8, 0.08);
    drawKnot(382, 352, 24, 9, -0.09);
    drawKnot(256, 224, 15, 6, 0.04);
    // Subtle school-desk coffee/cocoa mug ring stain for lived-in charm
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.14)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(410, 148, 28, 0.2, Math.PI * 1.88);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(412, 149, 24, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mapId === 'boisko') {
    // Warm sunlit maple gymnasium parquet court with crisp white/emerald basketball markings
    ctx.fillStyle = '#d49a5a';
    ctx.fillRect(0, 0, 512, 512);
    const boardH = 32;
    for (let row = 0; row < 16; row++) {
      const y = row * boardH;
      const offset = (row % 2) * 64;
      for (let col = -1; col < 5; col++) {
        const x = col * 128 + offset;
        const tone = (row * 7 + col * 13) % 4;
        ctx.fillStyle = tone === 0 ? '#cf9251' : tone === 1 ? '#dca363' : tone === 2 ? '#c98845' : '#e0ab6c';
        ctx.fillRect(x, y, 128, boardH);
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.24)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, 128, boardH);
        // Subtle wood grain streaks
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(x + 8, y + 6, 108, 3);
        ctx.fillStyle = 'rgba(120, 53, 15, 0.08)';
        ctx.fillRect(x + 16, y + 21, 96, 2.5);
      }
    }
    // Crisp painted court stripes + gym varnish sheen + free-throw semi-circles
    const varnish = ctx.createLinearGradient(0, 0, 512, 512);
    varnish.addColorStop(0, 'rgba(255, 255, 255, 0.09)');
    varnish.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    varnish.addColorStop(0.7, 'rgba(255, 255, 255, 0.06)');
    varnish.addColorStop(1, 'rgba(120, 53, 15, 0.05)');
    ctx.fillStyle = varnish;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 500);
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();

    // Painted center key & inner logo ring
    ctx.fillStyle = 'rgba(22, 163, 74, 0.12)';
    ctx.beginPath();
    ctx.arc(256, 256, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(22, 163, 74, 0.56)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 256, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 36, 0, Math.PI * 2);
    ctx.stroke();

    // Painted orange key lanes + free-throw semi-circles
    ctx.fillStyle = 'rgba(234, 88, 12, 0.11)';
    ctx.fillRect(18, 140, 88, 232);
    ctx.fillRect(406, 140, 88, 232);
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.48)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 140, 88, 232);
    ctx.strokeRect(406, 140, 88, 232);
    ctx.beginPath();
    ctx.arc(106, 256, 56, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(406, 256, 56, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
  } else if (mapId === 'laboratorium') {
    // Crisp white/ice-slate ceramic chemistry lab tiles with cyan measurement grid & subtle spill rings
    ctx.fillStyle = '#edf8fb';
    ctx.fillRect(0, 0, 512, 512);
    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        const x0 = gx * 128;
        const y0 = gy * 128;
        ctx.fillStyle = (gx + gy) % 2 === 0 ? '#f0fafd' : '#dfeff5';
        ctx.fillRect(x0, y0, 128, 128);
        // Subtle technical sub-grid
        ctx.strokeStyle = 'rgba(8, 145, 178, 0.15)';
        ctx.lineWidth = 1;
        for (let s = 32; s < 128; s += 32) {
          ctx.beginPath();
          ctx.moveTo(x0 + s, y0);
          ctx.lineTo(x0 + s, y0 + 128);
          ctx.moveTo(x0, y0 + s);
          ctx.lineTo(x0 + 128, y0 + s);
          ctx.stroke();
        }
        // Subtle glossy tile diagonal reflection
        ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.beginPath();
        ctx.moveTo(x0 + 8, y0 + 8);
        ctx.lineTo(x0 + 52, y0 + 8);
        ctx.lineTo(x0 + 8, y0 + 52);
        ctx.closePath();
        ctx.fill();
        // Grout seam
        ctx.strokeStyle = 'rgba(14, 116, 144, 0.36)';
        ctx.lineWidth = 2.6;
        ctx.strokeRect(x0 + 1.5, y0 + 1.5, 125, 125);
        // Corner hex rivets
        ctx.fillStyle = 'rgba(14, 116, 144, 0.28)';
        ctx.fillRect(x0 + 8, y0 + 8, 5, 5);
        ctx.fillRect(x0 + 115, y0 + 115, 5, 5);
        ctx.fillRect(x0 + 115, y0 + 8, 5, 5);
        ctx.fillRect(x0 + 8, y0 + 115, 5, 5);
      }
    }
    // Delicate hazard chevron border stripe along top edge
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 512, 10);
    ctx.clip();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    for (let hx = -16; hx < 528; hx += 24) {
      ctx.beginPath();
      ctx.moveTo(hx, 10);
      ctx.lineTo(hx + 10, 0);
      ctx.lineTo(hx + 18, 0);
      ctx.lineTo(hx + 8, 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Technical calibration reticles & flask/beaker measurement rings
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.3)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(256, 256, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 186);
    ctx.lineTo(256, 206);
    ctx.moveTo(256, 306);
    ctx.lineTo(256, 326);
    ctx.moveTo(186, 256);
    ctx.lineTo(206, 256);
    ctx.moveTo(306, 256);
    ctx.lineTo(326, 256);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.28)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(128, 384, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.beginPath();
    ctx.arc(384, 128, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else {
    // Crisp architectural slate-blue tatami dojo mats with gold seam trim, enso rings & fallen sakura petals
    ctx.fillStyle = '#dbeefe';
    ctx.fillRect(0, 0, 512, 512);
    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        const x0 = gx * 128;
        const y0 = gy * 128;
        const horiz = (gx + gy) % 2 === 0;
        ctx.fillStyle = horiz ? '#d3eafd' : '#e0f2fe';
        ctx.fillRect(x0, y0, 128, 128);
        ctx.fillStyle = 'rgba(2, 132, 199, 0.085)';
        for (let s = 0; s < 128; s += 8) {
          if (horiz) ctx.fillRect(x0, y0 + s, 128, 3);
          else ctx.fillRect(x0 + s, y0, 3, 128);
        }
        // Subtle inner highlight frame
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x0 + 5, y0 + 5, 118, 118);
        ctx.strokeStyle = 'rgba(14, 116, 144, 0.4)';
        ctx.lineWidth = 3.8;
        ctx.strokeRect(x0 + 1.5, y0 + 1.5, 125, 125);
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x0 + 10, y0 + 10, 108, 108);
      }
    }
    // Faint ink-brush enso ring accent
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(256, 256, 46, 0.35, Math.PI * 1.92);
    ctx.stroke();
    // Subtle corner diamond accents
    ctx.fillStyle = 'rgba(217, 119, 6, 0.28)';
    for (let y = 0; y <= 512; y += 128) {
      for (let x = 0; x <= 512; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, y - 9);
        ctx.lineTo(x + 9, y);
        ctx.lineTo(x, y + 9);
        ctx.lineTo(x - 9, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Scattered soft fallen sakura petals
    const petals = [
      [62, 84, 0.4],
      [192, 42, -0.5],
      [348, 108, 1.1],
      [446, 212, -0.3],
      [96, 336, 0.8],
      [296, 434, -0.9],
      [428, 398, 0.5],
      [168, 272, -1.2],
    ];
    for (let p = 0; p < petals.length; p++) {
      const [px, py, rot] = petals[p];
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = p % 2 === 0 ? 'rgba(244, 114, 182, 0.32)' : 'rgba(251, 207, 232, 0.44)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(mapId === 'biurko' || mapId === 'boisko' ? 14 : 18, mapId === 'biurko' || mapId === 'boisko' ? 10 : 13);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeOuterDeskTexture(mapId: ArenaMapDefinition['id'], maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  if (mapId === 'biurko') {
    ctx.fillStyle = '#d6b48c';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 16) {
      ctx.fillStyle = i % 32 === 0 ? 'rgba(120,53,15,0.08)' : 'rgba(255,255,255,0.07)';
      ctx.fillRect(0, i, 256, 8);
    }
  } else if (mapId === 'dojo') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(15,23,42,0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else if (mapId === 'boisko') {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 32) {
      ctx.fillStyle = i % 64 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,83,45,0.14)';
      ctx.fillRect(0, i, 256, 16);
    }
  } else if (mapId === 'laboratorium') {
    ctx.fillStyle = '#a5f3fc';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(14,116,144,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else {
    // Soft cutting-mat / wooden classroom desk surrounding the notebook
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 32) {
      ctx.fillStyle = i % 64 === 0 ? 'rgba(15,23,42,0.045)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, i, 256, 16);
    }
    ctx.strokeStyle = 'rgba(15,23,42,0.08)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 34);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeBookPagesTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(148,163,184,0.34)' : 'rgba(203,213,225,0.28)';
    ctx.fillRect(0, y, 64, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makePowerCubeTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 150);
  grad.addColorStop(0, '#bbf7d0');
  grad.addColorStop(0.45, '#34d399');
  grad.addColorStop(1, '#047857');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp dark frame & inner glowing bevel
  ctx.strokeStyle = '#022c22';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 238, 238);
  ctx.strokeStyle = '#ecfdf5';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 208, 208);

  // Bold lightning bolt emblem
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#064e3b';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(148, 38);
  ctx.lineTo(74, 140);
  ctx.lineTo(124, 140);
  ctx.lineTo(106, 218);
  ctx.lineTo(184, 114);
  ctx.lineTo(134, 114);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeCrateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal wood/cardboard slats
  for (let y = 0; y < 256; y += 64) {
    ctx.fillStyle = y % 128 === 0 ? '#f59e0b' : '#d97706';
    ctx.fillRect(0, y, 256, 58);
    ctx.fillStyle = 'rgba(69, 26, 3, 0.32)';
    ctx.fillRect(0, y + 58, 256, 6);
  }
  // Outer reinforced frame
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 5;
  ctx.strokeRect(22, 22, 212, 212);

  // Corner metal rivets
  ctx.fillStyle = '#fef3c7';
  for (const [rx, ry] of [
    [16, 16],
    [240, 16],
    [16, 240],
    [240, 240],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center emerald Power Cube badge so players immediately recognize loot crates
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(82, 82, 92, 92);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(90, 90, 76, 76);
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(138, 98);
  ctx.lineTo(104, 134);
  ctx.lineTo(124, 134);
  ctx.lineTo(116, 158);
  ctx.lineTo(152, 122);
  ctx.lineTo(132, 122);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeSpeedPadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#083344';
  ctx.fillRect(0, 0, 256, 256);

  // Bright side rails
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(0, 0, 20, 256);
  ctx.fillRect(236, 0, 20, 256);

  // Repeating neon cyan/lime chevron arrows pointing toward +V (scrolled in update)
  const drawChevron = (cy: number, col: string) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(54, cy + 44);
    ctx.lineTo(128, cy - 28);
    ctx.lineTo(202, cy + 44);
    ctx.stroke();
  };
  drawChevron(72, '#a3e635');
  drawChevron(200, '#22d3ee');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.2);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeEraserTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(0, 0, 164, 128);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(164, 0, 92, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GUMKA', 86, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeRulerTexture(mapId: ArenaMapDefinition['id'], maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = mapId === 'biurko' ? '#fbbf24' : '#60a5fa';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 0, 512, 22);
  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i <= 32; i++) {
    const x = 16 + i * 15;
    const h = i % 4 === 0 ? 44 : 24;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillText(String(i / 4), x, 68);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeBookTexture(color: string, label: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 0, 32, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 18, 196, 220);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(62, 68, 156, 70);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 24px sans-serif';
  ctx.fillText(label.toUpperCase().slice(0, 10), 140, 103);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeGoldenCrateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.5, '#f59e0b');
  grad.addColorStop(1, '#b45309');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);

  // Diagonal reinforced gold crossbeams
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(22, 22);
  ctx.lineTo(234, 234);
  ctx.moveTo(234, 22);
  ctx.lineTo(22, 234);
  ctx.stroke();

  // Corner brass rivets
  ctx.fillStyle = '#451a03';
  for (const [rx, ry] of [
    [28, 28],
    [228, 28],
    [28, 228],
    [228, 228],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center luminous badge
  ctx.fillStyle = '#064e3b';
  ctx.beginPath();
  ctx.arc(128, 128, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 54px sans-serif';
  ctx.fillText('★×2', 128, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeInkBombCrateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#4c1d95');
  grad.addColorStop(0.5, '#86198f');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Hazard yellow-black border stripes
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillRect(0, 228, 256, 28);
  ctx.fillStyle = '#09090b';
  for (let x = -28; x < 284; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 18, 0);
    ctx.lineTo(x, 28);
    ctx.lineTo(x - 18, 28);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, 228);
    ctx.lineTo(x + 18, 228);
    ctx.lineTo(x, 256);
    ctx.lineTo(x - 18, 256);
    ctx.closePath();
    ctx.fill();
  }

  // Center ink-splash warning text
  ctx.fillStyle = '#f0abfc';
  ctx.beginPath();
  ctx.arc(128, 128, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = '#701a75';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px sans-serif';
  ctx.fillText('BUM!', 128, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makePortalTexture(color: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const cx = 128;
  const cy = 128;
  const rad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 124);
  rad.addColorStop(0, '#09090b');
  rad.addColorStop(0.32, '#1e1b4b');
  rad.addColorStop(0.72, color);
  rad.addColorStop(0.95, '#ffffff');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 6;
  for (let arm = 0; arm < 4; arm++) {
    ctx.beginPath();
    const base = (arm / 4) * Math.PI * 2;
    for (let s = 0; s <= 28; s++) {
      const t = s / 28;
      const r = 14 + t * 98;
      const a = base + t * Math.PI * 1.9;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeStormCurtainTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Vertical gradient: intense magenta-violet rim near floor, misty fade up high
  const vg = ctx.createLinearGradient(0, size, 0, 0);
  vg.addColorStop(0.0, 'rgba(240, 171, 252, 0.96)');
  vg.addColorStop(0.08, 'rgba(168, 85, 247, 0.88)');
  vg.addColorStop(0.32, 'rgba(109, 40, 217, 0.66)');
  vg.addColorStop(0.68, 'rgba(59, 7, 100, 0.36)');
  vg.addColorStop(1.0, 'rgba(30, 27, 75, 0.0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, size, size);

  // Seamless billowing ink-storm cloud puffs (drawn wrapped horizontally)
  const puffs = [
    [24, 210, 42, 0.28], [88, 198, 48, 0.24], [156, 214, 44, 0.28], [218, 202, 46, 0.25],
    [52, 152, 40, 0.2], [126, 140, 50, 0.18], [198, 156, 42, 0.2],
    [36, 98, 38, 0.12], [118, 86, 44, 0.1], [206, 94, 38, 0.12],
  ];
  for (const [px, py, pr, alpha] of puffs) {
    for (const ox of [-size, 0, size]) {
      const rg = ctx.createRadialGradient(px + ox, py, pr * 0.12, px + ox, py, pr);
      rg.addColorStop(0, `rgba(216, 180, 254, ${alpha})`);
      rg.addColorStop(0.6, `rgba(88, 28, 135, ${alpha * 0.65})`);
      rg.addColorStop(1, 'rgba(59, 7, 100, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(px + ox, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Slanted swirling wind bands (tile seamlessly across x = 256)
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const baseY = 58 + i * 32;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(232, 121, 249, 0.26)' : 'rgba(56, 189, 248, 0.16)';
    ctx.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const a = (x / size) * Math.PI * 2;
      const y = baseY + Math.sin(a * 2 + i * 1.1) * 14 + Math.cos(a + i) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Bright base energy line
  const rim = ctx.createLinearGradient(0, size, 0, size - 22);
  rim.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  rim.addColorStop(0.35, 'rgba(240, 171, 252, 0.72)');
  rim.addColorStop(1, 'rgba(192, 132, 252, 0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, size - 22, size, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeStormArcTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Electric jagged storm lightning bolts (additive inner veil)
  const bolts = [
    { x: 42, color: '#f0abfc', w: 3.2 },
    { x: 118, color: '#67e8f9', w: 2.6 },
    { x: 186, color: '#e879f9', w: 3.0 },
    { x: 232, color: '#c4b5fd', w: 2.2 },
  ];
  bolts.forEach((b, bi) => {
    const pts: Array<[number, number]> = [];
    let cx = b.x;
    for (let s = 0; s <= 10; s++) {
      const y = size - 8 - s * 22;
      const jitter = Math.sin(s * 2.7 + bi * 3.1) * 16 + Math.cos(s * 4.3 + bi) * 8;
      cx = b.x + jitter;
      pts.push([cx, y]);
    }
    for (const ox of [-size, 0, size]) {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.w + 4;
      ctx.globalAlpha = 0.24;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + ox, py) : ctx.lineTo(px + ox, py)));
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.w * 0.72;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + ox, py) : ctx.lineTo(px + ox, py)));
      ctx.stroke();
    }
  });

  // Upward fading energy wisps
  ctx.globalAlpha = 0.34;
  for (let i = 0; i < 14; i++) {
    const x = (i * 47 + 19) % size;
    const h = 48 + (i % 4) * 28;
    const g = ctx.createLinearGradient(x, size, x, size - h);
    g.addColorStop(0, i % 3 === 0 ? '#67e8f9' : '#f0abfc');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, size - h, 4, h);
  }
  ctx.globalAlpha = 1;

  // Fade top 28% smoothly to transparent
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createLinearGradient(0, size, 0, 0);
  mask.addColorStop(0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.68, 'rgba(255,255,255,0.8)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

export class ThreeArenaScene {
  public readonly isSoftwareGl: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private container: HTMLElement;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private pmrem: THREE.PMREMGenerator | null = null;
  private floorTex: THREE.CanvasTexture | null = null;
  private powerCubeTex: THREE.CanvasTexture | null = null;
  private crateTex: THREE.CanvasTexture | null = null;
  private goldenCrateTex: THREE.CanvasTexture | null = null;
  private inkBombCrateTex: THREE.CanvasTexture | null = null;
  private speedPadTex: THREE.CanvasTexture | null = null;
  private attackTex: AttackTextureSet;
  private extraTextures: THREE.Texture[] = [];

  private fighterRigs = new Map<number, FighterRig>();
  private bushClusters: BushCluster[] = [];
  private bounceRings: THREE.Mesh[] = [];
  private portals: Array<{
    group: THREE.Group;
    disc: THREE.Mesh;
    ring: THREE.Mesh;
    chargeRing: THREE.Mesh;
    id: string;
    color: string;
  }> = [];
  private hotZoneGroup: THREE.Group | null = null;
  private hotZoneOuterRing: THREE.Mesh | null = null;
  private hotZoneFillDisk: THREE.Mesh | null = null;
  private hotZoneBeam: THREE.Mesh | null = null;
  private inkBossVisual: InkBossVisual | null = null;
  private projectileMeshes = new Map<string, ProjectileVisual>();
  private pickupMeshes = new Map<string, THREE.Group>();
  private crateMeshes = new Map<
    string,
    {
      group: THREE.Group;
      boxMesh: THREE.Mesh;
      boxMat: THREE.MeshStandardMaterial;
      kind: CrateEntity['kind'];
      halo?: THREE.Mesh;
    }
  >();
  private hazardMeshes = new Map<
    string,
    { group: THREE.Group; fillDisk: THREE.Mesh; comet: THREE.Mesh; ring: THREE.Mesh }
  >();
  private effectMeshes = new Map<string, { group: THREE.Group; mats: THREE.MeshBasicMaterial[]; maxLife: number; kind?: ArenaEffectEntity['kind'] }>();

  private stormGroup: THREE.Group;
  private stormGroundMat: THREE.ShaderMaterial;
  private stormWallOuter: THREE.Mesh;
  private stormWallInner: THREE.Mesh;
  private stormOuterMat: THREE.MeshBasicMaterial;
  private stormInnerMat: THREE.MeshBasicMaterial;
  private stormOuterTex: THREE.CanvasTexture;
  private stormInnerTex: THREE.CanvasTexture;
  private stormSparks: THREE.Points;
  private stormSparksMat: THREE.ShaderMaterial;
  private ambientMotes: THREE.Points | null = null;
  private ambientMotesMat: THREE.ShaderMaterial | null = null;
  private animatedLandmarks: Array<{
    obj: THREE.Object3D;
    kind: 'float' | 'spin' | 'orbit' | 'sway' | 'bounce' | 'pulse';
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    speed: number;
    amp: number;
  }> = [];
  private dustPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    vx: number;
    vy: number;
    vz: number;
    age: number;
    maxAge: number;
    baseScale: number;
  }> = [];
  private dustCursor = 0;
  private aimReticle: THREE.Group;
  private aimReticleMats: THREE.MeshBasicMaterial[] = [];
  private aimLine: THREE.Line;
  private aimLinePos: Float32Array;
  private aimLineMat: THREE.LineBasicMaterial;
  private aimRaycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private pointerNdc = new THREE.Vector2();
  private scratchVec = new THREE.Vector3();
  private scratchHit = new THREE.Vector3();
  private scratchColor = new THREE.Color();
  private camTarget = new THREE.Vector3();
  private shakeStrength = 0;

  private mapId: ArenaMapDefinition['id'];
  private outerGroundMesh: THREE.Mesh | null = null;
  private keyLight: THREE.DirectionalLight;
  private arenaFloorMesh: THREE.Mesh | null = null;
  private visualSettings: ArenaVisualSettings = {
    fighterHighlight: true,
    graphicsQuality: 'high',
    theme: 'light',
    cameraShake: true,
  };

  private contextLost = false;
  private onContextLost: (e: Event) => void;
  private onContextRestored: () => void;
  private disposed = false;

  constructor(
    container: HTMLElement,
    mapId: ArenaMapDefinition['id'],
    initialSettings?: Partial<ArenaVisualSettings>
  ) {
    this.container = container;
    this.mapId = mapId;
    if (initialSettings) {
      this.visualSettings = { ...this.visualSettings, ...initialSettings };
    }
    this.isSoftwareGl = isSoftwareGlDevice();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.visualSettings.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
      alpha: false,
    });
    const dprCap =
      this.isSoftwareGl || this.visualSettings.graphicsQuality === 'low'
        ? 1
        : this.visualSettings.graphicsQuality === 'medium'
          ? 1.35
          : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    const allowShadows = !this.isSoftwareGl && this.visualSettings.graphicsQuality !== 'low';
    if (allowShadows) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
    }

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(240, container.clientHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.replaceChildren(this.renderer.domElement);

    this.onContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.onContextRestored = () => {
      this.contextLost = false;
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored, false);

    const map = getMapById(mapId);
    const isDark = this.visualSettings.theme === 'dark';
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(isDark ? '#0f172a' : map.skyColor);
    this.scene.fog = new THREE.FogExp2(isDark ? '#0f172a' : map.fogColor, 0.0034);

    // Atmospheric horizon-to-zenith gradient sky dome with soft directional sun/lantern glow
    const skyPalette = isDark
      ? { top: '#020617', mid: '#0f172a', bot: '#1e293b', sun: '#38bdf8' }
      : mapId === 'biurko'
        ? { top: '#78350f', mid: '#c26d27', bot: '#fde68a', sun: '#fff7d6' }
        : mapId === 'dojo'
          ? { top: '#1e1b4b', mid: '#3b3768', bot: '#fbcfe8', sun: '#fed7aa' }
          : mapId === 'boisko'
            ? { top: '#0369a1', mid: '#38bdf8', bot: '#fef9c3', sun: '#fffbeb' }
            : mapId === 'laboratorium'
              ? { top: '#082f49', mid: '#0e7490', bot: '#a5f3fc', sun: '#e0f2fe' }
              : { top: '#1d4ed8', mid: '#93c5fd', bot: '#f8fafc', sun: '#fffbeb' };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(280, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color(skyPalette.top) },
          uMid: { value: new THREE.Color(skyPalette.mid) },
          uBot: { value: new THREE.Color(skyPalette.bot) },
          uSun: { value: new THREE.Color(skyPalette.sun) },
          uSunDir: { value: new THREE.Vector3(0.45, 0.36, -0.82).normalize() },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uBot;
          uniform vec3 uSun;
          uniform vec3 uSunDir;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 col = mix(uBot, uMid, smoothstep(0.42, 0.62, h));
            col = mix(col, uTop, smoothstep(0.62, 0.96, h));
            float sunDot = max(dot(normalize(vDir), uSunDir), 0.0);
            col += uSun * pow(sunDot, 10.0) * 0.28 + uSun * pow(sunDot, 48.0) * 0.24;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    this.scene.add(skyDome);

    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.5, 360);
    this.camera.position.set(0, 21.8, 20.8);
    this.camera.lookAt(0, 0, 0);

    try {
      this.pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 1.08;
    } catch {
      // Fallback if PMREM unavailable
    }

    const lightPreset =
      mapId === 'biurko'
        ? {
            hemiSky: '#fff7d6',
            hemiGround: '#5c2808',
            hemiInt: 0.88,
            keyCol: '#ffe29a',
            keyInt: 3.18,
            keyPos: [32, 42, 24] as const,
            rimCol: '#fdba74',
            rimInt: 1.28,
          }
        : mapId === 'dojo'
          ? {
              hemiSky: '#e0f2fe',
              hemiGround: '#1e293b',
              hemiInt: 0.82,
              keyCol: '#ffedd5',
              keyInt: 3.05,
              keyPos: [-26, 44, 28] as const,
              rimCol: '#f472b6',
              rimInt: 1.38,
            }
          : mapId === 'boisko'
            ? {
                hemiSky: '#ecfdf5',
                hemiGround: '#713f12',
                hemiInt: 0.88,
                keyCol: '#fffbeb',
                keyInt: 3.12,
                keyPos: [28, 44, 26] as const,
                rimCol: '#4ade80',
                rimInt: 1.28,
              }
            : mapId === 'laboratorium'
              ? {
                  hemiSky: '#ecfeff',
                  hemiGround: '#0e4a5e',
                  hemiInt: 0.84,
                  keyCol: '#ffffff',
                  keyInt: 3.12,
                  keyPos: [-28, 46, 24] as const,
                  rimCol: '#06b6d4',
                  rimInt: 1.42,
                }
              : {
                  hemiSky: '#e0f2fe',
                  hemiGround: '#475569',
                  hemiInt: 0.9,
                  keyCol: '#fffbeb',
                  keyInt: 3.06,
                  keyPos: [26, 46, 26] as const,
                  rimCol: '#7dd3fc',
                  rimInt: 1.28,
                };

    const hemi = new THREE.HemisphereLight(lightPreset.hemiSky, lightPreset.hemiGround, lightPreset.hemiInt);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(lightPreset.keyCol, lightPreset.keyInt);
    key.position.set(lightPreset.keyPos[0], lightPreset.keyPos[1], lightPreset.keyPos[2]);
    key.target.position.set(0, 0, 0);
    this.scene.add(key.target);
    if (!this.isSoftwareGl) {
      key.castShadow = allowShadows;
      const smSize = this.visualSettings.graphicsQuality === 'high' ? 2048 : 1536;
      key.shadow.mapSize.set(smSize, smSize);
      key.shadow.bias = -0.00024;
      key.shadow.normalBias = 0.022;
      key.shadow.radius = 2.8;
      key.shadow.camera.near = 4;
      key.shadow.camera.far = 140;
      key.shadow.camera.left = -40;
      key.shadow.camera.right = 40;
      key.shadow.camera.top = 30;
      key.shadow.camera.bottom = -30;
    }
    this.keyLight = key;
    this.scene.add(key);

    // Crisp rim & warm front-fill lights (kept restrained so cast shadows read clearly)
    const rim = new THREE.DirectionalLight(lightPreset.rimCol, lightPreset.rimInt);
    rim.position.set(-34, 24, -34);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight('#fff7ed', 0.3);
    fill.position.set(0, 16, 40);
    this.scene.add(fill);

    this.attackTex = createAttackTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.buildArenaEnvironment(mapId);

    // 4-layer animated ink-lightning storm (ground shroud, dual counter-scrolling curtains, rising GPU embers)
    const stormAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.stormOuterTex = makeStormCurtainTexture(stormAniso);
    this.stormOuterTex.repeat.set(10, 1);
    this.stormInnerTex = makeStormArcTexture(stormAniso);
    this.stormInnerTex.repeat.set(8, 1);

    this.stormGroup = new THREE.Group();
    this.stormGroup.visible = false;

    this.stormGroundMat = new THREE.ShaderMaterial({
      uniforms: {
        uRadius: { value: 86 },
        uTime: { value: 0 },
        uAlpha: { value: 0 },
      },
      vertexShader: `
        varying vec2 vWorldXZ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uRadius;
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vWorldXZ;
        void main() {
          float dist = length(vWorldXZ);
          float d = dist - uRadius;
          if (d < -0.9) discard;

          float angle = atan(vWorldXZ.y, vWorldXZ.x);
          float rimWave = sin(angle * 18.0 + uTime * 3.8) * 0.14 + cos(angle * 9.0 - uTime * 2.4) * 0.08;
          float coreRim = exp(-pow((d - rimWave) * 3.6, 2.0));
          float softGlow = exp(-pow((d - 0.15) * 1.15, 2.0));

          float outside = smoothstep(-0.15, 0.9, d);
          float swirl = 0.5 + 0.5 * sin(vWorldXZ.x * 0.22 + vWorldXZ.y * 0.18 + uTime * 1.6 + sin(vWorldXZ.y * 0.14 - uTime));
          float stripes = 0.5 + 0.5 * sin((vWorldXZ.x + vWorldXZ.y) * 1.35 - uTime * 4.2);
          float depthFade = smoothstep(0.0, 14.0, d);

          vec3 innerColor = vec3(0.42, 0.11, 0.78);
          vec3 deepColor = vec3(0.16, 0.04, 0.34);
          vec3 veilCol = mix(innerColor, deepColor, depthFade * 0.7 + swirl * 0.3);
          veilCol += vec3(0.28, 0.06, 0.38) * stripes * (1.0 - depthFade * 0.55) * 0.32;

          vec3 rimCol = mix(vec3(0.88, 0.32, 0.98), vec3(1.0, 0.96, 1.0), coreRim);
          vec3 col = mix(veilCol, rimCol, clamp(coreRim * 0.95 + softGlow * 0.48, 0.0, 1.0));

          float alpha = max(outside * (0.34 + depthFade * 0.22 + swirl * 0.08), max(coreRim * 0.95, softGlow * 0.48));
          gl_FragColor = vec4(col, clamp(alpha * uAlpha, 0.0, 0.96));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const stormGround = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), this.stormGroundMat);
    stormGround.rotation.x = -Math.PI / 2;
    stormGround.position.y = 0.045;
    stormGround.renderOrder = 2;
    this.stormGroup.add(stormGround);

    this.stormOuterMat = new THREE.MeshBasicMaterial({
      map: this.stormOuterTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.76,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.stormWallOuter = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9.8, 64, 1, true), this.stormOuterMat);
    this.stormWallOuter.position.y = 4.9;
    this.stormWallOuter.renderOrder = 3;
    this.stormGroup.add(this.stormWallOuter);

    this.stormInnerMat = new THREE.MeshBasicMaterial({
      map: this.stormInnerTex,
      color: '#f5d0fe',
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.stormWallInner = new THREE.Mesh(new THREE.CylinderGeometry(1.012, 1.012, 7.8, 64, 1, true), this.stormInnerMat);
    this.stormWallInner.position.y = 3.9;
    this.stormWallInner.renderOrder = 4;
    this.stormGroup.add(this.stormWallInner);

    const sparkCount = 112;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkAngles = new Float32Array(sparkCount);
    const sparkSeeds = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      sparkAngles[i] = (i / sparkCount) * Math.PI * 2 + ((i * 37) % 13) * 0.015;
      sparkSeeds[i] = ((i * 73) % 100) / 100;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    sparkGeo.setAttribute('aAngle', new THREE.BufferAttribute(sparkAngles, 1));
    sparkGeo.setAttribute('aSeed', new THREE.BufferAttribute(sparkSeeds, 1));
    this.stormSparksMat = new THREE.ShaderMaterial({
      uniforms: {
        uRadius: { value: 86 },
        uTime: { value: 0 },
        uAlpha: { value: 0 },
      },
      vertexShader: `
        attribute float aAngle;
        attribute float aSeed;
        uniform float uRadius;
        uniform float uTime;
        varying float vLife;
        varying float vSeed;
        void main() {
          float life = fract(aSeed + uTime * (0.28 + aSeed * 0.24));
          vLife = life;
          vSeed = aSeed;
          float ang = aAngle + uTime * (0.12 + aSeed * 0.08) + sin(uTime * 2.4 + aSeed * 19.0) * 0.04;
          float r = max(0.15, uRadius + sin(life * 6.28318 + aSeed * 11.0) * 0.45);
          vec3 p = vec3(cos(ang) * r, 0.35 + life * 7.4, sin(ang) * r);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float sz = (1.0 - abs(life - 0.35) * 1.15) * (95.0 + aSeed * 70.0) / max(4.0, -mv.z);
          gl_PointSize = clamp(sz, 2.5, 16.0);
        }
      `,
      fragmentShader: `
        uniform float uAlpha;
        varying float vLife;
        varying float vSeed;
        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float r = length(c);
          if (r > 0.5) discard;
          float glow = smoothstep(0.5, 0.05, r);
          float fade = sin(vLife * 3.14159);
          vec3 col = vSeed > 0.68 ? vec3(0.42, 0.92, 1.0) : mix(vec3(0.92, 0.48, 1.0), vec3(1.0, 0.95, 1.0), glow);
          gl_FragColor = vec4(col, glow * fade * 0.92 * uAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.stormSparks = new THREE.Points(sparkGeo, this.stormSparksMat);
    this.stormSparks.frustumCulled = false;
    this.stormSparks.renderOrder = 5;
    this.stormGroup.add(this.stormSparks);

    this.scene.add(this.stormGroup);

    // Upgraded textured aim reticle tinted by active attack slot + faint aim line
    const retGrp = new THREE.Group();
    const retMat = new THREE.MeshBasicMaterial({
      color: '#2563eb',
      map: this.attackTex.reticleTex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    this.aimReticleMats.push(retMat);
    const retPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15), retMat);
    retPlane.rotation.x = -Math.PI / 2;
    retGrp.add(retPlane);
    retGrp.position.y = 0.08;
    retGrp.visible = false;
    this.aimReticle = retGrp;
    this.scene.add(retGrp);

    this.aimLinePos = new Float32Array(6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(this.aimLinePos, 3));
    this.aimLineMat = new THREE.LineBasicMaterial({
      color: '#2563eb',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.aimLine = new THREE.Line(lineGeo, this.aimLineMat);
    this.aimLine.frustumCulled = false;
    this.aimLine.visible = false;
    this.scene.add(this.aimLine);

    // Lightweight pooled footstep / landing / dash dust puffs (zero runtime allocations)
    const dustGeo = new THREE.PlaneGeometry(0.95, 0.95);
    dustGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 40; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#e2e8f0',
        map: this.attackTex.softGlow,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(dustGeo, mat);
      mesh.userData.sharedGeo = i > 0;
      mesh.visible = false;
      this.scene.add(mesh);
      this.dustPool.push({ mesh, mat, vx: 0, vy: 0, vz: 0, age: -1, maxAge: 0.3, baseScale: 0.6 });
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private buildArenaEnvironment(mapId: ArenaMapDefinition['id']): void {
    const map = getMapById(mapId);
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.floorTex = makeFloorTexture(mapId, maxAniso);
    this.powerCubeTex = makePowerCubeTexture(maxAniso);
    this.crateTex = makeCrateTexture(maxAniso);
    this.goldenCrateTex = makeGoldenCrateTexture(maxAniso);
    this.inkBombCrateTex = makeInkBombCrateTexture(maxAniso);
    this.speedPadTex = makeSpeedPadTexture(maxAniso);
    this.extraTextures.push(
      this.powerCubeTex,
      this.crateTex,
      this.goldenCrateTex,
      this.inkBombCrateTex,
      this.speedPadTex
    );

    const outerDeskTex = makeOuterDeskTexture(mapId, maxAniso);
    const bookPagesTex = makeBookPagesTexture(maxAniso);
    this.extraTextures.push(outerDeskTex, bookPagesTex);

    const isDark = this.visualSettings.theme === 'dark';
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(560, 560),
      new THREE.MeshStandardMaterial({
        map: outerDeskTex,
        color: isDark
          ? '#334155'
          : mapId === 'biurko'
            ? '#b88352'
            : mapId === 'dojo'
              ? '#1e293b'
              : mapId === 'boisko'
                ? '#166534'
                : mapId === 'laboratorium'
                  ? '#155e75'
                  : '#d5deea',
        roughness: 0.86,
      })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.32;
    const allowShadows = !this.isSoftwareGl && this.visualSettings.graphicsQuality !== 'low';
    outerGround.receiveShadow = allowShadows;
    this.outerGroundMesh = outerGround;
    this.scene.add(outerGround);

    const floorRoughness =
      mapId === 'boisko'
        ? 0.52
        : mapId === 'laboratorium'
          ? 0.46
          : mapId === 'dojo'
            ? 0.62
            : 0.72;
    const floorMetalness =
      mapId === 'laboratorium' ? 0.14 : mapId === 'boisko' ? 0.08 : mapId === 'dojo' ? 0.06 : 0.02;
    const arenaFloor = new THREE.Mesh(
      new THREE.BoxGeometry(ARENA_HALF_W * 2, 0.34, ARENA_HALF_D * 2),
      new THREE.MeshStandardMaterial({ map: this.floorTex, roughness: floorRoughness, metalness: floorMetalness })
    );
    arenaFloor.position.y = -0.17;
    arenaFloor.receiveShadow = allowShadows;
    this.arenaFloorMesh = arenaFloor;
    this.scene.add(arenaFloor);

    // Subtle stacked-page / hardwood desk apron rim beneath the arena edge for crisp elevation depth
    const apronMat = new THREE.MeshStandardMaterial({
      ...(mapId === 'zeszyt' ? { map: bookPagesTex } : {}),
      color:
        mapId === 'zeszyt'
          ? '#e2e8f0'
          : mapId === 'biurko'
            ? '#78350f'
            : mapId === 'boisko'
              ? '#14532d'
              : mapId === 'laboratorium'
                ? '#0e7490'
                : '#0f172a',
      roughness: 0.72,
    });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(ARENA_HALF_W * 2 + 1.1, 0.24, ARENA_HALF_D * 2 + 1.1), apronMat);
    apron.position.y = -0.22;
    apron.castShadow = allowShadows;
    apron.receiveShadow = allowShadows;
    this.scene.add(apron);

    // Crisp recessed glowing perimeter accent rail framing EVERY map board
    const edgeGlowColor =
      mapId === 'dojo'
        ? '#f59e0b'
        : mapId === 'boisko'
          ? '#4ade80'
          : mapId === 'laboratorium'
            ? '#22d3ee'
            : mapId === 'biurko'
              ? '#fbbf24'
              : '#3b82f6';
    const edgeRailMat = new THREE.MeshBasicMaterial({
      color: edgeGlowColor,
      transparent: true,
      opacity: mapId === 'laboratorium' ? 0.85 : 0.62,
      depthWrite: false,
    });
    const railNSGeo = new THREE.BoxGeometry(ARENA_HALF_W * 2 + 1.5, 0.08, 0.28);
    const railEWGeo = new THREE.BoxGeometry(0.28, 0.08, ARENA_HALF_D * 2 + 1.5);
    const railN = new THREE.Mesh(railNSGeo, edgeRailMat);
    railN.position.set(0, -0.02, -ARENA_HALF_D - 0.64);
    const railS = new THREE.Mesh(railNSGeo, edgeRailMat);
    railS.userData.sharedGeo = true;
    railS.userData.sharedMat = true;
    railS.position.set(0, -0.02, ARENA_HALF_D + 0.64);
    const railE = new THREE.Mesh(railEWGeo, edgeRailMat);
    railE.userData.sharedMat = true;
    railE.position.set(ARENA_HALF_W + 0.64, -0.02, 0);
    const railW = new THREE.Mesh(railEWGeo, edgeRailMat);
    railW.userData.sharedGeo = true;
    railW.userData.sharedMat = true;
    railW.position.set(-ARENA_HALF_W - 0.64, -0.02, 0);
    this.scene.add(railN, railS, railE, railW);

    // Crafted metallic corner brackets framing all 4 edges of the diorama board
    const bracketMat = new THREE.MeshStandardMaterial({
      color:
        mapId === 'dojo'
          ? '#f59e0b'
          : mapId === 'boisko'
            ? '#facc15'
            : mapId === 'laboratorium'
              ? '#06b6d4'
              : '#d97706',
      metalness: 0.74,
      roughness: 0.24,
      emissive: mapId === 'laboratorium' ? '#0891b2' : '#92400e',
      emissiveIntensity: mapId === 'laboratorium' ? 0.34 : 0.14,
    });
    const brkCapGeo = new THREE.BoxGeometry(2.15, 0.38, 2.15);
    const brkGemGeo = new THREE.OctahedronGeometry(0.46, 0);
    const brkGemMat = new THREE.MeshStandardMaterial({
      color: edgeGlowColor,
      emissive: edgeGlowColor,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.35,
    });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = new THREE.Mesh(brkCapGeo, bracketMat);
        corner.userData.sharedGeo = !(sx === -1 && sz === -1);
        corner.userData.sharedMat = !(sx === -1 && sz === -1);
        corner.position.set(sx * (ARENA_HALF_W + 0.45), -0.02, sz * (ARENA_HALF_D + 0.45));
        corner.castShadow = allowShadows;
        const gem = new THREE.Mesh(brkGemGeo, brkGemMat);
        gem.userData.sharedGeo = !(sx === -1 && sz === -1);
        gem.userData.sharedMat = !(sx === -1 && sz === -1);
        gem.position.set(0, 0.46, 0);
        gem.scale.set(1, 0.85, 1);
        corner.add(gem);
        this.animatedLandmarks.push({
          obj: gem,
          kind: 'spin',
          baseX: 0,
          baseY: 0.46,
          baseZ: 0,
          phase: (sx + sz) * 0.8,
          speed: 1.6,
          amp: 0.08,
        });
        this.scene.add(corner);
      }
    }

    // Grounded soft ambient-occlusion shadow border beneath the elevated arena board
    const aoStripMat = new THREE.MeshBasicMaterial({
      color: '#0f172a',
      transparent: true,
      opacity: mapId === 'dojo' ? 0.38 : 0.24,
      depthWrite: false,
    });
    const aoW = ARENA_HALF_W * 2 + 4.4;
    const aoNSGeo = new THREE.PlaneGeometry(aoW, 2.2);
    aoNSGeo.rotateX(-Math.PI / 2);
    const aoEWGeo = new THREE.PlaneGeometry(2.2, ARENA_HALF_D * 2 + 0.2);
    aoEWGeo.rotateX(-Math.PI / 2);
    const aoN = new THREE.Mesh(aoNSGeo, aoStripMat);
    aoN.position.set(0, -0.305, -ARENA_HALF_D - 1.15);
    const aoS = new THREE.Mesh(aoNSGeo, aoStripMat);
    aoS.userData.sharedGeo = true;
    aoS.userData.sharedMat = true;
    aoS.position.set(0, -0.305, ARENA_HALF_D + 1.15);
    const aoE = new THREE.Mesh(aoEWGeo, aoStripMat);
    aoE.userData.sharedMat = true;
    aoE.position.set(ARENA_HALF_W + 1.15, -0.305, 0);
    const aoWest = new THREE.Mesh(aoEWGeo, aoStripMat);
    aoWest.userData.sharedGeo = true;
    aoWest.userData.sharedMat = true;
    aoWest.position.set(-ARENA_HALF_W - 1.15, -0.305, 0);
    this.scene.add(aoN, aoS, aoE, aoWest);

    // Painted multi-ring school center plaza emblem + compass ticks for instant arena orientation
    const plazaCol =
      mapId === 'biurko'
        ? '#fef08a'
        : mapId === 'dojo'
          ? '#0284c7'
          : mapId === 'boisko'
            ? '#16a34a'
            : mapId === 'laboratorium'
              ? '#06b6d4'
              : '#2563eb';
    const plazaAccent =
      mapId === 'biurko'
        ? '#f59e0b'
        : mapId === 'dojo'
          ? '#f59e0b'
          : mapId === 'boisko'
            ? '#ea580c'
            : mapId === 'laboratorium'
              ? '#facc15'
              : '#ef4444';
    const plazaDisc = new THREE.Mesh(
      new THREE.CircleGeometry(6.2, 48),
      new THREE.MeshBasicMaterial({
        color: plazaCol,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    plazaDisc.rotation.x = -Math.PI / 2;
    plazaDisc.position.y = 0.012;
    const plazaRing = new THREE.Mesh(
      new THREE.RingGeometry(6.0, 6.75, 48),
      new THREE.MeshBasicMaterial({
        color: plazaCol,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.y = 0.016;
    const plazaInner = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 2.95, 36),
      new THREE.MeshBasicMaterial({
        color: plazaAccent,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    plazaInner.rotation.x = -Math.PI / 2;
    plazaInner.position.y = 0.018;
    this.animatedLandmarks.push({ obj: plazaInner, kind: 'pulse', baseX: 0, baseY: 0.018, baseZ: 0, phase: 0, speed: 2.2, amp: 0.045 });
    const plazaOuterRing = new THREE.Mesh(
      new THREE.RingGeometry(8.9, 9.25, 56),
      new THREE.MeshBasicMaterial({
        color: plazaAccent,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    plazaOuterRing.rotation.x = -Math.PI / 2;
    plazaOuterRing.position.y = 0.015;
    this.animatedLandmarks.push({ obj: plazaOuterRing, kind: 'pulse', baseX: 0, baseY: 0.015, baseZ: 0, phase: Math.PI, speed: 1.6, amp: 0.03 });
    const tickMat = new THREE.MeshBasicMaterial({
      color: plazaCol,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const tickGeo = new THREE.PlaneGeometry(0.5, 2.9);
    tickGeo.rotateX(-Math.PI / 2);
    for (let t = 0; t < 8; t++) {
      const a = (t / 8) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.userData.sharedGeo = t > 0;
      tick.userData.sharedMat = t > 0;
      tick.scale.set(t % 2 === 0 ? 1 : 0.72, 1, t % 2 === 0 ? 1 : 0.6);
      tick.position.set(Math.sin(a) * 8.4, 0.017, Math.cos(a) * 8.4);
      tick.rotation.y = a;
      this.scene.add(tick);
    }
    this.scene.add(plazaDisc, plazaRing, plazaInner, plazaOuterRing);

    // Subtle crisp inner arena boundary stripe just inside the rails
    const lineMat = new THREE.MeshBasicMaterial({
      color:
        mapId === 'biurko'
          ? '#fef3c7'
          : mapId === 'dojo'
            ? '#0284c7'
            : mapId === 'boisko'
              ? '#16a34a'
              : mapId === 'laboratorium'
                ? '#0891b2'
                : '#e11d48',
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const stripeNSGeo = new THREE.PlaneGeometry(ARENA_HALF_W * 2 - 2.6, 0.28);
    stripeNSGeo.rotateX(-Math.PI / 2);
    const stripeEWGeo = new THREE.PlaneGeometry(0.28, ARENA_HALF_D * 2 - 2.6);
    stripeEWGeo.rotateX(-Math.PI / 2);
    const sN = new THREE.Mesh(stripeNSGeo, lineMat);
    sN.position.set(0, 0.015, -ARENA_HALF_D + 1.3);
    const sS = new THREE.Mesh(stripeNSGeo, lineMat);
    sS.userData.sharedGeo = true;
    sS.userData.sharedMat = true;
    sS.position.set(0, 0.015, ARENA_HALF_D - 1.3);
    const sW = new THREE.Mesh(stripeEWGeo, lineMat);
    sW.userData.sharedMat = true;
    sW.position.set(-ARENA_HALF_W + 1.3, 0.015, 0);
    const sE = new THREE.Mesh(stripeEWGeo, lineMat);
    sE.userData.sharedGeo = true;
    sE.userData.sharedMat = true;
    sE.position.set(ARENA_HALF_W - 1.3, 0.015, 0);
    this.scene.add(sN, sS, sW, sE);

    // Double-beveled layered perimeter rails + 4 sturdy corner bumper posts
    const railBaseMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.62 });
    const borderMat = new THREE.MeshStandardMaterial({ color: map.accent3D, roughness: 0.36, metalness: 0.14 });
    const railCapMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.25 });
    const addLayeredRail = (w: number, d: number, x: number, z: number) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.24, d + 0.26), railBaseMat);
      base.position.set(x, 0.1, z);
      base.receiveShadow = allowShadows;
      const mid = new THREE.Mesh(new THREE.BoxGeometry(w, 0.56, d), borderMat);
      mid.position.set(x, 0.36, z);
      mid.castShadow = allowShadows;
      mid.receiveShadow = allowShadows;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.09, d - 0.16), railCapMat);
      cap.position.set(x, 0.68, z);
      cap.castShadow = allowShadows;
      cap.receiveShadow = allowShadows;
      this.scene.add(base, mid, cap);
    };
    addLayeredRail(ARENA_HALF_W * 2 + 0.9, 0.52, 0, -ARENA_HALF_D - 0.28);
    addLayeredRail(ARENA_HALF_W * 2 + 0.9, 0.52, 0, ARENA_HALF_D + 0.28);
    addLayeredRail(0.52, ARENA_HALF_D * 2 + 0.9, -ARENA_HALF_W - 0.28, 0);
    addLayeredRail(0.52, ARENA_HALF_D * 2 + 0.9, ARENA_HALF_W + 0.28, 0);

    const postGeo = new THREE.BoxGeometry(1.15, 0.95, 1.15);
    const postCapGeo = new THREE.BoxGeometry(0.82, 0.2, 0.82);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, railBaseMat);
        post.position.set(sx * (ARENA_HALF_W + 0.35), 0.44, sz * (ARENA_HALF_D + 0.35));
        post.castShadow = allowShadows;
        post.receiveShadow = allowShadows;
        const pCap = new THREE.Mesh(postCapGeo, borderMat);
        pCap.position.set(sx * (ARENA_HALF_W + 0.35), 0.98, sz * (ARENA_HALF_D + 0.35));
        pCap.castShadow = allowShadows;
        pCap.receiveShadow = allowShadows;
        this.scene.add(post, pCap);
      }
    }

    // Rich themed outer-desk perimeter props on all 4 sides (shared geometries/materials for 60fps!)
    const propColors = ['#ef4444', '#2563eb', '#facc15', '#10b981', '#a855f7', '#f97316'];
    const woodTipGeo = new THREE.ConeGeometry(0.46, 1.4, 6);
    const leadTipGeo = new THREE.ConeGeometry(0.16, 0.48, 6);
    const barrelGeo = new THREE.CylinderGeometry(0.46, 0.46, 9.2, 6);
    const ferruleGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.65, 10);
    const eraserTipGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.78, 10);
    const woodMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.68 });
    const leadMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.35 });
    const ferruleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.82, roughness: 0.2 });
    const pinkEraserMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.74 });
    const propBarrelMats = propColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42 }));

    const addDecorPencil = (x: number, z: number, rotY: number, colorIdx: number, scale = 1) => {
      const grp = new THREE.Group();
      const barrel = new THREE.Mesh(barrelGeo, propBarrelMats[colorIdx % propBarrelMats.length]);
      barrel.rotation.z = Math.PI / 2;
      barrel.castShadow = allowShadows;
      barrel.receiveShadow = allowShadows;
      const wood = new THREE.Mesh(woodTipGeo, woodMat);
      wood.rotation.z = -Math.PI / 2;
      wood.position.x = 5.3;
      const lead = new THREE.Mesh(leadTipGeo, leadMat);
      lead.rotation.z = -Math.PI / 2;
      lead.position.x = 5.82;
      const ferrule = new THREE.Mesh(ferruleGeo, ferruleMat);
      ferrule.rotation.z = Math.PI / 2;
      ferrule.position.x = -4.92;
      const tip = new THREE.Mesh(eraserTipGeo, pinkEraserMat);
      tip.rotation.z = Math.PI / 2;
      tip.position.x = -5.62;
      grp.add(barrel, wood, lead, ferrule, tip);
      grp.scale.setScalar(scale);
      grp.rotation.y = rotY;
      grp.position.set(x, -0.3 + 0.46 * scale, z);
      this.scene.add(grp);
    };

    if (mapId === 'dojo') {
      const pillarGeo = new THREE.CylinderGeometry(0.75, 0.92, 7.6, 10);
      const collarGeo = new THREE.CylinderGeometry(1.05, 1.05, 0.45, 10);
      const capGeo = new THREE.BoxGeometry(2.5, 0.55, 2.5);
      const lanternGeo = new THREE.SphereGeometry(0.68, 10, 8);
      const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 });
      const blueMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.65, roughness: 0.25 });
      const lanternMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.65, roughness: 0.35 });
      const addDojoPillar = (px: number, pz: number, i: number) => {
        const g = new THREE.Group();
        const p = new THREE.Mesh(pillarGeo, i % 2 === 0 ? redMat : blueMat);
        p.position.y = 3.8;
        p.castShadow = allowShadows;
        p.receiveShadow = allowShadows;
        const c1 = new THREE.Mesh(collarGeo, goldMat);
        c1.position.y = 0.5;
        const c2 = new THREE.Mesh(collarGeo, goldMat);
        c2.position.y = 6.9;
        const cap = new THREE.Mesh(capGeo, railBaseMat);
        cap.position.y = 7.75;
        cap.castShadow = allowShadows;
        cap.receiveShadow = allowShadows;
        const lantern = new THREE.Mesh(lanternGeo, lanternMat);
        lantern.position.y = 8.6;
        g.add(p, c1, c2, cap, lantern);
        g.position.set(px, -0.32, pz);
        this.scene.add(g);
      };
      for (let i = 0; i < 19; i++) {
        addDojoPillar(-63 + i * 7, i % 2 === 0 ? -ARENA_HALF_D - 5.2 : -ARENA_HALF_D - 7.4, i);
      }
      for (let i = 0; i < 9; i++) {
        const pz = -36 + i * 9;
        addDojoPillar(-ARENA_HALF_W - 6.2, pz, i);
        addDojoPillar(ARENA_HALF_W + 6.2, pz, i + 1);
      }
      for (let i = 0; i < 13; i++) {
        addDojoPillar(-54 + i * 9, ARENA_HALF_D + 7.2, i + 2);
      }
      // Iconic vermilion torii gate lintels framing north & south center pillars
      const topBeamGeo = new THREE.BoxGeometry(19.5, 0.9, 1.8);
      const topCapGeo = new THREE.BoxGeometry(21.2, 0.42, 2.2);
      const lowerBeamGeo = new THREE.BoxGeometry(16.2, 0.62, 1.05);
      const plaqueGeo = new THREE.BoxGeometry(2.1, 2.0, 0.55);
      for (const tz of [-ARENA_HALF_D - 7.4, ARENA_HALF_D + 7.2]) {
        const gate = new THREE.Group();
        const tb = new THREE.Mesh(topBeamGeo, redMat);
        tb.position.y = 8.5;
        tb.castShadow = allowShadows;
        const tc = new THREE.Mesh(topCapGeo, railBaseMat);
        tc.position.y = 9.08;
        tc.castShadow = allowShadows;
        const lb = new THREE.Mesh(lowerBeamGeo, redMat);
        lb.position.y = 6.2;
        const pq = new THREE.Mesh(plaqueGeo, goldMat);
        pq.position.y = 7.35;
        gate.add(tb, tc, lb, pq);
        gate.position.set(0, -0.32, tz);
        this.scene.add(gate);
      }
      // Corner stylized sakura bonsai trees & stone garden lanterns framing the dojo courtyard
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.85 });
      const blossomMatA = new THREE.MeshStandardMaterial({ color: '#f9a8d4', roughness: 0.62 });
      const blossomMatB = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.62 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.78 });
      const sakuraCoords: Array<[number, number, number]> = [
        [-ARENA_HALF_W - 14.5, -ARENA_HALF_D - 11.5, 1.15],
        [ARENA_HALF_W + 14.5, -ARENA_HALF_D - 11.5, 1.1],
        [-ARENA_HALF_W - 14.5, ARENA_HALF_D + 11.5, 1.05],
        [ARENA_HALF_W + 14.5, ARENA_HALF_D + 11.5, 1.2],
      ];
      const canopyGeo = new THREE.DodecahedronGeometry(2.7, 1);
      const trunkGeo = new THREE.CylinderGeometry(0.48, 0.82, 6.2, 8);
      sakuraCoords.forEach(([tx, tz, sc], ti) => {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 3.1;
        trunk.rotation.z = ti % 2 === 0 ? 0.14 : -0.14;
        trunk.castShadow = allowShadows;
        tree.add(trunk);
        const puffs: Array<[number, number, number, number]> = [
          [0, 6.6, 0, 1.25],
          [-2.0, 5.9, 1.0, 0.92],
          [2.1, 6.1, -0.9, 0.95],
          [0.4, 7.6, 0.5, 0.85],
        ];
        puffs.forEach(([px, py, pz, ps], pi) => {
          const puff = new THREE.Mesh(canopyGeo, pi % 2 === 0 ? blossomMatA : blossomMatB);
          puff.position.set(px, py, pz);
          puff.scale.set(ps * 1.15, ps * 0.72, ps * 1.1);
          puff.castShadow = allowShadows;
          puff.receiveShadow = allowShadows;
          tree.add(puff);
        });
        tree.position.set(tx, -0.32, tz);
        tree.scale.setScalar(sc);
        this.scene.add(tree);

        // Nearby stone lantern (toro)
        const toro = new THREE.Group();
        const tBase = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.65, 2.0), stoneMat);
        tBase.position.y = 0.32;
        const tShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 2.2, 8), stoneMat);
        tShaft.position.y = 1.6;
        const tGlow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), lanternMat);
        tGlow.position.y = 3.0;
        const tRoof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.95, 4), railBaseMat);
        tRoof.position.y = 3.85;
        tRoof.rotation.y = Math.PI / 4;
        toro.add(tBase, tShaft, tGlow, tRoof);
        toro.position.set(tx + (tx < 0 ? 5.2 : -5.2), -0.32, tz + (tz < 0 ? 4.4 : -4.4));
        this.scene.add(toro);
      });
      // Dojo perimeter stepping stones & glowing banner lanterns
      const stepStoneGeo = new THREE.CylinderGeometry(1.75, 1.95, 0.24, 9);
      for (let i = 0; i < 6; i++) {
        const sx = -45 + i * 18;
        for (const sz of [-ARENA_HALF_D - 10.6, ARENA_HALF_D + 10.6]) {
          const st = new THREE.Mesh(stepStoneGeo, stoneMat);
          st.position.set(sx + (i % 2 === 0 ? 1.2 : -1.2), -0.22, sz);
          st.scale.set(1.25, 1, 0.86);
          st.receiveShadow = allowShadows;
          this.scene.add(st);
        }
      }
      const festoonCordMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
      const festoonBulbGeo = new THREE.SphereGeometry(0.46, 10, 8);
      for (const fz of [-ARENA_HALF_D - 7.4, ARENA_HALF_D + 7.2]) {
        for (const side of [-1, 1]) {
          const cord = new THREE.Mesh(new THREE.BoxGeometry(28, 0.08, 0.08), festoonCordMat);
          cord.position.set(side * 23, 7.6, fz);
          this.scene.add(cord);
          for (let b = 0; b < 5; b++) {
            const bulb = new THREE.Mesh(festoonBulbGeo, lanternMat);
            bulb.position.set(side * (12 + b * 5.6), 7.2 - Math.sin((b / 4) * Math.PI) * 0.65, fz);
            this.scene.add(bulb);
          }
        }
      }
    } else if (mapId === 'boisko') {
      // Dedicated school gym / basketball court perimeter props
      const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.62, roughness: 0.34 });
      const boardMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.22, metalness: 0.06 });
      const rimMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.32, metalness: 0.35 });
      const netMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', wireframe: true, transparent: true, opacity: 0.82 });
      const bballMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.56 });
      const seamMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 });
      const woodBenchMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.58 });
      const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.45 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
      const courtTrimMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.5 });

      // Giant east & west basketball hoops facing into the court
      for (const side of [-1, 1]) {
        const hoop = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 5.2), poleMat);
        base.position.set(side * 4.2, 0.7, 0);
        base.castShadow = allowShadows;
        base.receiveShadow = allowShadows;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 13.8, 10), poleMat);
        mast.position.set(side * 4.2, 7.2, 0);
        mast.castShadow = allowShadows;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.52, 0.52), poleMat);
        arm.position.set(side * 1.9, 12.2, 0);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.6, 7.4), boardMat);
        board.position.set(-side * 0.4, 12.4, 0);
        board.castShadow = allowShadows;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.9, 7.7), rimMat);
        frame.position.set(-side * 0.48, 12.4, 0);
        const targetSq = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.65, 2.2), rimMat);
        targetSq.position.set(-side * 0.34, 11.4, 0);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.14, 8, 18), rimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(-side * 1.72, 10.6, 0);
        const net = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 0.62, 1.95, 10, 2, true), netMat);
        net.position.set(-side * 1.72, 9.6, 0);
        hoop.add(base, mast, arm, frame, board, targetSq, rim, net);
        hoop.position.set(side * (ARENA_HALF_W + 6.4), -0.32, 0);
        this.scene.add(hoop);
      }

      // Wooden spectator bleachers / benches along north & south edges
      for (const bz of [-ARENA_HALF_D - 8.6, ARENA_HALF_D + 8.6]) {
        const dir = bz < 0 ? -1 : 1;
        for (const bx of [-34, 0, 34]) {
          const stand = new THREE.Group();
          for (let tier = 0; tier < 3; tier++) {
            const plank = new THREE.Mesh(new THREE.BoxGeometry(21, 0.55, 2.2), woodBenchMat);
            plank.position.set(0, 0.9 + tier * 1.45, dir * tier * 2.25);
            plank.castShadow = allowShadows;
            plank.receiveShadow = allowShadows;
            stand.add(plank);
          }
          for (const lx of [-8.8, 0, 8.8]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.9, 6.2), poleMat);
            leg.position.set(lx, 1.7, dir * 2.2);
            leg.castShadow = allowShadows;
            stand.add(leg);
          }
          stand.position.set(bx, -0.32, bz);
          this.scene.add(stand);
        }
      }

      // Scattered giant basketballs with dark seams
      const ballGeo = new THREE.SphereGeometry(2.15, 18, 14);
      const seamGeo = new THREE.TorusGeometry(2.17, 0.08, 6, 22);
      const ballCoords: Array<[number, number, number]> = [
        [-ARENA_HALF_W - 11.2, -16.5, 0.4],
        [-ARENA_HALF_W - 9.8, 18.2, 1.1],
        [ARENA_HALF_W + 10.6, -19.0, 0.8],
        [ARENA_HALF_W + 12.0, 15.8, -0.6],
        [-48, -ARENA_HALF_D - 11.8, 0.2],
        [52, ARENA_HALF_D + 12.0, 1.5],
      ];
      ballCoords.forEach(([x, z, rot]) => {
        const bg = new THREE.Group();
        const ball = new THREE.Mesh(ballGeo, bballMat);
        ball.castShadow = allowShadows;
        ball.receiveShadow = allowShadows;
        const s1 = new THREE.Mesh(seamGeo, seamMat);
        const s2 = new THREE.Mesh(seamGeo, seamMat);
        s2.rotation.y = Math.PI / 2;
        bg.add(ball, s1, s2);
        bg.position.set(x, 1.83, z);
        bg.rotation.y = rot;
        this.scene.add(bg);
      });

      // Corner orange & white safety cones + court apron marker bands
      const coneBaseGeo = new THREE.BoxGeometry(2.2, 0.28, 2.2);
      const coneBodyGeo = new THREE.ConeGeometry(0.92, 2.8, 10);
      const coneBandGeo = new THREE.CylinderGeometry(0.45, 0.62, 0.56, 10);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          for (let ci = 0; ci < 2; ci++) {
            const cGrp = new THREE.Group();
            const cb = new THREE.Mesh(coneBaseGeo, coneMat);
            cb.position.y = 0.14;
            const body = new THREE.Mesh(coneBodyGeo, coneMat);
            body.position.y = 1.65;
            body.castShadow = allowShadows;
            const band = new THREE.Mesh(coneBandGeo, stripeMat);
            band.position.y = 1.8;
            cGrp.add(cb, body, band);
            cGrp.position.set(
              sx * (ARENA_HALF_W + 6.4 + ci * 4.4),
              -0.32,
              sz * (ARENA_HALF_D + 5.6 + (ci === 1 ? 2.4 : 0))
            );
            this.scene.add(cGrp);
          }
          const cornerBand = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.06, 1.2), courtTrimMat);
          cornerBand.position.set(sx * (ARENA_HALF_W + 2.8), -0.27, sz * (ARENA_HALF_D + 2.8));
          cornerBand.rotation.y = sx * sz * (Math.PI / 4);
          this.scene.add(cornerBand);
        }
      }
      // Subtle stadium light masts framing the northern edge
      for (const lx of [-56, 56]) {
        const lMast = new THREE.Group();
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 16, 8), poleMat);
        post.position.y = 8;
        post.castShadow = allowShadows;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.5, 1.1), poleMat);
        bar.position.y = 15.8;
        const glow = new THREE.Mesh(
          new THREE.BoxGeometry(5.8, 0.85, 0.35),
          new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.72, roughness: 0.2 })
        );
        glow.position.set(0, 15.8, 0.6);
        lMast.add(post, bar, glow);
        lMast.position.set(lx, -0.32, -ARENA_HALF_D - 15.5);
        this.scene.add(lMast);
      }
    } else if (mapId === 'laboratorium') {
      // Dedicated chemistry lab perimeter: glowing flasks, beakers, test-tube racks & hazard trim
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#e0f2fe',
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        metalness: 0.14,
      });
      const darkSlateMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.45 });
      const hazardMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 });
      const labMetalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8, roughness: 0.22 });
      const liquidColors = ['#06b6d4', '#22c55e', '#a855f7', '#38bdf8', '#f59e0b'];
      const liquidMats = liquidColors.map(
        (c) =>
          new THREE.MeshStandardMaterial({
            color: c,
            emissive: c,
            emissiveIntensity: 0.58,
            roughness: 0.18,
            transparent: true,
            opacity: 0.86,
          })
      );

      const addErlenmeyer = (x: number, z: number, colorIdx: number, scale = 1) => {
        const g = new THREE.Group();
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.6, 16), darkSlateMat);
        pad.position.y = 0.3;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.85, 4.8, 16), glassMat);
        body.position.y = 3.0;
        body.castShadow = allowShadows;
        const liq = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.62, 2.65, 16), liquidMats[colorIdx % liquidMats.length]);
        liq.position.y = 1.95;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 2.5, 14), glassMat);
        neck.position.y = 6.5;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.18, 8, 16), glassMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 7.7;
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), liquidMats[colorIdx % liquidMats.length]);
        b1.position.set(0.35, 5.2, 0.2);
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), liquidMats[colorIdx % liquidMats.length]);
        b2.position.set(-0.28, 6.2, -0.18);
        g.add(pad, body, liq, neck, rim, b1, b2);
        g.scale.setScalar(scale);
        g.position.set(x, -0.32, z);
        this.scene.add(g);
      };

      const addTubeRack = (x: number, z: number, rotY: number) => {
        const rack = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.7, 2.8), darkSlateMat);
        base.position.y = 0.35;
        base.castShadow = allowShadows;
        const top = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.45, 2.4), labMetalMat);
        top.position.y = 3.9;
        for (const sx of [-4.8, 4.8]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.8, 2.2), labMetalMat);
          leg.position.set(sx, 2.0, 0);
          rack.add(leg);
        }
        for (let i = 0; i < 5; i++) {
          const tx = -3.4 + i * 1.7;
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 6.4, 10), glassMat);
          tube.position.set(tx, 3.9, 0);
          const fill = new THREE.Mesh(
            new THREE.CylinderGeometry(0.44, 0.44, 2.4 + (i % 3) * 1.1, 10),
            liquidMats[i % liquidMats.length]
          );
          fill.position.set(tx, 1.9 + (i % 3) * 0.55, 0);
          rack.add(tube, fill);
        }
        rack.add(base, top);
        rack.rotation.y = rotY;
        rack.position.set(x, -0.32, z);
        this.scene.add(rack);
      };

      // North edge lab bench silhouettes
      addErlenmeyer(-46, -ARENA_HALF_D - 9.4, 0, 1.25);
      addErlenmeyer(-22, -ARENA_HALF_D - 10.6, 1, 1.05);
      addErlenmeyer(22, -ARENA_HALF_D - 10.6, 2, 1.12);
      addErlenmeyer(48, -ARENA_HALF_D - 9.4, 3, 1.28);
      addTubeRack(0, -ARENA_HALF_D - 9.2, 0);

      // East & West side racks & flasks
      for (const side of [-1, 1]) {
        addTubeRack(side * (ARENA_HALF_W + 9.2), 0, Math.PI / 2);
        addErlenmeyer(side * (ARENA_HALF_W + 10.2), -20, side < 0 ? 1 : 3, 1.08);
        addErlenmeyer(side * (ARENA_HALF_W + 10.2), 20, side < 0 ? 2 : 4, 1.15);
      }

      // South edge scattered low flasks so they frame cleanly without blocking camera
      addErlenmeyer(-44, ARENA_HALF_D + 9.5, 3, 0.92);
      addErlenmeyer(44, ARENA_HALF_D + 9.5, 0, 0.92);

      // Four glowing energy-coil corner pylons & amber/slate hazard corner strips
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pylon = new THREE.Group();
          const pBase = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 1.2, 8), darkSlateMat);
          pBase.position.y = 0.6;
          pBase.castShadow = allowShadows;
          const pCore = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 7.6, 12), liquidMats[(sx > 0 ? 0 : 1) + (sz > 0 ? 2 : 0)]);
          pCore.position.y = 4.6;
          const pRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.22, 8, 16), labMetalMat);
          pRing1.rotation.x = Math.PI / 2;
          pRing1.position.y = 3.2;
          const pRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.22, 8, 16), labMetalMat);
          pRing2.rotation.x = Math.PI / 2;
          pRing2.position.y = 6.2;
          const pCap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.35, 8), darkSlateMat);
          pCap.position.y = 8.9;
          pylon.add(pBase, pCore, pRing1, pRing2, pCap);
          pylon.position.set(sx * (ARENA_HALF_W + 7.2), -0.32, sz * (ARENA_HALF_D + 7.2));
          this.scene.add(pylon);

          for (let h = 0; h < 3; h++) {
            const strip = new THREE.Mesh(
              new THREE.BoxGeometry(2.4, 0.08, 1.1),
              h % 2 === 0 ? hazardMat : darkSlateMat
            );
            strip.position.set(
              sx * (ARENA_HALF_W + 2.2 + (h - 1) * 1.4),
              -0.27,
              sz * (ARENA_HALF_D + 2.2 - (h - 1) * 1.4)
            );
            strip.rotation.y = sx * sz * (Math.PI / 4);
            this.scene.add(strip);
          }
        }
      }
    } else {
      // North edge full pencils
      for (let i = 0; i < 19; i++) {
        addDecorPencil(-63 + i * 7, i % 2 === 0 ? -ARENA_HALF_D - 5.2 : -ARENA_HALF_D - 7.8, (i - 9) * 0.14, i, i % 3 === 0 ? 1.18 : 0.96);
      }
      // East & West pencils + giant sticky notes + decorative book stacks
      const noteColors = ['#fef08a', '#fbcfe8', '#bae6fd', '#bbf7d0'];
      const noteGeo = new THREE.BoxGeometry(5.6, 0.22, 5.6);
      const noteMats = noteColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 }));
      for (let i = 0; i < 8; i++) {
        const pz = -35 + i * 10;
        addDecorPencil(-ARENA_HALF_W - 6.2 - (i % 2) * 2.2, pz, Math.PI / 2 + (i - 4) * 0.12, i + 1, 1.05);
        addDecorPencil(ARENA_HALF_W + 6.2 + (i % 2) * 2.2, pz, -Math.PI / 2 - (i - 3) * 0.12, i + 3, 1.05);
        if (i % 2 === 0) {
          const noteL = new THREE.Mesh(noteGeo, noteMats[i % noteMats.length]);
          noteL.position.set(-ARENA_HALF_W - 12.5, -0.2, pz + 3.2);
          noteL.rotation.y = 0.24 - (i % 3) * 0.18;
          noteL.receiveShadow = allowShadows;
          const noteR = new THREE.Mesh(noteGeo, noteMats[(i + 2) % noteMats.length]);
          noteR.position.set(ARENA_HALF_W + 12.5, -0.2, pz - 2.6);
          noteR.rotation.y = -0.2 + (i % 3) * 0.16;
          noteR.receiveShadow = allowShadows;
          this.scene.add(noteL, noteR);
        }
      }
      // South edge scattered pencils & oversized sticky notes
      for (let i = 0; i < 11; i++) {
        addDecorPencil(-55 + i * 11, ARENA_HALF_D + 6.4 + (i % 2) * 2.2, (i % 2 === 0 ? 0.16 : -0.18), i + 2, 0.92);
      }
      // Giant corner notebook stacks on the outer desk
      const stackGeo = new THREE.BoxGeometry(10.5, 1.8, 7.6);
      const stackCoords: Array<[number, number, number]> = [
        [-ARENA_HALF_W - 12, -ARENA_HALF_D - 10, 0.28],
        [ARENA_HALF_W + 12, -ARENA_HALF_D - 10, -0.32],
        [-ARENA_HALF_W - 14, ARENA_HALF_D + 9, -0.18],
        [ARENA_HALF_W + 14, ARENA_HALF_D + 9, 0.22],
      ];
      stackCoords.forEach(([sx, sz, rot], si) => {
        for (let l = 0; l < 2; l++) {
          const bk = new THREE.Mesh(stackGeo, propBarrelMats[(si * 2 + l) % propBarrelMats.length]);
          bk.position.set(sx + l * 0.6, 0.58 + l * 1.82, sz - l * 0.4);
          bk.rotation.y = rot + l * 0.14;
          bk.castShadow = allowShadows;
          bk.receiveShadow = allowShadows;
          this.scene.add(bk);
        }
      });

      // Corner masking-tape strips anchoring the notebook board to the desk
      const tapeMat = new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        transparent: true,
        opacity: 0.72,
        roughness: 0.85,
      });
      const tapeGeo = new THREE.BoxGeometry(7.2, 0.04, 2.3);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const tape = new THREE.Mesh(tapeGeo, tapeMat);
          tape.position.set(sx * (ARENA_HALF_W + 2.3), -0.29, sz * (ARENA_HALF_D + 2.3));
          tape.rotation.y = sx * sz * (Math.PI / 4);
          tape.receiveShadow = allowShadows;
          this.scene.add(tape);
        }
      }

      // Scattered giant metallic silver paperclips on the outer desk
      const clipGeo = new THREE.TorusGeometry(1.1, 0.12, 6, 18);
      for (const [cx, cz, ry] of [
        [-ARENA_HALF_W - 10.5, -18, 0.4],
        [ARENA_HALF_W + 11.2, 16, -0.55],
        [-24, -ARENA_HALF_D - 12.2, 0.9],
        [28, ARENA_HALF_D + 11.5, 0.25],
      ] as const) {
        const clip = new THREE.Mesh(clipGeo, ferruleMat);
        clip.rotation.x = Math.PI / 2;
        clip.rotation.z = ry;
        clip.scale.set(1.9, 0.72, 1);
        clip.position.set(cx, -0.2, cz);
        clip.castShadow = allowShadows;
        this.scene.add(clip);
      }

      // Ceramic pencil mug on the far north-east desk corner (filled with upright pencils!)
      const mugGrp = new THREE.Group();
      const mugMat = new THREE.MeshStandardMaterial({
        color: mapId === 'biurko' ? '#0f766e' : '#2563eb',
        roughness: 0.22,
        metalness: 0.06,
      });
      const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.9, 6.2, 20), mugMat);
      mugBody.position.y = 3.1;
      mugBody.castShadow = allowShadows;
      mugBody.receiveShadow = allowShadows;
      const mugInside = new THREE.Mesh(new THREE.CircleGeometry(2.7, 18), railBaseMat);
      mugInside.rotation.x = -Math.PI / 2;
      mugInside.position.y = 6.22;
      const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.42, 8, 16, Math.PI), mugMat);
      mugHandle.rotation.z = -Math.PI / 2;
      mugHandle.position.set(3.0, 3.2, 0);
      mugGrp.add(mugBody, mugInside, mugHandle);
      for (let mp = 0; mp < 3; mp++) {
        const up = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 8.8, 6), propBarrelMats[mp * 2]);
        up.position.set((mp - 1) * 1.15, 6.8, mp === 1 ? -0.8 : 0.7);
        up.rotation.z = (mp - 1) * 0.22;
        up.rotation.x = mp === 1 ? -0.18 : 0.14;
        up.castShadow = allowShadows;
        mugGrp.add(up);
      }
      mugGrp.position.set(ARENA_HALF_W + 20, -0.32, -ARENA_HALF_D - 16);
      mugGrp.rotation.y = -0.6;
      this.scene.add(mugGrp);

      // Giant decorative wooden ruler resting north of the notebook with painted cm markings
      const bigRulerGrp = new THREE.Group();
      const bigRulerMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.52 });
      const bigRuler = new THREE.Mesh(new THREE.BoxGeometry(36, 0.36, 3.6), bigRulerMat);
      bigRuler.castShadow = allowShadows;
      bigRuler.receiveShadow = allowShadows;
      bigRulerGrp.add(bigRuler);
      const tickMarkGeo = new THREE.BoxGeometry(0.16, 0.04, 1.3);
      for (let rx = -16; rx <= 16; rx += 2) {
        const tm = new THREE.Mesh(tickMarkGeo, railBaseMat);
        tm.position.set(rx, 0.2, 1.1);
        tm.scale.z = rx % 4 === 0 ? 1.25 : 0.75;
        bigRulerGrp.add(tm);
      }
      bigRulerGrp.position.set(0, -0.14, -ARENA_HALF_D - 13.8);
      bigRulerGrp.rotation.y = 0.05;
      this.scene.add(bigRulerGrp);

      // Oversized classic two-tone red/blue school eraser resting on the north-west desk edge
      const bigEraser = new THREE.Group();
      const eRed = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.5, 4.2),
        new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.78 })
      );
      eRed.position.x = -1.6;
      eRed.castShadow = allowShadows;
      eRed.receiveShadow = allowShadows;
      const eBlue = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.5, 4.2),
        new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.78 })
      );
      eBlue.position.x = 2.8;
      eBlue.castShadow = allowShadows;
      eBlue.receiveShadow = allowShadows;
      bigEraser.add(eRed, eBlue);
      bigEraser.position.set(-ARENA_HALF_W - 19, 0.45, -ARENA_HALF_D - 14);
      bigEraser.rotation.y = 0.38;
      this.scene.add(bigEraser);

      // Warm brass corner desk-lamp beacons & oversized neon highlighter pen framing zeszyt/biurko
      const brassMat = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.72, roughness: 0.24 });
      const lampGlowMat = new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        emissive: mapId === 'biurko' ? '#f59e0b' : '#fde047',
        emissiveIntensity: 0.78,
        roughness: 0.18,
      });
      for (const sx of [-1, 1]) {
        const lamp = new THREE.Group();
        const lBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.65, 16), brassMat);
        lBase.position.y = 0.32;
        lBase.castShadow = allowShadows;
        const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 9.2, 8), brassMat);
        lStem.position.set(sx * 0.8, 4.8, -0.6);
        lStem.rotation.z = sx * 0.22;
        const lShade = new THREE.Mesh(new THREE.ConeGeometry(2.7, 2.4, 14, 1, true), brassMat);
        lShade.position.set(-sx * 0.4, 8.9, 0.4);
        lShade.rotation.z = -sx * 0.45;
        const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), lampGlowMat);
        lBulb.position.set(-sx * 0.2, 8.2, 0.4);
        lamp.add(lBase, lStem, lShade, lBulb);
        lamp.position.set(sx * (ARENA_HALF_W + 9.2), -0.32, -ARENA_HALF_D - 18.2);
        this.scene.add(lamp);
      }
      const hiGrp = new THREE.Group();
      const hiBody = new THREE.Mesh(
        new THREE.BoxGeometry(11.4, 1.45, 2.3),
        new THREE.MeshStandardMaterial({ color: mapId === 'biurko' ? '#38bdf8' : '#a3e635', roughness: 0.32 })
      );
      hiBody.castShadow = allowShadows;
      hiBody.receiveShadow = allowShadows;
      const hiCap = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.56, 2.45),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.36 })
      );
      hiCap.position.x = -5.6;
      const hiTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.92, 1.65, 4),
        new THREE.MeshStandardMaterial({ color: mapId === 'biurko' ? '#0ea5e9' : '#84cc16', emissive: mapId === 'biurko' ? '#0284c7' : '#65a30d', emissiveIntensity: 0.25 })
      );
      hiTip.rotation.z = -Math.PI / 2;
      hiTip.position.x = 6.4;
      hiGrp.add(hiBody, hiCap, hiTip);
      hiGrp.position.set(22, 0.42, ARENA_HALF_D + 11.4);
      hiGrp.rotation.y = -0.14;
      this.scene.add(hiGrp);
    }

    // Crisp double-loop silver spiral notebook rings on the northern edge for Zeszyt map
    if (mapId === 'zeszyt') {
      const wireMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.78, roughness: 0.22 });
      const ringGeo = new THREE.TorusGeometry(0.6, 0.085, 8, 16);
      for (let rx = -64; rx <= 64; rx += 4) {
        const r1 = new THREE.Mesh(ringGeo, wireMat);
        r1.position.set(rx - 0.16, 0.42, -ARENA_HALF_D - 0.26);
        r1.rotation.y = Math.PI / 2;
        r1.castShadow = allowShadows;
        const r2 = new THREE.Mesh(ringGeo, wireMat);
        r2.position.set(rx + 0.16, 0.42, -ARENA_HALF_D - 0.26);
        r2.rotation.y = Math.PI / 2;
        r2.castShadow = allowShadows;
        this.scene.add(r1, r2);
      }
    }

    // Bespoke animated hero landmarks for ALL 5 maps (zero-cost per-frame motion, crisp silhouettes)
    const addOrigamiPlane = (
      x: number,
      y: number,
      z: number,
      color: string,
      accent: string,
      phase: number,
      speed: number,
      amp: number
    ) => {
      const plane = new THREE.Group();
      const wingMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.04, side: THREE.DoubleSide });
      const keelMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.45, metalness: 0.08, side: THREE.DoubleSide });
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 2.8);
      wingShape.lineTo(2.1, -1.8);
      wingShape.lineTo(0, -1.0);
      wingShape.lineTo(-2.1, -1.8);
      wingShape.closePath();
      const wings = new THREE.Mesh(new THREE.ShapeGeometry(wingShape), wingMat);
      wings.rotation.x = -Math.PI / 2;
      const keelShape = new THREE.Shape();
      keelShape.moveTo(2.8, 0);
      keelShape.lineTo(-1.2, -0.78);
      keelShape.lineTo(-1.0, 0);
      keelShape.closePath();
      const keel = new THREE.Mesh(new THREE.ShapeGeometry(keelShape), keelMat);
      keel.rotation.y = Math.PI / 2;
      plane.add(wings, keel);
      plane.position.set(x, y, z);
      plane.scale.setScalar(1.35);
      this.scene.add(plane);
      this.animatedLandmarks.push({ obj: plane, kind: 'orbit', baseX: x, baseY: y, baseZ: z, phase, speed, amp });
    };

    if (mapId === 'dojo') {
      // Majestic rotating golden ink-enso halo & floating glowing sakura lanterns flanking the courtyard
      const ensoGrp = new THREE.Group();
      const ensoGold = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
      const ensoRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.22, 8, 48, Math.PI * 1.78), ensoGold);
      const ensoInner = new THREE.Mesh(
        new THREE.TorusGeometry(5.6, 0.1, 6, 40),
        new THREE.MeshBasicMaterial({ color: '#f9a8d4', transparent: true, opacity: 0.42, depthWrite: false })
      );
      ensoGrp.add(ensoRing, ensoInner);
      ensoGrp.position.set(0, 14.5, -ARENA_HALF_D - 14);
      this.scene.add(ensoGrp);
      this.animatedLandmarks.push({ obj: ensoGrp, kind: 'spin', baseX: 0, baseY: 14.5, baseZ: -ARENA_HALF_D - 14, phase: 0, speed: 0.45, amp: 0.65 });

      const swayLanternMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f97316', emissiveIntensity: 0.92, roughness: 0.22 });
      for (const sx of [-1, 1]) {
        const lan = new THREE.Group();
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), new THREE.MeshBasicMaterial({ color: '#1e293b' }));
        cord.position.y = -1.1;
        const body = new THREE.Mesh(new THREE.SphereGeometry(1.18, 12, 10), swayLanternMat);
        body.scale.set(1, 1.28, 1);
        body.position.y = -2.8;
        lan.add(cord, body);
        lan.position.set(sx * 28, 11.4, -ARENA_HALF_D - 8.2);
        this.scene.add(lan);
        this.animatedLandmarks.push({ obj: lan, kind: 'sway', baseX: sx * 28, baseY: 11.4, baseZ: -ARENA_HALF_D - 8.2, phase: sx * 1.4, speed: 1.75, amp: 0.14 });
      }
    } else if (mapId === 'boisko') {
      // Gently bouncing oversized basketballs along north sidelines & soft stadium spotlight cones
      const bballMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.48, metalness: 0.05 });
      const bSeamMat = new THREE.MeshBasicMaterial({ color: '#1c1917' });
      for (const [bx, bz, ph] of [[-26, -ARENA_HALF_D - 9.8, 0], [26, -ARENA_HALF_D - 9.8, 1.8]] as const) {
        const ball = new THREE.Group();
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(2.15, 16, 14), bballMat);
        const seam = new THREE.Mesh(new THREE.TorusGeometry(2.16, 0.09, 6, 24), bSeamMat);
        const seam2 = new THREE.Mesh(new THREE.TorusGeometry(2.16, 0.09, 6, 24), bSeamMat);
        seam2.rotation.y = Math.PI / 2;
        ball.add(sphere, seam, seam2);
        ball.position.set(bx, 1.9, bz);
        this.scene.add(ball);
        this.animatedLandmarks.push({ obj: ball, kind: 'bounce', baseX: bx, baseY: 1.9, baseZ: bz, phase: ph, speed: 3.1, amp: 2.3 });
      }
      const beamMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false });
      for (const sx of [-1, 1]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(8.5, 22, 16, 1, true), beamMat);
        cone.position.set(sx * (ARENA_HALF_W + 4.5), 11, -18);
        cone.rotation.z = sx * 0.45;
        this.scene.add(cone);
        this.animatedLandmarks.push({ obj: cone, kind: 'sway', baseX: sx * (ARENA_HALF_W + 4.5), baseY: 11, baseZ: -18, phase: sx * 0.9, speed: 0.85, amp: 0.16 });
      }
    } else if (mapId === 'laboratorium') {
      // Spinning holographic atom/electron rings hovering above all 4 corner cryo pylons
      const atomRingA = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.72, depthWrite: false });
      const atomRingB = new THREE.MeshBasicMaterial({ color: '#e879f9', transparent: true, opacity: 0.64, depthWrite: false });
      const coreGlow = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.9 });
      let idx = 0;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const atom = new THREE.Group();
          const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.09, 6, 28), atomRingA);
          r1.rotation.x = Math.PI * 0.35;
          const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.09, 6, 28), atomRingB);
          r2.rotation.y = Math.PI * 0.35;
          r2.rotation.x = -Math.PI * 0.28;
          const nuc = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), coreGlow);
          atom.add(r1, r2, nuc);
          const ax = sx * (ARENA_HALF_W + 7.2);
          const az = sz * (ARENA_HALF_D + 7.2);
          atom.position.set(ax, 12.2, az);
          this.scene.add(atom);
          this.animatedLandmarks.push({ obj: atom, kind: 'spin', baseX: ax, baseY: 12.2, baseZ: az, phase: idx * 1.1, speed: 1.45, amp: 0.75 });
          idx++;
        }
      }
    } else if (mapId === 'biurko') {
      // Gliding origami planes + softly pulsing brass lamp light pools
      addOrigamiPlane(-18, 12.2, -ARENA_HALF_D - 10, '#fef3c7', '#f59e0b', 0, 0.52, 16);
      addOrigamiPlane(22, 13.6, -ARENA_HALF_D - 12, '#fed7aa', '#ea580c', 2.6, 0.44, 14);
      const poolMat = new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.14, depthWrite: false });
      for (const sx of [-1, 1]) {
        const pool = new THREE.Mesh(new THREE.CircleGeometry(7.2, 24), poolMat);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(sx * (ARENA_HALF_W + 8.6), -0.22, -ARENA_HALF_D - 16);
        this.scene.add(pool);
        this.animatedLandmarks.push({ obj: pool, kind: 'pulse', baseX: sx * (ARENA_HALF_W + 8.6), baseY: -0.22, baseZ: -ARENA_HALF_D - 16, phase: sx * 1.2, speed: 2.2, amp: 0.08 });
      }
    } else {
      // Zeszyt: gliding notebook-white & blue paper airplanes + floating golden star doodles
      addOrigamiPlane(-14, 12.4, -ARENA_HALF_D - 9.5, '#f8fafc', '#2563eb', 0.4, 0.5, 18);
      addOrigamiPlane(20, 13.2, -ARENA_HALF_D - 11.5, '#dbeafe', '#1d4ed8', 3.4, 0.42, 15);
      const starMat = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.78, depthWrite: false });
      for (const [sx, sy, sz, ph] of [
        [-38, 10.5, -ARENA_HALF_D - 8.2, 0.2],
        [38, 10.8, -ARENA_HALF_D - 8.2, 1.9],
        [0, 12.6, -ARENA_HALF_D - 10.5, 3.1],
      ] as const) {
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), starMat);
        st.scale.set(1, 1.35, 0.45);
        st.position.set(sx, sy, sz);
        this.scene.add(st);
        this.animatedLandmarks.push({ obj: st, kind: 'float', baseX: sx, baseY: sy, baseZ: sz, phase: ph, speed: 2.2, amp: 0.85 });
      }
    }

    // Lush GPU-animated ambient floating particles (sunlit dust motes, drifting sakura petals, lab sparks, court dust)
    const moteCount = 176;
    const motePos = new Float32Array(moteCount * 3);
    const moteSeed = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (((i * 73.13) % 1) - 0.5) * 144;
      motePos[i * 3 + 1] = 1.6 + ((i * 29.71) % 1) * 13.5;
      motePos[i * 3 + 2] = (((i * 51.37) % 1) - 0.5) * 104;
      moteSeed[i] = ((i * 19.43) % 1) * Math.PI * 2;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeed, 1));
    const isDojoMap = mapId === 'dojo';
    this.ambientMotesMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorA: {
          value: new THREE.Color(
            isDojoMap
              ? '#fbcfe8'
              : mapId === 'biurko'
                ? '#fef08a'
                : mapId === 'boisko'
                  ? '#bbf7d0'
                  : mapId === 'laboratorium'
                    ? '#67e8f9'
                    : '#e0f2fe'
          ),
        },
        uColorB: {
          value: new THREE.Color(
            isDojoMap
              ? '#f472b6'
              : mapId === 'biurko'
                ? '#fed7aa'
                : mapId === 'boisko'
                  ? '#fef08a'
                  : mapId === 'laboratorium'
                    ? '#a5f3fc'
                    : '#ffffff'
          ),
        },
        uOpacity: { value: isDojoMap || mapId === 'laboratorium' ? 0.84 : 0.56 },
      },
      vertexShader: `
        attribute float aSeed;
        uniform float uTime;
        varying float vMix;
        varying float vFade;
        void main() {
          vec3 p = position;
          p.x = mod(position.x + uTime * 0.9 + sin(uTime * 0.5 + aSeed) * 2.2 + 72.0, 144.0) - 72.0;
          p.y = 1.4 + mod(position.y - uTime * 0.45 + sin(uTime * 0.8 + aSeed) * 0.8, 13.5);
          p.z = mod(position.z + cos(uTime * 0.4 + aSeed * 1.3) * 1.8 + 52.0, 104.0) - 52.0;
          vMix = 0.5 + 0.5 * sin(uTime * 1.4 + aSeed * 2.0);
          vFade = smoothstep(1.4, 3.2, p.y) * (1.0 - smoothstep(12.2, 14.9, p.y));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (42.0 + 26.0 * vMix) / max(10.0, -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        varying float vMix;
        varying float vFade;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float alpha = smoothstep(0.5, 0.12, d) * uOpacity * vFade;
          gl_FragColor = vec4(mix(uColorA, uColorB, vMix), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    this.ambientMotes = new THREE.Points(moteGeo, this.ambientMotesMat);
    this.ambientMotes.frustumCulled = false;
    this.scene.add(this.ambientMotes);

    const eraserTex = makeEraserTexture(maxAniso);
    const rulerTex = makeRulerTexture(mapId, maxAniso);
    const portalTexA = makePortalTexture('#06b6d4', maxAniso);
    const portalTexB = makePortalTexture('#d946ef', maxAniso);
    this.extraTextures.push(eraserTex, rulerTex, portalTexA, portalTexB);

    const shadowDirX = mapId === 'dojo' || mapId === 'laboratorium' ? 0.95 : -0.95;
    const shadowDirZ = -0.82;
    const addBoxContactShadow = (x: number, z: number, w: number, d: number, opacity = 0.42) => {
      const strongOp = Math.min(0.62, Math.max(0.38, opacity + 0.14));
      const ao = new THREE.Mesh(
        new THREE.PlaneGeometry(w + 1.35, d + 1.35),
        new THREE.MeshBasicMaterial({
          map: this.attackTex.contactShadow,
          transparent: true,
          opacity: strongOp,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      ao.rotation.x = -Math.PI / 2;
      ao.position.set(x, 0.014, z);
      this.scene.add(ao);

      // Directional cast-shadow silhouette offset opposite the key light (visible on ALL GPUs & software WebGL)
      const cast = new THREE.Mesh(
        new THREE.PlaneGeometry(w + 1.15, d + 1.15),
        new THREE.MeshBasicMaterial({
          map: this.attackTex.contactShadow,
          color: '#0f172a',
          transparent: true,
          opacity: Math.min(0.46, strongOp * 0.72),
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      cast.rotation.x = -Math.PI / 2;
      cast.position.set(x + shadowDirX, 0.011, z + shadowDirZ);
      this.scene.add(cast);
    };

    const bookPalette =
      mapId === 'biurko'
        ? ['#7c2d12', '#713f12', '#7f1d1d', '#365314']
        : mapId === 'dojo'
          ? ['#1e293b', '#0c4a6e', '#312e81', '#134e4a']
          : mapId === 'boisko'
            ? ['#15803d', '#ea580c', '#1e3a8a', '#b45309']
            : mapId === 'laboratorium'
              ? ['#0e7490', '#0284c7', '#155e75', '#d97706']
              : ['#334155', '#1e3a8a', '#3f3f46', '#4c1d95'];
    const ribbonColors = ['#ef4444', '#facc15', '#38bdf8', '#22c55e'];
    const sharedLobeGeo = new THREE.IcosahedronGeometry(1, 1);
    const sharedBerryGeo = new THREE.SphereGeometry(0.115, 6, 6);
    const bookPagesMat = new THREE.MeshStandardMaterial({ map: bookPagesTex, color: '#f8fafc', roughness: 0.82 });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.55 });
    let wallIdx = 0;

    const boxes = getArena3DGeometry(mapId);
    for (const box of boxes) {
      if (box.kind === 'bush') {
        addBoxContactShadow(box.x, box.z, box.w * 0.92, box.d * 0.92, 0.34);
        const bushGroup = new THREE.Group();
        bushGroup.position.set(box.x, 0, box.z);

        const bushMats: THREE.MeshStandardMaterial[] = [];
        const shades =
          mapId === 'biurko'
            ? ['#b45309', '#d97706', '#f59e0b', '#fbbf24']
            : mapId === 'dojo'
              ? ['#0f766e', '#0d9488', '#14b8a6', '#2dd4bf']
              : mapId === 'boisko'
                ? ['#166534', '#16a34a', '#22c55e', '#4ade80']
                : mapId === 'laboratorium'
                  ? ['#0891b2', '#06b6d4', '#22d3ee', '#67e8f9']
                  : ['#166534', '#15803d', '#16a34a', '#22c55e'];

        shades.forEach((col) => {
          bushMats.push(
            new THREE.MeshStandardMaterial({
              color: col,
              transparent: true,
              opacity: 0.92,
              roughness: 0.78,
            })
          );
        });

        const cols = Math.max(2, Math.round(box.w / 1.45));
        const rows = Math.max(2, Math.round(box.d / 1.45));
        let idx = 0;
        for (let cx = 0; cx < cols; cx++) {
          for (let cz = 0; cz < rows; cz++) {
            const ox = (cx / Math.max(1, cols - 1) - 0.5) * (box.w * 0.68);
            const oz = (cz / Math.max(1, rows - 1) - 0.5) * (box.d * 0.68);
            const r = 0.74 + ((idx * 17) % 5) * 0.065;
            const lobe = new THREE.Mesh(sharedLobeGeo, bushMats[idx % 3]);
            lobe.position.set(ox, r * 0.68, oz);
            lobe.rotation.set(idx * 0.4, idx * 0.7, 0);
            lobe.scale.set(r * 1.1, r * 0.9, r * 1.06);
            lobe.castShadow = !this.isSoftwareGl;
            bushGroup.add(lobe);
            idx++;
          }
        }
        const topTuft = new THREE.Mesh(sharedLobeGeo, bushMats[3]);
        topTuft.position.set(0, 1.12, 0);
        topTuft.scale.set(0.92, 0.76, 0.88);
        bushGroup.add(topTuft);

        const berryMat = new THREE.MeshStandardMaterial({
          color: mapId === 'biurko' ? '#fef08a' : mapId === 'dojo' ? '#f472b6' : '#fb7185',
          transparent: true,
          opacity: 0.94,
          roughness: 0.35,
        });
        bushMats.push(berryMat);
        for (let b = 0; b < 4; b++) {
          const berry = new THREE.Mesh(sharedBerryGeo, berryMat);
          berry.position.set((b - 1.5) * (box.w * 0.19), 1.04 + (b % 2) * 0.24, (b % 2 === 0 ? 1 : -1) * (box.d * 0.21));
          bushGroup.add(berry);
        }

        this.scene.add(bushGroup);
        this.bushClusters.push({
          group: bushGroup,
          x: box.x,
          z: box.z,
          w: box.w,
          d: box.d,
          materials: bushMats,
        });
      } else if (box.kind === 'speed') {
        const isHoriz = box.w >= box.d;
        const stripW = isHoriz ? box.d : box.w;
        const stripL = isHoriz ? box.w : box.d;
        const strip = new THREE.Mesh(
          new THREE.PlaneGeometry(stripW, stripL),
          new THREE.MeshBasicMaterial({
            map: this.speedPadTex,
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          })
        );
        strip.rotation.x = -Math.PI / 2;
        const angle = Math.atan2(box.dirX || 0, box.dirZ || -1);
        strip.rotation.z = angle + Math.PI;
        strip.position.set(box.x, 0.035, box.z);
        this.scene.add(strip);
      } else if (box.kind === 'portal') {
        const pCol = box.portalColor || '#06b6d4';
        const pTex = box.pairId === 'B' ? portalTexB : portalTexA;
        const pGrp = new THREE.Group();
        pGrp.position.set(box.x, 0, box.z);
        const r = box.w * 0.48;

        // Notebook hole-punch reinforcement collar ring
        const collar = new THREE.Mesh(
          new THREE.RingGeometry(r * 0.9, r * 1.18, 28),
          new THREE.MeshBasicMaterial({
            color: '#f8fafc',
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        );
        collar.rotation.x = -Math.PI / 2;
        collar.position.y = 0.024;

        const disc = new THREE.Mesh(
          new THREE.CircleGeometry(r * 0.96, 28),
          new THREE.MeshBasicMaterial({
            map: pTex,
            transparent: true,
            opacity: 0.96,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          })
        );
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.034;

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.95, 0.1, 10, 28),
          new THREE.MeshStandardMaterial({
            color: pCol,
            emissive: pCol,
            emissiveIntensity: 0.72,
            roughness: 0.22,
            metalness: 0.35,
          })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.16;

        const chargeRing = new THREE.Mesh(
          new THREE.RingGeometry(r * 0.2, r * 1.05, 28),
          new THREE.MeshBasicMaterial({
            color: '#fef08a',
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
          })
        );
        chargeRing.rotation.x = -Math.PI / 2;
        chargeRing.position.y = 0.06;
        chargeRing.visible = false;

        pGrp.add(collar, disc, ring, chargeRing);
        this.scene.add(pGrp);
        this.portals.push({ group: pGrp, disc, ring, chargeRing, id: box.id, color: pCol });
      } else if (box.kind === 'bounce') {
        addBoxContactShadow(box.x, box.z, box.w, box.d, 0.36);
        const padMat =
          mapId === 'boisko'
            ? new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.42, metalness: 0.12 })
            : mapId === 'laboratorium'
              ? new THREE.MeshStandardMaterial({ color: '#0e7490', roughness: 0.24, metalness: 0.65 })
              : mapId === 'dojo'
                ? new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.46, metalness: 0.1 })
                : new THREE.MeshStandardMaterial({ map: eraserTex, roughness: 0.44 });
        const pad = new THREE.Mesh(new THREE.BoxGeometry(box.w, box.h, box.d), padMat);
        pad.position.set(box.x, box.h / 2, box.z);
        pad.castShadow = !this.isSoftwareGl;
        pad.receiveShadow = !this.isSoftwareGl;
        const baseTrim = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.24, 0.14, box.d + 0.24),
          darkTrimMat
        );
        baseTrim.position.set(box.x, 0.07, box.z);
        const sleeveColor =
          mapId === 'laboratorium' ? '#22d3ee' : mapId === 'dojo' ? '#facc15' : '#f8fafc';
        const sleeve = new THREE.Mesh(
          new THREE.BoxGeometry(box.w * 0.24, box.h + 0.05, box.d + 0.08),
          new THREE.MeshStandardMaterial({
            color: sleeveColor,
            roughness: mapId === 'laboratorium' ? 0.22 : 0.62,
            metalness: mapId === 'laboratorium' ? 0.6 : 0.06,
          })
        );
        sleeve.position.set(box.x + (mapId === 'laboratorium' || mapId === 'dojo' ? 0 : box.w * 0.12), box.h / 2, box.z);
        const glowCol = mapId === 'laboratorium' ? '#22d3ee' : mapId === 'boisko' ? '#fef08a' : '#facc15';
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(box.w * 0.56, 0.09, box.d * 0.56),
          new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: glowCol, emissiveIntensity: 0.62 })
        );
        stripe.position.set(box.x, box.h + 0.045, box.z);
        const br = Math.min(box.w, box.d);
        const bRing = new THREE.Mesh(
          new THREE.RingGeometry(br * 0.36, br * 0.48, 22),
          new THREE.MeshBasicMaterial({
            color: glowCol,
            transparent: true,
            opacity: 0.84,
            side: THREE.DoubleSide,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        );
        bRing.rotation.x = -Math.PI / 2;
        bRing.position.set(box.x, box.h + 0.11, box.z);
        this.bounceRings.push(bRing);
        this.scene.add(baseTrim, pad, sleeve, stripe, bRing);
      } else if (box.kind === 'platform') {
        addBoxContactShadow(box.x, box.z, box.w, box.d, 0.34);
        const platMat =
          mapId === 'dojo'
            ? new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.52 })
            : mapId === 'boisko'
              ? new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.4, metalness: 0.08 })
              : mapId === 'laboratorium'
                ? new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.28, metalness: 0.72 })
                : new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.38 });
        const plat = new THREE.Mesh(new THREE.BoxGeometry(box.w, box.h, box.d), platMat);
        plat.position.set(box.x, box.h / 2, box.z);
        plat.castShadow = !this.isSoftwareGl;
        plat.receiveShadow = !this.isSoftwareGl;
        const rim = new THREE.Mesh(new THREE.BoxGeometry(box.w + 0.2, 0.16, box.d + 0.2), darkTrimMat);
        rim.position.set(box.x, 0.08, box.z);
        const topTrim = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.08, 0.08, box.d + 0.08),
          new THREE.MeshStandardMaterial({
            color:
              mapId === 'laboratorium'
                ? '#22d3ee'
                : mapId === 'dojo'
                  ? '#facc15'
                  : mapId === 'boisko'
                    ? '#f8fafc'
                    : '#facc15',
            metalness: mapId === 'laboratorium' || mapId === 'dojo' ? 0.62 : 0.2,
            roughness: 0.3,
          })
        );
        topTrim.position.set(box.x, box.h + 0.02, box.z);
        this.scene.add(plat, rim, topTrim);
      } else if (mapId === 'dojo') {
        // Traditional Dojo stone-base garden wall block with vermilion trim & dark tiled pagoda roof cap
        addBoxContactShadow(box.x, box.z, box.w, box.d, 0.42);
        const stoneBase = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.26, 0.36, box.d + 0.26),
          new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.82 })
        );
        stoneBase.position.set(box.x, 0.18, box.z);
        stoneBase.receiveShadow = !this.isSoftwareGl;
        const wallCore = new THREE.Mesh(
          new THREE.BoxGeometry(box.w, Math.max(0.3, box.h - 0.56), box.d),
          new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.68 })
        );
        wallCore.position.set(box.x, 0.36 + Math.max(0.3, box.h - 0.56) / 2, box.z);
        wallCore.castShadow = !this.isSoftwareGl;
        wallCore.receiveShadow = !this.isSoftwareGl;
        const redBand = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.12, 0.24, box.d + 0.12),
          new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 })
        );
        redBand.position.set(box.x, box.h - 0.4, box.z);
        const roofEave = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.62, 0.26, box.d + 0.62),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.52, metalness: 0.18 })
        );
        roofEave.position.set(box.x, box.h - 0.12, box.z);
        roofEave.castShadow = !this.isSoftwareGl;
        const goldRidge = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.16, 0.14, 0.36),
          new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.78, roughness: 0.22 })
        );
        goldRidge.position.set(box.x, box.h + 0.08, box.z);
        this.scene.add(stoneBase, wallCore, redBand, roofEave, goldRidge);
        wallIdx++;
      } else if (mapId === 'boisko') {
        // Athletic padded gym-mat & court barrier block with steel base frame & bright safety stripes
        addBoxContactShadow(box.x, box.z, box.w, box.d, 0.4);
        const baseFrame = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.22, 0.22, box.d + 0.22),
          new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.62, roughness: 0.38 })
        );
        baseFrame.position.set(box.x, 0.11, box.z);
        const padCol = bookPalette[wallIdx % bookPalette.length];
        const matBlock = new THREE.Mesh(
          new THREE.BoxGeometry(box.w, Math.max(0.3, box.h - 0.32), box.d),
          new THREE.MeshStandardMaterial({ color: padCol, roughness: 0.56 })
        );
        matBlock.position.set(box.x, 0.22 + Math.max(0.3, box.h - 0.32) / 2, box.z);
        matBlock.castShadow = !this.isSoftwareGl;
        matBlock.receiveShadow = !this.isSoftwareGl;
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.06, 0.22, box.d + 0.06),
          new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 })
        );
        stripe.position.set(box.x, box.h * 0.58, box.z);
        const topCap = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.14, 0.14, box.d + 0.14),
          new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4 })
        );
        topCap.position.set(box.x, box.h - 0.05, box.z);
        topCap.castShadow = !this.isSoftwareGl;
        this.scene.add(baseFrame, matBlock, stripe, topCap);
        wallIdx++;
      } else if (mapId === 'laboratorium') {
        // Insulated science lab cryo-containment cabinet with glowing fluid gauge & brushed steel trim
        addBoxContactShadow(box.x, box.z, box.w, box.d, 0.42);
        const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.82, roughness: 0.22 });
        const slateMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.48 });
        const glowCol = wallIdx % 3 === 0 ? '#06b6d4' : wallIdx % 3 === 1 ? '#22c55e' : '#f59e0b';
        const chassis = new THREE.Mesh(
          new THREE.BoxGeometry(box.w, Math.max(0.36, box.h - 0.2), box.d),
          new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.28, metalness: 0.18 })
        );
        chassis.position.set(box.x, Math.max(0.36, box.h - 0.2) / 2 + 0.12, box.z);
        chassis.castShadow = !this.isSoftwareGl;
        chassis.receiveShadow = !this.isSoftwareGl;
        const base = new THREE.Mesh(new THREE.BoxGeometry(box.w + 0.24, 0.2, box.d + 0.24), slateMat);
        base.position.set(box.x, 0.1, box.z);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(box.w + 0.18, 0.18, box.d + 0.18), steelMat);
        cap.position.set(box.x, box.h - 0.06, box.z);
        cap.castShadow = !this.isSoftwareGl;
        const coreBand = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.08, 0.22, box.d + 0.08),
          new THREE.MeshStandardMaterial({ color: glowCol, emissive: glowCol, emissiveIntensity: 0.72, roughness: 0.16 })
        );
        coreBand.position.set(box.x, box.h * 0.56, box.z);
        const hazardBar = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.12, 0.12, box.d + 0.12),
          new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.44 })
        );
        hazardBar.position.set(box.x, 0.26, box.z);
        this.scene.add(base, hazardBar, chassis, coreBand, cap);
        wallIdx++;
      } else if (mapId === 'biurko') {
        // Vintage wooden desk organizer crates with brass corner brackets & stitched strap band
        addBoxContactShadow(box.x, box.z, box.w, box.d, 0.4);
        const woodCol = bookPalette[wallIdx % bookPalette.length];
        const brassMat = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.78, roughness: 0.24 });
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(box.w, box.h - 0.14, box.d),
          new THREE.MeshStandardMaterial({ color: woodCol, roughness: 0.64 })
        );
        crate.position.set(box.x, (box.h - 0.14) / 2, box.z);
        crate.castShadow = !this.isSoftwareGl;
        crate.receiveShadow = !this.isSoftwareGl;
        const lid = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.22, 0.18, box.d + 0.22),
          new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.56 })
        );
        lid.position.set(box.x, box.h - 0.08, box.z);
        lid.castShadow = !this.isSoftwareGl;
        const strap = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, box.h + 0.05, box.d + 0.26),
          brassMat
        );
        strap.position.set(box.x, box.h / 2, box.z);
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(box.w + 0.2, 0.16, box.d + 0.2), darkTrimMat);
        plinth.position.set(box.x, 0.08, box.z);
        this.scene.add(plinth, crate, strap, lid);
        wallIdx++;
      } else {
        addBoxContactShadow(box.x, box.z, box.w, box.d, 0.38);
        const coverColor = bookPalette[wallIdx % bookPalette.length];
        const bookTex = makeBookTexture(coverColor, box.label || 'Zeszyt', maxAniso);
        this.extraTextures.push(bookTex);
        const coverMat = new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.44 });
        const topLabelMat = new THREE.MeshStandardMaterial({ map: bookTex, roughness: 0.46 });
        const brassCornerMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.8, roughness: 0.22 });
        const botCover = new THREE.Mesh(new THREE.BoxGeometry(box.w + 0.2, 0.16, box.d + 0.2), darkTrimMat);
        botCover.position.set(box.x, 0.08, box.z);
        botCover.receiveShadow = !this.isSoftwareGl;
        const spine = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, Math.max(0.24, box.h - 0.16), box.d + 0.18),
          coverMat
        );
        spine.position.set(box.x - box.w / 2 + 0.06, box.h / 2, box.z);
        spine.castShadow = !this.isSoftwareGl;
        spine.receiveShadow = !this.isSoftwareGl;
        const pagesRim = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(0.24, box.w - 0.22), Math.max(0.24, box.h - 0.28), Math.max(0.24, box.d - 0.08)),
          bookPagesMat
        );
        pagesRim.position.set(box.x + 0.09, box.h / 2, box.z);
        pagesRim.castShadow = !this.isSoftwareGl;
        pagesRim.receiveShadow = !this.isSoftwareGl;
        const topCover = new THREE.Mesh(
          new THREE.BoxGeometry(box.w + 0.2, 0.16, box.d + 0.2),
          [coverMat, coverMat, topLabelMat, coverMat, coverMat, coverMat]
        );
        topCover.position.set(box.x, box.h - 0.08, box.z);
        topCover.castShadow = !this.isSoftwareGl;
        topCover.receiveShadow = !this.isSoftwareGl;
        const spineBand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, box.d + 0.22), brassCornerMat);
        spineBand.position.set(box.x - box.w / 2 + 0.06, box.h * 0.5, box.z);
        const ribbon = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, Math.min(0.95, Math.max(0.45, box.h * 0.62)), 0.08),
          new THREE.MeshStandardMaterial({ color: ribbonColors[wallIdx % ribbonColors.length], roughness: 0.55 })
        );
        ribbon.position.set(box.x + box.w * 0.22, box.h * 0.44, box.z + box.d / 2 - 0.01);
        ribbon.rotation.z = 0.06;
        this.scene.add(botCover, spine, spineBand, pagesRim, topCover, ribbon);
        wallIdx++;
      }
    }

    // Reusable Hot Zone (Gorąca Strefa) luminous capture circle
    const hzGrp = new THREE.Group();
    const hzOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.02, 48),
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    hzOuter.rotation.x = -Math.PI / 2;
    hzOuter.position.y = 0.055;
    const hzFill = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 48),
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    hzFill.rotation.x = -Math.PI / 2;
    hzFill.position.y = 0.04;
    const hzBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 1.0, 4.2, 36, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      })
    );
    hzBeam.position.y = 2.1;
    hzGrp.add(hzOuter, hzFill, hzBeam);
    hzGrp.visible = false;
    this.scene.add(hzGrp);
    this.hotZoneGroup = hzGrp;
    this.hotZoneOuterRing = hzOuter;
    this.hotZoneFillDisk = hzFill;
    this.hotZoneBeam = hzBeam;
  }

  public applySettings(next: Partial<ArenaVisualSettings>): void {
    this.visualSettings = { ...this.visualSettings, ...next };
    if (this.disposed) return;

    const dprCap =
      this.isSoftwareGl || this.visualSettings.graphicsQuality === 'low'
        ? 1
        : this.visualSettings.graphicsQuality === 'medium'
          ? 1.35
          : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.resize();

    const allowShadows = !this.isSoftwareGl && this.visualSettings.graphicsQuality !== 'low';
    this.renderer.shadowMap.enabled = allowShadows;
    this.keyLight.castShadow = allowShadows;
    if (this.arenaFloorMesh) this.arenaFloorMesh.receiveShadow = allowShadows;
    this.renderer.shadowMap.needsUpdate = true;

    const map = getMapById(this.mapId);
    const isDark = this.visualSettings.theme === 'dark';
    this.scene.background = new THREE.Color(isDark ? '#0f172a' : map.skyColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(isDark ? '#0f172a' : map.fogColor);
    }
    if (this.outerGroundMesh) {
      (this.outerGroundMesh.material as THREE.MeshStandardMaterial).color.set(
        isDark
          ? '#334155'
          : this.mapId === 'biurko'
            ? '#b88352'
            : this.mapId === 'dojo'
              ? '#1e293b'
              : this.mapId === 'boisko'
                ? '#166534'
                : this.mapId === 'laboratorium'
                  ? '#155e75'
                  : '#d5deea'
      );
      this.outerGroundMesh.receiveShadow = allowShadows;
    }

    const showOutlines =
      this.visualSettings.fighterHighlight &&
      this.visualSettings.graphicsQuality !== 'low' &&
      !this.isSoftwareGl;
    for (const rig of this.fighterRigs.values()) {
      const visible = rig.fighterId === 'mysi-ninja' ? !this.isSoftwareGl : showOutlines;
      for (const om of rig.outlineMeshes) {
        om.visible = visible;
      }
      rig.ringBacker.visible = this.visualSettings.fighterHighlight;
    }
  }

  private spawnDustPuff(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: string,
    baseScale: number,
    maxAge: number
  ): void {
    if (this.dustPool.length === 0) return;
    const p = this.dustPool[this.dustCursor];
    this.dustCursor = (this.dustCursor + 1) % this.dustPool.length;
    p.mesh.position.set(x, y, z);
    p.mesh.rotation.z = (this.dustCursor * 1.73) % (Math.PI * 2);
    p.mesh.scale.setScalar(baseScale * 0.55);
    p.mat.color.set(color);
    p.mat.opacity = 0.62;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.age = 0;
    p.maxAge = maxAge;
    p.baseScale = baseScale;
    p.mesh.visible = true;
  }

  public triggerCameraShake(strength = 0.45): void {
    if (!this.visualSettings.cameraShake) return;
    this.shakeStrength = Math.max(this.shakeStrength, strength);
  }

  public resize(): void {
    if (this.disposed) return;
    const w = Math.max(320, this.container.clientWidth);
    const h = Math.max(240, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public raycastGround(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.aimRaycaster.setFromCamera(this.pointerNdc, this.camera);
    const hit = this.aimRaycaster.ray.intersectPlane(this.groundPlane, this.scratchHit);
    if (!hit) return null;
    this.aimReticle.position.set(hit.x, 0.06, hit.z);
    this.aimReticle.visible = true;
    return { x: hit.x, z: hit.z };
  }

  public setAimSlot(slot: 'basic' | 'special' | 'ultimate'): void {
    const col = slot === 'ultimate' ? '#facc15' : slot === 'special' ? '#f59e0b' : '#2563eb';
    for (const m of this.aimReticleMats) m.color.set(col);
    this.aimLineMat.color.set(col);
  }

  public hideAimReticle(): void {
    this.aimReticle.visible = false;
    this.aimLine.visible = false;
  }

  private getOrCreateFighterRig(
    f: FighterRuntimeState,
    yourSlot: number,
    yourTeamId: number
  ): FighterRig {
    const key = `${f.fighterId}:${f.skinId}`;
    const existing = this.fighterRigs.get(f.slot);
    if (existing && existing.lastFighterKey === key) {
      const ringMat = existing.playerRing.material as THREE.MeshBasicMaterial;
      const arrowMat = existing.aimArrow.material as THREE.MeshBasicMaterial;
      const isYou = f.slot === yourSlot;
      const isAlly = !isYou && f.teamId === yourTeamId;
      const col = isYou ? '#22c55e' : isAlly ? '#38bdf8' : '#ef4444';
      ringMat.color.set(col);
      ringMat.opacity = isYou ? 0.98 : isAlly ? 0.88 : 0.8;
      arrowMat.color.set(col);
      return existing;
    }
    if (existing) {
      this.scene.remove(existing.group);
      this.disposeGroupSafe(existing.group);
      existing.textures.forEach((tx) => tx.dispose());
      existing.textures = [];
    }

    const skin = getSkinForFighter(f.fighterId, f.skinId);
    const group = new THREE.Group();
    const bodyWrapper = new THREE.Group();
    bodyWrapper.rotation.order = 'YXZ';
    bodyWrapper.scale.setScalar(1.16);
    const rigTextures: THREE.Texture[] = [];
    const parts = buildFighter3DParts(f.fighterId, skin, (tx) => {
      rigTextures.push(tx);
      return tx;
    });
    parts.bodyGroup.rotation.order = 'YXZ';
    if (parts.altPart) parts.altPart.rotation.order = 'YXZ';
    bodyWrapper.add(parts.bodyGroup);
    group.add(bodyWrapper);

    // Crisp inverted-hull outline for fighter clarity (blue contour for Mysi Ninja!)
    const outlineMeshes: THREE.Mesh[] = [];
    if (!this.isSoftwareGl) {
      const outlineColor =
        f.fighterId === 'mysi-ninja'
          ? skin.inkColor || '#1d4ed8'
          : isNonDefaultTheme(parts.skinTheme)
            ? parts.skinTheme.outlineColor
            : '#0f172a';
      const outlineScale = f.fighterId === 'mysi-ninja' ? 1.095 : 1.075;
      const outlineMat = new THREE.MeshBasicMaterial({
        color: outlineColor,
        side: THREE.BackSide,
      });
      const sourceMeshes: THREE.Mesh[] = [];
      parts.bodyGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && !obj.userData.noOutline) {
          const m = obj as THREE.Mesh;
          const isMain = parts.hitMaterials.includes(m.material as THREE.MeshStandardMaterial);
          if (isMain) sourceMeshes.push(m);
        }
      });
      const showOutlines =
        f.fighterId === 'mysi-ninja' ||
        (this.visualSettings.fighterHighlight && this.visualSettings.graphicsQuality !== 'low');
      sourceMeshes.forEach((src, oIdx) => {
        const outline = new THREE.Mesh(src.geometry, outlineMat);
        outline.userData.sharedGeo = true;
        outline.userData.sharedMat = oIdx > 0;
        outline.scale.setScalar(outlineScale);
        outline.visible = showOutlines;
        src.add(outline);
        outlineMeshes.push(outline);
      });
      if (sourceMeshes.length === 0) outlineMat.dispose();
    }

    const slashMat = parts.slashArc.material as THREE.MeshBasicMaterial;
    slashMat.map = this.attackTex.slashBrush;
    slashMat.blending = isNonDefaultTheme(parts.skinTheme)
      ? THREE.NormalBlending
      : THREE.AdditiveBlending;
    slashMat.needsUpdate = true;

    // Secondary trailing echo slash smear for punchier multi-layered comic-anime attacks
    const slashEchoMat = new THREE.MeshBasicMaterial({
      color: isNonDefaultTheme(parts.skinTheme) ? parts.skinTheme.secondaryColor : '#fef08a',
      map: this.attackTex.slashBrush,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const slashEcho = new THREE.Mesh(parts.slashArc.geometry, slashEchoMat);
    slashEcho.visible = false;
    slashEcho.userData.sharedGeo = true;
    slashEcho.position.copy(parts.slashArc.position);
    slashEcho.rotation.copy(parts.slashArc.rotation);
    if (parts.slashArc.parent) {
      parts.slashArc.parent.add(slashEcho);
    } else {
      bodyWrapper.add(slashEcho);
    }

    const shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.36, 20, 14),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        map: this.attackTex.shieldHex,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    shieldMesh.position.y = 1.08;
    shieldMesh.visible = false;
    group.add(shieldMesh);

    const auraMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.15, 3.15),
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        map: this.attackTex.spiralAura,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    auraMesh.rotation.x = -Math.PI / 2;
    auraMesh.position.y = 0.08;
    auraMesh.visible = false;
    group.add(auraMesh);

    const hyperAura = new THREE.Mesh(
      new THREE.PlaneGeometry(3.75, 3.75),
      new THREE.MeshBasicMaterial({
        color: '#f0abfc',
        map: this.attackTex.spiralAura,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    hyperAura.rotation.x = -Math.PI / 2;
    hyperAura.position.y = 0.095;
    hyperAura.visible = false;
    group.add(hyperAura);

    const frostShell = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 2.65),
      new THREE.MeshBasicMaterial({
        color: '#67e8f9',
        map: this.attackTex.shockwaveRing,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    frostShell.rotation.x = -Math.PI / 2;
    frostShell.position.y = 0.075;
    frostShell.visible = false;
    group.add(frostShell);

    const speedRing = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.56, 28),
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    speedRing.rotation.x = -Math.PI / 2;
    speedRing.position.y = 0.07;
    speedRing.visible = false;
    group.add(speedRing);

    // Orbiting mini glowing Power Cube crystals (up to 5 shown around stacked fighters)
    const cubeOrbsGroup = new THREE.Group();
    cubeOrbsGroup.position.y = 1.05;
    const cubeOrbs: THREE.Mesh[] = [];
    const orbGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const orbMat = new THREE.MeshStandardMaterial({
      color: '#34d399',
      emissive: '#10b981',
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    for (let o = 0; o < 5; o++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.userData.sharedGeo = o > 0;
      orb.userData.sharedMat = o > 0;
      orb.visible = false;
      cubeOrbsGroup.add(orb);
      cubeOrbs.push(orb);
    }
    group.add(cubeOrbsGroup);

    const stunRing = new THREE.Group();
    const starMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), starMat);
      star.userData.sharedMat = s > 0;
      star.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      stunRing.add(star);
    }
    stunRing.position.y = parts.topY * 1.16 + 0.52;
    stunRing.visible = false;
    group.add(stunRing);

    const bountyCrown = buildCrownMesh(1.18, '#facc15', '#ef4444');
    bountyCrown.position.y = parts.topY * 1.16 + 0.62;
    bountyCrown.visible = false;
    group.add(bountyCrown);

    const isYou = f.slot === yourSlot;
    const isAlly = !isYou && f.teamId === yourTeamId;
    const ringColor = isYou ? '#22c55e' : isAlly ? '#38bdf8' : '#ef4444';

    // Dark contrast backing halo under ring for instant readability on bright paper/wood floors
    const ringBacker = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 1.15, 28),
      new THREE.MeshBasicMaterial({
        color: '#0f172a',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      })
    );
    ringBacker.rotation.x = -Math.PI / 2;
    ringBacker.position.y = 0.032;
    ringBacker.visible = this.visualSettings.fighterHighlight;
    group.add(ringBacker);

    const playerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.79, 1.05, 32),
      new THREE.MeshBasicMaterial({
        color: ringColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isYou ? 0.98 : isAlly ? 0.88 : 0.82,
        depthWrite: false,
      })
    );
    playerRing.rotation.x = -Math.PI / 2;
    playerRing.position.y = 0.062;
    const ringInnerGlow = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.81, 32),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isYou ? 0.68 : 0.34,
        depthWrite: false,
      })
    );
    ringInnerGlow.position.z = 0.002;
    playerRing.add(ringInnerGlow);
    group.add(playerRing);

    // Directional facing chevron triangle on the ring edge
    const arrowGeo = new THREE.ConeGeometry(0.24, 0.42, 3);
    arrowGeo.rotateX(Math.PI / 2);
    const aimArrow = new THREE.Mesh(
      arrowGeo,
      new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: isYou ? 0.96 : 0.76,
        depthWrite: false,
      })
    );
    aimArrow.position.set(0, 0.068, 1.24);
    group.add(aimArrow);

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.25, 2.25),
      new THREE.MeshBasicMaterial({
        map: this.attackTex.contactShadow,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.025;
    group.add(contactShadow);

    const allowShadows = !this.isSoftwareGl && this.visualSettings.graphicsQuality !== 'low';
    const outlineSet = new Set<THREE.Object3D>(outlineMeshes);
    const skinFxSet = new Set<THREE.Object3D>();
    if (parts.skinFxGroup) {
      parts.skinFxGroup.traverse((fxObj) => skinFxSet.add(fxObj));
    }
    group.traverse((obj) => {
      if (
        (obj as THREE.Mesh).isMesh &&
        allowShadows &&
        !outlineSet.has(obj) &&
        !skinFxSet.has(obj) &&
        obj !== contactShadow &&
        obj !== playerRing &&
        obj.parent !== playerRing &&
        obj !== ringBacker &&
        obj !== aimArrow &&
        obj !== shieldMesh &&
        obj !== auraMesh &&
        obj !== hyperAura &&
        obj !== frostShell &&
        obj !== speedRing &&
        obj !== parts.slashArc &&
        obj !== slashEcho
      ) {
        obj.castShadow = true;
      }
    });

    this.scene.add(group);
    const rig: FighterRig = {
      group,
      bodyWrapper,
      bodyGroup: parts.bodyGroup,
      leftLeg: parts.leftLeg,
      rightLeg: parts.rightLeg,
      leftArm: parts.leftArm,
      weaponArm: parts.weaponArm,
      altPart: parts.altPart,
      secondaryPart: parts.secondaryPart,
      browL: parts.browL,
      browR: parts.browR,
      mouthMesh: parts.mouthMesh,
      normalEyesGroup: parts.normalEyesGroup,
      hitEyesGroup: parts.hitEyesGroup,
      slashArc: parts.slashArc,
      slashMat,
      slashEcho,
      slashEchoMat,
      slashBaseColor: isNonDefaultTheme(parts.skinTheme)
        ? parts.skinTheme.glowColor
        : skin.accentColor || '#f59e0b',
      bountyCrown,
      topY: parts.topY,
      outlineMeshes,
      shieldMesh,
      auraMesh,
      hyperAura,
      frostShell,
      speedRing,
      cubeOrbsGroup,
      cubeOrbs,
      stunRing,
      playerRing,
      ringBacker,
      aimArrow,
      contactShadow,
      hitMaterials: parts.hitMaterials,
      baseColors: parts.baseColors,
      baseEmissives: parts.baseEmissives,
      baseEmissiveIntensities: parts.baseEmissiveIntensities,
      skinFxGroup: parts.skinFxGroup,
      skinFxKind: parts.skinFxKind,
      skinTheme: parts.skinTheme,
      lastFighterKey: key,
      fighterId: f.fighterId,
      bankAngle: 0,
      walkPhase: f.slot * 1.37,
      runBlend: 0,
      lastStrideSign: 0,
      wasGrounded: true,
      baseLeftArmX: parts.leftArm ? parts.leftArm.rotation.x : 0,
      baseLeftArmZ: parts.leftArm ? parts.leftArm.rotation.z : 0,
      baseWeaponArmX: parts.weaponArm ? parts.weaponArm.rotation.x : 0,
      baseWeaponArmZ: parts.weaponArm ? parts.weaponArm.rotation.z : 0,
      baseLeftLegY: parts.leftLeg ? parts.leftLeg.position.y : 0,
      baseRightLegY: parts.rightLeg ? parts.rightLeg.position.y : 0,
      baseLeftLegZ: parts.leftLeg ? parts.leftLeg.position.z : 0,
      baseRightLegZ: parts.rightLeg ? parts.rightLeg.position.z : 0,
      baseAltPartX: parts.altPart ? parts.altPart.position.x : 0,
      baseAltPartY: parts.altPart ? parts.altPart.position.y : 0,
      baseBrowLZ: parts.browL ? parts.browL.rotation.z : 0,
      baseBrowRZ: parts.browR ? parts.browR.rotation.z : 0,
      textures: rigTextures,
    };
    this.fighterRigs.set(f.slot, rig);
    return rig;
  }

  private disposeGroupSafe(grp: THREE.Object3D): void {
    grp.traverse((child) => {
      const m = child as THREE.Mesh | THREE.LineSegments;
      if ((m as THREE.Mesh).isMesh || (m as THREE.LineSegments).isLineSegments) {
        if (!m.userData.sharedGeo) m.geometry?.dispose();
        if (!m.userData.sharedMat) {
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            (m.material as THREE.Material | undefined)?.dispose();
          }
        }
      }
    });
  }

  private syncCrates(crates: CrateEntity[], elapsedMs: number): void {
    const activeIds = new Set(crates.map((c) => c.id));
    for (const [id, item] of this.crateMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(item.group);
        this.disposeGroupSafe(item.group);
        this.crateMeshes.delete(id);
      }
    }

    for (const c of crates) {
      const kind = c.kind || 'normal';
      let item = this.crateMeshes.get(c.id);
      if (item && item.kind !== kind) {
        this.scene.remove(item.group);
        this.disposeGroupSafe(item.group);
        this.crateMeshes.delete(c.id);
        item = undefined;
      }
      if (!item) {
        const group = new THREE.Group();
        const isGold = kind === 'golden';
        const isBomb = kind === 'ink-bomb';
        const isMystery = kind === 'mystery';
        const size = isGold ? 1.72 : isMystery ? 1.66 : 1.56;
        const boxMat = new THREE.MeshStandardMaterial({
          map: isGold
            ? this.goldenCrateTex
            : isBomb
              ? this.inkBombCrateTex
              : isMystery
                ? this.attackTex.mysteryCrateTex
                : this.crateTex,
          roughness: isGold ? 0.22 : isMystery ? 0.26 : isBomb ? 0.36 : 0.56,
          metalness: isGold ? 0.72 : isMystery ? 0.42 : isBomb ? 0.14 : 0.08,
        });
        const boxGeo = new THREE.BoxGeometry(size, size, size);
        const boxMesh = new THREE.Mesh(boxGeo, boxMat);
        boxMesh.position.y = size / 2;
        boxMesh.castShadow = !this.isSoftwareGl && this.visualSettings.graphicsQuality !== 'low';
        boxMesh.receiveShadow = !this.isSoftwareGl && this.visualSettings.graphicsQuality !== 'low';
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(boxGeo),
          new THREE.LineBasicMaterial({
            color: isGold ? '#fef08a' : isMystery ? '#67e8f9' : isBomb ? '#f0abfc' : '#451a03',
          })
        );
        boxMesh.add(edges);
        const shadow = new THREE.Mesh(
          new THREE.CircleGeometry(size * 0.7, 16),
          new THREE.MeshBasicMaterial({
            color: '#0f172a',
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
          })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.02;
        group.add(boxMesh, shadow);

        let halo: THREE.Mesh | undefined;
        if (isGold || isBomb || isMystery) {
          halo = new THREE.Mesh(
            new THREE.RingGeometry(size * 0.68, size * 0.92, 24),
            new THREE.MeshBasicMaterial({
              color: isGold ? '#facc15' : isMystery ? '#22d3ee' : '#d946ef',
              side: THREE.DoubleSide,
              transparent: true,
              opacity: isGold ? 0.85 : isMystery ? 0.82 : 0.72,
              depthWrite: false,
            })
          );
          halo.rotation.x = -Math.PI / 2;
          halo.position.y = 0.04;
          group.add(halo);
        }

        this.scene.add(group);
        item = { group, boxMesh, boxMat, kind, halo };
        this.crateMeshes.set(c.id, item);
      }
      const isGold = kind === 'golden';
      const isBomb = kind === 'ink-bomb';
      const isMystery = kind === 'mystery';
      const baseHalf = isGold ? 0.86 : isMystery ? 0.83 : 0.78;
      const flash = c.hitFlashMs > 0;
      const dropProg = c.spawnDropMs ? Math.min(1, c.spawnDropMs / 650) : 0;
      const dropY = dropProg * dropProg * 9.5;
      const wobble = flash
        ? Math.sin(elapsedMs * 0.09) * 0.16
        : isGold || isMystery
          ? Math.sin(elapsedMs * 0.0036 + c.x) * 0.055
          : 0;
      const bobY = isMystery ? Math.sin(elapsedMs * 0.0048 + c.z) * 0.07 : 0;
      const squash = flash ? 1.0 + (c.hitFlashMs / 200) * 0.14 : 1.0;
      item.group.position.set(c.x, 0, c.z);
      item.boxMesh.position.y = baseHalf + dropY + bobY;
      item.boxMesh.rotation.z = wobble;
      item.boxMesh.rotation.y = isGold
        ? elapsedMs * 0.0005
        : isMystery
          ? elapsedMs * 0.0012
          : 0;
      item.boxMesh.scale.set(squash, 2 - squash, squash);
      if (item.halo) {
        const freq = isBomb && c.hp <= 22 ? 0.022 : isMystery ? 0.0085 : 0.0065;
        const pulse = 1 + Math.sin(elapsedMs * freq + c.x) * 0.16;
        item.halo.scale.setScalar(pulse);
        (item.halo.material as THREE.MeshBasicMaterial).opacity =
          isBomb && c.hp <= 22
            ? 0.92
            : isGold || isMystery
              ? 0.72 + Math.sin(elapsedMs * 0.006) * 0.18
              : 0.58;
      }
      if (flash) {
        item.boxMat.emissive.set('#fef08a');
        item.boxMat.emissiveIntensity = 0.7;
      } else if (isGold) {
        item.boxMat.emissive.set('#f59e0b');
        item.boxMat.emissiveIntensity = 0.18 + Math.sin(elapsedMs * 0.005 + c.z) * 0.08;
      } else if (isMystery) {
        item.boxMat.emissive.set('#22d3ee');
        item.boxMat.emissiveIntensity = 0.28 + Math.sin(elapsedMs * 0.007 + c.x) * 0.12;
      } else if (isBomb && c.hp <= 22) {
        item.boxMat.emissive.set('#d946ef');
        item.boxMat.emissiveIntensity = 0.35 + Math.sin(elapsedMs * 0.024) * 0.25;
      } else {
        item.boxMat.emissive.set('#000000');
        item.boxMat.emissiveIntensity = 0;
      }
    }
  }

  private syncHazards(hazards: HazardEntity[], elapsedMs: number): void {
    const activeIds = new Set(hazards.map((h) => h.id));
    for (const [id, item] of this.hazardMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(item.group);
        this.disposeGroupSafe(item.group);
        this.hazardMeshes.delete(id);
      }
    }

    for (const hz of hazards) {
      let item = this.hazardMeshes.get(hz.id);
      if (!item) {
        const isBossSlam = hz.kind === 'boss-slam';
        const group = new THREE.Group();
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.84, 1.0, 32),
          new THREE.MeshBasicMaterial({
            color: isBossSlam ? '#e879f9' : '#ef4444',
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.94,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.05;
        const fillDisk = new THREE.Mesh(
          new THREE.CircleGeometry(1.0, 32),
          new THREE.MeshBasicMaterial({
            color: isBossSlam ? '#7e22ce' : '#dc2626',
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.36,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          })
        );
        fillDisk.rotation.x = -Math.PI / 2;
        fillDisk.position.y = 0.04;
        const comet = new THREE.Mesh(
          new THREE.DodecahedronGeometry(isBossSlam ? 1.12 : 0.85, 0),
          new THREE.MeshStandardMaterial({
            color: isBossSlam ? '#1e1b4b' : '#4c1d95',
            emissive: isBossSlam ? '#d946ef' : '#ef4444',
            emissiveIntensity: 0.95,
            roughness: 0.2,
          })
        );
        comet.position.y = 22;
        group.add(ring, fillDisk, comet);
        this.scene.add(group);
        item = { group, fillDisk, comet, ring };
        this.hazardMeshes.set(hz.id, item);
      }
      const prog = Math.max(0, Math.min(1, 1 - hz.delayMs / Math.max(1, hz.maxDelayMs)));
      item.group.position.set(hz.x, 0, hz.z);
      item.ring.scale.setScalar(hz.radius * (1 + Math.sin(elapsedMs * 0.024) * 0.04));
      item.fillDisk.scale.setScalar(Math.max(0.08, hz.radius * prog));
      (item.fillDisk.material as THREE.MeshBasicMaterial).opacity = 0.18 + prog * 0.42;
      item.comet.position.y = (1 - prog * prog) * 24 + 0.6;
      item.comet.rotation.set(elapsedMs * 0.012, elapsedMs * 0.016, 0);
    }
  }

  private syncHotZone(hz: HotZoneState | null, yourTeamId: number, t: number): void {
    if (
      !this.hotZoneGroup ||
      !this.hotZoneOuterRing ||
      !this.hotZoneFillDisk ||
      !this.hotZoneBeam
    ) {
      return;
    }
    if (!hz) {
      this.hotZoneGroup.visible = false;
      return;
    }
    this.hotZoneGroup.visible = true;
    this.hotZoneGroup.position.set(hz.x, 0, hz.z);

    const colorHex = hz.contested
      ? '#f97316'
      : hz.capturingTeamId === yourTeamId
        ? '#22c55e'
        : hz.capturingTeamId !== null
          ? '#ef4444'
          : '#facc15';

    const progFrac = Math.max(0, Math.min(1, hz.progress / 100));
    const outerPulse = hz.radius * (1 + Math.sin(t * 4.6) * 0.024);
    const fillRadius = Math.max(0.14, hz.radius * progFrac);

    this.hotZoneOuterRing.scale.set(outerPulse, outerPulse, 1);
    const outerMat = this.hotZoneOuterRing.material as THREE.MeshBasicMaterial;
    outerMat.color.set(colorHex);
    outerMat.opacity = hz.contested ? 0.78 + Math.sin(t * 14) * 0.2 : 0.92;

    this.hotZoneFillDisk.scale.set(fillRadius, fillRadius, 1);
    const fillMat = this.hotZoneFillDisk.material as THREE.MeshBasicMaterial;
    fillMat.color.set(colorHex);
    fillMat.opacity = progFrac > 0.01 ? 0.22 + progFrac * 0.26 : 0.1;

    this.hotZoneBeam.scale.set(hz.radius, 1, hz.radius);
    this.hotZoneBeam.rotation.y = t * 0.45;
    const beamMat = this.hotZoneBeam.material as THREE.MeshBasicMaterial;
    beamMat.color.set(colorHex);
    beamMat.opacity = 0.09 + 0.06 * Math.sin(t * 5.2) + progFrac * 0.14;
  }

  private syncPickups(pickups: MapPickupEntity[], elapsedMs: number): void {
    const activeIds = new Set(pickups.map((p) => p.id));
    for (const [id, mesh] of this.pickupMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.disposeGroupSafe(mesh);
        this.pickupMeshes.delete(id);
      }
    }

    for (const pk of pickups) {
      let grp = this.pickupMeshes.get(pk.id);
      if (!grp) {
        grp = new THREE.Group();
        grp.userData.kind = pk.kind;

        if (pk.kind === 'cube') {
          // Highly visible Power Cube with painted lightning texture, dark frame, glowing light pillar, pulsing double halo & orbiting sparks!
          const cubeGeo = new THREE.BoxGeometry(1.14, 1.14, 1.14);
          const cubeMesh = new THREE.Mesh(
            cubeGeo,
            new THREE.MeshStandardMaterial({
              map: this.powerCubeTex,
              emissive: '#10b981',
              emissiveIntensity: 0.55,
              roughness: 0.22,
              metalness: 0.12,
            })
          );
          cubeMesh.name = 'spinCore';
          const edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(cubeGeo),
            new THREE.LineBasicMaterial({ color: '#022c22' })
          );
          cubeMesh.add(edges);

          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.58, 7.8, 12, 1, true),
            new THREE.MeshBasicMaterial({
              color: '#34d399',
              transparent: true,
              opacity: 0.22,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          beam.position.y = 3.4;
          beam.name = 'beam';

          const ringOuter = new THREE.Mesh(
            new THREE.RingGeometry(0.86, 1.18, 24),
            new THREE.MeshBasicMaterial({
              color: '#10b981',
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.85,
              depthWrite: false,
            })
          );
          ringOuter.rotation.x = -Math.PI / 2;
          ringOuter.position.y = -0.45;
          ringOuter.name = 'ringOuter';

          const ringInner = new THREE.Mesh(
            new THREE.RingGeometry(0.42, 0.64, 20),
            new THREE.MeshBasicMaterial({
              color: '#fef08a',
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.78,
              depthWrite: false,
            })
          );
          ringInner.rotation.x = -Math.PI / 2;
          ringInner.position.y = -0.44;

          const sparksGrp = new THREE.Group();
          sparksGrp.name = 'sparks';
          const sparkMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
          for (const s of [-1, 1]) {
            const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), sparkMat);
            sp.userData.sharedMat = s === 1;
            sp.position.set(s * 0.96, s * 0.18, 0);
            sparksGrp.add(sp);
          }

          grp.add(cubeMesh, beam, ringOuter, ringInner, sparksGrp);
        } else {
          const color =
            pk.kind === 'heal'
              ? '#22c55e'
              : pk.kind === 'speed'
                ? '#06b6d4'
                : pk.kind === 'shield'
                  ? '#38bdf8'
                  : '#3b82f6';
          const geo =
            pk.kind === 'heal'
              ? new THREE.CylinderGeometry(0.48, 0.48, 0.34, 12)
              : pk.kind === 'speed'
                ? new THREE.ConeGeometry(0.44, 0.96, 6)
                : pk.kind === 'shield'
                  ? new THREE.OctahedronGeometry(0.56, 0)
                  : new THREE.OctahedronGeometry(0.48);
          const mesh = new THREE.Mesh(
            geo,
            new THREE.MeshStandardMaterial({
              color,
              emissive: color,
              emissiveIntensity: 0.42,
              roughness: 0.28,
            })
          );
          mesh.name = 'spinCore';
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.56, 0.76, 20),
            new THREE.MeshBasicMaterial({
              color,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.7,
              depthWrite: false,
            })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = -0.4;
          grp.add(mesh, ring);
        }
        this.scene.add(grp);
        this.pickupMeshes.set(pk.id, grp);
      }

      const bob = Math.sin(elapsedMs * 0.0055 + pk.x * 0.9 + pk.z * 0.5) * (pk.kind === 'cube' ? 0.24 : 0.16);
      grp.position.set(pk.x, pk.y + (pk.kind === 'cube' ? 0.35 : 0.08) + bob, pk.z);
      const core = grp.children[0];
      core.rotation.y = elapsedMs * (pk.kind === 'cube' ? 0.0028 : 0.0032);
      if (pk.kind === 'cube') {
        core.rotation.x = Math.sin(elapsedMs * 0.003 + pk.z) * 0.22;
        const pulse = 1 + Math.sin(elapsedMs * 0.007 + pk.x) * 0.16;
        const ringOuter = grp.getObjectByName('ringOuter');
        if (ringOuter) ringOuter.scale.setScalar(pulse);
        const beam = grp.getObjectByName('beam') as THREE.Mesh | undefined;
        if (beam) {
          (beam.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(elapsedMs * 0.006 + pk.x) * 0.08;
        }
        const sparks = grp.getObjectByName('sparks');
        if (sparks) sparks.rotation.y = -elapsedMs * 0.005;
      }
    }
  }

  private syncProjectiles(projectiles: ProjectileEntity[], elapsedMs: number): void {
    const activeIds = new Set(projectiles.map((p) => p.id));
    for (const [id, vis] of this.projectileMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(vis.group);
        this.disposeGroupSafe(vis.group);
        this.projectileMeshes.delete(id);
      }
    }

    for (const p of projectiles) {
      let vis = this.projectileMeshes.get(p.id);
      if (!vis) {
        const ownerRig = p.ownerSlot > 0 ? this.fighterRigs.get(p.ownerSlot) : undefined;
        const projTheme = p.skinId
          ? getSkinTheme(p.fighterId || ownerRig?.fighterId || '', p.skinId)
          : ownerRig && isNonDefaultTheme(ownerRig.skinTheme)
            ? ownerRig.skinTheme
            : null;
        vis = buildProjectileVisual(p, this.attackTex, projTheme);
        this.scene.add(vis.group);
        this.projectileMeshes.set(p.id, vis);
      }

      vis.group.position.set(p.x, Math.max(0.38, p.y), p.z);
      const heading = Math.atan2(p.vx, p.vz);
      if (p.kind === 'carrot' && Math.abs(p.vy) > 1) {
        vis.group.rotation.set(Math.PI / 2, heading, 0);
      } else {
        vis.group.rotation.set(0, heading, 0);
      }

      if (vis.spinPart) {
        if (p.kind === 'shuriken' || p.kind === 'triangle' || p.kind === 'boss-orb') {
          vis.spinPart.rotation.y = elapsedMs * (p.kind === 'shuriken' ? 0.036 : 0.022);
        } else if (p.kind === 'beam' && p.isTwinBeam) {
          vis.spinPart.rotation.z = elapsedMs * 0.012;
          const pulse = 1 + Math.sin(elapsedMs * 0.045) * 0.14;
          vis.spinPart.scale.set(pulse, pulse, 1);
        } else if (p.kind === 'rune') {
          vis.spinPart.rotation.z = elapsedMs * 0.018;
        } else {
          vis.spinPart.rotation.z = elapsedMs * 0.024;
        }
      }
      if (vis.ringPart) {
        if (p.kind === 'rune') {
          vis.ringPart.rotation.set(elapsedMs * 0.012, elapsedMs * 0.02, 0);
        } else if (p.kind === 'beam' && p.isTwinBeam) {
          vis.ringPart.rotation.z = -elapsedMs * 0.022;
          const rPulse = 1 + Math.cos(elapsedMs * 0.04) * 0.16;
          vis.ringPart.scale.set(rPulse, rPulse, 1);
        } else if (p.kind === 'beam') {
          vis.ringPart.rotation.z = elapsedMs * 0.025;
        } else {
          vis.ringPart.rotation.z = -elapsedMs * 0.018;
        }
      }
      if (vis.addonPart) {
        vis.addonPart.rotation.z = elapsedMs * 0.022;
        vis.addonPart.rotation.y = elapsedMs * 0.015;
      }
      // Kinetic glowing trail puffs for fast moving attacks
      const pSpeedSq = p.vx * p.vx + p.vz * p.vz;
      if (pSpeedSq > 16 && Math.random() < (p.kind === 'beam' || p.isBoom ? 0.55 : 0.28)) {
        this.spawnDustPuff(
          p.x + (Math.random() - 0.5) * 0.28,
          Math.max(0.35, p.y) + (Math.random() - 0.5) * 0.2,
          p.z + (Math.random() - 0.5) * 0.28,
          -p.vx * 0.06,
          0.35 + Math.random() * 0.55,
          -p.vz * 0.06,
          p.color || '#facc15',
          Math.min(1.05, Math.max(0.42, p.radius * 0.82)),
          0.22 + Math.random() * 0.1
        );
      }
    }
  }

  private syncEffects(effects: ArenaEffectEntity[]): void {
    const activeIds = new Set(effects.map((e) => e.id));
    for (const [id, item] of this.effectMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(item.group);
        this.disposeGroupSafe(item.group);
        this.effectMeshes.delete(id);
      }
    }

    const addFlatPlane = (
      group: THREE.Group,
      mats: THREE.MeshBasicMaterial[],
      size: number,
      map: THREE.Texture,
      color: string,
      opacity: number,
      yOff: number,
      additive = true
    ): THREE.Mesh => {
      const mat = new THREE.MeshBasicMaterial({
        color,
        ...(map ? { map } : {}),
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      mats.push(mat);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = yOff;
      group.add(mesh);
      return mesh;
    };

    for (const fx of effects) {
      if (fx.kind === 'damage') continue;
      let item = this.effectMeshes.get(fx.id);
      if (!item) {
        const group = new THREE.Group();
        const mats: THREE.MeshBasicMaterial[] = [];
        const kind = fx.kind || 'ring';
        const fxRig = fx.ownerSlot > 0 ? this.fighterRigs.get(fx.ownerSlot) : undefined;
        const rawFxTheme = fx.skinId
          ? getSkinTheme(fx.fighterId || fxRig?.fighterId || '', fx.skinId)
          : fxRig && isNonDefaultTheme(fxRig.skinTheme)
            ? fxRig.skinTheme
            : null;
        const themedFx = isNonDefaultTheme(rawFxTheme) ? rawFxTheme : null;

        if (kind === 'twin-beam-flash') {
          // Helper builds a unit-length (z: 0 -> 1) horizontal ribbon with UV.x along +Z
          const makeCorridorGeo = (width: number) => {
            const g = new THREE.PlaneGeometry(1, width);
            g.rotateX(-Math.PI / 2);
            g.rotateY(-Math.PI / 2);
            g.translate(0, 0, 0.5);
            return g;
          };
          const makeCorridorMat = (
            color: string,
            baseOpacity: number,
            map?: THREE.Texture
          ): THREE.MeshBasicMaterial => {
            const m = new THREE.MeshBasicMaterial({
              color,
              ...(map ? { map } : {}),
              transparent: true,
              opacity: baseOpacity,
              side: THREE.DoubleSide,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -3,
              polygonOffsetUnits: -1,
            });
            m.userData.baseOpacity = baseOpacity;
            mats.push(m);
            return m;
          };

          // Dark contrast sheath (floor shadow + beam-height backing) so beam pops on bright paper
          const darkMat = makeCorridorMat(themedFx ? themedFx.darkColor : '#1e1b4b', 0.78);
          const floorStrip = new THREE.Mesh(makeCorridorGeo(3.9), darkMat);
          floorStrip.position.y = -Math.min(0.86, Math.max(0.1, fx.y - 0.09));
          const midBack = new THREE.Mesh(makeCorridorGeo(3.45), darkMat);
          midBack.userData.sharedMat = true;
          midBack.position.y = -0.04;
          group.add(floorStrip, midBack);

          // Twin parallel energetic laser ribbons
          const twinGeo = makeCorridorGeo(1.18);
          const leftMat = makeCorridorMat(
            themedFx ? themedFx.primaryColor : '#a855f7',
            0.98,
            this.attackTex.beamStripe
          );
          const rightMat = makeCorridorMat(
            themedFx ? themedFx.glowColor : '#06b6d4',
            0.98,
            this.attackTex.beamStripe
          );
          const leftRib = new THREE.Mesh(twinGeo, leftMat);
          leftRib.position.set(-0.62, 0.02, 0);
          const rightRib = new THREE.Mesh(twinGeo, rightMat);
          rightRib.userData.sharedGeo = true;
          rightRib.position.set(0.62, 0.02, 0);
          group.add(leftRib, rightRib);

          // Blazing white center flash (horizontal + vertical fin for steep-angle shots)
          const coreMat = makeCorridorMat('#ffffff', 0.96);
          const coreH = new THREE.Mesh(makeCorridorGeo(0.72), coreMat);
          coreH.position.y = 0.06;
          const coreVGeo = new THREE.PlaneGeometry(1, 1.05);
          coreVGeo.rotateY(-Math.PI / 2);
          coreVGeo.translate(0, 0, 0.5);
          const coreV = new THREE.Mesh(coreVGeo, coreMat);
          coreV.userData.sharedMat = true;
          coreV.position.y = 0.06;
          group.add(coreH, coreV);

          // Crisp muzzle starburst planes perpendicular to +Z (unaffected by Z length scaling)
          const haloMat = makeCorridorMat(
            themedFx ? themedFx.primaryColor : '#9333ea',
            0.78,
            this.attackTex.starburst
          );
          const halo = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), haloMat);
          halo.position.z = 0.004;
          const muzzleMat = makeCorridorMat(
            themedFx ? themedFx.secondaryColor : '#fef08a',
            0.98,
            this.attackTex.starburst
          );
          const muzzle = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), muzzleMat);
          muzzle.position.z = 0.01;
          group.add(halo, muzzle);
        } else if (kind === 'portal-warp') {
          const beamMat = new THREE.MeshBasicMaterial({
            color: fx.color,
            map: this.attackTex.beamStripe,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          mats.push(beamMat);
          const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.78, 3.0, 16, 1, true), beamMat);
          cyl.position.y = 0.95;
          group.add(cyl);
          addFlatPlane(
            group,
            mats,
            2.3,
            this.attackTex.spiralAura,
            themedFx ? themedFx.glowColor : fx.color,
            0.9,
            -0.65,
            true
          );
        } else if (kind === 'slash-wave') {
          const arc = addFlatPlane(
            group,
            mats,
            2.35,
            this.attackTex.slashBrush,
            themedFx ? themedFx.glowColor : fx.color,
            0.94,
            0.08,
            !themedFx
          );
          arc.rotation.z = (fx.ownerSlot * 1.1) % (Math.PI * 2);
          addFlatPlane(
            group,
            mats,
            1.85,
            this.attackTex.softGlow,
            themedFx ? themedFx.secondaryColor : '#ffffff',
            0.55,
            0.05,
            true
          );
        } else if (kind === 'hyper-burst') {
          addFlatPlane(group, mats, 2.6, this.attackTex.spiralAura, '#f0abfc', 0.95, 0.06, true);
          addFlatPlane(group, mats, 2.3, this.attackTex.shockwaveRing, '#facc15', 0.92, 0.1, true);
          const starMat = new THREE.MeshBasicMaterial({
            color: '#fef08a',
            map: this.attackTex.starburst,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          mats.push(starMat);
          const star = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), starMat);
          star.position.y = 0.85;
          group.add(star);
        } else if (kind === 'boss-slam') {
          addFlatPlane(group, mats, 2.25, this.attackTex.inkSplat, '#581c87', 0.88, 0.03, false);
          addFlatPlane(group, mats, 2.4, this.attackTex.shockwaveRing, '#e879f9', 0.94, 0.08, true);
          addFlatPlane(group, mats, 1.75, this.attackTex.starburst, '#facc15', 0.85, 0.12, true);
        } else if (kind === 'mystery-pop') {
          addFlatPlane(group, mats, 2.2, this.attackTex.starburst, '#22d3ee', 0.95, 0.08, true);
          addFlatPlane(group, mats, 2.35, this.attackTex.shockwaveRing, '#a855f7', 0.88, 0.05, true);
          const shardMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.9, depthWrite: false });
          mats.push(shardMat);
          const shardGeo = new THREE.OctahedronGeometry(0.18);
          for (let s = 0; s < 6; s++) {
            const a = (s / 6) * Math.PI * 2;
            const sh = new THREE.Mesh(shardGeo, shardMat);
            sh.userData.sharedGeo = s > 0;
            sh.userData.sharedMat = s > 0;
            sh.position.set(Math.cos(a) * 0.72, 0.25 + (s % 2) * 0.28, Math.sin(a) * 0.72);
            group.add(sh);
          }
        } else if (kind === 'ricochet') {
          addFlatPlane(group, mats, 1.75, this.attackTex.starburst, fx.color, 0.95, 0.04, true);
          addFlatPlane(group, mats, 1.45, this.attackTex.shockwaveRing, '#ffffff', 0.82, 0.02, true);
        } else if (
          kind === 'burst' ||
          kind === 'crate-hit' ||
          kind === 'crate-break' ||
          kind === 'meteor-boom' ||
          kind === 'ink-boom' ||
          kind === 'zone-burst' ||
          kind === 'bounty'
        ) {
          const canThemeBurst =
            Boolean(themedFx) && (kind === 'burst' || kind === 'ink-boom' || kind === 'meteor-boom');
          const burstColor = canThemeBurst && themedFx ? themedFx.glowColor : fx.color;
          if (kind === 'ink-boom' || kind === 'meteor-boom' || kind === 'burst') {
            addFlatPlane(
              group,
              mats,
              kind === 'burst' ? 1.85 : 2.35,
              this.attackTex.inkSplat,
              canThemeBurst && themedFx ? themedFx.primaryColor : fx.color,
              kind === 'burst' ? 0.52 : 0.86,
              -0.58,
              false
            );
          }
          addFlatPlane(
            group,
            mats,
            kind === 'ink-boom' ? 2.55 : kind === 'meteor-boom' ? 2.4 : 2.05,
            this.attackTex.starburst,
            burstColor,
            0.96,
            0.08,
            !canThemeBurst
          );
          addFlatPlane(
            group,
            mats,
            kind === 'ink-boom' ? 2.65 : 1.95,
            this.attackTex.spiralAura,
            canThemeBurst && themedFx ? themedFx.secondaryColor : '#fef08a',
            0.68,
            0.12,
            true
          );
          const shardMat = new THREE.MeshBasicMaterial({
            color: kind === 'crate-break' ? '#fde047' : burstColor,
            transparent: true,
            opacity: 0.94,
            depthWrite: false,
          });
          mats.push(shardMat);
          const shardGeo = new THREE.TetrahedronGeometry(0.24);
          const shardCount =
            kind === 'ink-boom' || kind === 'bounty' || kind === 'zone-burst' || kind === 'crate-break' || kind === 'meteor-boom'
              ? 8
              : 6;
          for (let s = 0; s < shardCount; s++) {
            const a = (s / shardCount) * Math.PI * 2;
            const shard = new THREE.Mesh(shardGeo, shardMat);
            shard.userData.sharedGeo = s > 0;
            shard.userData.sharedMat = s > 0;
            shard.position.set(Math.cos(a) * 0.78, (s % 2) * 0.34, Math.sin(a) * 0.78);
            shard.rotation.set(s * 0.7, s * 1.1, s * 0.5);
            group.add(shard);
          }
          addFlatPlane(
            group,
            mats,
            kind === 'ink-boom' || kind === 'meteor-boom' ? 2.65 : 2.25,
            this.attackTex.shockwaveRing,
            burstColor,
            0.92,
            -0.48,
            !canThemeBurst
          );
          if (kind === 'ink-boom' || kind === 'meteor-boom' || kind === 'bounty' || kind === 'zone-burst') {
            addFlatPlane(
              group,
              mats,
              1.65,
              this.attackTex.shockwaveRing,
              '#ffffff',
              0.84,
              -0.36,
              true
            );
          }
        } else if (kind === 'dust') {
          const dustMat = new THREE.MeshBasicMaterial({
            color: themedFx ? themedFx.trailColor : fx.color,
            map: this.attackTex.softGlow,
            transparent: true,
            opacity: 0.62,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          mats.push(dustMat);
          const puffGeo = new THREE.PlaneGeometry(0.75, 0.75);
          puffGeo.rotateX(-Math.PI / 2);
          for (let s = -1; s <= 1; s++) {
            const puff = new THREE.Mesh(puffGeo, dustMat);
            puff.userData.sharedGeo = s > -1;
            puff.userData.sharedMat = s > -1;
            puff.position.set(s * 0.26, Math.abs(s) * 0.04, s * 0.14);
            group.add(puff);
          }
        } else {
          const ringColor = themedFx ? themedFx.glowColor : fx.color;
          const useNormalRing =
            Boolean(themedFx) ||
            fx.color === '#9333ea' ||
            fx.color === '#7c3aed' ||
            fx.color === '#06b6d4' ||
            fx.color === '#f97316';
          addFlatPlane(
            group,
            mats,
            2.1,
            this.attackTex.shockwaveRing,
            ringColor,
            useNormalRing ? 0.92 : 0.88,
            0.04,
            !useNormalRing
          );
          if (!useNormalRing) {
            addFlatPlane(group, mats, 1.35, this.attackTex.softGlow, '#ffffff', 0.56, 0.06, true);
          }
        }

        this.scene.add(group);
        item = { group, mats, maxLife: fx.maxLifeMs, kind };
        this.effectMeshes.set(fx.id, item);
      }

      const progress = Math.max(0, Math.min(1, 1 - fx.lifeMs / Math.max(1, item.maxLife)));
      if (item.kind === 'twin-beam-flash') {
        const yaw = typeof fx.angle === 'number' ? Math.atan2(Math.cos(fx.angle), Math.sin(fx.angle)) : 0;
        const wScale = Math.max(0.14, 1.32 - progress * 1.14);
        item.group.position.set(fx.x, Math.max(0.2, fx.y), fx.z);
        item.group.rotation.set(0, yaw, 0);
        item.group.scale.set(wScale, 1, fx.radius);
        const fade = Math.pow(Math.max(0, 1 - progress), 0.65);
        for (let mi = 0; mi < item.mats.length; mi++) {
          const baseOp = typeof item.mats[mi].userData.baseOpacity === 'number' ? item.mats[mi].userData.baseOpacity : 0.9;
          item.mats[mi].opacity = baseOp * fade;
        }
        continue;
      }

      const scale = Math.max(0.3, fx.radius * (0.42 + progress * 0.98));
      item.group.position.set(
        fx.x,
        Math.max(0.09, (item.kind === 'boss-slam' ? 0.09 : fx.y) + (item.kind === 'dust' ? progress * 0.35 : 0)),
        fx.z
      );
      if (item.kind === 'portal-warp') {
        item.group.scale.set(0.65 + progress * 1.15, 1.45 - progress * 0.5, 0.65 + progress * 1.15);
        item.group.rotation.y = progress * 8;
      } else if (item.kind === 'hyper-burst') {
        item.group.scale.setScalar(Math.max(0.6, fx.radius * (0.5 + progress * 1.25)));
        item.group.rotation.y = progress * 9.5;
      } else {
        item.group.scale.setScalar(scale);
        if (
          item.kind === 'burst' ||
          item.kind === 'ink-boom' ||
          item.kind === 'bounty' ||
          item.kind === 'mystery-pop' ||
          item.kind === 'ricochet' ||
          item.kind === 'slash-wave'
        ) {
          item.group.rotation.y = progress * 6.0;
        }
      }
      const alpha = Math.max(0, (item.kind === 'dust' ? 0.58 : 0.9) * (1 - progress));
      for (let mi = 0; mi < item.mats.length; mi++) {
        item.mats[mi].opacity = mi === 0 ? alpha : alpha * 0.78;
      }
    }
  }

  private syncInkBoss(boss: InkBossState | null, t: number): void {
    if (!boss) {
      if (this.inkBossVisual) {
        this.scene.remove(this.inkBossVisual.group);
        this.disposeGroupSafe(this.inkBossVisual.group);
        this.inkBossVisual = null;
      }
      return;
    }
    if (!this.inkBossVisual) {
      this.inkBossVisual = buildInkBossMesh(this.attackTex);
      this.scene.add(this.inkBossVisual.group);
    }
    const vis = this.inkBossVisual;
    vis.group.position.set(boss.x, 0, boss.z);
    const pulse = Math.sin(t * 5.4);
    vis.body.scale.set(1 + pulse * 0.065, 1 - pulse * 0.08, 1 + pulse * 0.065);
    vis.body.rotation.y = Math.atan2(Math.cos(boss.facingAngle), Math.sin(boss.facingAngle));
    vis.crown.position.y = 2.48 + Math.sin(t * 6.5) * 0.1;
    vis.crown.rotation.z = -0.18 + Math.sin(t * 3.1) * 0.09;
    vis.orbiters.rotation.y = t * 1.95;
    vis.orbiters.position.y = 1.45 + Math.sin(t * 3.8) * 0.14;
    vis.ring.rotation.z = -t * 2.2;
    vis.ring.scale.setScalar(1 + Math.sin(t * 4.6) * 0.08);
    if (boss.hitFlashMs > 0) {
      vis.bodyMat.color.set('#f5d0fe');
      vis.bodyMat.emissive.set('#e879f9');
      vis.bodyMat.emissiveIntensity = 1.25;
    } else {
      vis.bodyMat.color.set('#1e1b4b');
      vis.bodyMat.emissive.set('#581c87');
      vis.bodyMat.emissiveIntensity = 0.45;
    }
  }

  public update(
    state: MatchState,
    yourSlot: number,
    dtSec: number
  ): {
    fighterLabels: ProjectedFighterLabel[];
    effectLabels: ProjectedEffectLabel[];
    crateLabels: ProjectedCrateLabel[];
    pickupLabels: ProjectedPickupLabel[];
  } {
    if (this.disposed || this.contextLost) {
      return { fighterLabels: [], effectLabels: [], crateLabels: [], pickupLabels: [] };
    }
    const t = state.elapsedMs * 0.001;
    const you = state.fighters.find((f) => f.slot === yourSlot) || state.fighters[0];
    const yourTeamId = you ? you.teamId : 1;

    // Scroll speed-boost chevrons, animated attack textures & pulse bounce rings
    if (this.speedPadTex) {
      this.speedPadTex.offset.y = -t * 2.1;
    }
    this.attackTex.beamStripe.offset.x = -t * 4.2;
    this.attackTex.beamStripe.offset.y = -t * 2.4;
    this.attackTex.shieldHex.offset.y = t * 0.45;
    for (let i = 0; i < this.bounceRings.length; i++) {
      const s = 1 + Math.sin(t * 5.2 + i) * 0.14;
      this.bounceRings[i].scale.setScalar(s);
    }
    for (let i = 0; i < this.portals.length; i++) {
      const p = this.portals[i];
      p.disc.rotation.z = t * 2.4 * (i % 2 === 0 ? 1 : -1);
      p.ring.position.y = 0.16 + Math.sin(t * 4.0 + i) * 0.07;
      p.ring.scale.setScalar(1 + Math.sin(t * 3.5 + i) * 0.06);
      const charging = you && you.hp > 0 && you.portalId === p.id && you.portalChargeMs > 0;
      p.chargeRing.visible = Boolean(charging);
      if (charging && you) {
        const cp = Math.min(1, you.portalChargeMs / 750);
        p.chargeRing.scale.setScalar(0.3 + cp * 0.95);
        (p.chargeRing.material as THREE.MeshBasicMaterial).opacity = 0.55 + cp * 0.4;
      }
    }
    this.syncHotZone(state.hotZone || null, yourTeamId, t);

    // Smooth camera tracking scaled for the expansive 136 x 96 arena
    if (you) {
      const targetX = THREE.MathUtils.clamp(you.x * 0.88, -52.0, 52.0);
      const targetZ = THREE.MathUtils.clamp(you.z * 0.84, -36.5, 36.5);
      this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, targetX, 7.2, dtSec);
      this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, targetZ, 7.2, dtSec);
      this.camTarget.y = 0.85;

      // Dynamic shadow frustum tracks the player so cast shadows stay razor-sharp across the entire map
      const kxOff =
        this.mapId === 'biurko'
          ? 30
          : this.mapId === 'dojo'
            ? -24
            : this.mapId === 'boisko'
              ? 28
              : this.mapId === 'laboratorium'
                ? -26
                : 26;
      const kyOff =
        this.mapId === 'biurko' ? 44 : this.mapId === 'dojo' || this.mapId === 'boisko' ? 46 : 48;
      const kzOff =
        this.mapId === 'biurko' || this.mapId === 'laboratorium' ? 24 : this.mapId === 'dojo' ? 28 : 26;
      this.keyLight.target.position.set(this.camTarget.x, 0, this.camTarget.z);
      this.keyLight.position.set(this.camTarget.x + kxOff, kyOff, this.camTarget.z + kzOff);
    }

    this.shakeStrength = Math.max(0, this.shakeStrength - dtSec * 2.2);
    const sx = (Math.random() - 0.5) * this.shakeStrength;
    const sz = (Math.random() - 0.5) * this.shakeStrength;

    const isMatchWon =
      state.status === 'finished' &&
      (state.winnerSlot !== null || state.winnerTeamId !== null);
    const introRatio = state.countdownMs > 0 ? Math.min(1, state.countdownMs / 3000) : 0;
    const victoryPull = isMatchWon ? 1 : 0;
    const camHeight = (21.8 + introRatio * 6.5) * (1 - victoryPull * 0.22);
    const camDist = (20.6 + introRatio * 4.8) * (1 - victoryPull * 0.24);
    const desiredFov = isMatchWon
      ? 42.5
      : you && you.speedBoostMs > 0
        ? 51.0
        : you && (you.hyperMs || 0) > 0
          ? 50.2
          : you && you.dashAnimMs > 0
            ? 49.4
            : you && you.attackAnimMs > 180
              ? 44.8
              : 46;
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 9.5, dtSec);
      this.camera.updateProjectionMatrix();
    }

    const orbitX = isMatchWon ? Math.sin(t * 0.65) * 4.8 : 0;
    const orbitZ = isMatchWon ? (Math.cos(t * 0.65) - 1) * 2.2 : 0;
    this.camera.position.set(
      this.camTarget.x + sx + orbitX,
      camHeight,
      this.camTarget.z + camDist + sz + orbitZ
    );
    this.camera.lookAt(this.camTarget.x, isMatchWon ? 1.05 : 0.6, this.camTarget.z);

    // Animate reticle spin & update faint aim-line without allocations
    if (this.aimReticle.visible && you && you.hp > 0 && state.status === 'fighting') {
      this.aimReticle.rotation.y = t * 2.6;
      this.aimLinePos[0] = you.x;
      this.aimLinePos[1] = you.y + 0.14;
      this.aimLinePos[2] = you.z;
      this.aimLinePos[3] = this.aimReticle.position.x;
      this.aimLinePos[4] = 0.09;
      this.aimLinePos[5] = this.aimReticle.position.z;
      (this.aimLine.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.aimLine.visible = true;
    } else {
      this.aimLine.visible = false;
    }

    if (this.ambientMotesMat) {
      this.ambientMotesMat.uniforms.uTime.value = t;
    }
    for (let i = 0; i < this.animatedLandmarks.length; i++) {
      const lm = this.animatedLandmarks[i];
      if (lm.kind === 'spin') {
        lm.obj.rotation.y = t * lm.speed + lm.phase;
        lm.obj.rotation.z = Math.sin(t * 0.9 + lm.phase) * 0.14;
        lm.obj.position.y = lm.baseY + Math.sin(t * 1.4 + lm.phase) * lm.amp;
      } else if (lm.kind === 'float') {
        lm.obj.position.y = lm.baseY + Math.sin(t * lm.speed + lm.phase) * lm.amp;
        lm.obj.rotation.y = t * 1.15 + lm.phase;
      } else if (lm.kind === 'sway') {
        lm.obj.rotation.z = Math.sin(t * lm.speed + lm.phase) * lm.amp;
      } else if (lm.kind === 'bounce') {
        lm.obj.position.y = lm.baseY + Math.abs(Math.sin(t * lm.speed + lm.phase)) * lm.amp;
        lm.obj.rotation.y = t * 1.4 + lm.phase;
      } else if (lm.kind === 'pulse') {
        const ps = 1 + Math.sin(t * lm.speed + lm.phase) * lm.amp;
        lm.obj.scale.setScalar(ps);
      } else if (lm.kind === 'orbit') {
        const ang = t * lm.speed + lm.phase;
        lm.obj.position.set(
          lm.baseX + Math.cos(ang) * lm.amp,
          lm.baseY + Math.sin(ang * 2) * 1.15,
          lm.baseZ + Math.sin(ang) * 4.5
        );
        lm.obj.rotation.y = -ang;
        lm.obj.rotation.z = Math.sin(ang * 2) * 0.24;
      }
    }
    for (let i = 0; i < this.dustPool.length; i++) {
      const p = this.dustPool[i];
      if (p.age < 0) continue;
      p.age += dtSec;
      if (p.age >= p.maxAge) {
        p.age = -1;
        p.mesh.visible = false;
        continue;
      }
      const u = p.age / p.maxAge;
      p.mesh.position.x += p.vx * dtSec * (1 - u * 0.55);
      p.mesh.position.y += p.vy * dtSec * (1 - u * 0.7);
      p.mesh.position.z += p.vz * dtSec * (1 - u * 0.55);
      p.mesh.scale.setScalar(p.baseScale * (0.55 + u * 1.2));
      p.mat.opacity = (1 - u) * (1 - u) * 0.62;
    }

    // Fade bush leaves semi-transparently when player stands inside
    for (const b of this.bushClusters) {
      const inside =
        you &&
        you.hp > 0 &&
        Math.abs(you.x - b.x) < b.w / 2 + 0.8 &&
        Math.abs(you.z - b.z) < b.d / 2 + 0.8;
      const targetOp = inside ? 0.36 : 0.92;
      for (const mat of b.materials) {
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOp, Math.min(1, dtSec * 10));
      }
    }

    // 4-layer animated storm (initial stormRadius on 136x96 arena is 86)
    if (state.fighters.length >= 3 && state.stormRadius < 86) {
      const r = Math.max(0.2, state.stormRadius);
      const alpha = THREE.MathUtils.clamp((86 - state.stormRadius) / 1.8, 0, 1);
      this.stormGroup.visible = true;
      this.stormGroundMat.uniforms.uRadius.value = state.stormRadius;
      this.stormGroundMat.uniforms.uTime.value = t;
      this.stormGroundMat.uniforms.uAlpha.value = alpha;
      this.stormSparksMat.uniforms.uRadius.value = r;
      this.stormSparksMat.uniforms.uTime.value = t;
      this.stormSparksMat.uniforms.uAlpha.value = alpha;
      this.stormWallOuter.scale.set(r, 1 + Math.sin(t * 2.2) * 0.04, r);
      this.stormWallInner.scale.set(r, 1 + Math.cos(t * 3.1) * 0.05, r);
      this.stormOuterTex.repeat.x = Math.max(4, Math.round(r * 0.16));
      this.stormInnerTex.repeat.x = Math.max(3, Math.round(r * 0.12));
      this.stormOuterTex.offset.x = (t * 0.09) % 1;
      this.stormInnerTex.offset.x = 1 - ((t * 0.21) % 1);
      this.stormOuterMat.opacity = (0.72 + Math.sin(t * 4.2) * 0.08) * alpha;
      this.stormInnerMat.opacity = (0.58 + Math.abs(Math.sin(t * 7.8)) * 0.28) * alpha;
    } else {
      this.stormGroup.visible = false;
    }

    // Sync fighters
    const fighterLabels: ProjectedFighterLabel[] = [];
    const w = this.renderer.domElement.clientWidth;
    const h = this.renderer.domElement.clientHeight;

    for (const f of state.fighters) {
      const rig = this.getOrCreateFighterRig(f, yourSlot, yourTeamId);

      // Dead & finished death animation -> hide
      if (f.hp <= 0 && f.dyingMs <= 0) {
        rig.group.visible = false;
        continue;
      }

      // KO Death Tumble & Shrink Animation!
      if (f.hp <= 0 && f.dyingMs > 0) {
        rig.group.visible = true;
        rig.group.position.set(f.x, f.y, f.z);
        rig.shieldMesh.visible = false;
        rig.auraMesh.visible = false;
        rig.hyperAura.visible = false;
        rig.frostShell.visible = false;
        rig.speedRing.visible = false;
        rig.cubeOrbsGroup.visible = false;
        rig.stunRing.visible = false;
        rig.bountyCrown.visible = false;
        rig.slashArc.visible = false;
        rig.slashEcho.visible = false;
        rig.playerRing.visible = false;
        rig.ringBacker.visible = false;
        rig.aimArrow.visible = false;
        rig.contactShadow.visible = false;
        rig.bodyWrapper.scale.setScalar(1.16);

        const prog = Math.max(0, Math.min(1, 1 - f.dyingMs / 920));
        const sc = Math.max(0.14, 1 - prog * 0.86);
        rig.bodyGroup.scale.setScalar(sc);
        rig.bodyGroup.position.set(0, Math.sin(prog * Math.PI) * 0.55, 0);
        rig.bodyGroup.rotation.z = prog * 1.52;
        rig.bodyGroup.rotation.y += dtSec * 15;
        rig.hitMaterials.forEach((mat) => {
          mat.color.set('#f87171');
          mat.emissive.set('#ef4444');
          mat.emissiveIntensity = 0.55 * (1 - prog);
        });
        continue;
      }

      rig.playerRing.visible = true;
      rig.ringBacker.visible = this.visualSettings.fighterHighlight;
      rig.aimArrow.visible = true;
      rig.contactShadow.visible = true;
      rig.contactShadow.position.y = -f.y + 0.025;
      rig.ringBacker.position.y = -f.y + 0.032;
      rig.playerRing.position.y = -f.y + 0.048;
      rig.aimArrow.position.set(
        Math.cos(f.facingAngle) * 1.24,
        -f.y + 0.055,
        Math.sin(f.facingAngle) * 1.24
      );
      rig.aimArrow.rotation.y = Math.atan2(Math.cos(f.facingAngle), Math.sin(f.facingAngle));
      const airScale = Math.max(0.45, 1 - f.y * 0.14);
      rig.contactShadow.scale.setScalar(airScale);

      // Bush stealth only hides enemies not on your team
      const distToYou = you ? Math.hypot(f.x - you.x, f.z - you.z) : 0;
      const isEnemy = f.teamId !== yourTeamId;
      const hiddenEnemy = isEnemy && f.inBush && distToYou > 5.2;
      rig.group.visible = !hiddenEnemy;

      rig.group.position.set(f.x, f.y, f.z);
      const targetRotY = Math.atan2(Math.cos(f.facingAngle), Math.sin(f.facingAngle));
      rig.bodyGroup.rotation.y = f.spinMs > 0 ? t * 26 : targetRotY;

      const speed = Math.hypot(f.vx, f.vz);
      const isMoving = speed > 0.6;

      // Keep fighters upright (no world-to-local velocity lean); subtle wobble only when stunned
      const desiredBank = f.stunMs > 0 ? Math.sin(t * 28) * 0.14 : 0;
      rig.bankAngle = THREE.MathUtils.damp(rig.bankAngle, desiredBank, 14, dtSec);
      rig.bodyGroup.rotation.x = 0;
      rig.bodyGroup.rotation.z = rig.bankAngle;

      // Facial expressions during attacks & hits (relative to sculpted rest brows)
      if (rig.browL && rig.browR) {
        if (f.attackAnimMs > 0) {
          rig.browL.rotation.z = rig.baseBrowLZ - 0.34;
          rig.browR.rotation.z = rig.baseBrowRZ + 0.34;
        } else if (f.hitFlashMs > 0 || f.stunMs > 0) {
          rig.browL.rotation.z = rig.baseBrowLZ + 0.34;
          rig.browR.rotation.z = rig.baseBrowRZ - 0.34;
        } else {
          rig.browL.rotation.z = rig.baseBrowLZ;
          rig.browR.rotation.z = rig.baseBrowRZ;
        }
      }
      if (rig.mouthMesh) {
        if (f.attackAnimMs > 0) {
          const chomp = f.fighterId === 'kregielon' ? 1.58 : 1.42;
          rig.mouthMesh.scale.set(1.28, chomp, 1.0);
        } else if (f.hitFlashMs > 0 || f.stunMs > 0) {
          rig.mouthMesh.scale.set(0.72, 1.3, 1.0);
        } else {
          rig.mouthMesh.scale.set(1, 1, 1);
        }
      }

      // Live hurt eyes (`> <`) & periodic natural idle eye blink
      const isHurt = f.hitFlashMs > 0 || f.stunMs > 0;
      if (rig.hitEyesGroup) rig.hitEyesGroup.visible = isHurt;
      if (rig.normalEyesGroup) rig.normalEyesGroup.visible = !isHurt;
      if (
        rig.normalEyesGroup &&
        rig.normalEyesGroup.visible &&
        f.fighterId !== 'murphy-o' &&
        f.fighterId !== 'murphy-jr' &&
        f.fighterId !== 'kregielon' &&
        f.fighterId !== 'woren'
      ) {
        const blinkCycle = (t + f.slot * 0.73) % 3.8;
        const blinkFactor = blinkCycle < 0.11 ? 0.14 : 1;
        rig.normalEyesGroup.children.forEach((child) => {
          if (typeof child.userData.baseSy !== 'number') {
            child.userData.baseSy = child.scale.y;
          }
          child.scale.y = child.userData.baseSy * blinkFactor;
        });
      }

      // Secondary dynamic motion (ninja headband tails, Admiros beard sway, leaves/stems/fronds)
      if (rig.secondaryPart) {
        const isAtk = f.attackAnimMs > 0;
        const swayAmp = isAtk ? 0.34 : isMoving ? 0.24 : 0.08;
        const swayFreq = isAtk ? 22 : isMoving ? 15 : 4.2;
        if (f.fighterId === 'mysi-ninja') {
          rig.secondaryPart.rotation.x = (isMoving ? -0.32 : isAtk ? -0.42 : 0) + Math.sin(t * swayFreq + f.slot) * swayAmp;
          rig.secondaryPart.rotation.y = Math.cos(t * swayFreq * 0.8 + f.slot) * swayAmp * 0.8;
        } else if (f.fighterId === 'kregielon') {
          rig.secondaryPart.rotation.x = (isMoving ? -0.14 : isAtk ? -0.22 : 0) + Math.cos(t * swayFreq + f.slot) * swayAmp * 0.65;
          rig.secondaryPart.rotation.z = Math.sin(t * swayFreq + f.slot) * swayAmp * 0.72;
        } else {
          rig.secondaryPart.rotation.z = Math.sin(t * swayFreq + f.slot) * swayAmp;
        }
      }

      // Richer Dynamic Battle Animations with proper hip-pivoted legs, Hiper-Tusz growth & slot-tinted comic slashes
      const isHyper = (f.hyperMs || 0) > 0;
      const isSlowed = (f.slowMs || 0) > 0;
      const st = rig.skinTheme;
      const isThemedSkin = isNonDefaultTheme(st);
      const targetWrap = isHyper ? 1.25 : 1.16;
      rig.bodyWrapper.scale.setScalar(THREE.MathUtils.damp(rig.bodyWrapper.scale.x, targetWrap, 10, dtSec));
      const slashMat = rig.slashMat;
      // Restore sculpted rest pose before applying current animation state
      rig.bodyGroup.position.set(0, 0, 0);
      if (rig.altPart) {
        rig.altPart.position.x = rig.baseAltPartX;
        rig.altPart.position.y = rig.baseAltPartY;
        rig.altPart.rotation.set(0, 0, 0);
      }
      if (rig.leftLeg) {
        rig.leftLeg.position.y = rig.baseLeftLegY;
        rig.leftLeg.position.z = rig.baseLeftLegZ;
        rig.leftLeg.rotation.x = 0;
      }
      if (rig.rightLeg) {
        rig.rightLeg.position.y = rig.baseRightLegY;
        rig.rightLeg.position.z = rig.baseRightLegZ;
        rig.rightLeg.rotation.x = 0;
      }
      if (rig.leftArm) {
        rig.leftArm.rotation.x = rig.baseLeftArmX;
        rig.leftArm.rotation.y = 0;
        rig.leftArm.rotation.z = rig.baseLeftArmZ;
      }
      if (rig.weaponArm) {
        rig.weaponArm.rotation.x = rig.baseWeaponArmX;
        rig.weaponArm.rotation.y = 0;
        rig.weaponArm.rotation.z = rig.baseWeaponArmZ;
      }

      const leftOut = rig.leftArm ? Math.sign(rig.leftArm.position.x) || -1 : -1;
      const rightOut = rig.weaponArm ? Math.sign(rig.weaponArm.position.x) || 1 : 1;
      const isWinner =
        state.status === 'finished' &&
        (state.winnerSlot === f.slot || (state.winnerTeamId !== null && state.winnerTeamId === f.teamId));

      if (isWinner) {
        rig.runBlend = THREE.MathUtils.damp(rig.runBlend, 0, 12, dtSec);
        const cheer = Math.abs(Math.sin(t * 6.8 + f.slot * 0.9));
        const jumpY = cheer * cheer * 0.44;
        rig.bodyGroup.position.y = jumpY;
        rig.bodyGroup.rotation.x = -0.05 * cheer;
        rig.bodyGroup.rotation.z = 0;
        rig.bodyGroup.scale.set(1 + (0.45 - cheer) * 0.14, 0.94 + cheer * 0.18, 1 + (0.45 - cheer) * 0.14);
        if (rig.leftArm) {
          rig.leftArm.rotation.x = rig.baseLeftArmX - 2.25 - cheer * 0.35;
          rig.leftArm.rotation.z = rig.baseLeftArmZ + leftOut * (0.48 + cheer * 0.22);
        }
        if (rig.weaponArm) {
          rig.weaponArm.rotation.x = rig.baseWeaponArmX - 2.25 - cheer * 0.35;
          rig.weaponArm.rotation.z = rig.baseWeaponArmZ + rightOut * (0.48 + cheer * 0.22);
        }
        if (rig.altPart) {
          rig.altPart.position.y = rig.baseAltPartY + Math.abs(Math.cos(t * 6.8 + f.slot * 0.9)) * 0.36;
          rig.altPart.rotation.z = 0;
        }
        rig.slashArc.visible = false;
        rig.slashEcho.visible = false;
      } else if (state.countdownMs > 0) {
        rig.runBlend = THREE.MathUtils.damp(rig.runBlend, 0, 14, dtSec);
        const readyWave = Math.abs(Math.sin(t * 7.5 + f.slot * 1.1));
        rig.bodyGroup.rotation.x = -0.04 * readyWave;
        rig.bodyGroup.position.y = readyWave * 0.18;
        rig.bodyGroup.scale.set(1 + (1 - readyWave) * 0.05, 0.96 + readyWave * 0.08, 1 + (1 - readyWave) * 0.05);
        if (rig.weaponArm) rig.weaponArm.rotation.x = rig.baseWeaponArmX + Math.sin(t * 9 + f.slot) * 0.34;
        if (rig.leftArm) rig.leftArm.rotation.x = rig.baseLeftArmX - Math.sin(t * 9 + f.slot) * 0.26;
        rig.slashArc.visible = false;
        rig.slashEcho.visible = false;
      } else if (f.dashAnimMs > 0) {
        rig.runBlend = THREE.MathUtils.damp(rig.runBlend, 0, 16, dtSec);
        const isKreg = f.fighterId === 'kregielon';
        const isCarlos = f.fighterId === 'carlos';
        const maxDashMs = isKreg ? 480 : isCarlos ? 460 : 250;
        const dp = THREE.MathUtils.clamp(f.dashAnimMs / maxDashMs, 0, 1);
        const dashCurve = Math.sin(dp * Math.PI);
        const spinRoll = isKreg ? (1 - dp) * Math.PI * 2.2 : 0;
        rig.bodyGroup.rotation.x = (isKreg ? 0.56 : isCarlos ? 0.48 : 0.4) * dashCurve + spinRoll;
        rig.bodyGroup.rotation.z += Math.sin(dp * Math.PI * 2) * (isKreg ? 0.14 : 0.08);
        rig.bodyGroup.position.y = (isKreg ? 0.36 : isCarlos ? 0.28 : 0.24) * dashCurve;
        const stretch = 1 + (isKreg ? 0.62 : isCarlos ? 0.52 : 0.42) * dashCurve;
        const squash = 1 - (isKreg ? 0.24 : isCarlos ? 0.2 : 0.18) * dashCurve;
        rig.bodyGroup.scale.set(squash, squash * 1.04, stretch);
        if (rig.weaponArm) rig.weaponArm.rotation.x = rig.baseWeaponArmX + (isKreg ? 1.25 : 1.08);
        if (rig.leftArm) rig.leftArm.rotation.x = rig.baseLeftArmX + (isKreg ? 1.25 : 1.08);
        if (rig.leftLeg) rig.leftLeg.rotation.x = 0.72 * dashCurve;
        if (rig.rightLeg) rig.rightLeg.rotation.x = -0.72 * dashCurve;
        // High-energy dash trail jets (left + right wake)
        if (Math.floor(f.dashAnimMs / 32) !== Math.floor((f.dashAnimMs + dtSec * 1000) / 32)) {
          const bx = -Math.cos(f.facingAngle);
          const bz = -Math.sin(f.facingAngle);
          const sideX = -bz;
          const sideZ = bx;
          const col = isThemedSkin ? st.glowColor : isKreg ? '#fb923c' : isCarlos ? '#facc15' : '#bae6fd';
          this.spawnDustPuff(
            f.x + bx * 0.52 + sideX * ((dp > 0.5 ? 1 : -1) * 0.22),
            0.22 + dashCurve * 0.18,
            f.z + bz * 0.52 + sideZ * ((dp > 0.5 ? 1 : -1) * 0.22),
            bx * 3.4,
            0.75 + Math.random() * 0.55,
            bz * 3.4,
            col,
            isKreg || isCarlos ? 1.12 : 0.92,
            isKreg || isCarlos ? 0.36 : 0.3
          );
          if (dp > 0.78) {
            // Crisp comic shock puff on dash ignition
            this.spawnDustPuff(
              f.x + bx * 0.38,
              0.14,
              f.z + bz * 0.38,
              bx * 4.6,
              0.4,
              bz * 4.6,
              '#ffffff',
              1.18,
              0.24
            );
          }
        }
        rig.slashArc.visible = false;
        rig.slashEcho.visible = false;
      } else if (f.attackAnimMs > 0) {
        rig.runBlend = THREE.MathUtils.damp(rig.runBlend, 0, 14, dtSec);
        const rawAp = THREE.MathUtils.clamp(1 - f.attackAnimMs / 340, 0, 1);
        const atkSpd = THREE.MathUtils.clamp(st.anim.attackSpeedMult, 0.72, 1.32);
        const ap = Math.pow(rawAp, 1 / atkSpd);
        // Snappier 4-phase attack envelope: coiled anticipation (0..0.17), whip-snap (0.17..0.41), crisp impact hold (0.41..0.55), elastic settle (0.55..1)
        let windup = 0;
        let swing = 0;
        if (ap < 0.17) {
          windup = -Math.sin((ap / 0.17) * (Math.PI * 0.5)) * 0.48;
        } else if (ap < 0.41) {
          const sp = (ap - 0.17) / 0.24;
          windup = -(1 - sp) * 0.48;
          swing = 1 - Math.pow(1 - sp, 4);
        } else if (ap < 0.55) {
          swing = 1.06;
        } else {
          const rp = (ap - 0.55) / 0.45;
          swing = Math.max(0, Math.cos(rp * Math.PI * 0.5) * (1 + Math.sin(rp * Math.PI * 1.5) * 0.16));
        }
        const slot = f.lastAttackSlot || 'basic';
        const slotBoost = slot === 'ultimate' ? 1.42 : slot === 'special' ? 1.2 : 1.0;

        // Baseline dynamic anticipation, lunge, squash/stretch & slash-plane parameters
        let yawAdd = swing * 0.54 * slotBoost + windup * 0.62;
        let pitch = 0.24 * swing * slotBoost + windup * 0.36;
        let rollAdd = 0;
        let liftY = 0.2 * swing * slotBoost;
        let lungeFwd = (0.34 * swing + 0.2 * windup) * slotBoost;
        let braceLegs = true;
        let sx = 1 + 0.22 * swing * slotBoost - Math.abs(windup) * 0.14;
        let sy = 1 - 0.15 * swing + Math.abs(windup) * 0.22;
        let sz = 1 + 0.26 * swing * slotBoost;
        let wArmX = -2.0 * swing + windup * 1.65;
        let wArmZ = -rightOut * 0.45 * swing;
        let lArmX = 0.78 * swing;
        let lArmZ = leftOut * 0.24 * swing;
        let arcScaleMult = 1.04;
        let arcTiltX = 0;
        let arcTiltZ = 0;
        let arcStretchX = 1.0;
        let arcStretchZ = 1.0;
        let arcSweepStart = -1.58;
        let arcSweepSpan = 3.16;
        let arcColorOverride: string | null = null;
        let echoColorOverride: string | null = null;

        // Distinct signature choreography for ALL 45 attacks (15 fighters × basic/special/ultimate)
        switch (f.fighterId) {
          case 'woren': {
            if (slot === 'ultimate') {
              // Vaulting spinning meteor pencil guillotine slam
              yawAdd = ap * Math.PI * 2 + swing * 0.4;
              pitch = -0.82 * swing + windup * 0.96;
              wArmX = -3.35 * swing + windup * 2.7;
              lArmX = -3.05 * swing + windup * 2.2;
              liftY = 0.84 * swing - Math.abs(windup) * 0.22;
              lungeFwd = 0.62 * swing;
              sx = 1 + 0.42 * swing;
              sy = 1 - 0.3 * swing + Math.abs(windup) * 0.38;
              sz = 1 + 0.38 * swing;
              arcScaleMult = 1.62;
              arcTiltZ = 1.32;
              arcTiltX = -0.35;
              arcStretchX = 1.34;
              arcColorOverride = '#facc15';
              echoColorOverride = '#fef08a';
            } else if (slot === 'special') {
              // Low diagonal uppercut skewer sweep
              yawAdd = -swing * 1.15 + windup * 0.85;
              pitch = 0.42 * swing - windup * 0.4;
              rollAdd = -0.2 * swing;
              wArmX = -2.45 * swing + windup * 1.45;
              wArmZ = rightOut * 0.92 * swing;
              lArmX = 1.35 * swing;
              liftY = 0.28 * swing;
              lungeFwd = 0.56 * swing;
              arcScaleMult = 1.36;
              arcTiltZ = -0.82;
              arcStretchZ = 1.32;
              arcColorOverride = '#fb923c';
              echoColorOverride = '#fed7aa';
            } else {
              // Crisp vertical pencil chop
              pitch = -0.58 * swing + windup * 0.72;
              yawAdd = swing * 0.42 + windup * 0.36;
              wArmX = -2.9 * swing + windup * 2.25;
              wArmZ = rightOut * 0.22 * swing;
              lArmX = 1.0 * swing;
              liftY = 0.36 * swing;
              lungeFwd = 0.38 * swing;
              arcScaleMult = 1.18;
              arcTiltZ = 1.08;
              arcColorOverride = '#f59e0b';
            }
            break;
          }
          case 'liner': {
            if (slot === 'ultimate') {
              // Full-page 360° laser ruler cyclone cleave
              yawAdd = ap * Math.PI * 2.2 + windup * 0.9;
              pitch = -0.24 * swing + windup * 0.3;
              rollAdd = Math.sin(ap * Math.PI * 2) * 0.2;
              wArmX = -1.6 * swing;
              wArmZ = rightOut * 1.5 * swing;
              lArmX = -1.4 * swing;
              lArmZ = leftOut * 1.1 * swing;
              liftY = 0.34 * swing;
              lungeFwd = 0.52 * swing;
              arcScaleMult = 1.66;
              arcTiltZ = 0.08;
              arcStretchX = 1.48;
              arcStretchZ = 1.48;
              arcSweepStart = -2.6;
              arcSweepSpan = 5.2;
              arcColorOverride = '#38bdf8';
              echoColorOverride = '#bae6fd';
            } else if (slot === 'special') {
              // Forward snapping ruler-lance thrust
              yawAdd = swing * 0.3 + windup * 0.35;
              pitch = 0.48 * swing + windup * 0.28;
              wArmX = -1.85 * swing + windup * 0.95;
              wArmZ = rightOut * 0.18 * swing;
              lArmX = 1.2 * swing;
              lungeFwd = 0.72 * swing;
              sz = 1 + 0.52 * swing;
              arcScaleMult = 1.38;
              arcTiltX = 0.42;
              arcStretchZ = 1.55;
              arcColorOverride = '#0ea5e9';
            } else {
              // Wide crisp horizontal ruler slap
              yawAdd = swing * 1.15 + windup * 1.1;
              pitch = -0.14 * swing;
              rollAdd = -0.14 * swing + 0.1 * windup;
              wArmX = -1.4 * swing + windup * 0.85;
              wArmZ = rightOut * (1.2 * swing - 0.65 * windup);
              lArmX = 0.88 * swing;
              lungeFwd = 0.36 * swing;
              arcScaleMult = 1.24;
              arcTiltZ = 0.16;
              arcStretchX = 1.34;
              arcSweepStart = -1.95;
              arcSweepSpan = 3.9;
            }
            break;
          }
          case 'sensei-ekierka': {
            if (slot === 'ultimate') {
              // Double-spin origami tempest tornado slash
              yawAdd = ap * Math.PI * 4 + windup * 0.85;
              pitch = 0.26 * swing;
              rollAdd = Math.sin(ap * Math.PI * 4) * 0.2;
              liftY = 0.56 * swing;
              lungeFwd = 0.64 * swing;
              wArmX = -2.3 * swing;
              wArmZ = rightOut * 1.35 * swing;
              lArmX = -1.9 * swing;
              lArmZ = leftOut * 1.15 * swing;
              arcScaleMult = 1.62;
              arcTiltZ = 0.22;
              arcColorOverride = '#ef4444';
              echoColorOverride = '#fecaca';
            } else if (slot === 'special') {
              // Reverse iaijutsu whirlwind dash-draw
              yawAdd = -ap * Math.PI * 2 + windup * 0.9;
              pitch = 0.44 * swing - Math.abs(windup) * 0.18;
              rollAdd = -0.22 * swing;
              liftY = 0.3 * swing;
              lungeFwd = 0.58 * swing;
              wArmX = -2.05 * swing + windup * 1.35;
              wArmZ = rightOut * 1.2 * swing;
              lArmX = 1.35 * swing;
              arcScaleMult = 1.42;
              arcTiltZ = -0.68;
              arcTiltX = 0.24;
              echoColorOverride = '#fca5a5';
            } else {
              // Razor-clean diagonal triangle slice
              yawAdd = swing * 1.05 + windup * 0.92;
              pitch = 0.28 * swing;
              rollAdd = -0.1 * swing;
              liftY = 0.14 * swing;
              lungeFwd = 0.42 * swing;
              wArmX = -1.95 * swing + windup * 1.1;
              wArmZ = rightOut * 0.95 * swing;
              lArmX = 1.15 * swing;
              arcScaleMult = 1.18;
              arcTiltZ = 0.58;
              echoColorOverride = '#fecaca';
            }
            break;
          }
          case 'doublemark': {
            if (slot === 'ultimate') {
              // Dramatic hovering twin-flare recoil pose for the Dual Ink Laser
              const recoilOsc = Math.sin(ap * Math.PI * 10) * 0.08;
              yawAdd = windup * 0.22;
              pitch = 0.32 * windup - 0.42 * swing;
              liftY = 0.48 * swing + recoilOsc;
              lungeFwd = -0.16 * swing + 0.18 * windup;
              sx = 1 + 0.36 * swing;
              sy = 1 + 0.18 * swing - recoilOsc * 1.4;
              sz = 1 - 0.18 * swing + 0.3 * Math.abs(windup);
              wArmX = -1.78 * swing;
              lArmX = -1.78 * swing;
              wArmZ = rightOut * 1.12 * swing;
              lArmZ = leftOut * 1.12 * swing;
              if (rig.altPart) {
                rig.altPart.position.x = rig.baseAltPartX + 0.44 * swing;
                rig.altPart.position.y = rig.baseAltPartY + 0.4 * swing + recoilOsc;
                rig.altPart.rotation.set(-0.34 * swing, ap * Math.PI * 2, -0.24 * swing);
              }
              arcScaleMult = 1.66;
              arcTiltZ = 0.35;
              arcColorOverride = isHyper ? '#facc15' : isThemedSkin ? st.glowColor : '#9333ea';
              echoColorOverride = '#38bdf8';
            } else if (slot === 'special') {
              // Overhead scissor X-cross snap with high hop
              const cross = Math.sin(ap * Math.PI * 4);
              yawAdd = cross * 0.65;
              pitch = -0.3 * swing + windup * 0.42;
              liftY = 0.42 * swing;
              lungeFwd = 0.48 * swing;
              wArmX = -2.4 * swing + cross * 0.6;
              lArmX = -2.4 * swing - cross * 0.6;
              wArmZ = rightOut * 0.9 * swing;
              lArmZ = leftOut * 0.9 * swing;
              if (rig.altPart) {
                rig.altPart.position.y = rig.baseAltPartY + 0.52 * swing;
                rig.altPart.rotation.z = cross * 0.5;
              }
              arcScaleMult = 1.4;
              arcTiltZ = cross >= 0 ? 0.78 : -0.78;
              arcColorOverride = '#38bdf8';
              echoColorOverride = '#a855f7';
            } else {
              // Crisp alternating dual-marker jab
              const crossWhip = Math.sin(ap * Math.PI * 2.5);
              yawAdd = swing * 0.5 + crossWhip * 0.38;
              pitch = 0.24 * swing;
              liftY = 0.16 * swing;
              lungeFwd = 0.34 * swing;
              wArmX = -2.0 * swing + crossWhip * 0.42;
              lArmX = -1.5 * swing - crossWhip * 0.42;
              wArmZ = rightOut * 0.6 * swing;
              lArmZ = leftOut * 0.6 * swing;
              if (rig.altPart) {
                rig.altPart.position.x = rig.baseAltPartX + 0.2 * swing;
                rig.altPart.position.y = rig.baseAltPartY + 0.26 * swing;
              }
              arcScaleMult = 1.18;
              arcTiltZ = crossWhip >= 0 ? 0.42 : -0.42;
              echoColorOverride = '#a855f7';
            }
            break;
          }
          case 'mysi-ninja': {
            if (slot === 'ultimate') {
              // High-speed shadow blossom double-spin slash storm
              yawAdd = ap * Math.PI * 4.5;
              pitch = 0.48 * swing;
              rollAdd = Math.sin(ap * Math.PI * 4) * 0.24;
              liftY = 0.52 * swing;
              lungeFwd = 0.72 * swing;
              sy = 1 - 0.34 * swing;
              sz = 1 + 0.54 * swing;
              wArmX = -2.4 * swing;
              lArmX = -2.0 * swing;
              wArmZ = rightOut * 1.15 * swing;
              lArmZ = leftOut * 0.9 * swing;
              arcScaleMult = 1.58;
              arcTiltZ = -0.32;
              arcStretchX = 1.38;
              arcColorOverride = '#8b5cf6';
              echoColorOverride = '#c4b5fd';
            } else if (slot === 'special') {
              // Vanishing low smoke-step spin kick/cut
              yawAdd = ap * Math.PI * 2;
              pitch = 0.66 * swing;
              liftY = 0.12 * swing;
              lungeFwd = 0.64 * swing;
              sy = 1 - 0.4 * swing;
              sx = 1 + 0.36 * swing;
              wArmX = -2.1 * swing;
              lArmX = 1.75 * swing;
              arcScaleMult = 1.36;
              arcTiltZ = 0.22;
              arcColorOverride = '#6366f1';
              echoColorOverride = '#c4b5fd';
            } else {
              // Flicker-fast horizontal shuriken whip
              pitch = 0.52 * swing + windup * 0.22;
              yawAdd = swing * 1.2 + windup * 0.85;
              rollAdd = -0.15 * swing;
              liftY = 0.18 * swing;
              lungeFwd = 0.46 * swing;
              wArmX = -2.25 * swing + windup * 1.1;
              wArmZ = rightOut * 0.8 * swing;
              lArmX = 1.5 * swing;
              arcScaleMult = 1.18;
              arcTiltZ = -0.44;
              echoColorOverride = '#c4b5fd';
            }
            break;
          }
          case 'murphy-jr': {
            if (slot === 'ultimate') {
              // Hyper-spinning triple-acrobatic mini-pen tornado burst
              const rapid = Math.sin(ap * Math.PI * 8);
              liftY = 0.88 * swing;
              lungeFwd = 0.68 * swing;
              pitch = -0.46 * swing + windup * 0.52;
              yawAdd = ap * Math.PI * 4.5;
              sx = 1 + 0.42 * swing;
              sy = 1 - 0.28 * swing + Math.abs(windup) * 0.38;
              wArmX = -2.65 * swing + rapid * 0.65;
              lArmX = -2.45 * swing - rapid * 0.65;
              arcScaleMult = 1.56;
              arcTiltZ = 0.62;
              arcColorOverride = '#facc15';
              echoColorOverride = '#fb923c';
            } else if (slot === 'special') {
              // Bouncy forward somersault pen-pop dive
              liftY = 0.64 * swing;
              lungeFwd = 0.58 * swing;
              pitch = ap * Math.PI * 2;
              yawAdd = swing * 0.9;
              wArmX = -2.25 * swing;
              lArmX = -2.05 * swing;
              arcScaleMult = 1.34;
              arcTiltZ = -0.45;
              arcColorOverride = '#fb923c';
            } else {
              // Cute rapid alternating mini-pen drumbeat
              const rapid = Math.sin(ap * Math.PI * 6);
              liftY = 0.4 * swing;
              lungeFwd = 0.42 * swing;
              pitch = -0.22 * swing + windup * 0.34;
              yawAdd = swing * 1.1 + ap * Math.PI * 2;
              wArmX = -2.2 * swing + rapid * 0.5;
              lArmX = -2.0 * swing - rapid * 0.5;
              arcScaleMult = 1.16;
              arcTiltZ = 0.4;
              arcColorOverride = '#fdba74';
            }
            break;
          }
          case 'kregielon': {
            if (slot === 'ultimate') {
              // Colossal airborne volcano belly-bomb smash
              pitch = 0.68 * swing + windup * 0.9;
              yawAdd = ap * Math.PI * 2;
              liftY = 0.82 * swing - Math.abs(windup) * 0.38;
              lungeFwd = 0.78 * swing;
              sx = 1 + 0.62 * swing;
              sy = 1 - 0.38 * swing + Math.abs(windup) * 0.46;
              sz = 1 + 0.54 * swing;
              wArmX = -2.85 * swing + windup * 1.4;
              lArmX = -2.75 * swing + windup * 1.35;
              arcScaleMult = 1.72;
              arcTiltZ = 0.85;
              arcStretchX = 1.38;
              arcColorOverride = '#ef4444';
              echoColorOverride = '#fef08a';
            } else if (slot === 'special') {
              // Heavy rolling shoulder charge ram
              pitch = 0.56 * swing + windup * 0.5;
              rollAdd = Math.sin(ap * Math.PI * 4) * 0.22;
              liftY = 0.22 * swing;
              lungeFwd = 0.72 * swing;
              sx = 1 + 0.44 * swing;
              sz = 1 + 0.48 * swing;
              wArmX = -1.9 * swing;
              lArmX = -1.9 * swing;
              arcScaleMult = 1.42;
              arcTiltX = 0.38;
              arcColorOverride = '#f97316';
            } else {
              // Heavy bowling-pin swing smash
              pitch = 0.42 * swing + windup * 0.62;
              yawAdd = swing * 0.75 + windup * 0.65;
              liftY = 0.36 * swing;
              lungeFwd = 0.48 * swing;
              sx = 1 + 0.36 * swing;
              sy = 1 - 0.24 * swing;
              wArmX = -2.45 * swing + windup * 1.25;
              lArmX = -2.1 * swing;
              arcScaleMult = 1.32;
              arcTiltZ = 0.58;
              arcColorOverride = '#fb923c';
            }
            break;
          }
          case 'admiros': {
            if (slot === 'ultimate') {
              // Ascending levitating grand-sorcerer halo burst
              yawAdd = ap * Math.PI * 2;
              pitch = -0.34 * swing + windup * 0.4;
              liftY = 0.86 * swing;
              lungeFwd = 0.3 * swing;
              sx = 1 + 0.34 * swing;
              sy = 1 + 0.16 * Math.abs(windup);
              wArmX = -3.15 * swing + windup * 1.9;
              lArmX = -2.85 * swing + windup * 1.6;
              wArmZ = rightOut * 0.85 * swing;
              lArmZ = leftOut * 0.85 * swing;
              arcScaleMult = 1.72;
              arcTiltZ = 0.08;
              arcSweepStart = -2.8;
              arcSweepSpan = 5.6;
              arcColorOverride = '#facc15';
              echoColorOverride = '#fde68a';
            } else if (slot === 'special') {
              // Sweeping wide arcane crescent wave
              yawAdd = swing * 1.45 + windup * 0.8;
              pitch = -0.14 * swing;
              liftY = 0.42 * swing;
              lungeFwd = 0.44 * swing;
              wArmX = -2.3 * swing + windup * 1.5;
              wArmZ = rightOut * 1.1 * swing;
              lArmX = -1.2 * swing;
              arcScaleMult = 1.46;
              arcTiltZ = 0.56;
              arcStretchX = 1.32;
              echoColorOverride = '#fef08a';
            } else {
              // Crisp royal staff-cast thrust
              pitch = -0.22 * swing + windup * 0.34;
              yawAdd = swing * 0.72 + windup * 0.52;
              liftY = 0.24 * swing;
              lungeFwd = 0.3 * swing;
              wArmX = -2.55 * swing + windup * 1.65;
              wArmZ = rightOut * 0.55 * swing;
              lArmX = -1.0 * swing;
              arcScaleMult = 1.24;
              arcTiltZ = 0.34;
              echoColorOverride = '#fde68a';
            }
            break;
          }
          case 'circle-master': {
            if (slot === 'ultimate') {
              // Grand geometric triple-pirouette orbital mandala
              yawAdd = ap * Math.PI * 6;
              pitch = 0.16 * swing;
              rollAdd = Math.sin(ap * Math.PI * 4) * 0.18;
              liftY = 0.54 * swing;
              lungeFwd = 0.46 * swing;
              wArmX = -2.25 * swing;
              wArmZ = rightOut * 1.35 * swing;
              lArmX = -2.15 * swing;
              lArmZ = leftOut * 1.35 * swing;
              arcScaleMult = 1.68;
              arcStretchX = 1.36;
              arcStretchZ = 1.36;
              arcSweepStart = -3.0;
              arcSweepSpan = 6.0;
              arcColorOverride = '#38bdf8';
            } else if (slot === 'special') {
              // Diagonal compass-needle arc dive
              yawAdd = -ap * Math.PI * 2.5;
              pitch = 0.38 * swing;
              rollAdd = -0.24 * swing;
              liftY = 0.32 * swing;
              lungeFwd = 0.54 * swing;
              wArmX = -2.4 * swing;
              wArmZ = rightOut * 1.1 * swing;
              arcScaleMult = 1.42;
              arcTiltZ = 0.65;
            } else {
              // Precision single-turn protractor slash
              yawAdd = ap * Math.PI * 2.2;
              pitch = 0.18 * swing;
              liftY = 0.18 * swing;
              lungeFwd = 0.34 * swing;
              wArmX = -2.0 * swing;
              wArmZ = rightOut * 0.92 * swing;
              arcScaleMult = 1.24;
              arcStretchX = 1.18;
              arcStretchZ = 1.18;
            }
            break;
          }
          case 'takis': {
            if (slot === 'ultimate') {
              // Blazing volcanic corkscrew chili tornado
              yawAdd = ap * Math.PI * 5 + windup * 0.9;
              rollAdd = Math.sin(ap * Math.PI * 6) * 0.24;
              pitch = 0.28 * swing - 0.22 * windup;
              liftY = 0.68 * swing;
              lungeFwd = 0.58 * swing;
              wArmX = -2.5 * swing;
              lArmX = -2.3 * swing;
              wArmZ = rightOut * 1.2 * swing;
              arcScaleMult = 1.66;
              arcTiltZ = -0.22;
              arcColorOverride = '#ef4444';
              echoColorOverride = '#facc15';
            } else if (slot === 'special') {
              // Sideways spicy whip lash snap
              yawAdd = -swing * 1.65 + windup * 1.05;
              rollAdd = 0.22 * swing;
              pitch = 0.16 * swing;
              liftY = 0.28 * swing;
              lungeFwd = 0.5 * swing;
              wArmX = -1.9 * swing;
              wArmZ = rightOut * 1.38 * swing;
              arcScaleMult = 1.42;
              arcTiltZ = -0.66;
              arcColorOverride = '#f97316';
              echoColorOverride = '#fef08a';
            } else {
              // Snappy chili spin flick
              yawAdd = ap * Math.PI * 2.2 + windup * 0.65;
              rollAdd = Math.sin(ap * Math.PI * 4) * 0.14;
              pitch = 0.22 * swing;
              liftY = 0.2 * swing;
              lungeFwd = 0.34 * swing;
              wArmX = -2.2 * swing;
              wArmZ = rightOut * 0.88 * swing;
              arcScaleMult = 1.22;
              arcColorOverride = '#ef4444';
              echoColorOverride = '#facc15';
            }
            break;
          }
          case 'klucz': {
            if (slot === 'ultimate') {
              // Heavy forge-hammer triple-spin wrench slam
              yawAdd = ap * Math.PI * 3.5;
              rollAdd = 0.22 * swing;
              pitch = 0.52 * swing + windup * 0.65;
              liftY = 0.62 * swing;
              lungeFwd = 0.64 * swing;
              wArmX = -2.85 * swing + windup * 1.6;
              lArmX = -2.35 * swing;
              arcScaleMult = 1.6;
              arcTiltZ = 0.86;
              arcColorOverride = '#38bdf8';
              echoColorOverride = '#bae6fd';
            } else if (slot === 'special') {
              // Torque ratchet side-crank thrust
              yawAdd = ap * Math.PI * 2;
              rollAdd = -0.22 * swing;
              pitch = 0.2 * swing;
              liftY = 0.24 * swing;
              lungeFwd = 0.56 * swing;
              wArmX = -2.0 * swing;
              wArmZ = rightOut * 1.15 * swing;
              arcScaleMult = 1.38;
              arcTiltZ = 0.18;
              echoColorOverride = '#bae6fd';
            } else {
              // Crisp mechanical wrench clang chop
              yawAdd = swing * 1.25 + windup * 0.85;
              rollAdd = swing * 0.16 - windup * 0.1;
              pitch = 0.26 * swing + windup * 0.32;
              liftY = 0.2 * swing;
              lungeFwd = 0.38 * swing;
              wArmX = -2.2 * swing + windup * 1.2;
              wArmZ = rightOut * 0.72 * swing;
              arcScaleMult = 1.22;
              arcTiltZ = 0.42;
              echoColorOverride = '#bae6fd';
            }
            break;
          }
          case 'carlos': {
            if (slot === 'ultimate') {
              // Massive pressurized glue-cannon hop & recoil flail
              const sprayPulse = Math.sin(ap * Math.PI * 12);
              sx = 1 + 0.62 * swing + sprayPulse * 0.18;
              sy = 1 - 0.42 * swing + Math.abs(windup) * 0.5 - sprayPulse * 0.1;
              sz = 1 + 0.42 * swing - sprayPulse * 0.12;
              pitch = -0.4 * swing + windup * 0.65;
              rollAdd = sprayPulse * 0.18;
              liftY = 0.78 * swing;
              lungeFwd = -0.14 * swing + 0.34 * windup;
              wArmX = -2.55 * swing + sprayPulse * 0.36;
              lArmX = -2.45 * swing - sprayPulse * 0.36;
              wArmZ = rightOut * 0.85 * swing;
              lArmZ = leftOut * 0.85 * swing;
              arcScaleMult = 1.68;
              arcTiltZ = 0.18;
              arcColorOverride = '#f97316';
              echoColorOverride = '#fef9c3';
            } else if (slot === 'special') {
              // High-arc sticky foam lob squeeze
              const sprayPulse = Math.sin(ap * Math.PI * 6);
              sx = 1 + 0.46 * swing;
              sy = 1 - 0.32 * swing + Math.abs(windup) * 0.42;
              pitch = -0.58 * swing + windup * 0.56;
              liftY = 0.48 * swing;
              lungeFwd = 0.38 * swing;
              wArmX = -2.4 * swing + sprayPulse * 0.25;
              lArmX = -2.2 * swing - sprayPulse * 0.25;
              arcScaleMult = 1.42;
              arcColorOverride = '#facc15';
              echoColorOverride = '#fef9c3';
            } else {
              // Quick bouncy glue squeeze-pop
              sx = 1 + 0.38 * swing - Math.abs(windup) * 0.12;
              sy = 1 - 0.26 * swing + Math.abs(windup) * 0.32;
              sz = 1 + 0.28 * swing;
              pitch = -0.16 * swing + windup * 0.42;
              liftY = 0.26 * swing;
              lungeFwd = 0.24 * swing;
              wArmX = -2.15 * swing + windup * 1.3;
              lArmX = -1.9 * swing;
              arcScaleMult = 1.2;
              arcColorOverride = '#fb923c';
            }
            break;
          }
          case 'claytom': {
            if (slot === 'ultimate') {
              // Giant jelly-meteor stretch & seismic wobble bounce
              const wobble = ap > 0.38 ? Math.sin((ap - 0.38) * Math.PI * 6) * (1 - ap) * 0.32 : 0;
              sx = 1 + 0.46 * swing - Math.abs(windup) * 0.22 + wobble;
              sy = 1 - 0.38 * swing + Math.abs(windup) * 0.44 - wobble;
              sz = 1 + 0.64 * swing + wobble * 0.7;
              pitch = 0.52 * swing + windup * 0.56;
              liftY = 0.72 * swing;
              lungeFwd = 0.68 * swing;
              wArmX = -2.95 * swing + windup * 2.15;
              lArmX = -2.65 * swing;
              arcScaleMult = 1.62;
              arcStretchZ = 1.42;
              arcColorOverride = '#f59e0b';
              echoColorOverride = '#fde68a';
            } else if (slot === 'special') {
              // Whipping elastic side-arm stretch slap
              const wobble = Math.sin(ap * Math.PI * 5) * 0.2;
              yawAdd = swing * 1.4 + windup * 0.85;
              sx = 1 - 0.28 * swing + wobble;
              sz = 1 + 0.66 * swing;
              wArmX = -2.1 * swing;
              wArmZ = rightOut * 1.28 * swing;
              lungeFwd = 0.58 * swing;
              arcScaleMult = 1.4;
              arcStretchX = 1.42;
              echoColorOverride = '#fde68a';
            } else {
              // Springy rubber-clay haymaker punch
              const wobble = ap > 0.42 ? Math.sin((ap - 0.42) * Math.PI * 4) * (1 - ap) * 0.18 : 0;
              sx = 1 - 0.18 * swing + Math.abs(windup) * 0.34 + wobble;
              sy = 1 - 0.14 * swing + Math.abs(windup) * 0.22 - wobble * 0.7;
              sz = 1 + 0.46 * swing + wobble * 0.5;
              pitch = 0.28 * swing + windup * 0.36;
              lungeFwd = 0.44 * swing;
              wArmX = -2.45 * swing + windup * 1.85;
              lArmX = 1.15 * swing;
              arcScaleMult = 1.22;
              arcStretchZ = 1.28;
              echoColorOverride = '#fde68a';
            }
            break;
          }
          case 'marchewkowy-kolor': {
            if (slot === 'ultimate') {
              // Turbo carrot-drill torpedo launch with triple spin
              yawAdd = ap * Math.PI * 6;
              pitch = 0.68 * swing;
              liftY = 0.66 * swing;
              lungeFwd = 0.72 * swing;
              sx = 1 + 0.26 * swing;
              sy = 1 - 0.22 * swing;
              sz = 1 + 0.54 * swing;
              wArmX = -2.5 * swing;
              lArmX = -2.2 * swing;
              arcScaleMult = 1.62;
              arcTiltZ = -0.4;
              arcColorOverride = '#fb923c';
              echoColorOverride = '#86efac';
            } else if (slot === 'special') {
              // Corkscrew pogo bounce-drill
              yawAdd = ap * Math.PI * 3.6;
              pitch = 0.44 * swing + windup * 0.42;
              liftY = 0.52 * swing;
              lungeFwd = 0.54 * swing;
              wArmX = -2.3 * swing + windup * 1.3;
              arcScaleMult = 1.38;
              arcTiltZ = 0.44;
              arcColorOverride = '#f97316';
              echoColorOverride = '#86efac';
            } else {
              // Snappy single-spin carrot stab
              yawAdd = swing * 0.9 + ap * Math.PI * 2;
              pitch = 0.36 * swing + windup * 0.32;
              liftY = 0.28 * swing;
              lungeFwd = 0.4 * swing;
              wArmX = -2.15 * swing + windup * 1.1;
              lArmX = 1.0 * swing;
              arcScaleMult = 1.2;
              arcTiltZ = -0.28;
              arcColorOverride = '#fb923c';
              echoColorOverride = '#86efac';
            }
            break;
          }
          case 'murphy-o': {
            if (slot === 'ultimate') {
              // Giant sleek-pen helicopter windmill slam & mandarin shockwave
              const windmill = Math.sin(ap * Math.PI * 5);
              pitch = 0.56 * swing + windup * 0.72;
              yawAdd = ap * Math.PI * 4 + swing * 0.6;
              rollAdd = windmill * 0.22;
              liftY = 0.8 * swing - Math.abs(windup) * 0.22;
              lungeFwd = 0.72 * swing;
              sx = 1 + 0.5 * swing;
              sy = 1 - 0.34 * swing + Math.abs(windup) * 0.38;
              sz = 1 + 0.44 * swing;
              wArmX = -2.75 * swing + windup * 1.85;
              lArmX = -2.65 * swing + windup * 1.7;
              wArmZ = rightOut * 1.05 * swing;
              lArmZ = leftOut * 1.05 * swing;
              arcScaleMult = 1.66;
              arcTiltZ = 0.48;
              arcStretchX = 1.36;
              arcColorOverride = isThemedSkin ? st.glowColor : '#2563eb';
              echoColorOverride = '#fb923c';
            } else if (slot === 'special') {
              // High-kicking double ballpoint cross-sweep
              const whip = Math.sin(ap * Math.PI * 3);
              pitch = -0.3 * swing + windup * 0.48;
              yawAdd = swing * 1.55 + whip * 0.4;
              rollAdd = whip * 0.16;
              liftY = 0.5 * swing;
              lungeFwd = 0.58 * swing;
              wArmX = -2.45 * swing + whip * 0.5;
              lArmX = -2.35 * swing - whip * 0.5;
              wArmZ = rightOut * 0.85 * swing;
              lArmZ = leftOut * 0.85 * swing;
              arcScaleMult = 1.44;
              arcTiltZ = -0.58;
              arcColorOverride = isThemedSkin ? st.glowColor : '#3b82f6';
              echoColorOverride = '#fdba74';
            } else {
              // Long sleek pen forward snap-swipe
              const windmill = Math.sin(ap * Math.PI * 2.5);
              pitch = 0.34 * swing + windup * 0.46;
              yawAdd = swing * 0.85 + windup * 0.56;
              rollAdd = windmill * 0.1;
              liftY = 0.32 * swing;
              lungeFwd = 0.44 * swing;
              wArmX = -2.3 * swing + windup * 1.5;
              lArmX = -2.0 * swing + windup * 1.2;
              wArmZ = rightOut * 0.6 * swing;
              lArmZ = leftOut * 0.6 * swing;
              arcScaleMult = 1.26;
              arcTiltZ = 0.56;
              arcColorOverride = isThemedSkin ? st.glowColor : '#2563eb';
              echoColorOverride = '#fb923c';
            }
            break;
          }
          default:
            break;
        }

        // Skin-specific attack animation flourishes layered on top of fighter style
        switch (st.attackStyle) {
          case 'blaze':
            liftY += 0.14 * swing * slotBoost;
            pitch -= 0.16 * swing;
            arcScaleMult *= 1.15;
            break;
          case 'frost-glide':
            sz += 0.14 * swing;
            yawAdd *= 0.85;
            pitch += 0.08 * swing;
            break;
          case 'cyber-snap':
            yawAdd += 0.35 * swing;
            sz += 0.12 * swing;
            arcScaleMult *= 1.1;
            break;
          case 'royal-sweep':
            yawAdd *= 1.25;
            liftY += 0.08 * swing;
            arcScaleMult *= 1.18;
            break;
          case 'shadow-flick':
            sy -= 0.12 * swing;
            sz += 0.2 * swing;
            pitch += 0.14 * swing;
            break;
          case 'cosmic-float':
            liftY += 0.26 * swing + 0.08;
            yawAdd += 0.24 * Math.sin(ap * Math.PI * 2);
            break;
          case 'hyper-overdrive':
            arcScaleMult *= 1.22;
            liftY += 0.2 * swing;
            yawAdd += ap * Math.PI * 1.5;
            break;
          case 'heavy-magma':
            sx += 0.22 * swing;
            sy -= 0.16 * swing;
            pitch += 0.16 * swing;
            arcScaleMult *= 1.14;
            break;
          case 'slime-bounce':
            sx += 0.2 * Math.sin(ap * Math.PI * 2);
            sy -= 0.16 * Math.sin(ap * Math.PI * 2);
            liftY += 0.14 * swing;
            break;
          case 'sakura-whirl':
          case 'martial-spin':
            yawAdd += ap * Math.PI * (slot === 'basic' ? 1 : 2);
            liftY += 0.1 * swing;
            break;
          case 'spark-zip':
            sz += 0.24 * swing;
            lungeFwd += 0.14 * swing;
            rollAdd += Math.sin(ap * Math.PI * 4) * 0.1;
            break;
          default:
            break;
        }

        rig.bodyGroup.rotation.y += yawAdd;
        rig.bodyGroup.rotation.x = THREE.MathUtils.clamp(pitch, -0.52, 0.54);
        rig.bodyGroup.rotation.z += THREE.MathUtils.clamp(rollAdd, -0.2, 0.2);
        rig.bodyGroup.position.set(
          Math.cos(f.facingAngle) * lungeFwd,
          Math.max(0, liftY),
          Math.sin(f.facingAngle) * lungeFwd
        );
        rig.bodyGroup.scale.set(sx, Math.max(0.58, sy), Math.max(0.64, sz));
        if (braceLegs) {
          if (rig.leftLeg) {
            rig.leftLeg.rotation.x = -0.44 * swing - 0.24 * windup;
            rig.leftLeg.position.z = rig.baseLeftLegZ + 0.1 * swing;
          }
          if (rig.rightLeg) {
            rig.rightLeg.rotation.x = 0.52 * swing + 0.24 * windup;
            rig.rightLeg.position.z = rig.baseRightLegZ - 0.1 * swing;
          }
        }
        if (rig.weaponArm) {
          rig.weaponArm.rotation.x = rig.baseWeaponArmX + wArmX;
          rig.weaponArm.rotation.z = rig.baseWeaponArmZ + wArmZ;
        }
        if (rig.leftArm) {
          rig.leftArm.rotation.x = rig.baseLeftArmX + lArmX;
          rig.leftArm.rotation.z = rig.baseLeftArmZ + lArmZ;
        }

        // Dynamic snap spark burst + skid puffs on peak swing
        if (ap >= 0.15 && ap <= 0.45 && Math.random() < (slot === 'ultimate' ? 0.85 : slot === 'special' ? 0.62 : 0.48)) {
          const fwdX = Math.cos(f.facingAngle);
          const fwdZ = Math.sin(f.facingAngle);
          const spread = (Math.random() - 0.5) * 1.35;
          const sxDir = Math.cos(f.facingAngle + spread);
          const szDir = Math.sin(f.facingAngle + spread);
          this.spawnDustPuff(
            f.x + fwdX * (0.9 + Math.random() * 0.25),
            f.y + 0.55 + Math.random() * 0.6,
            f.z + fwdZ * (0.9 + Math.random() * 0.25),
            sxDir * (4.8 + slotBoost * 2.2),
            1.6 + Math.random() * 1.8,
            szDir * (4.8 + slotBoost * 2.2),
            arcColorOverride || (isHyper ? '#facc15' : isThemedSkin ? st.glowColor : rig.slashBaseColor),
            (slot === 'ultimate' ? 1.25 : slot === 'special' ? 0.98 : 0.78),
            0.28 + Math.random() * 0.14
          );
          if (f.slot === yourSlot && (slot === 'special' || slot === 'ultimate')) {
            this.shakeStrength = Math.max(this.shakeStrength, slot === 'ultimate' ? 0.54 : 0.26);
          }
        }

        if (ap >= 0.08 && ap <= 0.88) {
          const sp = THREE.MathUtils.clamp((ap - 0.08) / 0.8, 0, 1);
          const pulse = 1.08 + Math.sin(sp * Math.PI) * 0.62;
          const arcScale =
            (slot === 'ultimate' ? 1.82 : slot === 'special' ? 1.48 : 1.2) *
            (isHyper ? 1.24 : 1.0) *
            arcScaleMult;
          rig.slashArc.visible = true;
          rig.slashArc.rotation.set(arcTiltX, arcSweepStart + sp * arcSweepSpan, arcTiltZ);
          rig.slashArc.scale.set(
            pulse * arcScale * arcStretchX,
            pulse * arcScale,
            pulse * arcScale * arcStretchZ
          );
          slashMat.color.set(
            arcColorOverride ||
              (isHyper
                ? '#f0abfc'
                : isThemedSkin
                  ? slot === 'ultimate'
                    ? st.secondaryColor
                    : slot === 'special'
                      ? st.primaryColor
                      : st.glowColor || rig.slashBaseColor
                  : slot === 'ultimate'
                    ? '#facc15'
                    : slot === 'special'
                      ? '#fb923c'
                      : rig.slashBaseColor)
          );
          slashMat.opacity = Math.sin(sp * Math.PI) * (isHyper || slot === 'ultimate' || arcColorOverride ? 1.0 : 0.95);

          // Trailing complementary tilted echo slash smear
          rig.slashEcho.visible = true;
          rig.slashEcho.rotation.set(
            arcTiltX * 0.8,
            rig.slashArc.rotation.y - 0.48,
            -arcTiltZ * 0.35
          );
          rig.slashEcho.scale.set(
            pulse * arcScale * arcStretchX * 1.12,
            pulse * arcScale * 1.06,
            pulse * arcScale * arcStretchZ * 1.12
          );
          rig.slashEchoMat.color.set(
            echoColorOverride ||
              (isHyper
                ? '#fef08a'
                : isThemedSkin
                  ? st.secondaryColor || st.glowColor
                  : '#ffffff')
          );
          rig.slashEchoMat.opacity = Math.sin(sp * Math.PI) * (slot === 'ultimate' || isHyper ? 0.88 : 0.68);
        } else {
          rig.slashArc.visible = false;
          rig.slashEcho.visible = false;
        }
      } else if (f.landAnimMs > 0) {
        rig.runBlend = THREE.MathUtils.damp(rig.runBlend, 0, 14, dtSec);
        const lp = THREE.MathUtils.clamp(f.landAnimMs / 220, 0, 1);
        const squash = Math.sin(lp * Math.PI);
        rig.bodyGroup.rotation.x = 0.08 * squash;
        rig.bodyGroup.scale.set(1 + 0.26 * squash, 1 - 0.26 * squash, 1 + 0.26 * squash);
        rig.slashArc.visible = false;
        rig.slashEcho.visible = false;
      } else if (!f.isGrounded) {
        rig.runBlend = THREE.MathUtils.damp(rig.runBlend, 0, 14, dtSec);
        const airStretch = THREE.MathUtils.clamp(Math.abs(f.vy) * 0.028, 0.06, 0.22);
        const isTripleFlip = f.fighterId === 'murphy-jr' && f.jumpsRemaining === 0 && f.vy > -1.5;
        rig.bodyGroup.rotation.x = isTripleFlip ? t * 18 : f.vy > 0 ? -0.14 : 0.18;
        rig.bodyGroup.scale.set(1 - airStretch * 0.55, 1 + airStretch, 1 - airStretch * 0.55);
        if (rig.weaponArm) {
          rig.weaponArm.rotation.x = rig.baseWeaponArmX - 0.68;
          rig.weaponArm.rotation.z = rig.baseWeaponArmZ + rightOut * 0.35;
        }
        if (rig.leftArm) {
          rig.leftArm.rotation.x = rig.baseLeftArmX - 0.68;
          rig.leftArm.rotation.z = rig.baseLeftArmZ + leftOut * 0.35;
        }
        if (rig.leftLeg) rig.leftLeg.rotation.x = isTripleFlip ? -0.68 : 0.38;
        if (rig.rightLeg) rig.rightLeg.rotation.x = isTripleFlip ? 0.68 : -0.25;
        rig.slashArc.visible = false;
        rig.slashEcho.visible = false;
      } else {
        // Unified smoothly damped locomotion + idle breathing with per-fighter walk profile
        const prof = getFighterAnimProfile(f.fighterId);
        const isTurbo = f.speedBoostMs > 0;
        const targetBlend = isMoving ? THREE.MathUtils.clamp((speed - 0.4) / 4.2, 0.25, 1) : 0;
        rig.runBlend = THREE.MathUtils.damp(rig.runBlend, targetBlend, isMoving ? 14 : 11, dtSec);
        if (isMoving) {
          rig.walkPhase +=
            dtSec * Math.max(2.6, speed) * prof.cadence * st.anim.cadenceMult * (isTurbo ? 1.24 : 1);
          if (rig.walkPhase > Math.PI * 200) rig.walkPhase -= Math.PI * 200;
        }

        const rb = rig.runBlend;
        const ib = 1 - rb;
        const stride = Math.sin(rig.walkPhase);
        const strideSign = stride >= 0 ? 1 : -1;
        if (isMoving && rb > 0.38 && rig.lastStrideSign !== 0 && strideSign !== rig.lastStrideSign) {
          const backX = -Math.cos(f.facingAngle);
          const backZ = -Math.sin(f.facingAngle);
          this.spawnDustPuff(
            f.x + backX * 0.28 - backZ * strideSign * 0.18,
            0.1,
            f.z + backZ * 0.28 + backX * strideSign * 0.18,
            backX * (1.2 + rb * 0.8),
            0.65,
            backZ * (1.2 + rb * 0.8),
            isThemedSkin ? st.trailColor : '#e2e8f0',
            isTurbo ? 0.72 : 0.52,
            0.3
          );
        }
        rig.lastStrideSign = strideSign;
        const hop = Math.abs(stride);
        const stepBounce = Math.pow(hop, 1.48);
        const breath = Math.sin(t * 4.6 + f.slot);
        const turboMult = isTurbo ? 1.22 : 1;

        const clampedLeanAdd = THREE.MathUtils.clamp(st.anim.leanAdd, -0.015, 0.035);
        const clampedSwayMult = THREE.MathUtils.clamp(st.anim.swayMult, 0.5, 1.0);
        rig.bodyGroup.rotation.x =
          (prof.lean + clampedLeanAdd) * (isTurbo ? 1.18 : 1) * rb + breath * 0.012 * ib;
        rig.bodyGroup.rotation.z += stride * prof.swayRoll * clampedSwayMult * rb;
        if (f.spinMs <= 0) {
          rig.bodyGroup.rotation.y += -stride * prof.twistYaw * rb;
        }

        const lat = stride * prof.hipShift * rb;
        rig.bodyGroup.position.set(
          -Math.sin(f.facingAngle) * lat,
          Math.max(0, breath * 0.056) * ib + stepBounce * prof.hop * st.anim.hopMult * turboMult * rb,
          Math.cos(f.facingAngle) * lat
        );

        const idleSx = 1 - breath * 0.026;
        const idleSy = 1 + breath * 0.044;
        const runSquash = (stepBounce - 0.42) * prof.squashAmp;
        const runSx = 1 - runSquash * 0.72;
        const runSy = 1 + runSquash * 1.18;
        const runSz = (isTurbo ? 1.07 : 1) - runSquash * 0.45;
        rig.bodyGroup.scale.set(
          THREE.MathUtils.lerp(idleSx, runSx, rb),
          THREE.MathUtils.lerp(idleSy, runSy, rb),
          THREE.MathUtils.lerp(idleSx, runSz, rb)
        );

        if (rig.leftLeg) {
          rig.leftLeg.rotation.x = stride * prof.legAmp * turboMult * rb;
          rig.leftLeg.position.y = rig.baseLeftLegY + Math.max(0, -stride) * prof.footLift * rb;
          rig.leftLeg.position.z = rig.baseLeftLegZ - stride * 0.08 * rb;
        }
        if (rig.rightLeg) {
          rig.rightLeg.rotation.x = -stride * prof.legAmp * turboMult * rb;
          rig.rightLeg.position.y = rig.baseRightLegY + Math.max(0, stride) * prof.footLift * rb;
          rig.rightLeg.position.z = rig.baseRightLegZ + stride * 0.08 * rb;
        }

        const idleArm = Math.sin(t * 3.1 + f.slot) * 0.08 * ib;
        if (rig.leftArm) {
          rig.leftArm.rotation.x =
            rig.baseLeftArmX - idleArm + (-stride * prof.armAmp * turboMult + prof.armBackBias) * rb;
          rig.leftArm.rotation.y = stride * 0.16 * rb;
          rig.leftArm.rotation.z = rig.baseLeftArmZ + leftOut * (prof.armFlare + hop * 0.08) * rb;
        }
        if (rig.weaponArm) {
          rig.weaponArm.rotation.x =
            rig.baseWeaponArmX + idleArm + (stride * prof.armAmp * 0.9 * turboMult + prof.armBackBias) * rb;
          rig.weaponArm.rotation.y = stride * 0.16 * rb;
          rig.weaponArm.rotation.z = rig.baseWeaponArmZ + rightOut * (prof.armFlare + hop * 0.08) * rb;
        }

        if (rig.altPart) {
          rig.altPart.position.y = rig.baseAltPartY + Math.abs(Math.cos(rig.walkPhase)) * 0.22 * rb;
          rig.altPart.rotation.z = -stride * 0.03 * rb;
        }
        rig.slashArc.visible = false;
        rig.slashEcho.visible = false;
      }

      // Landing dust puff burst when touching down from a jump
      if (!rig.wasGrounded && f.isGrounded) {
        const puffCol = isThemedSkin ? st.trailColor : '#e2e8f0';
        for (let d = 0; d < 5; d++) {
          const a = (d / 5) * Math.PI * 2 + f.slot;
          this.spawnDustPuff(
            f.x + Math.cos(a) * 0.26,
            0.12,
            f.z + Math.sin(a) * 0.26,
            Math.cos(a) * 2.4,
            0.9 + (d % 2) * 0.32,
            Math.sin(a) * 2.4,
            puffCol,
            0.84,
            0.38
          );
        }
      }
      rig.wasGrounded = f.isGrounded;

      // Gentle skin-driven hover levitation (e.g. angel, galaxy, void, hyper, crystal skins)
      if ((st.anim.hoverY > 0 || st.anim.hoverAmp > 0) && f.isGrounded && f.dashAnimMs <= 0 && f.landAnimMs <= 0) {
        rig.bodyGroup.position.y +=
          st.anim.hoverY + (st.anim.hoverAmp > 0 ? Math.sin(t * 4.2 + f.slot * 1.1) * st.anim.hoverAmp : 0);
      }

      // Snappy backward hit-recoil nudge + squash-tilt on damage flash
      if (f.hitFlashMs > 0) {
        const hitRatio = THREE.MathUtils.clamp(f.hitFlashMs / 140, 0, 1);
        const snap = Math.sin(hitRatio * Math.PI * 0.5);
        rig.bodyGroup.position.x -= Math.cos(f.facingAngle) * 0.28 * snap;
        rig.bodyGroup.position.z -= Math.sin(f.facingAngle) * 0.28 * snap;
        rig.bodyGroup.rotation.x -= 0.22 * snap;
        rig.bodyGroup.rotation.z += Math.sin(t * 58) * 0.06 * snap;
        rig.bodyGroup.scale.x *= 1 + 0.16 * snap;
        rig.bodyGroup.scale.y *= 1 - 0.14 * snap;
      }

      rig.hitMaterials.forEach((mat, idx) => {
        if (f.hitFlashMs > 0) {
          mat.color.set('#fca5a5');
          mat.emissive.set('#dc2626');
          mat.emissiveIntensity = 0.45;
        } else if (isHyper) {
          mat.color.copy(rig.baseColors[idx]);
          mat.emissive.set(Math.sin(t * 14) > 0 ? '#f59e0b' : '#d946ef');
          mat.emissiveIntensity = 0.22 + Math.abs(Math.sin(t * 10)) * 0.12;
        } else if (isSlowed) {
          mat.color.copy(rig.baseColors[idx]);
          mat.emissive.set('#38bdf8');
          mat.emissiveIntensity = 0.22;
        } else {
          mat.color.copy(rig.baseColors[idx]);
          const baseEmInt = rig.baseEmissiveIntensities[idx] || 0;
          const atkSurge = f.attackAnimMs > 0 ? 0.16 * Math.sin(Math.min(1, f.attackAnimMs / 340) * Math.PI) : 0;
          if (st.archetype === 'hyper') {
            this.scratchColor.setHSL((t * 0.45 + idx * 0.12) % 1, 0.9, 0.56);
            mat.emissive.copy(this.scratchColor);
            mat.emissiveIntensity = Math.max(0.32, baseEmInt) + atkSurge;
          } else if (baseEmInt > 0 && rig.baseEmissives[idx]) {
            mat.emissive.copy(rig.baseEmissives[idx]);
            mat.emissiveIntensity = baseEmInt + (this.visualSettings.fighterHighlight ? 0.09 : 0) + atkSurge;
          } else if (this.visualSettings.fighterHighlight || atkSurge > 0.01) {
            mat.emissive.copy(rig.baseColors[idx]);
            mat.emissiveIntensity = (this.visualSettings.fighterHighlight ? 0.09 : 0) + atkSurge * 0.85;
          } else {
            mat.emissive.set('#000000');
            mat.emissiveIntensity = 0;
          }
        }
      });

      rig.stunRing.visible = f.stunMs > 0;
      if (rig.stunRing.visible) {
        rig.stunRing.rotation.y = t * 6.5;
      }

      rig.shieldMesh.visible = f.shieldMs > 0 || f.counterMs > 0;
      if (rig.shieldMesh.visible) {
        rig.shieldMesh.rotation.y = t * 2.5;
        (rig.shieldMesh.material as THREE.MeshBasicMaterial).color.set(
          f.counterMs > 0 ? '#f59e0b' : '#38bdf8'
        );
      }
      rig.auraMesh.visible = f.ultCharge >= 100;
      if (rig.auraMesh.visible) {
        rig.auraMesh.position.y = -f.y + 0.08;
        rig.auraMesh.rotation.z = t * 3.1;
        rig.auraMesh.scale.setScalar(1 + Math.sin(t * 6.5) * 0.08);
      }

      if (rig.skinFxGroup) {
        animateSkinFx3D(rig.skinFxGroup, rig.skinFxKind, t + f.slot * 0.5, isMoving, f.attackAnimMs > 0);
      }

      rig.hyperAura.visible = isHyper;
      if (rig.hyperAura.visible) {
        rig.hyperAura.position.y = -f.y + 0.095;
        rig.hyperAura.rotation.z = -t * 4.4;
        rig.hyperAura.scale.setScalar(1 + Math.sin(t * 10) * 0.1);
        (rig.hyperAura.material as THREE.MeshBasicMaterial).color.set(
          Math.sin(t * 8) > 0 ? '#f0abfc' : '#facc15'
        );
      }

      rig.frostShell.visible = isSlowed;
      if (rig.frostShell.visible) {
        rig.frostShell.position.y = -f.y + 0.075;
        rig.frostShell.rotation.z = t * 2.1;
        rig.frostShell.scale.setScalar(0.95 + Math.sin(t * 8) * 0.06);
      }

      rig.speedRing.visible = f.speedBoostMs > 0;
      if (rig.speedRing.visible) {
        rig.speedRing.position.y = -f.y + 0.07;
        const sp = 1 + Math.sin(t * 14) * 0.12;
        rig.speedRing.scale.setScalar(sp);
      }

      const shownOrbs = Math.min(5, Math.max(0, f.powerCubes || 0));
      rig.cubeOrbsGroup.visible = shownOrbs > 0;
      if (shownOrbs > 0) {
        rig.cubeOrbsGroup.rotation.y = t * 2.4 + f.slot;
        for (let o = 0; o < 5; o++) {
          const orb = rig.cubeOrbs[o];
          if (o < shownOrbs) {
            orb.visible = true;
            const a = (o / shownOrbs) * Math.PI * 2;
            orb.position.set(Math.cos(a) * 1.18, Math.sin(t * 4.5 + o) * 0.16, Math.sin(a) * 1.18);
            orb.rotation.set(t * 2, t * 2.6, 0);
          } else {
            orb.visible = false;
          }
        }
      }

      const isBounty = state.bountySlot === f.slot;
      rig.bountyCrown.visible = isBounty;
      if (isBounty) {
        rig.bountyCrown.rotation.y = t * 2.2;
        rig.bountyCrown.position.y = rig.topY * 1.16 + 0.62 + Math.sin(t * 4.2) * 0.08;
      }

      if (!hiddenEnemy) {
        const labelH = Math.max(2.65, rig.topY * 1.16 + (isBounty ? 1.42 : 0.92));
        this.scratchVec.set(f.x, f.y + labelH, f.z).project(this.camera);
        if (this.scratchVec.z < 1) {
          fighterLabels.push({
            slot: f.slot,
            x: (this.scratchVec.x * 0.5 + 0.5) * w,
            y: (-this.scratchVec.y * 0.5 + 0.5) * h,
            visible: true,
          });
        }
      }
    }

    const crates = state.crates || [];
    const hazards = state.hazards || [];
    this.syncCrates(crates, state.elapsedMs);
    this.syncHazards(hazards, state.elapsedMs);
    this.syncPickups(state.pickups, state.elapsedMs);
    this.syncProjectiles(state.projectiles, state.elapsedMs);
    this.syncEffects(state.effects);
    this.syncInkBoss(state.inkBoss || null, t);

    const crateLabels: ProjectedCrateLabel[] = [];
    for (const c of crates) {
      const kind = c.kind || 'normal';
      const damaged = c.hp < c.maxHp;
      if (!damaged) {
        if (kind === 'normal') continue;
        const dist = you ? Math.hypot(c.x - you.x, c.z - you.z) : 0;
        if (dist > 30) continue;
      }
      this.scratchVec.set(c.x, kind === 'golden' ? 2.2 : 1.98, c.z).project(this.camera);
      if (this.scratchVec.z < 1) {
        crateLabels.push({
          id: c.id,
          x: (this.scratchVec.x * 0.5 + 0.5) * w,
          y: (-this.scratchVec.y * 0.5 + 0.5) * h,
          hp: c.hp,
          maxHp: c.maxHp,
          kind,
        });
      }
    }

    const pickupLabels: ProjectedPickupLabel[] = [];
    for (const pk of state.pickups) {
      if (pk.kind !== 'cube') continue;
      const dist = you ? Math.hypot(pk.x - you.x, pk.z - you.z) : 0;
      if (dist > 34) continue;
      this.scratchVec.set(pk.x, pk.y + 1.85, pk.z).project(this.camera);
      if (this.scratchVec.z < 1) {
        pickupLabels.push({
          id: pk.id,
          x: (this.scratchVec.x * 0.5 + 0.5) * w,
          y: (-this.scratchVec.y * 0.5 + 0.5) * h,
          kind: pk.kind,
        });
      }
    }

    const effectLabels: ProjectedEffectLabel[] = [];
    for (const fx of state.effects) {
      if (!fx.label) continue;
      this.scratchVec.set(fx.x, fx.y + 0.45, fx.z).project(this.camera);
      if (this.scratchVec.z < 1) {
        effectLabels.push({
          id: fx.id,
          x: (this.scratchVec.x * 0.5 + 0.5) * w,
          y: (-this.scratchVec.y * 0.5 + 0.5) * h,
          text: fx.label,
          color: fx.color,
          opacity: Math.min(1, fx.lifeMs / 300),
        });
      }
    }

    this.renderer.render(this.scene, this.camera);
    return { fighterLabels, effectLabels, crateLabels, pickupLabels };
  }

  public dispose(): void {
    this.disposed = true;
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    const collectMat = (mat: THREE.Material | undefined) => {
      if (!mat) return;
      materials.add(mat);
      if ('map' in mat && mat.map instanceof THREE.Texture) textures.add(mat.map);
      if ('emissiveMap' in mat && mat.emissiveMap instanceof THREE.Texture) textures.add(mat.emissiveMap);
      if ('bumpMap' in mat && mat.bumpMap instanceof THREE.Texture) textures.add(mat.bumpMap);
    };

    this.scene.traverse((obj) => {
      const m = obj as THREE.Mesh | THREE.Line | THREE.LineSegments | THREE.Points;
      if (
        (m as THREE.Mesh).isMesh ||
        (m as THREE.Line).isLine ||
        (m as THREE.LineSegments).isLineSegments ||
        (m as THREE.Points).isPoints
      ) {
        if (m.geometry) geometries.add(m.geometry);
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => collectMat(mat));
        } else {
          collectMat(m.material as THREE.Material | undefined);
        }
      }
    });

    for (const tx of [
      this.floorTex,
      this.powerCubeTex,
      this.crateTex,
      this.goldenCrateTex,
      this.inkBombCrateTex,
      this.speedPadTex,
      this.stormOuterTex,
      this.stormInnerTex,
    ]) {
      if (tx) textures.add(tx);
    }
    this.extraTextures.forEach((tx) => textures.add(tx));
    for (const rig of this.fighterRigs.values()) {
      rig.textures.forEach((tx) => textures.add(tx));
      rig.textures = [];
    }

    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((tx) => tx.dispose());
    this.attackTex.dispose();
    this.extraTextures = [];
    this.fighterRigs.clear();
    this.envRT?.dispose();
    this.pmrem?.dispose();
    this.renderer.dispose();
  }
}
