import * as THREE from 'three';
import {
  NODES,
  ROADS,
  ADJACENCY,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  isInHuronRiver,
  findNearestNode,
} from './worldData.js';
import { makeLabelTexture } from './worldBuilder.js';

export const VEHICLE_TYPES = {
  wolverine_gt: {
    id: 'wolverine_gt',
    name: 'WOLVERINE GT DARK HORSE',
    bodyStyle: 'coupe',
    width: 2.38,
    length: 5.05,
    height: 1.42,
    wheelRadius: 0.41,
    maxSpeed: 80,
    accel: 49,
    brake: 62,
    turnRate: 2.65,
    mass: 1.38,
    maxHp: 185,
    color: 0x00274c,
    stripeColor: 0xffcb05,
    rimColor: 0xd4af37,
    enginePitch: 1.18,
  },
  blue_bus: {
    id: 'blue_bus',
    name: 'UM COMMUTER BLUE BUS',
    bodyStyle: 'bus',
    width: 3.25,
    length: 11.0,
    height: 3.35,
    wheelRadius: 0.54,
    maxSpeed: 50,
    accel: 26,
    brake: 40,
    turnRate: 1.65,
    mass: 4.5,
    maxHp: 400,
    color: 0x003f9e,
    stripeColor: 0xffcb05,
    rimColor: 0xcbd5e1,
    enginePitch: 0.6,
  },
  deli_van: {
    id: 'deli_van',
    name: "ZINGERMAN'S SPRINTER",
    bodyStyle: 'sprinter',
    width: 2.48,
    length: 6.1,
    height: 2.62,
    wheelRadius: 0.44,
    maxSpeed: 57,
    accel: 33,
    brake: 46,
    turnRate: 2.1,
    mass: 2.2,
    maxHp: 240,
    color: 0x14532d,
    stripeColor: 0xfde047,
    rimColor: 0x94a3b8,
    enginePitch: 0.84,
  },
  student_car: {
    id: 'student_car',
    name: 'A2 CROSSOVER / EV',
    bodyStyle: 'civilian',
    width: 2.28,
    length: 4.72,
    height: 1.54,
    wheelRadius: 0.4,
    maxSpeed: 62,
    accel: 37,
    brake: 52,
    turnRate: 2.45,
    mass: 1.25,
    maxHp: 150,
    color: 0x2563eb,
    rimColor: 0xd1d5db,
    enginePitch: 1.02,
  },
  bicycle: {
    id: 'bicycle',
    name: 'A2 BIKE LANE CRUISER',
    bodyStyle: 'scooter',
    width: 0.85,
    length: 1.95,
    height: 1.15,
    wheelRadius: 0.34,
    maxSpeed: 24,
    accel: 18,
    brake: 32,
    turnRate: 3.1,
    mass: 0.28,
    maxHp: 60,
    color: 0x10b981,
    stripeColor: 0xfef08a,
    rimColor: 0xe2e8f0,
    enginePitch: 0.4,
  },
  scooter: {
    id: 'scooter',
    name: 'SPIN E-MOPED',
    bodyStyle: 'scooter',
    width: 1.15,
    length: 2.45,
    height: 1.3,
    wheelRadius: 0.31,
    maxSpeed: 47,
    accel: 46,
    brake: 58,
    turnRate: 3.25,
    mass: 0.45,
    maxHp: 90,
    color: 0xff5a1f,
    rimColor: 0x1e293b,
    enginePitch: 1.65,
  },
  buckeye_car: {
    id: 'buckeye_car',
    name: 'SCARLET RIVAL GT',
    bodyStyle: 'coupe',
    width: 2.42,
    length: 5.05,
    height: 1.44,
    wheelRadius: 0.41,
    maxSpeed: 66,
    accel: 41,
    brake: 54,
    turnRate: 2.4,
    mass: 1.48,
    maxHp: 170,
    color: 0xb91c1c,
    stripeColor: 0xd1d5db,
    rimColor: 0x1f2937,
    enginePitch: 1.12,
  },
  vip_limo: {
    id: 'vip_limo',
    name: 'STADIUM VIP STRETCH',
    bodyStyle: 'limo',
    width: 2.52,
    length: 8.8,
    height: 1.56,
    wheelRadius: 0.42,
    maxSpeed: 66,
    accel: 37,
    brake: 48,
    turnRate: 1.85,
    mass: 2.7,
    maxHp: 320,
    color: 0x090d16,
    stripeColor: 0xffcb05,
    rimColor: 0xe2e8f0,
    enginePitch: 0.9,
  },
  police: {
    id: 'police',
    name: 'AAPD INTERCEPTOR SUV',
    bodyStyle: 'police_suv',
    width: 2.44,
    length: 5.15,
    height: 1.76,
    wheelRadius: 0.44,
    maxSpeed: 75,
    accel: 47,
    brake: 58,
    turnRate: 2.55,
    mass: 1.75,
    maxHp: 210,
    color: 0x0b0f19,
    stripeColor: 0xf8fafc,
    rimColor: 0x1e293b,
    isPolice: true,
    enginePitch: 1.16,
  },
  swat: {
    id: 'swat',
    name: 'WASHTENAW SWAT BEARCAT',
    bodyStyle: 'swat',
    width: 2.85,
    length: 6.5,
    height: 2.68,
    wheelRadius: 0.54,
    maxSpeed: 68,
    accel: 40,
    brake: 52,
    turnRate: 2.08,
    mass: 3.6,
    maxHp: 360,
    color: 0x172554,
    stripeColor: 0x93c5fd,
    rimColor: 0x0f172a,
    isPolice: true,
    enginePitch: 0.74,
  },
  snowplow: {
    id: 'snowplow',
    name: 'A2 MUNICIPAL SNOWPLOW',
    bodyStyle: 'swat',
    width: 2.88,
    length: 6.8,
    height: 2.72,
    wheelRadius: 0.54,
    maxSpeed: 54,
    accel: 31,
    brake: 46,
    turnRate: 1.95,
    mass: 4.2,
    maxHp: 380,
    color: 0xea580c,
    stripeColor: 0xfacc15,
    rimColor: 0x1e293b,
    enginePitch: 0.68,
  },
};

const CIVILIAN_PAINTS = [
  { color: 0xf8fafc, variant: 'sedan',     label: 'A2 TESLA SEDAN' },
  { color: 0x334155, variant: 'sedan',     label: 'A2 SPORT SEDAN' },
  { color: 0x2f5d3a, variant: 'crossover', label: 'SUBARU OUTBACK A2' },
  { color: 0x1d4ed8, variant: 'crossover', label: 'CROSSTREK AWD' },
  { color: 0xd97706, variant: 'crossover', label: 'CROSSTREK SUNBLAZE' },
  { color: 0x991b1b, variant: 'hatch',     label: 'STATE ST HOT-HATCH' },
  { color: 0x0284c7, variant: 'hatch',     label: 'CAMPUS EV HATCH' },
  { color: 0x64748b, variant: 'sedan',     label: 'HURON LUXURY SEDAN' },
];

// Shared automotive PBR materials
const tireRubberMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.88, metalness: 0.06 });
const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x12151c, roughness: 0.55, metalness: 0.25 });
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.92 });
const tintedGlassMat = new THREE.MeshPhysicalMaterial
  ? new THREE.MeshPhysicalMaterial({
      color: 0x0c1929,
      roughness: 0.07,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  : new THREE.MeshStandardMaterial({ color: 0x0c1929, roughness: 0.12, metalness: 0.65 });
const drlHeadlightMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
const amberLedMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

function createCarPaintMaterial(hex, matte = false) {
  if (THREE.MeshPhysicalMaterial && !matte) {
    return new THREE.MeshPhysicalMaterial({
      color: hex,
      metalness: 0.58,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
  }
  return new THREE.MeshStandardMaterial({
    color: hex,
    metalness: matte ? 0.22 : 0.5,
    roughness: matte ? 0.62 : 0.28,
  });
}

// Extrude a 2D side silhouette [(zPos, yPos), ...] into a 3D car body aligned with +Z forward!
function extrudeSideProfile(points, width, bevel = 0.11) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const depth = Math.max(0.2, width - bevel * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.88,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geom.translate(0, 0, -depth / 2);
  geom.rotateY(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

// Detailed multi-spoke alloy wheel that can both steer (yaw) and spin (pitch)!
function buildAlloyWheel(radius, width, rimHex = 0xd1d5db) {
  const steerPivot = new THREE.Group();
  const spinGroup = new THREE.Group();
  steerPivot.add(spinGroup);

  // Rubber tire
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 20),
    tireRubberMat
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  spinGroup.add(tire);

  // Recessed dark brake rotor / barrel
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, width + 0.015, 16),
    darkTrimMat
  );
  barrel.rotation.z = Math.PI / 2;
  spinGroup.add(barrel);

  // Metallic alloy outer lip & 5 spokes
  const rimMat = new THREE.MeshStandardMaterial({ color: rimHex, roughness: 0.24, metalness: 0.85 });
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.23, radius * 0.23, width + 0.04, 12),
    rimMat
  );
  hub.rotation.z = Math.PI / 2;
  spinGroup.add(hub);

  for (let s = 0; s < 5; s++) {
    const ang = (s / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.032, radius * 0.64, radius * 0.13),
      rimMat
    );
    spoke.rotation.x = ang;
    spoke.position.set(0, Math.cos(ang) * radius * 0.34, Math.sin(ang) * radius * 0.34);
    spinGroup.add(spoke);
  }

  return { steerPivot, spinGroup };
}

