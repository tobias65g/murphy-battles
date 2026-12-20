import * as THREE from 'three';
import { FighterSkin } from '../shared/gameData';
import { SkinAuraKind, SkinThemeSpec, getSkinTheme, isNonDefaultTheme } from '../shared/skinThemes';
import {
  buildCustomSkinProp3D,
  buildFlameWick3D,
  buildRoaringFlameCrown3D,
  buildSkinFx3D,
  buildVikingHelmet3D,
  paintSkinSurface3D,
} from './SkinFx3D';

export interface FighterModelParts {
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
  topY: number;
  hitMaterials: THREE.MeshStandardMaterial[];
  baseColors: THREE.Color[];
  baseEmissives: THREE.Color[];
  baseEmissiveIntensities: number[];
  skinFxGroup: THREE.Group | null;
  skinFxKind: SkinAuraKind;
  skinTheme: SkinThemeSpec;
}

type RegisterTex = (t: THREE.Texture) => THREE.Texture;

function markNoOutline(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    child.userData.noOutline = true;
  });
}

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw * 0.9, hh * 0.9);
  const s = new THREE.Shape();
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  registerTexture: RegisterTex,
  wrapS: THREE.Wrapping = THREE.ClampToEdgeWrapping
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  registerTexture(tex);
  return tex;
}

/** Multi-point jeweled golden crown (used for both Crown skin accessory & Bounty Leader). */
export function buildCrownMesh(scale = 1, baseColor = '#facc15', accentGem = '#ef4444'): THREE.Group {
  const grp = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    emissive: '#b45309',
    emissiveIntensity: 0.22,
    metalness: 0.78,
    roughness: 0.2,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.2,
    metalness: 0.85,
    roughness: 0.16,
  });
  const velvetMat = new THREE.MeshStandardMaterial({
    color: '#991b1b',
    roughness: 0.88,
    metalness: 0.04,
  });

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.15, 18), goldMat);
  band.position.y = 0.075;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.036, 8, 22), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.015;
  const upperRim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.022, 8, 22), rimMat);
  upperRim.userData.sharedMat = true;
  upperRim.rotation.x = Math.PI / 2;
  upperRim.position.y = 0.145;
  const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 10), velvetMat);
  cushion.scale.set(1, 0.62, 1);
  cushion.position.y = 0.12;
  const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), rimMat);
  topOrb.userData.sharedMat = true;
  topOrb.position.y = 0.285;
  grp.add(band, rim, upperRim, cushion, topOrb);

  const spikes = 5;
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    const isFront = i === 0;
    const h = isFront ? 0.3 : 0.2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(isFront ? 0.115 : 0.092, h, 4), goldMat);
    spike.userData.sharedMat = true;
    spike.position.set(Math.sin(a) * 0.285, 0.13 + h * 0.44, Math.cos(a) * 0.285);
    spike.rotation.order = 'YXZ';
    spike.rotation.y = a;
    spike.rotation.x = 0.14;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(isFront ? 0.055 : 0.038, 8, 8), rimMat);
    bead.userData.sharedMat = true;
    bead.position.set(Math.sin(a) * 0.315, 0.15 + h * 0.92, Math.cos(a) * 0.315);
    grp.add(spike, bead);
  }

  const gemColors = ['#10b981', accentGem, '#38bdf8'];
  for (let g = 0; g < 3; g++) {
    const a = (g - 1) * 0.92;
    const isCenter = g === 1;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(isCenter ? 0.07 : 0.05, 0),
      new THREE.MeshStandardMaterial({
        color: gemColors[g],
        emissive: gemColors[g],
        emissiveIntensity: 0.56,
        roughness: 0.1,
        metalness: 0.18,
      })
    );
    gem.position.set(Math.sin(a) * 0.325, 0.08, Math.cos(a) * 0.325);
    gem.scale.set(1, 1.2, 0.62);
    gem.rotation.y = a;
    grp.add(gem);
  }

  markNoOutline(grp);
  grp.scale.setScalar(scale);
  return grp;
}

function addAccessory3D(
  parent: THREE.Group,
  skin: FighterSkin,
  theme: SkinThemeSpec,
  topY: number,
  bodyRadius: number,
  skipGlasses = false,
  skipHeadband = false
): void {
  if (theme.isViking) {
    const helm = buildVikingHelmet3D(bodyRadius);
    helm.position.y = topY - 0.14;
    parent.add(helm);
    return;
  }
  const acc = skin.accessory;
  const custom = buildCustomSkinProp3D(skin.id, theme, bodyRadius);
  if (custom) {
    custom.group.position.y = topY - 0.03;
    parent.add(custom.group);
    if (acc === 'none' || (custom.replacesHat && (acc === 'crown' || acc === 'halo' || acc === 'flames'))) {
      return;
    }
  }
  if (acc === 'none') return;
  if (skipGlasses && acc === 'glasses') return;
  if (skipHeadband && acc === 'headband') return;

  if (acc === 'crown') {
    const crown = buildCrownMesh(0.98, theme.archetype === 'hyper' ? '#22d3ee' : '#facc15', theme.glowColor || '#ef4444');
    crown.position.y = topY - 0.02;
    parent.add(crown);
  } else if (acc === 'halo') {
    const haloGrp = new THREE.Group();
    const hCol = theme.archetype === 'hyper' ? '#f0abfc' : '#fef08a';
    const hEm = theme.archetype === 'hyper' ? '#a855f7' : '#facc15';
    const goldMat = new THREE.MeshStandardMaterial({
      color: hCol,
      emissive: hEm,
      emissiveIntensity: 0.78,
      metalness: 0.72,
      roughness: 0.18,
    });
    const outer = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.34, bodyRadius * 0.78), 0.046, 10, 24), goldMat);
    outer.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.TorusGeometry(Math.max(0.22, bodyRadius * 0.52), 0.022, 8, 20), goldMat);
    inner.userData.sharedMat = true;
    inner.rotation.x = Math.PI / 2;
    haloGrp.add(outer, inner);
    haloGrp.position.y = topY + 0.24;
    markNoOutline(haloGrp);
    parent.add(haloGrp);
  } else if (acc === 'headband') {
    const grp = new THREE.Group();
    const bandMat = new THREE.MeshStandardMaterial({
      color: isNonDefaultTheme(theme) ? theme.headbandColor : '#dc2626',
      emissive: isNonDefaultTheme(theme) ? theme.headbandColor : '#000000',
      emissiveIntensity: isNonDefaultTheme(theme) ? 0.16 : 0,
      roughness: 0.62,
      metalness: 0.08,
    });
    const r = Math.max(0.34, bodyRadius * 0.94);
    const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.056, 8, 22), bandMat);
    band.rotation.x = Math.PI / 2;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), bandMat);
    knot.userData.sharedMat = true;
    knot.position.set(0, 0, -r - 0.02);
    for (const s of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.032, 0.4), bandMat);
      tail.userData.sharedMat = true;
      tail.position.set(s * 0.1, -0.05, -r - 0.22);
      tail.rotation.y = s * -0.35;
      tail.rotation.x = -0.25;
      grp.add(tail);
    }
    grp.add(band, knot);
    grp.position.y = topY - 0.22;
    markNoOutline(grp);
    parent.add(grp);
  } else if (acc === 'glasses') {
    const grp = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.24, metalness: 0.42 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: isNonDefaultTheme(theme) ? theme.glowColor : '#38bdf8',
      emissiveIntensity: 0.28,
      roughness: 0.1,
      metalness: 0.3,
      transparent: true,
      opacity: 0.86,
    });
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.04), frameMat);
      rim.userData.sharedMat = s === 1;
      rim.position.set(s * 0.16, 0, 0);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.095), lensMat);
      lens.userData.sharedMat = s === 1;
      lens.position.set(s * 0.16, 0, 0.022);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.42), frameMat);
      arm.userData.sharedMat = true;
      arm.position.set(s * 0.28, 0.02, -0.2);
      grp.add(rim, lens, arm);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.04), frameMat);
    bridge.userData.sharedMat = true;
    grp.add(bridge);
    grp.position.set(0, topY - 0.32, bodyRadius * 0.94);
    markNoOutline(grp);
    parent.add(grp);
  } else if (acc === 'cyber') {
    const grp = new THREE.Group();
    const vCol = isNonDefaultTheme(theme) ? theme.glowColor : skin.accentColor;
    const visorMat = new THREE.MeshStandardMaterial({
      color: vCol,
      emissive: vCol,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const scanMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const podMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.82, roughness: 0.2 });
    const r = Math.max(0.32, bodyRadius * 0.98);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.17, 16, 1, true, -Math.PI * 0.44, Math.PI * 0.88), visorMat);
    const scan = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.008, r + 0.008, 0.032, 16, 1, true, -Math.PI * 0.36, Math.PI * 0.72), scanMat);
    grp.add(visor, scan);
    for (const s of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.075, 10), podMat);
      pod.userData.sharedMat = s === 1;
      pod.rotation.z = Math.PI / 2;
      pod.position.set(s * r, 0, 0);
      grp.add(pod);
    }
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.28, 6), podMat);
    ant.userData.sharedMat = true;
    ant.position.set(r, 0.18, 0);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), scanMat);
    tip.userData.sharedMat = true;
    tip.position.set(r, 0.33, 0);
    grp.add(ant, tip);
    grp.position.set(0, topY - 0.3, 0);
    markNoOutline(grp);
    parent.add(grp);
  } else if (acc === 'flames') {
    const crown = buildRoaringFlameCrown3D(theme, bodyRadius);
    crown.position.y = topY - 0.06;
    parent.add(crown);
  } else if (acc === 'spark') {
    const grp = new THREE.Group();
    const sCol = isNonDefaultTheme(theme) ? theme.glowColor : '#fef08a';
    const starMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: sCol,
      emissiveIntensity: 0.82,
      metalness: 0.55,
      roughness: 0.14,
    });
    const sGeo = new THREE.OctahedronGeometry(0.095, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const star = new THREE.Mesh(sGeo, starMat);
      star.userData.sharedGeo = i > 0;
      star.userData.sharedMat = i > 0;
      star.position.set(Math.cos(a) * (bodyRadius + 0.16), (i % 2) * 0.15, Math.sin(a) * (bodyRadius + 0.16));
      star.scale.set(0.85, 1.45, 0.85);
      grp.add(star);
    }
    grp.position.y = topY - 0.04;
    markNoOutline(grp);
    parent.add(grp);
  }
}

function buildPencilProp(
  length: number,
  radius: number,
  barrelColor = '#facc15',
  emissive?: string,
  emissiveIntensity = 0
): THREE.Group {
  const grp = new THREE.Group();
  const barrelLen = length * 0.66;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, barrelLen, 6),
    new THREE.MeshStandardMaterial({
      color: barrelColor,
      emissive: emissive || '#000000',
      emissiveIntensity,
      roughness: emissiveIntensity > 0 ? 0.22 : 0.36,
      metalness: emissiveIntensity > 0 ? 0.32 : 0.05,
    })
  );
  barrel.position.y = barrelLen / 2;
  const wood = new THREE.Mesh(
    new THREE.ConeGeometry(radius, length * 0.2, 6),
    new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.72 })
  );
  wood.position.y = barrelLen + length * 0.1;
  const lead = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.36, length * 0.075, 6),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.25, metalness: 0.4 })
  );
  lead.position.y = barrelLen + length * 0.175;
  const ferrule = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, length * 0.08, 10),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.18 })
  );
  ferrule.position.y = -length * 0.04;
  const eraser = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.98, radius * 0.98, length * 0.09, 10),
    new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.78 })
  );
  eraser.position.y = -length * 0.12;
  grp.add(barrel, wood, lead, ferrule, eraser);
  markNoOutline(grp);
  return grp;
}

