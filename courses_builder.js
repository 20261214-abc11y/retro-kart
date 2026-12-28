import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js';
import {
  WORLD_SIZE,
  TEX_SIZE,
  getCourseById,
  canvasToWorld,
  worldToCanvas,
  buildSmoothLoop,
  traceTrackPath,
} from './courses_data.js?v=3';

// ==========================================
// 1. 共通：スタートライン＆ダッシュパネル描画
// ==========================================
function drawStartAndBoosts(tCtx, mCtx, course, trackPoints) {
  const halfRoad = course.roadWidth / 2;

  // スタート／ゴールライン（白黒チェッカー）
  const sp0 = trackPoints[0];
  const sp1 = trackPoints[1];
  const startAng = Math.atan2(sp1.y - sp0.y, sp1.x - sp0.x);
  tCtx.save();
  tCtx.translate(sp0.x, sp0.y);
  tCtx.rotate(startAng);
  const cols = 2;
  const rows = 8;
  const cellW = 10;
  const cellH = course.roadWidth / rows;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      tCtx.fillStyle = (c + r) % 2 === 0 ? '#ffffff' : '#111111';
      tCtx.fillRect(-cellW + c * cellW, -halfRoad + r * cellH, cellW, cellH);
    }
  }
  tCtx.restore();

  // ダッシュパネル
  for (const idx of course.boostIndices) {
    const safeIdx = idx % trackPoints.length;
    const pA = trackPoints[safeIdx];
    const pB = trackPoints[(safeIdx + 1) % trackPoints.length];
    const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);

    tCtx.save();
    tCtx.translate(pA.x, pA.y);
    tCtx.rotate(ang);
    const grad = tCtx.createLinearGradient(-22, 0, 22, 0);
    if (course.theme === 'bridge' || course.theme === 'snow') {
      grad.addColorStop(0, '#06b6d4');
      grad.addColorStop(0.5, '#f0abfc');
      grad.addColorStop(1, '#38bdf8');
    } else {
      grad.addColorStop(0, '#ff2a54');
      grad.addColorStop(0.35, '#ffea00');
      grad.addColorStop(0.7, '#00e676');
      grad.addColorStop(1, '#00b0ff');
    }
    tCtx.fillStyle = grad;
    tCtx.fillRect(-22, -19, 44, 38);
    tCtx.strokeStyle = '#ffffff';
    tCtx.lineWidth = 3;
    tCtx.strokeRect(-22, -19, 44, 38);

    tCtx.fillStyle = '#ffffff';
    for (const ox of [-8, 7]) {
      tCtx.beginPath();
      tCtx.moveTo(ox - 6, -11);
      tCtx.lineTo(ox + 6, 0);
      tCtx.lineTo(ox - 6, 11);
      tCtx.lineTo(ox - 1, 11);
      tCtx.lineTo(ox + 11, 0);
      tCtx.lineTo(ox - 1, -11);
      tCtx.closePath();
      tCtx.fill();
    }
    tCtx.restore();

    mCtx.save();
    mCtx.translate(pA.x, pA.y);
    mCtx.rotate(ang);
    mCtx.fillStyle = '#ffff00';
    mCtx.fillRect(-24, -21, 48, 42);
    mCtx.restore();
  }
}

