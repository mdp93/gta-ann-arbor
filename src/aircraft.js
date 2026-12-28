import * as THREE from 'three';
import {
  WORLD_BOUNDS,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  getSurfaceElevation,
  isInHuronRiver,
} from './worldData.js';
import { createContactShadowMesh, updateContactShadow } from './environment.js';
import { ARCH_MATS } from './architecture3D.js';

// Primary home pad on Ann Arbor Municipal Airport (KARB) Runway 06 West Threshold,
// aligned straight East (+X, heading = Math.PI / 2) down 595m of unobstructed Runway 06/24!
export const ARB_PLANE_SPAWN = {
  x: -245,
  z: 1140,
  heading: Math.PI / 2,
  name: 'WOLVERINE SKYHAWK 172',
  tailNumber: 'N1817M',
};

// Flight envelope constants (world units = meters; 1 m/s ≈ 1.45 MPH / 1.35 game KTS)
const TAKEOFF_SPEED = 33.0;      // ~45 KTS rotation speed on runway
const STALL_SPEED = 25.5;        // ~35 KTS aerodynamic stall threshold
const MAX_TAXI_SPEED = 58.0;     // Ground roll cap if pilot never rotates
const MAX_CRUISE_SPEED = 86.0;   // ~116 KTS full-throttle level airspeed
const MAX_BOOST_SPEED = 96.0;    // ~130 KTS WEP boost / dive speed
const SOFT_CEILING_Y = 152.0;    // Soft altitude cushion begins (~500 FT AGL)
const HARD_CEILING_Y = 174.0;    // Absolute altitude cap (~570 FT AGL)

// Airspace turn-back warning envelope (keeps Runway 06/24 at Z=1140 100% warning-free,
// while smoothly banking the plane back toward Ann Arbor before reaching terrain edges)
const AIRSPACE_WARN = {
  minX: WORLD_BOUNDS.minX + 12,  // -353 (just past Runway 06 West blast pad)
  maxX: WORLD_BOUNDS.maxX - 12,  // +423
  minZ: WORLD_BOUNDS.minZ + 18,  // -602
  maxZ: WORLD_BOUNDS.maxZ + 6,   // +1186 (46m south of Runway 06/24 centerline)
};

const AIRSPACE_HARD = {
  minX: WORLD_BOUNDS.minX - 85,
  maxX: WORLD_BOUNDS.maxX + 105,
  minZ: WORLD_BOUNDS.minZ - 55,
  maxZ: WORLD_BOUNDS.maxZ + 62,
};

export function isOnArbAirfieldPavement(x, z) {
  // Main Runway 06/24 (x = -350..350, z = 1125..1155, y = 0.13)
  if (x >= -352 && x <= 352 && z >= 1124 && z <= 1156) return 'runway';
  // Parallel Taxiway Alpha (x = -325..325, z = 1095..1109, y = 0.09)
  if (x >= -326 && x <= 326 && z >= 1094.5 && z <= 1109.5) return 'taxiway';
  // Airside Apron (x = -255..102, z = 1062..1098, y = 0.085)
  if (x >= -256 && x <= 103 && z >= 1062 && z <= 1098.5) return 'apron';
  // 5 Connector Taxiways linking Taxiway Alpha to Runway 06/24
  for (const cx of [-315, -165, -18, 128, 315]) {
    if (Math.abs(x - cx) <= 8.5 && z >= 1098 && z <= 1142) return 'connector';
  }
  // 4 Tarmac Entry Gates from Airport Dr (z = 1025..1067)
  for (const [gx, gw] of [[-268, 30], [-92, 42], [28, 26], [96, 20]]) {
    if (Math.abs(x - gx) <= gw * 0.52 && z >= 1029 && z <= 1068) return 'gate';
  }
  return null;
}

export function getAircraftGroundElevation(x, z) {
  const base = getSurfaceElevation(x, z);
  const arbSurface = isOnArbAirfieldPavement(x, z);
  if (arbSurface === 'runway') return Math.max(base, 0.135);
  if (arbSurface) return Math.max(base, 0.098);
  return base;
}

function createPropDiscTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(226, 232, 240, 0.05)');
  grad.addColorStop(0.25, 'rgba(148, 163, 184, 0.45)');
  grad.addColorStop(0.72, 'rgba(100, 116, 139, 0.35)');
  grad.addColorStop(0.92, 'rgba(255, 203, 5, 0.52)');
  grad.addColorStop(1.0, 'rgba(255, 203, 5, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 62, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Detailed procedural 3D high-wing single-engine propeller aircraft (Wolverine Skyhawk 172).
 * Local coordinate convention:
 *   +Z = Nose (Forward), -Z = Tail (Aft), +Y = Up (Wheels touch y = 0),
 *   +X = Port (Left Wing, Red Nav Light), -X = Starboard (Right Wing, Green Nav Light).
 */
export function buildFlyablePropPlane3D() {
  const root = new THREE.Group();
  const pitchGroup = new THREE.Group();
  const rollGroup = new THREE.Group();

  // Pivot pitch & roll around the aircraft's aerodynamic center of gravity (y = 1.38m)
  const cgY = 1.38;
  pitchGroup.position.set(0, cgY, 0.35);
  rollGroup.position.set(0, 0, 0);
  root.add(pitchGroup);
  pitchGroup.add(rollGroup);

  const airframe = new THREE.Group();
  airframe.position.set(0, -cgY, -0.35);
  rollGroup.add(airframe);

  // PBR Materials
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.24, metalness: 0.32 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.28, metalness: 0.42 });
  const maizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.26, metalness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.86 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  const canopyGlassMat = new THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        roughness: 0.1,
        metalness: 0.15,
        transparent: true,
        opacity: 0.48,
      })
    : new THREE.MeshStandardMaterial({
        color: 0x60a5fa,
        roughness: 0.15,
        transparent: true,
        opacity: 0.5,
      });

  // 1. FUSELAGE (Cabin + Engine Cowling + Tapered Aft Tailcone)
  const cabinLower = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.86, 3.05), bodyMat);
  cabinLower.position.set(0, 1.18, 0.78);
  cabinLower.castShadow = true;
  cabinLower.receiveShadow = true;
  airframe.add(cabinLower);

  // Cabin roof cap supporting the high wing
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 2.55), bodyMat);
  cabinRoof.position.set(0, 2.16, 0.55);
  cabinRoof.castShadow = true;
  airframe.add(cabinRoof);

  // Cabin door window pillars (A-pillars, B-pillars, C-pillars)
  for (const sx of [-1, 1]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.11), bodyMat);
    aPillar.position.set(sx * 0.68, 1.84, 1.66);
    aPillar.rotation.x = 0.46;
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.1), bodyMat);
    bPillar.position.set(sx * 0.69, 1.88, 0.62);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.56, 0.28), bodyMat);
    cPillar.position.set(sx * 0.68, 1.86, -0.45);
    airframe.add(aPillar, bPillar, cPillar);

    // Boarding step rung below cabin doors
    const stepRung = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.14), darkMetalMat);
    stepRung.position.set(sx * 0.82, 0.62, 0.88);
    airframe.add(stepRung);
  }

  // Cockpit interior: floor, glare-shield dashboard, glowing avionics panel, yoke & twin seats
  const cockpitGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.34, 0.62), interiorMat);
  dash.position.set(0, 1.48, 1.78);
  const avionicsStrip = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.05), cockpitGlowMat);
  avionicsStrip.position.set(0, 1.54, 1.46);
  airframe.add(dash, avionicsStrip);

  for (const sx of [-0.34, 0.34]) {
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.48), seatMat);
    seatBase.position.set(sx, 1.12, 0.92);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.12), seatMat);
    seatBack.position.set(sx, 1.46, 0.72);
    const yokeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 6), chromeMat);
    yokeStem.rotation.x = Math.PI / 2;
    yokeStem.position.set(sx, 1.46, 1.38);
    const yokeGrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.04), interiorMat);
    yokeGrip.position.set(sx, 1.46, 1.24);
    airframe.add(seatBase, seatBack, yokeStem, yokeGrip);
  }

  // Wraparound Cockpit Glass Windscreen & Side/Rear Windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.64, 0.95), canopyGlassMat);
  windshield.position.set(0, 1.82, 1.66);
  windshield.rotation.x = 0.42;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.54, 1.95), canopyGlassMat);
  sideGlass.position.set(0, 1.84, 0.56);
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.44, 0.78), canopyGlassMat);
  rearGlass.position.set(0, 1.74, -0.78);
  rearGlass.rotation.x = -0.32;
  airframe.add(windshield, sideGlass, rearGlass);

  // Sculpted Front Engine Cowling + Cooling Air Intakes + Dual Exhaust Stacks
  const cowlingMain = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.02, 1.48), bodyMat);
  cowlingMain.position.set(0, 1.28, 2.98);
  cowlingMain.castShadow = true;
  const cowlingNose = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.84, 0.48), navyMat);
  cowlingNose.position.set(0, 1.31, 3.82);
  const upperCowlDeck = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.16, 1.5), navyMat);
  upperCowlDeck.position.set(0, 1.78, 2.98);
  airframe.add(cowlingMain, cowlingNose, upperCowlDeck);

  for (const sx of [-0.32, 0.32]) {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.12), interiorMat);
    intake.position.set(sx, 1.36, 4.04);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 8), darkMetalMat);
    exhaust.rotation.x = 0.35;
    exhaust.position.set(sx * 1.2, 0.68, 2.85);
    airframe.add(intake, exhaust);
  }

  // UM Midnight Blue & Maize Gold Fuselage Cheatlines
  const navyStripe = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.24, 4.35), navyMat);
  navyStripe.position.set(0, 1.28, 1.45);
  const maizeStripe = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.09, 4.32), maizeMat);
  maizeStripe.position.set(0, 1.43, 1.45);
  airframe.add(navyStripe, maizeStripe);

  // Tapered Aft Tailcone (2 stepped streamlined sections + dorsal fin strake)
  const tailMid = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.86, 1.85), bodyMat);
  tailMid.position.set(0, 1.29, -1.55);
  tailMid.castShadow = true;
  const tailMidStripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 1.85), navyMat);
  tailMidStripe.position.set(0, 1.33, -1.55);
  const tailMidGold = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 1.84), maizeMat);
  tailMidGold.position.set(0, 1.45, -1.55);

  const tailAft = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 1.75), bodyMat);
  tailAft.position.set(0, 1.42, -3.22);
  tailAft.castShadow = true;
  const tailAftStripe = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 1.72), navyMat);
  tailAftStripe.position.set(0, 1.44, -3.22);

  const dorsalFillet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 1.55), navyMat);
  dorsalFillet.position.set(0, 1.86, -2.55);
  dorsalFillet.rotation.x = 0.26;
  airframe.add(tailMid, tailMidStripe, tailMidGold, tailAft, tailAftStripe, dorsalFillet);

  // 2. HIGH-MOUNTED MAIN WING (11.2m Span) WITH STRUTS, FLAPS & ARTICULATED AILERONS
  const wingY = 2.25;
  const wingZ = 0.66;
  const mainWingSpar = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.16, 1.36), bodyMat);
  mainWingSpar.position.set(0, wingY, wingZ + 0.12);
  mainWingSpar.castShadow = true;
  mainWingSpar.receiveShadow = true;

  const wingLeadingEdge = new THREE.Mesh(new THREE.BoxGeometry(11.14, 0.14, 0.26), navyMat);
  wingLeadingEdge.position.set(0, wingY, wingZ + 0.78);
  const wingMaizePin = new THREE.Mesh(new THREE.BoxGeometry(11.16, 0.15, 0.12), maizeMat);
  wingMaizePin.position.set(0, wingY, wingZ + 0.62);
  airframe.add(mainWingSpar, wingLeadingEdge, wingMaizePin);

  // Wingtip Hoerner Fairings & Diagonal Lift Struts
  for (const sx of [-1, 1]) {
    const tipCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 1.58), maizeMat);
    tipCap.position.set(sx * 5.62, wingY - 0.02, wingZ + 0.1);
    airframe.add(tipCap);

    // Inboard trailing-edge Fowler flap detail
    const flap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.34), bodyMat);
    flap.position.set(sx * 1.72, wingY - 0.03, wingZ - 0.72);
    const flapSeam = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.1, 0.03), darkMetalMat);
    flapSeam.position.set(sx * 1.72, wingY - 0.02, wingZ - 0.54);
    airframe.add(flap, flapSeam);

    // Diagonal airfoil lift strut from lower cabin sill to mid-wing
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.52, 8), bodyMat);
    strut.position.set(sx * 1.98, 1.54, wingZ + 0.18);
    strut.rotation.z = sx * -0.92;
    airframe.add(strut);
  }

  // Articulated Left (Port, +X) & Right (Starboard, -X) Ailerons
  const aileronL = new THREE.Group();
  aileronL.position.set(3.95, wingY - 0.02, wingZ - 0.54);
  const ailMeshL = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.09, 0.36), navyMat);
  ailMeshL.position.set(0, 0, -0.18);
  const ailTrimL = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.095, 0.07), maizeMat);
  ailTrimL.position.set(0, 0, -0.34);
  aileronL.add(ailMeshL, ailTrimL);

  const aileronR = new THREE.Group();
  aileronR.position.set(-3.95, wingY - 0.02, wingZ - 0.54);
  const ailMeshR = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.09, 0.36), navyMat);
  ailMeshR.position.set(0, 0, -0.18);
  const ailTrimR = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.095, 0.07), maizeMat);
  ailTrimR.position.set(0, 0, -0.34);
  aileronR.add(ailMeshR, ailTrimR);
  airframe.add(aileronL, aileronR);

  // 3. EMPENNAGE (Swept Vertical Fin, Articulated Rudder, Horizontal Stabilizer & Elevators)
  const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 1.25), navyMat);
  vFin.position.set(0, 2.58, -3.35);
  vFin.rotation.x = 0.22;
  vFin.castShadow = true;
  const vFinMaize = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 1.2), maizeMat);
  vFinMaize.position.set(0, 3.08, -3.42);
  vFinMaize.rotation.x = 0.22;
  airframe.add(vFin, vFinMaize);

  const rudderPivot = new THREE.Group();
  rudderPivot.position.set(0, 2.56, -3.86);
  const rudderMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.78, 0.44), bodyMat);
  rudderMesh.position.set(0, 0, -0.22);
  const rudderStripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.44), maizeMat);
  rudderStripe.position.set(0, 0.48, -0.22);
  rudderPivot.add(rudderMesh, rudderStripe);
  airframe.add(rudderPivot);

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.12, 0.78), bodyMat);
  hStab.position.set(0, 1.62, -3.42);
  hStab.castShadow = true;
  const hStabLead = new THREE.Mesh(new THREE.BoxGeometry(3.87, 0.125, 0.14), navyMat);
  hStabLead.position.set(0, 1.62, -3.05);
  airframe.add(hStab, hStabLead);

  const elevatorPivot = new THREE.Group();
  elevatorPivot.position.set(0, 1.62, -3.80);
  for (const sx of [-1.05, 1.05]) {
    const elev = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.09, 0.36), navyMat);
    elev.position.set(sx, 0, -0.18);
    elevatorPivot.add(elev);
  }
  airframe.add(elevatorPivot);

  // 4. SPINNING 3-BLADE PROPELLER & MOTION-BLUR DISC
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 1.32, 4.08);

  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.56, 12), chromeMat);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 0.22;
  propGroup.add(spinner);

  for (let b = 0; b < 3; b++) {
    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.z = (b / 3) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.08, 0.035), darkMetalMat);
    blade.position.y = 0.58;
    blade.rotation.y = 0.22;
    const bladeTip = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.14, 0.038), maizeMat);
    bladeTip.position.y = 1.06;
    bladeTip.rotation.y = 0.22;
    bladeHolder.add(blade, bladeTip);
    propGroup.add(bladeHolder);
  }

  const propDiscMat = new THREE.MeshBasicMaterial({
    map: createPropDiscTexture(),
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const propDisc = new THREE.Mesh(new THREE.CircleGeometry(1.14, 24), propDiscMat);
  propDisc.position.set(0, 1.32, 4.10);
  airframe.add(propGroup, propDisc);

  // 5. TRICYCLE LANDING GEAR (Steerable Nosewheel + Main Gear Struts & Aerodynamic Wheel Spats)
  const noseGearPivot = new THREE.Group();
  noseGearPivot.position.set(0, 0.82, 2.95);
  const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.56, 8), chromeMat);
  noseStrut.position.y = -0.24;
  const noseWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 12), tireMat);
  noseWheel.rotation.z = Math.PI / 2;
  noseWheel.position.y = -0.56;
  const noseRim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.19, 10), chromeMat);
  noseRim.rotation.z = Math.PI / 2;
  noseRim.position.y = -0.56;
  const noseSpat = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.26, 0.62), bodyMat);
  noseSpat.position.set(0, -0.46, -0.02);
  noseGearPivot.add(noseStrut, noseWheel, noseRim, noseSpat);
  airframe.add(noseGearPivot);

  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.78, 0.14), chromeMat);
    leg.position.set(sx * 1.04, 0.62, 0.42);
    leg.rotation.z = sx * 0.48;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.21, 12), tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(sx * 1.38, 0.30, 0.42);
    const spat = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.34, 0.76), navyMat);
    spat.position.set(sx * 1.38, 0.41, 0.40);
    const spatStripe = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.08, 0.74), maizeMat);
    spatStripe.position.set(sx * 1.38, 0.44, 0.40);
    airframe.add(leg, wheel, spat, spatStripe);
  }

  // 6. FAA NAVIGATION LIGHTS, WINGTIP STROBES, ANTI-COLLISION BEACON & NIGHT LANDING BEAM
  // Port (+X, Left) = Red; Starboard (-X, Right) = Green; Tail = White; Fin Top = Flashing Red
  const navRedMat = new THREE.MeshBasicMaterial({ color: 0xff1e2d });
  const navGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const tailWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const beaconRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0 });
  const landingLightMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });

  const portNav = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), navRedMat);
  portNav.position.set(5.76, wingY, wingZ + 0.65);
  const stbdNav = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), navGreenMat);
  stbdNav.position.set(-5.76, wingY, wingZ + 0.65);

  const portStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), strobeMat);
  portStrobe.position.set(5.80, wingY + 0.04, wingZ - 0.35);
  const stbdStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), strobeMat);
  stbdStrobe.position.set(-5.80, wingY + 0.04, wingZ - 0.35);

  const finBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), beaconRedMat);
  finBeacon.position.set(0, 3.56, -3.55);

  const tailNav = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), tailWhiteMat);
  tailNav.position.set(0, 1.48, -4.12);

  const noseLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), landingLightMat);
  noseLamp.position.set(0, 1.06, 4.05);

  const landingBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const landingBeam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 12, 1, true), landingBeamMat);
  landingBeam.rotation.x = -Math.PI / 2;
  landingBeam.position.set(0, 0.92, 12.1);

  airframe.add(portNav, stbdNav, portStrobe, stbdStrobe, finBeacon, tailNav, noseLamp, landingBeam);

  // Subtle glowing tarmac tie-down / boarding halo shown on ground when unoccupied
  const tieDownRing = new THREE.Mesh(
    new THREE.RingGeometry(5.2, 5.7, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffcb05,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  tieDownRing.rotation.x = -Math.PI / 2;
  tieDownRing.position.set(0, 0.04, 0.4);
  root.add(tieDownRing);

  // Soft aircraft-silhouette contact shadow grounded beneath fuselage & wings (fades out cleanly in flight)
  const contactShadow = createContactShadowMesh({
    width: 12.2,
    length: 10.2,
    baseOpacity: 0.54,
    shape: 'aircraft',
    yOffset: 0.048,
  });
  contactShadow.position.z = 0.2;
  root.add(contactShadow);

  return {
    root,
    pitchGroup,
    rollGroup,
    propGroup,
    propDiscMat,
    aileronL,
    aileronR,
    elevatorPivot,
    rudderPivot,
    noseGearPivot,
    navRedMat,
    navGreenMat,
    tailWhiteMat,
    beaconRedMat,
    strobeMat,
    landingLightMat,
    landingBeamMat,
    cockpitGlowMat,
    tieDownRing,
    contactShadow,
    navMeshes: [portNav, stbdNav, tailNav],
    finBeacon,
  };
}

export class AircraftManager {
  constructor(scene, world, vehicleMgr, audio, callbacks = {}) {
    this.scene = scene;
    this.world = world;
    this.vehicleMgr = vehicleMgr;
    this.audio = audio;
    this.onToast = callbacks.onToast || (() => {});
    this.onBanner = callbacks.onBanner || (() => {});

    this.clock = 0;
    this.aircraft = [];
    this.primaryPlane = this.spawnAircraft(ARB_PLANE_SPAWN);
  }

  spawnAircraft(spec = ARB_PLANE_SPAWN) {
    const rig = buildFlyablePropPlane3D();
    const groundY = getAircraftGroundElevation(spec.x, spec.z);
    rig.root.position.set(spec.x, groundY, spec.z);
    rig.root.rotation.y = spec.heading;
    this.scene.add(rig.root);

    const plane = {
      id: 'arb_skyhawk_1',
      name: spec.name,
      tailNumber: spec.tailNumber || 'N1817M',
      homeX: spec.x,
      homeZ: spec.z,
      homeHeading: spec.heading,
      rig,
      mesh: rig.root,
      x: spec.x,
      y: groundY,
      z: spec.z,
      heading: spec.heading,
      pitch: 0,
      roll: 0,
      speed: 0,
      vy: 0,
      throttle: 0,
      propAngle: 0,
      propRpm: 0,
      hp: 260,
      maxHp: 260,
      isAirborne: false,
      isStalling: false,
      isPlayerControlled: false,
      engineRunning: false,
      takeoffHoldTimer: 0,
      touchdownGraceTimer: 0,
      boundaryWarning: false,
      ceilingWarning: false,
      abandonedTimer: 0,
      destroyed: false,
      respawnTimer: 0,
    };

    this.aircraft.push(plane);
    return plane;
  }

  resetAircraftToAirport(plane = this.primaryPlane, silent = true) {
    if (!plane) return;
    const groundY = getAircraftGroundElevation(plane.homeX, plane.homeZ);
    plane.x = plane.homeX;
    plane.y = groundY;
    plane.z = plane.homeZ;
    plane.heading = plane.homeHeading;
    plane.pitch = 0;
    plane.roll = 0;
    plane.speed = 0;
    plane.vy = 0;
    plane.throttle = 0;
    plane.propRpm = 0;
    plane.hp = plane.maxHp;
    plane.isAirborne = false;
    plane.isStalling = false;
    plane.isPlayerControlled = false;
    plane.engineRunning = false;
    plane.takeoffHoldTimer = 0;
    plane.touchdownGraceTimer = 0;
    plane.boundaryWarning = false;
    plane.ceilingWarning = false;
    plane.abandonedTimer = 0;
    plane.destroyed = false;
    plane.respawnTimer = 0;

    plane.mesh.visible = true;
    plane.mesh.position.set(plane.x, plane.y, plane.z);
    plane.mesh.rotation.y = plane.heading;
    plane.rig.pitchGroup.rotation.x = 0;
    plane.rig.rollGroup.rotation.z = 0;
    plane.rig.tieDownRing.visible = true;

    if (!silent) {
      this.onToast(`${plane.name} ready on ARB Runway 06!`, 'cash');
    }
  }

  findNearestBoardableAircraft(px, pz, maxDist = 7.8) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.aircraft) {
      if (p.destroyed || p.isAirborne) continue;
      const d = Math.hypot(p.x - px, p.z - pz) - 2.2;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  boardAircraft(plane, player) {
    if (!plane || plane.destroyed) return false;
    if (player.inVehicle) {
      player.inVehicle.isPlayerControlled = false;
      player.inVehicle.hasDriver = false;
      player.inVehicle.isParked = true;
      player.inVehicle = null;
    }

    plane.isPlayerControlled = true;
    plane.engineRunning = true;
    plane.abandonedTimer = 0;
    plane.throttle = Math.max(plane.throttle, 0.14);
    plane.rig.tieDownRing.visible = false;

    player.inAircraft = plane;
    player.isParachuting = false;
    if (player.parachuteMesh) player.parachuteMesh.visible = false;
    player.mesh.visible = false;
    player.x = plane.x;
    player.y = plane.y;
    player.z = plane.z;
    player.heading = plane.heading;

    this.audio.playDoor();
    this.onToast(`Boarded ${plane.name} (${plane.tailNumber}) — Hold [W / ↑] to accelerate, pull back [S / ↓ / Space] to lift off!`);
    return true;
  }

  exitOrBailoutAircraft(player) {
    const plane = player.inAircraft;
    if (!plane) return false;

    const groundY = getAircraftGroundElevation(plane.x, plane.z);
    const altAGL = plane.y - groundY;
    const isGroundStop = !plane.isAirborne && altAGL < 2.2 && Math.abs(plane.speed) < 24;

    plane.isPlayerControlled = false;
    player.inAircraft = null;
    player.mesh.visible = true;
    this.audio.playDoor();

    if (isGroundStop) {
      plane.engineRunning = false;
      plane.throttle = 0;
      plane.rig.tieDownRing.visible = true;

      // Step out beside Port (+X local) cabin door, falling back to Starboard if blocked
      const portX = Math.cos(plane.heading) * 3.1;
      const portZ = -Math.sin(plane.heading) * 3.1;
      let exitX = plane.x + portX;
      let exitZ = plane.z + portZ;
      if (this._hitsStaticCollider(exitX, groundY + 0.5, exitZ, 0.9, false)) {
        exitX = plane.x - portX;
        exitZ = plane.z - portZ;
      }

      player.x = exitX;
      player.z = exitZ;
      player.y = getSurfaceElevation(player.x, player.z);
      player.vy = 0;
      player.heading = plane.heading;
      player.mesh.position.set(player.x, player.y, player.z);
      this.onToast(`Exited ${plane.name}`);
      return true;
    }

    // Mid-air or high-speed emergency bailout with steerable Parachute!
    plane.abandonedTimer = 0.01;
    plane.throttle = 0.25;
    player.x = plane.x;
    player.z = plane.z;
    player.y = Math.max(groundY + 1.2, plane.y + 2.0);
    player.heading = plane.heading;
    player.mesh.position.set(player.x, player.y, player.z);

    if (altAGL >= 4.0 && typeof player.startParachute === 'function') {
      player.startParachute(plane.heading, Math.max(8, plane.speed * 0.32));
      this.audio.playJump();
      this.onToast('EMERGENCY BAILOUT! Parachute deployed — steer glide with [W A S D].');
    } else {
      player.vy = 5.5;
      this.onToast('Bailed out onto tarmac!');
    }
    return true;
  }

  _hitsStaticCollider(x, y, z, radius = 3.2, skipBorders = true) {
    for (const c of this.world.colliders) {
      if (skipBorders && c.label && c.label.includes('Border')) continue;
      if (y > c.height + 0.4) continue;
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
        return c;
      }
    }
    return null;
  }

  _hitsTreeCanopy(x, y, z, radius = 2.6) {
    const trees = this.world.trees;
    if (!trees) return null;
    for (const tr of trees) {
      if (y > tr.h) continue;
      if (Math.hypot(x - tr.x, z - tr.z) < radius + tr.r) {
        return tr;
      }
    }
    return null;
  }

  _findSafeEjectSpot(x, z) {
    let sx = Math.max(WORLD_BOUNDS.minX + 8, Math.min(WORLD_BOUNDS.maxX - 8, x));
    let sz = Math.max(WORLD_BOUNDS.minZ + 8, Math.min(WORLD_BOUNDS.maxZ - 8, z));
    if (isInHuronRiver(sx, sz)) {
      sz = sz < RIVER_Z ? RIVER_Z - RIVER_HALF_WIDTH - 5 : RIVER_Z + RIVER_HALF_WIDTH + 5;
    }
    for (let ring = 0; ring <= 28; ring += 4) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const cx = sx + Math.cos(ang) * ring;
        const cz = sz + Math.sin(ang) * ring;
        if (isInHuronRiver(cx, cz)) continue;
        if (!this._hitsStaticCollider(cx, 0.5, cz, 1.4, false)) {
          return { x: cx, z: cz, y: getSurfaceElevation(cx, cz) };
        }
      }
    }
    return { x: -27, z: 1038, y: getSurfaceElevation(-27, 1038) };
  }

  _triggerCrash(plane, player, reason = 'AIRCRAFT CRASHED!') {
    if (plane.destroyed) return;
    plane.destroyed = true;
    plane.respawnTimer = 3.8;
    plane.speed = 0;
    plane.vy = 0;
    plane.throttle = 0;
    plane.engineRunning = false;
    plane.mesh.visible = false;

    this.audio.playExplosion();
    for (let k = 0; k < 14; k++) {
      this.vehicleMgr.emitSmoke(
        plane.x + (Math.random() - 0.5) * 5.5,
        Math.max(1.0, plane.y) + Math.random() * 3.0,
        plane.z + (Math.random() - 0.5) * 5.5,
        k % 3 === 0 ? 0xff4500 : k % 3 === 1 ? 0xfacc15 : 0x334155,
        1.8,
        0.95
      );
    }

    if (plane.isPlayerControlled && player && player.inAircraft === plane) {
      plane.isPlayerControlled = false;
      player.inAircraft = null;
      player.mesh.visible = true;

      // Always place player outside colliders/river first so there is zero possibility of soft-lock
      const safe = this._findSafeEjectSpot(plane.x, plane.z);
      player.x = safe.x;
      player.y = safe.y;
      player.z = safe.z;
      player.vy = 0;
      player.mesh.position.set(player.x, player.y, player.z);

      this.onToast(`${reason} Fresh Skyhawk dispatched to ARB Runway 06.`, 'police');
      // Trigger standard GTA Wasted hospital recovery
      player.health = 0;
    }
  }

  update(dt, input, player, nightFactor = 0.2) {
    this.clock += dt;

    for (const plane of this.aircraft) {
      if (plane.destroyed) {
        plane.respawnTimer -= dt;
        if (plane.respawnTimer <= 0) {
          this.resetAircraftToAirport(plane, false);
        }
        continue;
      }

      this._updateLightsAndVisuals(plane, dt, nightFactor);

      if (plane.isPlayerControlled) {
        this._updatePilotedPhysics(plane, dt, input, player);
      } else {
        this._updateUnmannedPhysics(plane, dt);
      }
    }
  }

  _updateLightsAndVisuals(plane, dt, nightFactor) {
    const rig = plane.rig;

    // Propeller RPM spools smoothly with engine state, throttle, and airspeed
    const targetRpm = plane.engineRunning
      ? 0.22 + plane.throttle * 0.72 + Math.min(0.22, Math.abs(plane.speed) / 380)
      : Math.max(0, plane.propRpm - 0.55 * dt);
    plane.propRpm += (targetRpm - plane.propRpm) * Math.min(1, 5.5 * dt);

    plane.propAngle = (plane.propAngle + plane.propRpm * 62 * dt) % (Math.PI * 2);
    rig.propGroup.rotation.z = plane.propAngle;
    rig.propDiscMat.opacity = Math.max(0, Math.min(0.26, (plane.propRpm - 0.35) * 0.36));

    // Aviation double-pulse wingtip strobes & rotating anti-collision fin beacon
    const cycle = this.clock % 1.25;
    const strobeFlash = (cycle < 0.055 || (cycle > 0.13 && cycle < 0.185)) ? 1.0 : 0.0;
    const nightBoost = 0.35 + nightFactor * 0.65;
    rig.strobeMat.opacity = strobeFlash * (0.45 + nightFactor * 0.55);

    const beaconPulse = 0.35 + 0.65 * Math.max(0, Math.sin(this.clock * 7.2));
    rig.finBeacon.scale.set(
      0.85 + beaconPulse * 0.45 * nightBoost,
      0.85 + beaconPulse * 0.45 * nightBoost,
      0.85 + beaconPulse * 0.45 * nightBoost
    );

    const navScale = 0.9 + nightFactor * 0.55;
    for (const nm of rig.navMeshes) {
      nm.scale.set(navScale, navScale, navScale);
    }

    // Nose landing beam & warm cockpit avionics glow at twilight/night
    const beamOn = plane.engineRunning && nightFactor >= 0.32;
    rig.landingBeamMat.opacity = beamOn ? Math.min(0.20, (nightFactor - 0.25) * 0.26) : 0.0;

    if (!plane.isPlayerControlled && !plane.isAirborne) {
      rig.tieDownRing.visible = true;
      rig.tieDownRing.rotation.z = this.clock * 0.45;
    } else {
      rig.tieDownRing.visible = false;
    }
  }

  _updateUnmannedPhysics(plane, dt) {
    const groundY = getAircraftGroundElevation(plane.x, plane.z);
    if (plane.isAirborne) {
      plane.abandonedTimer += dt;
      plane.speed = Math.max(24, plane.speed - 6 * dt);
      plane.pitch = Math.max(-0.28, plane.pitch - 0.16 * dt);
      plane.roll *= Math.max(0, 1 - 0.8 * dt);
      plane.vy -= 14 * dt;

      const horiz = plane.speed * Math.cos(plane.pitch);
      plane.x += Math.sin(plane.heading) * horiz * dt;
      plane.z += Math.cos(plane.heading) * horiz * dt;
      plane.y += plane.vy * dt;

      if (
        plane.y <= groundY + 0.1 ||
        plane.abandonedTimer > 9.0 ||
        isInHuronRiver(plane.x, plane.z) ||
        this._hitsStaticCollider(plane.x, plane.y, plane.z, 3.0, true)
      ) {
        this._triggerCrash(plane, null, 'Unmanned aircraft went down.');
        return;
      }
    } else {
      // Gently roll to a stop on tarmac
      if (Math.abs(plane.speed) > 0.05) {
        const drag = 18 * dt;
        if (plane.speed > 0) plane.speed = Math.max(0, plane.speed - drag);
        else plane.speed = Math.min(0, plane.speed + drag);
        plane.x += Math.sin(plane.heading) * plane.speed * dt;
        plane.z += Math.cos(plane.heading) * plane.speed * dt;
      }
      plane.y = getAircraftGroundElevation(plane.x, plane.z);
      plane.pitch *= Math.max(0, 1 - 6 * dt);
      plane.roll *= Math.max(0, 1 - 6 * dt);

      // If left far away from ARB Airport for > 40s, ferry it back to Runway 06 automatically
      const distHome = Math.hypot(plane.x - plane.homeX, plane.z - plane.homeZ);
      if (distHome > 260) {
        plane.abandonedTimer += dt;
        if (plane.abandonedTimer > 40) {
          this.resetAircraftToAirport(plane, true);
          return;
        }
      }
    }

    this._syncTransform(plane, 0, 0, 0);
  }

  _updatePilotedPhysics(plane, dt, input, player) {
    // Support unified keyboard & touch controls cleanly:
    // - Dedicated keys when available (`keyW`/`keyS`, `arrowUp`/`arrowDown`, `pitchDown`),
    //   with seamless fallback to `input.forward` / `input.backward` / `input.jump` / `input.sprint`.
    const hasSplitKeys =
      input.keyW !== undefined ||
      input.keyS !== undefined ||
      input.arrowUp !== undefined ||
      input.arrowDown !== undefined;

    const wHeld = hasSplitKeys ? Boolean(input.keyW) : Boolean(input.forward);
    const sHeld = hasSplitKeys ? Boolean(input.keyS) : Boolean(input.backward);
    const upArrow = hasSplitKeys ? Boolean(input.arrowUp) : false;
    const downArrow = hasSplitKeys ? Boolean(input.arrowDown) : false;
    const boostHeld = Boolean(input.sprint);
    const pullUpKey = Boolean(input.jump); // Space (or Touch DRIFT button)
    const pushDownKey = Boolean(input.pitchDown); // Ctrl / Z

    const turnInput = (input.right ? 1 : 0) - (input.left ? 1 : 0); // +1 = Right, -1 = Left
    const rudderInput = (input.lookLeft ? 1 : 0) - (input.lookRight ? 1 : 0); // Q = Yaw Left (+), E = Yaw Right (-)

    let elevVisual = 0;
    let ailVisual = turnInput;
    let rudVisual = -turnInput * 0.45 + rudderInput * 0.85;

    if (plane.takeoffHoldTimer > 0) {
      plane.takeoffHoldTimer = Math.max(0, plane.takeoffHoldTimer - dt);
    }
    if (plane.touchdownGraceTimer > 0) {
      plane.touchdownGraceTimer = Math.max(0, plane.touchdownGraceTimer - dt);
    }

    const groundY = getAircraftGroundElevation(plane.x, plane.z);

    if (!plane.isAirborne) {
      // ======================================================================
      // GROUND TAXI & TAKEOFF ROLL
      // ======================================================================
      plane.boundaryWarning = false;
      plane.ceilingWarning = false;
      plane.isStalling = false;

      const accelPressed = wHeld || upArrow || boostHeld || Boolean(!hasSplitKeys && input.forward);
      const readyToRotate = plane.speed >= TAKEOFF_SPEED * 0.9 && plane.touchdownGraceTimer <= 0;
      const pullBackOnRunway = readyToRotate && (pullUpKey || downArrow || sHeld || Boolean(!hasSplitKeys && input.backward));
      const brakePressed = !pullBackOnRunway && (sHeld || downArrow || Boolean(!hasSplitKeys && input.backward));

      if (accelPressed) {
        const maxThr = boostHeld ? 1.0 : 0.94;
        plane.throttle = Math.min(maxThr, plane.throttle + 0.92 * dt);
      } else if (pullBackOnRunway) {
        // Keep engine power spooled up during takeoff rotation even if player moved finger from W to S!
        plane.throttle = Math.max(plane.throttle, 0.88);
        plane.takeoffHoldTimer = 1.45;
      } else if (brakePressed) {
        plane.throttle = Math.max(0, plane.throttle - 1.5 * dt);
      } else {
        plane.throttle = Math.max(0.10, plane.throttle - 0.35 * dt);
      }

      if (accelPressed || pullBackOnRunway) {
        const thrustAccel = (14 + plane.throttle * 24) * (boostHeld ? 1.15 : 1.0);
        plane.speed = Math.min(MAX_TAXI_SPEED, plane.speed + thrustAccel * dt);
      } else if (brakePressed) {
        if (plane.speed > 0.4) {
          plane.speed = Math.max(0, plane.speed - 36 * dt);
        } else {
          // Gentle reverse prop/pushback so player can never get wedged nose-in against a wall
          plane.speed = Math.max(-7.5, plane.speed - 11 * dt);
        }
      } else {
        // Rolling tire friction
        const rollDrag = 7.5 * dt;
        if (plane.speed > 0) plane.speed = Math.max(0, plane.speed - rollDrag);
        else if (plane.speed < 0) plane.speed = Math.min(0, plane.speed + rollDrag);
      }

      // Nosewheel steering (smooth and responsive at taxi speeds, stabilized at high takeoff speeds)
      const speedAbs = Math.abs(plane.speed);
      if (speedAbs > 0.25) {
        const speedDamp = Math.max(0.42, 1.0 - (speedAbs / MAX_TAXI_SPEED) * 0.58);
        const dirSign = plane.speed >= 0 ? 1 : -1;
        const steerCmd = -turnInput + rudderInput * 0.65;
        plane.heading += steerCmd * 1.45 * speedDamp * dirSign * dt;
      }

      // Takeoff Rotation & Smooth Liftoff!
      if (pullBackOnRunway) {
        elevVisual = 1;
        plane.pitch = Math.min(0.26, plane.pitch + 0.95 * dt);
      } else if (plane.speed >= MAX_TAXI_SPEED * 0.96 && accelPressed && pullUpKey) {
        plane.pitch = Math.min(0.22, plane.pitch + 0.75 * dt);
      } else {
        plane.pitch *= Math.max(0, 1 - 6.0 * dt);
      }
      plane.roll *= Math.max(0, 1 - 8.0 * dt);

      plane.x += Math.sin(plane.heading) * plane.speed * dt;
      plane.z += Math.cos(plane.heading) * plane.speed * dt;
      const nextGroundY = getAircraftGroundElevation(plane.x, plane.z);

      if (plane.speed >= TAKEOFF_SPEED && plane.pitch >= 0.085) {
        plane.isAirborne = true;
        plane.vy = 3.4 + (plane.speed - TAKEOFF_SPEED) * 0.16;
        plane.y = nextGroundY + plane.vy * dt + 0.08;
        plane.throttle = Math.max(plane.throttle, 0.84);
      } else {
        plane.y = nextGroundY;
        plane.vy = 0;
      }

      // Ground River & Building Collider Checks
      if (!plane.isAirborne && isInHuronRiver(plane.x, plane.z)) {
        this._triggerCrash(plane, player, 'Ditched aircraft in the Huron River!');
        return;
      }

      if (!plane.isAirborne) {
        const hitCol = this._hitsStaticCollider(plane.x, plane.y + 0.6, plane.z, 2.8, false);
        if (hitCol) {
          if (Math.abs(plane.speed) >= 34 && !(hitCol.label && hitCol.label.includes('Border'))) {
            this._triggerCrash(plane, player, `Crashed into ${hitCol.label || 'building'}!`);
            return;
          }
          // Low-speed taxi bump: push back cleanly without soft-locking
          plane.x -= Math.sin(plane.heading) * plane.speed * dt * 1.4;
          plane.z -= Math.cos(plane.heading) * plane.speed * dt * 1.4;
          plane.speed *= -0.25;
          plane.hp = Math.max(25, plane.hp - 12);
          this.audio.playCrash(0.25);
        }
      }
    } else {
      // ======================================================================
      // IN-AIR AERODYNAMICS, AUTO-LEVELING, CEILING, AIRSPACE & LANDING
      // ======================================================================
      // 1. Throttle control
      if (wHeld || boostHeld) {
        const cap = boostHeld ? 1.0 : 0.92;
        plane.throttle = Math.min(cap, plane.throttle + 0.52 * dt);
      } else if (sHeld && plane.takeoffHoldTimer <= 0 && !pullUpKey) {
        plane.throttle = Math.max(0.16, plane.throttle - 0.48 * dt);
      } else if (!hasSplitKeys && input.forward) {
        plane.throttle = Math.min(0.95, plane.throttle + 0.5 * dt);
      } else if (!hasSplitKeys && input.backward && plane.takeoffHoldTimer <= 0 && !pullUpKey) {
        plane.throttle = Math.max(0.18, plane.throttle - 0.45 * dt);
      } else if (upArrow || downArrow) {
        // If flying purely with Arrow Keys, maintain healthy cruise power automatically
        if (plane.throttle < 0.72) {
          plane.throttle = Math.min(0.76, plane.throttle + 0.35 * dt);
        }
      }

      // 2. Pitch (Climb / Dive) with automatic aerodynamic trim leveling
      const climbCmd = pullUpKey || downArrow || (sHeld && plane.takeoffHoldTimer > 0);
      const diveCmd = pushDownKey || upArrow;

      if (climbCmd && !diveCmd) {
        elevVisual = 1;
        plane.pitch = Math.min(0.46, plane.pitch + 1.35 * dt);
      } else if (diveCmd && !climbCmd) {
        elevVisual = -1;
        plane.pitch = Math.max(-0.44, plane.pitch - 1.35 * dt);
      } else {
        // Smooth auto-pitch trim based on throttle (gentle climb at full power, level at cruise, shallow glide when throttled back!)
        let trimPitch = 0.0;
        if (plane.throttle > 0.84) {
          trimPitch = 0.045;
        } else if (plane.throttle < 0.46) {
          trimPitch = -0.095 * ((0.46 - plane.throttle) / 0.30);
        }
        plane.pitch += (trimPitch - plane.pitch) * Math.min(1, 2.2 * dt);
      }

      // 3. Soft Altitude Ceiling Cushion
      plane.ceilingWarning = plane.y >= SOFT_CEILING_Y;
      if (plane.y >= SOFT_CEILING_Y) {
        const ceilT = Math.min(1, (plane.y - SOFT_CEILING_Y) / (HARD_CEILING_Y - SOFT_CEILING_Y));
        const maxAllowedPitch = 0.22 * (1 - ceilT) - 0.08 * ceilT;
        if (plane.pitch > maxAllowedPitch) {
          plane.pitch += (maxAllowedPitch - plane.pitch) * Math.min(1, 4.5 * dt);
        }
      }

      // 4. Roll / Banking with Automatic Gentle Leveling & Coordinated Yaw
      if (turnInput !== 0) {
        const targetRoll = turnInput * 0.68; // ±39° bank
        plane.roll += (targetRoll - plane.roll) * Math.min(1, 3.3 * dt);
      } else {
        // Automatic gentle wing-leveling when no turn input is held
        const levelRoll = -rudderInput * 0.08;
        plane.roll += (levelRoll - plane.roll) * Math.min(1, 2.25 * dt);
        if (Math.abs(plane.roll) < 0.003 && rudderInput === 0) plane.roll = 0;
      }

      // Coordinated yaw from bank angle + fine rudder pedal trim [Q/E]
      const bankTurnRate = 1.18 * (0.75 + 0.25 * Math.min(1, plane.speed / 65));
      plane.heading -= Math.sin(plane.roll) * bankTurnRate * dt;
      plane.heading += rudderInput * 0.52 * dt;

      // 5. World Boundary Turn-Back Warning & Smooth ATC Auto-Turn
      const outOfAirspace =
        plane.x < AIRSPACE_WARN.minX ||
        plane.x > AIRSPACE_WARN.maxX ||
        plane.z < AIRSPACE_WARN.minZ ||
        plane.z > AIRSPACE_WARN.maxZ;
      plane.boundaryWarning = outOfAirspace;

      if (outOfAirspace) {
        // Steer & bank smoothly back toward Central Ann Arbor (35, 220)
        const desiredHeading = Math.atan2(35 - plane.x, 220 - plane.z);
        let hDiff = desiredHeading - plane.heading;
        while (hDiff > Math.PI) hDiff -= Math.PI * 2;
        while (hDiff < -Math.PI) hDiff += Math.PI * 2;

        plane.heading += Math.max(-1.65 * dt, Math.min(1.65 * dt, hDiff * 1.9 * dt));
        const autoBank = Math.max(-0.58, Math.min(0.58, -hDiff * 0.75));
        plane.roll += (autoBank - plane.roll) * Math.min(1, 3.2 * dt);
        ailVisual = autoBank > 0 ? 1 : -1;
      }

      // 6. Airspeed, Aerodynamic Lift & Stall Handling
      const maxSpd = boostHeld ? MAX_BOOST_SPEED : MAX_CRUISE_SPEED;
      const targetAirspeed = 21 + plane.throttle * (maxSpd - 21);
      // Gravity pitch coupling: diving gains airspeed, climbing trades airspeed for altitude
      const gravityAccel = -Math.sin(plane.pitch) * 20;
      plane.speed += ((targetAirspeed - plane.speed) * 1.35 + gravityAccel) * dt;
      plane.speed = Math.max(17, Math.min(MAX_BOOST_SPEED + 4, plane.speed));

      plane.isStalling = plane.speed < STALL_SPEED && plane.y > groundY + 2.5;
      if (plane.isStalling) {
        // Gentle aerodynamic nose drop to recover airspeed naturally
        plane.pitch += (-0.20 - plane.pitch) * Math.min(1, 2.2 * dt);
      }

      const liftRatio = Math.max(0, Math.min(1.08, (plane.speed - 17) / (TAKEOFF_SPEED - 17)));
      // Compensate moderate bank loss so scenic turns over campus maintain altitude smoothly
      const bankLiftFactor = 1.0 - (1.0 - Math.cos(plane.roll)) * 0.35;
      const climbVy = Math.sin(plane.pitch) * plane.speed * liftRatio * bankLiftFactor;
      const stallSink = plane.speed < TAKEOFF_SPEED
        ? -((TAKEOFF_SPEED - plane.speed) / (TAKEOFF_SPEED - 17)) * 8.5
        : 0;
      const targetVy = climbVy + stallSink;

      plane.vy += (targetVy - plane.vy) * Math.min(1, 5.2 * dt);
      if (plane.y >= HARD_CEILING_Y && plane.vy > 0) {
        plane.vy = 0;
      }

      const horizSpeed = plane.speed * Math.cos(plane.pitch);
      plane.x += Math.sin(plane.heading) * horizSpeed * dt;
      plane.z += Math.cos(plane.heading) * horizSpeed * dt;
      plane.y = Math.min(HARD_CEILING_Y, plane.y + plane.vy * dt);

      // Clamp hard outer safety box so plane can never leave rendered world
      plane.x = Math.max(AIRSPACE_HARD.minX, Math.min(AIRSPACE_HARD.maxX, plane.x));
      plane.z = Math.max(AIRSPACE_HARD.minZ, Math.min(AIRSPACE_HARD.maxZ, plane.z));

      // 7. Mid-Air Building & Tree Collisions
      const hitBuilding = this._hitsStaticCollider(plane.x, plane.y + 0.5, plane.z, 3.3, true);
      if (hitBuilding) {
        this._triggerCrash(plane, player, `Clipped ${hitBuilding.label || 'building'} in flight!`);
        return;
      }

      const hitTree = this._hitsTreeCanopy(plane.x, plane.y + 0.4, plane.z, 2.4);
      if (hitTree) {
        if (plane.speed > 34 || plane.vy < -7) {
          this._triggerCrash(plane, player, 'Crashed into Ann Arbor tree canopy!');
          return;
        }
        // Glancing slow treetop brush damages airframe & bounces upward slightly
        plane.hp -= 55 * dt * 10;
        plane.speed *= 0.82;
        plane.vy = Math.max(plane.vy, 3.5);
        this.audio.playCrash(0.35);
        if (plane.hp <= 0) {
          this._triggerCrash(plane, player, 'Wrecked airframe in tree canopy!');
          return;
        }
      }

      // 8. Touchdown / Ground & Water Impact Check
      const newGroundY = getAircraftGroundElevation(plane.x, plane.z);
      if (plane.y <= newGroundY + 0.05) {
        if (isInHuronRiver(plane.x, plane.z)) {
          this._triggerCrash(plane, player, 'Plunged into the Huron River!');
          return;
        }

        const steepDive = plane.vy < -15.5 || plane.pitch < -0.34;
        const wingStrike = Math.abs(plane.roll) > 0.66;
        if (steepDive || wingStrike) {
          this._triggerCrash(plane, player, 'Hard ground impact!');
          return;
        }

        const hardBounce = plane.vy < -9.8 || Math.abs(plane.roll) > 0.46;
        if (hardBounce) {
          plane.hp -= 65;
          this.audio.playCrash(0.55);
          if (plane.hp <= 0) {
            this._triggerCrash(plane, player, 'Collapsed landing gear on hard impact!');
            return;
          }
        } else {
          this.audio.playCurbThump(0.75);
        }

        // Smooth transition back to Ground Taxi Mode!
        plane.y = newGroundY;
        plane.vy = 0;
        plane.isAirborne = false;
        plane.isStalling = false;
        plane.pitch = 0;
        plane.roll = 0;
        plane.touchdownGraceTimer = 0.85;
        plane.throttle = Math.min(plane.throttle, 0.25);

        // Emit twin tire touchdown smoke puffs
        const sideX = Math.cos(plane.heading) * 1.38;
        const sideZ = -Math.sin(plane.heading) * 1.38;
        this.vehicleMgr.emitSmoke(plane.x + sideX, newGroundY + 0.25, plane.z + sideZ, 0xf1f5f9, 0.75, 0.45);
        this.vehicleMgr.emitSmoke(plane.x - sideX, newGroundY + 0.25, plane.z - sideZ, 0xf1f5f9, 0.75, 0.45);

        const arbSurf = isOnArbAirfieldPavement(plane.x, plane.z);
        if (arbSurf === 'runway') {
          this.onToast('Touchdown on ARB Runway 06/24! Hold [S / ↓] to brake or [F] to exit.', 'cash');
        } else if (arbSurf) {
          this.onToast('Landed at Ann Arbor Municipal Airport! Taxi or press [F] to exit.', 'cash');
        } else {
          this.onToast('Touchdown! Returning to ground taxi mode.');
        }
      }
    }

    this._syncTransform(plane, ailVisual, elevVisual, rudVisual);

    // Sync piloted player world coordinates so radar, districts, weather & camera follow seamlessly
    if (player && player.inAircraft === plane) {
      player.x = plane.x;
      player.y = plane.y;
      player.z = plane.z;
      player.heading = plane.heading;
    }
  }

  _syncTransform(plane, ailInput = 0, elevInput = 0, rudInput = 0) {
    plane.mesh.position.set(plane.x, plane.y, plane.z);
    plane.mesh.rotation.y = plane.heading;
    plane.rig.pitchGroup.rotation.x = -plane.pitch;
    plane.rig.rollGroup.rotation.z = plane.roll;

    // Articulated control surface deflections
    plane.rig.aileronL.rotation.x = ailInput * 0.36;
    plane.rig.aileronR.rotation.x = -ailInput * 0.36;
    plane.rig.elevatorPivot.rotation.x = -elevInput * 0.38;
    plane.rig.rudderPivot.rotation.y = rudInput * 0.40;
    plane.rig.noseGearPivot.rotation.y = plane.isAirborne ? 0 : rudInput * 0.42;

    if (plane.rig.contactShadow) {
      const groundY = getAircraftGroundElevation(plane.x, plane.z);
      const agl = Math.max(0, plane.y - groundY);
      updateContactShadow(plane.rig.contactShadow, agl, {
        maxHeight: 34.0,
        spreadRate: 0.025,
        forceHidden: Boolean(plane.destroyed),
      });
    }
  }

  getTelemetry(plane = this.primaryPlane) {
    if (!plane) return null;
    const groundY = getAircraftGroundElevation(plane.x, plane.z);
    const altMeters = Math.max(0, plane.y - groundY);
    const altitudeFt = Math.round(altMeters * 3.28084);
    const knots = Math.round(Math.abs(plane.speed) * 1.36);
    const mph = Math.round(Math.abs(plane.speed) * 1.45);
    const throttlePct = Math.round(Math.max(0, Math.min(1, plane.throttle)) * 100);
    const hpPct = Math.max(0, Math.min(100, (plane.hp / plane.maxHp) * 100));

    let phaseLabel = 'TAXI';
    let warningText = '';

    if (!plane.isAirborne) {
      if (plane.speed >= TAKEOFF_SPEED * 0.9) {
        phaseLabel = 'ROTATE';
      } else if (Math.abs(plane.speed) < 0.8) {
        phaseLabel = 'READY';
      } else {
        phaseLabel = 'TAXI';
      }
    } else if (plane.boundaryWarning) {
      phaseLabel = 'AIRSPACE';
      warningText = 'AIRSPACE BOUNDARY — TURNING BACK TO ANN ARBOR';
    } else if (plane.isStalling) {
      phaseLabel = 'STALL';
      warningText = 'STALL WARNING — INCREASE THROTTLE [W]';
    } else if (plane.ceilingWarning) {
      phaseLabel = 'CEILING';
      warningText = 'ALTITUDE CEILING REACHED';
    } else if (altMeters < 18 && plane.throttle < 0.45) {
      phaseLabel = 'APPROACH';
    } else {
      phaseLabel = 'IN FLIGHT';
    }

    return {
      name: plane.name,
      tailNumber: plane.tailNumber,
      knots,
      mph,
      altitudeFt,
      altMeters,
      throttlePct,
      hpPct,
      phaseLabel,
      warningText,
      isAirborne: plane.isAirborne,
      isStalling: plane.isStalling,
      readyToRotate: !plane.isAirborne && plane.speed >= TAKEOFF_SPEED * 0.9,
    };
  }
}
