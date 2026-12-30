import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js';
import {
  WORLD_SIZE,
  TEX_SIZE,
  getCourseById,
  canvasToWorld,
  worldToCanvas,
  buildSmoothLoop,
  traceTrackPath,
} from './courses_data.js?v=6';
import { generateCourseTextures } from './textures_builder.js?v=5';
import {
  drawStadiumBillboard,
  drawArrowBoardCanvas,
  buildStadiumScenery,
  buildHighwayScenery,
  buildSpaceScenery,
} from './scenery_stadium.js?v=7';

// ==========================================
// 1. 共通パーツ（全テーマ対応スタートゲート・山・雲）
// ==========================================
function buildStartGate(course, sp0, gateAngle, group, obstacles) {
  const gateGroup = new THREE.Group();
  const halfSpan = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE) + 1.8;

  if (course.theme === 'bridge') {
    const woodMat = new THREE.MeshLambertMaterial({ color: '#5c2d16' });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const pillarGeo = new THREE.CylinderGeometry(0.9, 1.1, 14, 8);
    const leftP = new THREE.Mesh(pillarGeo, woodMat); leftP.position.set(-halfSpan, 7, 0);
    const rightP = new THREE.Mesh(pillarGeo, woodMat); rightP.position.set(halfSpan, 7, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 6, 2.2, 1.8), woodMat); topBar.position.set(0, 13.5, 0);
    const neonBar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 2, 0.7, 2.0), glowMat); neonBar.position.set(0, 11.4, 0);
    gateGroup.add(leftP, rightP, topBar, neonBar);
  } else if (course.theme === 'forest') {
    const logMat = new THREE.MeshLambertMaterial({ color: '#78350f' });
    const leafMat = new THREE.MeshLambertMaterial({ color: '#22c55e' });
    const pillarGeo = new THREE.CylinderGeometry(1.1, 1.3, 13, 8);
    const leftP = new THREE.Mesh(pillarGeo, logMat); leftP.position.set(-halfSpan, 6.5, 0);
    const rightP = new THREE.Mesh(pillarGeo, logMat); rightP.position.set(halfSpan, 6.5, 0);
    const topLog = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 4, 2.6, 2.0), logMat); topLog.position.set(0, 12.6, 0);
    const leafCrown = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 5, 1.5, 2.6), leafMat); leafCrown.position.set(0, 14.3, 0);
    gateGroup.add(leftP, rightP, topLog, leafCrown);
  } else if (course.theme === 'stadium') {
    const steelMat = new THREE.MeshLambertMaterial({ color: '#eab308' });
    const redGlow = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const whiteGlow = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    const pillarGeo = new THREE.BoxGeometry(2.0, 15, 2.0);
    const leftP = new THREE.Mesh(pillarGeo, steelMat); leftP.position.set(-halfSpan, 7.5, 0);
    const rightP = new THREE.Mesh(pillarGeo, steelMat); rightP.position.set(halfSpan, 7.5, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 4, 3.6, 2.2), redGlow); bar.position.set(0, 13.8, 0);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 2, 1.0, 2.4), whiteGlow); strip.position.set(0, 13.8, 0);
    gateGroup.add(leftP, rightP, bar, strip);
  } else if (course.theme === 'lake') {
    const stoneMat = new THREE.MeshLambertMaterial({ color: '#fff1f2' });
    const rubyMat = new THREE.MeshBasicMaterial({ color: '#f43f5e' });
    const pillarGeo = new THREE.CylinderGeometry(1.0, 1.25, 13.5, 8);
    const leftP = new THREE.Mesh(pillarGeo, stoneMat); leftP.position.set(-halfSpan, 6.75, 0);
    const rightP = new THREE.Mesh(pillarGeo, stoneMat); rightP.position.set(halfSpan, 6.75, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 4, 2.8, 1.8), stoneMat); bar.position.set(0, 13.0, 0);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), rubyMat); gem.position.set(0, 16.0, 0);
    gateGroup.add(leftP, rightP, bar, gem);
  } else if (course.theme === 'highway') {
    const steelMat = new THREE.MeshLambertMaterial({ color: '#cbd5e1' });
    const sapMat = new THREE.MeshLambertMaterial({ color: '#1d4ed8' });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#93c5fd' });
    const pillarGeo = new THREE.BoxGeometry(1.5, 14.5, 1.5);
    const leftP = new THREE.Mesh(pillarGeo, steelMat); leftP.position.set(-halfSpan, 7.25, 0);
    const rightP = new THREE.Mesh(pillarGeo, steelMat); rightP.position.set(halfSpan, 7.25, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 4, 3.8, 2.0), sapMat); bar.position.set(0, 13.4, 0);
    const line = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 2, 0.7, 2.2), glowMat); line.position.set(0, 12.2, 0);
    gateGroup.add(leftP, rightP, bar, line);

    if (obstacles) {
      const cosG = Math.cos(gateAngle);
      const sinG = Math.sin(gateAngle);
      obstacles.push({ shape: 'circle', x: sp0.x - halfSpan * cosG, z: sp0.z + halfSpan * sinG, radius: 1.45, mesh: null, hitTimer: 0, type: 'metal' });
      obstacles.push({ shape: 'circle', x: sp0.x + halfSpan * cosG, z: sp0.z - halfSpan * sinG, radius: 1.45, mesh: null, hitTimer: 0, type: 'metal' });
    }
  } else if (course.theme === 'space') {
    const metalMat = new THREE.MeshLambertMaterial({ color: '#334155' });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const orangeGlow = new THREE.MeshBasicMaterial({ color: '#f97316' });
    const pillarGeo = new THREE.BoxGeometry(2.0, 14.5, 2.4);
    const leftP = new THREE.Mesh(pillarGeo, metalMat); leftP.position.set(-halfSpan, 7.25, 0);
    const rightP = new THREE.Mesh(pillarGeo, metalMat); rightP.position.set(halfSpan, 7.25, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 5, 3.0, 2.6), metalMat); bar.position.set(0, 13.8, 0);
    const g1 = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 2, 0.9, 2.8), cyanGlow); g1.position.set(0, 13.8, 0);
    const g2 = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2, 0.5, 2.8), orangeGlow); g2.position.set(0, 12.3, 0);
    gateGroup.add(leftP, rightP, bar, g1, g2);

    // うちゅうきちのスタートゲート左右柱にも当たり判定を登録！
    if (obstacles) {
      const cosG = Math.cos(gateAngle);
      const sinG = Math.sin(gateAngle);
      obstacles.push({ shape: 'circle', x: sp0.x - halfSpan * cosG, z: sp0.z + halfSpan * sinG, radius: 1.6, mesh: null, hitTimer: 0, type: 'metal' });
      obstacles.push({ shape: 'circle', x: sp0.x + halfSpan * cosG, z: sp0.z - halfSpan * sinG, radius: 1.6, mesh: null, hitTimer: 0, type: 'metal' });
    }
  } else {
    let barColor = '#dc2626';
    if (course.theme === 'circuit2') barColor = '#0284c7';
    if (course.theme === 'circuit3') barColor = '#f97316';
    if (course.theme === 'meadow') barColor = '#16a34a';
    if (course.theme === 'snow') barColor = '#0ea5e9';
    const pillarGeo = new THREE.CylinderGeometry(0.9, 1.1, 13, 10);
    const pillarMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const leftP = new THREE.Mesh(pillarGeo, pillarMat); leftP.position.set(-halfSpan, 6.5, 0);
    const rightP = new THREE.Mesh(pillarGeo, pillarMat); rightP.position.set(halfSpan, 6.5, 0);
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(halfSpan * 2 + 3, 3.0, 1.8),
      new THREE.MeshLambertMaterial({ color: barColor })
    );
    bar.position.set(0, 12.5, 0);
    gateGroup.add(leftP, rightP, bar);
  }

  gateGroup.position.set(sp0.x, 0, sp0.z);
  gateGroup.rotation.y = gateAngle;
  group.add(gateGroup);
}