export function buildFighter3DParts(
  fighterId: string,
  skin: FighterSkin,
  registerTexture: RegisterTex
): FighterModelParts {
  const bodyGroup = new THREE.Group();
  const hitMaterials: THREE.MeshStandardMaterial[] = [];
  const baseColors: THREE.Color[] = [];
  const baseEmissives: THREE.Color[] = [];
  const baseEmissiveIntensities: number[] = [];

  const theme = getSkinTheme(fighterId, skin.id);
  const isThemed = isNonDefaultTheme(theme);

  const regMat = (opts: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(opts);
    hitMaterials.push(m);
    baseColors.push(m.color.clone());
    baseEmissives.push(m.emissive.clone());
    baseEmissiveIntensities.push(m.emissiveIntensity);
    return m;
  };

  const ink = skin.inkColor || '#0f172a';
  const fill = skin.fillColor || '#ef4444';
  const accent = skin.accentColor || '#f59e0b';
  const secondary = skin.secondaryColor || '#fde68a';

  const themedFillTex = isThemed
    ? makeCanvasTex(
        256,
        256,
        (ctx, w, h) => {
          paintSkinSurface3D(ctx, w, h, theme, fill, false);
        },
        registerTexture,
        THREE.RepeatWrapping
      )
    : null;

  const isMatTransparent =
    Boolean(theme.material.transparent) ||
    (typeof theme.material.opacity === 'number' && theme.material.opacity < 1);

  const themeMatProps = isThemed
    ? {
        roughness: theme.material.roughness,
        metalness: theme.material.metalness,
        emissive: theme.material.emissive,
        emissiveIntensity: theme.material.emissiveIntensity,
        transparent: isMatTransparent,
        opacity: theme.material.opacity ?? 1,
      }
    : {};

  const inkMat = new THREE.MeshStandardMaterial({ color: ink, roughness: 0.26, metalness: 0.12 });
  const whiteGlossMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, metalness: 0.04 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.62, metalness: 0.04 });
  const blushMat = new THREE.MeshStandardMaterial({
    color: '#fb7185',
    transparent: true,
    opacity: 0.58,
    roughness: 0.78,
  });

  const fillMat = regMat(
    isThemed
      ? { color: '#ffffff', map: themedFillTex, ...themeMatProps }
      : { color: fill, roughness: 0.32, metalness: 0.07 }
  );
  const accentMat = regMat(
    isThemed
      ? {
          color: accent,
          roughness: Math.min(0.28, theme.material.roughness + 0.04),
          metalness: Math.max(0.18, theme.material.metalness * 0.78),
          emissive: theme.material.emissive,
          emissiveIntensity: theme.material.emissiveIntensity * 0.55,
        }
      : { color: accent, roughness: 0.26, metalness: 0.15 }
  );
  const secMat = regMat(
    isThemed
      ? {
          color: secondary,
          roughness: 0.32,
          metalness: theme.material.metalness * 0.45,
          emissive: theme.material.emissive,
          emissiveIntensity: theme.material.emissiveIntensity * 0.28,
        }
      : { color: secondary, roughness: 0.38, metalness: 0.08 }
  );

  let leftLeg: THREE.Object3D | null = null;
  let rightLeg: THREE.Object3D | null = null;
  let leftArm: THREE.Object3D | null = null;
  let weaponArm: THREE.Object3D | null = null;
  let altPart: THREE.Object3D | null = null;
  let secondaryPart: THREE.Object3D | null = null;
  let browL: THREE.Object3D | null = null;
  let browR: THREE.Object3D | null = null;
  let mouthMesh: THREE.Object3D | null = null;
  let normalEyesGroup: THREE.Group | null = null;
  let hitEyesGroup: THREE.Group | null = null;
  let topY = 1.65;
  let accRadius = 0.42;

  /** Hip-pivoted articulated leg with stylized sneaker (sole + toe cap + collar). */
  const makeSneakerLeg = (
    hipX: number,
    hipY: number,
    shoeColor = ink,
    legColor = ink,
    scale = 1
  ): THREE.Group => {
    const hip = new THREE.Group();
    hip.position.set(hipX, hipY, 0);
    const legH = Math.max(0.18, hipY - 0.11 * scale);
    const sockMat = new THREE.MeshStandardMaterial({ color: legColor, roughness: 0.56 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.28, metalness: 0.1 });
    const heelMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.2, metalness: 0.24 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068 * scale, 0.056 * scale, legH, 12), sockMat);
    shaft.position.y = -legH / 2;
    const sockRim = new THREE.Mesh(new THREE.TorusGeometry(0.072 * scale, 0.018 * scale, 6, 14), whiteGlossMat);
    sockRim.rotation.x = Math.PI / 2;
    sockRim.position.y = -legH + 0.028 * scale;
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.076 * scale, 0.058 * scale, 12), soleMat);
    ankle.position.y = -legH;
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.116 * scale, 14, 12), shoeMat);
    shoe.scale.set(0.95, 0.7, 1.44);
    shoe.position.set(0, -hipY + 0.088 * scale, 0.068 * scale);
    const heelCup = new THREE.Mesh(new THREE.CylinderGeometry(0.098 * scale, 0.104 * scale, 0.085 * scale, 12), heelMat);
    heelCup.position.set(0, -hipY + 0.072 * scale, -0.028 * scale);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.204 * scale, 0.044 * scale, 0.308 * scale), soleMat);
    sole.position.set(0, -hipY + 0.022 * scale, 0.068 * scale);
    const soleLip = new THREE.Mesh(new THREE.BoxGeometry(0.212 * scale, 0.016 * scale, 0.314 * scale), inkMat);
    soleLip.position.set(0, -hipY + 0.044 * scale, 0.068 * scale);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.075 * scale, 12, 8), soleMat);
    toeCap.scale.set(1.08, 0.54, 0.74);
    toeCap.position.set(0, -hipY + 0.062 * scale, 0.18 * scale);
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.096 * scale, 0.02 * scale, 0.09 * scale), soleMat);
    lace.position.set(0, -hipY + 0.15 * scale, 0.084 * scale);
    lace.rotation.x = 0.32;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.212 * scale, 0.018 * scale, 0.135 * scale), whiteGlossMat);
    stripe.position.set(0, -hipY + 0.074 * scale, 0.056 * scale);
    hip.add(shaft, sockRim, ankle, shoe, heelCup, sole, soleLip, toeCap, lace, stripe);
    markNoOutline(hip);
    return hip;
  };

  const addSneakerLegs = (spreadX: number, hipY: number, shoeColor = ink, legColor = ink, scale = 1) => {
    leftLeg = makeSneakerLeg(spreadX, hipY, shoeColor, legColor, scale);
    rightLeg = makeSneakerLeg(-spreadX, hipY, shoeColor, legColor, scale);
    bodyGroup.add(leftLeg, rightLeg);
  };

  /** Shoulder-pivoted articulated arm with shoulder cap, tapered sleeve, ribbed cuff & contoured glove. */
  const makeGlovedArm = (
    sx: number,
    sy: number,
    sz: number,
    len: number,
    armColor = ink,
    gloveColor = '#ffffff',
    radius = 0.058
  ): THREE.Group => {
    const sh = new THREE.Group();
    sh.position.set(sx, sy, sz);
    const aMat = new THREE.MeshStandardMaterial({ color: armColor, roughness: 0.44, metalness: 0.06 });
    const gMat = new THREE.MeshStandardMaterial({ color: gloveColor, roughness: 0.2, metalness: 0.08 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.12, 10, 8), aMat);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.04, radius * 0.86, len, 12), aMat);
    tube.position.y = -len / 2;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.24, 0.03, 8, 14), soleMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -len + 0.015;
    const cuffBand = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.06, radius * 1.12, 0.04, 12), inkMat);
    cuffBand.position.y = -len + 0.052;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.72, 14, 12), gMat);
    glove.scale.set(1.06, 0.94, 1.08);
    glove.position.set(0, -len - radius * 0.72, 0.024);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.82, 10, 8), gMat);
    thumb.position.set(sx >= 0 ? -radius * 1.22 : radius * 1.22, -len - radius * 0.46, radius * 0.98);
    const knuckle = new THREE.Mesh(new THREE.CapsuleGeometry(radius * 0.36, radius * 0.9, 4, 8), whiteGlossMat);
    knuckle.rotation.z = Math.PI / 2;
    knuckle.position.set(0, -len - radius * 0.86, radius * 1.48);
    sh.add(cap, tube, cuffBand, cuff, glove, thumb, knuckle);
    markNoOutline(sh);
    return sh;
  };

  /** Adds `>` `<` hurt eyes at same coordinates as normal eyes, initially hidden. */
  const buildHitEyes = (spread: number, y: number, z: number, size = 0.09, color = ink): THREE.Group => {
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.25 });
    for (const s of [-1, 1]) {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.26, 0.028), mat);
      topBar.position.set(s * spread, y + size * 0.22, z);
      topBar.rotation.z = s * 0.52;
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.26, 0.028), mat);
      botBar.position.set(s * spread, y - size * 0.22, z);
      botBar.rotation.z = -s * 0.52;
      grp.add(topBar, botBar);
    }
    grp.visible = false;
    markNoOutline(grp);
    return grp;
  };

  /** Adds crisp glossy sclera + pupil + white catchlight eyes + optional brows & hit eyes. */
  const addExpressiveEyes = (
    parent: THREE.Object3D,
    spread: number,
    y: number,
    z: number,
    r = 0.095,
    withBrows = true,
    browYOff = 0.145,
    irisColor?: string
  ) => {
    const norm = new THREE.Group();
    for (const s of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), whiteGlossMat);
      sclera.scale.set(0.92, 1.12, 0.55);
      sclera.position.set(s * spread, y, z);
      norm.add(sclera);

      if (irisColor) {
        const iris = new THREE.Mesh(
          new THREE.SphereGeometry(r * 0.66, 10, 8),
          new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.18 })
        );
        iris.scale.set(0.9, 1.0, 0.48);
        iris.position.set(s * spread, y, z + r * 0.36);
        norm.add(iris);
      }

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * (irisColor ? 0.38 : 0.54), 10, 8), inkMat);
      pupil.scale.set(0.9, 1.05, 0.45);
      pupil.position.set(s * spread * 0.98, y, z + r * (irisColor ? 0.48 : 0.4));
      const glint = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 6, 6), whiteGlossMat);
      glint.position.set(s * spread + r * 0.24, y + r * 0.28, z + r * 0.56);
      const subGlint = new THREE.Mesh(new THREE.SphereGeometry(r * 0.11, 6, 6), whiteGlossMat);
      subGlint.position.set(s * spread - r * 0.18, y - r * 0.22, z + r * 0.55);
      const lidRim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, r * 0.13, 6, 12, Math.PI * 0.86), inkMat);
      lidRim.position.set(s * spread, y + r * 0.12, z + r * 0.2);
      lidRim.rotation.z = Math.PI * 0.07;
      norm.add(pupil, glint, subGlint, lidRim);
    }
    markNoOutline(norm);
    parent.add(norm);
    normalEyesGroup = norm;

    const hit = buildHitEyes(spread, y, z + r * 0.35, r * 1.15, ink);
    parent.add(hit);
    hitEyesGroup = hit;

    if (withBrows) {
      const bGeo = new THREE.BoxGeometry(r * 1.55, r * 0.36, 0.038);
      browL = new THREE.Mesh(bGeo, inkMat);
      browL.position.set(spread, y + browYOff, z + r * 0.28);
      browR = new THREE.Mesh(bGeo, inkMat);
      browR.position.set(-spread, y + browYOff, z + r * 0.28);
      markNoOutline(browL);
      markNoOutline(browR);
      parent.add(browL, browR);
    }
  };

  /** Adds a subtle curved smile / frown using a torus arc. */
  const addSmileArc = (
    parent: THREE.Object3D,
    y: number,
    z: number,
    radius = 0.09,
    tube = 0.02,
    frown = false,
    color = ink
  ): THREE.Mesh => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube, 8, 16, Math.PI * 0.8),
      new THREE.MeshStandardMaterial({ color, roughness: 0.25 })
    );
    m.position.set(0, frown ? y - radius * 0.4 : y + radius * 0.25, z);
    m.rotation.z = frown ? Math.PI * 0.1 : Math.PI * 1.1;
    markNoOutline(m);
    parent.add(m);
    return m;
  };

  /** Adds curved TubeGeometry stem + beveled leaf for fruit fighters (or a burning flame wick for fire skins). */
  const addFruitStemLeaf = (yBase: number, leafColor: string, scale = 1): THREE.Group => {
    if (theme.flameWick) {
      const wick = buildFlameWick3D(theme, yBase, scale * 1.15);
      bodyGroup.add(wick);
      return wick;
    }
    const grp = new THREE.Group();
    grp.position.set(0, yBase, 0);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.03 * scale, 0.14 * scale, 0.01),
      new THREE.Vector3(-0.04 * scale, 0.28 * scale, -0.02),
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 8, 0.038 * scale, 7, false),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 })
    );
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.18 * scale, 0.14 * scale, 0.34 * scale, 0.04 * scale);
    leafShape.quadraticCurveTo(0.16 * scale, -0.1 * scale, 0, 0);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.025 * scale,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    const leaf = new THREE.Mesh(
      leafGeo,
      new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.52 })
    );
    leaf.position.set(0.02 * scale, 0.16 * scale, 0);
    leaf.rotation.set(0.25, 0.35, 0.32);
    grp.add(stem, leaf);
    markNoOutline(grp);
    bodyGroup.add(grp);
    return grp;
  };

  if (fighterId === 'woren') {
    // Plump dimpled apple with glossy speckled skin, vampire-fang grin & giant yellow pencil
    const applePts: THREE.Vector2[] = [
      new THREE.Vector2(0.001, -0.34),
      new THREE.Vector2(0.22, -0.44),
      new THREE.Vector2(0.46, -0.3),
      new THREE.Vector2(0.55, 0.0),
      new THREE.Vector2(0.5, 0.32),
      new THREE.Vector2(0.28, 0.45),
      new THREE.Vector2(0.001, 0.3),
    ];
    const appleTex = makeCanvasTex(
      128,
      128,
      (ctx, w, h) => {
        ctx.fillStyle = fill;
        ctx.fillRect(0, 0, w, h);
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, 'rgba(255,255,255,0.2)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.22)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(254,249,195,0.28)';
        for (let i = 0; i < 42; i++) {
          ctx.beginPath();
          ctx.arc((i * 37) % w, (i * 53) % h, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        if (isThemed) paintSkinSurface3D(ctx, w, h, theme, fill, false);
      },
      registerTexture,
      THREE.RepeatWrapping
    );
    const appleMat = regMat({
      color: '#ffffff',
      map: appleTex,
      roughness: isThemed ? theme.material.roughness : 0.16,
      metalness: isThemed ? theme.material.metalness : 0.06,
      emissive: isThemed ? theme.material.emissive : '#000000',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity : 0,
    });
    const apple = new THREE.Mesh(new THREE.LatheGeometry(applePts, 32), appleMat);
    apple.position.y = 0.88;
    bodyGroup.add(apple);

    // Subtle crisp apple sheen arc on upper-left cheek
    const appleGloss = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.024, 8, 20, Math.PI * 0.42),
      regMat({ color: '#ffffff', transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.1 })
    );
    appleGloss.position.set(-0.24, 1.16, 0.36);
    appleGloss.rotation.set(0.35, -0.58, 0.65);
    bodyGroup.add(appleGloss);

    // Grounded calyx dimple ring underneath apple base + top stem collar
    const calyxBase = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.028, 8, 16),
      regMat({ color: '#78350f', roughness: 0.78 })
    );
    calyxBase.rotation.x = Math.PI / 2;
    calyxBase.position.y = 0.43;
    bodyGroup.add(calyxBase);

    const stemCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.024, 8, 16),
      regMat({ color: '#3f2c1c', roughness: 0.72 })
    );
    stemCollar.rotation.x = Math.PI / 2;
    stemCollar.position.y = 1.24;
    bodyGroup.add(stemCollar);

    secondaryPart = addFruitStemLeaf(1.2, isThemed ? theme.leafColor : '#22c55e', 1.08);

    // Hollow carved circular eyes matching Kręgielon's exact style (NO pupils!)
    const worenEyes = new THREE.Group();
    const wEyeSpread = 0.185;
    const wEyeY = 0.96;
    const wEyeZ = 0.495;
    const wEyeR = 0.106;
    const worenEyeCol = skin.id === 'default' ? '#ffedd5' : secondary;
    const worenGlowMat = new THREE.MeshStandardMaterial({
      color: worenEyeCol,
      emissive: isThemed ? theme.secondaryColor : worenEyeCol,
      emissiveIntensity: isThemed ? 0.56 : 0.42,
      roughness: 0.26,
    });
    const wEyeRimGeo = new THREE.CircleGeometry(wEyeR * 1.24, 24);
    const wEyeInnerGeo = new THREE.CircleGeometry(wEyeR, 24);
    for (const s of [-1, 1]) {
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(s * wEyeSpread, wEyeY, wEyeZ);
      eyeSocket.rotation.y = s * 0.28;

      const rim = new THREE.Mesh(wEyeRimGeo, inkMat);
      rim.userData.sharedGeo = s === 1;
      rim.userData.sharedMat = true;
      const inner = new THREE.Mesh(wEyeInnerGeo, worenGlowMat);
      inner.userData.sharedGeo = s === 1;
      inner.userData.sharedMat = s === 1;
      inner.position.z = 0.011;

      eyeSocket.add(rim, inner);
      worenEyes.add(eyeSocket);
    }
    markNoOutline(worenEyes);
    bodyGroup.add(worenEyes);
    normalEyesGroup = worenEyes;

    hitEyesGroup = buildHitEyes(wEyeSpread, wEyeY, wEyeZ + 0.045, wEyeR * 1.15, ink);
    bodyGroup.add(hitEyesGroup);

    // Sculpted confident angled eyebrows above the circular carved sockets
    const wBrowGeo = new THREE.CapsuleGeometry(0.022, 0.115, 4, 8);
    wBrowGeo.rotateZ(Math.PI / 2);
    browL = new THREE.Mesh(wBrowGeo, inkMat);
    browL.position.set(wEyeSpread + 0.01, wEyeY + 0.16, wEyeZ - 0.005);
    browL.rotation.set(0, 0.26, -0.14);
    browR = new THREE.Mesh(wBrowGeo, inkMat);
    browR.userData.sharedGeo = true;
    browR.position.set(-(wEyeSpread + 0.01), wEyeY + 0.16, wEyeZ - 0.005);
    browR.rotation.set(0, -0.26, 0.14);
    markNoOutline(browL);
    markNoOutline(browR);
    bodyGroup.add(browL, browR);

    // Soft glossy warm cheek blush touches
    const cheekMat = new THREE.MeshStandardMaterial({
      color: '#fda4af',
      transparent: true,
      opacity: 0.44,
      roughness: 0.55,
    });
    for (const s of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), cheekMat);
      cheek.userData.sharedMat = s === 1;
      cheek.scale.set(1.3, 0.52, 0.28);
      cheek.position.set(s * 0.305, 0.825, 0.44);
      cheek.rotation.y = s * 0.48;
      markNoOutline(cheek);
      bodyGroup.add(cheek);
    }

    // Sculpted curved mischievous vampire-fang grin with dark rim, tongue & twin sharp fangs
    const mouthGrp = new THREE.Group();
    mouthGrp.position.set(0, 0.72, 0.5);
    mouthGrp.rotation.x = 0.08;

    const rimShape = new THREE.Shape();
    rimShape.moveTo(-0.21, 0.055);
    rimShape.quadraticCurveTo(0, 0.02, 0.21, 0.055);
    rimShape.quadraticCurveTo(0.165, -0.105, 0, -0.115);
    rimShape.quadraticCurveTo(-0.165, -0.105, -0.21, 0.055);
    const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: 0.026, bevelEnabled: false });
    rimGeo.translate(0, 0, -0.016);
    const rimMesh = new THREE.Mesh(rimGeo, inkMat);

    const cavShape = new THREE.Shape();
    cavShape.moveTo(-0.184, 0.04);
    cavShape.quadraticCurveTo(0, 0.01, 0.184, 0.04);
    cavShape.quadraticCurveTo(0.142, -0.084, 0, -0.092);
    cavShape.quadraticCurveTo(-0.142, -0.084, -0.184, 0.04);
    const cavGeo = new THREE.ExtrudeGeometry(cavShape, { depth: 0.028, bevelEnabled: false });
    cavGeo.translate(0, 0, -0.01);
    const cavity = new THREE.Mesh(
      cavGeo,
      new THREE.MeshStandardMaterial({ color: '#581122', roughness: 0.65 })
    );

    // Warm rose tongue nestled at the lower edge of the grin
    const tongueShape = new THREE.Shape();
    tongueShape.moveTo(-0.088, -0.062);
    tongueShape.quadraticCurveTo(0, -0.012, 0.088, -0.062);
    tongueShape.quadraticCurveTo(0, -0.094, -0.088, -0.062);
    const tongue = new THREE.Mesh(
      new THREE.ShapeGeometry(tongueShape, 10),
      new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.42 })
    );
    tongue.position.z = 0.022;

    // Clean curved gleaming upper teeth bar
    const toothShape = new THREE.Shape();
    toothShape.moveTo(-0.168, 0.037);
    toothShape.quadraticCurveTo(0, 0.01, 0.168, 0.037);
    toothShape.lineTo(0.15, -0.004);
    toothShape.quadraticCurveTo(0, -0.022, -0.15, -0.004);
    toothShape.closePath();
    const teethRow = new THREE.Mesh(new THREE.ShapeGeometry(toothShape, 12), whiteGlossMat);
    teethRow.position.z = 0.024;

    // Subtle crisp twin vampire fangs
    for (const s of [-1, 1]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.029, 0.072, 8), whiteGlossMat);
      fang.rotation.z = Math.PI + s * 0.1;
      fang.scale.set(0.95, 1, 0.48);
      fang.position.set(s * 0.108, -0.022, 0.028);
      mouthGrp.add(fang);
    }

    mouthGrp.add(rimMesh, cavity, tongue, teethRow);
    markNoOutline(mouthGrp);
    bodyGroup.add(mouthGrp);
    mouthMesh = mouthGrp;

    addSneakerLegs(0.19, 0.48, accent, ink, 0.95);
    leftArm = makeGlovedArm(0.54, 0.86, 0.02, 0.3, ink, '#ffffff');
    leftArm.rotation.z = 0.32;
    weaponArm = makeGlovedArm(-0.54, 0.88, 0.05, 0.28, ink, '#ffffff');
    weaponArm.rotation.z = -0.25;
    const pencil = buildPencilProp(
      1.28,
      0.078,
      isThemed ? theme.weaponColor : '#facc15',
      isThemed ? theme.glowColor : undefined,
      isThemed ? 0.28 : 0
    );
    pencil.position.set(-0.02, -0.28, 0.12);
    pencil.rotation.set(Math.PI * 0.42, 0.15, -0.28);
    weaponArm.add(pencil);
    bodyGroup.add(leftArm, weaponArm);
    topY = 1.48;
    accRadius = 0.48;
  } else if (fighterId === 'murphy-o' || fighterId === 'murphy-jr') {
    // Plump sculpted citrus oranges WITH sleek ballpoint pens pushed into the mandarin (much longer for Murphy O, short for Murphy Jr) — NO hands, NO feet, NO side pocket clips!
    const isJr = fighterId === 'murphy-jr';
    const scaleH = isJr ? 0.96 : 1.32;
    const maxR = isJr ? 0.46 : 0.62;
    const legLift = isJr ? 0.28 : 0.82;
    const citrusTex = makeCanvasTex(
      256,
      256,
      (ctx, w, h) => {
        if (isThemed) {
          ctx.fillStyle = fill;
          ctx.fillRect(0, 0, w, h);
          paintSkinSurface3D(ctx, w, h, theme, fill, false);
        } else {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#fed7aa');
          g.addColorStop(0.16, '#fb923c');
          g.addColorStop(0.55, fill);
          g.addColorStop(0.88, '#ea580c');
          g.addColorStop(1, '#c2410c');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
        const vGrad = ctx.createLinearGradient(0, 0, 0, h);
        vGrad.addColorStop(0, 'rgba(255,252,235,0.22)');
        vGrad.addColorStop(0.32, 'rgba(255,255,255,0)');
        vGrad.addColorStop(0.76, 'rgba(124,45,18,0.1)');
        vGrad.addColorStop(1, 'rgba(67,20,7,0.24)');
        ctx.fillStyle = vGrad;
        ctx.fillRect(0, 0, w, h);
        const poreDark = isThemed ? 0.08 : 0.18;
        const poreLight = isThemed ? 0.08 : 0.16;
        for (let i = 0; i < 480; i++) {
          const px = ((i * 71 + (i % 13) * 17) * 3) % w;
          const py = ((i * 131 + (i % 9) * 29) * 2) % h;
          const pr = 0.8 + (i % 3) * 0.34;
          ctx.fillStyle = `rgba(124,45,18,${poreDark})`;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255,247,237,${poreLight})`;
          ctx.beginPath();
          ctx.arc(px - 0.5, py - 0.5, pr * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        const band = ctx.createLinearGradient(0, h * 0.16, 0, h * 0.32);
        band.addColorStop(0, 'rgba(255,255,255,0)');
        band.addColorStop(0.5, 'rgba(255,255,255,0.24)');
        band.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = band;
        ctx.fillRect(0, h * 0.16, w, h * 0.16);
      },
      registerTexture,
      THREE.RepeatWrapping
    );
    const citrusBump = makeCanvasTex(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#848484';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 520; i++) {
          const px = ((i * 71 + (i % 13) * 17) * 3) % w;
          const py = ((i * 131 + (i % 9) * 29) * 2) % h;
          const pr = 1.0 + (i % 3) * 0.36;
          ctx.fillStyle = '#a0a0a0';
          ctx.beginPath();
          ctx.arc(px, py, pr + 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4a4a4a';
          ctx.beginPath();
          ctx.arc(px, py, pr * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      registerTexture,
      THREE.RepeatWrapping
    );
    const bodyMat = regMat({
      color: '#ffffff',
      map: citrusTex,
      bumpMap: citrusBump,
      bumpScale: 0.018,
      roughness: isThemed ? theme.material.roughness : 0.34,
      metalness: isThemed ? theme.material.metalness : 0.03,
      emissive: isThemed ? theme.material.emissive : '#c2410c',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity : 0.06,
    });
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.001, legLift + scaleH * 0.018),
      new THREE.Vector2(maxR * 0.18, legLift),
      new THREE.Vector2(maxR * 0.44, legLift + scaleH * 0.02),
      new THREE.Vector2(maxR * 0.72, legLift + scaleH * 0.095),
      new THREE.Vector2(maxR * 0.91, legLift + scaleH * 0.22),
      new THREE.Vector2(maxR * 1.0, legLift + scaleH * 0.38),
      new THREE.Vector2(maxR * 1.01, legLift + scaleH * 0.52),
      new THREE.Vector2(maxR * 0.95, legLift + scaleH * 0.67),
      new THREE.Vector2(maxR * 0.82, legLift + scaleH * 0.81),
      new THREE.Vector2(maxR * 0.61, legLift + scaleH * 0.92),
      new THREE.Vector2(maxR * 0.34, legLift + scaleH * 0.985),
      new THREE.Vector2(maxR * 0.12, legLift + scaleH * 0.995),
      new THREE.Vector2(0.001, legLift + scaleH * 0.968),
    ];
    const sampleMurphyR = (y: number): number => {
      if (y <= pts[0].y) return pts[0].x;
      for (let i = 1; i < pts.length; i++) {
        if (y <= pts[i].y) {
          const t = (y - pts[i - 1].y) / Math.max(1e-5, pts[i].y - pts[i - 1].y);
          return pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t;
        }
      }
      return pts[pts.length - 1].x;
    };
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), bodyMat);
    bodyGroup.add(body);

    // Cute 5-point star calyx + stubby stem + dual glossy veined leaves (or burning flame wick)
    const crownScale = isJr ? 0.84 : 1.08;
    const crownGrp = theme.flameWick ? buildFlameWick3D(theme, legLift + scaleH * 0.975, crownScale) : new THREE.Group();
    if (!theme.flameWick) {
      crownGrp.position.y = legLift + scaleH * 0.972;
      const calyxMat = new THREE.MeshStandardMaterial({ color: isThemed ? theme.leafColor : '#15803d', roughness: 0.52 });
      const stemMat = new THREE.MeshStandardMaterial({ color: isThemed ? theme.leafColor : '#575329', roughness: 0.72 });
      const leafMat = new THREE.MeshStandardMaterial({ color: isThemed ? theme.glowColor : secondary, roughness: 0.28, metalness: 0.04 });
      const veinMat = new THREE.MeshStandardMaterial({ color: isThemed ? theme.secondaryColor : '#bbf7d0', roughness: 0.34 });

      const calyxDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * crownScale, 0.105 * crownScale, 0.03 * crownScale, 10), calyxMat);
      calyxDisc.position.y = 0.012 * crownScale;
      crownGrp.add(calyxDisc);

      const sepalGeo = new THREE.ConeGeometry(0.05 * crownScale, 0.14 * crownScale, 4);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.22;
        const sepal = new THREE.Mesh(sepalGeo, calyxMat);
        sepal.userData.sharedGeo = i > 0;
        sepal.userData.sharedMat = true;
        sepal.rotation.order = 'YXZ';
        sepal.rotation.y = a;
        sepal.rotation.x = 1.44;
        sepal.scale.set(0.95, 0.85, 0.26);
        sepal.position.set(Math.sin(a) * 0.085 * crownScale, 0.018 * crownScale, Math.cos(a) * 0.085 * crownScale);
        crownGrp.add(sepal);
      }

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * crownScale, 0.042 * crownScale, 0.1 * crownScale, 8), stemMat);
      stem.position.set(0.008 * crownScale, 0.068 * crownScale, 0);
      stem.rotation.z = -0.18;
      crownGrp.add(stem);

      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, 0);
      leafShape.bezierCurveTo(0.15 * crownScale, 0.06 * crownScale, 0.16 * crownScale, 0.24 * crownScale, 0, 0.34 * crownScale);
      leafShape.bezierCurveTo(-0.16 * crownScale, 0.24 * crownScale, -0.15 * crownScale, 0.06 * crownScale, 0, 0);
      const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
        depth: 0.016 * crownScale,
        bevelEnabled: true,
        bevelThickness: 0.008 * crownScale,
        bevelSize: 0.006 * crownScale,
        bevelSegments: 2,
      });
      const veinGeo = new THREE.BoxGeometry(0.015 * crownScale, 0.26 * crownScale, 0.01 * crownScale);
      for (const [ang, sc, tilt] of [
        [2.1, 1.0, 1.24],
        [-2.05, 0.78, 1.18],
      ] as const) {
        const lf = new THREE.Mesh(leafGeo, leafMat);
        lf.userData.sharedGeo = sc < 1;
        lf.userData.sharedMat = sc < 1;
        lf.scale.setScalar(sc);
        lf.rotation.order = 'YXZ';
        lf.rotation.y = ang;
        lf.rotation.x = tilt;
        lf.position.set(Math.sin(ang) * 0.038 * crownScale, 0.065 * crownScale, Math.cos(ang) * 0.038 * crownScale);
        const midrib = new THREE.Mesh(veinGeo, veinMat);
        midrib.userData.sharedGeo = sc < 1;
        midrib.userData.sharedMat = sc < 1;
        midrib.position.set(0, 0.15 * crownScale, 0.022 * crownScale);
        lf.add(midrib);
        crownGrp.add(lf);
      }
      markNoOutline(crownGrp);
    }
    bodyGroup.add(crownGrp);
    secondaryPart = crownGrp;

    // CANON: Crisp HORIZONTAL LINE EYES (— —), soft warm cheeks & gentle curved smile hugging the orange contour
    const eyeGrp = new THREE.Group();
    const eyeY = legLift + scaleH * 0.56;
    const eyeSpread = isJr ? 0.145 : 0.21;
    const eyeShellR = sampleMurphyR(eyeY) + 0.012;
    const eyeZ = Math.sqrt(Math.max(0.02, eyeShellR * eyeShellR - eyeSpread * eyeSpread));
    const eyeTiltX = -Math.atan2(sampleMurphyR(eyeY - 0.08) - sampleMurphyR(eyeY + 0.08), 0.16);
    for (const s of [-1, 1]) {
      const lineEye = new THREE.Mesh(
        new THREE.CapsuleGeometry(isJr ? 0.022 : 0.029, isJr ? 0.092 : 0.142, 6, 10),
        inkMat
      );
      lineEye.rotation.order = 'YXZ';
      lineEye.rotation.y = s * 0.34;
      lineEye.rotation.x = eyeTiltX;
      lineEye.rotation.z = Math.PI / 2;
      lineEye.position.set(s * eyeSpread, eyeY, eyeZ + 0.012);
      eyeGrp.add(lineEye);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(isJr ? 0.056 : 0.076, 10, 8), blushMat);
      blush.scale.set(1.32, 0.54, 0.3);
      const bx = s * (eyeSpread + (isJr ? 0.085 : 0.12));
      const bY = eyeY - (isJr ? 0.085 : 0.12);
      const bR = sampleMurphyR(bY) + 0.008;
      const bz = Math.sqrt(Math.max(0.02, bR * bR - bx * bx));
      blush.position.set(bx, bY, bz);
      blush.rotation.y = s * 0.48;
      markNoOutline(blush);
      bodyGroup.add(blush);
    }
    markNoOutline(eyeGrp);
    bodyGroup.add(eyeGrp);
    normalEyesGroup = eyeGrp;

    hitEyesGroup = buildHitEyes(eyeSpread, eyeY, eyeZ + 0.025, isJr ? 0.082 : 0.112, ink);
    bodyGroup.add(hitEyesGroup);

    const bGeo = new THREE.CapsuleGeometry(isJr ? 0.016 : 0.02, isJr ? 0.09 : 0.135, 4, 8);
    bGeo.rotateZ(Math.PI / 2);
    const bY = eyeY + (isJr ? 0.11 : 0.155);
    const bShellR = sampleMurphyR(bY) + 0.015;
    const bZ = Math.sqrt(Math.max(0.02, bShellR * bShellR - eyeSpread * eyeSpread));
    browL = new THREE.Mesh(bGeo, inkMat);
    browL.position.set(eyeSpread, bY, bZ + 0.01);
    browL.rotation.set(eyeTiltX, 0.32, 0);
    browR = new THREE.Mesh(bGeo, inkMat);
    browR.userData.sharedGeo = true;
    browR.position.set(-eyeSpread, bY, bZ + 0.01);
    browR.rotation.set(eyeTiltX, -0.32, 0);
    markNoOutline(browL);
    markNoOutline(browR);
    bodyGroup.add(browL, browR);

    const mY = legLift + scaleH * 0.35;
    const mZ = sampleMurphyR(mY) + 0.018;
    mouthMesh = addSmileArc(bodyGroup, mY, mZ, isJr ? 0.075 : 0.105, isJr ? 0.02 : 0.026, false, ink);

    // Ballpoint pens (długopisy) pushed into the mandarin rind — longer for Murphy O, compact for Murphy Jr, NO hands/feet!
    const penBarrelColor = isThemed ? theme.primaryColor || '#1d4ed8' : '#1d4ed8';
    const penBarrelMat = new THREE.MeshStandardMaterial({
      color: penBarrelColor,
      roughness: 0.22,
      metalness: 0.12,
    });
    const penMetalMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.22,
      metalness: 0.85,
    });
    const penNibMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.25,
      metalness: 0.65,
    });
    const dimpleMat = new THREE.MeshStandardMaterial({
      color: isThemed ? theme.darkColor : '#9a3412',
      roughness: 0.78,
    });
    const penGripMat = new THREE.MeshStandardMaterial({
      color: '#1e3a8a',
      roughness: 0.55,
      metalness: 0.08,
    });

    const buildPenLimb = (
      x: number,
      y: number,
      z: number,
      totalLen: number,
      penR: number,
      flareZ: number,
      sideDir: number,
      ownSharedMats: boolean,
      addDimpleOnTop: boolean
    ): THREE.Group => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.z = flareZ;

      const coneH = Math.min(totalLen * 0.24, isJr ? 0.085 : 0.12);
      const nibH = isJr ? 0.032 : 0.044;
      const barrelH = Math.max(0.08, totalLen - coneH - nibH);
      const gripH = Math.min(barrelH * 0.34, isJr ? 0.07 : 0.11);

      // Hexagonal ballpoint pen barrel pushed straight into the orange peel
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(penR, penR * 0.96, barrelH, 6),
        penBarrelMat
      );
      barrel.userData.sharedMat = !ownSharedMats;
      barrel.position.y = -barrelH * 0.5;
      grp.add(barrel);

      // Subtle rubberized grip band just above the metallic writing cone
      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(penR * 1.07, penR * 1.04, gripH, 10),
        penGripMat
      );
      grip.userData.sharedMat = !ownSharedMats;
      grip.position.y = -barrelH + gripH * 0.45;
      grp.add(grip);

      // Flush chrome collar ring (no protruding side pocket clip)
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(penR * 1.0, penR * 0.11, 6, 12),
        penMetalMat
      );
      band.userData.sharedMat = !ownSharedMats;
      band.rotation.x = Math.PI / 2;
      band.position.y = -barrelH;
      grp.add(band);

      // Silver metallic writing cone (ConeGeometry apex points +Y, so rotate PI to point down)
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(penR * 0.96, coneH, 10),
        penMetalMat
      );
      cone.userData.sharedMat = true;
      cone.rotation.x = Math.PI;
      cone.position.y = -barrelH - coneH * 0.5;
      grp.add(cone);

      // Tiny dark ballpoint nib tip — NO hand, NO foot!
      const nib = new THREE.Mesh(
        new THREE.ConeGeometry(penR * 0.28, nibH, 8),
        penNibMat
      );
      nib.userData.sharedMat = !ownSharedMats;
      nib.rotation.x = Math.PI;
      nib.position.y = -barrelH - coneH - nibH * 0.42;
      grp.add(nib);

      // Subtle rind-indentation dimple ring right where the pen enters the mandarin
      const dimple = new THREE.Mesh(
        new THREE.TorusGeometry(penR * 1.12, penR * 0.18, 6, 14),
        dimpleMat
      );
      dimple.userData.sharedMat = !ownSharedMats;
      dimple.rotation.x = Math.PI / 2;
      dimple.position.y = addDimpleOnTop ? -(isJr ? 0.04 : 0.06) : -0.025;
      grp.add(dimple);

      markNoOutline(grp);
      return grp;
    };

    const legPenR = isJr ? 0.036 : 0.043;
    const hipY = legLift + scaleH * 0.14;
    const hipSpread = isJr ? 0.165 : 0.22;
    const legTotalLen = hipY; // exact span from hip socket down to y = 0!
    leftLeg = buildPenLimb(-hipSpread, hipY, 0, legTotalLen, legPenR, 0, -1, true, true);
    rightLeg = buildPenLimb(hipSpread, hipY, 0, legTotalLen, legPenR, 0, 1, false, true);

    const armPenR = isJr ? 0.032 : 0.039;
    const armTotalLen = isJr ? 0.28 : 0.82;
    const shoulderY = legLift + scaleH * 0.45;
    const shoulderX = sampleMurphyR(shoulderY) - (isJr ? 0.05 : 0.07);
    leftArm = buildPenLimb(-shoulderX, shoulderY, 0.02, armTotalLen, armPenR, -0.62, -1, false, false);
    weaponArm = buildPenLimb(shoulderX, shoulderY, 0.02, armTotalLen, armPenR, 0.62, 1, false, false);
    bodyGroup.add(leftLeg, rightLeg, leftArm, weaponArm);

    topY = legLift + scaleH * 1.08;
    accRadius = isJr ? 0.36 : 0.46;
  } else if (fighterId === 'carlos') {
    // Tall slender white/cream school glue bottle, conical orange/accent nozzle, middle-only torn KLEJ paper label!
    const bottlePts: THREE.Vector2[] = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.32, 0),
      new THREE.Vector2(0.35, 0.12),
      new THREE.Vector2(0.33, 0.62),
      new THREE.Vector2(0.35, 0.98),
      new THREE.Vector2(0.28, 1.24),
      new THREE.Vector2(0.14, 1.38),
      new THREE.Vector2(0.14, 1.46),
      new THREE.Vector2(0.001, 1.46),
    ];
    const bottleMat = isThemed ? fillMat : regMat({ color: fill, roughness: 0.26, metalness: 0.02 });
    const bottle = new THREE.Mesh(new THREE.LatheGeometry(bottlePts, 24), bottleMat);
    bottle.position.y = 0.34;
    bodyGroup.add(bottle);

    // Middle-only torn-edge matte paper label ("KLEJ")
    const labelTex = makeCanvasTex(
      256,
      128,
      (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#fefce8';
        ctx.beginPath();
        ctx.moveTo(0, 18);
        for (let x = 0; x <= w; x += 16) {
          ctx.lineTo(x, 12 + ((x * 7) % 13));
        }
        ctx.lineTo(w, h - 18);
        for (let x = w; x >= 0; x -= 16) {
          ctx.lineTo(x, h - 12 - ((x * 11) % 13));
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.fillRect(0, 28, w, 10);
        ctx.fillRect(0, h - 38, w, 10);
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 38px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('KLEJ', w * 0.25, h * 0.52);
        ctx.fillText('KLEJ', w * 0.75, h * 0.52);
      },
      registerTexture,
      THREE.RepeatWrapping
    );
    const labelBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.352, 0.348, 0.44, 24, 1, true),
      new THREE.MeshStandardMaterial({
        map: labelTex,
        transparent: true,
        alphaTest: 0.2,
        roughness: 0.86,
        side: THREE.DoubleSide,
      })
    );
    labelBand.position.y = 0.88;
    markNoOutline(labelBand);
    bodyGroup.add(labelBand);

    // Ribbed collar + conical applicator nozzle cap
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.12, 16), accentMat);
    collar.position.y = 1.82;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.1, 0.028), inkMat);
      rib.position.set(Math.sin(a) * 0.168, 1.82, Math.cos(a) * 0.168);
      rib.rotation.y = a;
      markNoOutline(rib);
      bodyGroup.add(rib);
    }
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.36, 18), accentMat);
    nozzle.position.y = 2.04;
    const foilSeal = new THREE.Mesh(
      new THREE.TorusGeometry(0.165, 0.02, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.86, roughness: 0.18 })
    );
    foilSeal.rotation.x = Math.PI / 2;
    foilSeal.position.y = 1.76;
    const bottleBaseRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.328, 0.026, 8, 22),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.36, metalness: 0.08 })
    );
    bottleBaseRing.rotation.x = Math.PI / 2;
    bottleBaseRing.position.y = 0.36;
    const tipSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.05, 10), whiteGlossMat);
    tipSeal.position.y = 2.23;
    const glueDrop = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#fefce8', roughness: 0.08, metalness: 0.06, emissive: '#fef08a', emissiveIntensity: 0.14 })
    );
    glueDrop.scale.set(0.82, 1.35, 0.82);
    glueDrop.position.set(0.03, 2.27, 0.02);
    markNoOutline(foilSeal);
    markNoOutline(bottleBaseRing);
    markNoOutline(glueDrop);
    bodyGroup.add(collar, foilSeal, bottleBaseRing, nozzle, tipSeal, glueDrop);

    addExpressiveEyes(bodyGroup, 0.12, 1.32, 0.32, 0.072, true, 0.115);
    mouthMesh = addSmileArc(bodyGroup, 1.17, 0.335, 0.068, 0.017, false, ink);

    addSneakerLegs(0.14, 0.36, accent, ink, 0.86);
    leftArm = makeGlovedArm(0.36, 1.18, 0.02, 0.34, ink, '#ffffff', 0.05);
    leftArm.rotation.z = 0.25;
    weaponArm = makeGlovedArm(-0.36, 1.18, 0.02, 0.34, ink, '#ffffff', 0.05);
    weaponArm.rotation.z = -0.25;
    bodyGroup.add(leftArm, weaponArm);
    topY = 2.26;
    accRadius = 0.22;
  } else if (fighterId === 'claytom') {
    // Slightly longer cylindrical glue stick with colored twist-off cap & ribbed bottom twist dial
    const barrelH = 1.36;
    const barrelTex = makeCanvasTex(
      128,
      256,
      (ctx, w, h) => {
        if (isThemed) {
          paintSkinSurface3D(ctx, w, h, theme, fill, false);
        } else {
          ctx.fillStyle = fill;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.18;
        ctx.fillRect(0, h * 0.56, w, h * 0.28);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.25;
        ctx.fillRect(14, 0, 14, h);
        ctx.globalAlpha = 1;
      },
      registerTexture,
      THREE.RepeatWrapping
    );
    const barrelMat = regMat({
      color: '#ffffff',
      map: barrelTex,
      roughness: isThemed ? theme.material.roughness : 0.32,
      metalness: isThemed ? theme.material.metalness : 0.04,
      emissive: isThemed ? theme.material.emissive : '#000000',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity : 0,
    });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, barrelH, 22), barrelMat);
    barrel.position.y = 0.38 + 0.2 + barrelH / 2;
    bodyGroup.add(barrel);

    // Ribbed bottom twist dial
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 22), secMat);
    dial.position.y = 0.48;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.19, 0.032), inkMat);
      ridge.position.set(Math.sin(a) * 0.298, 0.48, Math.cos(a) * 0.298);
      ridge.rotation.y = a;
      markNoOutline(ridge);
      bodyGroup.add(ridge);
    }
    bodyGroup.add(dial);

    // Snug top twist-off cap with rim ring, top bevel dome & vertical grip ribs
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.31, 0.32, 22), accentMat);
    cap.position.y = 0.38 + 0.2 + barrelH + 0.15;
    const capRim = new THREE.Mesh(new THREE.TorusGeometry(0.308, 0.022, 8, 22), accentMat);
    capRim.rotation.x = Math.PI / 2;
    capRim.position.y = 0.38 + 0.2 + barrelH + 0.01;
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.055, 20), accentMat);
    capTop.position.y = 0.38 + 0.2 + barrelH + 0.33;
    const pasteRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.289, 0.016, 6, 20),
      new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.18, transparent: true, opacity: 0.85 })
    );
    pasteRing.rotation.x = Math.PI / 2;
    pasteRing.position.y = 0.38 + 0.2 + barrelH - 0.01;
    markNoOutline(pasteRing);
    bodyGroup.add(cap, capRim, capTop, pasteRing);

    addExpressiveEyes(bodyGroup, 0.105, 1.44, 0.265, 0.068, true, 0.115);
    mouthMesh = addSmileArc(bodyGroup, 1.27, 0.28, 0.072, 0.018, false, ink);

    addSneakerLegs(0.13, 0.38, accent, ink, 0.85);
    leftArm = makeGlovedArm(0.31, 1.24, 0.02, 0.34, ink, '#ffffff', 0.048);
    leftArm.rotation.z = 0.28;
    weaponArm = makeGlovedArm(-0.31, 1.24, 0.02, 0.34, ink, '#ffffff', 0.048);
    weaponArm.rotation.z = -0.28;
    bodyGroup.add(leftArm, weaponArm);
    topY = 2.26;
    accRadius = 0.31;
  } else if (fighterId === 'liner') {
    // Wide flat beveled ruler with millimeter ticks & dorsal shark fin on upper-left back
    const rulerTex = makeCanvasTex(
      256,
      128,
      (ctx, w, h) => {
        if (isThemed) {
          paintSkinSurface3D(ctx, w, h, theme, fill, false);
        } else {
          ctx.fillStyle = fill;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.fillStyle = ink;
        for (let x = 10; x < w - 10; x += 6) {
          const idx = Math.round((x - 10) / 6);
          const tickH = idx % 10 === 0 ? 34 : idx % 5 === 0 ? 24 : 14;
          ctx.fillRect(x, 0, idx % 10 === 0 ? 3 : 2, tickH);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.32)';
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, w - 8, h - 8);
      },
      registerTexture
    );
    const bodyShape = makeRoundedRectShape(1.48, 0.56, 0.07);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    bodyGeo.center();
    const ruler = new THREE.Mesh(bodyGeo, fillMat);
    ruler.position.y = 0.78;
    bodyGroup.add(ruler);

    const tickFaceMat = new THREE.MeshStandardMaterial({
      map: rulerTex,
      roughness: isThemed ? theme.material.roughness : 0.34,
      metalness: isThemed ? theme.material.metalness * 0.6 : 0.05,
      emissive: isThemed ? theme.material.emissive : '#000000',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity * 0.65 : 0,
    });
    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.52), tickFaceMat);
    frontFace.position.set(0, 0.78, 0.114);
    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.52), tickFaceMat);
    backFace.rotation.y = Math.PI;
    backFace.position.set(0, 0.78, -0.114);
    markNoOutline(frontFace);
    markNoOutline(backFace);
    bodyGroup.add(frontFace, backFace);

    // Triangular dorsal shark fin on upper-left
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.quadraticCurveTo(-0.08, 0.32, 0.18, 0.44);
    finShape.quadraticCurveTo(0.24, 0.18, 0.36, 0);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    finGeo.center();
    const fin = new THREE.Mesh(finGeo, accentMat);
    fin.position.set(0.32, 1.24, 0);
    // Brass hanging grommet ring near the left ruler end
    const grommet = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.024, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.82, roughness: 0.2 })
    );
    grommet.position.set(-0.56, 0.84, 0.116);
    const gHole = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), inkMat);
    gHole.position.set(-0.56, 0.84, 0.118);
    markNoOutline(grommet);
    markNoOutline(gHole);
    bodyGroup.add(fin, grommet, gHole);

    addExpressiveEyes(bodyGroup, 0.19, 0.78, 0.115, 0.068, true, 0.115);
    mouthMesh = addSmileArc(bodyGroup, 0.63, 0.12, 0.095, 0.018, false, ink);

    addSneakerLegs(0.28, 0.5, accent, ink, 0.88);
    leftArm = makeGlovedArm(0.76, 0.76, 0.02, 0.24, ink, '#ffffff', 0.046);
    leftArm.rotation.z = 0.48;
    weaponArm = makeGlovedArm(-0.76, 0.76, 0.02, 0.24, ink, '#ffffff', 0.046);
    weaponArm.rotation.z = -0.45;
    const stylus = buildPencilProp(0.68, 0.042, accent);
    stylus.position.set(0, -0.22, 0.08);
    stylus.rotation.x = Math.PI * 0.45;
    weaponArm.add(stylus);
    bodyGroup.add(leftArm, weaponArm);
    topY = 1.44;
    accRadius = 0.38;
  } else if (fighterId === 'sensei-ekierka') {
    // Semi-circular protractor arch with REAL D-shaped inner cutout, ruler base, & angled accent set-square blade!
    const archShape = new THREE.Shape();
    archShape.absarc(0, 0, 0.68, 0, Math.PI, false);
    archShape.lineTo(0.68, 0);
    const hole = new THREE.Path();
    hole.absarc(0, 0.09, 0.34, 0, Math.PI, false);
    hole.lineTo(0.34, 0.09);
    archShape.holes.push(hole);
    const archGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    archGeo.translate(0, 0, -0.07);
    const protMat = isThemed
      ? regMat({
          color: '#ffffff',
          map: themedFillTex,
          roughness: theme.material.roughness,
          metalness: theme.material.metalness,
          emissive: theme.material.emissive,
          emissiveIntensity: theme.material.emissiveIntensity,
          transparent: true,
          opacity: theme.material.opacity ?? 0.92,
        })
      : regMat({ color: fill, roughness: 0.24, metalness: 0.08, transparent: true, opacity: 0.92 });
    const arch = new THREE.Mesh(archGeo, protMat);
    arch.position.y = 0.56;
    bodyGroup.add(arch);

    // Wide beveled ruler base
    const baseShape = makeRoundedRectShape(1.42, 0.16, 0.03);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 2,
    });
    baseGeo.center();
    const base = new THREE.Mesh(baseGeo, secMat);
    base.position.y = 0.52;
    bodyGroup.add(base);

    // Angled accent triangular set-square blade on the right side
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.lineTo(-0.46, 0);
    bladeShape.lineTo(-0.1, 0.78);
    bladeShape.closePath();
    const bHole = new THREE.Path();
    bHole.moveTo(-0.14, 0.12);
    bHole.lineTo(-0.32, 0.12);
    bHole.lineTo(-0.16, 0.46);
    bHole.closePath();
    bladeShape.holes.push(bHole);
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, -0.04);
    const blade = new THREE.Mesh(bladeGeo, accentMat);
    blade.position.set(-0.42, 0.62, -0.02);
    blade.rotation.z = -0.14;
    secondaryPart = blade;
    bodyGroup.add(blade);

    addExpressiveEyes(bodyGroup, 0.15, 1.04, 0.092, 0.058, true, 0.095);
    mouthMesh = addSmileArc(bodyGroup, 0.52, 0.112, 0.075, 0.018, true, ink);

    addSneakerLegs(0.24, 0.44, accent, ink, 0.86);
    leftArm = makeGlovedArm(0.68, 0.72, 0.02, 0.25, ink, secondary, 0.046);
    leftArm.rotation.z = 0.4;
    weaponArm = makeGlovedArm(-0.68, 0.72, 0.02, 0.25, ink, secondary, 0.046);
    weaponArm.rotation.z = -0.4;
    bodyGroup.add(leftArm, weaponArm);
    topY = 1.4;
    accRadius = 0.42;
  } else if (fighterId === 'doublemark') {
    // TWO side-by-side twin markers! Left: NO EYES, wide sinister dark grin with sharp jagged white teeth! Right: NO face, hops alternately!
    const buildMarker = (x: number, bodyM: THREE.MeshStandardMaterial, capM: THREE.MeshStandardMaterial, labelCol: string): THREE.Group => {
      const m = new THREE.Group();
      m.position.x = x;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.96, 20), bodyM);
      barrel.position.y = 0.84;
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.248, 0.248, labelCol === '#ffffff' ? 0.58 : 0.46, 20, 1, true, -Math.PI * 0.44, Math.PI * 0.88),
        new THREE.MeshStandardMaterial({
          color: labelCol,
          emissive: labelCol === '#ffffff' ? '#ffffff' : '#000000',
          emissiveIntensity: labelCol === '#ffffff' ? 0.14 : 0,
          roughness: 0.65,
          side: THREE.DoubleSide,
        })
      );
      label.position.y = 0.84;
      markNoOutline(label);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.06, 20), inkMat);
      collar.position.y = 1.34;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.34, 20), capM);
      cap.position.y = 1.53;
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.32, 0.06), inkMat);
      clip.position.set(x >= 0 ? 0.255 : -0.255, 1.42, 0);
      markNoOutline(clip);
      m.add(barrel, label, collar, cap, clip);
      return m;
    };

    // Brushed metal twin-marker clasp bridging the iconic pair
    const claspMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.86, roughness: 0.18 });
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.22), claspMat);
    clasp.position.set(0, 0.62, 0);
    for (const cx of [-0.26, 0.26]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.249, 0.022, 6, 18), claspMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(cx, 0.62, 0);
      markNoOutline(band);
      bodyGroup.add(band);
    }
    markNoOutline(clasp);
    bodyGroup.add(clasp);

    const leftMarker = buildMarker(0.26, fillMat, accentMat, '#ffffff');
    // Wide sinister dark grin with jagged sharp white teeth — NO EYES!
    const grinGrp = new THREE.Group();
    grinGrp.position.set(0, 0.87, 0.258);
    const mouthMat = new THREE.MeshStandardMaterial({ color: '#020617', roughness: 0.96, metalness: 0 });
    const darkMouth = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.21, 0.056), mouthMat);
    const cornerGeo = new THREE.BoxGeometry(0.095, 0.15, 0.048);
    const cornerL = new THREE.Mesh(cornerGeo, mouthMat);
    cornerL.userData.sharedMat = true;
    cornerL.position.set(-0.185, 0.032, -0.008);
    cornerL.rotation.z = -0.44;
    const cornerR = new THREE.Mesh(cornerGeo, mouthMat);
    cornerR.userData.sharedGeo = true;
    cornerR.userData.sharedMat = true;
    cornerR.position.set(0.185, 0.032, -0.008);
    cornerR.rotation.z = 0.44;
    grinGrp.add(darkMouth, cornerL, cornerR);

    const toothMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#ffffff',
      emissiveIntensity: 0.26,
      roughness: 0.14,
      metalness: 0.04,
    });
    const topToothGeo = new THREE.ConeGeometry(0.036, 0.092, 4);
    const botToothGeo = new THREE.ConeGeometry(0.032, 0.082, 4);
    for (let t = 0; t < 5; t++) {
      const tx = -0.136 + t * 0.068;
      const topTooth = new THREE.Mesh(topToothGeo, toothMat);
      topTooth.userData.sharedGeo = t > 0;
      topTooth.userData.sharedMat = t > 0;
      topTooth.rotation.z = Math.PI;
      topTooth.position.set(tx, 0.042, 0.034);
      grinGrp.add(topTooth);
    }
    for (let t = 0; t < 4; t++) {
      const bx = -0.102 + t * 0.068;
      const botTooth = new THREE.Mesh(botToothGeo, toothMat);
      botTooth.userData.sharedGeo = t > 0;
      botTooth.userData.sharedMat = true;
      botTooth.position.set(bx, -0.044, 0.034);
      grinGrp.add(botTooth);
    }
    markNoOutline(grinGrp);
    leftMarker.add(grinGrp);
    mouthMesh = grinGrp;
    bodyGroup.add(leftMarker);

    const rightMarker = buildMarker(-0.26, accentMat, fillMat, secondary);
    // Faint lined label marks on right marker (NO face)
    for (let l = 0; l < 3; l++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.018, 0.015), inkMat);
      line.position.set(0, 0.94 - l * 0.09, 0.254);
      markNoOutline(line);
      rightMarker.add(line);
    }
    altPart = rightMarker;
    bodyGroup.add(rightMarker);

    addSneakerLegs(0.26, 0.36, ink, ink, 0.82);
    leftArm = makeGlovedArm(0.52, 0.92, 0.02, 0.28, ink, accent, 0.046);
    leftArm.rotation.z = 0.35;
    weaponArm = makeGlovedArm(-0.52, 0.92, 0.02, 0.28, ink, fill, 0.046);
    weaponArm.rotation.z = -0.35;
    bodyGroup.add(leftArm, weaponArm);
    topY = 1.74;
    accRadius = 0.44;
  } else if (fighterId === 'circle-master') {
    // Drawing compass with INVERTED TRIANGULAR HEAD (wide flat base at TOP, vertex pointing DOWN!)
    const metalMat = isThemed
      ? fillMat
      : regMat({ color: fill, metalness: 0.78, roughness: 0.22 });
    const triShape = new THREE.Shape();
    triShape.moveTo(-0.52, 0.34); // top-left (wide flat base)
    triShape.lineTo(0.52, 0.34);  // top-right
    triShape.lineTo(0, -0.46);    // bottom sharp vertex pointing DOWN
    triShape.closePath();
    const triGeo = new THREE.ExtrudeGeometry(triShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 2,
    });
    triGeo.translate(0, 0, -0.08);
    const head = new THREE.Mesh(triGeo, metalMat);
    head.position.y = 1.38;
    bodyGroup.add(head);

    // Top knurled grip cylinder
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.26, 14), accentMat);
    grip.position.y = 1.85;
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 14), accentMat);
    hinge.rotation.x = Math.PI / 2;
    hinge.position.set(0, 1.0, 0);
    // Brass curved degree-arc stabilizer & knurled center thumbwheel
    const brassCompMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.86, roughness: 0.18 });
    const arcBar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.026, 6, 20, Math.PI * 0.42), brassCompMat);
    arcBar.rotation.z = Math.PI * 1.29;
    arcBar.position.set(0, 1.0, 0);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 14), brassCompMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.56, 0.01);
    markNoOutline(arcBar);
    markNoOutline(wheel);
    bodyGroup.add(grip, hinge, arcBar, wheel);

    // Two sleek angled tapering metal compass legs with dark steel needle tips (hip-pivoted!)
    const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.88, roughness: 0.18 });
    const makeCompassLeg = (side: number): THREE.Group => {
      const piv = new THREE.Group();
      piv.position.set(side * 0.06, 0.98, 0);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.036, 0.78, 8), metalMat);
      bar.position.set(side * 0.16, -0.38, 0);
      bar.rotation.z = side * 0.38;
      const needle = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.24, 8), steelMat);
      needle.rotation.x = Math.PI;
      needle.position.set(side * 0.34, -0.84, 0);
      needle.rotation.z = side * 0.38;
      piv.add(bar, needle);
      markNoOutline(piv);
      return piv;
    };
    leftLeg = makeCompassLeg(1);
    rightLeg = makeCompassLeg(-1);
    bodyGroup.add(leftLeg, rightLeg);

    // Diagonal pencil attached as weapon arm
    weaponArm = new THREE.Group();
    weaponArm.position.set(-0.34, 1.24, 0.04);
    const pencil = buildPencilProp(
      1.05,
      0.062,
      isThemed ? theme.weaponColor : secondary,
      isThemed ? theme.glowColor : undefined,
      isThemed ? 0.26 : 0
    );
    pencil.position.set(-0.08, -0.52, 0.08);
    pencil.rotation.set(0.32, 0, -0.36);
    weaponArm.add(pencil);
    bodyGroup.add(weaponArm);

    addExpressiveEyes(bodyGroup, 0.18, 1.5, 0.105, 0.078, true, 0.115);
    mouthMesh = addSmileArc(bodyGroup, 1.24, 0.108, 0.072, 0.017, false, ink);

    topY = 2.02;
    accRadius = 0.28;
  } else if (fighterId === 'kregielon') {
    // Plump juicy dimpled orange body, NO arms/legs, NO pupils — fierce slanted hollow triangular eyes, 3D-toothed glowing zigzag grin, green star calyx & glossy veined leaves!
    const isPumpkin = skin.id === 'kregielon-pumpkin';
    const rindTex = makeCanvasTex(
      256,
      256,
      (ctx, w, h) => {
        if (isThemed) {
          ctx.fillStyle = fill;
          ctx.fillRect(0, 0, w, h);
          paintSkinSurface3D(ctx, w, h, theme, fill, false);
        } else {
          const citrusGrad = ctx.createLinearGradient(0, 0, 0, h);
          citrusGrad.addColorStop(0, '#fed7aa');
          citrusGrad.addColorStop(0.14, '#fb923c');
          citrusGrad.addColorStop(0.45, '#f97316');
          citrusGrad.addColorStop(0.78, '#ea580c');
          citrusGrad.addColorStop(1, '#c2410c');
          ctx.fillStyle = citrusGrad;
          ctx.fillRect(0, 0, w, h);
        }
        const vGrad = ctx.createLinearGradient(0, 0, 0, h);
        vGrad.addColorStop(0, 'rgba(255,250,235,0.2)');
        vGrad.addColorStop(0.28, 'rgba(255,255,255,0)');
        vGrad.addColorStop(0.76, 'rgba(124,45,18,0.12)');
        vGrad.addColorStop(1, 'rgba(67,20,7,0.26)');
        ctx.fillStyle = vGrad;
        ctx.fillRect(0, 0, w, h);

        if (isPumpkin) {
          const lobes = 10;
          const lw = w / lobes;
          for (let i = 0; i < lobes; i++) {
            const x = i * lw;
            const g = ctx.createLinearGradient(x, 0, x + lw, 0);
            g.addColorStop(0, 'rgba(28,12,4,0.28)');
            g.addColorStop(0.2, 'rgba(28,12,4,0.06)');
            g.addColorStop(0.5, 'rgba(255,248,220,0.16)');
            g.addColorStop(0.8, 'rgba(28,12,4,0.06)');
            g.addColorStop(1, 'rgba(28,12,4,0.28)');
            ctx.fillStyle = g;
            ctx.fillRect(x, 0, lw, h);
          }
        }

        // Dense dimpled citrus oil-gland pores (subtle on themed skins so patterns stay crisp)
        const poreAlphaDark = isThemed ? 0.1 : 0.2;
        const poreAlphaLight = isThemed ? 0.09 : 0.16;
        for (let i = 0; i < 650; i++) {
          const px = ((i * 73 + (i % 11) * 19) * 3) % w;
          const py = ((i * 137 + (i % 7) * 31) * 2) % h;
          const pr = 0.75 + (i % 4) * 0.28;
          ctx.fillStyle = `rgba(124,45,18,${poreAlphaDark})`;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255,247,237,${poreAlphaLight})`;
          ctx.beginPath();
          ctx.arc(px - 0.5, py - 0.5, pr * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Soft waxy gloss band & tiny calyx/navel shading rims
        const glossGrad = ctx.createLinearGradient(0, h * 0.14, 0, h * 0.3);
        glossGrad.addColorStop(0, 'rgba(255,255,255,0)');
        glossGrad.addColorStop(0.5, isThemed ? 'rgba(255,255,255,0.16)' : 'rgba(255,251,235,0.28)');
        glossGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glossGrad;
        ctx.fillRect(0, h * 0.14, w, h * 0.16);

        ctx.fillStyle = isThemed ? 'rgba(15,23,42,0.14)' : 'rgba(21,128,61,0.16)';
        ctx.fillRect(0, h - 14, w, 14);
        ctx.fillStyle = 'rgba(124,45,18,0.18)';
        ctx.fillRect(0, 0, w, 10);
      },
      registerTexture,
      THREE.RepeatWrapping
    );

    const rindBumpTex = makeCanvasTex(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#888888';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 720; i++) {
          const px = ((i * 73 + (i % 11) * 19) * 3) % w;
          const py = ((i * 137 + (i % 7) * 31) * 2) % h;
          const pr = 1.0 + (i % 4) * 0.32;
          ctx.fillStyle = '#a4a4a4';
          ctx.beginPath();
          ctx.arc(px, py, pr + 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = i % 3 === 0 ? '#3e3e3e' : '#565656';
          ctx.beginPath();
          ctx.arc(px, py, pr * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      registerTexture,
      THREE.RepeatWrapping
    );

    const rindMat = regMat({
      color: '#ffffff',
      map: rindTex,
      bumpMap: rindBumpTex,
      bumpScale: isPumpkin ? 0.01 : 0.022,
      roughness: isThemed ? theme.material.roughness : 0.34,
      metalness: isThemed ? theme.material.metalness : 0.03,
      emissive: isThemed ? theme.material.emissive : '#c2410c',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity : 0.08,
    });

    // Plump slightly-oblate juicy orange silhouette (r ≈ 0.65, h ≈ 1.43) with subtle bottom navel & top calyx dimple
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.001, 0.02),
      new THREE.Vector2(0.04, 0.007),
      new THREE.Vector2(0.105, 0.0),
      new THREE.Vector2(0.22, 0.014),
      new THREE.Vector2(0.34, 0.056),
      new THREE.Vector2(0.445, 0.125),
      new THREE.Vector2(0.53, 0.215),
      new THREE.Vector2(0.59, 0.32),
      new THREE.Vector2(0.628, 0.435),
      new THREE.Vector2(0.648, 0.56),
      new THREE.Vector2(0.652, 0.69),
      new THREE.Vector2(0.64, 0.82),
      new THREE.Vector2(0.612, 0.945),
      new THREE.Vector2(0.568, 1.06),
      new THREE.Vector2(0.506, 1.165),
      new THREE.Vector2(0.428, 1.255),
      new THREE.Vector2(0.338, 1.33),
      new THREE.Vector2(0.242, 1.385),
      new THREE.Vector2(0.15, 1.418),
      new THREE.Vector2(0.082, 1.425),
      new THREE.Vector2(0.038, 1.412),
      new THREE.Vector2(0.012, 1.398),
      new THREE.Vector2(0.001, 1.394),
    ];
    const sampleR = (y: number): number => {
      if (y <= pts[0].y) return pts[0].x;
      for (let i = 1; i < pts.length; i++) {
        if (y <= pts[i].y) {
          const t = (y - pts[i - 1].y) / Math.max(1e-5, pts[i].y - pts[i - 1].y);
          return pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t;
        }
      }
      return pts[pts.length - 1].x;
    };
    const bodyGeo = new THREE.LatheGeometry(pts, 48);
    const posAttr = bodyGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const r = Math.hypot(vx, vz);
      if (r < 0.025) continue;
      const theta = Math.atan2(vx, vz);
      const env = Math.sin(THREE.MathUtils.clamp(vy / 1.43, 0, 1) * Math.PI);
      let delta = 0;
      if (isPumpkin) {
        const rib = Math.cos(theta * 10);
        const frontAz = Math.exp(-Math.pow(theta / 0.58, 2));
        const frontY =
          THREE.MathUtils.smoothstep(vy, 0.34, 0.5) * (1 - THREE.MathUtils.smoothstep(vy, 1.06, 1.24));
        delta = rib * 0.028 * env * (1 - frontAz * frontY * 0.78);
      } else {
        // Subtle organic citrus fullness — round, smooth orange (no pumpkin ribs!)
        delta = (Math.sin(theta * 5 + vy * 3.2) * 0.004 + Math.cos(theta * 3 - vy * 2.5) * 0.003) * env;
      }
      const k = (r + delta) / r;
      posAttr.setX(i, vx * k);
      posAttr.setZ(i, vz * k);
    }
    bodyGeo.computeVertexNormals();
    const body = new THREE.Mesh(bodyGeo, rindMat);
    bodyGroup.add(body);

    // Cute orange crown: flat 5-point dark-green star calyx, short stubby woody stem, and 2 plump glossy veined orange leaves (or flame wick)
    const stemGrp = theme.flameWick ? buildFlameWick3D(theme, 1.4, 1.12) : new THREE.Group();
    if (!theme.flameWick) {
      stemGrp.position.y = 1.396;
      const calyxCol = isThemed ? theme.leafColor : '#15803d';
      const stemWoodCol = isThemed ? theme.leafColor : '#575329';
      const brightLeafCol = isThemed ? theme.glowColor : '#22c55e';
      const veinCol = isThemed ? theme.secondaryColor : '#86efac';
      const calyxMat = new THREE.MeshStandardMaterial({ color: calyxCol, roughness: 0.56, metalness: 0.04 });
      const stemMat = new THREE.MeshStandardMaterial({ color: stemWoodCol, roughness: 0.72, metalness: 0.03 });
      const leafMat = new THREE.MeshStandardMaterial({ color: brightLeafCol, roughness: 0.28, metalness: 0.05 });
      const veinMat = new THREE.MeshStandardMaterial({ color: veinCol, roughness: 0.36, metalness: 0.02 });

      // Central flat green calyx button tucked in the top dimple
      const calyxDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.118, 0.034, 10), calyxMat);
      calyxDisc.position.y = 0.014;
      stemGrp.add(calyxDisc);

      const calyxGeo = new THREE.ConeGeometry(0.056, 0.155, 4);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.18;
        const sepal = new THREE.Mesh(calyxGeo, calyxMat);
        sepal.userData.sharedGeo = i > 0;
        sepal.userData.sharedMat = true;
        sepal.rotation.order = 'YXZ';
        sepal.rotation.y = a;
        sepal.rotation.x = 1.42;
        sepal.scale.set(0.95, 0.85, 0.26);
        sepal.position.set(Math.sin(a) * 0.095, 0.02, Math.cos(a) * 0.095);
        stemGrp.add(sepal);
      }

      // Short stubby stem
      const stemMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.095, 9), stemMat);
      stemMesh.position.set(0.008, 0.068, 0);
      stemMesh.rotation.z = -0.18;
      stemGrp.add(stemMesh);

      // 2 plump glossy citrus leaves with crisp lighter midrib vein (no curly vine)
      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, 0);
      leafShape.bezierCurveTo(0.16, 0.07, 0.17, 0.26, 0, 0.37);
      leafShape.bezierCurveTo(-0.17, 0.26, -0.16, 0.07, 0, 0);
      const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 2,
      });
      const veinGeo = new THREE.BoxGeometry(0.016, 0.29, 0.01);
      for (const [ang, sc, tilt] of [
        [2.15, 1.04, 1.24],
        [-2.05, 0.84, 1.18],
      ] as const) {
        const lf = new THREE.Mesh(leafGeo, leafMat);
        lf.userData.sharedGeo = sc < 1;
        lf.userData.sharedMat = sc < 1;
        lf.scale.setScalar(sc);
        lf.rotation.order = 'YXZ';
        lf.rotation.y = ang;
        lf.rotation.x = tilt;
        lf.position.set(Math.sin(ang) * 0.042, 0.072, Math.cos(ang) * 0.042);

        const midrib = new THREE.Mesh(veinGeo, veinMat);
        midrib.userData.sharedGeo = sc < 1;
        midrib.userData.sharedMat = sc < 1;
        midrib.position.set(0, 0.165, 0.024);
        lf.add(midrib);
        stemGrp.add(lf);
      }
      markNoOutline(stemGrp);
    }
    bodyGroup.add(stemGrp);
    secondaryPart = stemGrp;

    // 3D beveled recessed SLANTED hollow triangular eyes (NO pupils!) matching 2D canon
    const eyeGlowCol = isThemed && theme.archetype !== 'classic' ? theme.glowColor : secondary;
    const glowMat = new THREE.MeshStandardMaterial({
      color: eyeGlowCol,
      emissive: eyeGlowCol,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.05,
    });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    const eyeGrp = new THREE.Group();
    const eyeY = 0.96;
    const eyeXAbs = 0.22;
    const eyeShellR = sampleR(eyeY) + 0.01;
    const eyeZ = Math.sqrt(Math.max(0.02, eyeShellR * eyeShellR - eyeXAbs * eyeXAbs));
    const eyeTiltX = -Math.atan2(sampleR(eyeY - 0.08) - sampleR(eyeY + 0.08), 0.16);

    for (const s of [-1, 1]) {
      // Inward-pointing fierce slanted triangle (outer-top -> inner-mid -> outer-bottom)
      const eTri = new THREE.Shape();
      eTri.moveTo(s * 0.12, 0.09);
      eTri.lineTo(-s * 0.115, -0.01);
      eTri.lineTo(s * 0.082, -0.086);
      eTri.closePath();

      const rimGeo = new THREE.ExtrudeGeometry(eTri, {
        depth: 0.028,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.014,
        bevelSegments: 2,
      });
      const rim = new THREE.Mesh(rimGeo, inkMat);
      rim.userData.sharedMat = true;
      rim.scale.set(1.22, 1.22, 1);
      rim.rotation.order = 'YXZ';
      rim.rotation.y = s * 0.36;
      rim.rotation.x = eyeTiltX;
      rim.position.set(s * eyeXAbs, eyeY, eyeZ - 0.014);

      const inner = new THREE.Mesh(new THREE.ShapeGeometry(eTri), glowMat);
      inner.userData.sharedMat = s === 1;
      inner.scale.setScalar(0.96);
      inner.rotation.order = 'YXZ';
      inner.rotation.y = s * 0.36;
      inner.rotation.x = eyeTiltX;
      inner.position.set(s * (eyeXAbs + 0.008), eyeY + 0.003, eyeZ + 0.028);

      const core = new THREE.Mesh(new THREE.ShapeGeometry(eTri), coreMat);
      core.userData.sharedMat = s === 1;
      core.scale.setScalar(0.5);
      core.rotation.order = 'YXZ';
      core.rotation.y = s * 0.36;
      core.rotation.x = eyeTiltX;
      core.position.set(s * (eyeXAbs + 0.01), eyeY + 0.004, eyeZ + 0.032);

      eyeGrp.add(rim, inner, core);
    }
    if (skin.id === 'kregielon-pirate') {
      const patchMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.36, metalness: 0.14 });
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), patchMat);
      patch.scale.set(1.12, 0.88, 0.38);
      patch.rotation.order = 'YXZ';
      patch.rotation.y = -0.36;
      patch.rotation.x = eyeTiltX;
      patch.position.set(-eyeXAbs - 0.012, eyeY, eyeZ + 0.036);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(eyeShellR + 0.008, 0.022, 6, 26), patchMat);
      strap.userData.sharedMat = true;
      strap.position.y = eyeY + 0.05;
      strap.rotation.set(Math.PI / 2, 0.28, -0.18);
      eyeGrp.add(patch, strap);
    }
    markNoOutline(eyeGrp);
    bodyGroup.add(eyeGrp);
    normalEyesGroup = eyeGrp;

    // Carved fierce brow ridges for expressive attack/stun animation
    const browGeo = new THREE.BoxGeometry(0.25, 0.046, 0.04);
    const browY = 1.1;
    const browRad = sampleR(browY) + 0.014;
    const browZ = Math.sqrt(Math.max(0.02, browRad * browRad - 0.205 * 0.205));
    const bL = new THREE.Mesh(browGeo, inkMat);
    bL.userData.sharedMat = true;
    bL.position.set(-0.205, browY, browZ);
    bL.rotation.set(eyeTiltX, -0.34, -0.34);
    const bR = new THREE.Mesh(browGeo, inkMat);
    bR.userData.sharedGeo = true;
    bR.userData.sharedMat = true;
    bR.position.set(0.205, browY, browZ);
    bR.rotation.set(eyeTiltX, 0.34, 0.34);
    markNoOutline(bL);
    markNoOutline(bR);
    bodyGroup.add(bL, bR);
    browL = bL;
    browR = bR;

    // Hit eyes (> <) squint group
    const hitGrp = new THREE.Group();
    const xBarGeo = new THREE.BoxGeometry(0.19, 0.038, 0.032);
    for (const s of [-1, 1]) {
      const a = new THREE.Mesh(xBarGeo, inkMat);
      a.userData.sharedGeo = s === 1;
      a.userData.sharedMat = true;
      a.position.set(s * eyeXAbs, eyeY, eyeZ + 0.024);
      a.rotation.set(eyeTiltX, s * 0.36, 0.62);
      const b = new THREE.Mesh(xBarGeo, inkMat);
      b.userData.sharedGeo = true;
      b.userData.sharedMat = true;
      b.position.set(s * eyeXAbs, eyeY, eyeZ + 0.024);
      b.rotation.set(eyeTiltX, s * 0.36, -0.62);
      hitGrp.add(a, b);
    }
    hitGrp.visible = false;
    markNoOutline(hitGrp);
    bodyGroup.add(hitGrp);
    hitEyesGroup = hitGrp;

    // Huge curved glowing carved jagged zigzag grin + actual 3D carved protruding teeth
    const grinTex = makeCanvasTex(
      512,
      192,
      (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#fef9c3');
        grad.addColorStop(0.5, eyeGlowCol);
        grad.addColorStop(1, '#f59e0b');
        ctx.fillStyle = grad;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 14;
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        ctx.moveTo(18, h * 0.3);
        const topPts: [number, number][] = [
          [72, 0.24],
          [116, 0.48],
          [164, 0.22],
          [210, 0.5],
          [256, 0.24],
          [302, 0.5],
          [348, 0.22],
          [396, 0.48],
          [440, 0.24],
          [494, 0.3],
        ];
        topPts.forEach(([px, py]) => ctx.lineTo(px, h * py));
        const botPts: [number, number][] = [
          [446, 0.68],
          [396, 0.82],
          [348, 0.58],
          [302, 0.84],
          [256, 0.6],
          [210, 0.84],
          [164, 0.58],
          [116, 0.82],
          [66, 0.68],
        ];
        botPts.forEach(([px, py]) => ctx.lineTo(px, h * py));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      },
      registerTexture
    );
    const mouthGrp = new THREE.Group();
    mouthGrp.position.y = 0.58;
    const grinRTop = sampleR(0.75) + 0.018;
    const grinRBot = sampleR(0.41) + 0.018;
    const grinMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(grinRTop, grinRBot, 0.36, 32, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
      new THREE.MeshStandardMaterial({
        map: grinTex,
        emissive: eyeGlowCol,
        emissiveMap: grinTex,
        emissiveIntensity: 0.62,
        transparent: true,
        alphaTest: 0.18,
        side: THREE.DoubleSide,
        roughness: 0.24,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    mouthGrp.add(grinMesh);

    const toothMat = new THREE.MeshStandardMaterial({
      color: fill,
      emissive: '#431407',
      emissiveIntensity: 0.08,
      roughness: 0.46,
    });
    const toothGeo = new THREE.ConeGeometry(0.052, 0.1, 4);
    for (let i = 0; i < 4; i++) {
      const a = ((i - 1.5) / 1.85) * (Math.PI * 0.3);
      const ty = 0.088 + Math.abs(i - 1.5) * 0.014;
      const tr = sampleR(0.58 + ty) + 0.022;
      const tooth = new THREE.Mesh(toothGeo, toothMat);
      tooth.userData.sharedGeo = i > 0;
      tooth.userData.sharedMat = i > 0;
      tooth.rotation.order = 'YXZ';
      tooth.rotation.y = a;
      tooth.rotation.z = Math.PI;
      tooth.scale.set(1.0, 1.0, 0.52);
      tooth.position.set(Math.sin(a) * tr, ty, Math.cos(a) * tr);
      mouthGrp.add(tooth);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * (Math.PI * 0.19);
      const ty = -0.098 + Math.abs(i - 1) * 0.012;
      const tr = sampleR(0.58 + ty) + 0.022;
      const tooth = new THREE.Mesh(toothGeo, toothMat);
      tooth.userData.sharedGeo = true;
      tooth.userData.sharedMat = true;
      tooth.rotation.order = 'YXZ';
      tooth.rotation.y = a;
      tooth.scale.set(0.95, 0.92, 0.52);
      tooth.position.set(Math.sin(a) * tr, ty, Math.cos(a) * tr);
      mouthGrp.add(tooth);
    }
    markNoOutline(mouthGrp);
    bodyGroup.add(mouthGrp);
    mouthMesh = mouthGrp;

    topY = 1.5;
    accRadius = 0.36;
  } else if (fighterId === 'admiros') {
    // SHINY BALD head, black-framed rectangular glasses, VERY LONG BROWN BEARD, "BRODA MUSI BYĆ" t-shirt (front & back!), wizard staff!
    const skinMat = regMat({ color: '#fde68a', roughness: 0.24, metalness: 0.02 });
    const beardStyle = (() => {
      switch (skin.id) {
        case 'admiros-santa':
          return { base: '#f8fafc', dark: '#cbd5e1', emissive: '#e2e8f0', ei: 0.14, rough: 0.72, metal: 0.04 };
        case 'admiros-referee':
          return { base: '#334155', dark: '#0f172a', emissive: '#000000', ei: 0, rough: 0.84, metal: 0.04 };
        case 'admiros-chef':
          return { base: '#6b2f1a', dark: '#3b1509', emissive: '#000000', ei: 0, rough: 0.8, metal: 0.04 };
        case 'admiros-lumber':
          return { base: '#b45309', dark: '#7c2d12', emissive: '#9a3412', ei: 0.08, rough: 0.84, metal: 0.04 };
        case 'admiros-wizard':
          return { base: '#cbd5e1', dark: '#64748b', emissive: '#93c5fd', ei: 0.16, rough: 0.68, metal: 0.18 };
        case 'admiros-viking':
          return { base: '#ca8a04', dark: '#713f12', emissive: '#a16207', ei: 0.08, rough: 0.78, metal: 0.16 };
        case 'admiros-hyper':
          return { base: '#4c1d95', dark: '#e879f9', emissive: '#7c3aed', ei: 0.28, rough: 0.64, metal: 0.24 };
        default:
          return { base: '#78350f', dark: '#451a03', emissive: '#000000', ei: 0, rough: 0.82, metal: 0.04 };
      }
    })();
    const beardMat = new THREE.MeshStandardMaterial({
      color: beardStyle.base,
      emissive: beardStyle.emissive,
      emissiveIntensity: beardStyle.ei,
      roughness: beardStyle.rough,
      metalness: beardStyle.metal,
    });
    const beardDarkMat = new THREE.MeshStandardMaterial({
      color: beardStyle.dark,
      roughness: 0.84,
    });

    // T-shirt torso with "BRODA MUSI BYĆ" printed cleanly on front AND back
    const shirtTex = makeCanvasTex(
      256,
      192,
      (ctx, w, h) => {
        if (isThemed) {
          paintSkinSurface3D(ctx, w, h, theme, fill, false);
        } else {
          ctx.fillStyle = fill;
          ctx.fillRect(0, 0, w, h);
        }
        // Subtle collar rim at top
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, 12);
        const drawText = (cx: number) => {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 4;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '900 28px sans-serif';
          ctx.strokeText('BRODA', cx, 78);
          ctx.fillText('BRODA', cx, 78);
          ctx.font = '900 22px sans-serif';
          ctx.strokeText('MUSI BYĆ', cx, 114);
          ctx.fillText('MUSI BYĆ', cx, 114);
        };
        drawText(w * 0.25);
        drawText(w * 0.75);
      },
      registerTexture,
      THREE.RepeatWrapping
    );
    const torsoMat = regMat({
      color: '#ffffff',
      map: shirtTex,
      roughness: isThemed ? Math.max(0.28, theme.material.roughness) : 0.78,
      metalness: isThemed ? theme.material.metalness * 0.45 : 0,
      emissive: isThemed ? theme.material.emissive : '#000000',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity * 0.55 : 0,
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.37, 0.72, 20), torsoMat);
    torso.position.y = 0.76;
    torso.rotation.y = Math.PI * 0.5;
    bodyGroup.add(torso);

    // Shiny smooth bald head (NO hair, NO hood!)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), skinMat);
    head.scale.set(1.0, 1.08, 0.96);
    head.position.y = 1.46;
    bodyGroup.add(head);

    // Glossy specular bald-head gleam pill
    const gleam = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })
    );
    gleam.scale.set(1.4, 0.45, 0.9);
    gleam.position.set(0.11, 1.77, 0.14);
    markNoOutline(gleam);
    bodyGroup.add(gleam);

    // Small rounded ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), skinMat);
      ear.position.set(s * 0.35, 1.45, 0);
      bodyGroup.add(ear);
    }

    // Eyes behind glasses
    addExpressiveEyes(bodyGroup, 0.125, 1.47, 0.31, 0.056, true, 0.095);

    // Clear black-framed rectangular glasses with bridge & side temples
    const glasses = new THREE.Group();
    const frameM = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.3 });
    const lensM = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.3,
    });
    for (const s of [-1, 1]) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.026, 0.03), frameM);
      top.position.set(s * 0.125, 0.072, 0);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.026, 0.03), frameM);
      bot.position.set(s * 0.125, -0.072, 0);
      const out = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.16, 0.03), frameM);
      out.position.set(s * 0.22, 0, 0);
      const inn = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.16, 0.03), frameM);
      inn.position.set(s * 0.03, 0, 0);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.12), lensM);
      lens.position.set(s * 0.125, 0, 0.005);
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.38), frameM);
      temple.position.set(s * 0.29, 0.02, -0.18);
      glasses.add(top, bot, out, inn, lens, temple);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.026, 0.03), frameM);
    bridge.position.y = 0.02;
    glasses.add(bridge);
    glasses.position.set(0, 1.47, 0.365);
    markNoOutline(glasses);
    bodyGroup.add(glasses);

    // Very long lush layered brown beard reaching down near knees + mustache
    const beardUpper = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), beardMat);
    beardUpper.scale.set(0.95, 0.72, 0.62);
    beardUpper.position.set(0, 1.16, 0.22);
    const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10), beardDarkMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, 1.3, 0.35);
    bodyGroup.add(beardUpper, mustache);

    const beardTipGrp = new THREE.Group();
    beardTipGrp.position.set(0, 1.06, 0.31);
    const beardMain = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.92, 12), beardMat);
    beardMain.rotation.x = Math.PI;
    beardMain.scale.set(1.0, 1.0, 0.42);
    beardMain.position.set(0, -0.44, 0.05);
    const streakL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.64, 6), beardDarkMat);
    streakL.rotation.x = Math.PI;
    streakL.position.set(0.09, -0.34, 0.14);
    const streakR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.64, 6), beardDarkMat);
    streakR.rotation.x = Math.PI;
    streakR.position.set(-0.09, -0.34, 0.14);
    beardTipGrp.add(beardMain, streakL, streakR);
    markNoOutline(beardTipGrp);
    bodyGroup.add(beardTipGrp);
    secondaryPart = beardTipGrp;

    mouthMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.03), new THREE.MeshStandardMaterial({ color: '#7f1d1d' }));
    mouthMesh.position.set(0, 1.24, 0.37);
    markNoOutline(mouthMesh);
    bodyGroup.add(mouthMesh);

    // Front floating "BRODA MUSI BYĆ" curved chest banner subtly peeking cleanly above lower beard? Already printed crisp on back & shirt torso sides!
    addSneakerLegs(0.16, 0.42, '#1e293b', '#334155', 0.92);
    leftArm = makeGlovedArm(0.45, 1.02, 0.02, 0.36, fill, '#fde68a', 0.068);
    leftArm.rotation.z = 0.28;
    weaponArm = makeGlovedArm(-0.45, 1.02, 0.04, 0.34, fill, '#fde68a', 0.068);
    weaponArm.rotation.z = -0.25;

    // Waist belt + brushed brass buckle for richer silhouette read
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.382, 0.378, 0.09, 20),
      new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.62 })
    );
    belt.position.y = 0.46;
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.11, 0.05),
      new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.84, roughness: 0.2 })
    );
    buckle.position.set(0, 0.46, 0.37);
    markNoOutline(belt);
    markNoOutline(buckle);
    bodyGroup.add(belt, buckle);

    // Wizard staff with glowing accent rune orb, gold collar & outer floating halo ring
    const staff = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.048, 1.55, 10),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.72 })
    );
    pole.position.y = 0.18;
    const goldMatStaff = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.18 });
    const collarStaff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 8, 14), goldMatStaff);
    collarStaff.rotation.x = Math.PI / 2;
    collarStaff.position.y = 0.82;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 18), goldMatStaff);
    ring.position.y = 1.04;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 6, 20), goldMatStaff);
    halo.rotation.x = Math.PI * 0.42;
    halo.position.y = 1.04;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.115, 1),
      new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.92, roughness: 0.1 })
    );
    orb.position.y = 1.04;
    staff.add(pole, collarStaff, ring, halo, orb);
    staff.position.set(-0.04, -0.28, 0.12);
    staff.rotation.x = 0.24;
    markNoOutline(staff);
    weaponArm.add(staff);
    bodyGroup.add(leftArm, weaponArm);
    topY = 1.88;
    accRadius = 0.36;
  } else if (fighterId === 'takis') {
    // Long rolled blue tortilla chip with hollow spiral top rim, twisted seam & spicy blue-heat seasoning speckles!
    const chipTex = makeCanvasTex(
      128,
      256,
      (ctx, w, h) => {
        if (isThemed) {
          paintSkinSurface3D(ctx, w, h, theme, fill, false);
        } else {
          ctx.fillStyle = fill;
          ctx.fillRect(0, 0, w, h);
        }
        // Seasoning dust speckles & crunchy bumps
        const lightDust = isThemed ? theme.secondaryColor : '#e0f2fe';
        const darkDust = isThemed ? theme.darkColor : '#172554';
        for (let i = 0; i < 160; i++) {
          ctx.fillStyle = i % 5 === 0 ? lightDust : i % 2 === 0 ? accent : darkDust;
          ctx.globalAlpha = i % 5 === 0 ? 0.72 : 0.48;
          ctx.beginPath();
          ctx.arc((i * 31) % w, (i * 59) % h, i % 5 === 0 ? 1.3 : 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(w * 0.2, 0);
        ctx.bezierCurveTo(w * 0.35, h * 0.33, w * 0.12, h * 0.66, w * 0.28, h);
        ctx.stroke();
        ctx.globalAlpha = 1;
      },
      registerTexture,
      THREE.RepeatWrapping
    );
    const chipMat = regMat({
      color: '#ffffff',
      map: chipTex,
      roughness: isThemed ? Math.max(0.28, theme.material.roughness + 0.12) : 0.78,
      metalness: isThemed ? theme.material.metalness * 0.55 : 0.04,
      emissive: isThemed ? theme.material.emissive : '#000000',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity : 0,
    });
    const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.56, 20), chipMat);
    chip.position.y = 1.14;
    chip.rotation.z = 0.06;
    bodyGroup.add(chip);

    // Visible hollow rolled spiral rim at top
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 20), secMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.set(-0.045, 1.91, 0);
    const cavity = new THREE.Mesh(
      new THREE.CircleGeometry(0.15, 16),
      new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.95 })
    );
    cavity.rotation.x = -Math.PI / 2;
    cavity.position.set(-0.045, 1.925, 0);
    // Subtle spicy seasoning dust halo crumbs near top rim
    const crumbMat = new THREE.MeshStandardMaterial({ color: isThemed ? theme.glowColor : '#38bdf8', emissive: isThemed ? theme.glowColor : '#0284c7', emissiveIntensity: 0.75, roughness: 0.3 });
    for (let c = 0; c < 4; c++) {
      const a = (c / 4) * Math.PI * 2 + 0.5;
      const crumb = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), crumbMat);
      crumb.userData.sharedMat = c > 0;
      crumb.position.set(Math.cos(a) * 0.28, 1.72 + (c % 2) * 0.18, Math.sin(a) * 0.28);
      markNoOutline(crumb);
      bodyGroup.add(crumb);
    }
    markNoOutline(cavity);
    bodyGroup.add(topRim, cavity);

    const takisGlow = isThemed ? theme.glowColor : '#38bdf8';
    addExpressiveEyes(bodyGroup, 0.1, 1.38, 0.235, 0.068, true, 0.105, takisGlow);
    const grin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.065, 0.04), whiteGlossMat);
    grin.position.set(0, 1.2, 0.25);
    markNoOutline(grin);
    bodyGroup.add(grin);
    mouthMesh = grin;

    addSneakerLegs(0.13, 0.38, accent, ink, 0.85);
    leftArm = makeGlovedArm(0.28, 1.22, 0.02, 0.3, ink, accent, 0.048);
    leftArm.rotation.z = 0.34;
    weaponArm = makeGlovedArm(-0.28, 1.22, 0.04, 0.28, ink, accent, 0.048);
    weaponArm.rotation.z = -0.3;
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: takisGlow, emissive: isThemed ? theme.primaryColor : '#0284c7', emissiveIntensity: 0.85, roughness: 0.16 })
    );
    shard.scale.set(0.65, 1.75, 0.65);
    shard.position.set(0, -0.34, 0.08);
    shard.rotation.x = 0.85;
    markNoOutline(shard);
    weaponArm.add(shard);
    bodyGroup.add(leftArm, weaponArm);
    topY = 1.98;
    accRadius = 0.25;
  } else if (fighterId === 'klucz') {
    // Gleaming metallic key with circular beveled bow + REAL oval hanging slot cutout, shaft, notched teeth, HUMAN EYES & RED HUMAN LIPS!
    const keyMat = isThemed
      ? regMat({
          color: '#ffffff',
          map: themedFillTex,
          metalness: Math.max(0.55, theme.material.metalness),
          roughness: Math.min(0.24, theme.material.roughness),
          emissive: theme.material.emissive,
          emissiveIntensity: theme.material.emissiveIntensity,
        })
      : regMat({ color: fill, metalness: 0.8, roughness: 0.2 });
    const teethMat = regMat({
      color: secondary,
      metalness: 0.82,
      roughness: 0.22,
      emissive: isThemed ? theme.material.emissive : '#000000',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity * 0.45 : 0,
    });

    const bowShape = new THREE.Shape();
    bowShape.absarc(0, 0, 0.44, 0, Math.PI * 2, false);
    const slotHole = new THREE.Path();
    slotHole.absellipse(0, 0.26, 0.14, 0.072, 0, Math.PI * 2, true, 0);
    bowShape.holes.push(slotHole);
    const bowGeo = new THREE.ExtrudeGeometry(bowShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 2,
    });
    bowGeo.translate(0, 0, -0.07);
    const bow = new THREE.Mesh(bowGeo, keyMat);
    bow.position.y = 1.48;
    bodyGroup.add(bow);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.82, 16), keyMat);
    shaft.position.y = 0.72;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.032, 8, 18), teethMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.04;
    const keyway = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.66, 0.235),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.42, metalness: 0.45 })
    );
    keyway.position.y = 0.72;
    const bowRivetL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), teethMat);
    bowRivetL.position.set(-0.28, 1.48, 0.095);
    const bowRivetR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), teethMat);
    bowRivetR.position.set(0.28, 1.48, 0.095);
    markNoOutline(keyway);
    markNoOutline(bowRivetL);
    markNoOutline(bowRivetR);
    bodyGroup.add(shaft, collar, keyway, bowRivetL, bowRivetR);

    // Notched stepped key blade/teeth on right side (-X)
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.075), teethMat);
    tooth1.position.set(-0.22, 0.56, 0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.075), teethMat);
    tooth2.position.set(-0.18, 0.7, 0);
    const tooth3 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.075), teethMat);
    tooth3.position.set(-0.21, 0.83, 0);
    bodyGroup.add(tooth1, tooth2, tooth3);

    // HUMAN EYES (almond sclera + colored iris + pupil + catchlight + lash line)
    addExpressiveEyes(bodyGroup, 0.145, 1.47, 0.095, 0.068, true, 0.105, accent);

    // Subtle sculpted human nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 5), teethMat);
    nose.position.set(0, 1.38, 0.12);
    nose.rotation.x = 0.45;
    markNoOutline(nose);
    bodyGroup.add(nose);

    // Full red/pink HUMAN LIPS (upper Cupid's bow + fuller lower lip)
    const lipsGrp = new THREE.Group();
    lipsGrp.position.set(0, 1.24, 0.108);
    const upperLip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.026, 0.11, 6, 10),
      new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.24 })
    );
    upperLip.rotation.z = Math.PI / 2;
    upperLip.position.y = 0.018;
    const lowerLip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.03, 0.095, 6, 10),
      new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.2 })
    );
    lowerLip.rotation.z = Math.PI / 2;
    lowerLip.position.y = -0.016;
    const partLine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 0.052), new THREE.MeshStandardMaterial({ color: '#881337' }));
    lipsGrp.add(upperLip, lowerLip, partLine);
    markNoOutline(lipsGrp);
    bodyGroup.add(lipsGrp);
    mouthMesh = lipsGrp;

    addSneakerLegs(0.14, 0.34, '#334155', '#1e293b', 0.8);
    leftArm = makeGlovedArm(0.32, 1.16, 0.02, 0.32, '#475569', secondary, 0.044);
    leftArm.rotation.z = 0.42;
    weaponArm = makeGlovedArm(-0.32, 1.16, 0.02, 0.32, '#475569', secondary, 0.044);
    weaponArm.rotation.z = -0.42;
    bodyGroup.add(leftArm, weaponArm);
    topY = 1.94;
    accRadius = 0.38;
  } else if (fighterId === 'marchewkowy-kolor') {
    // Tapered carrot root with horizontal ribs (plus guacamole red/yellow flecks on marchew-guacamole skin!) & 3 lush green fronds
    const isGuac = skin.id === 'marchew-guacamole';
    const carrotTex = makeCanvasTex(
      128,
      256,
      (ctx, w, h) => {
        if (isThemed) {
          paintSkinSurface3D(ctx, w, h, theme, fill, false);
        } else {
          ctx.fillStyle = fill;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 4;
        for (let y = 26; y < h - 24; y += 22) {
          ctx.beginPath();
          const sx = (y * 3) % (w - 40);
          ctx.moveTo(sx, y);
          ctx.lineTo(sx + 38, y + 3);
          ctx.stroke();
        }
        if (isGuac) {
          for (let i = 0; i < 40; i++) {
            ctx.fillStyle = i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#fde047' : '#dcfce7';
            ctx.beginPath();
            ctx.arc((i * 41) % w, (i * 67) % h, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      },
      registerTexture,
      THREE.RepeatWrapping
    );
    const cMat = regMat({
      color: '#ffffff',
      map: carrotTex,
      roughness: isThemed ? theme.material.roughness : 0.48,
      metalness: isThemed ? theme.material.metalness : 0.02,
      emissive: isThemed ? theme.material.emissive : '#000000',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity : 0,
    });
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.11, 0.14),
      new THREE.Vector2(0.22, 0.48),
      new THREE.Vector2(0.32, 0.92),
      new THREE.Vector2(0.36, 1.24),
      new THREE.Vector2(0.26, 1.4),
      new THREE.Vector2(0.001, 1.42),
    ];
    const root = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), cMat);
    root.position.y = 0.28;
    bodyGroup.add(root);

    // 3 lush green leafy fronds with lighter raised midrib veins
    const fronds = new THREE.Group();
    fronds.position.y = 1.66;
    const frondMat = new THREE.MeshStandardMaterial({ color: isGuac ? '#16a34a' : accent, roughness: 0.46 });
    const midribMat = new THREE.MeshStandardMaterial({ color: '#bbf7d0', roughness: 0.36 });
    for (let i = -1; i <= 1; i++) {
      const fShape = new THREE.Shape();
      fShape.moveTo(0, 0);
      fShape.quadraticCurveTo(0.125, 0.21, 0, 0.46 - Math.abs(i) * 0.08);
      fShape.quadraticCurveTo(-0.125, 0.21, 0, 0);
      const fGeo = new THREE.ExtrudeGeometry(fShape, {
        depth: 0.03,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      const leaf = new THREE.Mesh(fGeo, frondMat);
      leaf.rotation.z = i * 0.42;
      leaf.rotation.y = i * 0.28;
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.32 - Math.abs(i) * 0.05, 0.044), midribMat);
      vein.position.set(0, 0.19 - Math.abs(i) * 0.025, 0.015);
      leaf.add(vein);
      fronds.add(leaf);
    }
    markNoOutline(fronds);
    bodyGroup.add(fronds);
    secondaryPart = fronds;

    addExpressiveEyes(bodyGroup, 0.12, 1.28, 0.31, 0.068, true, 0.105);
    mouthMesh = addSmileArc(bodyGroup, 1.12, 0.325, 0.072, 0.018, false, ink);

    addSneakerLegs(0.14, 0.38, isGuac ? '#16a34a' : accent, ink, 0.85);
    leftArm = makeGlovedArm(0.35, 1.18, 0.02, 0.28, ink, '#ffffff', 0.048);
    leftArm.rotation.z = 0.32;
    weaponArm = makeGlovedArm(-0.35, 1.18, 0.04, 0.28, ink, '#ffffff', 0.048);
    weaponArm.rotation.z = -0.3;
    // Mini carrot spear
    const spear = new THREE.Group();
    const sBody = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.72, 8), cMat);
    sBody.position.y = 0.2;
    const sLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), frondMat);
    sLeaf.rotation.x = Math.PI;
    sLeaf.position.y = -0.22;
    spear.add(sBody, sLeaf);
    spear.position.set(0, -0.26, 0.1);
    spear.rotation.x = Math.PI * 0.42;
    markNoOutline(spear);
    weaponArm.add(spear);
    bodyGroup.add(leftArm, weaponArm);
    topY = 2.1;
    accRadius = 0.34;
  } else {
    // 'mysi-ninja': crisp WHITE beveled rectangular school eraser with bold blue contour (#1d4ed8)
    // and a flat hand-drawn mouse-ninja illustrated directly on the eraser face (no protruding 3D ears).
    const blueInk = isThemed ? skin.inkColor || theme.outlineColor || '#1d4ed8' : '#1d4ed8';
    const dashCol = isThemed ? theme.glowColor || accent || '#60a5fa' : '#60a5fa';
    const bandCol = isThemed ? theme.headbandColor || accent || '#2563eb' : accent || '#2563eb';
    const eraserTex = makeCanvasTex(
      256,
      384,
      (ctx, w, h) => {
        // Crisp white rubber base (adapts cleanly with theme pattern for alternate skins)
        if (isThemed) {
          paintSkinSurface3D(ctx, w, h, theme, fill, false);
        } else {
          ctx.fillStyle = fill;
          ctx.fillRect(0, 0, w, h);
        }

        // Soft cool bevel shading along right & bottom edges + top-left matte rubber sheen
        const rightShade = ctx.createLinearGradient(w * 0.68, 0, w, 0);
        rightShade.addColorStop(0, 'rgba(15,23,42,0)');
        rightShade.addColorStop(1, isThemed ? 'rgba(15,23,42,0.16)' : 'rgba(147,197,253,0.22)');
        ctx.fillStyle = rightShade;
        ctx.fillRect(0, 0, w, h);

        const botShade = ctx.createLinearGradient(0, h * 0.72, 0, h);
        botShade.addColorStop(0, 'rgba(15,23,42,0)');
        botShade.addColorStop(1, isThemed ? 'rgba(15,23,42,0.22)' : 'rgba(147,197,253,0.26)');
        ctx.fillStyle = botShade;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(14, 14, 10, h - 46);

        // Subtle fine rubber grain speckles
        ctx.fillStyle = 'rgba(100,116,139,0.12)';
        for (let i = 0; i < 65; i++) {
          ctx.fillRect((i * 43 + 11) % w, (i * 71 + 19) % h, 2.5, 2.5);
        }

        // Bold inner frame & dashed sketch border in skin ink color
        ctx.strokeStyle = blueInk;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.roundRect(10, 10, w - 20, h - 20, 18);
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = dashCol;
        ctx.lineWidth = 3;
        ctx.setLineDash([9, 7]);
        ctx.beginPath();
        ctx.roundRect(22, 22, w - 44, h - 44, 12);
        ctx.stroke();
        ctx.restore();

        // === Hand-drawn mouse-ninja sketched flat in blue ink ===
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = blueInk;

        // Curling sketched S-shaped mouse tail
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(164, 286);
        ctx.bezierCurveTo(212, 288, 220, 238, 192, 222);
        ctx.bezierCurveTo(176, 213, 198, 186, 216, 196);
        ctx.stroke();

        // Sketched round mouse ears
        for (const ex of [78, 178]) {
          ctx.fillStyle = '#ffffff';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(ex, 104, 30, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fbcfe8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(ex, 106, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Tiny sketched ninja ribbon tails fluttering right of headband
        ctx.fillStyle = bandCol;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(182, 134);
        ctx.lineTo(220, 122);
        ctx.lineTo(212, 140);
        ctx.lineTo(184, 146);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(183, 144);
        ctx.lineTo(218, 154);
        ctx.lineTo(206, 168);
        ctx.lineTo(180, 154);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Sketched mouse body
        ctx.fillStyle = '#eff6ff';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(128, 256, 44, 48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Ninja sash/belt across sketched body
        ctx.fillStyle = bandCol;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.roundRect(86, 248, 84, 18, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(128, 257, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tiny sketched feet
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 6;
        for (const fx of [106, 150]) {
          ctx.beginPath();
          ctx.ellipse(fx, 306, 15, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Tiny sketched paws + tiny drawn 4-point ninja star
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.ellipse(78, 244, 13, 10, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(178, 244, 13, 10, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Mini sketched shuriken near left paw
        ctx.save();
        ctx.translate(58, 224);
        ctx.fillStyle = isThemed ? theme.secondaryColor || '#dbeafe' : '#dbeafe';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const rad = i % 2 === 0 ? 15 : 5;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Sketched round mouse head
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.ellipse(128, 162, 58, 50, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Sketched ninja headband wrapped across mouse forehead
        ctx.fillStyle = bandCol;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(74, 144);
        ctx.quadraticCurveTo(128, 128, 182, 144);
        ctx.lineTo(185, 162);
        ctx.quadraticCurveTo(128, 146, 71, 162);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Metallic sketched headband plate + dot
        ctx.fillStyle = isThemed ? theme.secondaryColor || '#e0f2fe' : '#e0f2fe';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(108, 134, 40, 19, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = blueInk;
        ctx.beginPath();
        ctx.arc(128, 143.5, 4, 0, Math.PI * 2);
        ctx.fill();

        // Determined cute sketched eyes with bright white catchlights
        for (const s of [-1, 1]) {
          const ex = 128 + s * 21;
          ctx.fillStyle = blueInk;
          ctx.beginPath();
          ctx.ellipse(ex, 174, 9.5, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex + 3, 170, 3.6, 0, Math.PI * 2);
          ctx.fill();
          // Tiny angled brow line
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(ex - s * 10, 162);
          ctx.lineTo(ex + s * 9, 158);
          ctx.stroke();
        }

        // Cute pink sketched triangle nose
        ctx.fillStyle = '#ec4899';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(118, 185);
        ctx.lineTo(138, 185);
        ctx.lineTo(128, 197);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crisp sketched whiskers (3 per cheek)
        ctx.lineWidth = 4;
        for (const s of [-1, 1]) {
          for (let wi = -1; wi <= 1; wi++) {
            ctx.beginPath();
            ctx.moveTo(128 + s * 24, 190 + wi * 5);
            ctx.lineTo(128 + s * 64, 186 + wi * 11);
            ctx.stroke();
          }
        }

        // Tiny confident sketched smile
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(128, 197, 9, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        // Small decorative sketch underline below the mouse
        ctx.strokeStyle = dashCol;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(64, 336);
        ctx.lineTo(192, 336);
        ctx.stroke();
        ctx.restore();
      },
      registerTexture
    );

    const eShape = makeRoundedRectShape(0.88, 1.2, 0.1);
    const eGeo = new THREE.ExtrudeGeometry(eShape, {
      depth: 0.32,
      bevelEnabled: true,
      bevelThickness: 0.042,
      bevelSize: 0.036,
      bevelSegments: 3,
    });
    eGeo.center();
    const eraserBody = new THREE.Mesh(
      eGeo,
      isThemed ? fillMat : regMat({ color: fill, roughness: 0.48, metalness: 0.02 })
    );
    eraserBody.position.y = 0.96;
    bodyGroup.add(eraserBody);

    // Flat crisp illustrated front & back panels flush on the white eraser
    const panelMat = new THREE.MeshStandardMaterial({
      map: eraserTex,
      roughness: isThemed ? Math.max(0.24, theme.material.roughness) : 0.46,
      metalness: isThemed ? theme.material.metalness * 0.35 : 0.02,
      emissive: isThemed ? theme.material.emissive : '#000000',
      emissiveIntensity: isThemed ? theme.material.emissiveIntensity * 0.3 : 0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const panelGeo = new THREE.PlaneGeometry(0.84, 1.16);
    const fPanel = new THREE.Mesh(panelGeo, panelMat);
    fPanel.position.set(0, 0.96, 0.207);
    const bPanel = new THREE.Mesh(panelGeo, panelMat);
    bPanel.userData.sharedGeo = true;
    bPanel.userData.sharedMat = true;
    bPanel.rotation.y = Math.PI;
    bPanel.position.set(0, 0.96, -0.207);
    markNoOutline(fPanel);
    markNoOutline(bPanel);
    bodyGroup.add(fPanel, bPanel);

    // Subtle `> <` hit eyes overlaid onto the illustrated face when hurt
    hitEyesGroup = buildHitEyes(0.145, 1.03, 0.215, 0.088, blueInk);
    bodyGroup.add(hitEyesGroup);

    // Subtle fluttering twin ninja ribbon tails tucked behind upper-back edge
    const ribbonMat = isThemed
      ? new THREE.MeshStandardMaterial({ color: theme.headbandColor, emissive: theme.headbandColor, emissiveIntensity: 0.22, roughness: 0.32 })
      : new THREE.MeshStandardMaterial({ color: blueInk, roughness: 0.28, metalness: 0.12 });
    const ribbons = new THREE.Group();
    ribbons.position.set(0, 1.44, -0.21);
    const ribbonGeo = new THREE.BoxGeometry(0.085, 0.024, 0.36);
    for (const s of [-1, 1]) {
      const rTail = new THREE.Mesh(ribbonGeo, ribbonMat);
      rTail.userData.sharedGeo = s === 1;
      rTail.userData.sharedMat = s === 1;
      rTail.position.set(s * 0.08, -0.04, -0.18);
      rTail.rotation.y = s * -0.34;
      rTail.rotation.x = -0.22;
      ribbons.add(rTail);
    }
    markNoOutline(ribbons);
    bodyGroup.add(ribbons);
    secondaryPart = ribbons;

    const limbCol = isThemed ? theme.headbandColor : blueInk;
    addSneakerLegs(0.2, 0.34, limbCol, blueInk, 0.88);
    leftArm = makeGlovedArm(0.5, 0.96, 0.02, 0.28, blueInk, isThemed ? theme.secondaryColor : '#e0f2fe', 0.05);
    leftArm.rotation.z = 0.34;
    weaponArm = makeGlovedArm(-0.5, 0.96, 0.04, 0.28, blueInk, isThemed ? theme.secondaryColor : '#e0f2fe', 0.05);
    weaponArm.rotation.z = -0.34;

    // 4-pointed metallic ninja shuriken in right hand
    const shuriken = new THREE.Group();
    const sMat = new THREE.MeshStandardMaterial({
      color: isThemed ? theme.glowColor : '#e0f2fe',
      emissive: isThemed ? theme.primaryColor : '#000000',
      emissiveIntensity: isThemed ? 0.45 : 0,
      metalness: 0.88,
      roughness: 0.16,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 4), sMat);
      blade.userData.sharedMat = i > 0;
      blade.position.set(Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12);
      blade.rotation.x = Math.cos(a) * Math.PI * 0.5;
      blade.rotation.z = -Math.sin(a) * Math.PI * 0.5;
      shuriken.add(blade);
    }
    const sHub = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 12), ribbonMat);
    sHub.userData.sharedMat = true;
    sHub.rotation.x = Math.PI / 2;
    shuriken.add(sHub);
    shuriken.position.set(-0.02, -0.3, 0.14);
    markNoOutline(shuriken);
    weaponArm.add(shuriken);
    bodyGroup.add(leftArm, weaponArm);
    topY = 1.62;
    accRadius = 0.36;
  }

  // Skin accessory (skip extra glasses for Admiros & generic headband torus for Mysi Ninja)
  addAccessory3D(bodyGroup, skin, theme, topY, accRadius, fighterId === 'admiros', fighterId === 'mysi-ninja');

  // Animated 3D skin aura / body-wrapping VFX
  const skinFxGroup = buildSkinFx3D(theme, topY, accRadius);
  if (skinFxGroup) bodyGroup.add(skinFxGroup);

  // Sweeping comic-brush attack slash arc mounted in front of the fighter (mapped with slashBrush in ThreeArenaScene)
  const slashGeo = new THREE.PlaneGeometry(2.85, 2.85);
  slashGeo.rotateX(-Math.PI / 2);
  slashGeo.rotateY(-Math.PI / 2);
  const slashArc = new THREE.Mesh(
    slashGeo,
    new THREE.MeshBasicMaterial({
      color: isThemed ? theme.glowColor : accent,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  slashArc.position.set(0, 0.94, 0.2);
  slashArc.visible = false;
  markNoOutline(slashArc);
  bodyGroup.add(slashArc);

  return {
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    weaponArm,
    altPart,
    secondaryPart,
    browL,
    browR,
    mouthMesh,
    normalEyesGroup,
    hitEyesGroup,
    slashArc,
    topY,
    hitMaterials,
    baseColors,
    baseEmissives,
    baseEmissiveIntensities,
    skinFxGroup,
    skinFxKind: theme.aura,
    skinTheme: theme,
  };
}
