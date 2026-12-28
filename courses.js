import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js';

export const WORLD_SIZE = 320;
export const TEX_SIZE = 1024;

// ==========================================
// カップ定義（今後第2カップ以降もここに追加可能！）
// ==========================================
export const CUPS = [
  {
    id: 'leaf_cup',
    label: '第1カップ',
    name: 'リーフカップ',
    icon: '🍃',
    courseIds: ['pocket_circuit', 'emerald_forest', 'kurayami_bridge'],
    // 3コース合計タイム（秒）のランク基準
    rankThresholds: { S: 142, A: 168, B: 200 },
  }
];

// ==========================================
// コース定義（第1カップの3コース）
// ==========================================
export const COURSES = [
  {
    id: 'pocket_circuit',
    cupNumber: 1,
    courseNumber: 1,
    name: 'ポケットサーキット',
    icon: '🏁',
    difficulty: '★☆☆',
    shortDesc: '青空の下を気持ちよく駆ける基本サーキット',
    theme: 'circuit',
    offroadType: 'grass',
    bgmId: null,
    skyColor: '#57c1ff',
    fogColor: '#7dd3fc',
    fogNear: 110,
    fogFar: 310,
    hemiSky: '#ffffff',
    hemiGround: '#4a9e42',
    hemiIntensity: 1.15,
    dirColor: '#fffbe0',
    dirIntensity: 1.2,
    minimapColor: '#ffffff',
    roadWidth: 92,
    curbWidth: 112,
    boostIndices: [42, 130, 232],
    controlPoints: [
      [830, 620],
      [830, 320],
      [760, 150],
      [520, 140],
      [240, 160],
      [150, 280],
      [180, 460],
      [380, 480],
      [500, 560],
      [380, 680],
      [190, 720],
      [230, 860],
      [520, 880],
      [780, 850],
    ],
  },
  {
    id: 'emerald_forest',
    cupNumber: 1,
    courseNumber: 2,
    name: 'エメラルドフォレスト',
    icon: '🌲',
    difficulty: '★★☆',
    shortDesc: '木漏れ日と巨木・キノコをすり抜ける森の道',
    theme: 'forest',
    offroadType: 'grass',
    bgmId: null,
    skyColor: '#78e0b8',
    fogColor: '#a7f3d0',
    fogNear: 85,
    fogFar: 265,
    hemiSky: '#fefce8',
    hemiGround: '#14532d',
    hemiIntensity: 1.2,
    dirColor: '#fef08a',
    dirIntensity: 1.3,
    minimapColor: '#fde68a',
    roadWidth: 88,
    curbWidth: 106,
    boostIndices: [55, 168, 278],
    controlPoints: [
      [840, 680],
      [840, 420],
      [800, 200],
      [640, 130],
      [510, 240],
      [420, 360],
      [300, 170],
      [140, 210],
      [140, 420],
      [250, 560],
      [160, 740],
      [240, 880],
      [430, 870],
      [580, 740],
      [740, 860],
      [840, 790],
    ],
  },
  {
    id: 'kurayami_bridge',
    cupNumber: 1,
    courseNumber: 3,
    name: 'くらやみつりばし',
    icon: '🌉',
    difficulty: '★★★',
    shortDesc: '月夜に浮かぶ空中吊り橋！落ちたら自動復帰',
    theme: 'bridge',
    offroadType: 'abyss',
    bgmId: 'kurayami',
    skyColor: '#090d24',
    fogColor: '#12183b',
    fogNear: 75,
    fogFar: 255,
    hemiSky: '#818cf8',
    hemiGround: '#0f172a',
    hemiIntensity: 1.05,
    dirColor: '#e0e7ff',
    dirIntensity: 1.15,
    minimapColor: '#38bdf8',
    roadWidth: 84,
    curbWidth: 96,
    boostIndices: [28, 126, 228],
    controlPoints: [
      [820, 660],
      [820, 340],
      [760, 160],
      [540, 140],
      [300, 170],
      [160, 300],
      [220, 480],
      [440, 500],
      [540, 620],
      [360, 700],
      [200, 780],
      [320, 880],
      [640, 880],
      [800, 820],
    ],
  }
];

export function getCourseById(id) {
  return COURSES.find((c) => c.id === id) || COURSES[0];
}

