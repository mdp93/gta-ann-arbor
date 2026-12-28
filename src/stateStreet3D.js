import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
} from './architecture3D.js';
import { SIDEWALK_HEIGHT } from './worldData.js';

const BUFF_ART_DECO = getMasonryMaterial('#dfd5c2', '#bfb39c', { style: 'brick', repeatX: 3, repeatY: 3 });
const THEATER_BUFF_BRICK = getMasonryMaterial('#b9a07e', '#8c7456', { style: 'brick', repeatX: 4, repeatY: 4 });
const TERRA_CREAM = new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.56, metalness: 0.06 });
const STATE_MAROON = getMasonryMaterial('#7a1c24', '#4d0f15', { style: 'terracotta', repeatX: 2, repeatY: 3 });
const STATE_RED_BRICK = getMasonryMaterial('#7d2f24', '#521c15', { style: 'brick', repeatX: 3, repeatY: 3 });
const DARK_PUB_BRICK = getMasonryMaterial('#593126', '#381c15', { style: 'brick', repeatX: 3, repeatY: 3 });
const LITERATI_CREAM = getMasonryMaterial('#ebe6da', '#cbc3b2', { style: 'brick', repeatX: 2, repeatY: 3 });
const KELSEY_FIELDSTONE = getMasonryMaterial('#7b5748', '#4a3228', { style: 'limestone', repeatX: 3, repeatY: 2 });
const KELSEY_SANDSTONE = getMasonryMaterial('#8f392b', '#5c2117', { style: 'limestone', repeatX: 2, repeatY: 2 });

function addSignRig(parent, makeSign, text, {
  x = 0, y = 5.2, z = 0, rotY = 0, w = 13, h = 2.3, bg = '#00274c', fg = '#ffcb05', subText = '',
} = {}) {
  if (!makeSign) return;
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, h + 0.32, 0.28), ARCH_MATS.graniteDark);
  const tex = makeSign(text, { bg, fg, border: fg, fontSize: 40, subText });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  front.position.z = 0.16;
  rig.add(back, front);
  parent.add(rig);
}

// Procedural colorful street-art canvas for Ann Arbor's famous Graffiti Alley off E Liberty & Maynard!
function createGraffitiMuralMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(0, 0, 512, 256);

  const colors = ['#ffcb05', '#ec4899', '#06b6d4', '#22c55e', '#f97316', '#a855f7', '#38bdf8'];
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    const cx = (i * 67) % 512;
    const cy = 35 + ((i * 53) % 185);
    const r = 18 + (i % 5) * 11;
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bold geometric mural chevrons & Ann Arbor "A2 ART" motif
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  for (let x = 20; x < 500; x += 95) {
    ctx.strokeRect(x, 42, 74, 170);
  }
  ctx.fillStyle = '#ffcb05';
  ctx.font = '900 54px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A2  GRAFFITI  ALLEY', 256, 146);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
}

