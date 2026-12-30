import {
  WORLD_BOUNDS,
  HIGHWAY_CORRIDOR_BOUNDS,
  UM_GOLF_SAND_ZONES,
  UM_GOLF_WATER_ZONES,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  NODES,
  ROADS,
  MAIZE_N_SPRAY,
  getDistrictAt,
} from './worldData.js';

// Tier-1 iconic Ann Arbor & UM landmarks prioritized at 1.0x overview zoom
const TIER1_LANDMARK_PATTERNS = [
  'Big House',
  'Crisler Center',
  'Michigan Union',
  'Angell Hall',
  'Burton Memorial',
  'Rackham',
  'University Hospital',
  'Mott Children',
  'Lurie Bell Tower',
  'Huron Towers',
  'Duderstadt',
  'Bursley Hall',
  'Mcity Test Facility',
  'UMTRI',
  'NCRC Research',
  'Kroger',
  'Plum Market',
  'Lucky Kitchen',
  'DoubleTree',
  'Zingerman',
  'Amtrak Station',
  'Michigan Theater',
  'Nickels Arcade',
  'Tower Plaza',
  'Law Quad',
  'Yost Ice Arena',
  'First National',
  'Kerrytown Market',
  'UM Golf Course',
  'Burns Park',
  'Buhr Park',
  'Revel & Roll',
  "Good Time Charley's",
  'Briarwood Mall',
  'Municipal Airport',
  'ARB Runway',
  'Costco Wholesale',
];

function isTier1Landmark(label = '') {
  return TIER1_LANDMARK_PATTERNS.some((pat) => label.includes(pat));
}