function addClouds(worldGroup, yBase = 52) {
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const puffGeo = new THREE.SphereGeometry(7, 8, 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const cloud = new THREE.Group();
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat); p2.position.set(6, -1, 0); p2.scale.setScalar(0.8);
    const p3 = new THREE.Mesh(puffGeo, cloudMat); p3.position.set(-6, -1.5, 0); p3.scale.setScalar(0.75);
    cloud.add(p1, p2, p3);
    cloud.position.set(Math.cos(a) * 190, yBase + (i % 3) * 10, Math.sin(a) * 190);
    worldGroup.add(cloud);
  }
}

function addMountains(worldGroup, color, yPos = 20, withSnowCap = false, tall = false) {
  const h = tall ? 88 : 48;
  const r = tall ? 56 : 44;
  const mtnGeo = new THREE.ConeGeometry(r, h, 6);
  const mtnMat = new THREE.MeshLambertMaterial({ color });
  const capGeo = withSnowCap ? new THREE.ConeGeometry(r * 0.34, h * 0.34, 6) : null;
  const capMat = withSnowCap ? new THREE.MeshLambertMaterial({ color: '#fff1f2' }) : null;

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(mtnGeo, mtnMat));
    if (withSnowCap) {
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = h * 0.34;
      g.add(cap);
    }
    const dist = tall ? 245 : 230;
    const sy = 0.72 + (i % 3) * 0.32;
    g.position.set(Math.cos(a) * dist, yPos, Math.sin(a) * dist);
    g.scale.set(1.25, sy, 1.25);
    worldGroup.add(g);
  }
}