// High-resolution backlit changeable-letter marquee reader board + golden bulb border for Michigan Theater!
function createTheaterMarqueeBoardTexture(lines, isFront = true) {
  const W = isFront ? 1024 : 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Bronze/gold outer cabinet trim
  ctx.fillStyle = '#5c3a16';
  ctx.fillRect(0, 0, W, H);

  // Top & bottom warm golden incandescent bulb chase tracks
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(6, 6, W - 12, 22);
  ctx.fillRect(6, H - 28, W - 12, 22);

  const bulbStep = 22;
  for (let bx = 18; bx < W - 14; bx += bulbStep) {
    for (const by of [17, H - 17]) {
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Deep charcoal-black changeable-letter reader board face
  ctx.fillStyle = '#0c1017';
  ctx.fillRect(14, 32, W - 28, H - 64);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 32, W - 28, H - 64);

  // Subtle horizontal plastic letter-track rails
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  for (let ry = 54; ry < H - 40; ry += 22) {
    ctx.beginPath();
    ctx.moveTo(18, ry);
    ctx.lineTo(W - 18, ry);
    ctx.stroke();
  }

  // Crisp glowing ivory-white cinema marquee lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fffdf5';
  const fontSize = isFront ? 42 : 34;
  ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
  for (let i = 0; i < lines.length; i++) {
    const ly = 68 + i * 60;
    ctx.fillText(lines[i], W / 2, ly);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// High-resolution vertical royal-blue & white neon "M I C H I G A N" blade sign with golden bulb filigree border!
function createMichiganNeonBladeTexture() {
  const W = 256;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Ornate bronze-gold outer frame
  ctx.fillStyle = '#6b4218';
  ctx.fillRect(0, 0, W, H);

  // Golden bulb chase channel
  ctx.fillStyle = '#d97706';
  ctx.fillRect(10, 10, W - 20, H - 20);

  // Deep royal-blue porcelain-enamel neon channel
  const grad = ctx.createLinearGradient(32, 0, W - 32, 0);
  grad.addColorStop(0, '#0a2364');
  grad.addColorStop(0.5, '#153fa0');
  grad.addColorStop(1, '#0a2364');
  ctx.fillStyle = grad;
  ctx.fillRect(32, 34, W - 64, H - 68);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 5;
  ctx.strokeRect(32, 34, W - 64, H - 68);

  // Perimeter warm incandescent chase bulbs along vertical rails & top/bottom caps
  for (let by = 22; by <= H - 22; by += 26) {
    for (const bx of [21, W - 21]) {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let bx = 44; bx <= W - 44; bx += 26) {
    for (const by of [21, H - 21]) {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Stacked glowing white/ice-blue neon letters: M I C H I G A N
  const letters = ['M', 'I', 'C', 'H', 'I', 'G', 'A', 'N'];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 102px Impact, "Arial Black", sans-serif';
  for (let i = 0; i < letters.length; i++) {
    const ly = 104 + i * 116;
    // Soft electric ice-blue neon tube halo
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.strokeText(letters[i], W / 2, ly);
    // Bright white neon core
    ctx.fillStyle = '#ffffff';
    ctx.fillText(letters[i], W / 2, ly);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Procedural 1928 polychrome blue-emerald-gold glazed terra-cotta diamond tile frieze for Michigan Theater's wings!
function createPolychromeTileFriezeMaterial() {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Cream terra-cotta mortar grout background
  ctx.fillStyle = '#ddd3bc';
  ctx.fillRect(0, 0, W, H);

  const step = 64;
  const colors = ['#2563eb', '#1d4ed8', '#2f855a', '#3b82f6', '#2c7a52'];
  for (let row = -1; row <= 5; row++) {
    for (let col = -1; col <= 9; col++) {
      const cx = col * step + (row % 2 === 0 ? 0 : step * 0.5);
      const cy = row * (step * 0.5);
      const half = step * 0.44;
      const color = colors[Math.abs(row * 3 + col) % colors.length];

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - half, cy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#efe7d2';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Inner gold/cream glazed accent diamond
      const inner = half * 0.42;
      ctx.fillStyle = (row + col) % 2 === 0 ? '#d97706' : '#60a5fa';
      ctx.beginPath();
      ctx.moveTo(cx, cy - inner);
      ctx.lineTo(cx + inner, cy);
      ctx.lineTo(cx, cy + inner);
      ctx.lineTo(cx - inner, cy);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.24,
    metalness: 0.16,
  });
}

// Procedural backlit vintage cinema movie poster canvas for Michigan Theater's bronze poster cases!
function createTheaterPosterMaterial(title, subtitle, { bg = '#1e1b4b', accent = '#f59e0b', fg = '#fef3c7' } = {}) {
  const W = 256;
  const H = 384;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Art-Deco double border & spotlight sunbeams
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  // Stylized cinema spotlight / film reel emblem
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(W / 2, 146, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(W / 2, 146, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(W / 2, 146, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = '900 28px Impact, "Arial Black", sans-serif';
  ctx.fillText(title, W / 2, 256);
  ctx.fillStyle = accent;
  ctx.font = '700 18px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(subtitle, W / 2, 304);

  // Lower crimson ticket-schedule card strip (classic Michigan Theater poster case bottom!)
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(28, 328, W - 56, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('NOW SHOWING • 7:00 & 9:30 PM', W / 2, 343);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0xfff3d6,
    emissiveIntensity: 0.72,
    roughness: 0.22,
  });
}

// 0. THE MICHIGAN THEATER (603 E Liberty St — Native 3D 1928 Maurice Finkel Romanesque/Moorish Movie Palace,
//    Polychrome Terra-Cotta Diamond Friezes, Twin Blue Moorish Domes, Recessed Ticket Booth/Lobby,
//    Lit 3-Sided Marquee & Towering Glowing Neon "MICHIGAN" Blade Sign!)
export function buildMichiganTheater3D(makeSign, animatedList) {
  const g = new THREE.Group();

  const moorishBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.28, metalness: 0.22 });
  const terracottaMedallionMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.48, metalness: 0.12 });
  const marqueeBronzeMat = new THREE.MeshStandardMaterial({ color: 0x5c3c1e, roughness: 0.34, metalness: 0.68 });
  const blackAwningMat = new THREE.MeshStandardMaterial({ color: 0x151921, roughness: 0.58, metalness: 0.18 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.88 });
  const tileFriezeMat = createPolychromeTileFriezeMaterial();

  const upperWindowGlowMat = new THREE.MeshStandardMaterial({
    color: 0x162b40,
    emissive: 0xf7c978,
    emissiveIntensity: 0.24,
    roughness: 0.12,
    metalness: 0.52,
  });

  // 1. Rear & Mid Auditorium Hall + Stage Fly-Loft Penthouse (z = -14 .. +9.8, w = 31.6, h = 19.4)
  const auditoriumHall = build3DArchitecturalWing({
    w: 31.6, d: 23.2, h: 18.8,
    wallMat: THEATER_BUFF_BRICK,
    trimMat: TERRA_CREAM,
    glassMat: upperWindowGlowMat,
    baysX: 6, baysZ: 5, stories: 3,
    groundHeight: 4.8,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  auditoriumHall.position.z = -2.2;
  g.add(auditoriumHall);

  // Raised Acoustic Stage Fly-Tower Penthouse at Rear (-Z) of Auditorium
  const flyLoft = new THREE.Mesh(new THREE.BoxGeometry(17.5, 4.2, 9.6), THEATER_BUFF_BRICK);
  flyLoft.position.set(0, 21.0, -7.8);
  flyLoft.castShadow = true;
  const flyCap = new THREE.Mesh(new THREE.BoxGeometry(18.1, 0.45, 10.2), TERRA_CREAM);
  flyCap.position.set(0, 23.25, -7.8);
  g.add(flyLoft, flyCap);

  // West Side Alley (-X, facing Night Heist vault reel spot!) Recessed Steel Stage Door & Warm Cage Lamp
  const stageDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 2.8), ARCH_MATS.graniteDark);
  stageDoorFrame.position.set(-15.85, 1.8, -1.5);
  const stageDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.9, 2.1), ARCH_MATS.darkIron);
  stageDoorLeaf.position.set(-15.82, 1.55, -1.5);
  const alleyLamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), ARCH_MATS.warmWindowGlass);
  alleyLamp.position.set(-16.1, 3.75, -1.5);
  g.add(stageDoorFrame, stageDoorLeaf, alleyLamp);

  // 2. Liberty Street Front Elevation (+Z = +14.0): Native 3D Flanking Polychrome Terra-Cotta Romanesque Wings & Retail Storefronts!
  for (const sideX of [-1, 1]) {
    const wx = sideX * 11.65; // spans x = ±7.3 .. ±16.0 (width = 8.7m each)

    // Upper Romanesque Wing Backing Block (y = 4.8..16.4, z = 9.4..13.95)
    const wingUpper = new THREE.Mesh(new THREE.BoxGeometry(8.6, 11.6, 4.5), THEATER_BUFF_BRICK);
    wingUpper.position.set(wx, 10.6, 11.65);
    wingUpper.castShadow = true;
    wingUpper.receiveShadow = true;
    g.add(wingUpper);

    // Native 3D Polychrome Blue-Emerald-Gold Glazed Terra-Cotta Diamond Tile Frieze Band (y = 12.6..15.9)
    const tileFrieze = new THREE.Mesh(new THREE.BoxGeometry(7.9, 3.2, 0.22), tileFriezeMat);
    tileFrieze.position.set(wx, 14.3, 13.86);
    g.add(tileFrieze);

    // Deep Recessed 4-Bay Romanesque Arcade Glass Core + Sill Ledge + 5 Fluted Corinthian Columns + 4 Terra-Cotta Arches & Roundels!
    const wingArcadeGlass = new THREE.Mesh(new THREE.BoxGeometry(7.35, 4.9, 0.24), upperWindowGlowMat);
    wingArcadeGlass.position.set(wx, 9.7, 13.78);
    const wingSill = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.34, 0.56), TERRA_CREAM);
    wingSill.position.set(wx, 7.12, 13.98);
    g.add(wingArcadeGlass, wingSill);

    for (const relX of [-2.46, -0.82, 0.82, 2.46]) {
      const miniArch = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.14, 8, 16, Math.PI),
        TERRA_CREAM
      );
      miniArch.position.set(wx + relX, 11.85, 13.98);

      const roundel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), terracottaMedallionMat);
      roundel.rotation.x = Math.PI / 2;
      roundel.position.set(wx + relX, 12.12, 13.92);

      // Horizontal dark-iron window transom bar
      const transom = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.12), ARCH_MATS.darkIron);
      transom.position.set(wx + relX, 8.65, 13.92);

      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.44), TERRA_CREAM);
      corbel.position.set(wx + relX, 6.72, 14.02);
      g.add(miniArch, roundel, transom, corbel);
    }

    // 5 Fluted 3D Cream Terra-Cotta Columns separating the 4 Romanesque Arched Windows
    for (const colRelX of [-3.28, -1.64, 0, 1.64, 3.28]) {
      const cShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 4.5, 10), TERRA_CREAM);
      cShaft.position.set(wx + colRelX, 9.55, 13.98);
      const cCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.42), TERRA_CREAM);
      cCap.position.set(wx + colRelX, 11.78, 13.98);
      g.add(cShaft, cCap);
    }

    // 3D Cream Terra-Cotta Dentil Cornice & Parapet Coping at y = 16.4
    const wingCornice = new THREE.Mesh(new THREE.BoxGeometry(8.85, 0.58, 0.72), TERRA_CREAM);
    wingCornice.position.set(wx, 16.45, 13.92);
    g.add(wingCornice);

    // Ground-Floor Boutique Storefronts flanking the Theater Entrance (y = 0..4.8, z = 10.2..13.9)
    const shopKnee = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.85, 3.6), ARCH_MATS.limestone);
    shopKnee.position.set(wx, 0.425, 12.0);
    const shopGlass = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.3, 3.3), ARCH_MATS.warmWindowGlass);
    shopGlass.position.set(wx, 2.45, 11.95);
    const shopCanopy = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.92, 1.35), blackAwningMat);
    shopCanopy.position.set(wx, 4.45, 14.35);
    shopCanopy.castShadow = true;
    g.add(shopKnee, shopGlass, shopCanopy);

    // Storefront Vertical Mullions
    for (const mx of [-2.4, 0, 2.4]) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.3, 0.16), ARCH_MATS.darkIron);
      mul.position.set(wx + mx, 2.45, 13.62);
      g.add(mul);
    }

    addSignRig(
      g,
      makeSign,
      sideX < 0 ? 'JOHN LEIDY  •  LIBERTY GIFTS' : 'LIBERTY ESPRESSO  •  BISTRO',
      {
        x: wx,
        y: 4.45,
        z: 14.9,
        rotY: 0,
        w: 7.7,
        h: 0.74,
        bg: '#111827',
        fg: sideX < 0 ? '#f8fafc' : '#fde047',
      }
    );
  }

  // 3. Central Romanesque Temple Pavilion: Native 3D Twin Banded Turret Piers, Twin Blue Moorish Domes, Triple Terra-Cotta Arches & Rosette Pediment!
  const centerUpperWall = new THREE.Mesh(new THREE.BoxGeometry(12.4, 13.6, 4.55), THEATER_BUFF_BRICK);
  centerUpperWall.position.set(0, 11.4, 11.68);
  centerUpperWall.castShadow = true;
  centerUpperWall.receiveShadow = true;
  g.add(centerUpperWall);

  // Projecting Cream Terra-Cotta Sill Ledge below the Central Triple Romanesque Windows
  const centerSill = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.42, 0.65), TERRA_CREAM);
  centerSill.position.set(0, 8.55, 14.04);
  g.add(centerSill);

  // 3 Sculpted 3D Cream Terra-Cotta Semicircular Romanesque Arches + Recessed Multi-Pane Glass + 4 Corinthian Columns + 3 Floral Roundels!
  for (const ax of [-3.35, 0, 3.35]) {
    // Deep recessed reflective & warm-lit upper auditorium window pane
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(2.75, 5.4, 0.24), upperWindowGlowMat);
    winPane.position.set(ax, 11.55, 13.86);
    // Arch tympanum recessed cream backing
    const tympanum = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.42, 0.22, 16, 1, false, 0, Math.PI),
      TERRA_CREAM
    );
    tympanum.rotation.z = Math.PI / 2;
    tympanum.rotation.y = Math.PI / 2;
    tympanum.position.set(ax, 14.32, 13.86);

    // 3D Dark-Iron Window Muntin Grid Bars
    const vMuntin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 5.2, 0.12), ARCH_MATS.darkIron);
    vMuntin.position.set(ax, 11.55, 13.98);
    const hMuntin1 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.09, 0.12), ARCH_MATS.darkIron);
    hMuntin1.position.set(ax, 10.6, 13.98);
    const hMuntin2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.09, 0.12), ARCH_MATS.darkIron);
    hMuntin2.position.set(ax, 12.6, 13.98);

    const outerArch = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.24, 10, 20, Math.PI),
      TERRA_CREAM
    );
    outerArch.position.set(ax, 14.35, 14.08);
    const innerArch = new THREE.Mesh(
      new THREE.TorusGeometry(1.34, 0.12, 8, 18, Math.PI),
      TERRA_CREAM
    );
    innerArch.position.set(ax, 14.35, 13.98);

    // Polychrome Terra-Cotta Floral Roundel inside each Arch Tympanum
    const roundel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 14), terracottaMedallionMat);
    roundel.rotation.x = Math.PI / 2;
    roundel.position.set(ax, 14.85, 13.96);
    const roundelCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 12), moorishBlueMat);
    roundelCenter.rotation.x = Math.PI / 2;
    roundelCenter.position.set(ax, 14.85, 13.98);

    g.add(winPane, tympanum, vMuntin, hMuntin1, hMuntin2, outerArch, innerArch, roundel, roundelCenter);
  }

  for (const cx of [-4.98, -1.68, 1.68, 4.98]) {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, 0.68), TERRA_CREAM);
    colBase.position.set(cx, 8.85, 14.08);
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 4.85, 12), TERRA_CREAM);
    colShaft.position.set(cx, 11.45, 14.08);
    colShaft.castShadow = true;
    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.58, 0.74), TERRA_CREAM);
    capital.position.set(cx, 14.08, 14.08);
    g.add(colBase, colShaft, capital);
  }

  // 3D Triangular Buff-Brick Gable Pediment + Stepped Cream Terra-Cotta Raking Cornice + Central Polychrome Rosette Cross!
  const gableBrick = createPitchedRoofMesh(11.4, 3.8, 3.1, THEATER_BUFF_BRICK, false);
  gableBrick.position.set(0, 18.1, 12.05);
  const gableCornice = createPitchedRoofMesh(12.0, 0.75, 3.38, TERRA_CREAM, false);
  gableCornice.position.set(0, 18.15, 13.95);
  g.add(gableBrick, gableCornice);

  // Carved Gable Tympanum Rosette Medallion & Cross Arms
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.75, 0.22), TERRA_CREAM);
  crossV.position.set(0, 19.35, 14.05);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 0.22), TERRA_CREAM);
  crossH.position.set(0, 19.35, 14.05);
  const rosetteOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.26, 16), terracottaMedallionMat);
  rosetteOuter.rotation.x = Math.PI / 2;
  rosetteOuter.position.set(0, 19.35, 14.08);
  const rosetteInner = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 14), moorishBlueMat);
  rosetteInner.rotation.x = Math.PI / 2;
  rosetteInner.position.set(0, 19.35, 14.1);
  g.add(crossV, crossH, rosetteOuter, rosetteInner);

  // Twin Projecting Buff-Brick & Banded-Stone Turret Piers + Octagonal White-and-Blue Moorish Rooftop Cupola Domes!
  for (const tx of [-6.55, 6.55]) {
    const turretPier = new THREE.Mesh(new THREE.BoxGeometry(2.15, 20.6, 1.85), THEATER_BUFF_BRICK);
    turretPier.position.set(tx, 10.3, 13.65);
    turretPier.castShadow = true;
    g.add(turretPier);

    // Cream Terra-Cotta Horizontal Stone Bands on the Turret Piers
    for (const by of [8.2, 13.4, 17.6, 19.8]) {
      const stoneBand = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.52, 1.96), TERRA_CREAM);
      stoneBand.position.set(tx, by, 13.65);
      g.add(stoneBand);
    }

    // Recessed Vertical Blind-Arch Niche in each Turret Pier
    const niche = new THREE.Mesh(new THREE.BoxGeometry(0.75, 10.2, 0.25), ARCH_MATS.graniteDark);
    niche.position.set(tx, 13.5, 14.5);
    g.add(niche);

    // Octagonal Moorish Cupola Drum, Blue Tile Panels & White Ribbed Dome (y = 20.6..24.1m)
    const cupolaBase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.55, 2.35), TERRA_CREAM);
    cupolaBase.position.set(tx, 20.85, 13.45);
    const blueDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.12, 1.35, 8), moorishBlueMat);
    blueDrum.position.set(tx, 21.8, 13.45);
    const whiteCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.24, 8), ARCH_MATS.precastWhite);
    whiteCollar.position.set(tx, 22.55, 13.45);
    const cupolaDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.08, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      ARCH_MATS.precastWhite
    );
    cupolaDome.position.set(tx, 22.62, 13.45);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), ARCH_MATS.brassGold);
    finial.position.set(tx, 23.95, 13.45);
    g.add(cupolaBase, blueDrum, whiteCollar, cupolaDome, finial);
  }

  // 4. Native 3D Deep Recessed Outer Lobby Vestibule, Hexagonal Island Ticket Booth, Mahogany Lobby Doors & 6 Illuminated Poster Cases!
  const vestibuleCarpet = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.08, 4.1), carpetMat);
  vestibuleCarpet.position.set(0, 0.18, 12.15);
  vestibuleCarpet.receiveShadow = true;
  g.add(vestibuleCarpet);

  // Procedural Vintage Art-Deco Cinema Posters inside the 3D Bronze Illuminated Poster Cases
  const posterMatA = createTheaterPosterMaterial('BIG HOUSE BLUES', 'ANN ARBOR PREMIERE', {
    bg: '#172554', accent: '#fbbf24', fg: '#fef3c7',
  });
  const posterMatB = createTheaterPosterMaterial('BARTON ORGAN', '1928 SILENT FILM GALA', {
    bg: '#450a0a', accent: '#f59e0b', fg: '#fde68a',
  });
  const posterMatC = createTheaterPosterMaterial('A2 FILM FEST', 'MIDNIGHT SCREENINGS', {
    bg: '#064e3b', accent: '#38bdf8', fg: '#f8fafc',
  });
  const posterMats = [posterMatA, posterMatB, posterMatC];

  const addPosterCase = (px, py, pz, rotY, pMat) => {
    const boxGroup = new THREE.Group();
    boxGroup.position.set(px, py, pz);
    boxGroup.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.98, 0.16), marqueeBronzeMat);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 0.22), TERRA_CREAM);
    cornice.position.y = 1.04;
    const posterFace = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.74), pMat);
    posterFace.position.z = 0.09;
    boxGroup.add(frame, cornice, posterFace);
    g.add(boxGroup);
  };

  for (const sx of [-1, 1]) {
    const frontPier = new THREE.Mesh(new THREE.BoxGeometry(1.55, 4.6, 0.95), ARCH_MATS.limestoneLight);
    frontPier.position.set(sx * 5.35, 2.3, 13.75);
    frontPier.castShadow = true;
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 3.6), ARCH_MATS.limestone);
    sideWall.position.set(sx * 5.05, 2.3, 11.95);
    g.add(frontPier, sideWall);

    // Street-Facing Illuminated Movie Poster Case on Each Front Pier
    addPosterCase(sx * 5.35, 2.15, 14.26, 0, sx < 0 ? posterMatA : posterMatB);
    // Two Vestibule Side-Wall Illuminated Poster Cases per Side
    addPosterCase(sx * 4.78, 2.15, 12.95, -sx * (Math.PI / 2), posterMatC);
    addPosterCase(sx * 4.78, 2.15, 11.45, -sx * (Math.PI / 2), sx < 0 ? posterMatB : posterMatA);
  }

  // Native 3D Recessed Back Foyer Wall (z = 10.25): Warm Interior Lobby Glow + Mahogany Wainscoting + 4 Double Doors & Transoms!
  const lobbyInteriorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd599,
    emissive: 0xffa938,
    emissiveIntensity: 0.72,
    roughness: 0.22,
  });
  const lobbyBackGlow = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.9, 0.22), lobbyInteriorGlowMat);
  lobbyBackGlow.position.set(0, 2.25, 10.22);
  const lobbyWainscot = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.85, 0.34), ARCH_MATS.mahoganyWood);
  lobbyWainscot.position.set(0, 0.6, 10.28);
  const lobbyTransomBeam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.26, 0.36), ARCH_MATS.mahoganyWood);
  lobbyTransomBeam.position.set(0, 3.05, 10.34);
  g.add(lobbyBackGlow, lobbyWainscot, lobbyTransomBeam);

  // 3D Mahogany Door Frames, Brass Push-Bars & Illuminated Transom Mullions flanking the Island Ticket Booth
  for (const dx of [-3.4, -2.15, 2.15, 3.4]) {
    const stileL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.85, 0.22), ARCH_MATS.mahoganyWood);
    stileL.position.set(dx - 0.54, 2.15, 10.38);
    const stileR = stileL.clone();
    stileR.position.x = dx + 0.54;
    const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.75, 0.2), ARCH_MATS.mahoganyWood);
    centerBar.position.set(dx, 1.6, 10.38);
    const pushBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.24), ARCH_MATS.brassGold);
    pushBar.position.set(dx, 1.32, 10.42);
    g.add(stileL, stileR, centerBar, pushBar);
  }

  // Crimson "1928 • MICHIGAN THEATER • LIVE STAGE" Overhead Vestibule Transom Banner
  if (makeSign) {
    const bannerTex = makeSign('1928  •  MICHIGAN THEATER  •  BARTON ORGAN', {
      bg: '#7f1d1d', fg: '#fde68a', border: '#d97706', fontSize: 34,
    });
    const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 0.65), new THREE.MeshBasicMaterial({ map: bannerTex }));
    bannerMesh.position.set(0, 4.08, 13.45);
    g.add(bannerMesh);
  }

  // 3D Octagonal Art-Deco Island Ticket Booth centered in the Recessed Vestibule (x = 0, z = 12.65)!
  const booth = new THREE.Group();
  booth.position.set(0, 0.22, 12.65);
  const marbleBase = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.14, 0.96, 8), ARCH_MATS.graniteDark);
  marbleBase.position.y = 0.48;
  const brassDealTray = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.08, 8), ARCH_MATS.brassGold);
  brassDealTray.position.y = 0.99;
  const boothInnerGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 1.36, 8), ARCH_MATS.warmWindowGlass);
  boothInnerGlow.position.y = 1.72;
  const boothGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 1.42, 8), ARCH_MATS.skylightGlass);
  boothGlass.position.y = 1.74;
  booth.add(marbleBase, brassDealTray, boothInnerGlow, boothGlass);

  // 8 Mahogany Corner Mullion Posts + Brass Speaking Grille + Stepped Art-Deco Pagoda Cap
  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.46, 0.14), ARCH_MATS.mahoganyWood);
    post.position.set(Math.cos(ang) * 1.02, 1.74, Math.sin(ang) * 1.02);
    post.rotation.y = -ang;
    booth.add(post);
  }
  const speakGrille = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), ARCH_MATS.brassGold);
  speakGrille.rotation.x = Math.PI / 2;
  speakGrille.position.set(0, 1.65, 1.04);
  const boothCap1 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.14, 0.34, 8), ARCH_MATS.mahoganyWood);
  boothCap1.position.y = 2.62;
  const boothCap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.12, 0.28, 8), marqueeBronzeMat);
  boothCap2.position.y = 2.92;
  booth.add(speakGrille, boothCap1, boothCap2);
  g.add(booth);

  // 5. Lit 3-Sided Trapezoidal Vintage Marquee Canopy + Glowing Bulb Soffit + Scrolled "MICHIGAN" Neon Crest!
  const marqueeGroup = new THREE.Group();
  g.add(marqueeGroup);

  // Trapezoidal Bronze Marquee Roof & Soffit Deck (z = 14.0 .. 18.45, y = 4.48 .. 7.18)
  const marqueeCore = new THREE.Mesh(new THREE.BoxGeometry(11.0, 2.55, 4.4), marqueeBronzeMat);
  marqueeCore.position.set(0, 5.82, 16.2);
  marqueeCore.castShadow = true;
  marqueeGroup.add(marqueeCore);

  // Warm Glowing Incandescent Bulb Soffit Ceiling under the Marquee (y = 4.50)
  const soffitGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffb732,
    emissiveIntensity: 0.95,
    roughness: 0.22,
  });
  const soffitPanel = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 4.1), soffitGlowMat);
  soffitPanel.rotation.x = Math.PI / 2;
  soffitPanel.position.set(0, 4.52, 16.2);
  marqueeGroup.add(soffitPanel);

  // Grid of 3D Glowing Vintage Soffit Chaser Bulbs
  const bulbEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffc83d,
    emissiveIntensity: 1.25,
    roughness: 0.15,
  });
  for (let bx = -4.6; bx <= 4.6; bx += 1.15) {
    for (const bz of [14.5, 15.6, 16.8, 17.9]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), bulbEmissiveMat);
      bulb.position.set(bx, 4.48, bz);
      marqueeGroup.add(bulb);
    }
  }

  // Front Wide Emissive Reader Board + Two Angled Trapezoidal Side Reader Boards!
  const frontBoardTex = createTheaterMarqueeBoardTexture([
    'MIDNIGHT MOVIES  •  ART HOUSE',
    'THE BIG HOUSE BLUES  7:00 & 9:30',
    '1928 BARTON PIPE ORGAN LIVE',
  ], true);
  const sideBoardTexL = createTheaterMarqueeBoardTexture([
    'ANN ARBOR FILM FEST',
    'CLASSIC CINEMA',
    'TICKETS AT BOX OFFICE',
  ], false);
  const sideBoardTexR = createTheaterMarqueeBoardTexture([
    'HISTORIC 1928 PALACE',
    'LIVE CONCERTS',
    'LATE NIGHT SCREENINGS',
  ], false);

  const frontReaderMat = new THREE.MeshStandardMaterial({
    map: frontBoardTex,
    emissiveMap: frontBoardTex,
    emissive: 0xfff5d6,
    emissiveIntensity: 0.92,
    roughness: 0.24,
  });
  const sideReaderMatL = new THREE.MeshStandardMaterial({
    map: sideBoardTexL,
    emissiveMap: sideBoardTexL,
    emissive: 0xfff5d6,
    emissiveIntensity: 0.88,
    roughness: 0.24,
  });
  const sideReaderMatR = new THREE.MeshStandardMaterial({
    map: sideBoardTexR,
    emissiveMap: sideBoardTexR,
    emissive: 0xfff5d6,
    emissiveIntensity: 0.88,
    roughness: 0.24,
  });

  const frontReader = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.42), frontReaderMat);
  frontReader.position.set(0, 5.82, 18.43);
  marqueeGroup.add(frontReader);

  for (const sx of [-1, 1]) {
    // Angled trapezoidal side wing cabinet
    const sideCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.52, 4.55), marqueeBronzeMat);
    sideCabinet.position.set(sx * 5.72, 5.82, 16.2);
    sideCabinet.rotation.y = -sx * 0.14;
    const sideReader = new THREE.Mesh(
      new THREE.PlaneGeometry(4.42, 2.38),
      sx < 0 ? sideReaderMatL : sideReaderMatR
    );
    sideReader.position.set(sx * 5.96, 5.82, 16.2);
    sideReader.rotation.y = sx * (Math.PI / 2) - sx * 0.14;
    marqueeGroup.add(sideCabinet, sideReader);
  }

  // Ornate Scrolled Golden Filigree Crest + Glowing Neon "MICHIGAN" Header + Circular "M" Medallion above Marquee Front!
  const neonHeaderMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xbae6fd,
    emissiveIntensity: 1.15,
    roughness: 0.18,
  });
  const crestBack = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.05, 0.42), marqueeBronzeMat);
  crestBack.position.set(0, 7.58, 18.2);
  const crestRim = new THREE.Mesh(new THREE.BoxGeometry(7.85, 0.14, 0.48), bulbEmissiveMat);
  crestRim.position.set(0, 8.12, 18.22);
  const crestMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.46, 16), marqueeBronzeMat);
  crestMedallion.rotation.x = Math.PI / 2;
  crestMedallion.position.set(0, 8.42, 18.2);
  const crestMedallionGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 14), neonHeaderMat);
  crestMedallionGlow.rotation.x = Math.PI / 2;
  crestMedallionGlow.position.set(0, 8.42, 18.22);
  marqueeGroup.add(crestBack, crestRim, crestMedallion, crestMedallionGlow);

  let headerSignMat = null;
  if (makeSign) {
    const headerTex = makeSign('M I C H I G A N', {
      bg: '#0d2e7a', fg: '#ffffff', border: '#fbbf24', width: 512, height: 96, fontSize: 52,
    });
    headerSignMat = new THREE.MeshStandardMaterial({
      map: headerTex,
      emissiveMap: headerTex,
      emissive: 0xe0f2fe,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    const headerMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.35, 0.88), headerSignMat);
    headerMesh.position.set(0, 7.58, 18.43);
    marqueeGroup.add(headerMesh);
  }

  // 6. Iconic Towering Vertical Glowing Neon "M I C H I G A N" Blade Sign (x = -6.55, y = 7.8..22.8, z = 16.4)!
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(-6.55, 15.1, 16.35);
  g.add(bladeGroup);

  // 3 Heavy Dark-Iron Horizontal Structural Mounting Brackets anchoring Blade Sign to the West Turret Pier
  for (const by of [-4.6, 0, 4.6]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 2.2), ARCH_MATS.darkIron);
    bracket.position.set(0, by, -1.65);
    bladeGroup.add(bracket);
  }

  // Sculpted Bronze-Gold Vertical Blade Cabinet + Ornate Domed Baroque Bulb Crown & Bottom Pendant!
  const bladeCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.08, 13.6, 3.15), marqueeBronzeMat);
  bladeCabinet.castShadow = true;
  const bladeTopCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.56, 1.15, 12), marqueeBronzeMat);
  bladeTopCrown.rotation.z = Math.PI / 2;
  bladeTopCrown.position.y = 7.15;
  const bladeTopJewel = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), bulbEmissiveMat);
  bladeTopJewel.scale.set(0.75, 1.1, 1.35);
  bladeTopJewel.position.y = 7.75;
  const bladeBottomScroll = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.05, 10), marqueeBronzeMat);
  bladeBottomScroll.rotation.z = Math.PI / 2;
  bladeBottomScroll.position.y = -7.05;
  bladeGroup.add(bladeCabinet, bladeTopCrown, bladeTopJewel, bladeBottomScroll);

  // Vertical Glowing Chaser-Bulb Rails on Front (+Z) & Rear (-Z) Edges of the Blade Sign
  for (const rz of [-1.58, 1.58]) {
    const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.86, 13.2, 0.12), bulbEmissiveMat);
    edgeStrip.position.set(0, 0, rz);
    bladeGroup.add(edgeStrip);
  }

  // Dual-Sided Royal-Blue & Electric-White Emissive Neon "M I C H I G A N" Faces + Raised 3D Neon Letter Relief!
  const bladeTex = createMichiganNeonBladeTexture();
  const bladeNeonMat = new THREE.MeshStandardMaterial({
    map: bladeTex,
    emissiveMap: bladeTex,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.18,
    roughness: 0.18,
    metalness: 0.15,
  });

  for (const sx of [-1, 1]) {
    const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.02, 13.35), bladeNeonMat);
    faceMesh.position.set(sx * 0.56, 0, 0);
    faceMesh.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    bladeGroup.add(faceMesh);

    // Subtle 3D Raised White Neon Tube Bars at each of the 8 vertical letter positions for crisp oblique parallax!
    for (let li = 0; li < 8; li++) {
      const ly = 5.45 - li * 1.56;
      const letterRelief = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 1.15), neonHeaderMat);
      letterRelief.position.set(sx * 0.58, ly, 0);
      letterRelief.visible = false; // Subtle optional silhouette; canvas letters stay ultra-sharp!
      bladeGroup.add(letterRelief);
    }
  }

  // 7. Twilight & Night Dynamic Illumination (Distance/Night-Culled Warm Marquee Pool + Emissive Bloom Blade Sign!)
  const marqueeWarmLight = new THREE.PointLight(0xffb347, 0, 24, 1.7);
  marqueeWarmLight.position.set(0, 4.15, 16.2);
  marqueeWarmLight.visible = false;
  g.add(marqueeWarmLight);

  if (animatedList) {
    animatedList.push({
      update(t, dt, nightFactor = 0.25, focusX = 0, focusZ = 0, quality = 'medium') {
        // Gentle vintage cinema chaser-bulb shimmer
        const shimmer = 0.94 + Math.sin(t * 7.5) * 0.06;
        const nf = Math.max(0, Math.min(1, nightFactor));

        // Only evaluate marquee PointLight at twilight/night when nearby and not on Low quality!
        const distSq = (focusX - (-56)) * (focusX - (-56)) + (focusZ - (-64)) * (focusZ - (-64));
        const lightActive = nf >= 0.25 && quality !== 'low' && distSq < 95 * 95;
        marqueeWarmLight.visible = lightActive;
        if (lightActive) {
          marqueeWarmLight.intensity = (0.38 + nf * 2.35) * shimmer;
        }

        bladeNeonMat.emissiveIntensity = 0.78 + nf * 1.25;
        neonHeaderMat.emissiveIntensity = 0.78 + nf * 1.25;
        bulbEmissiveMat.emissiveIntensity = (0.85 + nf * 1.25) * shimmer;
        soffitGlowMat.emissiveIntensity = (0.65 + nf * 1.05) * shimmer;

        const readerGlow = 0.62 + nf * 0.88;
        frontReaderMat.emissiveIntensity = readerGlow;
        sideReaderMatL.emissiveIntensity = readerGlow;
        sideReaderMatR.emissiveIntensity = readerGlow;

        lobbyInteriorGlowMat.emissiveIntensity = 0.45 + nf * 0.92;
        upperWindowGlowMat.emissiveIntensity = 0.14 + nf * 0.56;
        if (headerSignMat) headerSignMat.emissiveIntensity = 0.72 + nf * 1.1;
        for (const pm of posterMats) {
          pm.emissiveIntensity = 0.5 + nf * 0.82;
        }
      },
    });
  }

  return g;
}