export function buildVehicleMesh(spec, customColor = null, variantOverride = null) {
  const root = new THREE.Group();
  // Suspension body group tilts (roll & pitch) independently above the wheels!
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bodyColor = customColor ?? spec.color;
  const isMatte = spec.id === 'swat';
  const paintMat = createCarPaintMaterial(bodyColor, isMatte);
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
  const reverseMat = new THREE.MeshBasicMaterial({ color: 0x334155 });

  const wheels = { flSteer: null, frSteer: null, spinners: [] };

  // 1. SPIN CAMPUS E-MOPED
  if (spec.bodyStyle === 'scooter') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 1.45), darkTrimMat);
    deck.position.set(0, 0.36, -0.05);
    bodyGroup.add(deck);

    // Curved front legshield fairing
    const shieldProfile = [
      [0.42, 0.34], [0.78, 0.42], [0.92, 1.08], [0.74, 1.28], [0.58, 1.22], [0.46, 0.5],
    ];
    const shield = new THREE.Mesh(extrudeSideProfile(shieldProfile, 0.62, 0.06), paintMat);
    bodyGroup.add(shield);

    // Sculpted rear tail pod + contoured 2-up saddle
    const rearPod = new THREE.Mesh(
      extrudeSideProfile([[-1.02, 0.46], [-0.08, 0.38], [0.02, 0.78], [-0.88, 0.84]], 0.64, 0.07),
      paintMat
    );
    bodyGroup.add(rearPod);

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.88), darkTrimMat);
    saddle.position.set(0, 0.86, -0.44);
    bodyGroup.add(saddle);

    // Chrome handlebars & round LED halo headlight
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 8), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.32, 0.66);
    bodyGroup.add(bar);

    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14), drlHeadlightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 1.22, 0.82);
    bodyGroup.add(lamp);

    const tailLed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.08), brakeMat);
    tailLed.position.set(0, 0.76, -1.04);
    bodyGroup.add(tailLed);

    const fw = buildAlloyWheel(spec.wheelRadius, 0.2, spec.rimColor);
    fw.steerPivot.position.set(0, spec.wheelRadius, 0.84);
    root.add(fw.steerPivot);
    const rw = buildAlloyWheel(spec.wheelRadius, 0.22, spec.rimColor);
    rw.steerPivot.position.set(0, spec.wheelRadius, -0.82);
    root.add(rw.steerPivot);
    wheels.flSteer = fw.steerPivot;
    wheels.frSteer = fw.steerPivot;
    wheels.spinners.push(fw.spinGroup, rw.spinGroup);

    return { group: root, bodyGroup, wheels, brakeMat, reverseMat, lightRed: null, lightBlue: null, policePointLight: null };
  }

  const W = spec.width;
  const L = spec.length;
  const H = spec.height;
  const hL = L / 2;

  // 2. UM MODERN LOW-FLOOR TRANSIT BLUE BUS
  if (spec.bodyStyle === 'bus') {
    const busProfile = [
      [-hL, 0.44],
      [hL - 0.35, 0.42],
      [hL, 0.62],
      [hL, 1.65],
      [hL - 0.28, H - 0.15],
      [hL - 0.65, H + 0.12],
      [-hL + 0.35, H + 0.12],
      [-hL, H - 0.08],
      [-hL, 0.44],
    ];
    const hull = new THREE.Mesh(extrudeSideProfile(busProfile, W, 0.14), paintMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    bodyGroup.add(hull);

    // Maize UM wraparound belt stripe + silver lower rub-rail
    const maizeMat = createCarPaintMaterial(0xffcb05);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, 0.32, L * 0.96), maizeMat);
    belt.position.set(0, 1.32, 0);
    bodyGroup.add(belt);

    const rubRail = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.12, L * 0.94), chromeMat);
    rubRail.position.set(0, 0.64, 0);
    bodyGroup.add(rubRail);

    // Flush dark-tinted panoramic passenger window band + vertical mullions
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 1.18, L * 0.84), tintedGlassMat);
    sideGlass.position.set(0, 2.24, -0.15);
    bodyGroup.add(sideGlass);

    for (let mz = -hL * 0.78; mz <= hL * 0.72; mz += 1.45) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 1.22, 0.12), darkTrimMat);
      mullion.position.set(0, 2.24, mz);
      bodyGroup.add(mullion);
    }

    // Curved panoramic transit windshield
    const frontWindshield = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 1.34, 0.16), tintedGlassMat);
    frontWindshield.position.set(0, 2.15, hL - 0.14);
    frontWindshield.rotation.x = -0.14;
    bodyGroup.add(frontWindshield);

    // Curb-side folding glass transit doors (on -X right side when facing +Z: wait, right-hand side of +Z forward is -X!)
    for (const dz of [hL - 1.35, -0.6]) {
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 1.18), darkTrimMat);
      doorFrame.position.set(-W / 2 - 0.01, 1.56, dz);
      bodyGroup.add(doorFrame);
      const doorPane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.95, 0.98), tintedGlassMat);
      doorPane.position.set(-W / 2 - 0.01, 1.58, dz);
      bodyGroup.add(doorPane);
    }

    // Rooftop hybrid battery / HVAC shroud
    const hvac = new THREE.Mesh(
      extrudeSideProfile([[-3.2, H + 0.1], [2.4, H + 0.1], [1.9, H + 0.44], [-2.8, H + 0.44]], W * 0.68, 0.08),
      createCarPaintMaterial(0xe2e8f0)
    );
    bodyGroup.add(hvac);

    // Amber LED Destination Matrix Header
    const busTex = makeLabelTexture('M  COMMUTER NORTH • NORTHWOOD', {
      bg: '#090d16', fg: '#fbbf24', border: '#334155', width: 512, height: 84, fontSize: 33,
    });
    const header = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.82, 0.42), new THREE.MeshBasicMaterial({ map: busTex }));
    header.position.set(0, 3.06, hL - 0.15);
    header.rotation.x = -0.12;
    bodyGroup.add(header);

    // Transit arm mirrors
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.45), darkTrimMat);
      arm.position.set(sx * (W / 2 + 0.14), 2.35, hL - 0.05);
      bodyGroup.add(arm);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.2), darkTrimMat);
      mirror.position.set(sx * (W / 2 + 0.28), 2.15, hL + 0.12);
      bodyGroup.add(mirror);
    }
  } else {
    // 3. MODERN SCULPTED CARS, CROSSOVERS, COUPES, SPRINTER VANS, LIMOS & POLICE SUVS
    const variant = variantOverride || spec.bodyStyle;

    // Build custom lower fender profile & upper tapered greenhouse profile per vehicle class!
    let lowerPts;
    let cabinPts;
    let cabinWidthRatio = 0.8;

    if (variant === 'coupe') {
      // Aggressive Mustang Dark Horse / Corvette Fastback Muscle Coupe
      lowerPts = [
        [-hL, 0.36],
        [-hL - 0.06, 0.62],
        [-hL + 0.15, 0.96],   // muscular rear haunch
        [-0.3, 0.94],
        [hL - 1.35, 0.90],    // long sculpted hood
        [hL - 0.18, 0.74],    // shark-nose upper grille
        [hL + 0.06, 0.34],    // front carbon splitter chin
        [-hL, 0.36],
      ];
      cabinPts = [
        [-hL + 0.42, 0.92],   // fastback decklid taper
        [-0.55, H + 0.04],    // low coupe roof peak
        [0.45, H + 0.02],     // windshield header
        [1.32, 0.88],         // raked A-pillar base
      ];
      cabinWidthRatio = 0.77;
    } else if (variant === 'crossover' || variant === 'police_suv') {
      // Modern Ford Explorer Interceptor / Subaru Outback Crossover SUV
      lowerPts = [
        [-hL, 0.42],
        [-hL + 0.06, 1.06],
        [hL - 1.35, 1.02],
        [hL - 0.16, 0.92],
        [hL + 0.02, 0.42],
      ];
      cabinPts = [
        [-hL + 0.22, 1.04],   // D-pillar tailgate
        [-hL + 0.52, H + 0.04],
        [0.62, H + 0.04],     // long SUV roofline
        [1.42, 1.0],          // windshield base
      ];
      cabinWidthRatio = 0.83;
    } else if (variant === 'hatch') {
      // Sporty Modern Hot-Hatchback
      lowerPts = [
        [-hL, 0.38],
        [-hL + 0.08, 0.98],
        [hL - 1.15, 0.92],
        [hL - 0.12, 0.76],
        [hL, 0.36],
      ];
      cabinPts = [
        [-hL + 0.18, 0.96],
        [-hL + 0.46, H + 0.04],
        [0.48, H + 0.03],
        [1.22, 0.9],
      ];
      cabinWidthRatio = 0.81;
    } else if (variant === 'sprinter') {
      // Mercedes Sprinter High-Roof Delivery Van
      lowerPts = [
        [-hL, 0.42],
        [-hL, 1.18],
        [hL - 1.25, 1.12],
        [hL - 0.14, 0.88],
        [hL, 0.42],
      ];
      cabinPts = [
        [-hL + 0.06, 1.15],
        [-hL + 0.16, H + 0.04],
        [1.05, H + 0.02],
        [1.92, 1.1],          // continuous sloped Sprinter windshield
      ];
      cabinWidthRatio = 0.9;
    } else if (variant === 'swat') {
      // Faceted Ballistic BearCat SWAT Tactical Truck
      lowerPts = [
        [-hL, 0.52],
        [-hL, 1.38],
        [hL - 1.45, 1.32],
        [hL - 0.1, 1.16],
        [hL + 0.08, 0.52],
      ];
      cabinPts = [
        [-hL + 0.12, 1.34],
        [-hL + 0.3, H],
        [0.95, H],
        [1.65, 1.3],
      ];
      cabinWidthRatio = 0.88;
    } else if (variant === 'limo') {
      // Executive Stretch Limousine
      lowerPts = [
        [-hL, 0.38],
        [-hL + 0.15, 0.96],
        [hL - 1.6, 0.94],
        [hL - 0.14, 0.84],
        [hL, 0.38],
      ];
      cabinPts = [
        [-hL + 0.95, 0.94],
        [-hL + 1.65, H + 0.02],
        [1.65, H + 0.02],
        [2.65, 0.92],
      ];
      cabinWidthRatio = 0.81;
    } else {
      // Default 'sedan': Modern Aero Sport Sedan (Model 3 / Audi e-tron GT fastback silhouette)
      lowerPts = [
        [-hL, 0.37],
        [-hL + 0.12, 0.96],
        [hL - 1.25, 0.9],
        [hL - 0.15, 0.74],
        [hL + 0.03, 0.36],
      ];
      cabinPts = [
        [-hL + 0.36, 0.94],
        [-0.65, H + 0.04],
        [0.48, H + 0.03],
        [1.34, 0.88],
      ];
      cabinWidthRatio = 0.79;
    }

    // Lower sculpted fender & body hull
    const lowerHull = new THREE.Mesh(extrudeSideProfile(lowerPts, W, 0.13), paintMat);
    lowerHull.castShadow = true;
    lowerHull.receiveShadow = true;
    bodyGroup.add(lowerHull);

    // Police white doors wrap on AAPD SUV
    if (variant === 'police_suv') {
      const whiteDoorMat = createCarPaintMaterial(0xf8fafc);
      const doorWrap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, 0.62, L * 0.44), whiteDoorMat);
      doorWrap.position.set(0, 0.76, -0.05);
      bodyGroup.add(doorWrap);
    }

    // Upper cabin greenhouse (body-colored pillars + recessed reflective tinted glass)
    const cabW = W * cabinWidthRatio;
    const cabinPaint = variant === 'police_suv' ? createCarPaintMaterial(0xf8fafc) : paintMat;
    const cabinShell = new THREE.Mesh(extrudeSideProfile(cabinPts, cabW, 0.09), cabinPaint);
    cabinShell.castShadow = true;
    bodyGroup.add(cabinShell);

    // Tinted glass inset slightly wider sideways for side windows & slightly longer Z for front/rear windshields!
    const sideWinPts = cabinPts.map(([z, y], idx) => [
      z + (idx === 0 ? 0.16 : idx === 3 ? -0.16 : 0),
      idx === 0 || idx === 3 ? y + 0.05 : y - 0.07,
    ]);
    if (variant !== 'sprinter') {
      const sideGlass = new THREE.Mesh(extrudeSideProfile(sideWinPts, cabW + 0.035, 0.03), tintedGlassMat);
      bodyGroup.add(sideGlass);
    }

    const frontShieldGlass = new THREE.Mesh(
      extrudeSideProfile(
        cabinPts.map(([z, y], idx) => [
          z + (idx >= 2 ? 0.035 : -0.035),
          idx === 1 || idx === 2 ? y - 0.05 : y + 0.04,
        ]),
        cabW * 0.86,
        0.02
      ),
      tintedGlassMat
    );
    bodyGroup.add(frontShieldGlass);

    // Sprinter cargo van side sliding-door panel lines & Zingerman's signage!
    if (variant === 'sprinter') {
      const vanSign = makeLabelTexture("ZINGERMAN'S DELICATESSEN", {
        bg: '#14532d', fg: '#fde047', border: '#fde047', width: 512, height: 110, fontSize: 36,
        subText: 'ANN ARBOR • KERRYTOWN • EST. 1982',
      });
      const signMat = new THREE.MeshBasicMaterial({ map: vanSign });
      for (const side of [-1, 1]) {
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.82), signMat);
        panel.position.set(side * (cabW / 2 + 0.02), 1.82, -0.45);
        panel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        bodyGroup.add(panel);
      }
      // Roof rack bars
      for (const rz of [-1.8, -0.4, 0.9]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.92, 0.07, 0.1), chromeMat);
        bar.position.set(0, H + 0.09, rz);
        bodyGroup.add(bar);
      }
    }

    // Crossover roof rails & rugged wheel-arch cladding (Subaru Ann Arbor vibe!)
    if (variant === 'crossover') {
      for (const sx of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, L * 0.52), darkTrimMat);
        rail.position.set(sx * (cabW * 0.42), H + 0.08, -0.25);
        bodyGroup.add(rail);
      }
    }

    // Coupe racing stripes, hood power scoop, front carbon splitter, & pedestal GT rear wing!
    if (variant === 'coupe' && spec.stripeColor) {
      const stripeMat = createCarPaintMaterial(spec.stripeColor);
      for (const sx of [-0.24, 0.24]) {
        const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 1.55), stripeMat);
        hoodStripe.position.set(sx, 0.92, hL - 0.95);
        hoodStripe.rotation.x = 0.09;
        bodyGroup.add(hoodStripe);

        const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 1.05), stripeMat);
        roofStripe.position.set(sx, H + 0.04, -0.05);
        bodyGroup.add(roofStripe);
      }
      // Hood air extractor scoop
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.85), darkTrimMat);
      scoop.position.set(0, 0.94, hL - 1.15);
      bodyGroup.add(scoop);

      // Front carbon chin splitter & side rocker blades
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.08, 0.45), darkTrimMat);
      splitter.position.set(0, 0.34, hL - 0.08);
      bodyGroup.add(splitter);

      // Pedestal GT Wing
      for (const sx of [-0.56, 0.56]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.26), darkTrimMat);
        strut.position.set(sx, 1.06, -hL + 0.28);
        bodyGroup.add(strut);
      }
      const airfoil = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.08, 0.38), stripeMat);
      airfoil.position.set(0, 1.21, -hL + 0.24);
      airfoil.rotation.x = 0.1;
      bodyGroup.add(airfoil);
    }

    // Front Radiator Grille & Lower Bumper Air Intake
    const grilleH = variant === 'limo' || variant === 'swat' ? 0.44 : 0.32;
    const grilleY = variant === 'coupe' ? 0.62 : 0.68;
    const grilleFrame = new THREE.Mesh(
      new THREE.BoxGeometry(W * 0.56, grilleH + 0.06, 0.1),
      variant === 'limo' ? chromeMat : darkTrimMat
    );
    grilleFrame.position.set(0, grilleY, hL - 0.02);
    bodyGroup.add(grilleFrame);

    const grilleInsert = new THREE.Mesh(new THREE.BoxGeometry(W * 0.52, grilleH, 0.12), darkTrimMat);
    grilleInsert.position.set(0, grilleY, hL - 0.01);
    bodyGroup.add(grilleInsert);

    // Police PIT Push Bumper & A-Pillar Spotlight
    if (spec.isPolice) {
      const bullbar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.54, 0.58, 0.24), darkTrimMat);
      bullbar.position.set(0, 0.64, hL + 0.1);
      bodyGroup.add(bullbar);

      const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 10), chromeMat);
      spot.rotation.x = Math.PI / 2;
      spot.position.set(cabW * 0.52, 1.24, 1.05);
      bodyGroup.add(spot);
    }

    // Side Wing Mirrors + Rocker Skirts + Dark Wheel Arch Flares
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, 0.11, L * 0.62), darkTrimMat);
    skirt.position.set(0, 0.4, 0);
    bodyGroup.add(skirt);

    for (const sx of [-1, 1]) {
      const mirrorZ = variant === 'limo' ? 2.15 : variant === 'sprinter' ? 1.45 : 0.92;
      const mirrorY = variant === 'sprinter' || variant === 'swat' ? 1.32 : 1.02;
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.08), darkTrimMat);
      stalk.position.set(sx * (cabW * 0.5 + 0.06), mirrorY, mirrorZ);
      bodyGroup.add(stalk);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.16), paintMat);
      cap.position.set(sx * (cabW * 0.5 + 0.15), mirrorY + 0.03, mirrorZ - 0.03);
      bodyGroup.add(cap);
    }

    // City of Ann Arbor Municipal Snowplow Angled Steel Blade + Roof Amber Beacon!
    if (spec.id === 'snowplow') {
      const plowBladeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.55 });
      const plowGroup = new THREE.Group();
      plowGroup.position.set(0, 0.52, hL + 0.48);
      plowGroup.rotation.y = -0.22;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(W + 0.65, 0.86, 0.18), plowBladeMat);
      const curlTop = new THREE.Mesh(new THREE.BoxGeometry(W + 0.65, 0.16, 0.32), plowBladeMat);
      curlTop.position.set(0, 0.42, -0.06);
      plowGroup.add(blade, curlTop);
      bodyGroup.add(plowGroup);

      const pushArm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.65), darkTrimMat);
      pushArm.position.set(0, 0.46, hL + 0.18);
      const amberBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.24, 10), amberLedMat);
      amberBeacon.position.set(0, H + 0.14, 0.35);
      bodyGroup.add(pushArm, amberBeacon);
    }

    // Rear Diffuser + Twin Chrome Exhaust Tips
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.16, 0.14), darkTrimMat);
    diffuser.position.set(0, 0.42, -hL + 0.02);
    bodyGroup.add(diffuser);
    for (const sx of [-W * 0.28, W * 0.28]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.24, 10), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 0.4, -hL - 0.04);
      bodyGroup.add(pipe);
    }
  }

  // Modern Wraparound LED DRL Headlights & Full-Width LED Brake Taillight Bar!
  const hlY = spec.bodyStyle === 'bus' ? 0.92 : 0.72;
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(W * 0.22, 0.16, 0.12), drlHeadlightMat);
    hl.position.set(sx * W * 0.34, hlY, hL - 0.01);
    hl.rotation.y = sx * 0.14;
    bodyGroup.add(hl);

    const turnLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.13), amberLedMat);
    turnLed.position.set(sx * W * 0.43, hlY - 0.09, hL - 0.02);
    bodyGroup.add(turnLed);
  }

  // Full-width modern LED brake bar + corner clusters + reverse lights
  const tlY = spec.bodyStyle === 'bus' ? 0.98 : 0.82;
  const ledBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.11, 0.1), brakeMat);
  ledBar.position.set(0, tlY, -hL - 0.01);
  bodyGroup.add(ledBar);

  for (const sx of [-W * 0.34, W * 0.34]) {
    const tlCluster = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.11), brakeMat);
    tlCluster.position.set(sx, tlY - 0.02, -hL - 0.015);
    bodyGroup.add(tlCluster);

    const revLight = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.11), reverseMat);
    revLight.position.set(sx * 0.75, tlY - 0.14, -hL - 0.015);
    bodyGroup.add(revLight);
  }

  // 4. MULTI-SPOKE ALLOY WHEELS (Front Steerable + All Spinning!)
  const wr = spec.wheelRadius || 0.41;
  const ww = spec.bodyStyle === 'bus' || spec.bodyStyle === 'swat' ? 0.36 : 0.28;
  const frontZ = L * 0.33;
  const rearZ = -L * 0.32;
  const trackX = W * 0.48;

  // Dark recessed wheel well arches on bodyGroup
  for (const wz of [frontZ, rearZ]) {
    const well = new THREE.Mesh(
      new THREE.CylinderGeometry(wr + 0.08, wr + 0.08, W + 0.02, 16),
      darkTrimMat
    );
    well.rotation.z = Math.PI / 2;
    well.position.set(0, wr + 0.03, wz);
    bodyGroup.add(well);
  }

  const fl = buildAlloyWheel(wr, ww, spec.rimColor);
  fl.steerPivot.position.set(trackX, wr, frontZ);
  root.add(fl.steerPivot);

  const fr = buildAlloyWheel(wr, ww, spec.rimColor);
  fr.steerPivot.position.set(-trackX, wr, frontZ);
  root.add(fr.steerPivot);

  const rl = buildAlloyWheel(wr, ww, spec.rimColor);
  rl.steerPivot.position.set(trackX, wr, rearZ);
  root.add(rl.steerPivot);

  const rr = buildAlloyWheel(wr, ww, spec.rimColor);
  rr.steerPivot.position.set(-trackX, wr, rearZ);
  root.add(rr.steerPivot);

  wheels.flSteer = fl.steerPivot;
  wheels.frSteer = fr.steerPivot;
  wheels.spinners.push(fl.spinGroup, fr.spinGroup, rl.spinGroup, rr.spinGroup);

  // 5. MODERN AERODYNAMIC VALOR POLICE LED LIGHTBAR + GRILLE STROBES + POINT LIGHT
  let lightRed = null;
  let lightBlue = null;
  let policePointLight = null;
  if (spec.isPolice) {
    const barY = H + 0.1;
    const baseMount = new THREE.Mesh(new THREE.BoxGeometry(W * 0.64, 0.07, 0.34), darkTrimMat);
    baseMount.position.set(0, barY - 0.04, 0.15);
    bodyGroup.add(baseMount);

    const redMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
    const blueMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });

    lightRed = new THREE.Group();
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, 0.11, 0.28), redMat);
    rTop.position.set(W * 0.17, barY + 0.03, 0.16);
    rTop.rotation.y = -0.12;
    lightRed.add(rTop);
    const rGrille = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.06), redMat);
    rGrille.position.set(0.24, 0.68, hL + 0.23);
    lightRed.add(rGrille);
    lightRed.userData.mat = redMat;
    bodyGroup.add(lightRed);

    lightBlue = new THREE.Group();
    const bTop = new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, 0.11, 0.28), blueMat);
    bTop.position.set(-W * 0.17, barY + 0.03, 0.16);
    bTop.rotation.y = 0.12;
    lightBlue.add(bTop);
    const bGrille = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.06), blueMat);
    bGrille.position.set(-0.24, 0.68, hL + 0.23);
    lightBlue.add(bGrille);
    lightBlue.userData.mat = blueMat;
    bodyGroup.add(lightBlue);

    if (THREE.PointLight) {
      policePointLight = new THREE.PointLight(0xff1744, 0, 26);
      policePointLight.position.set(0, barY + 0.6, 0.15);
      bodyGroup.add(policePointLight);
    }
  }

  return {
    group: root,
    bodyGroup,
    paintMat,
    wheels,
    brakeMat,
    reverseMat,
    lightRed,
    lightBlue,
    policePointLight,
  };
}