// ==========================================
// 2. 全6テーマの地面テクスチャ＋判定マスク生成
// ==========================================
function generateCourseTextures(course, trackPoints) {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = TEX_SIZE;
  texCanvas.height = TEX_SIZE;
  const tCtx = texCanvas.getContext('2d');

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = TEX_SIZE;
  maskCanvas.height = TEX_SIZE;
  const mCtx = maskCanvas.getContext('2d');

  tCtx.lineJoin = 'round';
  tCtx.lineCap = 'round';
  mCtx.lineJoin = 'round';
  mCtx.lineCap = 'round';

  const drawTiles = (c1, c2, size = 32) => {
    for (let y = 0; y < TEX_SIZE; y += size) {
      for (let x = 0; x < TEX_SIZE; x += size) {
        tCtx.fillStyle = (((x / size) + (y / size)) % 2 === 0) ? c1 : c2;
        tCtx.fillRect(x, y, size, size);
      }
    }
  };

  if (course.theme === 'circuit' || course.theme === 'circuit2') {
    const isC2 = course.theme === 'circuit2';
    drawTiles(isC2 ? '#3ba842' : '#49b63f', isC2 ? '#319638' : '#3da635');
    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

    const wallMargin = 38;
    mCtx.strokeStyle = '#0000ff';
    mCtx.lineWidth = wallMargin * 2;
    mCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);
    tCtx.strokeStyle = isC2 ? '#94a3b8' : '#d9b372';
    tCtx.lineWidth = wallMargin * 2;
    tCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);

    // 縁石（サーキット1は赤白、サーキット2は雨上がり青白）
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#ffffff';
    tCtx.lineWidth = course.curbWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = isC2 ? '#0284c7' : '#e53935';
    tCtx.lineWidth = course.curbWidth;
    tCtx.setLineDash([22, 22]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ff0000';
    mCtx.lineWidth = course.curbWidth;
    mCtx.stroke();

    // 道路
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = isC2 ? '#475569' : '#6e737b';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = isC2 ? '#59677b' : '#7e848d';
    tCtx.lineWidth = course.roadWidth - 10;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = isC2 ? 'rgba(224,242,254,0.55)' : 'rgba(255,255,255,0.45)';
    tCtx.lineWidth = 3;
    tCtx.setLineDash([18, 22]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = course.roadWidth + 2;
    mCtx.stroke();
  } else if (course.theme === 'forest') {
    drawTiles('#1f7a3e', '#196834');
    for (let i = 0; i < 240; i++) {
      const fx = Math.abs(Math.sin(i * 19.19) * 43758.5) % 1 * TEX_SIZE;
      const fy = Math.abs(Math.sin(i * 91.73) * 43758.5) % 1 * TEX_SIZE;
      tCtx.fillStyle = i % 3 === 0 ? 'rgba(254,240,138,0.28)' : 'rgba(134,239,172,0.22)';
      tCtx.beginPath();
      tCtx.arc(fx, fy, 4 + (i % 5) * 2.5, 0, Math.PI * 2);
      tCtx.fill();
    }

    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    const wallMargin = 36;
    mCtx.strokeStyle = '#0000ff';
    mCtx.lineWidth = wallMargin * 2;
    mCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);
    tCtx.strokeStyle = '#14532d';
    tCtx.lineWidth = wallMargin * 2;
    tCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#fef3c7';
    tCtx.lineWidth = course.curbWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#92400e';
    tCtx.lineWidth = course.curbWidth;
    tCtx.setLineDash([20, 20]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ff0000';
    mCtx.lineWidth = course.curbWidth;
    mCtx.stroke();

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#b9894c';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#cfa062';
    tCtx.lineWidth = course.roadWidth - 12;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = 'rgba(255,248,220,0.42)';
    tCtx.lineWidth = 4;
    tCtx.setLineDash([14, 24]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = course.roadWidth + 2;
    mCtx.stroke();
  } else if (course.theme === 'meadow') {
    // そよかぜそうげん：明るい大草原＋花ドット＋カントリーロード
    drawTiles('#65cc4b', '#58bd3f');
    const flowerColors = ['#fef08a', '#f472b6', '#ffffff', '#fb923c'];
    for (let i = 0; i < 360; i++) {
      const fx = Math.abs(Math.sin(i * 15.73) * 43758.5) % 1 * TEX_SIZE;
      const fy = Math.abs(Math.sin(i * 83.21) * 43758.5) % 1 * TEX_SIZE;
      tCtx.fillStyle = flowerColors[i % flowerColors.length];
      tCtx.beginPath();
      tCtx.arc(fx, fy, 3 + (i % 3), 0, Math.PI * 2);
      tCtx.fill();
    }

    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    const wallMargin = 36;
    mCtx.strokeStyle = '#0000ff';
    mCtx.lineWidth = wallMargin * 2;
    mCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);
    tCtx.strokeStyle = '#4d9c38';
    tCtx.lineWidth = wallMargin * 2;
    tCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#ffffff';
    tCtx.lineWidth = course.curbWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#84cc16';
    tCtx.lineWidth = course.curbWidth;
    tCtx.setLineDash([22, 22]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ff0000';
    mCtx.lineWidth = course.curbWidth;
    mCtx.stroke();

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#cfb78d';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#e2cda7';
    tCtx.lineWidth = course.roadWidth - 12;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = 'rgba(255,255,255,0.6)';
    tCtx.lineWidth = 4;
    tCtx.setLineDash([18, 22]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = course.roadWidth + 2;
    mCtx.stroke();
  } else if (course.theme === 'snow') {
    // ゆきだませつげん：新雪ダート＋氷縁石＋圧雪ロード＆雪だるま広場！
    drawTiles('#dbeafe', '#cfe5fb');
    mCtx.fillStyle = '#00ff00'; // 深い雪＝減速ダート
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

    const wallMargin = 36;
    mCtx.strokeStyle = '#0000ff';
    mCtx.lineWidth = wallMargin * 2;
    mCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);
    tCtx.strokeStyle = '#93c5fd';
    tCtx.lineWidth = wallMargin * 2;
    tCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);

    // 1) コース縁石＆広場縁石を先に描く（道と広場をシームレスに接続！）
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#ffffff';
    tCtx.lineWidth = course.curbWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#38bdf8';
    tCtx.lineWidth = course.curbWidth;
    tCtx.setLineDash([20, 20]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ff0000';
    mCtx.lineWidth = course.curbWidth;
    mCtx.stroke();

    if (course.plaza) {
      const { cx, cy, rx, ry } = course.plaza;
      tCtx.beginPath();
      tCtx.ellipse(cx, cy, rx + 11, ry + 11, 0, 0, Math.PI * 2);
      tCtx.fillStyle = '#38bdf8';
      tCtx.fill();

      mCtx.beginPath();
      mCtx.ellipse(cx, cy, rx + 11, ry + 11, 0, 0, Math.PI * 2);
      mCtx.fillStyle = '#ff0000';
      mCtx.fill();
    }

    // 2) コース路面（圧雪アイスグレー）
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#94a3b8';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#eef6ff';
    tCtx.lineWidth = course.roadWidth - 10;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = 'rgba(56,189,248,0.45)';
    tCtx.lineWidth = 4;
    tCtx.setLineDash([16, 22]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = course.roadWidth + 2;
    mCtx.stroke();

    // 3) 広々とした雪だるま広場（減速しない圧雪アリーナ！）
    if (course.plaza) {
      const { cx, cy, rx, ry } = course.plaza;
      tCtx.beginPath();
      tCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      tCtx.fillStyle = '#eef6ff';
      tCtx.fill();
      // 広場内の氷リング模様
      tCtx.beginPath();
      tCtx.ellipse(cx, cy, rx * 0.65, ry * 0.65, 0, 0, Math.PI * 2);
      tCtx.strokeStyle = 'rgba(56,189,248,0.32)';
      tCtx.lineWidth = 5;
      tCtx.setLineDash([16, 14]);
      tCtx.stroke();
      tCtx.setLineDash([]);

      mCtx.beginPath();
      mCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      mCtx.fillStyle = '#ffffff';
      mCtx.fill();
    }
  } else if (course.theme === 'bridge') {
    // くらやみつりばし：透明奈落＋板張り吊り橋
    tCtx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
    mCtx.fillStyle = '#000000';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#38bdf8';
    tCtx.lineWidth = course.roadWidth + 6;
    tCtx.stroke();

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#3b2416';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();

    const n = trackPoints.length;
    for (let i = 0; i < n; i++) {
      const p0 = trackPoints[i];
      const p1 = trackPoints[(i + 1) % n];
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const dist = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);

      tCtx.save();
      tCtx.translate(p0.x, p0.y);
      tCtx.rotate(ang);
      const plankW = Math.max(dist + 2.5, 11);
      tCtx.fillStyle = i % 2 === 0 ? '#6e472b' : '#5c3a21';
      tCtx.fillRect(-1, -course.roadWidth / 2 + 2, plankW, course.roadWidth - 4);
      tCtx.fillStyle = '#26160c';
      tCtx.fillRect(0, -course.roadWidth / 2 + 2, 2.2, course.roadWidth - 4);
      tCtx.restore();
    }

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    tCtx.lineWidth = 3;
    tCtx.setLineDash([16, 20]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ff0000';
    mCtx.lineWidth = course.curbWidth;
    mCtx.stroke();

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = course.roadWidth;
    mCtx.stroke();
  }

  drawStartAndBoosts(tCtx, mCtx, course, trackPoints);

  return {
    texCanvas,
    maskData: mCtx.getImageData(0, 0, TEX_SIZE, TEX_SIZE).data,
  };
}

// ==========================================
// 3. 3Dスタートゲート＆共通小物ビルダー
// ==========================================
function buildStartGate(course, sp0, gateAngle, group) {
  const gateGroup = new THREE.Group();
  const halfSpan = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE) + 1.8;

  if (course.theme === 'bridge') {
    const woodMat = new THREE.MeshLambertMaterial({ color: '#5c2d16' });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const pillarGeo = new THREE.CylinderGeometry(0.9, 1.1, 14, 8);
    const leftP = new THREE.Mesh(pillarGeo, woodMat);
    leftP.position.set(-halfSpan, 7, 0);
    const rightP = new THREE.Mesh(pillarGeo, woodMat);
    rightP.position.set(halfSpan, 7, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 6, 2.2, 1.8), woodMat);
    topBar.position.set(0, 13.5, 0);
    const neonBar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 2, 0.7, 2.0), glowMat);
    neonBar.position.set(0, 11.4, 0);
    gateGroup.add(leftP, rightP, topBar, neonBar);
  } else if (course.theme === 'forest') {
    const logMat = new THREE.MeshLambertMaterial({ color: '#78350f' });
    const leafMat = new THREE.MeshLambertMaterial({ color: '#22c55e' });
    const pillarGeo = new THREE.CylinderGeometry(1.1, 1.3, 13, 8);
    const leftP = new THREE.Mesh(pillarGeo, logMat);
    leftP.position.set(-halfSpan, 6.5, 0);
    const rightP = new THREE.Mesh(pillarGeo, logMat);
    rightP.position.set(halfSpan, 6.5, 0);
    const topLog = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 4, 2.6, 2.0), logMat);
    topLog.position.set(0, 12.6, 0);
    const leafCrown = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 5, 1.5, 2.6), leafMat);
    leafCrown.position.set(0, 14.3, 0);
    gateGroup.add(leftP, rightP, topLog, leafCrown);
  } else {
    let barColor = '#dc2626';
    if (course.theme === 'circuit2') barColor = '#0284c7';
    if (course.theme === 'meadow') barColor = '#16a34a';
    if (course.theme === 'snow') barColor = '#0ea5e9';
    const pillarGeo = new THREE.CylinderGeometry(0.9, 1.1, 13, 10);
    const pillarMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const leftP = new THREE.Mesh(pillarGeo, pillarMat);
    leftP.position.set(-halfSpan, 6.5, 0);
    const rightP = new THREE.Mesh(pillarGeo, pillarMat);
    rightP.position.set(halfSpan, 6.5, 0);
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
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.position.set(6, -1, 0);
    p2.scale.setScalar(0.8);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.position.set(-6, -1.5, 0);
    p3.scale.setScalar(0.75);
    cloud.add(p1, p2, p3);
    cloud.position.set(Math.cos(a) * 190, yBase + (i % 3) * 10, Math.sin(a) * 190);
    worldGroup.add(cloud);
  }
}