// 1. THE STATE THEATRE (233 S State St — 1942 C. Howard Crane Art-Deco Movie Palace, Corner V-Marquee & Neon STATE Blade!)
export function buildStateTheatre3D(makeSign) {
  const g = new THREE.Group();

  // Streamline Moderne Buff-Brick & Crimson-Terracotta Auditorium Body
  const theaterBody = build3DArchitecturalWing({
    w: 17.5, d: 19.5, h: 17.6,
    wallMat: BUFF_ART_DECO,
    trimMat: STATE_MAROON,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 4, baysZ: 4, stories: 3,
    groundHeight: 5.0,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(theaterBody);

  // Signature Art-Deco Stepped Maroon & Cream Vertical Pylon Fins rising above the State St (+X) & Liberty (+Z) Corner!
  for (const [fz, fh] of [[-2.4, 19.8], [0, 21.4], [2.4, 19.8]]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.1, fh, 1.05), STATE_MAROON);
    fin.position.set(8.85, fh / 2, 4.5 + fz);
    fin.castShadow = true;
    const goldPiping = new THREE.Mesh(new THREE.BoxGeometry(1.18, fh + 0.3, 0.28), ARCH_MATS.brassGold);
    goldPiping.position.set(8.92, fh / 2, 4.5 + fz);
    g.add(fin, goldPiping);
  }

  // Wrap-Around Glowing Streamline Corner Marquee facing State St (+X) and Liberty St (+Z)!
  const marqueeMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.32, metalness: 0.45 });
  const marqueeEast = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.5, 12.5), marqueeMat);
  marqueeEast.position.set(9.8, 5.1, 3.2);
  marqueeEast.castShadow = true;
  const marqueeSouth = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.5, 3.2), marqueeMat);
  marqueeSouth.position.set(3.6, 5.1, 10.6);
  marqueeSouth.castShadow = true;
  const bulbUnderside = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 12.0), ARCH_MATS.warmWindowGlass);
  bulbUnderside.position.set(9.7, 3.82, 3.2);
  g.add(marqueeEast, marqueeSouth, bulbUnderside);

  if (makeSign) {
    const mTex = makeSign('STATE THEATRE', {
      bg: '#fef3c7', fg: '#7f1d1d', border: '#f59e0b',
      subText: 'MIDNIGHT MOVIES • ART HOUSE • EST. 1942',
    });
    const eastBoard = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 2.1), new THREE.MeshBasicMaterial({ map: mTex }));
    eastBoard.position.set(11.45, 5.1, 3.2);
    eastBoard.rotation.y = Math.PI / 2;
    const southBoard = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.1), new THREE.MeshBasicMaterial({ map: mTex }));
    southBoard.position.set(3.6, 5.1, 12.25);
    g.add(eastBoard, southBoard);

    // Iconic Towering Crimson & Gold Vertical "S T A T E" Neon Blade Sign!
    const vTex = makeSign('S  T  A  T  E', {
      bg: '#991b1b', fg: '#fde047', border: '#fbbf24', width: 512, height: 128, fontSize: 58,
    });
    const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(3.1, 13.4, 1.15), marqueeMat);
    bladeCore.position.set(10.4, 13.4, 4.5);
    for (const sz of [-0.61, 0.61]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 2.65), new THREE.MeshBasicMaterial({ map: vTex }));
      face.position.set(10.4, 13.4, 4.5 + sz);
      if (sz < 0) face.rotation.y = Math.PI;
      face.rotation.z = Math.PI / 2;
      g.add(face);
    }
    g.add(bladeCore);
  }

  return g;
}