// ==========================================
// 2. サーキット系（1 / 2 / 3 / 4）＆自然コース群
// ==========================================
function buildCircuitScenery(worldGroup, getSurfaceType, variant) {
  const palettes = {
    circuit: ['#ef4444', '#facc15', '#22c55e', '#3b82f6'],
    circuit2: ['#0ea5e9', '#ffffff', '#38bdf8', '#facc15'],
    circuit3: ['#f97316', '#ffffff', '#facc15', '#22c55e'],
  };
  const colors = palettes[variant] || palettes.circuit;
  const blockGeo = new THREE.BoxGeometry(5.5, 4.5, 5.5);
  const blockMats = colors.map((c) => new THREE.MeshLambertMaterial({ color: c }));
  const edge = WORLD_SIZE / 2 - 12;
  let ci = 0;
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, by, bz] of [
      [d, 2.25, -edge], [d, 2.25, edge], [-edge, 2.25, d], [edge, 2.25, d],
    ]) {
      const m = new THREE.Mesh(blockGeo, blockMats[ci % blockMats.length]);
      m.position.set(bx, by, bz); worldGroup.add(m); ci++;
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.7, 1.0, 3.5, 7);
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#8d5524' });
  const crownGeo = new THREE.ConeGeometry(3.2, 7.5, 8);
  const crownMat = new THREE.MeshLambertMaterial({
    color: variant === 'circuit3' ? '#14532d' : (variant === 'circuit2' ? '#166534' : '#15803d'),
  });
  for (let i = 0; i < 65; i++) {
    const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const rz = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const wx = (Math.abs(rx) * 0.82 - 0.41) * WORLD_SIZE;
    const wz = (Math.abs(rz) * 0.82 - 0.41) * WORLD_SIZE;
    if (
      getSurfaceType(wx, wz) === 'grass' &&
      getSurfaceType(wx + 6, wz) === 'grass' &&
      getSurfaceType(wx - 6, wz) === 'grass' &&
      getSurfaceType(wx, wz + 6) === 'grass' &&
      getSurfaceType(wx, wz - 6) === 'grass'
    ) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat); trunk.position.y = 1.75;
      const crown = new THREE.Mesh(crownGeo, crownMat); crown.position.y = 6.5;
      tree.add(trunk, crown); tree.position.set(wx, 0, wz); worldGroup.add(tree);
    }
  }

  if (variant === 'circuit2') {
    const rainbowColors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#6366f1'];
    const rainbowGroup = new THREE.Group();
    rainbowColors.forEach((col, idx) => {
      rainbowGroup.add(new THREE.Mesh(
        new THREE.TorusGeometry(135 - idx * 4.5, 2.2, 8, 42, Math.PI),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78, fog: false })
      ));
    });
    rainbowGroup.position.set(-20, -10, -210);
    rainbowGroup.rotation.y = 0.22;
    worldGroup.add(rainbowGroup);
  }

  if (variant === 'circuit3') addMountains(worldGroup, '#475569', 30, true, true);
  else addMountains(worldGroup, variant === 'circuit2' ? '#60a5fa' : '#38bdf8');
  addClouds(worldGroup, 54);
}

function buildLakeScenery(worldGroup, getSurfaceType, spinners) {
  const rockGeo = new THREE.DodecahedronGeometry(5.2, 0);
  const rockMat = new THREE.MeshLambertMaterial({ color: '#4c0519' });
  const edge = WORLD_SIZE / 2 - 11;
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, bz] of [[d, -edge], [d, edge], [-edge, d], [edge, d]]) {
      const m = new THREE.Mesh(rockGeo, rockMat);
      m.position.set(bx, 3.2, bz); m.scale.set(1.1, 1.35, 1.1); worldGroup.add(m);
    }
  }

  const rubyGeo = new THREE.OctahedronGeometry(3.4, 0);
  const rubyMat = new THREE.MeshBasicMaterial({ color: '#ff2a5f' });
  const rubyCoreMat = new THREE.MeshBasicMaterial({ color: '#fecdd3' });
  const hullGeo = new THREE.BoxGeometry(2.4, 1.0, 5.2);
  const hullMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const sailGeo = new THREE.ConeGeometry(2.2, 5.8, 3);
  const sailMat = new THREE.MeshLambertMaterial({ color: '#fff1f2' });

  for (let i = 0; i < 42; i++) {
    const rx = (Math.sin(i * 29.71) * 43758.5453) % 1;
    const rz = (Math.sin(i * 83.19) * 43758.5453) % 1;
    const wx = (Math.abs(rx) * 0.80 - 0.40) * WORLD_SIZE;
    const wz = (Math.abs(rz) * 0.80 - 0.40) * WORLD_SIZE;
    if (
      getSurfaceType(wx, wz) === 'grass' &&
      getSurfaceType(wx + 8, wz) === 'grass' &&
      getSurfaceType(wx - 8, wz) === 'grass' &&
      getSurfaceType(wx, wz + 8) === 'grass' &&
      getSurfaceType(wx, wz - 8) === 'grass'
    ) {
      if (i % 3 === 0) {
        const gemGroup = new THREE.Group();
        const gem = new THREE.Mesh(rubyGeo, rubyMat); gem.scale.set(0.85, 1.45, 0.85);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.25, 6, 16), rubyCoreMat);
        ring.rotation.x = Math.PI / 2;
        gemGroup.add(gem, ring); gemGroup.position.set(wx, 6.2, wz); worldGroup.add(gemGroup);
        spinners.push({ mesh: gemGroup, axis: 'y', speed: 1.2 });
      } else if (i % 3 === 1) {
        const boat = new THREE.Group();
        const hull = new THREE.Mesh(hullGeo, hullMat); hull.position.y = 0.5;
        const sail = new THREE.Mesh(sailGeo, sailMat); sail.position.set(0, 3.8, 0);
        boat.add(hull, sail); boat.position.set(wx, 0, wz); boat.rotation.y = i * 0.9; worldGroup.add(boat);
      } else {
        const rock = new THREE.Mesh(rockGeo, rockMat);
        rock.position.set(wx, 1.5, wz); rock.scale.set(1.2, 0.7, 1.2); worldGroup.add(rock);
      }
    }
  }
  addMountains(worldGroup, '#581c87', 34, true, true);
  addMountains(worldGroup, '#881337', 16, false, false);
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(28, 20, 20),
    new THREE.MeshBasicMaterial({ color: '#fde047', fog: false })
  );
  sun.position.set(-90, 92, -230);
  worldGroup.add(sun);
}