function addMountains(worldGroup, color, yPos = 20) {
  const mtnGeo = new THREE.ConeGeometry(44, 48, 6);
  const mtnMat = new THREE.MeshLambertMaterial({ color });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const mtn = new THREE.Mesh(mtnGeo, mtnMat);
    mtn.position.set(Math.cos(a) * 230, yPos, Math.sin(a) * 230);
    mtn.scale.set(1.2, 0.7 + (i % 3) * 0.35, 1.2);
    worldGroup.add(mtn);
  }
}

// ==========================================
// 4. 各コース専用の3D風景＆障害物ビルダー
// ==========================================
function buildCircuitScenery(worldGroup, getSurfaceType, isC2) {
  const colors = isC2
    ? ['#0ea5e9', '#ffffff', '#38bdf8', '#facc15']
    : ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];
  const blockGeo = new THREE.BoxGeometry(5.5, 4.5, 5.5);
  const blockMats = colors.map((c) => new THREE.MeshLambertMaterial({ color: c }));
  const edge = WORLD_SIZE / 2 - 12;
  let ci = 0;
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, by, bz] of [
      [d, 2.25, -edge], [d, 2.25, edge],
      [-edge, 2.25, d], [edge, 2.25, d],
    ]) {
      const m = new THREE.Mesh(blockGeo, blockMats[ci % blockMats.length]);
      m.position.set(bx, by, bz);
      worldGroup.add(m);
      ci++;
    }
  }

  // 芝生の木
  const trunkGeo = new THREE.CylinderGeometry(0.7, 1.0, 3.5, 7);
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#8d5524' });
  const crownGeo = new THREE.ConeGeometry(3.2, 7.5, 8);
  const crownMat = new THREE.MeshLambertMaterial({ color: isC2 ? '#166534' : '#15803d' });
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
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.75;
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = 6.5;
      tree.add(trunk, crown);
      tree.position.set(wx, 0, wz);
      worldGroup.add(tree);
    }
  }

  // サーキット2専用：雨上がりの大きな七色の虹！
  if (isC2) {
    const rainbowColors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#6366f1'];
    const rainbowGroup = new THREE.Group();
    rainbowColors.forEach((col, idx) => {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(135 - idx * 4.5, 2.2, 8, 42, Math.PI),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78, fog: false })
      );
      rainbowGroup.add(torus);
    });
    rainbowGroup.position.set(-20, -10, -210);
    rainbowGroup.rotation.y = 0.22;
    worldGroup.add(rainbowGroup);
  }

  addMountains(worldGroup, isC2 ? '#60a5fa' : '#38bdf8');
  addClouds(worldGroup, 54);
}