// 2. 200 S STATE STREET FLAGSHIP CAMPUS RETAIL & PUB ROW (M-Den Flagship, Ashley's Pub, Amer's / Savas)!
export function buildStateStreetRetailRow3D(makeSign) {
  const g = new THREE.Group();

  const shops = [
    {
      oz: -11.2, d: 10.8, h: 15.2, mat: STATE_RED_BRICK, awn: 0x00274c,
      title: 'THE M-DEN FLAGSHIP', sub: 'OFFICIAL WOLVERINE VICTORS GEAR', bg: '#00274c', fg: '#ffcb05',
    },
    {
      oz: 0, d: 11.2, h: 17.4, mat: DARK_PUB_BRICK, awn: 0x14532d,
      title: "ASHLEY'S BEER EMPORIUM", sub: 'STATE ST PUB • 70+ CRAFT TAPS', bg: '#064e3b', fg: '#fde047',
    },
    {
      oz: 11.2, d: 10.8, h: 14.4, mat: BUFF_ART_DECO, awn: 0x881337,
      title: "AMER'S DELI & SAVAS", sub: 'ESPRESSO • MEDITERRANEAN BISTRO', bg: '#4c0519', fg: '#fef08a',
    },
  ];

  for (let i = 0; i < shops.length; i++) {
    const s = shops[i];
    const bldg = build3DArchitecturalWing({
      w: 17.5, d: s.d, h: s.h,
      wallMat: s.mat,
      trimMat: ARCH_MATS.limestoneLight,
      glassMat: ARCH_MATS.darkGlass,
      baysX: 3, baysZ: 3, stories: 3,
      groundHeight: 4.5,
      hasStorefront: true,
      awningColor: s.awn,
      awningFaces: ['east'],
      archedTopWindows: i === 1,
      roofType: 'flat_cornice',
      rooftopUnits: i === 1,
    });
    bldg.position.z = s.oz;
    g.add(bldg);

    addSignRig(g, makeSign, s.title, {
      x: 9.1, y: 5.1, z: s.oz, rotY: Math.PI / 2, w: 9.8, h: 1.75, bg: s.bg, fg: s.fg, subText: s.sub,
    });
  }

  return g;
}