function drawAircraftIconShape(ctx, size = 7) {
  ctx.beginPath();
  // Nose -> starboard wing -> tail -> port wing
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.22, -size * 0.28);
  ctx.lineTo(size * 0.98, size * 0.12);
  ctx.lineTo(size * 0.98, size * 0.34);
  ctx.lineTo(size * 0.22, size * 0.10);
  ctx.lineTo(size * 0.20, size * 0.68);
  ctx.lineTo(size * 0.52, size * 0.92);
  ctx.lineTo(size * 0.52, size * 1.05);
  ctx.lineTo(0, size * 0.88);
  ctx.lineTo(-size * 0.52, size * 1.05);
  ctx.lineTo(-size * 0.52, size * 0.92);
  ctx.lineTo(-size * 0.20, size * 0.68);
  ctx.lineTo(-size * 0.22, size * 0.10);
  ctx.lineTo(-size * 0.98, size * 0.34);
  ctx.lineTo(-size * 0.98, size * 0.12);
  ctx.lineTo(-size * 0.22, -size * 0.28);
  ctx.closePath();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export class MinimapRenderer {
  constructor(radarCanvas, fullCanvas, mapBuildings) {
    this.radarCanvas = radarCanvas;
    this.rCtx = radarCanvas.getContext('2d');
    this.fullCanvas = fullCanvas;
    this.fCtx = fullCanvas.getContext('2d');
    this.mapBuildings = mapBuildings;
    this.flashPhase = 0;

    // Interactive Full-Screen GPS Map view state
    this.zoom = 1.0;
    this.panX = 0; // world-space pan offset
    this.panZ = 0;
    this.filterMode = 'all'; // 'all' | 'poi' | 'landmarks' | 'clean'
    this.showStoryMissions = true;
    this.showSideHustles = true;
    this.showCompletedMissions = false;
    this.hoveredItem = null;
    this.lastFullState = null;

    // Logical CSS viewport size (backing canvas is 2x for crisp HiDPI text)
    this.viewW = 860;
    this.viewH = 600;
    this.dpr = 2;
  }

  resetView() {
    this.zoom = 1.0;
    this.panX = 0;
    this.panZ = 0;
  }

  focusWorldPoint(wx, wz, zoom = 2.6) {
    this.zoom = Math.max(1.0, Math.min(5.5, zoom));
    const worldCenterX = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) / 2;
    const worldCenterZ = (WORLD_BOUNDS.minZ + WORLD_BOUNDS.maxZ) / 2;
    this.panX = wx - worldCenterX;
    this.panZ = wz - worldCenterZ;
    this.clampPan();
  }

  setFilterMode(mode) {
    this.filterMode = mode;
  }

  setLayerVisible(layer, visible) {
    if (layer === 'story') this.showStoryMissions = Boolean(visible);
    else if (layer === 'hustles') this.showSideHustles = Boolean(visible);
    else if (layer === 'completed') this.showCompletedMissions = Boolean(visible);
  }

  getVisibleMarkers(state, { forRadar = false } = {}) {
    const out = [];
    for (const m of state.markers || []) {
      const isCompleted = Boolean(m.isCompleted || m.markerType === 'completed');
      const isHustle = Boolean(m.isSideHustle || m.markerType === 'side_hustle');
      const isObjective = m.markerType === 'objective';

      if (isCompleted) {
        if (!forRadar && this.showCompletedMissions) out.push(m);
        continue;
      }
      if (isHustle) {
        if (this.showSideHustles) out.push(m);
        continue;
      }
      if (isObjective || this.showStoryMissions) {
        out.push(m);
      }
    }
    return out;
  }

  zoomAt(factor, cssX = this.viewW / 2, cssY = this.viewH / 2) {
    const before = this.screenToWorld(cssX, cssY);
    this.zoom = Math.max(1.0, Math.min(5.5, this.zoom * factor));
    if (this.zoom <= 1.01) {
      this.zoom = 1.0;
      this.panX = 0;
      this.panZ = 0;
      return;
    }
    const after = this.screenToWorld(cssX, cssY);
    this.panX += before.wx - after.wx;
    this.panZ += before.wz - after.wz;
    this.clampPan();
  }

  panByPixels(dxCss, dyCss) {
    const { scale } = this.getTransform();
    this.panX -= dxCss / scale;
    this.panZ -= dyCss / scale;
    this.clampPan();
  }

  clampPan() {
    const halfW = (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) * 0.5;
    const halfH = (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ) * 0.5;
    this.panX = Math.max(-halfW * 0.85, Math.min(halfW * 0.85, this.panX));
    this.panZ = Math.max(-halfH * 0.85, Math.min(halfH * 0.85, this.panZ));
  }

  getTransform() {
    const worldW = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
    const worldH = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;
    const baseScale = Math.min((this.viewW - 44) / worldW, (this.viewH - 44) / worldH);
    const scale = baseScale * this.zoom;
    const centerX = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) / 2 + this.panX;
    const centerZ = (WORLD_BOUNDS.minZ + WORLD_BOUNDS.maxZ) / 2 + this.panZ;
    const ox = this.viewW / 2 - centerX * scale;
    const oz = this.viewH / 2 - centerZ * scale;
    return { scale, ox, oz };
  }

  worldToScreen(wx, wz) {
    const { scale, ox, oz } = this.getTransform();
    return { sx: wx * scale + ox, sy: wz * scale + oz };
  }

  screenToWorld(sx, sy) {
    const { scale, ox, oz } = this.getTransform();
    return { wx: (sx - ox) / scale, wz: (sy - oz) / scale };
  }

  hitTestFullMap(cssX, cssY) {
    const state = this.lastFullState;
    if (!state) return null;

    const { wx, wz } = this.screenToWorld(cssX, cssY);
    const district = getDistrictAt(wx, wz);

    // 1. Check Player
    const pScr = this.worldToScreen(state.px, state.pz);
    if (Math.hypot(cssX - pScr.sx, cssY - pScr.sy) < 12) {
      return {
        badge: 'PLAYER',
        color: '#ffffff',
        title: 'Your Current Location',
        detail: district,
        wx: state.px,
        wz: state.pz,
      };
    }

    // 2. Check Mission & Side Hustle Markers
    const visibleMarkers = this.getVisibleMarkers(state, { forRadar: false });
    for (const m of visibleMarkers) {
      const ms = this.worldToScreen(m.x, m.z);
      if (Math.hypot(cssX - ms.sx, cssY - ms.sy) < 13) {
        if (m.isCompleted || m.markerType === 'completed') {
          return {
            badge: 'COMPLETED • REPLAYABLE',
            color: '#94a3b8',
            title: m.title || 'Completed Mission',
            detail: `${m.categoryLabel || 'Story Mission'} • ${state.allMissionsCompleted ? 'Click to set as active replay beacon' : 'Already completed'}`,
            wx: m.x,
            wz: m.z,
            missionId: m.missionId,
            isCompleted: true,
          };
        }
        if (m.isSideHustle || m.markerType === 'side_hustle') {
          return {
            badge: 'SIDE HUSTLE [V]',
            color: m.color || '#60a5fa',
            title: m.title || 'Optional Activity',
            detail: `${district} • Repeatable activity — press [V] to start`,
            wx: m.x,
            wz: m.z,
          };
        }
        const badge = m.markerType === 'objective'
          ? 'ACTIVE OBJECTIVE'
          : m.isReplay
            ? `REPLAY • ${(m.categoryLabel || 'STORY').toUpperCase()}`
            : `STORY • ${(m.categoryLabel || 'MISSION').toUpperCase()}`;
        return {
          badge,
          color: m.color || '#ffcb05',
          title: m.title || 'Active Mission Objective',
          detail: `${district} • Approach or drive into beacon to start`,
          wx: m.x,
          wz: m.z,
          missionId: m.missionId,
        };
      }
    }

    // 2B. Check Flyable Prop Plane at ARB Airport
    for (const ac of state.aircraft || []) {
      if (ac.destroyed || ac === state.playerAircraft) continue;
      const acScr = this.worldToScreen(ac.x, ac.z);
      if (Math.hypot(cssX - acScr.sx, cssY - acScr.sy) < 13) {
        return {
          badge: 'FLYABLE AIRCRAFT [F / E]',
          color: '#38bdf8',
          title: `${ac.name} (${ac.tailNumber || 'N1817M'})`,
          detail: `${district} • Walk up & press [F] or [E] to pilot across Ann Arbor`,
          wx: ac.x,
          wz: ac.z,
        };
      }
    }

    // 3. Check Maize 'n' Spray
    const spScr = this.worldToScreen(MAIZE_N_SPRAY.x, MAIZE_N_SPRAY.z);
    if (Math.hypot(cssX - spScr.sx, cssY - spScr.sy) < 12) {
      return {
        badge: 'CUSTOM AUTO [G]',
        color: '#38bdf8',
        title: "Maize 'n' Spray Customs",
        detail: 'Respray, Winged-Helmet Livery, Twin-Turbo, Armor & Clear Wanted Stars',
        wx: MAIZE_N_SPRAY.x,
        wz: MAIZE_N_SPRAY.z,
      };
    }

    // 4. Check Safehouses & Shops
    for (const vi of state.venueIcons || []) {
      const vs = this.worldToScreen(vi.x, vi.z);
      if (Math.hypot(cssX - vs.sx, cssY - vs.sy) < 12) {
        const kindBadge = vi.kind === 'safehouse'
          ? (vi.owned ? 'OWNED SAFEHOUSE [G]' : 'SAFEHOUSE FOR SALE [G]')
          : vi.kind === 'outfits'
            ? 'APPAREL & GEAR [G]'
            : 'DINING & BUFFS [G]';
        const extraDetail = vi.kind === 'safehouse' && vi.owned
          ? `${district} • Press [G] on-site to rest, save, or Fast Travel ($50)`
          : district;
        return {
          badge: kindBadge,
          color: vi.color,
          title: vi.label,
          detail: extraDetail,
          wx: vi.x,
          wz: vi.z,
        };
      }
    }

    // 5. Check Buildings (smallest containing footprint wins so nested/adjacent buildings inspect cleanly)
    let bestBldg = null;
    let bestArea = Infinity;
    for (const b of this.mapBuildings) {
      if (!b.label) continue;
      if (
        wx >= b.x - b.w / 2 &&
        wx <= b.x + b.w / 2 &&
        wz >= b.z - b.d / 2 &&
        wz <= b.z + b.d / 2
      ) {
        const area = b.w * b.d;
        if (area < bestArea) {
          bestArea = area;
          bestBldg = b;
        }
      }
    }
    if (bestBldg) {
      return {
        badge: isTier1Landmark(bestBldg.label) ? 'ICONIC LANDMARK' : 'BUILDING',
        color: '#facc15',
        title: bestBldg.label,
        detail: district,
        bldg: bestBldg,
      };
    }

    // 6. Check Nearest Street Segment
    let bestRoad = null;
    let bestDist = 10.5;
    for (const r of ROADS) {
      if (!r.name) continue;
      const na = NODES[r.a];
      const nb = NODES[r.b];
      const vx = nb.x - na.x;
      const vz = nb.z - na.z;
      const lenSq = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(1, ((wx - na.x) * vx + (wz - na.z) * vz) / lenSq));
      const px = na.x + vx * t;
      const pz = na.z + vz * t;
      const d = Math.hypot(wx - px, wz - pz);
      if (d < bestDist) {
        bestDist = d;
        bestRoad = r;
      }
    }
    if (bestRoad) {
      return {
        badge: 'STREET',
        color: '#94a3b8',
        title: bestRoad.name,
        detail: district,
      };
    }

    return {
      badge: 'DISTRICT',
      color: '#64748b',
      title: district,
      detail: `Coords (${Math.round(wx)}, ${Math.round(wz)}) • Scroll to zoom, drag to pan`,
    };
  }

  drawGpsRoute(ctx, gpsPath, scale, { outerWidth = 7.4, mainWidth = 4.4, coreWidth = 1.6, glowBlur = 6 } = {}) {
    if (!gpsPath || gpsPath.length < 2) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const tracePath = () => {
      ctx.beginPath();
      ctx.moveTo(gpsPath[0].x * scale, gpsPath[0].z * scale);
      for (let i = 1; i < gpsPath.length; i++) {
        ctx.lineTo(gpsPath[i].x * scale, gpsPath[i].z * scale);
      }
    };

    // High-contrast dark casing outline so the GPS route pops in night/rain/snow
    ctx.strokeStyle = 'rgba(4, 9, 20, 0.92)';
    ctx.lineWidth = outerWidth;
    tracePath();
    ctx.stroke();

    // Vibrant neon fuchsia-magenta route body with crisp glow
    ctx.shadowColor = 'rgba(244, 114, 182, 0.85)';
    ctx.shadowBlur = glowBlur;
    ctx.strokeStyle = '#ff4df0';
    ctx.lineWidth = mainWidth;
    tracePath();
    ctx.stroke();

    // Bright center highlight filament for effortless readability
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 240, 255, 0.9)';
    ctx.lineWidth = coreWidth;
    tracePath();
    ctx.stroke();
    ctx.restore();
  }

  drawPulsingTargetRing(ctx, x, y, baseRadius = 8, color = '#f0abfc') {
    const t = (this.flashPhase * 0.16) % 1;
    const ringR = baseRadius + t * (baseRadius * 1.55);
    const alpha = Math.max(0, 1 - t);

    ctx.save();
    // Soft static halo behind the active destination
    ctx.strokeStyle = 'rgba(255, 203, 5, 0.35)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y, baseRadius + 2.5, 0, Math.PI * 2);
    ctx.stroke();

    // Expanding outer pulse ring
    ctx.globalAlpha = alpha * 0.92;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp dark outer rim for visibility against bright backgrounds
    ctx.globalAlpha = alpha * 0.45;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(x, y, ringR + 1.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderRadar(state, dt) {
    this.flashPhase += dt * 9;
    const ctx = this.rCtx;
    const w = this.radarCanvas.width;
    const h = this.radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 0.44; // pixels per world unit

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // Grass background
    ctx.fillStyle = '#1b3320';
    ctx.fillRect(0, 0, w, h);

    // Translate so player is centered (North-up GTA radar)
    ctx.translate(cx - state.px * scale, cy - state.pz * scale);

    this.drawWorldGeometry(ctx, scale);

    // High-contrast GPS Route Line
    this.drawGpsRoute(ctx, state.gpsPath, scale, {
      outerWidth: 7.4,
      mainWidth: 4.4,
      coreWidth: 1.5,
      glowBlur: 5,
    });

    // Maize 'n' Spray icon
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(MAIZE_N_SPRAY.x * scale, MAIZE_N_SPRAY.z * scale, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Safehouses & Shops on Radar
    if (state.venueIcons) {
      for (const vi of state.venueIcons) {
        ctx.fillStyle = vi.color;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1.4;
        if (vi.kind === 'safehouse') {
          ctx.fillRect(vi.x * scale - 4.5, vi.z * scale - 4.5, 9, 9);
          ctx.strokeRect(vi.x * scale - 4.5, vi.z * scale - 4.5, 9, 9);
        } else {
          ctx.beginPath();
          ctx.arc(vi.x * scale, vi.z * scale, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // Traffic & police / mission targets on radar
    for (const v of state.vehicles) {
      if (v === state.playerVehicle || v.destroyed) continue;
      if (v.isPolice) {
        const isRed = Math.sin(this.flashPhase) > 0;
        ctx.fillStyle = isRed ? '#ff3b4e' : '#3b82f6';
        ctx.beginPath();
        ctx.arc(v.x * scale, v.z * scale, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (v.isMissionTarget) {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(v.x * scale, v.z * scale, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Mission Start Markers / Active Objective Marker (keep radar focused on nearby unlocked/active markers)
    const radarMarkers = this.getVisibleMarkers(state, { forRadar: true });
    for (const m of radarMarkers) {
      const distWorld = Math.hypot(m.x - state.px, m.z - state.pz);
      if (m.isSideHustle && distWorld > 250) continue; // Only show nearby optional hustles on radar

      if (m.isSideHustle) {
        // Distinct softer diamond shape for optional side hustles
        const mx = m.x * scale;
        const mz = m.z * scale;
        ctx.save();
        ctx.translate(mx, mz);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = m.color || '#60a5fa';
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-4.2, -4.2, 8.4, 8.4);
        ctx.strokeRect(-4.2, -4.2, 8.4, 8.4);
        ctx.restore();
        continue;
      }

      // Bright yellow/gold circle for unlocked Story Missions (or magenta for active objective)
      ctx.fillStyle = m.color || '#ffcb05';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(m.x * scale, m.z * scale, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (m.shortLabel) {
        ctx.fillStyle = '#000';
        ctx.font = '900 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(m.shortLabel, m.x * scale, m.z * scale + 0.5);
      }
    }

    // Pulsing ring around active destination marker (on-radar or clamped to radar edge)
    if (state.primaryTarget) {
      const dx = (state.primaryTarget.x - state.px) * scale;
      const dz = (state.primaryTarget.z - state.pz) * scale;
      const dist = Math.hypot(dx, dz);
      const maxR = cx - 13;
      if (dist > maxR) {
        const ex = state.px * scale + (dx / dist) * maxR;
        const ez = state.pz * scale + (dz / dist) * maxR;
        this.drawPulsingTargetRing(ctx, ex, ez, 6.2, '#f0abfc');
        ctx.fillStyle = '#f0abfc';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, ez, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        this.drawPulsingTargetRing(
          ctx,
          state.primaryTarget.x * scale,
          state.primaryTarget.z * scale,
          7.2,
          '#f0abfc'
        );
      }
    }

    // Flyable Aircraft on Radar (when not currently piloted)
    if (state.aircraft) {
      for (const ac of state.aircraft) {
        if (ac.destroyed || ac === state.playerAircraft) continue;
        ctx.save();
        ctx.translate(ac.x * scale, ac.z * scale);
        ctx.rotate(-ac.heading + Math.PI);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#00274c';
        ctx.lineWidth = 1.6;
        drawAircraftIconShape(ctx, 6.8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Player Arrow (or Aircraft Silhouette when flying!)
    ctx.save();
    ctx.translate(state.px * scale, state.pz * scale);
    ctx.rotate(-state.heading + Math.PI);
    if (state.playerAircraft) {
      ctx.fillStyle = '#ffcb05';
      ctx.strokeStyle = '#00274c';
      ctx.lineWidth = 1.8;
      drawAircraftIconShape(ctx, 8.2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#00274c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 7);
      ctx.lineTo(0, 4);
      ctx.lineTo(-6, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  renderFullMap(state, dt = 0) {
    if (dt > 0) {
      this.flashPhase += dt * 9;
    }
    this.lastFullState = state;
    const ctx = this.fCtx;

    // Ensure backing store is HiDPI 2x for razor-sharp typography
    const targetW = this.viewW * this.dpr;
    const targetH = this.viewH * this.dpr;
    if (this.fullCanvas.width !== targetW || this.fullCanvas.height !== targetH) {
      this.fullCanvas.width = targetW;
      this.fullCanvas.height = targetH;
    }

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    // Rich dark satellite-parkland cartographic backdrop
    ctx.fillStyle = '#101f16';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const { scale, ox, oz } = this.getTransform();

    // --- 1. WORLD GEOMETRY LAYER (Rivers, Parks, Roads, Building Footprints — NO raw overlapping text!) ---
    ctx.save();
    ctx.translate(ox, oz);
    this.drawWorldGeometry(ctx, scale, true);

    // Highlight hovered building footprint if any
    if (this.hoveredItem?.bldg) {
      const hb = this.hoveredItem.bldg;
      ctx.strokeStyle = '#ffcb05';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(
        (hb.x - hb.w / 2) * scale - 1.5,
        (hb.z - hb.d / 2) * scale - 1.5,
        hb.w * scale + 3,
        hb.d * scale + 3
      );
    }

    // High-contrast GPS Route Line
    this.drawGpsRoute(ctx, state.gpsPath, scale, {
      outerWidth: 8.6,
      mainWidth: 4.8,
      coreWidth: 1.7,
      glowBlur: 7,
    });

    // Subtle moving traffic dots (so players can even see active Ann Arbor traffic flow on GPS!)
    for (const v of state.vehicles) {
      if (v.destroyed || v === state.playerVehicle) continue;
      if (v.isPolice) {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(v.x * scale, v.z * scale, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (!v.isParked) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
        ctx.beginPath();
        ctx.arc(v.x * scale, v.z * scale, Math.max(1.8, 2.2 * Math.min(1.5, this.zoom)), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // --- 2. SCREEN-SPACE COLLISION-FREE ICON & LABEL ENGINE ---
    // Every icon and pill label registers a padded screen-space AABB; NO two labels can EVER overlap!
    const placedBoxes = [];

    const isInsideViewport = (sx, sy, pad = 24) =>
      sx >= -pad && sx <= this.viewW + pad && sy >= -pad && sy <= this.viewH + pad;

    const hasCollision = (box) => {
      if (box.x1 < 6 || box.y1 < 6 || box.x2 > this.viewW - 6 || box.y2 > this.viewH - 6) {
        return true; // keep all pills cleanly inside the map frame
      }
      for (const b of placedBoxes) {
        if (!(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)) {
          return true;
        }
      }
      return false;
    };

    const reserveCircle = (sx, sy, r) => {
      placedBoxes.push({ x1: sx - r, y1: sy - r, x2: sx + r, y2: sy + r });
    };

    const tryDrawPillLabel = (
      text,
      anchorX,
      anchorY,
      {
        font = '700 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fg = '#f8fafc',
        bg = 'rgba(8, 14, 26, 0.86)',
        border = 'rgba(255, 255, 255, 0.22)',
        padX = 4,
        padY = 2,
        margin = 2,
        offsets = [{ dx: 0, dy: 0, align: 'center' }],
      } = {}
    ) => {
      ctx.font = font;
      const textW = ctx.measureText(text).width;
      const pillW = textW + padX * 2;
      const pillH = 15 + (padY - 3) * 2;

      for (const off of offsets) {
        let x1 = anchorX + off.dx;
        if (off.align === 'center') x1 -= pillW / 2;
        else if (off.align === 'right') x1 -= pillW;
        const y1 = anchorY + off.dy - pillH / 2;

        const candidate = {
          x1: x1 - margin,
          y1: y1 - margin,
          x2: x1 + pillW + margin,
          y2: y1 + pillH + margin,
        };
        if (!hasCollision(candidate)) {
          placedBoxes.push(candidate);
          drawRoundedRect(ctx, x1, y1, pillW, pillH, 4.5);
          ctx.fillStyle = bg;
          ctx.fill();
          if (border) {
            ctx.strokeStyle = border;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          ctx.fillStyle = fg;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, x1 + pillW / 2, y1 + pillH / 2 + 0.5);
          return true;
        }
      }
      return false;
    };

    const cardinalOffsets = (r) => [
      { dx: r + 5, dy: 0, align: 'left' },
      { dx: -(r + 5), dy: 0, align: 'right' },
      { dx: 0, dy: -(r + 10), align: 'center' },
      { dx: 0, dy: r + 10, align: 'center' },
    ];

    // 2A. Reserve & Draw Player Directional Marker (Highest Priority)
    const pScr = this.worldToScreen(state.px, state.pz);
    reserveCircle(pScr.sx, pScr.sy, 11);

    // 2B. Reserve & Draw Mission Icons, Safehouses, Maize 'n' Spray & Shops
    const showPois = this.filterMode === 'all' || this.filterMode === 'poi';
    const missionScreens = [];
    if (this.filterMode !== 'landmarks') {
      const visibleMarkers = this.getVisibleMarkers(state, { forRadar: false });
      for (const m of visibleMarkers) {
        const ms = this.worldToScreen(m.x, m.z);
        if (!isInsideViewport(ms.sx, ms.sy)) continue;
        reserveCircle(ms.sx, ms.sy, m.isSideHustle || m.isCompleted ? 8 : 10);
        missionScreens.push({ m, sx: ms.sx, sy: ms.sy });
      }
    }

    const spScr = this.worldToScreen(MAIZE_N_SPRAY.x, MAIZE_N_SPRAY.z);
    if (showPois && isInsideViewport(spScr.sx, spScr.sy)) {
      reserveCircle(spScr.sx, spScr.sy, 9);
    }

    const venueScreens = [];
    if (showPois && state.venueIcons) {
      for (const vi of state.venueIcons) {
        const vs = this.worldToScreen(vi.x, vi.z);
        if (!isInsideViewport(vs.sx, vs.sy)) continue;
        reserveCircle(vs.sx, vs.sy, 9);
        venueScreens.push({ vi, sx: vs.sx, sy: vs.sy });
      }
    }

    // Draw Maize 'n' Spray Icon Badge
    if (showPois && isInsideViewport(spScr.sx, spScr.sy)) {
      ctx.fillStyle = '#0ea5e9';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(spScr.sx, spScr.sy, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#020617';
      ctx.font = '900 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', spScr.sx, spScr.sy + 0.5);
    }

    // Draw Flyable Prop Aircraft Icon on Full Map (when unoccupied)
    if (showPois && state.aircraft) {
      for (const ac of state.aircraft) {
        if (ac.destroyed || ac === state.playerAircraft) continue;
        const acs = this.worldToScreen(ac.x, ac.z);
        if (!isInsideViewport(acs.sx, acs.sy)) continue;
        reserveCircle(acs.sx, acs.sy, 9);
        ctx.save();
        ctx.translate(acs.sx, acs.sy);
        ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(-ac.heading + Math.PI);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 1.6;
        drawAircraftIconShape(ctx, 6.8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw Safehouses & Shops Badges
    for (const { vi, sx, sy } of venueScreens) {
      ctx.fillStyle = vi.color;
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2;
      if (vi.kind === 'safehouse') {
        drawRoundedRect(ctx, sx - 6.8, sy - 6.8, 13.6, 13.6, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#020617';
        ctx.font = '900 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('H', sx, sy + 0.5);
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, 6.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const ch = vi.kind === 'outfits' ? 'M' : vi.label[0];
        ctx.fillStyle = '#020617';
        ctx.font = '900 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, sx, sy + 0.5);
      }
    }

    // Draw Mission Start / Objective / Side Hustle / Completed Badges
    // Layer order: completed (back) -> side hustles -> story/active (front)
    const orderedBadges = [...missionScreens].sort((a, b) => {
      const rank = (m) => (m.isCompleted ? 0 : m.isSideHustle ? 1 : 2);
      return rank(a.m) - rank(b.m);
    });
    for (const { m, sx, sy } of orderedBadges) {
      if (m.isCompleted) {
        ctx.fillStyle = 'rgba(71, 85, 105, 0.88)';
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx, sy, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '900 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', sx, sy + 0.5);
        continue;
      }

      if (m.isSideHustle) {
        // Distinct softer diamond badge for optional Side Hustles
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = m.color || '#60a5fa';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-5.8, -5.8, 11.6, 11.6);
        ctx.strokeRect(-5.8, -5.8, 11.6, 11.6);
        ctx.restore();

        ctx.fillStyle = '#020617';
        ctx.font = '900 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(m.shortLabel || 'H', sx, sy + 0.5);
        continue;
      }

      // Bright gold circle for Story Missions / magenta for Active Objective
      ctx.fillStyle = m.color || '#ffcb05';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sx, sy, 8.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#020617';
      ctx.font = '900 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.shortLabel || '★', sx, sy + 0.5);
    }

    // Pulsing ring around active destination on the full [M] map
    if (state.primaryTarget) {
      const ptScr = this.worldToScreen(state.primaryTarget.x, state.primaryTarget.z);
      if (isInsideViewport(ptScr.sx, ptScr.sy, 40)) {
        this.drawPulsingTargetRing(ctx, ptScr.sx, ptScr.sy, 10.5, '#f0abfc');
      }
    }

    // Draw Player Arrow & Pulsing Halo on top of icons
    ctx.save();
    ctx.translate(pScr.sx, pScr.sy);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-state.heading + Math.PI);
    if (state.playerAircraft) {
      ctx.fillStyle = '#ffcb05';
      ctx.strokeStyle = '#00274c';
      ctx.lineWidth = 2.0;
      drawAircraftIconShape(ctx, 9.2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#00274c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(6.5, 7.5);
      ctx.lineTo(0, 4.2);
      ctx.lineTo(-6.5, 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // --- 2C. PRIORITY-ORDERED NON-OVERLAPPING TEXT PILLS ---
    // Priority 1: Story Mission & Active Objective Titles
    for (const { m, sx, sy } of missionScreens) {
      if (!m.title || m.isSideHustle || m.isCompleted) continue;
      tryDrawPillLabel(m.title, sx, sy, {
        font: '800 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fg: m.color || '#fef08a',
        bg: 'rgba(15, 23, 42, 0.92)',
        border: m.color ? `${m.color}b8` : 'rgba(255, 203, 5, 0.65)',
        margin: 4,
        offsets: cardinalOffsets(9),
      });
    }

    // Priority 1B: Side Hustle Labels (only in 'poi' filter or when zoomed in)
    if (this.filterMode === 'poi' || this.zoom >= 1.25) {
      for (const { m, sx, sy } of missionScreens) {
        if (!m.title || !m.isSideHustle) continue;
        tryDrawPillLabel(m.title, sx, sy, {
          font: '700 9px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          fg: '#cbd5e1',
          bg: 'rgba(15, 23, 42, 0.84)',
          border: 'rgba(96, 165, 250, 0.45)',
          margin: 4,
          offsets: cardinalOffsets(8),
        });
      }
    }

    // Priority 2: Safehouse & Shop Names (shown in 'poi' mode, or when non-overlapping!)
    if (showPois) {
      if (this.filterMode === 'poi' || this.zoom >= 1.2) {
        tryDrawPillLabel("Maize 'n' Spray", spScr.sx, spScr.sy, {
          font: '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          fg: '#7dd3fc',
          bg: 'rgba(8, 17, 32, 0.88)',
          border: 'rgba(56, 189, 248, 0.5)',
          margin: 4,
          offsets: cardinalOffsets(8),
        });
      }
      // Owned safehouses first, then shops
      const sortedVenues = [...venueScreens].sort((a, b) =>
        (b.vi.kind === 'safehouse' ? 1 : 0) - (a.vi.kind === 'safehouse' ? 1 : 0)
      );
      for (const { vi, sx, sy } of sortedVenues) {
        if (this.filterMode !== 'poi' && vi.kind !== 'safehouse' && this.zoom < 1.35) continue;
        tryDrawPillLabel(vi.label, sx, sy, {
          font: '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          fg: vi.kind === 'safehouse' ? (vi.owned ? '#6ee7b7' : '#fcd34d') : '#e2e8f0',
          bg: 'rgba(8, 17, 32, 0.88)',
          border: 'rgba(255, 255, 255, 0.22)',
          margin: 4,
          offsets: cardinalOffsets(8),
        });
      }
    }

    // Priority 3: Clean District Headers (soft gold-blue cartographic headers)
    const districtAnchors = [
      { name: 'PLYMOUTH RD CORRIDOR', wx: 186, wz: -770 },
      { name: 'NORTHWOOD I–V', wx: 72, wz: -650 },
      { name: 'NCRC & UMTRI', wx: 338, wz: -647 },
      { name: 'MCITY', wx: 491, wz: -649.5 },
      { name: 'NORTH CAMPUS', wx: 32, wz: -472 },
      { name: 'HURON RIVER', wx: 65, wz: RIVER_Z },
      { name: 'KERRYTOWN & DEPOT', wx: -120, wz: -222 },
      { name: 'MICHIGAN MEDICINE', wx: 225, wz: -185 },
      { name: 'DOWNTOWN MAIN ST', wx: -235, wz: -10 },
      { name: 'THE DIAG & CENTRAL CAMPUS', wx: 60, wz: 54 },
      { name: 'SOUTH UNIVERSITY', wx: 178, wz: 152 },
      { name: 'NICHOLS ARBORETUM', wx: 342, wz: 10 },
      { name: 'STADIUM DISTRICT', wx: -92, wz: 268 },
      { name: 'BURNS PARK', wx: 180, wz: 325 },
      { name: 'UM GOLF COURSE', wx: -112, wz: 512 },
      { name: 'BRIARWOOD MALL', wx: -150, wz: 662 },
      { name: 'FUTURE I-94 CORRIDOR', wx: 120, wz: 875 },
      { name: 'COSTCO & AIRPORT BLVD', wx: 235, wz: 988 },
      { name: 'ANN ARBOR AIRPORT (ARB)', wx: -95, wz: 1102 },
    ];
    for (const d of districtAnchors) {
      const ds = this.worldToScreen(d.wx, d.wz);
      if (!isInsideViewport(ds.sx, ds.sy)) continue;
      const isRiver = d.name === 'HURON RIVER';
      tryDrawPillLabel(d.name, ds.sx, ds.sy, {
        font: '800 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fg: isRiver ? '#bae6fd' : '#93c5fd',
        bg: isRiver ? 'rgba(12, 74, 110, 0.78)' : 'rgba(15, 23, 42, 0.72)',
        border: isRiver ? 'rgba(125, 211, 252, 0.35)' : 'rgba(147, 197, 253, 0.28)',
        margin: 6,
      });
    }

    // Priority 4: Major Street Corridor Labels (progressive with zoom)
    const streetCorridors = [
      { name: 'PLYMOUTH RD', wx: 95, wz: -715, minZoom: 1.0 },
      { name: 'HUBBARD / BAXTER RD', wx: 110, wz: -585, minZoom: 1.3 },
      { name: 'NIXON RD', wx: 258, wz: -785, minZoom: 1.5 },
      { name: 'HURON PKWY', wx: 415, wz: -585, minZoom: 1.25 },
      { name: 'GREEN RD', wx: 565, wz: -650, minZoom: 1.35 },
      { name: 'BONISTEEL BLVD', wx: 35, wz: -380, minZoom: 1.45 },
      { name: 'BEAL AVE', wx: 162, wz: -485, minZoom: 1.6 },
      { name: 'E HURON ST', wx: -95, wz: -120, minZoom: 1.15 },
      { name: 'S MAIN ST', wx: -220, wz: 98, minZoom: 1.0 },
      { name: 'S ASHLEY ST', wx: -295, wz: 98, minZoom: 1.6 },
      { name: 'S STATE ST', wx: 0, wz: -45, minZoom: 1.15 },
      { name: 'SOUTH UNIVERSITY', wx: 118, wz: 145, minZoom: 1.4 },
      { name: 'WELLS ST', wx: 298, wz: 325, minZoom: 1.55 },
      { name: 'GRANGER AVE', wx: 180, wz: 510, minZoom: 1.5 },
      { name: 'BALDWIN AVE', wx: 365, wz: 365, minZoom: 1.55 },
      { name: 'W STADIUM BLVD', wx: -165, wz: 390, minZoom: 1.0 },
      { name: 'FULLER / HURON PKWY', wx: 240, wz: -300, minZoom: 1.35 },
      { name: 'W EISENHOWER PKWY', wx: -155, wz: 615, minZoom: 1.0 },
      { name: 'E EISENHOWER PKWY', wx: 180, wz: 615, minZoom: 1.2 },
      { name: 'BRIARWOOD CIR', wx: -195, wz: 805, minZoom: 1.45 },
      { name: 'E ELLSWORTH RD', wx: 180, wz: 945, minZoom: 1.2 },
      { name: 'AIRPORT BLVD', wx: 242, wz: 1075, minZoom: 1.35 },
    ];
    for (const st of streetCorridors) {
      if (this.zoom < st.minZoom) continue;
      const ss = this.worldToScreen(st.wx, st.wz);
      if (!isInsideViewport(ss.sx, ss.sy)) continue;
      tryDrawPillLabel(st.name, ss.sx, ss.sy, {
        font: '700 8.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fg: '#cbd5e1',
        bg: 'rgba(30, 41, 59, 0.82)',
        border: 'rgba(148, 163, 184, 0.25)',
        padX: 5,
        padY: 2,
        margin: 5,
      });
    }

    // Priority 5: Architectural Landmarks & Buildings (Strictly gated by filter, zoom & zero-overlap!)
    if (this.filterMode === 'all' || this.filterMode === 'landmarks') {
      const candidates = this.mapBuildings
        .filter((b) => Boolean(b.label))
        .map((b) => ({
          b,
          tier1: isTier1Landmark(b.label),
          area: b.w * b.d,
        }))
        .sort((a, b) => {
          if (a.tier1 !== b.tier1) return (b.tier1 ? 1 : 0) - (a.tier1 ? 1 : 0);
          return b.area - a.area;
        });

      for (const { b, tier1, area } of candidates) {
        // Progressive detail: at 1.0x show only Tier-1 landmarks; at >=1.55x show medium buildings; at >=2.3x show storefronts
        if (!tier1) {
          if (this.filterMode === 'all' && this.zoom < 1.65) continue;
          if (this.filterMode === 'landmarks' && area < 700 && this.zoom < 1.45) continue;
          if (area < 420 && this.zoom < 2.25) continue;
        }

        const bs = this.worldToScreen(b.x, b.z);
        if (!isInsideViewport(bs.sx, bs.sy)) continue;

        tryDrawPillLabel(b.label, bs.sx, bs.sy, {
          font: tier1
            ? '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
            : '600 9px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          fg: tier1 ? '#f8fafc' : '#cbd5e1',
          bg: tier1 ? 'rgba(9, 15, 28, 0.84)' : 'rgba(15, 23, 42, 0.78)',
          border: tier1 ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.14)',
          padX: 5.5,
          padY: 2.5,
          margin: tier1 ? 6 : 5,
        });
      }
    }

    ctx.restore();
  }

  drawWorldGeometry(ctx, scale, detailed = false) {
    // Nichols Arboretum lush green reserve highlight on east side
    if (detailed) {
      ctx.fillStyle = '#183622';
      ctx.fillRect(245 * scale, -245 * scale, 210 * scale, 475 * scale);
    }

    // Huron River + natural grassy/pebble shoreline border & sandy beach access points
    if (detailed) {
      ctx.fillStyle = '#4e6b48';
      ctx.fillRect(
        WORLD_BOUNDS.minX * scale,
        (RIVER_Z - RIVER_HALF_WIDTH - 2.2) * scale,
        (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) * scale,
        (RIVER_HALF_WIDTH * 2 + 4.4) * scale
      );
    }
    ctx.fillStyle = '#0e6494';
    ctx.fillRect(
      WORLD_BOUNDS.minX * scale,
      (RIVER_Z - RIVER_HALF_WIDTH) * scale,
      (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) * scale,
      RIVER_HALF_WIDTH * 2 * scale
    );
    if (detailed) {
      ctx.fillStyle = '#d6c094';
      ctx.fillRect(-253 * scale, -335.5 * scale, 30 * scale, 3.2 * scale); // Argo Canoe Livery launch shore
      ctx.fillRect(-193 * scale, -335.2 * scale, 22 * scale, 2.8 * scale); // Broadway / Kellogg landing
      ctx.fillRect(72 * scale, -335.2 * scale, 32 * scale, 2.8 * scale);   // Huron Towers north bank pull-off
      ctx.fillRect(286 * scale, -268.0 * scale, 60 * scale, 3.4 * scale);  // Nichols Arboretum River Beach
    }

    // The Diag, Multi-Block North Campus Quad (Gerstacker Grove), Burns Park, Buhr Park & South Side UM Golf Course highlights
    ctx.fillStyle = '#254f2c';
    ctx.fillRect(10 * scale, -18 * scale, 100 * scale, 150 * scale);
    ctx.fillRect(-95 * scale, -569 * scale, 242 * scale, 173 * scale); // North Campus Quad / Gerstacker Grove
    ctx.fillRect(-94 * scale, -698 * scale, 338 * scale, 96 * scale);  // Northwood I–IV Cram Circle & McIntyre Belt
    ctx.fillRect(308 * scale, -568 * scale, 92 * scale, 66 * scale);   // Northwood V Upper Stone Rd Woods
    ctx.fillRect(260 * scale, -468 * scale, 140 * scale, 70 * scale);  // Northwood V Lower Stone Rd Woods
    ctx.fillRect(134 * scale, 254 * scale, 92 * scale, 142 * scale); // Burns Park
    ctx.fillRect(254 * scale, 629 * scale, 97 * scale, 162 * scale); // Buhr Park
    ctx.fillRect(379 * scale, 631 * scale, 50 * scale, 158 * scale); // Buhr Park East Meadow
    ctx.fillRect(-206 * scale, 425 * scale, 192 * scale, 174 * scale);
    ctx.fillRect(-286 * scale, 425 * scale, 52 * scale, 174 * scale);
    if (detailed) {
      // Gerstacker Grove details on Full Map: Twin Sand Volleyball Courts, Grove Pond, Music Pond, Wave Field & Diagonal Walkways
      ctx.fillStyle = '#d9bf86';
      ctx.fillRect(-30.5 * scale, -506.5 * scale, 29 * scale, 17 * scale); // Twin Sand Volleyball Courts
      ctx.fillStyle = '#0e6494';
      ctx.beginPath();
      if (ctx.ellipse) {
        ctx.ellipse(106 * scale, -430 * scale, 18 * scale, 11 * scale, 0, 0, Math.PI * 2);
        ctx.ellipse(-158 * scale, -412 * scale, 20 * scale, 10 * scale, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(106 * scale, -430 * scale, 11 * scale, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.fillStyle = 'rgba(74, 150, 78, 0.44)';
      ctx.fillRect(87 * scale, -509 * scale, 38 * scale, 29 * scale); // Maya Lin Wave Field contour
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
      ctx.lineWidth = Math.max(1, 2.0 * scale);
      ctx.beginPath();
      for (const [x0, z0, x1, z1] of [
        [32, -460, 8, -429],
        [32, -460, -24, -429],
        [-56, -427, 8, -429],
        [-24, -429, -24, -395],
        [32, -460, -16, -478],
        [-16, -478, -53, -492],
        [32, -460, 38, -516],
        [38, -516, 106, -519],
        [32, -460, 76, -486],
        [76, -486, 106, -519],
        [76, -486, 106, -460],
        [106, -460, 146, -485],
        [32, -460, 78, -434],
        [78, -434, 72, -396],
      ]) {
        ctx.moveTo(x0 * scale, z0 * scale);
        ctx.lineTo(x1 * scale, z1 * scale);
      }
      ctx.stroke();

      // Buhr Park outdoor pool, tennis/basketball courts, walking paths & sled hill contour on Full Map
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(311 * scale, 655 * scale, 24 * scale, 14 * scale);
      ctx.fillStyle = '#25638f';
      ctx.fillRect(306 * scale, 700 * scale, 15 * scale, 28 * scale);
      ctx.fillRect(325 * scale, 700 * scale, 15 * scale, 28 * scale);
      ctx.fillStyle = '#475569';
      ctx.fillRect(271 * scale, 700 * scale, 16 * scale, 27 * scale);
      ctx.fillStyle = 'rgba(74, 150, 78, 0.45)';
      ctx.beginPath();
      if (ctx.ellipse) {
        ctx.ellipse(302.5 * scale, 760 * scale, 30 * scale, 17 * scale, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(302.5 * scale, 760 * scale, 17 * scale, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.32)';
      ctx.lineWidth = Math.max(1, 2.0 * scale);
      ctx.strokeRect(260 * scale, 636 * scale, 85 * scale, 148 * scale);

      // Burns Park baseball infield diamond & paved cross-paths on Full Map
      ctx.fillStyle = '#b99364';
      ctx.beginPath();
      ctx.moveTo(160 * scale, 272 * scale);
      ctx.lineTo(182 * scale, 272 * scale);
      ctx.lineTo(182 * scale, 294 * scale);
      ctx.lineTo(160 * scale, 294 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = Math.max(1, 2.2 * scale);
      ctx.beginPath();
      ctx.moveTo(134 * scale, 325 * scale);
      ctx.lineTo(226 * scale, 325 * scale);
      ctx.moveTo(180 * scale, 254 * scale);
      ctx.lineTo(180 * scale, 396 * scale);
      ctx.stroke();

      // UM Golf Course sand bunkers & water hazards
      ctx.fillStyle = '#d6bc8b';
      for (const bk of UM_GOLF_SAND_ZONES) {
        ctx.beginPath();
        if (ctx.ellipse) {
          ctx.ellipse(bk.x * scale, bk.z * scale, bk.rx * scale, bk.rz * scale, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(bk.x * scale, bk.z * scale, bk.rz * scale, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.fillStyle = '#0e6494';
      for (const wz of UM_GOLF_WATER_ZONES) {
        ctx.beginPath();
        if (ctx.ellipse) {
          ctx.ellipse(wz.x * scale, wz.z * scale, wz.rx * scale, wz.rz * scale, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(wz.x * scale, wz.z * scale, wz.rz * scale, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // Reserved Future I-94 Ring Highway Corridor right-of-way shading & dashed alignment lines
      const rowY = HIGHWAY_CORRIDOR_BOUNDS.minZ * scale;
      const rowH = (HIGHWAY_CORRIDOR_BOUNDS.maxZ - HIGHWAY_CORRIDOR_BOUNDS.minZ) * scale;
      ctx.fillStyle = 'rgba(30, 58, 42, 0.55)';
      ctx.fillRect(WORLD_BOUNDS.minX * scale, rowY, (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) * scale, rowH);
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 5]);
      for (const alignZ of [857, 893]) {
        ctx.beginPath();
        ctx.moveTo(WORLD_BOUNDS.minX * scale, alignZ * scale);
        ctx.lineTo(WORLD_BOUNDS.maxX * scale, alignZ * scale);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Briarwood Mall Ring Road / Parking Expanse, East Eisenhower Lots, Costco Parking Lot, ARB Airport, Plymouth Plazas & Mcity Track!
    ctx.fillStyle = detailed ? '#262f3d' : '#2d3644';
    ctx.fillRect(140 * scale, -781.5 * scale, 92 * scale, 51 * scale); // Kroger Traver Village Lot
    ctx.fillRect(-185.5 * scale, -753.5 * scale, 56 * scale, 23 * scale); // Lucky Kitchen & No Thai! Lot
    ctx.fillRect(292 * scale, -753.5 * scale, 76 * scale, 23 * scale); // Rappourt & Evergreen Lot
    ctx.fillRect(581 * scale, -751.5 * scale, 95 * scale, 21 * scale); // Plum Market & Panera Lots
    ctx.fillRect(597 * scale, -699 * scale, 66 * scale, 50 * scale);   // DoubleTree South Plymouth Lot
    ctx.fillRect(431 * scale, -700 * scale, 120 * scale, 101 * scale); // Mcity Test Track Compound
    ctx.fillRect(-285 * scale, 630 * scale, 270 * scale, 160 * scale); // Briarwood Ring Road & Lots
    ctx.fillRect(14 * scale, 630 * scale, 92 * scale, 160 * scale);    // Revel & Roll, Kensington & Victors Way Lots
    ctx.fillRect(134 * scale, 630 * scale, 92 * scale, 160 * scale);   // Boardwalk Office Park Lots
    ctx.fillRect(136 * scale, 961 * scale, 212 * scale, 98 * scale);   // Costco Lot
    ctx.fillRect(-255 * scale, 1062 * scale, 357 * scale, 36 * scale); // ARB Apron
    ctx.fillRect(-325 * scale, 1095 * scale, 650 * scale, 14 * scale); // ARB Taxiway Alpha
    for (const cx of [-315, -165, -18, 128, 315]) {
      ctx.fillRect((cx - 8) * scale, 1102 * scale, 16 * scale, 38 * scale);
    }
    if (detailed) {
      // Briarwood inner drift ring road oval outline
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.32)';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-262 * scale, 648 * scale, 224 * scale, 124 * scale);
      // Mcity 4-lane mini highway loop, urban cross-street, brick/gravel test strips, RR & roundabout on Full Map
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.strokeRect(438.5 * scale, -692.5 * scale, 105 * scale, 86 * scale);
      ctx.beginPath();
      ctx.moveTo(460 * scale, -692.5 * scale);
      ctx.lineTo(460 * scale, -606.5 * scale);
      ctx.moveTo(438.5 * scale, -649.5 * scale);
      ctx.lineTo(543.5 * scale, -649.5 * scale);
      ctx.moveTo(491 * scale, -692.5 * scale);
      ctx.lineTo(491 * scale, -606.5 * scale);
      ctx.stroke();
      // Brick cobblestone strip accent (terracotta) & gravel test strip accent (warm tan)
      ctx.fillStyle = 'rgba(180, 96, 68, 0.72)';
      ctx.fillRect(465 * scale, -654.5 * scale, 13.4 * scale, 10 * scale);
      ctx.fillStyle = 'rgba(180, 166, 144, 0.68)';
      ctx.fillRect(455 * scale, -636.5 * scale, 10 * scale, 24.5 * scale);
      // Simulated railroad line
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.beginPath();
      ctx.moveTo(521 * scale, -683 * scale);
      ctx.lineTo(521 * scale, -616 * scale);
      ctx.stroke();
      // Mini Roundabout ring
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.beginPath();
      ctx.arc(491 * scale, -649.5 * scale, 13.2 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Road casing + asphalt fill for crisp cartographic contrast
    if (detailed) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = Math.max(5.5, 18.5 * scale);
      ctx.lineCap = 'round';
      for (const r of ROADS) {
        const na = NODES[r.a];
        const nb = NODES[r.b];
        ctx.beginPath();
        ctx.moveTo(na.x * scale, na.z * scale);
        ctx.lineTo(nb.x * scale, nb.z * scale);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = detailed ? '#475569' : '#4b5563';
    ctx.lineWidth = Math.max(4, 15 * scale);
    ctx.lineCap = detailed ? 'round' : 'square';
    for (const r of ROADS) {
      const na = NODES[r.a];
      const nb = NODES[r.b];
      ctx.beginPath();
      ctx.moveTo(na.x * scale, na.z * scale);
      ctx.lineTo(nb.x * scale, nb.z * scale);
      ctx.stroke();
    }

    // Subtle centerline stripe when zoomed in on Full Map
    if (detailed && scale > 0.72) {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      for (const r of ROADS) {
        const na = NODES[r.a];
        const nb = NODES[r.b];
        ctx.beginPath();
        ctx.moveTo(na.x * scale, na.z * scale);
        ctx.lineTo(nb.x * scale, nb.z * scale);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Building footprints with crisp 1px architectural outline
    for (const b of this.mapBuildings) {
      const bx = (b.x - b.w / 2) * scale;
      const bz = (b.z - b.d / 2) * scale;
      const bw = b.w * scale;
      const bd = b.d * scale;
      ctx.fillStyle = b.color || '#64748b';
      ctx.fillRect(bx, bz, bw, bd);
      if (detailed) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, bz, bw, bd);
      }
      if (b.label === 'ARB Runway 06/24') {
        ctx.save();
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
        ctx.lineWidth = Math.max(1, 1.8 * scale);
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo((b.x - b.w * 0.45) * scale, b.z * scale);
        ctx.lineTo((b.x + b.w * 0.45) * scale, b.z * scale);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
}
