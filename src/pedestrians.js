import * as THREE from 'three';
import { buildRealisticCharacter, animateCharacterRig } from './characterModel.js';
import {
  NODES,
  ROADS,
  ADJACENCY,
  ROAD_WIDTH,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  INTERSECTION_INFO_CACHE,
  isInHuronRiver,
  getSurfaceElevation,
  findNearestNode,
  isPointOnRoadAsphalt,
  pushPointOffRoadAsphalt,
} from './worldData.js';
import { getPedestrianWalkSignal } from './streetscape.js';

const SIDEWALK_TRACK_OFFSET = 10.6;
const CROSSWALK_CENTER_OFFSET = ROAD_WIDTH * 0.5 + 1.35; // 9.35m, aligned with painted ladder crosswalks
const CURB_WAIT_OFFSET = ROAD_WIDTH * 0.5 + 0.85;        // 8.85m, right on the yellow ADA tactile ramp
const JAYWALK_CHANCE = 0.04;                             // ~4% rare Ann Arbor jaywalker chance on quiet mid-blocks

// District-aware realistic UM & Ann Arbor NPC outfit presets!
function makePresetForArchetype(kind) {
  switch (kind) {
    case 'varsity':
      return {
        archetype: 'varsity',
        shirtColor: 0x00274c,
        sleeveColor: 0xfef08a,
        trimColor: 0xffcb05,
        pantsColor: 0x1e293b,
        shoeColor: 0xf8fafc,
        hairStyle: Math.random() < 0.45 ? 'cap' : Math.random() < 0.35 ? 'ponytail' : 'short',
        hasSunglasses: Math.random() < 0.32,
        hasBackpack: Math.random() < 0.4,
        backpackColor: 0x0f172a,
        propType: Math.random() < 0.3 ? 'phone' : 'none',
        heightScale: 1.02 + Math.random() * 0.06,
        buildScale: 1.04,
        baseSpeed: 3.3,
      };
    case 'professor':
      return {
        archetype: 'professor',
        shirtColor: [0x57534e, 0x44403c, 0x78350f, 0x1e293b][Math.floor(Math.random() * 4)],
        trimColor: 0xb91c1c,
        pantsColor: 0x292524,
        shoeColor: 0x451a03,
        footwearStyle: 'boot',
        hairStyle: Math.random() < 0.5 ? 'short' : 'bun',
        hasGlasses: true,
        propType: Math.random() < 0.7 ? 'briefcase' : 'coffee',
        heightScale: 0.97 + Math.random() * 0.07,
        baseSpeed: 2.7,
      };
    case 'medic':
      return {
        archetype: 'medic',
        shirtColor: Math.random() < 0.45 ? 0xf8fafc : 0x0284c7, // White doctor lab coat or Michigan Medicine blue scrubs!
        trimColor: 0x38bdf8,
        pantsColor: 0x0369a1,
        shoeColor: 0xf1f5f9,
        hairStyle: Math.random() < 0.4 ? 'short' : Math.random() < 0.5 ? 'ponytail' : 'bun',
        hasGlasses: Math.random() < 0.45,
        propType: Math.random() < 0.4 ? 'coffee' : 'none',
        heightScale: 0.96 + Math.random() * 0.08,
        baseSpeed: 3.4,
      };
    case 'marching_band':
      return {
        archetype: 'marching_band',
        shirtColor: 0x00274c,
        sleeveColor: 0x00274c,
        trimColor: 0xffcb05,
        pantsColor: 0x001d3d,
        shoeColor: 0xf8fafc,
        hairStyle: 'shako',
        propType: 'horn',
        heightScale: 0.99 + Math.random() * 0.05,
        baseSpeed: 3.2,
      };
    case 'jogger':
      return {
        archetype: 'jogger',
        shirtColor: [0xffcb05, 0xef4444, 0x06b6d4, 0x22c55e, 0x3b82f6][Math.floor(Math.random() * 5)],
        trimColor: 0xffffff,
        pantsColor: 0x111827,
        shoeColor: 0xfacc15,
        hairStyle: Math.random() < 0.35 ? 'cap' : Math.random() < 0.55 ? 'ponytail' : 'short',
        hasSunglasses: Math.random() < 0.35,
        hasVisor: Math.random() < 0.22,
        hasHeadphones: true,
        heightScale: 0.97 + Math.random() * 0.08,
        baseSpeed: 6.4,
      };
    case 'skater':
      return {
        archetype: 'skater',
        shirtColor: [0x00274c, 0x7c2d12, 0x1e293b, 0x065f46][Math.floor(Math.random() * 4)],
        trimColor: 0xffcb05,
        pantsColor: 0x334155,
        shoeColor: 0x111827,
        soleColor: 0xf8fafc,
        footwearStyle: 'sneaker',
        hairStyle: Math.random() < 0.55 ? 'beanie' : Math.random() < 0.5 ? 'cap' : 'long',
        hasBackpack: true,
        backpackColor: 0x374151,
        hasHeadphones: true,
        propType: 'skateboard',
        heightScale: 0.98 + Math.random() * 0.06,
        baseSpeed: 7.4,
      };
    case 'townie':
      return {
        archetype: 'townie',
        shirtColor: [0x374151, 0x7f1d1d, 0x14532d, 0x9a3412, 0x312e81][Math.floor(Math.random() * 5)],
        trimColor: 0xe5e7eb,
        pantsColor: [0x1e293b, 0x3f3f46, 0x422006][Math.floor(Math.random() * 3)],
        shoeColor: 0x27272a,
        footwearStyle: Math.random() < 0.45 ? 'boot' : 'sneaker',
        hairStyle: 'auto',
        hasSunglasses: Math.random() < 0.25,
        propType: Math.random() < 0.45 ? 'tote' : Math.random() < 0.5 ? 'coffee' : 'none',
        heightScale: 0.95 + Math.random() * 0.1,
        baseSpeed: 2.9,
      };
    case 'um_student':
    default: {
      const studentTops = [
        { shirt: 0x00274c, sleeve: 0x00274c, trim: 0xffcb05 }, // Classic Navy UM Block M Hoodie
        { shirt: 0xffcb05, sleeve: 0xffcb05, trim: 0x00274c }, // Maize UM Hoodie
        { shirt: 0x9ca3af, sleeve: 0x9ca3af, trim: 0x00274c }, // Heather Gray Michigan Crewneck
        { shirt: 0x1d4ed8, sleeve: 0x1d4ed8, trim: 0xffcb05 }, // Royal Blue Wolverine Puffer
        { shirt: 0x1e293b, sleeve: 0x1e293b, trim: 0xffcb05 }, // Slate North Campus Jacket
      ];
      const pick = studentTops[Math.floor(Math.random() * studentTops.length)];
      const bpColors = [0x111827, 0x1e3a8a, 0x7f1d1d, 0x374151, 0x064e3b];
      const propRoll = Math.random();
      return {
        archetype: 'um_student',
        shirtColor: pick.shirt,
        sleeveColor: pick.sleeve,
        trimColor: pick.trim,
        pantsColor: [0x1e293b, 0x334155, 0x1e3a5f, 0x27272a][Math.floor(Math.random() * 4)],
        shoeColor: Math.random() < 0.7 ? 0xf8fafc : 0x00274c,
        hairStyle: 'auto',
        hasBackpack: Math.random() < 0.82,
        backpackColor: bpColors[Math.floor(Math.random() * bpColors.length)],
        hasGlasses: Math.random() < 0.28,
        hasHeadphones: Math.random() < 0.35,
        propType: propRoll < 0.28 ? 'coffee' : propRoll < 0.52 ? 'phone' : 'none',
        heightScale: 0.94 + Math.random() * 0.12,
        baseSpeed: 3.15 + (Math.random() - 0.5) * 0.5,
      };
    }
  }
}