// 3. LITERATI BOOKSTORE CORNER (North of Nickels Arcade) & BIVOUAC / COMET COFFEE CORNER (South of Nickels Arcade)!
export function buildLiteratiCorner3D(makeSign) {
  const g = new THREE.Group();

  const bldg = build3DArchitecturalWing({
    w: 17.5, d: 12.5, h: 14.8,
    wallMat: LITERATI_CREAM,
    trimMat: ARCH_MATS.graniteDark,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 4, baysZ: 3, stories: 2,
    groundHeight: 4.3,
    hasStorefront: true,
    awningColor: 0x111827,
    awningFaces: ['east', 'north'],
    roofType: 'flat_cornice',
  });
  g.add(bldg);

  // Famous Literati Public Typewriter Stand & Sidewalk Book-Quote Chalkboard on State St Corner (+X)!
  const standPed = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.0, 8), ARCH_MATS.darkIron);
  standPed.position.set(10.1, 0.5, -3.5);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.75), ARCH_MATS.mahoganyWood);
  desk.position.set(10.1, 1.02, -3.5);
  const typewriter = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.42), ARCH_MATS.steelMullion);
  typewriter.position.set(10.1, 1.18, -3.5);
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.28), ARCH_MATS.precastWhite);
  paper.position.set(10.0, 1.35, -3.5);
  g.add(standPed, desk, typewriter, paper);

  addSignRig(g, makeSign, 'LITERATI BOOKSTORE • ESPRESSO', {
    x: 9.1, y: 4.9, z: 0, rotY: Math.PI / 2, w: 11.2, h: 1.75, bg: '#111827', fg: '#fde047',
    subText: 'INDEPENDENT BOOKS • PUBLIC TYPEWRITER',
  });

  return g;
}