function buildForestScenery(worldGroup, getSurfaceType) {
  const logGeo = new THREE.CylinderGeometry(2.8, 3.2, 7.5, 7);
  const logMat = new THREE.MeshLambertMaterial({ color: '#5c3a21' });
  const edge = WORLD_SIZE / 2 - 11;
  for (let d = -edge; d <= edge; d += 11) {
    for (const [bx, by, bz] of [
      [d, 3.75, -edge], [d, 3.75, edge],
      [-edge, 3.75, d], [edge, 3.75, d],
    ]) {
      const m = new THREE.Mesh(logGeo, logMat);
      m.position.set(bx, by, bz);
      worldGroup.add(m);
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
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.y = 1.0;
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = 1.8;
        mush.add(stem, cap);
        for (let s = 0; s < 4; s++) {
          const sa = (s / 4) * Math.PI * 2;
          const sp = new THREE.Mesh(spotGeo, spotMat);
          sp.position.set(Math.cos(sa) * 1.45, 2.85, Math.sin(sa) * 1.45);
          mush.add(sp);
        }
        mush.position.set(wx, 0, wz);
        worldGroup.add(mush);
      } else {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 2.25;
        const c1 = new THREE.Mesh(cone1Geo, i % 2 === 0 ? leafDark : leafBright);
        c1.position.y = 6.8;
        const c2 = new THREE.Mesh(cone2Geo, leafBright);
        c2.position.y = 10.6;
        tree.add(trunk, c1, c2);
        tree.scale.setScalar(0.85 + (i % 4) * 0.16);
        tree.position.set(wx, 0, wz);
        worldGroup.add(tree);
      }
    }
  }
  addMountains(worldGroup, '#10b981', 22);
}

