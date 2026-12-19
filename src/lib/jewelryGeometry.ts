import * as THREE from 'three';
import type { GemstoneType, GoldColor, ProductModelType, SurfaceFinish } from '../types/jewelry';

export interface ProceduralTextureSet {
  satinBump: THREE.CanvasTexture;
  engravedBump: THREE.CanvasTexture;
  hammeredBump: THREE.CanvasTexture;
  shadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface BuiltJewelryModel {
  group: THREE.Group;
  primaryMetals: THREE.MeshPhysicalMaterial[];
  accentRails: THREE.MeshPhysicalMaterial[];
  gemMaterials: THREE.MeshPhysicalMaterial[];
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createProceduralJewelryTextures(maxAnisotropy: number): ProceduralTextureSet {
  // Satin / brushed linear micro-striations
  const [satinCanvas, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#808080';
  sCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 112 + Math.floor(Math.sin(y * 1.9) * 14 + ((y * 37) % 19) - 9);
    sCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    sCtx.fillRect(0, y, 256, 1);
  }
  const satinBump = new THREE.CanvasTexture(satinCanvas);
  satinBump.wrapS = THREE.RepeatWrapping;
  satinBump.wrapT = THREE.RepeatWrapping;
  satinBump.repeat.set(3, 2);
  satinBump.anisotropy = Math.min(4, maxAnisotropy);

  // Geometric Persian engraved diamond lattice bump map
  const [engCanvas, eCtx] = makeCanvas(256, 256);
  eCtx.fillStyle = '#999999';
  eCtx.fillRect(0, 0, 256, 256);
  eCtx.strokeStyle = '#333333';
  eCtx.lineWidth = 3;
  const step = 32;
  for (let i = -256; i < 512; i += step) {
    eCtx.beginPath();
    eCtx.moveTo(i, 0);
    eCtx.lineTo(i + 256, 256);
    eCtx.stroke();
    eCtx.beginPath();
    eCtx.moveTo(i + 256, 0);
    eCtx.lineTo(i, 256);
    eCtx.stroke();
  }
  const engravedBump = new THREE.CanvasTexture(engCanvas);
  engravedBump.wrapS = THREE.RepeatWrapping;
  engravedBump.wrapT = THREE.RepeatWrapping;
  engravedBump.repeat.set(4, 1);
  engravedBump.anisotropy = Math.min(4, maxAnisotropy);

  // Hammered dimple cellular bump map
  const [hamCanvas, hCtx] = makeCanvas(256, 256);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const x = ((i * 73) % 240) + 8;
    const y = ((i * 137) % 240) + 8;
    const r = 10 + (i % 9);
    const grad = hCtx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, '#3a3a3a');
    grad.addColorStop(0.7, '#9a9a9a');
    grad.addColorStop(1, '#808080');
    hCtx.fillStyle = grad;
    hCtx.beginPath();
    hCtx.arc(x, y, r, 0, Math.PI * 2);
    hCtx.fill();
  }
  const hammeredBump = new THREE.CanvasTexture(hamCanvas);
  hammeredBump.wrapS = THREE.RepeatWrapping;
  hammeredBump.wrapT = THREE.RepeatWrapping;
  hammeredBump.repeat.set(3, 1);
  hammeredBump.anisotropy = Math.min(4, maxAnisotropy);

  // Soft radial contact shadow under plinth pieces
  const [shCanvas, shCtx] = makeCanvas(256, 256);
  const sGrad = shCtx.createRadialGradient(128, 128, 10, 128, 128, 118);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.85)');
  sGrad.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = sGrad;
  shCtx.fillRect(0, 0, 256, 256);
  const shadowMap = new THREE.CanvasTexture(shCanvas);

  return {
    satinBump,
    engravedBump,
    hammeredBump,
    shadowMap,
    dispose: () => {
      satinBump.dispose();
      engravedBump.dispose();
      hammeredBump.dispose();
      shadowMap.dispose();
    },
  };
}

const GOLD_HEX: Record<GoldColor, number> = {
  yellow: 0xd9b56c,
  rose: 0xd79b84,
  white: 0xe3e5e8,
  platinum: 0xbec5ce,
};