export function buildBivouacCorner3D(makeSign) {
  const g = new THREE.Group();

  const bldg = build3DArchitecturalWing({
    w: 17.5, d: 12.5, h: 15.2,
    wallMat: STATE_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 4, baysZ: 3, stories: 2,
    groundHeight: 4.3,
    hasStorefront: true,
    awningColor: 0x1e3a8a,
    awningFaces: ['east', 'south'],
    archedTopWindows: true,
    roofType: 'flat_cornice',
  });
  g.add(bldg);

  addSignRig(g, makeSign, 'BIVOUAC OUTDOOR & COMET COFFEE', {
    x: 9.1, y: 4.9, z: 0, rotY: Math.PI / 2, w: 11.2, h: 1.75, bg: '#00274c', fg: '#ffcb05',
    subText: '336 S STATE ST • OUTFITTERS SINCE 1971',
  });

  return g;
}

// 4. ENCORE RECORDS & ANN ARBOR'S FAMOUS GRAFFITI ALLEY (Maynard & Liberty District)!
export function buildEncoreAndGraffitiAlley3D(makeSign) {
  const g = new THREE.Group();

  const bldg = build3DArchitecturalWing({
    w: 15.5, d: 27, h: 14.5,
    wallMat: DARK_PUB_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 3, baysZ: 6, stories: 2,
    groundHeight: 4.3,
    hasStorefront: true,
    awningColor: 0x7c2d12,
    awningFaces: ['west', 'south'],
    roofType: 'flat_cornice',
  });
  g.add(bldg);

  // Full-Length Colorful 3D Mural Wall along the East Alley Wall (+X facing Michigan Theater's Graffiti Alley!)
  const muralMat = createGraffitiMuralMaterial();
  const muralPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 24.5), muralMat);
  muralPanel.position.set(7.92, 2.5, 0);
  g.add(muralPanel);

  addSignRig(g, makeSign, "ENCORE RECORDS & KNIGHT'S", {
    x: 0, y: 4.9, z: 13.85, rotY: 0, w: 13.8, h: 1.85, bg: '#431407', fg: '#fde047',
    subText: 'VINYL • STEAKHOUSE • GRAFFITI ALLEY →',
  });

  return g;
}