// Pick district-authentic UM/A2 NPC archetype based on world (x, z)
function chooseDistrictArchetype(x, z) {
  const r = Math.random();
  // North Campus (Lurie / EECS / Duderstadt)
  if (z < -335) {
    if (r < 0.62) return 'um_student';
    if (r < 0.76) return 'professor';
    if (r < 0.88) return 'jogger';
    return 'skater';
  }
  // Medical Campus (Huron & East U / Glen)
  if (x > 40 && z < -45 && z > -265) {
    if (r < 0.55) return 'medic';
    if (r < 0.85) return 'um_student';
    return 'jogger';
  }
  // Kerrytown & Downtown Main Street
  if (x < -120 && z < 170) {
    if (r < 0.52) return 'townie';
    if (r < 0.82) return 'um_student';
    if (r < 0.92) return 'jogger';
    return 'varsity';
  }
  // South Side (Eisenhower, Briarwood Mall, Airport & Costco)
  if (z > 600) {
    if (r < 0.52) return 'townie';
    if (r < 0.78) return 'um_student';
    if (r < 0.90) return 'jogger';
    return 'varsity';
  }
  // Burns Park Residential Neighborhood (Park-goers, joggers, neighbors & students!)
  if (x > 10 && z >= 238 && z <= 605) {
    if (r < 0.38) return 'jogger';
    if (r < 0.70) return 'townie';
    if (r < 0.88) return 'um_student';
    return 'professor';
  }
  // Stadium District & UM Golf Course (Big House & Crisler)
  if (z > 230) {
    if (r < 0.42) return 'varsity';
    if (r < 0.76) return 'um_student';
    if (r < 0.90) return 'marching_band';
    return 'jogger';
  }
  // Central Campus (The Diag, State St, South U, Law Quad)
  if (r < 0.54) return 'um_student';
  if (r < 0.68) return 'varsity';
  if (r < 0.80) return 'professor';
  if (r < 0.90) return 'jogger';
  return 'skater';
}