export class VehicleManager {
  constructor(scene, world, audio, onToast) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.onToast = onToast;
    this.vehicles = [];
    this.particles = [];
    this.skids = [];
    this.particleGroup = new THREE.Group();
    scene.add(this.particleGroup);

    this.weatherGrip = 1.0;
    this.weatherMode = 'clear';
    this.targetAmbientTraffic = 56;
    this.trafficStreamTimer = 0;

    // Real-time projected headlight spotlight for the player's active vehicle!
    this.playerHeadlight = THREE.SpotLight
      ? new THREE.SpotLight(0xfffbeb, 0, 58, Math.PI / 4.2, 0.45, 1.2)
      : null;
    if (this.playerHeadlight) {
      scene.add(this.playerHeadlight);
      scene.add(this.playerHeadlight.target);
    }
    this.headlightsForced = false;
  }

  spawnVehicle(typeId, x, z, heading = 0, opts = {}) {
    const baseSpec = VEHICLE_TYPES[typeId] || VEHICLE_TYPES.student_car;
    let customColor = opts.color ?? null;
    let variant = null;
    let spec = baseSpec;

    if (typeId === 'student_car' && !opts.color) {
      const pick = CIVILIAN_PAINTS[Math.floor(Math.random() * CIVILIAN_PAINTS.length)];
      customColor = pick.color;
      variant = pick.variant;
      spec = { ...baseSpec, name: pick.label };
    }

    const built = buildVehicleMesh(spec, customColor, variant);
    built.group.position.set(x, 0, z);
    built.group.rotation.y = heading;
    this.scene.add(built.group);

    const v = {
      uid: Math.random().toString(36).slice(2, 9),
      spec,
      typeId,
      mesh: built.group,
      bodyGroup: built.bodyGroup,
      paintMat: built.paintMat,
      customColor: customColor ?? baseSpec.color,
      hasWingedLivery: false,
      turboLevel: 0,
      armorLevel: 0,
      activeStuntRamp: null,
      wheels: built.wheels,
      brakeMat: built.brakeMat,
      reverseMat: built.reverseMat,
      lightRed: built.lightRed,
      lightBlue: built.lightBlue,
      policePointLight: built.policePointLight,
      x,
      y: 0,
      z,
      vy: 0,
      speed: opts.speed || 0,
      prevSpeed: opts.speed || 0,
      heading,
      steerSmooth: 0,
      bodyRoll: 0,
      bodyPitch: 0,
      isBraking: false,
      hp: opts.maxHp || spec.maxHp,
      maxHp: opts.maxHp || spec.maxHp,
      nos: 100,
      airTime: 0,
      isParked: Boolean(opts.isParked),
      hasDriver: !opts.isParked,
      isPlayerControlled: false,
      isPolice: Boolean(spec.isPolice || opts.isPolice),
      isMissionVehicle: Boolean(opts.isMissionVehicle),
      isMissionTarget: Boolean(opts.isMissionTarget),
      persistent: Boolean(opts.persistent || opts.isMissionVehicle || opts.isMissionTarget),
      isAmbientTraffic: Boolean(opts.isAmbientTraffic),
      aiStuckTimer: 0,
      aiFromNode: opts.aiFromNode || null,
      aiToNode: opts.aiToNode || null,
      sirenPhase: Math.random() * 6.28,
      destroyed: false,
      explodeTimer: 0,
    };

    this.vehicles.push(v);
    return v;
  }

  // Maize 'n' Spray Custom Tuning Helpers (Persisted in Safehouse Garages!)
  resprayVehicle(v, colorHex) {
    if (!v || !v.paintMat) return;
    v.customColor = colorHex;
    v.paintMat.color.setHex(colorHex);
  }

  applyWingedLivery(v) {
    if (!v || v.hasWingedLivery || !v.bodyGroup) return;
    v.hasWingedLivery = true;
    const W = v.spec.width;
    const L = v.spec.length;
    const H = v.spec.height;
    const maizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.25, metalness: 0.45 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.25, metalness: 0.45 });

    const liv = new THREE.Group();
    // Center Michigan Winged-Helmet Racing Spine + Flared Hood Wings!
    const roofSpine = new THREE.Mesh(new THREE.BoxGeometry(W * 0.22, 0.03, L * 0.68), maizeMat);
    roofSpine.position.set(0, H + 0.015, -L * 0.04);
    liv.add(roofSpine);

    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.34, 0.035, L * 0.24), maizeMat);
      wing.position.set(sx * W * 0.24, H * 0.68, L * 0.27);
      wing.rotation.y = sx * 0.32;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(W * 0.1, 0.04, L * 0.22), navyMat);
      trim.position.set(sx * W * 0.16, H * 0.685, L * 0.26);
      trim.rotation.y = sx * 0.32;
      liv.add(wing, trim);
    }
    v.bodyGroup.add(liv);
  }

  applyTurboUpgrade(v) {
    if (!v || v.turboLevel >= 1) return;
    v.turboLevel = 1;
    v.nos = 100;
  }

  applyHeavyArmorUpgrade(v) {
    if (!v) return;
    if (v.armorLevel < 1) {
      v.armorLevel = 1;
      v.maxHp = Math.round(v.spec.maxHp * 2.0);
    }
    v.hp = v.maxHp;
  }

  removeVehicle(v) {
    this.scene.remove(v.mesh);
    const idx = this.vehicles.indexOf(v);
    if (idx !== -1) this.vehicles.splice(idx, 1);
  }

  pickTrafficType(seed = Math.random()) {
    if (seed < 0.16) return 'blue_bus';
    if (seed < 0.26) return 'deli_van';
    if (seed < 0.39) return 'wolverine_gt';
    if (seed < 0.46) return 'scooter';
    if (seed < 0.56) return 'bicycle';
    return 'student_car';
  }

  computeRoadLaneSpawn(fromId, toId, t, type, laneChoice) {
    const na = NODES[fromId];
    const nb = NODES[toId];
    if (!na || !nb) return null;
    const edgeInfo = (ADJACENCY[fromId] || []).find((e) => e.to === toId);
    const laneStyle = edgeInfo?.road?.laneStyle || '2lane';

    let laneOffset = 3.4;
    if (laneStyle === 'bike_ave') {
      laneOffset = type === 'bicycle' ? 6.9 : type === 'scooter' ? 6.4 : 3.2;
    } else if (laneStyle === '4lane') {
      laneOffset = type === 'blue_bus' || laneChoice === 'outer' ? 5.4 : type === 'bicycle' ? 6.6 : 2.3;
    }

    const dx = nb.x - na.x;
    const dz = nb.z - na.z;
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len;
    const rz = dx / len;
    return {
      x: na.x + dx * t + rx * laneOffset,
      z: na.z + dz * t + rz * laneOffset,
      heading: Math.atan2(dx, dz),
    };
  }

  isSpawnSpotClear(x, z, minVehDist = 15) {
    if (isInHuronRiver(x, z)) return false;
    for (const v of this.vehicles) {
      if (Math.hypot(v.x - x, v.z - z) < minVehDist) return false;
    }
    for (const c of this.world.colliders) {
      if (x + 2.8 > c.minX && x - 2.8 < c.maxX && z + 2.8 > c.minZ && z - 2.8 < c.maxZ) {
        return false;
      }
    }
    return true;
  }

  spawnAmbientTrafficVehicle(fromId, toId, t = 0.5, indexHint = 0) {
    const type = this.pickTrafficType(Math.random());
    const laneChoice = indexHint % 2 === 0 ? 'inner' : 'outer';
    const pos = this.computeRoadLaneSpawn(fromId, toId, t, type, laneChoice);
    if (!pos || !this.isSpawnSpotClear(pos.x, pos.z, 13.5)) return null;

    const v = this.spawnVehicle(type, pos.x, pos.z, pos.heading, {
      aiFromNode: fromId,
      aiToNode: toId,
      speed: 19 + Math.random() * 8,
      isAmbientTraffic: true,
    });
    v.laneChoice = laneChoice;
    return v;
  }

  spawnInitialVehicles() {
    // Curb-parked & landmark vehicles distributed across ALL Ann Arbor districts!
    this.spawnVehicle('wolverine_gt', -7.2, 42, 0, { isParked: true, persistent: true });           // State St by Diag
    this.spawnVehicle('scooter', -55, 15, Math.PI / 2, { isParked: true, persistent: true });       // Nickels Arcade West Portal
    this.spawnVehicle('scooter', 14, 18, Math.PI, { isParked: true, persistent: true });            // Diag North / Kelsey Museum
    this.spawnVehicle('scooter', 15, 88, 0, { isParked: true, persistent: true });                  // Diag South / UMMA
    this.spawnVehicle('scooter', 252, -66, 0, { isParked: true, persistent: true });                // Nichols Arboretum Peony Garden Entrance
    this.spawnVehicle('blue_bus', -42, -388, Math.PI / 2, { isParked: true, persistent: true });    // Pierpont / North Campus
    this.spawnVehicle('blue_bus', -50, -557.5, Math.PI / 2, { isParked: true, persistent: true });  // Bursley Hall / Plymouth Rd
    this.spawnVehicle('wolverine_gt', 292, -373, Math.PI / 2, { isParked: true, persistent: true });// Huron Towers Fuller Ct
    this.spawnVehicle('deli_van', -148, -196, Math.PI / 2, { isParked: true, persistent: true });   // Zingerman's Deli
    this.spawnVehicle('student_car', -148, -227.2, Math.PI / 2, { isParked: true, persistent: true }); // Ann Arbor Amtrak Station
    this.spawnVehicle('wolverine_gt', -292.8, -18, 0, { isParked: true, persistent: true });        // Ashley St by Fleetwood Diner
    this.spawnVehicle('student_car', -15, -227.2, -Math.PI / 2, { isParked: true, persistent: true }); // Depot St by Gandy Dancer
    this.spawnVehicle('wolverine_gt', -69, 282, 0, { isParked: true, persistent: true });           // Big House Tailgate Lot
    this.spawnVehicle('student_car', -184, 232.8, Math.PI / 2, { isParked: true, persistent: true }); // Near Maize 'n' Spray
    // Additional Downtown Main, Ashley, South U, Medical & Stadium curb-parked cars
    this.spawnVehicle('student_car', -212.6, 15, 0, { isParked: true, persistent: true });          // S Main St Downtown (Liberty-William)
    this.spawnVehicle('wolverine_gt', -227.4, -76, Math.PI, { isParked: true, persistent: true });  // S Main St Downtown (Huron-Liberty)
    this.spawnVehicle('student_car', -212.6, 102, 0, { isParked: true, persistent: true });         // S Main St South (William-Madison)
    this.spawnVehicle('deli_van', -292.8, 102, 0, { isParked: true, persistent: true });            // S Ashley St South
    this.spawnVehicle('student_car', -155, -37.2, Math.PI / 2, { isParked: true, persistent: true }); // E Liberty St Downtown
    this.spawnVehicle('student_car', -55, 67.2, -Math.PI / 2, { isParked: true, persistent: true }); // E William St near Maynard
    this.spawnVehicle('wolverine_gt', 62, 152.2, Math.PI / 2, { isParked: true, persistent: true }); // South University Ave
    this.spawnVehicle('student_car', 127.4, -172, 0, { isParked: true, persistent: true });         // Michigan Medicine E Medical Ctr Dr
    this.spawnVehicle('student_car', 178, -487.2, Math.PI / 2, { isParked: true, persistent: true }); // North Campus Hayward St
    this.spawnVehicle('student_car', -145, 402.6, Math.PI / 2, { isParked: true, persistent: true }); // W Stadium Blvd

    // Distribute 56 moving ambient vehicles evenly across ALL road segments in Ann Arbor (not just the first 22 NODES!)
    const totalRoads = ROADS.length;
    let spawned = 0;
    // Prime stride 17 spreads cars uniformly across North Campus, Kerrytown, Downtown Main/Ashley, State/Diag, South U, Med & Stadium
    for (let pass = 0; pass < totalRoads * 2 && spawned < this.targetAmbientTraffic; pass++) {
      const roadIdx = (pass * 17) % totalRoads;
      const road = ROADS[roadIdx];
      const reverse = pass >= totalRoads || pass % 2 === 1;
      const fromId = reverse ? road.b : road.a;
      const toId = reverse ? road.a : road.b;
      const t = 0.22 + ((pass * 0.37) % 0.56);
      if (this.spawnAmbientTrafficVehicle(fromId, toId, t, spawned)) {
        spawned++;
      }
    }
  }

  maintainAmbientTraffic(dt, playerState) {
    if (!playerState) return;
    this.trafficStreamTimer += dt;
    if (this.trafficStreamTimer < 0.7) return;
    this.trafficStreamTimer = 0;

    let activeCount = 0;
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.isPlayerControlled) {
        v.isAmbientTraffic = false; // once driven by player, keep nearby instead of auto-recycling
        continue;
      }
      if (!v.isAmbientTraffic || v.persistent || v.isPolice || v.isMissionVehicle || v.isMissionTarget) {
        continue;
      }
      if (v.destroyed) continue;

      const dPlayer = Math.hypot(v.x - playerState.x, v.z - playerState.z);
      if (dPlayer > 290) {
        // Recycle distant off-screen traffic into the active ring around the player!
        this.removeVehicle(v);
        continue;
      }
      activeCount++;
    }

    if (activeCount >= this.targetAmbientTraffic) return;

    // Candidate road segments 80m–225m around the player (outside direct pop-in view, inside active neighborhood!)
    const nearbyRoads = [];
    for (const r of ROADS) {
      const na = NODES[r.a];
      const nb = NODES[r.b];
      const mx = (na.x + nb.x) * 0.5;
      const mz = (na.z + nb.z) * 0.5;
      const d = Math.hypot(mx - playerState.x, mz - playerState.z);
      if (d >= 80 && d <= 235) {
        nearbyRoads.push(r);
      }
    }
    const pool = nearbyRoads.length > 0 ? nearbyRoads : ROADS;

    const toSpawn = Math.min(4, this.targetAmbientTraffic - activeCount);
    for (let k = 0; k < toSpawn; k++) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const road = pool[Math.floor(Math.random() * pool.length)];
        const rev = Math.random() < 0.5;
        const fromId = rev ? road.b : road.a;
        const toId = rev ? road.a : road.b;
        const t = 0.2 + Math.random() * 0.6;
        const na = NODES[fromId];
        const nb = NODES[toId];
        const sx = na.x + (nb.x - na.x) * t;
        const sz = na.z + (nb.z - na.z) * t;
        if (Math.hypot(sx - playerState.x, sz - playerState.z) < 72) continue;

        if (this.spawnAmbientTrafficVehicle(fromId, toId, t, activeCount + k)) {
          activeCount++;
          break;
        }
      }
    }
  }

  emitSmoke(x, y, z, color = 0xd1d5db, scale = 0.85, life = 0.55) {
    if (this.particles.length > 100) return;
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(scale * 0.52, 7, 7),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 })
    );
    m.position.set(x, y, z);
    this.particleGroup.add(m);
    this.particles.push({
      mesh: m,
      vy: 2.2 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 2.8,
      vz: (Math.random() - 0.5) * 2.8,
      age: 0,
      life,
    });
  }

  emitSkidMarks(v) {
    if (this.skids.length > 110 || v.spec.bodyStyle === 'scooter') return;
    const rearZ = -v.spec.length * 0.3;
    const halfW = v.spec.width * 0.42;
    const sinH = Math.sin(v.heading);
    const cosH = Math.cos(v.heading);
    for (const side of [-1, 1]) {
      const wx = v.x + sinH * rearZ - cosH * (side * halfW);
      const wz = v.z + cosH * rearZ + sinH * (side * halfW);
      const mark = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 1.35),
        new THREE.MeshBasicMaterial({ color: 0x111317, transparent: true, opacity: 0.55 })
      );
      mark.rotation.x = -Math.PI / 2;
      mark.rotation.z = -v.heading;
      mark.position.set(wx, 0.13, wz);
      this.particleGroup.add(mark);
      this.skids.push({ mesh: mark, age: 0 });
    }
  }

  damageVehicle(v, amount, sourceIsPlayer = false, onCrime = null) {
    if (v.destroyed) return;
    v.hp -= amount;
    if (v.hp <= 0) {
      v.hp = 0;
      v.destroyed = true;
      v.speed = 0;
      if (v.policePointLight) v.policePointLight.intensity = 0;
      v.mesh.traverse((child) => {
        if (child.isMesh && child.material && child.material.color) {
          child.material = child.material.clone();
          child.material.color.setHex(0x232529);
        }
      });
      for (let k = 0; k < 16; k++) {
        this.emitSmoke(
          v.x + (Math.random() - 0.5) * 3.8,
          1.1 + Math.random() * 2.2,
          v.z + (Math.random() - 0.5) * 3.8,
          k % 2 === 0 ? 0xff5a00 : 0xfacc15,
          1.8,
          1.05
        );
      }
      this.audio.playExplosion();
      if (sourceIsPlayer && onCrime && !v.isMissionTarget) {
        if (v.isPolice) {
          onCrime(1.8, 'WRECKED AAPD INTERCEPTOR!', { isAgainstPolice: true, maxStars: 5 });
        } else {
          onCrime(0.55, 'VEHICLE WRECKED!', { maxStars: 2 });
        }
      }
    }
  }

  update(dt, input, playerState, onCrime) {
    // Stream & recycle distant ambient traffic so every Ann Arbor district stays lively!
    this.maintainAmbientTraffic(dt, playerState);

    // Fade particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particleGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.material.opacity = 0.72 * (1 - p.age / p.life);
    }

    // Fade asphalt tire skid marks
    for (let i = this.skids.length - 1; i >= 0; i--) {
      const sk = this.skids[i];
      sk.age += dt;
      if (sk.age > 8) {
        this.particleGroup.remove(sk.mesh);
        this.skids.splice(i, 1);
      } else if (sk.age > 5) {
        sk.mesh.material.opacity = 0.55 * (1 - (sk.age - 5) / 3);
      }
    }

    let activePlayerCar = null;

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];

      if (v.destroyed) {
        v.explodeTimer += dt;
        if (Math.random() < 0.25) {
          this.emitSmoke(v.x, 1.3, v.z, 0x374151, 1.1, 0.85);
        }
        if (!v.isPlayerControlled && !v.persistent && v.explodeTimer > 14) {
          this.removeVehicle(v);
        }
        continue;
      }

      if (v.hp < v.maxHp * 0.38 && Math.random() < 0.3) {
        this.emitSmoke(v.x, 1.15, v.z, v.hp < v.maxHp * 0.18 ? 0xf97316 : 0x9ca3af, 0.85, 0.5);
      }

      // Police Valor LED lightbar + grille strobes + environment PointLight!
      if (v.isPolice && v.lightRed && v.lightBlue) {
        v.sirenPhase += dt * 16;
        const active = v.isPlayerControlled || playerState.wantedLevel > 0 || v.aiChase;
        const rOn = active && Math.sin(v.sirenPhase) > 0;
        const bOn = active && !rOn;
        v.lightRed.userData.mat.color.setHex(rOn ? 0xff1744 : 0x3f0b14);
        v.lightBlue.userData.mat.color.setHex(bOn ? 0x38bdf8 : 0x111f42);
        if (v.policePointLight) {
          v.policePointLight.intensity = active ? 2.6 : 0;
          v.policePointLight.color.setHex(rOn ? 0xff1744 : 0x2563eb);
        }
      }

      v.prevSpeed = v.speed;
      v.isBraking = false;

      if (v.isPlayerControlled) {
        activePlayerCar = v;
        this.updatePlayerVehicle(v, dt, input, playerState);
      } else if (v.isPolice && v.aiChase) {
        this.updatePoliceAi(v, dt, playerState);
      } else if (v.isMissionTarget && v.aiFlee) {
        this.updateRivalAi(v, dt);
      } else if (v.hasDriver && !v.isParked) {
        this.updateTrafficAi(v, dt, playerState);
      } else {
        v.speed *= Math.max(0, 1 - 3.2 * dt);
        v.steerSmooth *= Math.max(0, 1 - 8 * dt);
        if (Math.abs(v.speed) > 0.05 || Math.abs(v.bodyRoll) > 0.002 || Math.abs(v.bodyPitch) > 0.002) {
          this.integrateVehicleMotion(v, dt, false, null);
        }
      }

      // Dynamic LED Brake Lights & Reverse Lights!
      if (v.brakeMat) {
        v.brakeMat.color.setHex(v.isBraking ? 0xff1744 : 0x7f1d1d);
      }
      if (v.reverseMat) {
        v.reverseMat.color.setHex(v.speed < -0.8 ? 0xf8fafc : 0x27272a);
      }
    }

    // Update projected vehicle headlight beam on the street ahead!
    if (this.playerHeadlight) {
      if (activePlayerCar) {
        const fx = Math.sin(activePlayerCar.heading);
        const fz = Math.cos(activePlayerCar.heading);
        const frontOffset = activePlayerCar.spec.length * 0.48;
        this.playerHeadlight.position.set(
          activePlayerCar.x + fx * frontOffset,
          activePlayerCar.y + 1.05,
          activePlayerCar.z + fz * frontOffset
        );
        this.playerHeadlight.target.position.set(
          activePlayerCar.x + fx * 34,
          0,
          activePlayerCar.z + fz * 34
        );
        this.playerHeadlight.target.updateMatrixWorld();
        this.playerHeadlight.intensity = this.headlightsForced ? 42 : 12;
      } else {
        this.playerHeadlight.intensity = 0;
      }
    }

    // Vehicle-to-vehicle collisions
    for (let i = 0; i < this.vehicles.length; i++) {
      const a = this.vehicles[i];
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const b = this.vehicles[j];
        if (Math.abs(a.y - b.y) > 2.4) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const minDist = (a.spec.width + b.spec.width) * 0.46 + (a.spec.length + b.spec.length) * 0.22;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.001 && dist < minDist) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = minDist - dist;
          const totalMass = a.spec.mass + b.spec.mass;
          const pushA = (b.spec.mass / totalMass) * overlap;
          const pushB = (a.spec.mass / totalMass) * overlap;

          a.x -= nx * pushA;
          a.z -= nz * pushA;
          b.x += nx * pushB;
          b.z += nz * pushB;

          const relSpeed = Math.abs(a.speed - b.speed);
          if (relSpeed > 14) {
            const impact = (relSpeed - 12) * 0.45;
            this.damageVehicle(a, impact * (b.spec.mass / a.spec.mass) * 0.45, b.isPlayerControlled, onCrime);
            this.damageVehicle(b, impact * (a.spec.mass / b.spec.mass) * 0.45, a.isPlayerControlled, onCrime);
            if (a.isPlayerControlled || b.isPlayerControlled) {
              this.audio.playCrash(Math.min(1, relSpeed / 55));
              this.emitSmoke((a.x + b.x) / 2, 0.9, (a.z + b.z) / 2, 0xfef08a, 0.7, 0.3);
              if ((a.isPolice || b.isPolice) && relSpeed > 34 && onCrime) {
                onCrime(1.0, 'RAMMED AAPD PATROL!', { isAgainstPolice: true, isRammingCop: true, maxStars: 2 });
              }
            }
          }
          a.speed *= 0.84;
          b.speed *= 0.84;
          a.mesh.position.set(a.x, a.y, a.z);
          b.mesh.position.set(b.x, b.y, b.z);
        }
      }
    }
  }

  updatePlayerVehicle(v, dt, input, playerState) {
    const spec = v.spec;
    const grip = this.weatherGrip || 1.0;
    const turboSpeedMult = v.turboLevel ? 1.18 : 1.0;
    const turboAccelMult = v.turboLevel ? 1.25 : 1.0;
    const isPunctured = (v.puncturedTimer || 0) > 0;
    if (isPunctured) {
      v.puncturedTimer = Math.max(0, v.puncturedTimer - dt);
    }
    const punctureMult = isPunctured ? 0.5 : 1.0;
    let maxSpd = spec.maxSpeed * turboSpeedMult * punctureMult;
    let accel = spec.accel * turboAccelMult * (0.85 + 0.15 * grip) * (isPunctured ? 0.6 : 1.0);
    const effectiveBrake = spec.brake * grip * (isPunctured ? 0.72 : 1.0);

    const boosting = input.sprint && input.forward && v.nos > 4;
    if (boosting) {
      maxSpd *= 1.32;
      accel *= 1.65;
      v.nos = Math.max(0, v.nos - 34 * dt);
      if (Math.random() < 0.7) {
        const bx = v.x - Math.sin(v.heading) * (spec.length / 2 + 0.3);
        const bz = v.z - Math.cos(v.heading) * (spec.length / 2 + 0.3);
        this.emitSmoke(bx, v.y + 0.45, bz, 0x38bdf8, 0.62, 0.2);
      }
    } else {
      v.nos = Math.min(100, v.nos + (v.turboLevel ? 26 : 14) * dt);
    }

    if (input.forward) {
      if (v.speed < -0.5) {
        v.speed += effectiveBrake * dt;
        v.isBraking = true;
      } else {
        v.speed = Math.min(maxSpd, v.speed + accel * dt);
      }
    } else if (input.backward) {
      if (v.speed > 0.5) {
        v.speed -= effectiveBrake * dt;
        v.isBraking = true;
      } else {
        v.speed = Math.max(-maxSpd * 0.42, v.speed - accel * 0.78 * dt);
      }
    } else {
      const drag = 13.5 * grip * dt;
      if (Math.abs(v.speed) <= drag) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * drag;
    }

    // Smooth analog-feel steering interpolation & self-centering
    const rawSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const steerResponse = rawSteer !== 0 ? 9.5 : 12.5;
    v.steerSmooth += (rawSteer - v.steerSmooth) * Math.min(1, steerResponse * dt);

    // Handbrake drift [Space] (plus slick snow/rain powerslides!)
    let turnMult = grip < 0.85 && Math.abs(rawSteer) > 0.5 && Math.abs(v.speed) > 22 ? 1.24 : 1.0;
    if (input.jump && v.y <= 0.1) {
      v.speed *= Math.max(0, 1 - 2.5 * grip * dt);
      v.isBraking = true;
      turnMult = grip < 0.8 ? 1.72 : 1.5;
      if (Math.abs(v.speed) > 17) {
        this.audio.playScreech();
        this.emitSkidMarks(v);
        if (Math.random() < 0.6) {
          const sprayHex = this.weatherMode === 'snow' ? 0xf8fafc : this.weatherMode === 'rain' ? 0xbae6fd : 0xe5e7eb;
          this.emitSmoke(
            v.x - Math.sin(v.heading) * (spec.length * 0.32),
            0.25,
            v.z - Math.cos(v.heading) * (spec.length * 0.32),
            sprayHex,
            0.78,
            0.4
          );
        }
      }
    }

    // High-speed subtle steering damping so cars feel planted at 110 MPH and agile at low speeds!
    if (Math.abs(v.speed) > 0.8) {
      const dir = Math.sign(v.speed);
      const lowSpeedRamp = Math.min(1, Math.abs(v.speed) / 14);
      const highSpeedStability = 1 - Math.min(0.28, (Math.abs(v.speed) / 95) * 0.28);
      v.heading += v.steerSmooth * spec.turnRate * turnMult * lowSpeedRamp * highSpeedStability * dir * dt;
    }

    // Unique Stunt Ramp launch check (triggers GTA slow-motion cinematic camera!)
    if (v.y <= 0.25 && v.speed > 24) {
      for (const ramp of this.world.ramps) {
        if (Math.hypot(v.x - ramp.x, v.z - ramp.z) < ramp.radius) {
          const launchScale = ramp.boostVy > 22
            ? Math.min(1.45, Math.max(0.92, v.speed / 42))
            : Math.min(1.38, v.speed / 46);
          v.vy = ramp.boostVy * launchScale;
          v.y = 0.48;
          v.activeStuntRamp = ramp;
          this.audio.playJump();
          if (playerState?.onStuntLaunch) {
            playerState.onStuntLaunch(v, ramp);
          }
          break;
        }
      }
    }

    this.integrateVehicleMotion(v, dt, true, playerState);
  }

  integrateVehicleMotion(v, dt, isPlayer, playerState) {
    const fx = Math.sin(v.heading);
    const fz = Math.cos(v.heading);

    v.x += fx * v.speed * dt;
    v.z += fz * v.speed * dt;

    // Spin wheels & pivot front wheels!
    const wr = v.spec.wheelRadius || 0.41;
    if (v.wheels) {
      const spinDelta = (v.speed * dt) / wr;
      for (const sp of v.wheels.spinners) {
        sp.rotation.x += spinDelta;
      }
      const steerAngle = v.steerSmooth * 0.44;
      if (v.wheels.flSteer) v.wheels.flSteer.rotation.y = steerAngle;
      if (v.wheels.frSteer) v.wheels.frSteer.rotation.y = steerAngle;
    }

    // Realistic active suspension body roll (cornering G) & pitch (acceleration squat / brake dive)!
    if (v.bodyGroup) {
      const accelG = dt > 0.001 ? (v.speed - v.prevSpeed) / dt : 0;
      const targetPitch = v.y > 0.05
        ? -Math.max(-0.32, Math.min(0.32, v.vy * 0.02))
        : Math.max(-0.055, Math.min(0.065, -accelG * 0.0012));
      const lateralG = v.steerSmooth * (v.speed / 55);
      const targetRoll = Math.max(-0.085, Math.min(0.085, lateralG * 0.055));

      v.bodyPitch += (targetPitch - v.bodyPitch) * Math.min(1, 11 * dt);
      v.bodyRoll += (targetRoll - v.bodyRoll) * Math.min(1, 10 * dt);
      v.bodyGroup.rotation.x = v.bodyPitch;
      v.bodyGroup.rotation.z = v.bodyRoll;
    }

    // Vertical stunt physics
    if (v.y > 0 || v.vy > 0) {
      v.airTime += dt;
      v.y += v.vy * dt;
      v.vy -= 34 * dt;
      if (v.y <= 0) {
        v.y = 0;
        v.vy = 0;
        v.bodyPitch = 0.05; // landing suspension compression bounce!
        if (isPlayer && playerState) {
          const finishedRamp = v.activeStuntRamp;
          v.activeStuntRamp = null;
          if (playerState.onStuntLand) {
            playerState.onStuntLand(v, finishedRamp, v.airTime);
          } else if (v.airTime > 0.75) {
            const bonus = Math.round(v.airTime * 220);
            playerState.cash += bonus;
            this.audio.playCash();
            this.onToast(`STUNT JUMP LANDED! +$${bonus}`, 'cash');
          }
        }
        v.airTime = 0;
      }
    }

    // Huron River plunge check
    if (v.y <= 0.15 && isInHuronRiver(v.x, v.z)) {
      if (isPlayer && playerState && playerState.onRiverSplash) {
        playerState.onRiverSplash(v);
        return;
      } else {
        v.z = v.z < RIVER_Z ? RIVER_Z - RIVER_HALF_WIDTH - 6 : RIVER_Z + RIVER_HALF_WIDTH + 6;
        v.speed = 0;
      }
    }

    // Building & wall AABB collisions with smooth sliding
    const r = Math.max(v.spec.width, v.spec.length * 0.72) * 0.5;
    for (const c of this.world.colliders) {
      if (v.y > c.height) continue;
      const closestX = Math.max(c.minX, Math.min(v.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(v.z, c.maxZ));
      const dx = v.x - closestX;
      const dz = v.z - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < r * r) {
        const d = Math.sqrt(dSq) || 0.001;
        const nx = dx / d;
        const nz = dz / d;
        v.x = closestX + nx * (r + 0.05);
        v.z = closestZ + nz * (r + 0.05);

        if (Math.abs(v.speed) > 22 && isPlayer) {
          this.audio.playCrash(Math.min(0.8, Math.abs(v.speed) / 65));
          this.damageVehicle(v, (Math.abs(v.speed) - 20) * 0.22, false);
        }
        v.speed *= 0.65;
      }
    }

    // Smash street props
    if (Math.abs(v.speed) > 6) {
      for (const p of this.world.props) {
        if (p.knocked) continue;
        if (Math.hypot(v.x - p.x, v.z - p.z) < r + 0.7) {
          p.knocked = true;
          p.vx = fx * Math.max(14, Math.abs(v.speed) * 0.7) + (Math.random() - 0.5) * 6;
          p.vz = fz * Math.max(14, Math.abs(v.speed) * 0.7) + (Math.random() - 0.5) * 6;
          p.vy = 8 + Math.random() * 6;
          if (isPlayer) this.audio.playCrash(0.22);
        }
      }
    }

    v.mesh.position.set(v.x, v.y, v.z);
    v.mesh.rotation.y = v.heading;
  }

  updateTrafficAi(v, dt, playerState) {
    if (!v.aiToNode || !NODES[v.aiToNode]) {
      const near = findNearestNode(v.x, v.z);
      const edges = ADJACENCY[near] || [];
      if (!edges.length) return;
      v.aiFromNode = near;
      v.aiToNode = edges[0].to;
    }

    const from = NODES[v.aiFromNode] || { x: v.x, z: v.z };
    const to = NODES[v.aiToNode];
    const edgeInfo = (ADJACENCY[v.aiFromNode] || []).find((e) => e.to === v.aiToNode);
    const laneStyle = edgeInfo?.road?.laneStyle || '2lane';

    let laneOffset = 3.4;
    if (laneStyle === 'bike_ave') {
      // Keep cars cleanly inside travel lane; campus scooters ride inside the painted green bike lane!
      laneOffset = v.typeId === 'scooter' ? 6.6 : 3.2;
    } else if (laneStyle === '4lane') {
      laneOffset = v.typeId === 'blue_bus' || v.laneChoice === 'outer' ? 5.5 : 2.3;
    }

    const rdx = to.x - from.x;
    const rdz = to.z - from.z;
    const rLen = Math.hypot(rdx, rdz) || 1;
    const rx = -rdz / rLen;
    const rz = rdx / rLen;

    const tx = to.x + rx * laneOffset;
    const tz = to.z + rz * laneOffset;
    const dx = tx - v.x;
    const dz = tz - v.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 7.5) {
      const prev = v.aiFromNode;
      v.aiFromNode = v.aiToNode;
      const options = ADJACENCY[v.aiFromNode].filter((e) => e.to !== prev);
      const pool = options.length ? options : ADJACENCY[v.aiFromNode];
      // Anti-bunching: prefer outgoing blocks that have fewer AI cars already queued on them!
      let bestPool = pool;
      if (pool.length > 1) {
        let minLoad = Infinity;
        const loads = pool.map((edge) => {
          let count = 0;
          for (const ov of this.vehicles) {
            if (ov !== v && ov.aiFromNode === v.aiFromNode && ov.aiToNode === edge.to) count++;
          }
          if (count < minLoad) minLoad = count;
          return count;
        });
        const leastBusy = pool.filter((_, idx) => loads[idx] <= minLoad + 1);
        if (leastBusy.length) bestPool = leastBusy;
      }
      v.aiToNode = bestPool[Math.floor(Math.random() * bestPool.length)].to;
    }

    const desiredHeading = Math.atan2(dx, dz);
    let diff = desiredHeading - v.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turnDelta = Math.max(-v.spec.turnRate * dt, Math.min(v.spec.turnRate * dt, diff * 3.4 * dt));
    v.heading += turnDelta;
    v.steerSmooth = Math.max(-1, Math.min(1, diff * 1.4));

    let targetSpd = v.spec.maxSpeed * 0.44;
    const fx = Math.sin(v.heading);
    const fz = Math.cos(v.heading);

    const pdx = playerState.x - v.x;
    const pdz = playerState.z - v.z;
    const pDist = Math.hypot(pdx, pdz);
    const playerBlockingAhead = pDist < 12.5 && (pdx * fx + pdz * fz) > pDist * 0.72;
    if (playerBlockingAhead) {
      targetSpd = 0;
    }

    for (const other of this.vehicles) {
      if (other === v || other.destroyed) continue;
      // Never permanently stop behind curb-parked vehicles unless directly in our 1.7m bumper path!
      const odx = other.x - v.x;
      const odz = other.z - v.z;
      const fwd = odx * fx + odz * fz;
      if (fwd <= 1.2 || fwd >= 14.0) continue;
      const lat = Math.abs(-odx * fz + odz * fx);

      if (other.isParked || !other.hasDriver) {
        if (lat < 1.65 && fwd < 6.8 && !other.isPlayerControlled) {
          targetSpd = Math.min(targetSpd, 6);
        } else if (other.isPlayerControlled && lat < 2.2 && fwd < 11.5) {
          targetSpd = 0;
          break;
        }
        continue;
      }

      if (lat > 2.35) continue; // adjacent or opposite lane — keep flowing smoothly!

      const headingAlign = Math.cos(v.heading - other.heading);
      if (headingAlign > 0.25) {
        // Same-lane car following: match lead vehicle speed smoothly, stop cleanly at close gap
        if (fwd < 6.8) {
          targetSpd = 0;
          break;
        }
        targetSpd = Math.min(targetSpd, Math.max(4, other.speed * 0.9));
      } else if (headingAlign > -0.45 && fwd < 9.5) {
        // Cross-traffic at 4-way intersection: deterministic UID tie-breaker prevents mutual deadlock!
        if (v.uid < other.uid) {
          targetSpd = 0;
          break;
        }
      }
    }

    // Stuck-traffic watchdog: if blocked > 3.8s (not by the player), route onto a clear outgoing lane
    if (!playerBlockingAhead && Math.abs(v.speed) < 1.5) {
      v.aiStuckTimer = (v.aiStuckTimer || 0) + dt;
      if (v.aiStuckTimer > 3.8) {
        v.aiStuckTimer = 0;
        const near = findNearestNode(v.x, v.z);
        const edges = ADJACENCY[near] || [];
        if (edges.length) {
          v.aiFromNode = near;
          v.aiToNode = edges[Math.floor(Math.random() * edges.length)].to;
          v.heading = Math.atan2(NODES[v.aiToNode].x - v.x, NODES[v.aiToNode].z - v.z);
          v.speed = 12;
        }
      }
    } else {
      v.aiStuckTimer = 0;
    }

    if (v.speed < targetSpd) {
      v.speed = Math.min(targetSpd, v.speed + v.spec.accel * 0.55 * dt);
    } else {
      if (v.speed - targetSpd > 2) v.isBraking = true;
      v.speed = Math.max(targetSpd, v.speed - v.spec.brake * 0.8 * dt);
    }

    this.integrateVehicleMotion(v, dt, false, null);
  }

  updateRivalAi(v, dt) {
    if (!v.aiToNode) {
      const near = findNearestNode(v.x, v.z);
      v.aiFromNode = near;
      v.aiToNode = ADJACENCY[near][0].to;
    }
    const to = NODES[v.aiToNode];
    const dx = to.x - v.x;
    const dz = to.z - v.z;
    if (Math.hypot(dx, dz) < 10) {
      const prev = v.aiFromNode;
      v.aiFromNode = v.aiToNode;
      const opts = ADJACENCY[v.aiFromNode].filter((e) => e.to !== prev);
      const pool = opts.length ? opts : ADJACENCY[v.aiFromNode];
      pool.sort((a, b) => NODES[b.to].z - NODES[a.to].z);
      v.aiToNode = Math.random() < 0.7 ? pool[0].to : pool[Math.floor(Math.random() * pool.length)].to;
    }
    const desired = Math.atan2(dx, dz);
    let diff = desired - v.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    v.heading += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff * 4 * dt));
    v.steerSmooth = Math.max(-1, Math.min(1, diff * 1.6));
    v.speed = Math.min(v.spec.maxSpeed * 0.78, v.speed + v.spec.accel * dt);
    this.integrateVehicleMotion(v, dt, false, null);
  }

  updatePoliceAi(v, dt, playerState) {
    let tx = playerState.x;
    let tz = playerState.z;

    const copNorth = v.z < RIVER_Z;
    const playerNorth = playerState.z < RIVER_Z;
    if (copNorth !== playerNorth) {
      const bridgeX = Math.abs(v.x - (-110)) < Math.abs(v.x - 240) ? -110 : 240;
      if (Math.abs(v.x - bridgeX) > 10) {
        tx = bridgeX;
        tz = copNorth ? -380 : -220;
      } else {
        tx = bridgeX;
        tz = playerNorth ? -385 : -215;
      }
    }

    const dx = tx - v.x;
    const dz = tz - v.z;
    const dist = Math.hypot(dx, dz);

    const desired = Math.atan2(dx, dz);
    let diff = desired - v.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    v.heading += Math.max(-v.spec.turnRate * 1.15 * dt, Math.min(v.spec.turnRate * 1.15 * dt, diff * 4.2 * dt));
    v.steerSmooth = Math.max(-1, Math.min(1, diff * 1.7));

    const maxChaseSpeed = v.spec.maxSpeed * (0.84 + playerState.wantedLevel * 0.05);
    const targetSpeed = dist < 5 && !playerState.inVehicle ? 6 : maxChaseSpeed;
    if (v.speed < targetSpeed) {
      v.speed = Math.min(targetSpeed, v.speed + v.spec.accel * dt);
    } else {
      v.isBraking = true;
      v.speed = Math.max(targetSpeed, v.speed - v.spec.brake * dt);
    }

    v.stuckTimer = (v.stuckTimer || 0) + (Math.abs(v.speed) < 3 ? dt : -dt);
    v.stuckTimer = Math.max(0, v.stuckTimer);
    if (v.stuckTimer > 1.4) {
      v.speed = -20;
      v.heading += 1.1;
      v.stuckTimer = 0;
    }

    this.integrateVehicleMotion(v, dt, false, null);
  }

  findNearestJackableVehicle(px, pz, maxDist = 6.2) {
    let best = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      const d = Math.hypot(v.x - px, v.z - pz) - Math.max(v.spec.width, v.spec.length) * 0.35;
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }
}