// 5. KELSEY MUSEUM OF ARCHAEOLOGY (Newberry Hall, 434 S State St — 1891 Romanesque Fieldstone Castle & Turret!)
export function buildKelseyMuseum3D(makeSign) {
  const g = new THREE.Group();

  const hall = build3DArchitecturalWing({
    w: 14, d: 22.5, h: 13.8,
    wallMat: KELSEY_FIELDSTONE,
    trimMat: KELSEY_SANDSTONE,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 3, baysZ: 5, stories: 2,
    groundHeight: 4.4,
    archedTopWindows: true,
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 4.5,
    hasDormers: true,
  });
  g.add(hall);

  // Signature 3-Story Round Richardsonian Romanesque Fieldstone Turret + Conical Witch-Hat Spire facing State St (-X)!
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.0, 16.2, 16), KELSEY_FIELDSTONE);
  turret.position.set(-6.4, 8.1, -8.5);
  turret.castShadow = true;
  const sandstoneBand = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, 0.55, 16), KELSEY_SANDSTONE);
  sandstoneBand.position.set(-6.4, 12.6, -8.5);
  const coneSpire = new THREE.Mesh(new THREE.ConeGeometry(3.45, 5.4, 16), ARCH_MATS.slateRoof);
  coneSpire.position.set(-6.4, 18.9, -8.5);
  coneSpire.castShadow = true;
  g.add(turret, sandstoneBand, coneSpire);

  // Triple Romanesque Red-Sandstone Entrance Arches facing State St (-X)
  const porch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.0, 8.8), KELSEY_SANDSTONE);
  porch.position.set(-7.6, 2.5, 1.5);
  g.add(porch);

  addSignRig(g, makeSign, 'KELSEY MUSEUM OF ARCHAEOLOGY', {
    x: -9.05, y: 5.4, z: 1.5, rotY: -Math.PI / 2, w: 12.5, h: 1.75, bg: '#4a1d15', fg: '#fde68a',
    subText: 'NEWBERRY HALL • 1891 • ANCIENT ARTIFACTS',
  });

  return g;
}

// 6. UM MUSEUM OF ART (UMMA, 525 S State St — Classical Beaux-Arts Portico + Cantilevered Modern Wing + Red "Orion" Sculpture!)
export function buildUmmaMuseum3D(makeSign) {
  const g = new THREE.Group();

  // 1910 Beaux-Arts Classical Limestone Alumni Memorial Hall (South Half)
  const classicalHall = build3DArchitecturalWing({
    w: 15.5, d: 13.5, h: 14.5,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 3, baysZ: 3, stories: 2,
    groundHeight: 3.6,
    roofType: 'flat_cornice',
  });
  classicalHall.position.z = 4.6;
  g.add(classicalHall);

  // 4 Monumental Beaux-Arts Limestone Columns & Pediment facing State St (-X)
  for (const cz of [0.8, 3.3, 5.9, 8.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 10.6, 14), ARCH_MATS.limestoneLight);
    col.position.set(-8.6, 5.8, cz);
    col.castShadow = true;
    g.add(col);
  }
  const entab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 10.6), ARCH_MATS.limestoneLight);
  entab.position.set(-8.3, 12.0, 4.6);
  g.add(entab);

  // Frankel Modern Cantilevered Precast-Stone & Blue-Glass Wing (North Half facing Angell & State St!)
  const modernWing = build3DArchitecturalWing({
    w: 16.8, d: 10.5, h: 16.2,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 4, baysZ: 3, stories: 3,
    pierWidth: 0.36,
    groundHeight: 4.2,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  modernWing.position.set(-0.6, 0, -6.6);
  g.add(modernWing);

  // Mark di Suvero's Iconic Towering Red Steel I-Beam Modern Sculpture ("Orion") on UMMA's State St Lawn!
  const orionMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.55 });
  const orion = new THREE.Group();
  orion.position.set(-8.8, 0, -10.8);
  const beamspecs = [
    { pos: [-1.1, 3.6, -0.9], rot: [0.18, 0, -0.26], len: 8.0 },
    { pos: [1.1, 3.6, -0.9],  rot: [0.18, 0, 0.26],  len: 8.0 },
    { pos: [0, 3.6, 1.1],     rot: [-0.26, 0, 0],    len: 8.0 },
    { pos: [0.3, 6.8, 0],     rot: [0.35, 0.7, 1.15], len: 7.4 },
    { pos: [-0.4, 7.5, 0.2],  rot: [-0.4, -0.5, 0.65], len: 6.2 },
  ];
  for (const b of beamspecs) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, b.len, 0.32), orionMat);
    beam.position.set(b.pos[0], b.pos[1], b.pos[2]);
    beam.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
    beam.castShadow = true;
    orion.add(beam);
  }
  g.add(orion);

  addSignRig(g, makeSign, 'UMMA • MUSEUM OF ART', {
    x: -9.15, y: 5.2, z: -6.6, rotY: -Math.PI / 2, w: 9.8, h: 1.85, bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

// 7. HORACE H. RACKHAM SCHOOL OF GRADUATE STUDIES (Monumental Limestone Neo-Classical Temple north of Hill Auditorium!)
export function buildRackhamGraduate3D(makeSign) {
  const g = new THREE.Group();

  const baseWing = build3DArchitecturalWing({
    w: 36, d: 15.5, h: 16.5,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 7, baysZ: 3, stories: 3,
    groundHeight: 4.6,
    roofType: 'flat_cornice',
  });
  g.add(baseWing);

  // Art-Deco / Neo-Classical Stepped Upper Limestone Penthouse & Copper Hip Crown
  const upperSetback = build3DArchitecturalWing({
    w: 22, d: 11.5, h: 4.8,
    wallMat: ARCH_MATS.limestoneLight,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 5, baysZ: 2, stories: 1,
    groundHeight: 0.4,
    roofType: 'hip',
    roofMat: ARCH_MATS.copperPatina,
    roofHeight: 2.8,
  });
  upperSetback.position.y = 16.6;
  g.add(upperSetback);

  // Triple Bronze & Limestone Grand Portals facing South (+Z toward Burton Tower & Hill Auditorium!)
  const steps = new THREE.Mesh(new THREE.BoxGeometry(18, 1.3, 3.4), ARCH_MATS.limestoneLight);
  steps.position.set(0, 0.65, 9.2);
  g.add(steps);
  for (const px of [-4.5, 0, 4.5]) {
    const bronzeDoor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.8, 0.45), ARCH_MATS.bronze);
    bronzeDoor.position.set(px, 2.8, 7.85);
    g.add(bronzeDoor);
  }

  addSignRig(g, makeSign, 'RACKHAM SCHOOL OF GRADUATE STUDIES', {
    x: 0, y: 14.5, z: 8.15, rotY: 0, w: 21, h: 2.0, bg: '#d6cebe', fg: '#1e293b',
  });

  return g;
}