export function applyMetalFinish(
  mat: THREE.MeshPhysicalMaterial,
  color: GoldColor,
  finish: SurfaceFinish,
  textures: ProceduralTextureSet,
  isAccentRail: boolean
) {
  mat.color.setHex(GOLD_HEX[color]);
  mat.metalness = 0.98;
  mat.clearcoat = isAccentRail ? 0.55 : finish === 'mirror' ? 0.65 : 0.12;
  mat.clearcoatRoughness = 0.08;

  if (isAccentRail) {
    mat.roughness = 0.09;
    mat.bumpMap = null;
    mat.bumpScale = 0;
  } else {
    switch (finish) {
      case 'mirror':
        mat.roughness = 0.07;
        mat.bumpMap = null;
        mat.bumpScale = 0;
        break;
      case 'satin':
        mat.roughness = 0.28;
        mat.bumpMap = textures.satinBump;
        mat.bumpScale = 0.008;
        break;
      case 'brushed':
        mat.roughness = 0.34;
        mat.bumpMap = textures.satinBump;
        mat.bumpScale = 0.016;
        break;
      case 'matte':
        mat.roughness = 0.48;
        mat.bumpMap = null;
        mat.bumpScale = 0;
        break;
      case 'engraved':
        mat.roughness = 0.22;
        mat.bumpMap = textures.engravedBump;
        mat.bumpScale = 0.032;
        break;
      case 'hammered':
        mat.roughness = 0.24;
        mat.bumpMap = textures.hammeredBump;
        mat.bumpScale = 0.028;
        break;
    }
  }
  mat.needsUpdate = true;
}

export function applyGemstoneMaterial(
  mat: THREE.MeshPhysicalMaterial,
  gem: GemstoneType,
  isSoftwareGl: boolean
) {
  const palette: Record<GemstoneType, { color: number; ior: number; trans: number; rough: number; metal: number }> = {
    diamond: { color: 0xf4f8ff, ior: 2.41, trans: 0.92, rough: 0.02, metal: 0.05 },
    aghigh: { color: 0x9e2a2b, ior: 1.54, trans: 0.35, rough: 0.09, metal: 0.04 },
    sapphire: { color: 0x1a4691, ior: 1.77, trans: 0.72, rough: 0.04, metal: 0.05 },
    emerald: { color: 0x1c734e, ior: 1.58, trans: 0.68, rough: 0.06, metal: 0.04 },
    onyx: { color: 0x141418, ior: 1.52, trans: 0, rough: 0.08, metal: 0.15 },
  };
  const cfg = palette[gem];
  mat.color.setHex(cfg.color);
  mat.ior = cfg.ior;
  mat.roughness = cfg.rough;
  mat.metalness = cfg.metal;
  mat.clearcoat = 1.0;
  mat.clearcoatRoughness = 0.02;
  if (!isSoftwareGl && cfg.trans > 0) {
    mat.transmission = cfg.trans;
    mat.thickness = 0.85;
  } else {
    mat.transmission = 0;
    mat.transparent = cfg.trans > 0.5;
    mat.opacity = cfg.trans > 0.5 ? 0.88 : 1;
  }
  mat.needsUpdate = true;
}