export function canvasToWorld(cx, cy) {
  return {
    x: (cx / TEX_SIZE - 0.5) * WORLD_SIZE,
    z: (cy / TEX_SIZE - 0.5) * WORLD_SIZE,
  };
}

export function worldToCanvas(wx, wz) {
  return {
    x: (wx / WORLD_SIZE + 0.5) * TEX_SIZE,
    y: (wz / WORLD_SIZE + 0.5) * TEX_SIZE,
  };
}

// Catmull-Rom曲線で滑らかな閉ループを生成
function buildSmoothLoop(pts, subdivisions = 20) {
  const result = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < subdivisions; s++) {
      const t = s / subdivisions;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (
        (2 * p1[0]) +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
      );
      const y = 0.5 * (
        (2 * p1[1]) +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
      );
      result.push({ x, y });
    }
  }
  return result;
}

function traceTrackPath(ctx, trackPoints) {
  ctx.beginPath();
  ctx.moveTo(trackPoints[0].x, trackPoints[0].y);
  for (let i = 1; i < trackPoints.length; i++) {
    ctx.lineTo(trackPoints[i].x, trackPoints[i].y);
  }
  ctx.closePath();
}

// メモリリーク防止：コース切替時に古い3Dオブジェクトを完全解放
export function disposeObject3D(root) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  root.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        materials.add(m);
        if (m.map) textures.add(m.map);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
}

// 共通：スタートライン＆ダッシュパネル描画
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
    if (course.theme === 'bridge') {
      // 夜のネオン風ダッシュパネル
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

    // 矢印（>>）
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

    // 判定マスク：黄色（boost）
    mCtx.save();
    mCtx.translate(pA.x, pA.y);
    mCtx.rotate(ang);
    mCtx.fillStyle = '#ffff00';
    mCtx.fillRect(-24, -21, 48, 42);
    mCtx.restore();
  }
}

// コースごとの地面テクスチャ＋判定マスク生成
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

  if (course.theme === 'circuit') {
    // 1) ポケットサーキット：SFC風タイル芝生＋赤白縁石＋アスファルト
    const tile = 32;
    for (let y = 0; y < TEX_SIZE; y += tile) {
      for (let x = 0; x < TEX_SIZE; x += tile) {
        const isEven = ((x / tile) + (y / tile)) % 2 === 0;
        tCtx.fillStyle = isEven ? '#49b63f' : '#3da635';
        tCtx.fillRect(x, y, tile, tile);
      }
    }
    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

    const wallMargin = 38;
    mCtx.strokeStyle = '#0000ff';
    mCtx.lineWidth = wallMargin * 2;
    mCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);
    tCtx.strokeStyle = '#d9b372';
    tCtx.lineWidth = wallMargin * 2;
    tCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);

    // 縁石
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#ffffff';
    tCtx.lineWidth = course.curbWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#e53935';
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
    tCtx.strokeStyle = '#6e737b';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#7e848d';
    tCtx.lineWidth = course.roadWidth - 10;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = 'rgba(255,255,255,0.45)';
    tCtx.lineWidth = 3;
    tCtx.setLineDash([18, 22]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = course.roadWidth + 2;
    mCtx.stroke();
  } else if (course.theme === 'forest') {
    // 2) エメラルドフォレスト：深い森の苔＋落ち葉ドット＋温かい森の道
    const tile = 32;
    for (let y = 0; y < TEX_SIZE; y += tile) {
      for (let x = 0; x < TEX_SIZE; x += tile) {
        const isEven = ((x / tile) + (y / tile)) % 2 === 0;
        tCtx.fillStyle = isEven ? '#1f7a3e' : '#196834';
        tCtx.fillRect(x, y, tile, tile);
      }
    }
    // 木漏れ日と小花ドット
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

    // 木の枠＆黄白縁石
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

    // 森の土＆砂利ロード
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
  } else if (course.theme === 'bridge') {
    // 3) くらやみつりばし：橋以外は完全透明（奈落！）＋板張り吊り橋
    tCtx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
    mCtx.fillStyle = '#000000'; // 黒＝奈落（abyss）
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

    // 橋のベース（両端に光るシアンガイドライン）
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#38bdf8';
    tCtx.lineWidth = course.roadWidth + 6;
    tCtx.stroke();

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#3b2416';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();

    // 吊り橋の横木（1枚ずつ板張り描画！）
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
      // 板のつなぎ目ライン
      tCtx.fillStyle = '#26160c';
      tCtx.fillRect(0, -course.roadWidth / 2 + 2, 2.2, course.roadWidth - 4);
      tCtx.restore();
    }

    // 中央のほのかに光る誘導ライン
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    tCtx.lineWidth = 3;
    tCtx.setLineDash([16, 20]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    // 判定マスク：縁（赤＝ギリギリセーフ）＋メイン橋（白＝道路）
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
// 各コースの3D背景・ギミック生成
// ==========================================
function buildStartGate(course, sp0, gateAngle, group) {
  const gateGroup = new THREE.Group();
  const halfSpan = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE) + 1.8;

  if (course.theme === 'bridge') {
    // 夜の鳥居＆光るランタン風ゲート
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
    // 丸太と葉っぱの森ゲート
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
    // ポケットサーキットの紅白ゲート
    const pillarGeo = new THREE.CylinderGeometry(0.9, 1.1, 13, 10);
    const pillarMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const leftP = new THREE.Mesh(pillarGeo, pillarMat);
    leftP.position.set(-halfSpan, 6.5, 0);
    const rightP = new THREE.Mesh(pillarGeo, pillarMat);
    rightP.position.set(halfSpan, 6.5, 0);
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(halfSpan * 2 + 3, 3.2, 1.8),
      new THREE.MeshLambertMaterial({ color: '#dc2626' })
    );
    bar.position.set(0, 12.5, 0);
    gateGroup.add(leftP, rightP, bar);
  }

  gateGroup.position.set(sp0.x, 0, sp0.z);
  gateGroup.rotation.y = gateAngle;
  group.add(gateGroup);
}