// 8. STATE STREET CORRIDOR DETAILS: REGENTS' PLAZA SPINNING BLACK CUBE ("ENDOVER"), DOUBLE-GLOBE BANNER LAMPS, PATIOS & BIKE RACKS!
export function buildStateStreetCorridorDetails(worldGroup, animatedList, props = null, registerCircleCollider = null) {
  const group = new THREE.Group();

  // (A) REGENTS' PLAZA & THE FAMOUS SPINNING BLACK STEEL CUBE ("Endover" by Tony Rosenthal) north of Michigan Union (-24, 80)!
  const plazaPad = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x9c4a38, roughness: 0.86 })
  );
  plazaPad.position.set(-25, 0.07, 79.5);
  plazaPad.receiveShadow = true;
  group.add(plazaPad);

  const cubePedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.35, 16), ARCH_MATS.graniteDark);
  cubePedestal.position.set(-24, 0.24, 79.5);
  group.add(cubePedestal);

  // Pivot balanced on a single corner vertex so it spins like the real UM Regents' Plaza Cube!
  const cubeSpinPivot = new THREE.Group();
  cubeSpinPivot.position.set(-24, 2.45, 79.5);
  const blackSteelMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.32, metalness: 0.78 });
  const endoverCube = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.55, 2.55), blackSteelMat);
  endoverCube.rotation.set(0.615, 0, Math.PI / 4);
  endoverCube.castShadow = true;
  cubeSpinPivot.add(endoverCube);
  group.add(cubeSpinPivot);

  if (animatedList) {
    animatedList.push({
      update(t) {
        cubeSpinPivot.rotation.y = t * 0.65;
      },
    });
  }

  // Stone Regents' Plaza Benches around The Cube
  for (const [bx, bz, rot] of [[-29.5, 79.5, Math.PI / 2], [-18.5, 79.5, -Math.PI / 2]]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.52, 0.75), ARCH_MATS.limestoneLight);
    bench.position.set(bx, 0.4, bz);
    bench.rotation.y = rot;
    group.add(bench);
    if (props) {
      props.push({
        mesh: bench,
        x: bx, z: bz, baseY: 0.4,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: bx, origZ: bz, origRotY: rot,
        kind: 'bench', sfx: 'wood', speedMult: 0.90, radius: 0.85, height: 1.0,
      });
    }
  }

  // (B) 20 Signature State Street Decorative Double-Globe Cast-Iron Streetlamps + Maize & Navy "GO BLUE / STATE ST" Pole Banners!
  const lampIronMat = ARCH_MATS.darkIron;
  const umNavyBanner = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.55 });
  const umMaizeBanner = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.48 });

  const stateLampZs = [-192, -156, -98, -74, -50, -10, 14, 38, 82, 114, 172, 206];
  for (const lz of stateLampZs) {
    for (const sideX of [-1, 1]) {
      const lx = sideX * 12.5; // Outer promenade edge of State St's raised sidewalks (clear of curb poles)!
      const lamp = new THREE.Group();
      lamp.position.set(lx, SIDEWALK_HEIGHT, lz);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.8, 8), lampIronMat);
      base.position.y = 0.4;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.4, 8), lampIronMat);
      pole.position.y = 2.5;
      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.1), lampIronMat);
      crossArm.position.y = 4.45;
      lamp.add(base, pole, crossArm);

      // Twin warm glowing ornamental globes
      for (const gx of [-0.58, 0.58]) {
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), ARCH_MATS.warmWindowGlass);
        globe.position.set(gx, 4.75, 0);
        lamp.add(globe);
      }

      // Twin Maize & UM-Blue Vertical Street Pole Banners!
      const bL = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.35, 0.05), umNavyBanner);
      bL.position.set(-0.34, 3.35, 0);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.35, 0.05), umMaizeBanner);
      bR.position.set(0.34, 3.35, 0);
      lamp.add(bL, bR);

      group.add(lamp);
      if (props) {
        props.push({
          mesh: lamp,
          x: lx, z: lz, baseY: SIDEWALK_HEIGHT,
          vx: 0, vy: 0, vz: 0,
          knocked: false, timer: 0,
          origX: lx, origZ: lz, origRotY: 0,
          kind: 'lamp', sfx: 'clang', speedMult: 0.90, radius: 0.38, height: 5.0,
        });
      }
    }
  }

  // (C) State Street Outdoor Sidewalk Café Bistro Tables, Umbrellas, Blue "Michigan Daily" Newsboxes & Campus Bike Racks!
  const umbrellaNavy = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.65 });
  const umbrellaCrimson = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.65 });
  const patioSpots = [
    [-14.8, -94, umbrellaNavy],
    [-14.8, -86, umbrellaCrimson],
    [-14.8, -78, umbrellaNavy],
    [-14.8, -6,  umbrellaCrimson],
    [-14.8, 36,  umbrellaNavy],
  ];
  for (const [px, pz, uMat] of patioSpots) {
    const patio = new THREE.Group();
    patio.position.set(px, 0.14, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.45, 6), lampIronMat);
    pole.position.y = 1.22;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.8, 8), uMat);
    canopy.position.y = 2.5;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.1, 10), ARCH_MATS.limestoneLight);
    table.position.y = 0.85;
    patio.add(pole, canopy, table);
    group.add(patio);
    if (props) {
      props.push({
        mesh: patio,
        x: px, z: pz, baseY: 0.14,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: px, origZ: pz, origRotY: 0,
        kind: 'table', sfx: 'wood', speedMult: 0.93, radius: 0.78, height: 2.8,
      });
    }
  }

  // Blue "The Michigan Daily" Newspaper Boxes & Campus U-Loop Bike Racks with Parked 3D Bikes along State St!
  const dailyBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.3 });
  const bikeFrameColors = [0xffcb05, 0xef4444, 0x22c55e, 0x38bdf8];
  const newsAndBikeSpots = [
    [12.4, 24],
    [12.4, 90],
    [-12.4, 24],
    [-12.4, -48],
  ];
  for (let s = 0; s < newsAndBikeSpots.length; s++) {
    const [nx, nz] = newsAndBikeSpots[s];
    // Newspaper dispenser box (knockable sidewalk prop)
    const newsGroup = new THREE.Group();
    newsGroup.position.set(nx, SIDEWALK_HEIGHT, nz);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.08, 0.55), dailyBlueMat);
    box.position.y = 0.54;
    const windowHood = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.32, 0.57), ARCH_MATS.skylightGlass);
    windowHood.position.y = 0.84;
    newsGroup.add(box, windowHood);
    group.add(newsGroup);
    if (props) {
      props.push({
        mesh: newsGroup,
        x: nx, z: nz, baseY: SIDEWALK_HEIGHT,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: nx, origZ: nz, origRotY: 0,
        kind: 'mailbox', sfx: 'clang', speedMult: 0.94, radius: 0.42, height: 1.3,
      });
    }

    // 3 Steel U-Loop Bike Racks + 2 Parked Student Bicycles
    for (let r = 0; r < 3; r++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 12, Math.PI), ARCH_MATS.steelMullion);
      hoop.position.set(nx, SIDEWALK_HEIGHT + 0.45, nz + 1.8 + r * 0.95);
      group.add(hoop);
    }
    for (let b = 0; b < 2; b++) {
      const bz = nz + 1.8 + b * 0.95;
      const bike = new THREE.Group();
      bike.position.set(nx, SIDEWALK_HEIGHT, bz);
      const fMat = new THREE.MeshStandardMaterial({ color: bikeFrameColors[(s + b) % bikeFrameColors.length], roughness: 0.35 });
      for (const wx of [-0.48, 0.48]) {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.04, 6, 12), lampIronMat);
        wheel.position.set(wx, 0.33, 0);
        bike.add(wheel);
      }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.06), fMat);
      bar.position.set(0, 0.52, 0);
      bar.rotation.z = 0.18;
      bike.add(bar);
      group.add(bike);
    }
  }

  worldGroup.add(group);
}