export class PedestrianManager {
  constructor(scene, world, audio, onToast) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.onToast = onToast;
    this.peds = [];
    this.crossingPeds = [];
    this.pickups = [];
    this.squirrels = [];
    this.group = new THREE.Group();
    scene.add(this.group);
    this.clock = 0;
  }

  spawnAmbientCrowd() {
    // 1. 52 Sidewalk Walkers, Joggers, Skateboarders, Professors, Medics & UM Students across all Ann Arbor streets!
    const nonBridgeRoads = ROADS.filter((r) => !r.isBridge);
    for (let i = 0; i < 52; i++) {
      const road = nonBridgeRoads[(i * 7 + 3) % nonBridgeRoads.length];
      const forward = i % 2 === 0;
      const fromId = forward ? road.a : road.b;
      const toId = forward ? road.b : road.a;
      const sideSign = i % 4 < 2 ? 1 : -1;

      const pt = this.computeSidewalkPoint(fromId, toId, 0.14 + (i % 6) * 0.14, sideSign);
      const kind = chooseDistrictArchetype(pt.x, pt.z);
      const ped = this.spawnPed(pt.x, pt.z, { role: 'civilian', archetypeKind: kind });
      ped.swFrom = fromId;
      ped.swTo = toId;
      ped.swSide = sideSign;
      ped.heading = pt.heading;
    }

    // 2. 10 Central Campus Diag Walkers & Skateboarders + 14 North Campus Quad (Gerstacker Grove) Walkers!
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const dist = 10 + (i % 3) * 8.0;
      const px = 62.5 + Math.cos(ang) * dist;
      const pz = 58 + Math.sin(ang) * dist;
      const kind = i % 5 === 0 ? 'skater' : i % 4 === 0 ? 'varsity' : 'um_student';
      const ped = this.spawnPed(px, pz, { role: 'civilian', archetypeKind: kind });
      ped.isPlazaWalker = true;
      ped.plazaCenter = { x: 62.5, z: 58, r: 26.5 };
    }

    // (2A) Lurie Carillon Plaza Walkers & Skaters around Lurie Bell Tower (32, -460)
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.35;
      const dist = 11 + (i % 2) * 4.5;
      const px = 32 + Math.cos(ang) * dist;
      const pz = -460 + Math.sin(ang) * dist;
      const kind = i === 0 ? 'professor' : i === 3 ? 'skater' : i === 5 ? 'jogger' : 'um_student';
      const ped = this.spawnPed(px, pz, { role: 'civilian', archetypeKind: kind });
      ped.isPlazaWalker = true;
      ped.plazaCenter = { x: 32, z: -460, r: 20 };
    }

    // (2B) Diagonal & Curved Walkway Strollers commuting across Gerstacker Grove between Quad buildings!
    const quadRoutes = [
      [{ x: 38, z: -516 }, { x: 32, z: -475 }, { x: 8, z: -429 }, { x: -24, z: -429 }],
      [{ x: -53, z: -492 }, { x: -16, z: -478 }, { x: 18, z: -464 }, { x: 78, z: -434 }],
      [{ x: 106, z: -519 }, { x: 76, z: -486 }, { x: 46, z: -464 }, { x: 8, z: -429 }],
      [{ x: -56, z: -427 }, { x: -24, z: -429 }, { x: 18, z: -454 }, { x: 38, z: -516 }],
      [{ x: 146, z: -485 }, { x: 106, z: -460 }, { x: 76, z: -486 }, { x: 38, z: -516 }],
      [{ x: 72, z: -396 }, { x: 78, z: -434 }, { x: 46, z: -456 }, { x: -16, z: -478 }],
      [{ x: -94, z: -456 }, { x: -53, z: -460 }, { x: -53, z: -492 }, { x: -16, z: -478 }],
      [{ x: 38, z: -516 }, { x: 106, z: -519 }, { x: 76, z: -486 }, { x: 106, z: -460 }],
    ];
    for (let i = 0; i < quadRoutes.length; i++) {
      const wps = quadRoutes[i];
      const startIdx = i % wps.length;
      const nextIdx = (startIdx + 1) % wps.length;
      const sx = (wps[startIdx].x + wps[nextIdx].x) * 0.5;
      const sz = (wps[startIdx].z + wps[nextIdx].z) * 0.5;
      const kind = i % 4 === 1 ? 'professor' : i % 5 === 3 ? 'jogger' : 'um_student';
      const ped = this.spawnPed(sx, sz, { role: 'civilian', archetypeKind: kind });
      ped.quadWaypoints = wps;
      ped.quadWpIdx = nextIdx;
      ped.quadWpDir = 1;
      ped.heading = Math.atan2(wps[nextIdx].x - sx, wps[nextIdx].z - sz);
    }

    // 3. Social Campus Hangout Groups, Bus-Stop Riders, Zingerman's Deli Queue & Michigan Marching Band!
    const spawnSocialPed = (x, z, heading, kind) => {
      const p = this.spawnPed(x, z, { role: 'civilian', archetypeKind: kind });
      p.heading = heading;
      p.isSocialIdle = true;
      return p;
    };

    // (A) Diag Block 'M' Conversing Student Circles
    spawnSocialPed(51.0, 51.0, Math.PI * 0.35, 'um_student');
    spawnSocialPed(53.0, 52.0, -Math.PI * 0.65, 'varsity');
    spawnSocialPed(68.0, 64.0, -Math.PI * 0.75, 'um_student');
    spawnSocialPed(66.2, 62.5, Math.PI * 0.25, 'um_student');
    spawnSocialPed(68.2, 62.0, -Math.PI * 0.35, 'professor');

    // (B) State St & North Campus EECS UM Blue Bus Shelter Riders
    spawnSocialPed(11.3, 45.8, -Math.PI / 2, 'um_student');
    spawnSocialPed(11.4, 47.6, -Math.PI / 2, 'um_student');
    spawnSocialPed(11.3, 49.4, -Math.PI / 2, 'varsity');

    // North Campus Quad (Gerstacker Grove) Blue Bus Stops, Sand Volleyball Match, Swings, Picnic Tables & Plazas!
    spawnSocialPed(140.6, -390.8, 0, 'um_student');
    spawnSocialPed(143.0, -390.8, 0, 'um_student');
    spawnSocialPed(-59.2, -390.8, 0, 'um_student');
    spawnSocialPed(-56.8, -390.8, 0, 'varsity');
    spawnSocialPed(150.8, -466.6, Math.PI / 2, 'um_student');
    spawnSocialPed(150.8, -469.2, Math.PI / 2, 'professor');

    // 2v2 Student Sand Volleyball Game on Gerstacker Grove West Court + Spectators by Pergola Swings
    spawnSocialPed(-25.4, -501.5, 0, 'varsity');
    spawnSocialPed(-21.2, -501.2, 0, 'um_student');
    spawnSocialPed(-25.0, -494.6, Math.PI, 'um_student');
    spawnSocialPed(-21.4, -494.8, Math.PI, 'jogger');
    spawnSocialPed(-17.2, -483.2, Math.PI, 'um_student');
    spawnSocialPed(-14.8, -483.2, -Math.PI * 0.75, 'um_student');

    // Students & Faculty Gathering at Lurie Plaza, Beyster Twin-Heart Plaza, Duderstadt Colonnade, Pierpont Patio & Pond Deck
    spawnSocialPed(44.2, -463.5, -Math.PI * 0.65, 'um_student');
    spawnSocialPed(46.0, -462.2, Math.PI * 0.35, 'professor');
    spawnSocialPed(46.5, -518.2, Math.PI * 0.3, 'um_student');
    spawnSocialPed(48.4, -517.5, -Math.PI * 0.7, 'um_student');
    spawnSocialPed(101.5, -520.2, 0, 'um_student');
    spawnSocialPed(103.6, -519.8, -Math.PI / 2, 'professor');
    spawnSocialPed(6.5, -427.6, Math.PI * 0.25, 'um_student');
    spawnSocialPed(8.6, -427.2, -Math.PI * 0.75, 'um_student');
    spawnSocialPed(-31.2, -434.5, Math.PI / 2, 'um_student');
    spawnSocialPed(-29.0, -434.5, -Math.PI / 2, 'varsity');
    spawnSocialPed(-51.5, -489.5, Math.PI / 2, 'um_student');
    spawnSocialPed(87.2, -429.2, Math.PI / 2, 'um_student');
    spawnSocialPed(87.2, -431.2, Math.PI * 0.35, 'professor');

    // (C) Famous Zingerman's Delicatessen Sidewalk Queue in Kerrytown!
    spawnSocialPed(-175.0, -190.5, Math.PI / 2, 'townie');
    spawnSocialPed(-172.6, -190.5, Math.PI / 2, 'um_student');
    spawnSocialPed(-170.2, -190.5, Math.PI / 2, 'townie');
    spawnSocialPed(-167.8, -190.5, Math.PI / 2, 'varsity');

    // (D) Michigan Marching Band Brass Quartet & Tailgaters at Stadium / Crisler Forecourt!
    spawnSocialPed(-45.0, 280.0, Math.PI, 'marching_band');
    spawnSocialPed(-42.5, 280.0, Math.PI, 'marching_band');
    spawnSocialPed(-45.0, 282.5, Math.PI, 'marching_band');
    spawnSocialPed(-42.5, 282.5, Math.PI, 'marching_band');
    spawnSocialPed(-37.5, 278.5, -Math.PI * 0.6, 'varsity');
    spawnSocialPed(-35.6, 279.5, Math.PI * 0.4, 'um_student');

    // (E) Michigan Union, Regents' Plaza Spinning Cube & Law Quad Conversations
    spawnSocialPed(-11.8, 96.0, 0, 'um_student');
    spawnSocialPed(-11.8, 98.0, Math.PI, 'varsity');
    spawnSocialPed(-21.2, 82.8, -Math.PI * 0.75, 'um_student');
    spawnSocialPed(-26.8, 82.5, Math.PI * 0.65, 'um_student');
    spawnSocialPed(42.0, 155.8, Math.PI / 2, 'professor');
    spawnSocialPed(44.2, 155.8, -Math.PI / 2, 'professor');

    // (F) Expanded Kerrytown Farmers Market Shoppers, Braun Court & Gandy Dancer Depot Visitors!
    spawnSocialPed(-84.5, -187.2, -Math.PI / 2, 'townie');
    spawnSocialPed(-82.5, -179.5, Math.PI / 2, 'townie');
    spawnSocialPed(-84.2, -171.8, -Math.PI / 2, 'um_student');
    spawnSocialPed(-56.0, -155.8, 0, 'townie');
    spawnSocialPed(-53.8, -155.8, -Math.PI / 2, 'um_student');
    spawnSocialPed(-21.5, -237.5, Math.PI, 'professor');
    spawnSocialPed(-19.2, -237.5, -Math.PI / 2, 'townie');

    // (G) State Street Theatergoers, Literati Typewriter Poet, Nickels Arcade Strollers & UMMA Visitors!
    spawnSocialPed(-14.6, -50.8, 0, 'um_student');
    spawnSocialPed(-14.6, -48.6, Math.PI, 'townie');
    spawnSocialPed(-14.9, -12.0, -Math.PI / 2, 'professor');
    spawnSocialPed(-26.0, 14.2, 0, 'townie');
    spawnSocialPed(-26.0, 16.0, Math.PI, 'um_student');
    spawnSocialPed(15.2, 102.5, Math.PI * 0.35, 'um_student');
    spawnSocialPed(16.8, 104.2, -Math.PI * 0.65, 'professor');

    // (H) Ingalls Mall Fountain, North Quad, Expanded Michigan Medicine, The Arb Peony Garden & Huron Towers / North Campus!
    spawnSocialPed(37.8, -77.5, Math.PI * 0.25, 'um_student');
    spawnSocialPed(39.4, -79.0, -Math.PI * 0.75, 'professor');
    spawnSocialPed(104.5, -162.0, Math.PI / 2, 'medic');
    spawnSocialPed(104.5, -159.8, -Math.PI / 2, 'medic');
    spawnSocialPed(196.0, -152.0, 0, 'medic');
    spawnSocialPed(196.0, -149.8, Math.PI, 'townie');
    spawnSocialPed(281.5, -72.0, Math.PI / 2, 'jogger');
    spawnSocialPed(284.0, -72.0, -Math.PI / 2, 'townie');
    spawnSocialPed(341.0, 118.0, Math.PI * 0.4, 'jogger');
    spawnSocialPed(75.0, -363.5, 0, 'um_student');
    spawnSocialPed(77.5, -363.5, -Math.PI / 2, 'professor');
    spawnSocialPed(284.5, -421.5, 0, 'um_student');
    spawnSocialPed(286.8, -421.5, -Math.PI / 2, 'professor');
    spawnSocialPed(-156.8, -571.8, Math.PI, 'um_student');
    spawnSocialPed(-159.2, -571.8, Math.PI, 'um_student');

    // (I) Ann Arbor Amtrak Station Travelers, Main St First National & Ashley St Fleetwood / Beer Garden Crowd!
    spawnSocialPed(-149.5, -236.8, 0, 'townie');
    spawnSocialPed(-146.8, -236.8, -Math.PI / 2, 'um_student');
    spawnSocialPed(-201.5, -48.5, -Math.PI / 2, 'professor');
    spawnSocialPed(-287.2, -9.5, -Math.PI / 2, 'townie');
    spawnSocialPed(-287.2, -7.2, Math.PI, 'um_student');
    spawnSocialPed(-141.0, -11.5, Math.PI, 'townie');

    // (J) Extra Hub Crowd Density: Regents' Plaza (Union), The Diag, Burns Park & The Big House (100% clear of active road lanes!)
    const extraHubWalkers = [
      // Regents' Plaza / Michigan Union forecourt (clear of S State St & Union collider)
      { x: -24, z: 80, r: 5.5, count: 4, kinds: ['um_student', 'varsity', 'professor'] },
      // The Diag high-traffic heart
      { x: 62.5, z: 58, r: 22, count: 6, kinds: ['um_student', 'varsity', 'skater', 'jogger', 'professor'] },
      // Burns Park open lawn, baseball diamond & paved walking paths
      { x: 180, z: 325, r: 24, count: 6, kinds: ['jogger', 'townie', 'um_student', 'professor'] },
      // The Big House tailgate/forecourt
      { x: -42, z: 278, r: 18, count: 5, kinds: ['varsity', 'um_student', 'marching_band', 'townie'] },
    ];

    // Extra lively sidewalk foot traffic strolling Downtown Main St / Liberty St & South U / East U!
    const extraSidewalkSpawns = [
      { from: 'hur_main',  to: 'lib_main',  t: 0.30, side: 1,  kind: 'townie' },
      { from: 'lib_main',  to: 'wil_main',  t: 0.45, side: -1, kind: 'um_student' },
      { from: 'wil_main',  to: 'lib_main',  t: 0.25, side: 1,  kind: 'professor' },
      { from: 'lib_main',  to: 'lib_div',   t: 0.55, side: -1, kind: 'townie' },
      { from: 'lib_ash',   to: 'lib_main',  t: 0.40, side: 1,  kind: 'jogger' },
      { from: 'sou_eastu', to: 'sou_glen',  t: 0.15, side: 1,  kind: 'um_student' },
      { from: 'sou_eastu', to: 'sou_glen',  t: 0.42, side: -1, kind: 'varsity' },
      { from: 'sou_glen',  to: 'sou_eastu', t: 0.25, side: 1,  kind: 'um_student' },
      { from: 'sou_glen',  to: 'sou_eastu', t: 0.68, side: -1, kind: 'skater' },
      { from: 'sou_state', to: 'sou_eastu', t: 0.55, side: 1,  kind: 'um_student' },
      { from: 'sou_eastu', to: 'hoo_eastu', t: 0.35, side: -1, kind: 'townie' },
    ];
    for (const sw of extraSidewalkSpawns) {
      const pt = this.computeSidewalkPoint(sw.from, sw.to, sw.t, sw.side);
      const ped = this.spawnPed(pt.x, pt.z, { role: 'civilian', archetypeKind: sw.kind });
      ped.swFrom = sw.from;
      ped.swTo = sw.to;
      ped.swSide = sw.side;
      ped.heading = pt.heading;
    }

    // (K) South University Patio & Storefront Hangout Groups (Good Time Charley's, Rendezvous, Brown Jug, Pizza House) + Burns Park Park-Goers!
    // Good Time Charley's corner patio crowd
    spawnSocialPed(139.5, 156.4, 0, 'um_student');
    spawnSocialPed(142.0, 156.4, Math.PI, 'varsity');
    spawnSocialPed(144.4, 156.6, -Math.PI * 0.65, 'um_student');
    // Rendezvous Hookah Lounge & South U Boba storefront crowd
    spawnSocialPed(196.0, 159.2, Math.PI * 0.35, 'um_student');
    spawnSocialPed(198.2, 159.4, -Math.PI * 0.65, 'townie');
    spawnSocialPed(211.5, 159.0, 0, 'um_student');
    // The Brown Jug & Rick's north South U crowd
    spawnSocialPed(189.0, 130.0, Math.PI * 0.4, 'varsity');
    spawnSocialPed(191.5, 130.0, -Math.PI * 0.6, 'um_student');
    spawnSocialPed(161.0, 130.2, Math.PI / 2, 'um_student');
    // Burns Park Central Plaza, Ballfield spectators & Pavilion park-goers
    spawnSocialPed(176.2, 321.5, Math.PI * 0.25, 'townie');
    spawnSocialPed(178.4, 321.0, -Math.PI * 0.75, 'professor');
    spawnSocialPed(184.5, 329.2, -Math.PI * 0.25, 'jogger');
    spawnSocialPed(164.0, 298.5, -Math.PI * 0.4, 'varsity');
    spawnSocialPed(166.5, 299.0, Math.PI * 0.5, 'um_student');
    spawnSocialPed(157.5, 353.5, Math.PI, 'townie');
    spawnSocialPed(159.8, 353.8, -Math.PI * 0.6, 'professor');
    for (const hub of extraHubWalkers) {
      for (let i = 0; i < hub.count; i++) {
        const ang = (i / hub.count) * Math.PI * 2 + Math.random() * 0.5;
        const dist = 3.5 + Math.random() * (hub.r - 3.5);
        const px = hub.x + Math.cos(ang) * dist;
        const pz = hub.z + Math.sin(ang) * dist;
        const kind = hub.kinds[i % hub.kinds.length];
        const ped = this.spawnPed(px, pz, { role: 'civilian', archetypeKind: kind });
        ped.isPlazaWalker = true;
        ped.plazaCenter = { x: hub.x, z: hub.z, r: hub.r };
      }
    }

    // 4. 12 Plump Campus Fox Squirrels (8 on The Diag + 4 on North Campus Grove!)
    const furMat = new THREE.MeshStandardMaterial({ color: 0xa05a26, roughness: 0.82 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe6b88a, roughness: 0.85 });
    const squirrelCenters = [
      ...Array(8).fill({ cx: 60, cz: 58, span: 34 }),
      ...Array(6).fill({ cx: 36, cz: -466, span: 42 }),
      ...Array(4).fill({ cx: 282, cz: -72, span: 26 }),
      ...Array(4).fill({ cx: 180, cz: 325, span: 40 }),
    ];
    for (const sc of squirrelCenters) {
      const sq = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), furMat);
      body.scale.set(0.85, 0.85, 1.35);
      body.position.y = 0.18;
      sq.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), furMat);
      head.position.set(0, 0.27, 0.22);
      sq.add(head);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), bellyMat);
      belly.position.set(0, 0.16, 0.08);
      sq.add(belly);

      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), furMat);
      tail.scale.set(0.75, 1.55, 0.9);
      tail.position.set(0, 0.36, -0.24);
      tail.rotation.x = -0.4;
      sq.add(tail);

      const sx = sc.cx + (Math.random() - 0.5) * sc.span;
      const sz = sc.cz + (Math.random() - 0.5) * sc.span;
      sq.position.set(sx, 0.05, sz);
      this.group.add(sq);
      this.squirrels.push({
        mesh: sq,
        x: sx,
        z: sz,
        homeX: sc.cx,
        homeZ: sc.cz,
        heading: Math.random() * Math.PI * 2,
        hopPhase: Math.random() * 6,
      });
    }
  }

  computeSidewalkPoint(fromId, toId, t, sideSign = 1) {
    const na = NODES[fromId];
    const nb = NODES[toId];
    const dx = nb.x - na.x;
    const dz = nb.z - na.z;
    const len = Math.hypot(dx, dz) || 1;
    const rx = (-dz / len) * sideSign;
    const rz = (dx / len) * sideSign;
    const startX = na.x + (dx / len) * SIDEWALK_TRACK_OFFSET + rx * SIDEWALK_TRACK_OFFSET;
    const startZ = na.z + (dz / len) * SIDEWALK_TRACK_OFFSET + rz * SIDEWALK_TRACK_OFFSET;
    const endX = nb.x - (dx / len) * SIDEWALK_TRACK_OFFSET + rx * SIDEWALK_TRACK_OFFSET;
    const endZ = nb.z - (dz / len) * SIDEWALK_TRACK_OFFSET + rz * SIDEWALK_TRACK_OFFSET;
    return {
      x: startX + (endX - startX) * t,
      z: startZ + (endZ - startZ) * t,
      startX,
      startZ,
      endX,
      endZ,
      fx: dx / len,
      fz: dz / len,
      rx,
      rz,
      len,
      heading: Math.atan2(dx, dz),
    };
  }

  // Snap a wandering or formerly-fleeing civilian back onto the nearest non-bridge sidewalk segment
  attachToNearestSidewalk(p) {
    const pushed = pushPointOffRoadAsphalt(p.x, p.z, SIDEWALK_TRACK_OFFSET);
    p.x = pushed.x;
    p.z = pushed.z;
    let bestRoad = null;
    let bestDistSq = Infinity;
    let bestSide = 1;
    let bestRev = false;

    const roads = this._nonBridgeRoads || (this._nonBridgeRoads = ROADS.filter((r) => !r.isBridge));
    for (let i = 0; i < roads.length; i++) {
      const r = roads[i];
      const na = NODES[r.a];
      const nb = NODES[r.b];
      const dx = nb.x - na.x;
      const dz = nb.z - na.z;
      const lenSq = dx * dx + dz * dz || 1;
      const t = Math.max(0.08, Math.min(0.92, ((p.x - na.x) * dx + (p.z - na.z) * dz) / lenSq));
      const cx = na.x + dx * t;
      const cz = na.z + dz * t;
      const dSq = (p.x - cx) * (p.x - cx) + (p.z - cz) * (p.z - cz);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestRoad = r;
        const len = Math.sqrt(lenSq);
        const rx = -dz / len;
        const rz = dx / len;
        const lat = (p.x - cx) * rx + (p.z - cz) * rz;
        bestRev = Math.random() < 0.5;
        bestSide = (lat >= 0 ? 1 : -1) * (bestRev ? -1 : 1);
      }
    }
    if (bestRoad) {
      p.swFrom = bestRev ? bestRoad.b : bestRoad.a;
      p.swTo = bestRev ? bestRoad.a : bestRoad.b;
      p.swSide = bestSide;
      p.crossing = null;
      p.isCrossingStreet = false;
      p.jaywalkCheckedBlock = `${p.swFrom}->${p.swTo}`;
    }
  }

  // Check if any moving vehicle is heading straight into a pedestrian crossing strip
  hasApproachingVehicleForCrossing(startX, startZ, endX, endZ, vehicles, checkDist = 17.5) {
    if (!vehicles || !vehicles.length) return false;
    const mx = (startX + endX) * 0.5;
    const mz = (startZ + endZ) * 0.5;
    const maxRangeSq = (checkDist + 7) * (checkDist + 7);
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (v.destroyed) continue;
      const absSpd = Math.abs(v.speed);
      if (absSpd < 1.35) continue;
      const dx = mx - v.x;
      const dz = mz - v.z;
      if (dx * dx + dz * dz > maxRangeSq) continue;
      const vfx = Math.sin(v.heading);
      const vfz = Math.cos(v.heading);
      const fwd = dx * vfx + dz * vfz;
      // Ignore cars already past the crosswalk or well upstream and braking to a stop
      if (fwd < -3.2 || fwd > checkDist) continue;
      if (v.isBraking && absSpd < 4.2 && fwd > 8.5) continue;
      const lat = Math.abs(-dx * vfz + dz * vfx);
      if (lat < 9.2) return true;
    }
    return false;
  }

  // Route an intersection transition strictly along corner sidewalks and painted orthogonal crosswalks (zero diagonal cutting!)
  planIntersectionTransition(p, prevNodeId, nodeId, nextNodeId) {
    const prevNode = NODES[prevNodeId];
    const node = NODES[nodeId];
    const nextNode = NODES[nextNodeId];
    if (!prevNode || !node || !nextNode) return;

    const inDx = node.x - prevNode.x;
    const inDz = node.z - prevNode.z;
    const inLen = Math.hypot(inDx, inDz) || 1;
    const inFx = inDx / inLen;
    const inFz = inDz / inLen;
    const inRx = -inFz;
    const inRz = inFx;

    // Corner quadrant (-1 or +1 on each axis) where pedestrian currently stands
    const curSX = Math.sign(-inFx + inRx * p.swSide) || 1;
    const curSZ = Math.sign(-inFz + inRz * p.swSide) || 1;

    const outDx = nextNode.x - node.x;
    const outDz = nextNode.z - node.z;
    const outLen = Math.hypot(outDx, outDz) || 1;
    const outFx = outDx / outLen;
    const outFz = outDz / outLen;
    const outRx = -outFz;
    const outRz = outFx;

    // Pick outgoing sidewalk side requiring 0 crossings (inside corner turn) or 1 orthogonal crosswalk
    let bestSide = p.swSide;
    let bestCrossings = 3;
    let nextSX = curSX;
    let nextSZ = curSZ;

    for (const candSide of [1, -1]) {
      const cSX = Math.sign(outFx + outRx * candSide) || 1;
      const cSZ = Math.sign(outFz + outRz * candSide) || 1;
      const crossings = (cSX !== curSX ? 1 : 0) + (cSZ !== curSZ ? 1 : 0);
      if (crossings < bestCrossings) {
        bestCrossings = crossings;
        bestSide = candSide;
        nextSX = cSX;
        nextSZ = cSZ;
      }
    }

    p.swFrom = nodeId;
    p.swTo = nextNodeId;
    p.swSide = bestSide;
    p.jaywalkCheckedBlock = null;

    if (bestCrossings === 0) {
      // Pure sidewalk corner turn — never leaves the sidewalk!
      p.crossing = null;
      p.isCrossingStreet = false;
      return;
    }

    const branches = INTERSECTION_INFO_CACHE[nodeId]?.branches;
    const endCornerX = node.x + nextSX * SIDEWALK_TRACK_OFFSET;
    const endCornerZ = node.z + nextSZ * SIDEWALK_TRACK_OFFSET;

    if (curSX === nextSX) {
      // Walking N/S across the East or West branch of this intersection
      const hasRoadBranch = curSX > 0 ? Boolean(branches?.east) : Boolean(branches?.west);
      if (!hasRoadBranch) {
        // Continuous unbroken sidewalk on T-intersection side — walk straight across safely!
        p.crossing = null;
        p.isCrossingStreet = false;
        return;
      }
      const cwX = node.x + curSX * CROSSWALK_CENTER_OFFSET;
      p.crossing = {
        nodeId,
        walkAxis: 'ns',
        curbStartX: cwX,
        curbStartZ: node.z + curSZ * CURB_WAIT_OFFSET,
        curbEndX: cwX,
        curbEndZ: node.z + nextSZ * CURB_WAIT_OFFSET,
        endCornerX,
        endCornerZ,
        phase: 'approach_curb',
        waitTimer: 0,
        isJaywalk: false,
      };
    } else {
      // Walking E/W across the North or South branch of this intersection
      const hasRoadBranch = curSZ > 0 ? Boolean(branches?.south) : Boolean(branches?.north);
      if (!hasRoadBranch) {
        p.crossing = null;
        p.isCrossingStreet = false;
        return;
      }
      const cwZ = node.z + curSZ * CROSSWALK_CENTER_OFFSET;
      p.crossing = {
        nodeId,
        walkAxis: 'ew',
        curbStartX: node.x + curSX * CURB_WAIT_OFFSET,
        curbStartZ: cwZ,
        curbEndX: node.x + nextSX * CURB_WAIT_OFFSET,
        curbEndZ: cwZ,
        endCornerX,
        endCornerZ,
        phase: 'approach_curb',
        waitTimer: 0,
        isJaywalk: false,
      };
    }
  }

  spawnPed(x, z, { role = 'civilian', archetypeKind = null, missionTag = null } = {}) {
    let charOpts;
    let baseSpeed = 3.1;

    if (role === 'rival') {
      const rivalScarlet = Math.random() < 0.65 ? 0xb91c1c : 0x991b1b;
      charOpts = {
        archetype: 'rival',
        shirtColor: rivalScarlet,
        sleeveColor: Math.random() < 0.6 ? 0x9ca3af : rivalScarlet,
        trimColor: 0xe5e7eb,
        pantsColor: 0x111827,
        shoeColor: 0x991b1b,
        soleColor: 0xf8fafc,
        footwearStyle: 'sneaker',
        hairStyle: Math.random() < 0.45 ? 'cap' : Math.random() < 0.6 ? 'beanie' : 'short',
        hasSunglasses: Math.random() < 0.55,
        heightScale: 1.03,
        buildScale: 1.05,
      };
      baseSpeed = 3.6;
    } else if (role === 'cop') {
      charOpts = {
        archetype: 'cop',
        shirtColor: 0x0f172a,
        sleeveColor: 0x0f172a,
        trimColor: 0x38bdf8,
        pantsColor: 0x090d16,
        shoeColor: 0x111827,
        footwearStyle: 'boot',
        hairStyle: 'cop_cap',
        hasSunglasses: Math.random() < 0.5,
        heightScale: 1.03,
        buildScale: 1.05,
      };
      baseSpeed = 3.8;
    } else if (role === 'hacker') {
      charOpts = {
        archetype: 'hacker',
        shirtColor: 0xffcb05,
        sleeveColor: 0x00274c,
        trimColor: 0x00274c,
        pantsColor: 0x1e293b,
        shoeColor: 0xf8fafc,
        hairStyle: 'beanie',
        hasBackpack: true,
        backpackColor: 0x00274c,
        hasGlasses: true,
      };
      baseSpeed = 0;
    } else {
      const resolvedKind = archetypeKind || chooseDistrictArchetype(x, z);
      const preset = makePresetForArchetype(resolvedKind);
      baseSpeed = preset.baseSpeed;
      charOpts = preset;
    }

    // Keep spawned pedestrians cleanly clear of solid tree trunks, twin-post monoliths & building walls
    if (this.world) {
      for (let pass = 0; pass < 4; pass++) {
        let moved = false;
        if (this.world.forEachNearbyCircleCollider) {
          this.world.forEachNearbyCircleCollider(x, z, 1.8, (c) => {
            const minD = c.r + 0.56;
            const dx = x - c.x;
            const dz = z - c.z;
            const dSq = dx * dx + dz * dz;
            if (dSq < minD * minD) {
              const d = Math.sqrt(dSq) || 0.001;
              x = c.x + (dx / d) * (minD + 0.06);
              z = c.z + (dz / d) * (minD + 0.06);
              moved = true;
            }
          });
        }
        if (this.world.colliders) {
          const pr = 0.65;
          for (const c of this.world.colliders) {
            const cx = Math.max(c.minX, Math.min(x, c.maxX));
            const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
            const dx = x - cx;
            const dz = z - cz;
            const dSq = dx * dx + dz * dz;
            if (dSq < pr * pr) {
              if (dSq < 1e-6) {
                const dMinX = Math.abs(x - c.minX);
                const dMaxX = Math.abs(c.maxX - x);
                const dMinZ = Math.abs(z - c.minZ);
                const dMaxZ = Math.abs(c.maxZ - z);
                const m = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
                if (m === dMinX) x = c.minX - pr;
                else if (m === dMaxX) x = c.maxX + pr;
                else if (m === dMinZ) z = c.minZ - pr;
                else z = c.maxZ + pr;
              } else {
                const d = Math.sqrt(dSq);
                x = cx + (dx / d) * pr;
                z = cz + (dz / d) * pr;
              }
              moved = true;
            }
          }
        }
        if (!moved) break;
      }
    }

    // Guarantee normal civilian spawns never start inside active ROADS driving lanes
    if (role === 'civilian' && isPointOnRoadAsphalt(x, z, 0.25)) {
      const pushed = pushPointOffRoadAsphalt(x, z, SIDEWALK_TRACK_OFFSET);
      x = pushed.x;
      z = pushed.z;
      if (this.world?.forEachNearbyCircleCollider) {
        this.world.forEachNearbyCircleCollider(x, z, 1.8, (c) => {
          const minD = c.r + 0.56;
          const dx = x - c.x;
          const dz = z - c.z;
          const dSq = dx * dx + dz * dz;
          if (dSq < minD * minD) {
            const d = Math.sqrt(dSq) || 0.001;
            x = c.x + (dx / d) * (minD + 0.06);
            z = c.z + (dz / d) * (minD + 0.06);
          }
        });
      }
    }

    const rig = buildRealisticCharacter(charOpts);
    const y = getSurfaceElevation(x, z);
    rig.group.position.set(x, y, z);
    if (role === 'rival' || role === 'cop') {
      rig.weaponProp.visible = true;
    }
    this.group.add(rig.group);

    const ped = {
      rig,
      mesh: rig.group,
      x,
      y,
      z,
      vx: 0,
      vz: 0,
      heading: Math.random() * Math.PI * 2,
      role,
      baseSpeed,
      missionTag,
      hp: role === 'rival' ? 85 : role === 'cop' ? 95 : 48,
      fleeTimer: 0,
      shootTimer: 0.6 + Math.random() * 0.8,
      walkCycle: Math.random() * 6.28,
      idleOffset: Math.random() * 10,
      turnTimer: 1.8 + Math.random() * 3,
      swFrom: null,
      swTo: null,
      swSide: 1,
      crossing: null,
      isCrossingStreet: false,
      jaywalkCheckedBlock: null,
      jaywalkCooldown: 10 + Math.random() * 16,
      isPlazaWalker: false,
      isSocialIdle: false,
      plazaCenter: null,
      dead: false,
      deadTimer: 0,
    };
    this.peds.push(ped);
    return ped;
  }

  spawnEjectedDriver(x, z, isCop = false) {
    const p = this.spawnPed(x, z, { role: isCop ? 'cop' : 'civilian' });
    p.fleeTimer = isCop ? 0 : 7;
    return p;
  }

  spawnPickup(x, z, kind = 'cash', value = 75) {
    const color = kind === 'cash' ? 0x22c55e : kind === 'health' ? 0xff3b4e : 0x38bdf8;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.42, 0.48),
      new THREE.MeshBasicMaterial({ color })
    );
    const baseY = getSurfaceElevation(x, z);
    mesh.position.set(x, baseY + 0.5, z);
    this.group.add(mesh);
    this.pickups.push({ mesh, x, z, baseY, kind, value, age: 0 });
  }

  damagePed(ped, dmg, knockX, knockZ, onCrime) {
    if (ped.dead) return;
    ped.hp -= dmg;
    ped.vx = knockX;
    ped.vz = knockZ;
    ped.isSocialIdle = false;
    if (ped.role === 'civilian') {
      ped.fleeTimer = 8;
      ped.crossing = null;
      ped.isCrossingStreet = false;
      this.alertNearbyPeds(ped.x, ped.z, 28);
    }

    if (ped.hp <= 0) {
      ped.dead = true;
      ped.mesh.rotation.x = -Math.PI / 2;
      ped.mesh.position.y = getSurfaceElevation(ped.x, ped.z) + 0.22;
      if (ped.rig?.contactShadow) {
        ped.rig.contactShadow.visible = false;
      }
      this.spawnPickup(ped.x + 0.5, ped.z + 0.4, 'cash', ped.role === 'rival' ? 180 : 65);
      if (Math.random() < 0.28) {
        this.spawnPickup(ped.x - 0.5, ped.z, 'health', 30);
      }

      if (onCrime && ped.role !== 'rival') {
        if (ped.role === 'cop') {
          onCrime(1.9, 'OFFICER DOWN!', { isAgainstPolice: true, maxStars: 5 });
        } else {
          onCrime(0.52, 'ASSAULT ON CAMPUS!', { maxStars: 3 });
        }
      }
    }
  }

  alertNearbyPeds(x, z, radius = 26) {
    for (const p of this.peds) {
      if (!p.dead && p.role === 'civilian' && Math.hypot(p.x - x, p.z - z) < radius) {
        p.isSocialIdle = false;
        p.crossing = null;
        p.isCrossingStreet = false;
        p.fleeTimer = 7.5;
        p.heading = Math.atan2(p.x - x, p.z - z);
      }
    }
  }

  checkMeleeHit(px, pz, fx, fz, range, damage, onCrime) {
    let hitAny = false;
    for (const p of this.peds) {
      if (p.dead || p.role === 'hacker') continue;
      const dx = p.x - px;
      const dz = p.z - pz;
      const d = Math.hypot(dx, dz);
      if (d < range && (dx * fx + dz * fz) > -0.2) {
        this.damagePed(p, damage, fx * 12, fz * 12, onCrime);
        hitAny = true;
      }
    }
    return hitAny;
  }

  checkProjectileHit(x, z, radius, damage, onCrime) {
    let hitAny = false;
    for (const p of this.peds) {
      if (p.dead || p.role === 'hacker') continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < radius) {
        const nx = (p.x - x) / (d || 1);
        const nz = (p.z - z) / (d || 1);
        this.damagePed(p, damage, nx * 10, nz * 10, onCrime);
        hitAny = true;
      }
    }
    return hitAny;
  }

  update(dt, player, vehicles, onCrime) {
    this.clock += dt;
    this._frameCounter = (this._frameCounter || 0) + 1;

    // Distance-culled Campus Fox Squirrels (skip simulation & hide beyond 95m)
    for (const sq of this.squirrels) {
      const dPlayer = Math.hypot(sq.x - player.x, sq.z - player.z);
      const visible = dPlayer < 95;
      sq.mesh.visible = visible;
      if (!visible) continue;
      sq.hopPhase += dt * 8;
      if (dPlayer < 9) {
        sq.heading = Math.atan2(sq.x - player.x, sq.z - player.z);
      } else if (Math.hypot(sq.x - sq.homeX, sq.z - sq.homeZ) > 28) {
        sq.heading = Math.atan2(sq.homeX - sq.x, sq.homeZ - sq.z);
      } else if (Math.random() < 0.025) {
        sq.heading += (Math.random() - 0.5) * 2;
      }
      const spd = dPlayer < 9 ? 9.5 : 2.2;
      sq.x += Math.sin(sq.heading) * spd * dt;
      sq.z += Math.cos(sq.heading) * spd * dt;
      sq.mesh.position.set(sq.x, 0.05 + Math.abs(Math.sin(sq.hopPhase)) * 0.24, sq.z);
      sq.mesh.rotation.y = sq.heading;
    }

    // Update Pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.age += dt;
      pk.mesh.rotation.y += dt * 3;
      pk.mesh.position.y = pk.baseY + 0.5 + Math.sin(pk.age * 4) * 0.14;

      if (Math.abs((player.y || 0) - (pk.y || 0)) < 3.5 && Math.hypot(pk.x - player.x, pk.z - player.z) < 2.6) {
        if (pk.kind === 'cash') {
          player.cash += pk.value;
          this.audio.playCash();
          this.onToast(`+$${pk.value}`, 'cash');
        } else if (pk.kind === 'health') {
          player.health = Math.min(100, player.health + pk.value);
          this.audio.playCash();
          this.onToast(`+${pk.value} Health`);
        }
        this.group.remove(pk.mesh);
        this.pickups.splice(i, 1);
        continue;
      }
      if (pk.age > 26) {
        this.group.remove(pk.mesh);
        this.pickups.splice(i, 1);
      }
    }

    // Cache non-bridge roads once instead of filtering ROADS every frame
    if (!this._nonBridgeRoads) {
      this._nonBridgeRoads = ROADS.filter((r) => !r.isBridge);
    }
    const nonBridgeRoads = this._nonBridgeRoads;

    // Refresh lightweight list of pedestrians actively crossing streets for O(1) vehicle crosswalk yielding
    this.crossingPeds.length = 0;

    for (let i = this.peds.length - 1; i >= 0; i--) {
      const p = this.peds[i];
      if (p.dead) {
        p.deadTimer += dt;
        if (p.deadTimer > 10 && !p.missionTag) {
          this.group.remove(p.mesh);
          this.peds.splice(i, 1);
          if (p.role === 'civilian') {
            const road = nonBridgeRoads[Math.floor(Math.random() * nonBridgeRoads.length)];
            const side = Math.random() < 0.5 ? 1 : -1;
            const pt = this.computeSidewalkPoint(road.a, road.b, 0.5, side);
            const np = this.spawnPed(pt.x, pt.z, { role: 'civilian' });
            np.swFrom = road.a;
            np.swTo = road.b;
            np.swSide = side;
          }
        }
        continue;
      }

      const dxP = player.x - p.x;
      const dzP = player.z - p.z;
      const distSqP = dxP * dxP + dzP * dzP;
      const isImportant = Boolean(p.missionTag || p.role === 'rival' || p.role === 'cop' || p.role === 'hacker');

      // Distance-cull far pedestrian meshes so off-horizon crowds cost zero draw calls!
      const cScale = this.cullScale || 1.0;
      const visRadius = (isImportant ? 225 : 138) * cScale;
      p.mesh.visible = distSqP < visRadius * visRadius;

      // Throttle distant ambient civilians (>125m): skip vehicle-impact sweeps & limb animation, step every 4th frame
      let stepDt = dt;
      const isFarCivilian = !isImportant && p.fleeTimer <= 0 && !p.isCrossingStreet && distSqP > 125 * 125;
      if (isFarCivilian) {
        p._farDt = (p._farDt || 0) + dt;
        if (p.rig?.contactShadow) p.rig.contactShadow.visible = false;
        if (((i + this._frameCounter) & 3) !== 0) {
          continue;
        }
        stepDt = Math.min(0.24, p._farDt);
        p._farDt = 0;
      }

      if (Math.abs(p.vx) > 0.1 || Math.abs(p.vz) > 0.1) {
        p.x += p.vx * stepDt;
        p.z += p.vz * stepDt;
        p.vx *= Math.max(0, 1 - 6 * stepDt);
        p.vz *= Math.max(0, 1 - 6 * stepDt);
      }

      // Vehicle collision impacts (only needed within ~150m of player or for mission/active peds)
      if (!isFarCivilian) {
        for (const v of vehicles) {
          if (Math.abs(v.speed) < 9 || v.destroyed) continue;
          const vdx = v.x - p.x;
          const vdz = v.z - p.z;
          if (vdx * vdx + vdz * vdz < 16 && Math.hypot(vdx, vdz) < v.spec.width * 0.62 + 0.65) {
            if (p.role === 'hacker') continue;
            const fx = Math.sin(v.heading);
            const fz = Math.cos(v.heading);
            this.damagePed(
              p,
              Math.abs(v.speed) * 1.6,
              fx * Math.abs(v.speed) * 0.6,
              fz * Math.abs(v.speed) * 0.6,
              v.isPlayerControlled ? onCrime : null
            );
            if (v.isPlayerControlled) this.audio.playCrash(0.28);
            break;
          }
        }
        if (p.dead) continue;
      }

      let speed = p.baseSpeed;
      let isArmed = false;
      let isWaving = false;
      let isTalking = false;
      let handledStepMove = false;

      const dyP = (player.y || 0) - (p.y || 0);
      const distP = Math.sqrt(distSqP);
      const dist3DP = Math.hypot(distP, dyP);

      if (p.jaywalkCooldown > 0) {
        p.jaywalkCooldown = Math.max(0, p.jaywalkCooldown - stepDt);
      }

      if (p.role === 'hacker') {
        speed = 0;
        isWaving = true;
        p.heading = Math.atan2(dxP, dzP);
      } else if (p.role === 'rival' || (p.role === 'cop' && player.wantedLevel > 0)) {
        isArmed = true;
        p.heading = Math.atan2(dxP, dzP);
        speed = distP > 14 ? 7.4 : 1.5;
        if (dist3DP < 34 && dyP < 20) {
          p.shootTimer -= stepDt;
          if (p.shootTimer <= 0) {
            p.shootTimer = p.role === 'cop' ? 0.95 : 0.85;
            this.audio.playShot(false);
            if (player.inAircraft) {
              player.inAircraft.hp = Math.max(15, player.inAircraft.hp - 5);
            } else if (player.inVehicle) {
              player.inVehicle.hp = Math.max(8, player.inVehicle.hp - 6);
            } else if (Math.random() < 0.55) {
              player.takeDamage(7);
            }
          }
        }
      } else if (p.fleeTimer > 0) {
        p.fleeTimer -= stepDt;
        p.crossing = null;
        p.isCrossingStreet = false;
        speed = 9.5;
        if (p.fleeTimer <= 0) {
          this.attachToNearestSidewalk(p);
        }
      } else if (p.isSocialIdle) {
        speed = 0;
        isTalking = true;
      } else if (p.crossing) {
        const cr = p.crossing;
        if (cr.phase === 'approach_curb') {
          const dx = cr.curbStartX - p.x;
          const dz = cr.curbStartZ - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.75) {
            p.x = cr.curbStartX;
            p.z = cr.curbStartZ;
            p.heading = Math.atan2(cr.curbEndX - p.x, cr.curbEndZ - p.z);
            cr.phase = 'wait';
            cr.waitTimer = 0;
            speed = 0;
            handledStepMove = true;
          } else {
            p.heading = Math.atan2(dx, dz);
            const mv = Math.min(dist, speed * stepDt);
            p.x += (dx / dist) * mv;
            p.z += (dz / dist) * mv;
            handledStepMove = true;
          }
          p.isCrossingStreet = false;
        } else if (cr.phase === 'wait') {
          cr.waitTimer += stepDt;
          p.heading = Math.atan2(cr.curbEndX - p.x, cr.curbEndZ - p.z);
          speed = 0;
          handledStepMove = true;
          p.isCrossingStreet = false;

          const sigOk = cr.waitTimer > 14.0 || getPedestrianWalkSignal(cr.nodeId, cr.walkAxis) === 'walk';
          const carThreat = this.hasApproachingVehicleForCrossing(
            cr.curbStartX, cr.curbStartZ, cr.curbEndX, cr.curbEndZ, vehicles, 17.0
          );
          if (cr.waitTimer >= 0.25 && sigOk && !carThreat) {
            cr.phase = 'cross';
            p.isCrossingStreet = true;
          }
        } else if (cr.phase === 'cross') {
          // Hurry slightly in crosswalks; brisk jog if rare jaywalker
          speed = cr.isJaywalk ? Math.max(p.baseSpeed * 1.48, 5.4) : Math.max(p.baseSpeed * 1.08, 3.6);
          const dx = cr.curbEndX - p.x;
          const dz = cr.curbEndZ - p.z;
          const dist = Math.hypot(dx, dz);
          p.isCrossingStreet = true;
          if (dist < 0.8) {
            p.x = cr.curbEndX;
            p.z = cr.curbEndZ;
            p.isCrossingStreet = false;
            if (cr.isJaywalk) {
              p.crossing = null;
            } else {
              cr.phase = 'exit_curb';
            }
            handledStepMove = true;
          } else {
            p.heading = Math.atan2(dx, dz);
            const mv = Math.min(dist, speed * stepDt);
            p.x += (dx / dist) * mv;
            p.z += (dz / dist) * mv;
            handledStepMove = true;
          }
        } else if (cr.phase === 'exit_curb') {
          p.isCrossingStreet = false;
          const dx = cr.endCornerX - p.x;
          const dz = cr.endCornerZ - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.85) {
            p.x = cr.endCornerX;
            p.z = cr.endCornerZ;
            p.crossing = null;
            handledStepMove = true;
          } else {
            p.heading = Math.atan2(dx, dz);
            const mv = Math.min(dist, speed * stepDt);
            p.x += (dx / dist) * mv;
            p.z += (dz / dist) * mv;
            handledStepMove = true;
          }
        }
      } else if (p.swFrom && p.swTo && NODES[p.swFrom] && NODES[p.swTo]) {
        p.isCrossingStreet = false;
        const seg = this.computeSidewalkPoint(p.swFrom, p.swTo, 1.0, p.swSide);
        const dx = seg.endX - p.x;
        const dz = seg.endZ - p.z;
        const dist = Math.hypot(dx, dz);

        // Rare ~4% Ann Arbor jaywalker check once per quiet mid-block (>= 70m)
        const blockKey = `${p.swFrom}->${p.swTo}`;
        if (
          p.jaywalkCooldown <= 0
          && p.jaywalkCheckedBlock !== blockKey
          && seg.len >= 70
          && dist > seg.len * 0.32
          && dist < seg.len * 0.65
        ) {
          p.jaywalkCheckedBlock = blockKey;
          if (Math.random() < JAYWALK_CHANCE) {
            const oppX = p.x - seg.rx * (SIDEWALK_TRACK_OFFSET * 2);
            const oppZ = p.z - seg.rz * (SIDEWALK_TRACK_OFFSET * 2);
            const busy = this.hasApproachingVehicleForCrossing(p.x, p.z, oppX, oppZ, vehicles, 28.0);
            if (!busy && !isInHuronRiver(oppX, oppZ)) {
              p.swSide = -p.swSide;
              p.jaywalkCooldown = 36 + Math.random() * 20;
              p.crossing = {
                nodeId: p.swTo,
                walkAxis: Math.abs(seg.fx) > Math.abs(seg.fz) ? 'ns' : 'ew',
                curbStartX: p.x,
                curbStartZ: p.z,
                curbEndX: oppX,
                curbEndZ: oppZ,
                endCornerX: oppX,
                endCornerZ: oppZ,
                phase: 'cross',
                waitTimer: 0,
                isJaywalk: true,
              };
              p.isCrossingStreet = true;
              p.heading = Math.atan2(oppX - p.x, oppZ - p.z);
              handledStepMove = true;
            }
          }
        }

        if (!handledStepMove) {
          if (dist < 1.6) {
            const prev = p.swFrom;
            const arrivedNode = p.swTo;
            const neighbors = (ADJACENCY[arrivedNode] || []).filter((e) => !e.road.isBridge);
            const nonBack = neighbors.filter((e) => e.to !== prev);
            const pool = nonBack.length ? nonBack : neighbors;
            if (pool.length) {
              const nextTo = pool[Math.floor(Math.random() * pool.length)].to;
              this.planIntersectionTransition(p, prev, arrivedNode, nextTo);
            }
          } else {
            p.heading = Math.atan2(dx, dz);
            const mv = Math.min(dist, speed * stepDt);
            p.x += (dx / dist) * mv;
            p.z += (dz / dist) * mv;
            handledStepMove = true;
          }
        }
      } else if (p.quadWaypoints && p.quadWaypoints.length >= 2) {
        p.isCrossingStreet = false;
        const tgt = p.quadWaypoints[p.quadWpIdx || 0];
        const dx = tgt.x - p.x;
        const dz = tgt.z - p.z;
        if (Math.hypot(dx, dz) < 2.2) {
          let next = (p.quadWpIdx || 0) + (p.quadWpDir || 1);
          if (next >= p.quadWaypoints.length) {
            p.quadWpDir = -1;
            next = p.quadWaypoints.length - 2;
          } else if (next < 0) {
            p.quadWpDir = 1;
            next = 1;
          }
          p.quadWpIdx = next;
        } else {
          p.heading = Math.atan2(dx, dz);
        }
      } else if (p.isPlazaWalker && p.plazaCenter) {
        p.isCrossingStreet = false;
        p.turnTimer -= stepDt;
        const distFromPlaza = Math.hypot(p.x - p.plazaCenter.x, p.z - p.plazaCenter.z);
        if (distFromPlaza > p.plazaCenter.r) {
          p.heading = Math.atan2(p.plazaCenter.x - p.x, p.plazaCenter.z - p.z);
          p.turnTimer = 2.5;
        } else if (p.turnTimer <= 0) {
          p.turnTimer = 2.2 + Math.random() * 3.5;
          p.heading += (Math.random() - 0.5) * 1.4;
        }
        // Strictly prevent plaza walkers from stepping onto active road asphalt
        const nextX = p.x + Math.sin(p.heading) * speed * stepDt;
        const nextZ = p.z + Math.cos(p.heading) * speed * stepDt;
        if (isPointOnRoadAsphalt(nextX, nextZ, 0.85)) {
          p.heading = Math.atan2(p.plazaCenter.x - p.x, p.plazaCenter.z - p.z);
          p.turnTimer = 2.0;
          speed *= 0.4;
        }
      } else {
        // Fallback: attach stray ambient civilian to nearest sidewalk instead of wandering into traffic
        if (p.role === 'civilian') {
          this.attachToNearestSidewalk(p);
        } else {
          p.turnTimer -= stepDt;
          if (p.turnTimer <= 0) {
            p.turnTimer = 2 + Math.random() * 4;
            p.heading += (Math.random() - 0.5) * 1.6;
          }
        }
      }

      if (!handledStepMove && speed > 0) {
        p.x += Math.sin(p.heading) * speed * stepDt;
        p.z += Math.cos(p.heading) * speed * stepDt;
      }

      if (isInHuronRiver(p.x, p.z)) {
        p.heading += Math.PI;
        p.z = p.z < RIVER_Z ? RIVER_Z - RIVER_HALF_WIDTH - 3 : RIVER_Z + RIVER_HALF_WIDTH + 3;
      }

      if (!isFarCivilian) {
        for (const c of this.world.colliders) {
          if (p.x > c.minX - 0.5 && p.x < c.maxX + 0.5 && p.z > c.minZ - 0.5 && p.z < c.maxZ + 0.5) {
            p.heading += Math.PI * 0.75;
            p.x += Math.sin(p.heading) * 1.2;
            p.z += Math.cos(p.heading) * 1.2;
            break;
          }
        }

        // Smooth radial push-out & gentle tangential steering around solid trunks/poles (zero jitter!)
        if (this.world?.forEachNearbyCircleCollider) {
          const pedR = 0.48;
          const pFx = Math.sin(p.heading);
          const pFz = Math.cos(p.heading);
          this.world.forEachNearbyCircleCollider(p.x, p.z, 1.8, (c) => {
            const dx = p.x - c.x;
            const dz = p.z - c.z;
            const dSq = dx * dx + dz * dz;
            const minD = pedR + c.r;
            const avoidD = minD + 0.75;
            if (dSq >= avoidD * avoidD) return;
            const d = Math.sqrt(dSq) || 0.001;
            const nx = dx / d;
            const nz = dz / d;
            if (d < minD) {
              p.x = c.x + nx * (minD + 0.02);
              p.z = c.z + nz * (minD + 0.02);
            }
            // Gently steer along the tangent when walking toward the trunk
            const intoDot = pFx * nx + pFz * nz;
            if (intoDot < -0.15) {
              const side = pFx * nz - pFz * nx;
              const steerDir = side >= 0 ? 1 : -1;
              p.heading += steerDir * Math.min(0.65, stepDt * 3.8);
            }
          });
        }

        // Keep non-fleeing, non-crossing civilians cleanly off road asphalt even after collider deflection
        if (p.role === 'civilian' && p.fleeTimer <= 0 && !p.isCrossingStreet && !(p.crossing && p.crossing.phase === 'cross')) {
          if (isPointOnRoadAsphalt(p.x, p.z, 0.25)) {
            const safe = pushPointOffRoadAsphalt(p.x, p.z, SIDEWALK_TRACK_OFFSET);
            p.x = safe.x;
            p.z = safe.z;
          }
        }
      }

      if (p.isCrossingStreet) {
        this.crossingPeds.push(p);
      }

      // Distance-culled & mid-range throttled biomechanical joint animation (full 60Hz <65m, 30Hz 65..120m, culled >120m)
      if (distP < 120) {
        if (speed > 0.15) {
          p.walkCycle += stepDt * speed * 2.05;
        }
        if (distP < 65 || ((i + this._frameCounter) & 1) === 0) {
          animateCharacterRig(p.rig, {
            walkCycle: p.walkCycle,
            speed,
            isSprinting: speed > 5.8,
            isArmed,
            weaponId: isArmed ? (p.role === 'cop' ? 'pistol' : 'smg') : 'fists',
            idleTime: this.clock + p.idleOffset,
            isTalking,
            isWaving,
          });
        }
      }

      p.y = getSurfaceElevation(p.x, p.z);
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = p.heading;
      if (p.rig?.contactShadow) {
        p.rig.contactShadow.visible = distP < 80;
      }
    }
  }
}