function buildForestScenery(worldGroup, getSurfaceType) {
  const logGeo = new THREE.CylinderGeometry(2.8, 3.2, 7.5, 7);
  const logMat = new THREE.MeshLambertMaterial({ color: '#5c3a21' });
  const edge = WORLD_SIZE / 2 - 11;
  for (let d = -edge; d <= edge; d += 11) {
    for (const [bx, by, bz] of [
      [d, 3.75, -edge], [d, 3.75, edge], [-edge, 3.75, d], [edge, 3.75, d],
    ]) {
      const m = new THREE.Mesh(logGeo, logMat); m.position.set(bx, by, bz); worldGroup.add(m);
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.9, 1.3, 4.5, 7);
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#6b3e26' });
  const cone1Geo = new THREE.ConeGeometry(4.4, 7.0, 8);
  const cone2Geo = new THREE.ConeGeometry(3.2, 6.0, 8);
  const leafDark = new THREE.MeshLambertMaterial({ color: '#15803d' });
  const leafBright = new THREE.MeshLambertMaterial({ color: '#22c55e' });
  const stemGeo = new THREE.CylinderGeometry(0.65, 0.85, 2.0, 8);
  const stemMat = new THREE.MeshLambertMaterial({ color: '#fef9c3' });
  const capGeo = new THREE.SphereGeometry(2.0, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const capMat = new THREE.MeshLambertMaterial({ color: '#ef4444' });
  const spotGeo = new THREE.SphereGeometry(0.4, 6, 6);
  const spotMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });

  for (let i = 0; i < 120; i++) {
    const rx = (Math.sin(i * 23.456) * 43758.5453) % 1;
    const rz = (Math.sin(i * 67.891) * 43758.5453) % 1;
    const wx = (Math.abs(rx) * 0.84 - 0.42) * WORLD_SIZE;
    const wz = (Math.abs(rz) * 0.84 - 0.42) * WORLD_SIZE;
    if (
      getSurfaceType(wx, wz) === 'grass' &&
      getSurfaceType(wx + 6, wz) === 'grass' &&
      getSurfaceType(wx - 6, wz) === 'grass' &&
      getSurfaceType(wx, wz + 6) === 'grass' &&
      getSurfaceType(wx, wz - 6) === 'grass'
    ) {
      if (i % 5 === 0) {
        const mush = new THREE.Group();
        const stem = new THREE.Mesh(stemGeo, stemMat); stem.position.y = 1.0;
        const cap = new THREE.Mesh(capGeo, capMat); cap.position.y = 1.8;
        mush.add(stem, cap);
        for (let s = 0; s < 4; s++) {
          const sa = (s / 4) * Math.PI * 2;
          const sp = new THREE.Mesh(spotGeo, spotMat);
          sp.position.set(Math.cos(sa) * 1.45, 2.85, Math.sin(sa) * 1.45);
          mush.add(sp);
        }
        mush.position.set(wx, 0, wz); worldGroup.add(mush);
      } else {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat); trunk.position.y = 2.25;
        const c1 = new THREE.Mesh(cone1Geo, i % 2 === 0 ? leafDark : leafBright); c1.position.y = 6.8;
        const c2 = new THREE.Mesh(cone2Geo, leafBright); c2.position.y = 10.6;
        tree.add(trunk, c1, c2); tree.scale.setScalar(0.85 + (i % 4) * 0.16);
        tree.position.set(wx, 0, wz); worldGroup.add(tree);
      }
    }
  }
  addMountains(worldGroup, '#10b981', 22);
}

function buildMeadowScenery(worldGroup, getSurfaceType, spinners) {
  const postGeo = new THREE.BoxGeometry(1.2, 4.0, 1.2);
  const railGeoX = new THREE.BoxGeometry(12, 0.65, 0.5);
  const railGeoZ = new THREE.BoxGeometry(0.5, 0.65, 12);
  const fenceMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
  const edge = WORLD_SIZE / 2 - 11;
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, bz, isZ] of [
      [d, -edge, false], [d, edge, false], [-edge, d, true], [edge, d, true],
    ]) {
      const p = new THREE.Mesh(postGeo, fenceMat); p.position.set(bx, 2.0, bz);
      const r = new THREE.Mesh(isZ ? railGeoZ : railGeoX, fenceMat); r.position.set(bx, 2.8, bz);
      worldGroup.add(p, r);
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.65, 0.9, 3.8, 7);
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#92400e' });
  const canopyGeo = new THREE.SphereGeometry(3.4, 10, 8);
  const canopyMat = new THREE.MeshLambertMaterial({ color: '#4ade80' });
  const flowerMats = ['#facc15', '#f472b6', '#fb7185', '#ffffff'].map((c) => new THREE.MeshLambertMaterial({ color: c }));
  const petalGeo = new THREE.CylinderGeometry(1.2, 0.4, 0.8, 6);

  for (let i = 0; i < 85; i++) {
    const rx = (Math.sin(i * 31.17) * 43758.5453) % 1;
    const rz = (Math.sin(i * 59.43) * 43758.5453) % 1;
    const wx = (Math.abs(rx) * 0.82 - 0.41) * WORLD_SIZE;
    const wz = (Math.abs(rz) * 0.82 - 0.41) * WORLD_SIZE;
    if (
      getSurfaceType(wx, wz) === 'grass' &&
      getSurfaceType(wx + 6, wz) === 'grass' &&
      getSurfaceType(wx - 6, wz) === 'grass' &&
      getSurfaceType(wx, wz + 6) === 'grass' &&
      getSurfaceType(wx, wz - 6) === 'grass'
    ) {
      if (i % 3 === 0) {
        const fl = new THREE.Mesh(petalGeo, flowerMats[i % flowerMats.length]);
        fl.position.set(wx, 0.5, wz); worldGroup.add(fl);
      } else {
        const tree = new THREE.Group();
        const tr = new THREE.Mesh(trunkGeo, trunkMat); tr.position.y = 1.9;
        const ca = new THREE.Mesh(canopyGeo, canopyMat); ca.position.y = 5.4;
        tree.add(tr, ca); tree.position.set(wx, 0, wz); worldGroup.add(tree);
      }
    }
  }

  const towerGeo = new THREE.CylinderGeometry(2.2, 3.8, 16, 8);
  const roofGeo = new THREE.ConeGeometry(3.2, 4.0, 8);
  const bladeGeo = new THREE.BoxGeometry(1.5, 13.5, 0.35);
  const whiteMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const roofMat = new THREE.MeshLambertMaterial({ color: '#dc2626' });
  const bladeMat = new THREE.MeshLambertMaterial({ color: '#fef08a' });

  for (const [cx, cy, rotY] of [[540, 420, 0.4], [600, 620, -0.6], [130, 120, 0.9], [120, 890, 2.2]]) {
    const w = canvasToWorld(cx, cy);
    if (getSurfaceType(w.x, w.z) !== 'grass') continue;
    const mill = new THREE.Group();
    const tower = new THREE.Mesh(towerGeo, whiteMat); tower.position.y = 8;
    const roof = new THREE.Mesh(roofGeo, roofMat); roof.position.y = 18;
    const hub = new THREE.Group(); hub.position.set(0, 14.5, 2.8);
    const b1 = new THREE.Mesh(bladeGeo, bladeMat);
    const b2 = new THREE.Mesh(bladeGeo, bladeMat); b2.rotation.z = Math.PI / 2;
    hub.add(b1, b2);
    mill.add(tower, roof, hub); mill.position.set(w.x, 0, w.z); mill.rotation.y = rotY;
    worldGroup.add(mill);
    spinners.push({ mesh: hub, axis: 'z', speed: -1.1 });
  }
  addMountains(worldGroup, '#4ade80', 18);
  addClouds(worldGroup, 56);
}