function buildCircuitScenery(worldGroup, getSurfaceType) {
  // 外周カラフルブロック壁
  const colors = ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];
  const blockGeo = new THREE.BoxGeometry(5.5, 4.5, 5.5);
  const blockMats = colors.map((c) => new THREE.MeshLambertMaterial({ color: c }));
  const edge = WORLD_SIZE / 2 - 12;
  let ci = 0;
  for (let d = -edge; d <= edge; d += 12) {
    const positions = [
      [d, 2.25, -edge], [d, 2.25, edge],
      [-edge, 2.25, d], [edge, 2.25, d],
    ];
    for (const [bx, by, bz] of positions) {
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
  const crownMat = new THREE.MeshLambertMaterial({ color: '#15803d' });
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

  // 遠くの青い山＆雲
  const mtnGeo = new THREE.ConeGeometry(42, 46, 6);
  const mtnMat = new THREE.MeshLambertMaterial({ color: '#38bdf8' });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const mtn = new THREE.Mesh(mtnGeo, mtnMat);
    mtn.position.set(Math.cos(a) * 230, 20, Math.sin(a) * 230);
    mtn.scale.set(1.2, 0.7 + (i % 3) * 0.35, 1.2);
    worldGroup.add(mtn);
  }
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
    cloud.position.set(Math.cos(a) * 190, 52 + (i % 3) * 10, Math.sin(a) * 190);
    worldGroup.add(cloud);
  }
}