function buildMeadowScenery(worldGroup, getSurfaceType, spinners) {
  // 外周の白い牧場フェンス
  const postGeo = new THREE.BoxGeometry(1.2, 4.0, 1.2);
  const railGeoX = new THREE.BoxGeometry(12, 0.65, 0.5);
  const railGeoZ = new THREE.BoxGeometry(0.5, 0.65, 12);
  const fenceMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
  const edge = WORLD_SIZE / 2 - 11;
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, bz, isZ] of [
      [d, -edge, false], [d, edge, false],
      [-edge, d, true], [edge, d, true],
    ]) {
      const p = new THREE.Mesh(postGeo, fenceMat);
      p.position.set(bx, 2.0, bz);
      worldGroup.add(p);
      const r = new THREE.Mesh(isZ ? railGeoZ : railGeoX, fenceMat);
      r.position.set(bx, 2.8, bz);
      worldGroup.add(r);
    }
  }

  // 草原の丸い広葉樹＋カラフルな大きな花
  const trunkGeo = new THREE.CylinderGeometry(0.65, 0.9, 3.8, 7);
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#92400e' });
  const canopyGeo = new THREE.SphereGeometry(3.4, 10, 8);
  const canopyMat = new THREE.MeshLambertMaterial({ color: '#4ade80' });
  const flowerMats = ['#facc15', '#f472b6', '#fb7185', '#ffffff'].map(
    (c) => new THREE.MeshLambertMaterial({ color: c })
  );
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
        fl.position.set(wx, 0.5, wz);
        worldGroup.add(fl);
      } else {
        const tree = new THREE.Group();
        const tr = new THREE.Mesh(trunkGeo, trunkMat);
        tr.position.y = 1.9;
        const ca = new THREE.Mesh(canopyGeo, canopyMat);
        ca.position.y = 5.4;
        tree.add(tr, ca);
        tree.position.set(wx, 0, wz);
        worldGroup.add(tree);
      }
    }
  }

  // クルクル回る大きな風車（草原中央＆外周に配置！）
  const towerGeo = new THREE.CylinderGeometry(2.2, 3.8, 16, 8);
  const roofGeo = new THREE.ConeGeometry(3.2, 4.0, 8);
  const bladeGeo = new THREE.BoxGeometry(1.5, 13.5, 0.35);
  const whiteMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const roofMat = new THREE.MeshLambertMaterial({ color: '#dc2626' });
  const bladeMat = new THREE.MeshLambertMaterial({ color: '#fef08a' });

  const windmillSpots = [
    [540, 420, 0.4],
    [600, 620, -0.6],
    [130, 120, 0.9],
    [120, 890, 2.2],
  ];
  for (const [cx, cy, rotY] of windmillSpots) {
    const w = canvasToWorld(cx, cy);
    if (getSurfaceType(w.x, w.z) !== 'grass') continue;
    const mill = new THREE.Group();
    const tower = new THREE.Mesh(towerGeo, whiteMat);
    tower.position.y = 8;
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 18;
    const hub = new THREE.Group();
    hub.position.set(0, 14.5, 2.8);
    const b1 = new THREE.Mesh(bladeGeo, bladeMat);
    const b2 = new THREE.Mesh(bladeGeo, bladeMat);
    b2.rotation.z = Math.PI / 2;
    hub.add(b1, b2);
    mill.add(tower, roof, hub);
    mill.position.set(w.x, 0, w.z);
    mill.rotation.y = rotY;
    worldGroup.add(mill);
    spinners.push(hub);
  }

  addMountains(worldGroup, '#4ade80', 18);
  addClouds(worldGroup, 56);
}