function createSnowmanMesh(scale = 1, scarfColor = '#ef4444') {
  const group = new THREE.Group();
  const snowMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const darkMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const noseMat = new THREE.MeshLambertMaterial({ color: '#f97316' });
  const scarfMat = new THREE.MeshLambertMaterial({ color: scarfColor });
  const hatMat = new THREE.MeshLambertMaterial({ color: scarfColor === '#ef4444' ? '#2563eb' : '#dc2626' });

  const bottomBall = new THREE.Mesh(new THREE.SphereGeometry(1.55, 12, 10), snowMat); bottomBall.position.y = 1.4;
  const topBall = new THREE.Mesh(new THREE.SphereGeometry(1.08, 12, 10), snowMat); topBall.position.y = 3.55;
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.45, 10), scarfMat); scarf.position.y = 2.65;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.05, 10), hatMat); hat.position.set(0, 4.9, 0); hat.rotation.z = 0.12;
  const eyeGeo = new THREE.SphereGeometry(0.15, 6, 6);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat); eyeL.position.set(-0.36, 3.8, 0.96);
  const eyeR = new THREE.Mesh(eyeGeo, darkMat); eyeR.position.set(0.36, 3.8, 0.96);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 7), noseMat); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.55, 1.32);
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 14),
    new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.25 })
  );
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.06;
  group.add(bottomBall, topBall, scarf, hat, eyeL, eyeR, nose, sh);
  group.scale.setScalar(scale);
  return group;
}