export function buildProceduralJewelry(modelType: ProductModelType, isSoftwareGl: boolean): BuiltJewelryModel {
  const group = new THREE.Group();
  const primaryMetals: THREE.MeshPhysicalMaterial[] = [];
  const accentRails: THREE.MeshPhysicalMaterial[] = [];
  const gemMaterials: THREE.MeshPhysicalMaterial[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const mainMat = new THREE.MeshPhysicalMaterial({ color: 0xd9b56c, metalness: 0.98, roughness: 0.25 });
  const railMat = new THREE.MeshPhysicalMaterial({ color: 0xd9b56c, metalness: 0.98, roughness: 0.08 });
  const gemMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f8ff, metalness: 0.05, roughness: 0.03 });
  primaryMetals.push(mainMat);
  accentRails.push(railMat);
  gemMaterials.push(gemMat);
  applyGemstoneMaterial(gemMat, 'diamond', isSoftwareGl);

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const addMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, pos?: [number, number, number], rot?: [number, number, number]) => {
    const m = new THREE.Mesh(track(geo), mat);
    m.castShadow = !isSoftwareGl;
    m.receiveShadow = !isSoftwareGl;
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    group.add(m);
    return m;
  };

  switch (modelType) {
    case 'bangle': {
      // Sculpted oval cuff with mirror chamfered twin rails + 4 compass stones
      const body = addMesh(new THREE.TorusGeometry(1.18, 0.21, 32, 84, Math.PI * 1.72), mainMat, [0, 0.25, 0], [Math.PI / 2, 0, Math.PI * 0.64]);
      body.scale.set(1.0, 1.12, 0.72);
      [-0.14, 0.14].forEach((dy) => {
        const rail = addMesh(new THREE.TorusGeometry(1.19, 0.045, 20, 84, Math.PI * 1.72), railMat, [0, 0.25 + dy, 0], [Math.PI / 2, 0, Math.PI * 0.64]);
        rail.scale.set(1.0, 1.12, 1.0);
      });
      for (let i = 0; i < 3; i++) {
        const angle = -0.55 + i * 0.55;
        const x = Math.sin(angle) * 1.38;
        const z = Math.cos(angle) * 1.24;
        addMesh(new THREE.OctahedronGeometry(0.11, 0), gemMat, [x, 0.25, z], [0, angle, 0]);
        addMesh(new THREE.TorusGeometry(0.11, 0.022, 12, 24), railMat, [x, 0.25, z], [0, angle, 0]);
      }
      break;
    }
    case 'ring': {
      // Cathedral solitaire shank with six-prong crown basket and center faceted stone
      addMesh(new THREE.TorusGeometry(0.95, 0.125, 28, 72), mainMat, [0, 0.05, 0]);
      addMesh(new THREE.TorusGeometry(0.96, 0.032, 16, 72), railMat, [0, 0.05, 0.095]);
      addMesh(new THREE.TorusGeometry(0.96, 0.032, 16, 72), railMat, [0, 0.05, -0.095]);
      // Crown basket
      addMesh(new THREE.CylinderGeometry(0.42, 0.28, 0.26, 24, 1, true), railMat, [0, 1.18, 0]);
      addMesh(new THREE.TorusGeometry(0.39, 0.03, 12, 28), railMat, [0, 1.31, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addMesh(new THREE.CylinderGeometry(0.028, 0.04, 0.52, 12), railMat, [Math.cos(a) * 0.36, 1.32, Math.sin(a) * 0.36], [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22]);
      }
      // Faceted gem
      addMesh(new THREE.OctahedronGeometry(0.4, 1), gemMat, [0, 1.44, 0]);
      break;
    }
    case 'necklace': {
      // Fine chain loop + bezel teardrop medallion
      addMesh(new THREE.TorusGeometry(1.18, 0.035, 16, 80, Math.PI * 1.45), railMat, [0, 0.72, 0], [0.22, 0, Math.PI * 0.775]);
      addMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 16), railMat, [0, -0.35, 0.24]);
      const halo = addMesh(new THREE.TorusGeometry(0.54, 0.06, 20, 48), railMat, [0, -0.82, 0.24]);
      halo.scale.set(0.84, 1.18, 1);
      const stone = addMesh(new THREE.SphereGeometry(0.47, 32, 24), gemMat, [0, -0.82, 0.28]);
      stone.scale.set(0.82, 1.14, 0.42);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        addMesh(new THREE.SphereGeometry(0.045, 10, 10), railMat, [Math.cos(a) * 0.46, -0.82 + Math.sin(a) * 0.63, 0.3]);
      }
      break;
    }
    case 'earrings': {
      // Matched twin articulated geometric chandelier drop earrings
      [-0.75, 0.75].forEach((offsetX) => {
        addMesh(new THREE.SphereGeometry(0.11, 20, 20), railMat, [offsetX, 1.25, 0]);
        addMesh(new THREE.TorusGeometry(0.28, 0.045, 16, 8), mainMat, [offsetX, 0.78, 0]);
        addMesh(new THREE.TorusGeometry(0.4, 0.042, 16, 8), mainMat, [offsetX, 0.08, 0]);
        const drop = addMesh(new THREE.OctahedronGeometry(0.32, 1), gemMat, [offsetX, -0.58, 0]);
        drop.scale.set(0.75, 1.25, 0.65);
        addMesh(new THREE.TorusGeometry(0.16, 0.025, 12, 20), railMat, [offsetX, -0.25, 0], [Math.PI / 2, 0, 0]);
      });
      break;
    }
    case 'collar': {
      // Swept sculptural torque collar with central inlaid medallion
      const arc = addMesh(new THREE.TorusGeometry(1.38, 0.14, 28, 84, Math.PI * 1.48), mainMat, [0, 0.35, 0], [Math.PI / 2.25, 0, Math.PI * 0.76]);
      arc.scale.set(1.08, 0.96, 1.15);
      addMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 32), railMat, [0, 0.06, 1.32], [Math.PI / 2, 0, 0]);
      addMesh(new THREE.CylinderGeometry(0.26, 0.26, 0.26, 24), gemMat, [0, 0.06, 1.33], [Math.PI / 2, 0, 0]);
      addMesh(new THREE.SphereGeometry(0.19, 20, 20), railMat, [-1.02, 0.56, -0.82]);
      addMesh(new THREE.SphereGeometry(0.19, 20, 20), railMat, [1.02, 0.56, -0.82]);
      break;
    }
    case 'band':
    default: {
      // Multi-plane beveled architectural signet band
      const band = addMesh(new THREE.CylinderGeometry(1.02, 1.02, 0.58, 48, 1, true), mainMat, [0, 0.25, 0], [0.4, 0, 0.15]);
      band.material.side = THREE.DoubleSide;
      addMesh(new THREE.TorusGeometry(1.02, 0.075, 20, 64), railMat, [0, 0.52, -0.11], [Math.PI / 2 + 0.4, 0.15, 0]);
      addMesh(new THREE.TorusGeometry(1.02, 0.075, 20, 64), railMat, [0, -0.02, 0.11], [Math.PI / 2 + 0.4, 0.15, 0]);
      addMesh(new THREE.OctahedronGeometry(0.14, 0), gemMat, [0, 0.25, 1.05]);
      break;
    }
  }

  return {
    group,
    primaryMetals,
    accentRails,
    gemMaterials,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      mainMat.dispose();
      railMat.dispose();
      gemMat.dispose();
    },
  };
}