function buildForestScenery(worldGroup, getSurfaceType) {
  // 外周の濃い丸太壁
  const logGeo = new THREE.CylinderGeometry(2.8, 3.2, 7.5, 7);
  const logMat = new THREE.MeshLambertMaterial({ color: '#5c3a21' });
  const edge = WORLD_SIZE / 2 - 11;
  for (let d = -edge; d <= edge; d += 11) {
    const positions = [
      [d, 3.75, -edge], [d, 3.75, edge],
      [-edge, 3.75, d], [edge, 3.75, d],
    ];
    for (const [bx, by, bz] of positions) {
      const m = new THREE.Mesh(logGeo, logMat);
      m.position.set(bx, by, bz);
      worldGroup.add(m);
    }
  }

  // 大森林の2段モミの木＆赤いキノコ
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
        // 可愛い巨大キノコ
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
        // 2段の森の巨木
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 2.25;
        const c1 = new THREE.Mesh(cone1Geo, i % 2 === 0 ? leafDark : leafBright);
        c1.position.y = 6.8;
        const c2 = new THREE.Mesh(cone2Geo, leafBright);
        c2.position.y = 10.6;
        tree.add(trunk, c1, c2);
        const sc = 0.85 + (i % 4) * 0.16;
        tree.scale.setScalar(sc);
        tree.position.set(wx, 0, wz);
        worldGroup.add(tree);
      }
    }
  }

  // 遠くの森の山々
  const mtnGeo = new THREE.ConeGeometry(46, 52, 6);
  const mtnMat = new THREE.MeshLambertMaterial({ color: '#10b981' });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const mtn = new THREE.Mesh(mtnGeo, mtnMat);
    mtn.position.set(Math.cos(a) * 225, 22, Math.sin(a) * 225);
    mtn.scale.set(1.2, 0.8 + (i % 3) * 0.35, 1.2);
    worldGroup.add(mtn);
  }
}

function buildBridgeScenery(worldGroup, course, trackPoints) {
  // 1) 吊り橋の支柱＋光るランタン＋両側ロープ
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

    const useCyan = ((i / step) % 2) === 0;
    const lMat = useCyan ? lanternCyan : lanternGold;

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

  // 支柱同士を繋ぐロープ（両側）
  for (const chain of [leftTops, rightTops]) {
    for (let i = 0; i < chain.length; i++) {
      const a = chain[i];
      const b = chain[(i + 1) % chain.length];
      const dist = a.distanceTo(b);
      if (dist > 0.1 && dist < 45) {
        const ropeGeo = new THREE.BoxGeometry(0.18, 0.18, dist);
        const rope = new THREE.Mesh(ropeGeo, ropeMat);
        rope.position.copy(a).add(b).multiplyScalar(0.5);
        rope.lookAt(b);
        worldGroup.add(rope);
      }
    }
  }

  // 2) はるか下の深い谷底（奈落の雰囲気づくり）
  const abyssPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(700, 700),
    new THREE.MeshBasicMaterial({ color: '#050816' })
  );
  abyssPlane.rotation.x = -Math.PI / 2;
  abyssPlane.position.y = -32;
  worldGroup.add(abyssPlane);

  // 3) 大きな光る満月
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(22, 18, 18),
    new THREE.MeshBasicMaterial({ color: '#fef9c3' })
  );
  moon.position.set(-140, 115, -210);
  worldGroup.add(moon);

  // 4) 満天の星空パーティクル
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
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: '#e0f2fe', size: 2.2, fog: false })
  );
  worldGroup.add(stars);

  // 5) 遠くの暗い渓谷シルエット
  const peakGeo = new THREE.ConeGeometry(48, 85, 5);
  const peakMat = new THREE.MeshLambertMaterial({ color: '#171f42' });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const peak = new THREE.Mesh(peakGeo, peakMat);
    peak.position.set(Math.cos(a) * 235, 8, Math.sin(a) * 235);
    peak.scale.set(1.2, 0.8 + (i % 3) * 0.3, 1.2);
    worldGroup.add(peak);
  }
}

// ==========================================
// コースを丸ごと構築して返すメイン関数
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

    // 境界ピクセルでも誤落下しない安全な優先順位で判定
    if (r > 180 && g > 180 && b < 100) return 'boost';
    if (r > 180 && g > 180 && b > 180) return 'road';
    if (b > 150 && r < 100 && g < 100) return 'wall';
    if (r > 120 && b < 180) return 'curb';
    if (r < 50 && g < 50 && b < 50) return 'abyss';
    return course.offroadType;
  }

  // 3Dコースグループ作成
  const worldGroup = new THREE.Group();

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
    buildCircuitScenery(worldGroup, getSurfaceType);
  } else if (course.theme === 'forest') {
    buildForestScenery(worldGroup, getSurfaceType);
  } else if (course.theme === 'bridge') {
    buildBridgeScenery(worldGroup, course, trackPoints);
  }

  // 最寄りのコース点と向きを求める（ラップ判定＆落下復帰に使用）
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
    getSurfaceType,
    findNearestTrackPoint,
    drawMinimapTrack,
  };
}