function buildSnowScenery(worldGroup, course, trackPoints, getSurfaceType, obstacles) {
  const iceGeo = new THREE.BoxGeometry(5.8, 5.0, 5.8);
  const iceMatA = new THREE.MeshLambertMaterial({ color: '#bae6fd' });
  const iceMatB = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const edge = WORLD_SIZE / 2 - 11;
  let ci = 0;
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, by, bz] of [
      [d, 2.5, -edge], [d, 2.5, edge], [-edge, 2.5, d], [edge, 2.5, d],
    ]) {
      const m = new THREE.Mesh(iceGeo, ci % 2 === 0 ? iceMatA : iceMatB);
      m.position.set(bx, by, bz); worldGroup.add(m); ci++;
    }
  }

  const scarfPalette = ['#ef4444', '#22c55e', '#f59e0b', '#ec4899', '#3b82f6'];
  let smCount = 0;
  const tryAddSnowman = (wx, wz, scale, faceAngle) => {
    for (const o of obstacles) {
      if (Math.hypot(o.x - wx, o.z - wz) < 8.5) return;
    }
    const mesh = createSnowmanMesh(scale, scarfPalette[smCount % scarfPalette.length]);
    mesh.position.set(wx, 0, wz); mesh.rotation.y = faceAngle;
    worldGroup.add(mesh);
    obstacles.push({ shape: 'circle', x: wx, z: wz, radius: 1.72 * scale, mesh, hitTimer: 0, type: 'snowman' });
    smCount++;
  };

  if (course.plazaSnowmen) {
    for (const [cx, cy, sc] of course.plazaSnowmen) {
      const w = canvasToWorld(cx, cy);
      tryAddSnowman(w.x, w.z, sc, (smCount * 1.1) % (Math.PI * 2));
    }
  }

  const n = trackPoints.length;
  const halfRoadWorld = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE);
  const edgeOffset = halfRoadWorld - 1.3;
  const plaza = course.plaza;
  for (let i = 16; i < n - 14; i += 15) {
    const nearBoost = course.boostIndices.some((b) => {
      const diff = Math.abs((b % n) - i);
      return diff < 7 || diff > n - 7;
    });
    if (nearBoost) continue;
    const pt = trackPoints[i];
    if (plaza) {
      const nx = (pt.x - plaza.cx) / (plaza.rx + 28);
      const ny = (pt.y - plaza.cy) / (plaza.ry + 28);
      if (nx * nx + ny * ny <= 1.05) continue;
    }
    const p0 = canvasToWorld(pt.x, pt.y);
    const p1 = canvasToWorld(trackPoints[(i + 1) % n].x, trackPoints[(i + 1) % n].y);
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len;
    const rz = dx / len;
    const side = (Math.floor(i / 15) % 2 === 0) ? 1 : -1;
    tryAddSnowman(
      p0.x + rx * edgeOffset * side,
      p0.z + rz * edgeOffset * side,
      0.96,
      Math.atan2(-rx * side, -rz * side)
    );
  }

  const trunkGeo = new THREE.CylinderGeometry(0.75, 1.05, 3.6, 7);
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#6b4226' });
  const snowConeGeo = new THREE.ConeGeometry(3.5, 7.6, 8);
  const snowConeMat = new THREE.MeshLambertMaterial({ color: '#f0f9ff' });
  const pineConeMat = new THREE.MeshLambertMaterial({ color: '#0f766e' });
  for (let i = 0; i < 85; i++) {
    const rx = (Math.sin(i * 41.23) * 43758.5453) % 1;
    const rz = (Math.sin(i * 97.11) * 43758.5453) % 1;
    const wx = (Math.abs(rx) * 0.82 - 0.41) * WORLD_SIZE;
    const wz = (Math.abs(rz) * 0.82 - 0.41) * WORLD_SIZE;
    if (
      getSurfaceType(wx, wz) === 'grass' &&
      getSurfaceType(wx + 6, wz) === 'grass' &&
      getSurfaceType(wx - 6, wz) === 'grass' &&
      getSurfaceType(wx, wz + 6) === 'grass' &&
      getSurfaceType(wx, wz - 6) === 'grass'
    ) {
      const tree = new THREE.Group();
      const tr = new THREE.Mesh(trunkGeo, trunkMat); tr.position.y = 1.8;
      const baseC = new THREE.Mesh(snowConeGeo, pineConeMat); baseC.position.y = 5.8;
      const topC = new THREE.Mesh(snowConeGeo, snowConeMat); topC.scale.set(0.78, 0.72, 0.78); topC.position.y = 8.4;
      tree.add(tr, baseC, topC); tree.position.set(wx, 0, wz); worldGroup.add(tree);
    }
  }

  addMountains(worldGroup, '#e0f2fe', 20);
  addClouds(worldGroup, 58);

  const snowCount = 320;
  const positions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * WORLD_SIZE;
    positions[i * 3 + 1] = Math.random() * 48;
    positions[i * 3 + 2] = (Math.random() - 0.5) * WORLD_SIZE;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: '#ffffff', size: 1.5, transparent: true, opacity: 0.88 })
  );
  worldGroup.add(snowPoints);
  return snowPoints;
}

function buildBridgeScenery(worldGroup, course, trackPoints) {
  const postGeo = new THREE.CylinderGeometry(0.32, 0.38, 5.2, 6);
  const postMat = new THREE.MeshLambertMaterial({ color: '#4a2e1b' });
  const lanternGeo = new THREE.BoxGeometry(0.95, 1.25, 0.95);
  const lanternCyan = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  const lanternGold = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  const ropeMat = new THREE.MeshBasicMaterial({ color: '#94a3b8' });

  const halfBridgeWorld = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE) + 1.5;
  const step = 7;
  const n = trackPoints.length;
  const leftTops = [];
  const rightTops = [];

  for (let i = 0; i < n; i += step) {
    const p0 = canvasToWorld(trackPoints[i].x, trackPoints[i].y);
    const p1 = canvasToWorld(trackPoints[(i + 1) % n].x, trackPoints[(i + 1) % n].y);
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len;
    const rz = dx / len;
    const lMat = ((i / step) % 2) === 0 ? lanternCyan : lanternGold;

    for (const side of [-1, 1]) {
      const px = p0.x + rx * halfBridgeWorld * side;
      const pz = p0.z + rz * halfBridgeWorld * side;
      const post = new THREE.Mesh(postGeo, postMat); post.position.set(px, 2.0, pz);
      const lantern = new THREE.Mesh(lanternGeo, lMat); lantern.position.set(px, 4.9, pz);
      worldGroup.add(post, lantern);
      const topVec = new THREE.Vector3(px, 3.6, pz);
      if (side === -1) leftTops.push(topVec); else rightTops.push(topVec);
    }
  }

  for (const chain of [leftTops, rightTops]) {
    for (let i = 0; i < chain.length; i++) {
      const a = chain[i];
      const b = chain[(i + 1) % chain.length];
      const dist = a.distanceTo(b);
      if (dist > 0.1 && dist < 45) {
        const rope = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, dist), ropeMat);
        rope.position.copy(a).add(b).multiplyScalar(0.5);
        rope.lookAt(b);
        worldGroup.add(rope);
      }
    }
  }

  const abyssPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(700, 700),
    new THREE.MeshBasicMaterial({ color: '#050816' })
  );
  abyssPlane.rotation.x = -Math.PI / 2; abyssPlane.position.y = -32;
  worldGroup.add(abyssPlane);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(22, 18, 18),
    new THREE.MeshBasicMaterial({ color: '#fef9c3' })
  );
  moon.position.set(-140, 115, -210);
  worldGroup.add(moon);

  const starPositions = [];
  for (let i = 0; i < 420; i++) {
    const theta = (Math.sin(i * 17.31) * 43758.5453) % 1 * Math.PI * 2;
    const phi = Math.abs((Math.sin(i * 53.77) * 43758.5453) % 1) * 0.45 * Math.PI + 0.08;
    const r = 260;
    starPositions.push(Math.cos(theta) * Math.cos(phi) * r, Math.sin(phi) * r + 15, Math.sin(theta) * Math.cos(phi) * r);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#e0f2fe', size: 2.2, fog: false })));
  addMountains(worldGroup, '#171f42', 8);
}