// 可愛い3D雪だるまを作成（当たり判定＆ボヨヨン揺れ対応）
function createSnowmanMesh(scale = 1, scarfColor = '#ef4444') {
  const group = new THREE.Group();
  const snowMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const darkMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const noseMat = new THREE.MeshLambertMaterial({ color: '#f97316' });
  const scarfMat = new THREE.MeshLambertMaterial({ color: scarfColor });
  const hatMat = new THREE.MeshLambertMaterial({ color: scarfColor === '#ef4444' ? '#2563eb' : '#dc2626' });

  // 下玉＆上玉
  const bottomBall = new THREE.Mesh(new THREE.SphereGeometry(1.55, 12, 10), snowMat);
  bottomBall.position.y = 1.4;
  const topBall = new THREE.Mesh(new THREE.SphereGeometry(1.08, 12, 10), snowMat);
  topBall.position.y = 3.55;

  // マフラー
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.45, 10), scarfMat);
  scarf.position.y = 2.65;

  // バケツ帽子
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.05, 10), hatMat);
  hat.position.set(0, 4.9, 0);
  hat.rotation.z = 0.12;

  // 目＆にんじんの鼻
  const eyeGeo = new THREE.SphereGeometry(0.15, 6, 6);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat);
  eyeL.position.set(-0.36, 3.8, 0.96);
  const eyeR = new THREE.Mesh(eyeGeo, darkMat);
  eyeR.position.set(0.36, 3.8, 0.96);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 7), noseMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 3.55, 1.32);

  // 影
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 14),
    new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.25 })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.06;

  group.add(bottomBall, topBall, scarf, hat, eyeL, eyeR, nose, sh);
  group.scale.setScalar(scale);
  return group;
}

function buildSnowScenery(worldGroup, course, trackPoints, getSurfaceType, obstacles) {
  // 1) 外周の氷ブロック壁
  const iceGeo = new THREE.BoxGeometry(5.8, 5.0, 5.8);
  const iceMatA = new THREE.MeshLambertMaterial({ color: '#bae6fd' });
  const iceMatB = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const edge = WORLD_SIZE / 2 - 11;
  let ci = 0;
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, by, bz] of [
      [d, 2.5, -edge], [d, 2.5, edge],
      [-edge, 2.5, d], [edge, 2.5, d],
    ]) {
      const m = new THREE.Mesh(iceGeo, ci % 2 === 0 ? iceMatA : iceMatB);
      m.position.set(bx, by, bz);
      worldGroup.add(m);
      ci++;
    }
  }

  const scarfPalette = ['#ef4444', '#22c55e', '#f59e0b', '#ec4899', '#3b82f6'];
  let smCount = 0;

  const tryAddSnowman = (wx, wz, scale, faceAngle) => {
    // すでに近くに雪だるまがある場合はスキップ（重なり防止）
    for (const o of obstacles) {
      if (Math.hypot(o.x - wx, o.z - wz) < 8.5) return;
    }
    const mesh = createSnowmanMesh(scale, scarfPalette[smCount % scarfPalette.length]);
    mesh.position.set(wx, 0, wz);
    mesh.rotation.y = faceAngle;
    worldGroup.add(mesh);
    obstacles.push({
      x: wx,
      z: wz,
      radius: 1.72 * scale,
      mesh,
      hitTimer: 0,
      type: 'snowman',
    });
    smCount++;
  };

  // 2) 雪だるま広場にたくさんの雪だるま（当たり判定あり！）
  if (course.plazaSnowmen) {
    for (const [cx, cy, sc] of course.plazaSnowmen) {
      const w = canvasToWorld(cx, cy);
      tryAddSnowman(w.x, w.z, sc, (smCount * 1.1) % (Math.PI * 2));
    }
  }

  // 3) コースの端の所々にも雪だるま（当たり判定あり！）
  const n = trackPoints.length;
  const halfRoadWorld = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE);
  const edgeOffset = halfRoadWorld - 1.3; // コースの端ギリギリ内側！
  const plaza = course.plaza;

  for (let i = 16; i < n - 14; i += 15) {
    // ダッシュパネルのすぐ近くは避ける
    const nearBoost = course.boostIndices.some((b) => {
      const diff = Math.abs((b % n) - i);
      return diff < 7 || diff > n - 7;
    });
    if (nearBoost) continue;

    const pt = trackPoints[i];
    // 広場の中は専用配置に任せる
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

    const sx = p0.x + rx * edgeOffset * side;
    const sz = p0.z + rz * edgeOffset * side;
    const faceInward = Math.atan2(-rx * side, -rz * side);
    tryAddSnowman(sx, sz, 0.96, faceInward);
  }

  // 4) 雪をかぶった白いモミの木（コース外の新雪エリア）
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
      const tr = new THREE.Mesh(trunkGeo, trunkMat);
      tr.position.y = 1.8;
      const baseC = new THREE.Mesh(snowConeGeo, pineConeMat);
      baseC.position.y = 5.8;
      const topC = new THREE.Mesh(snowConeGeo, snowConeMat);
      topC.scale.set(0.78, 0.72, 0.78);
      topC.position.y = 8.4;
      tree.add(tr, baseC, topC);
      tree.position.set(wx, 0, wz);
      worldGroup.add(tree);
    }
  }

  addMountains(worldGroup, '#e0f2fe', 20);
  addClouds(worldGroup, 58);

  // 5) ふわふわ降る雪パーティクル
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

      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(px, 2.0, pz);
      worldGroup.add(post);

      const lantern = new THREE.Mesh(lanternGeo, lMat);
      lantern.position.set(px, 4.9, pz);
      worldGroup.add(lantern);

      const topVec = new THREE.Vector3(px, 3.6, pz);
      if (side === -1) leftTops.push(topVec);
      else rightTops.push(topVec);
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
  abyssPlane.rotation.x = -Math.PI / 2;
  abyssPlane.position.y = -32;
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
    starPositions.push(
      Math.cos(theta) * Math.cos(phi) * r,
      Math.sin(phi) * r + 15,
      Math.sin(theta) * Math.cos(phi) * r
    );
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  worldGroup.add(
    new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#e0f2fe', size: 2.2, fog: false }))
  );

  addMountains(worldGroup, '#171f42', 8);
}