// ==========================================
// 3. 全12コースを統合構築して返すメイン関数
// ==========================================
export function buildCourseRuntime(courseId, renderer) {
  const course = getCourseById(courseId);
  const trackPoints = buildSmoothLoop(course.controlPoints, 20);
  const { texCanvas, maskData } = generateCourseTextures(course, trackPoints);

  function getSurfaceType(wx, wz) {
    const c = worldToCanvas(wx, wz);
    const px = Math.floor(c.x);
    const py = Math.floor(c.y);
    if (px < 0 || px >= TEX_SIZE || py < 0 || py >= TEX_SIZE) {
      return course.offroadType === 'abyss' ? 'abyss' : 'wall';
    }
    const idx = (py * TEX_SIZE + px) * 4;
    const r = maskData[idx];
    const g = maskData[idx + 1];
    const b = maskData[idx + 2];

    if (r > 180 && g > 180 && b < 100) return 'boost';
    if (r > 180 && g > 180 && b > 180) return 'road';
    if (b > 150 && r < 100 && g < 100) return 'wall';
    if (r > 120 && b < 180) return 'curb';
    if (r < 50 && g < 50 && b < 50) return 'abyss';
    return course.offroadType;
  }

  const worldGroup = new THREE.Group();
  const obstacles = [];
  const jumpPads = [];
  const rings = [];
  const spinners = [];
  let snowPoints = null;
  let stadiumFx = null;
  let highwayFx = null;

  const groundTex = new THREE.CanvasTexture(texCanvas);
  groundTex.colorSpace = THREE.SRGBColorSpace;
  groundTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const groundMat = new THREE.MeshLambertMaterial({
    map: groundTex,
    transparent: course.theme === 'bridge',
    alphaTest: course.theme === 'bridge' ? 0.2 : 0,
    side: course.theme === 'bridge' ? THREE.DoubleSide : THREE.FrontSide,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE), groundMat);
  ground.rotation.x = -Math.PI / 2;
  worldGroup.add(ground);

  const startWorld = canvasToWorld(trackPoints[0].x, trackPoints[0].y);
  const nextWorld = canvasToWorld(trackPoints[1].x, trackPoints[1].y);
  const startAngle = Math.atan2(-(nextWorld.x - startWorld.x), -(nextWorld.z - startWorld.z));

  buildStartGate(course, startWorld, startAngle, worldGroup, obstacles);

  if (course.theme === 'circuit' || course.theme === 'circuit2' || course.theme === 'circuit3') {
    buildCircuitScenery(worldGroup, getSurfaceType, course.theme);
  } else if (course.theme === 'forest') {
    buildForestScenery(worldGroup, getSurfaceType);
  } else if (course.theme === 'meadow') {
    buildMeadowScenery(worldGroup, getSurfaceType, spinners);
  } else if (course.theme === 'snow') {
    snowPoints = buildSnowScenery(worldGroup, course, trackPoints, getSurfaceType, obstacles);
  } else if (course.theme === 'bridge') {
    buildBridgeScenery(worldGroup, course, trackPoints);
  } else if (course.theme === 'stadium') {
    stadiumFx = buildStadiumScenery(worldGroup, course, trackPoints, jumpPads, rings);
  } else if (course.theme === 'lake') {
    buildLakeScenery(worldGroup, getSurfaceType, spinners);
  } else if (course.theme === 'highway') {
    highwayFx = buildHighwayScenery(worldGroup, course, trackPoints, getSurfaceType, obstacles);
  } else if (course.theme === 'space') {
    buildSpaceScenery(worldGroup, course, trackPoints, getSurfaceType, spinners, obstacles);
  }

  // 衝突時に揺れる3Dメッシュを重複なしで登録
  const shakeMeshes = [];
  const seenMesh = new Set();
  for (const obs of obstacles) {
    if (obs.mesh && !seenMesh.has(obs.mesh)) {
      seenMesh.add(obs.mesh);
      obs.mesh.userData.hitTimer = 0;
      obs.mesh.userData.shakeAmp = obs.type === 'snowman' ? 0.36 : 0.16;
      shakeMeshes.push(obs.mesh);
    }
  }

  let sceneryClock = 0;

  function updateScenery(dt) {
    sceneryClock += dt;

    for (const sp of spinners) {
      sp.mesh.rotation[sp.axis] += dt * sp.speed;
    }

    if (snowPoints) {
      const posAttr = snowPoints.geometry.getAttribute('position');
      const arr = posAttr.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= 9.5 * dt;
        arr[i] += Math.sin(arr[i + 1] * 0.25 + i) * 1.2 * dt;
        if (arr[i + 1] < 0) arr[i + 1] = 48;
      }
      posAttr.needsUpdate = true;
    }

    if (stadiumFx) {
      const cPos = stadiumFx.crowdPoints.geometry.getAttribute('position');
      const cArr = cPos.array;
      for (let i = 0; i < stadiumFx.crowdBaseY.length; i++) {
        const bounce = Math.abs(Math.sin(sceneryClock * 6.5 + stadiumFx.crowdPhase[i])) * 1.6;
        cArr[i * 3 + 1] = stadiumFx.crowdBaseY[i] + bounce;
      }
      cPos.needsUpdate = true;

      const fPos = stadiumFx.confettiPoints.geometry.getAttribute('position');
      const fArr = fPos.array;
      for (let i = 0; i < fArr.length; i += 3) {
        fArr[i + 1] -= 7.2 * dt;
        fArr[i] += Math.sin(sceneryClock * 2.5 + i) * 2.5 * dt;
        if (fArr[i + 1] < 4) fArr[i + 1] = 56;
      }
      fPos.needsUpdate = true;

      if (stadiumFx.starPoints) stadiumFx.starPoints.rotation.y += dt * 0.006;

      stadiumFx.boardRefreshAccum += dt;
      if (stadiumFx.boardRefreshAccum >= 0.05) {
        stadiumFx.boardRefreshAccum = 0;
        drawStadiumBillboard(stadiumFx.boardCtx, sceneryClock);
        stadiumFx.boardTex.needsUpdate = true;
      }
    }

    if (highwayFx && highwayFx.arrowBoards.length > 0) {
      highwayFx.boardRefreshAccum += dt;
      if (highwayFx.boardRefreshAccum >= 0.06) {
        highwayFx.boardRefreshAccum = 0;
        for (const b of highwayFx.arrowBoards) {
          drawArrowBoardCanvas(b.ctx, sceneryClock, b.dir);
          b.tex.needsUpdate = true;
        }
      }
    }

    for (const ring of rings) {
      if (ring.cooldown > 0) ring.cooldown = Math.max(0, ring.cooldown - dt);
      if (ring.flareGroup) ring.flareGroup.rotation.z += dt * 2.8;
      if (ring.pulseTimer > 0) {
        ring.pulseTimer = Math.max(0, ring.pulseTimer - dt);
        const s = 1 + Math.sin((ring.pulseTimer / 0.55) * Math.PI) * 0.32;
        ring.mesh.scale.setScalar(s);
      } else if (ring.mesh.scale.x !== 1) {
        ring.mesh.scale.setScalar(1);
      }
    }

    for (const obs of obstacles) {
      if (obs.hitTimer > 0 && obs.mesh) {
        obs.mesh.userData.hitTimer = Math.max(obs.mesh.userData.hitTimer || 0, obs.hitTimer);
        obs.hitTimer = 0;
      }
    }
    for (const m of shakeMeshes) {
      if (m.userData.hitTimer > 0) {
        m.userData.hitTimer = Math.max(0, m.userData.hitTimer - dt);
        const decay = m.userData.hitTimer / 0.6;
        const amp = m.userData.shakeAmp || 0.2;
        const wobble = Math.sin(m.userData.hitTimer * 40) * amp * decay;
        m.rotation.z = wobble;
        m.rotation.x = wobble * 0.5;
      } else if (m.rotation.z !== 0) {
        m.rotation.z = 0;
        m.rotation.x = 0;
      }
    }
  }

  function findNearestTrackPoint(wx, wz) {
    const c = worldToCanvas(wx, wz);
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < trackPoints.length; i++) {
      const dx = trackPoints[i].x - c.x;
      const dy = trackPoints[i].y - c.y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const pA = canvasToWorld(trackPoints[bestIdx].x, trackPoints[bestIdx].y);
    const pB = canvasToWorld(
      trackPoints[(bestIdx + 1) % trackPoints.length].x,
      trackPoints[(bestIdx + 1) % trackPoints.length].y
    );
    return {
      index: bestIdx,
      worldX: pA.x,
      worldZ: pA.z,
      angle: Math.atan2(-(pB.x - pA.x), -(pB.z - pA.z)),
    };
  }

  function drawMinimapTrack(ctx) {
    ctx.save();
    ctx.scale(128 / TEX_SIZE, 128 / TEX_SIZE);

    if (course.theme === 'space' && course.splitX) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
      ctx.fillRect(0, 0, course.splitX, TEX_SIZE);
      ctx.fillStyle = 'rgba(6, 182, 212, 0.22)';
      ctx.fillRect(course.splitX, 0, TEX_SIZE - course.splitX, TEX_SIZE);
      // 基地と月面を隔てる仕切り壁ラインをミニマップにも描画！
      ctx.fillStyle = 'rgba(249, 115, 22, 0.75)';
      ctx.fillRect(course.splitX - 8, 0, 16, TEX_SIZE);
    }

    traceTrackPath(ctx, trackPoints);
    ctx.strokeStyle = course.minimapColor;
    ctx.lineWidth = 75;
    ctx.stroke();

    if (course.plaza) {
      ctx.beginPath();
      ctx.ellipse(course.plaza.cx, course.plaza.cy, course.plaza.rx, course.plaza.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = course.minimapColor;
      ctx.fill();
    }

    if (course.ringSpecs) {
      ctx.fillStyle = '#ff1e42';
      for (const spec of course.ringSpecs) {
        const pt = trackPoints[spec.index % trackPoints.length];
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 44, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (course.airlockIndices) {
      ctx.fillStyle = '#f97316';
      for (const idx of course.airlockIndices) {
        const pt = trackPoints[idx % trackPoints.length];
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 38, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (course.arrowBoardSpecs) {
      ctx.fillStyle = '#0ea5e9';
      ctx.strokeStyle = '#040814';
      ctx.lineWidth = 10;
      for (const spec of course.arrowBoardSpecs) {
        const pt = trackPoints[spec.index % trackPoints.length];
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(trackPoints[0].x, trackPoints[0].y, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return {
    course,
    trackPoints,
    startWorld,
    startAngle,
    worldGroup,
    obstacles,
    jumpPads,
    rings,
    updateScenery,
    getSurfaceType,
    findNearestTrackPoint,
    drawMinimapTrack,
  };
}