// ==========================================
// 5. コースを丸ごと構築して返すメイン関数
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
  const spinners = [];
  let snowPoints = null;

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

  buildStartGate(course, startWorld, startAngle, worldGroup);

  if (course.theme === 'circuit') {
    buildCircuitScenery(worldGroup, getSurfaceType, false);
  } else if (course.theme === 'circuit2') {
    buildCircuitScenery(worldGroup, getSurfaceType, true);
  } else if (course.theme === 'forest') {
    buildForestScenery(worldGroup, getSurfaceType);
  } else if (course.theme === 'meadow') {
    buildMeadowScenery(worldGroup, getSurfaceType, spinners);
  } else if (course.theme === 'snow') {
    snowPoints = buildSnowScenery(worldGroup, course, trackPoints, getSurfaceType, obstacles);
  } else if (course.theme === 'bridge') {
    buildBridgeScenery(worldGroup, course, trackPoints);
  }

  // 風車の回転・雪の降下・ぶつかった雪だるまのボヨヨン揺れ更新
  function updateScenery(dt) {
    for (const hub of spinners) {
      hub.rotation.z -= dt * 1.1;
    }

    if (snowPoints) {
      const posAttr = snowPoints.geometry.getAttribute('position');
      const arr = posAttr.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= 9.5 * dt;
        arr[i] += Math.sin(arr[i + 1] * 0.25 + i) * 1.2 * dt;
        if (arr[i + 1] < 0) {
          arr[i + 1] = 48;
        }
      }
      posAttr.needsUpdate = true;
    }

    for (const obs of obstacles) {
      if (obs.hitTimer > 0) {
        obs.hitTimer = Math.max(0, obs.hitTimer - dt);
        const decay = obs.hitTimer / 0.6;
        const wobble = Math.sin(obs.hitTimer * 40) * 0.36 * decay;
        obs.mesh.rotation.z = wobble;
        obs.mesh.rotation.x = wobble * 0.55;
      } else if (obs.mesh.rotation.z !== 0) {
        obs.mesh.rotation.z = 0;
        obs.mesh.rotation.x = 0;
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
    traceTrackPath(ctx, trackPoints);
    ctx.strokeStyle = course.minimapColor;
    ctx.lineWidth = 75;
    ctx.stroke();

    // 広場があるコースはミニマップにも広場を描画！
    if (course.plaza) {
      ctx.beginPath();
      ctx.ellipse(course.plaza.cx, course.plaza.cy, course.plaza.rx, course.plaza.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = course.minimapColor;
      ctx.fill();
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
    updateScenery,
    getSurfaceType,
    findNearestTrackPoint,
    drawMinimapTrack,
  };
}
