import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js';
import {
  WORLD_SIZE,
  TEX_SIZE,
  getCourseById,
  canvasToWorld,
  worldToCanvas,
  buildSmoothLoop,
  traceTrackPath,
} from './courses_data.js?v=4';
import { generateCourseTextures } from './textures_builder.js?v=4';

// ==========================================
// 1. 共通パーツ（スタートゲート・山・雲）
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
  } else if (course.theme === 'stadium') {
    const steelMat = new THREE.MeshLambertMaterial({ color: '#eab308' });
    const redGlow = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const whiteGlow = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
    const pillarGeo = new THREE.BoxGeometry(2.0, 15, 2.0);
    const leftP = new THREE.Mesh(pillarGeo, steelMat);
    leftP.position.set(-halfSpan, 7.5, 0);
    const rightP = new THREE.Mesh(pillarGeo, steelMat);
    rightP.position.set(halfSpan, 7.5, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 4, 3.6, 2.2), redGlow);
    bar.position.set(0, 13.8, 0);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 2, 1.0, 2.4), whiteGlow);
    strip.position.set(0, 13.8, 0);
    gateGroup.add(leftP, rightP, bar, strip);
  } else if (course.theme === 'lake') {
    const stoneMat = new THREE.MeshLambertMaterial({ color: '#fff1f2' });
    const rubyMat = new THREE.MeshBasicMaterial({ color: '#f43f5e' });
    const pillarGeo = new THREE.CylinderGeometry(1.0, 1.25, 13.5, 8);
    const leftP = new THREE.Mesh(pillarGeo, stoneMat);
    leftP.position.set(-halfSpan, 6.75, 0);
    const rightP = new THREE.Mesh(pillarGeo, stoneMat);
    rightP.position.set(halfSpan, 6.75, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 4, 2.8, 1.8), stoneMat);
    bar.position.set(0, 13.0, 0);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), rubyMat);
    gem.position.set(0, 16.0, 0);
    gateGroup.add(leftP, rightP, bar, gem);
  } else {
    let barColor = '#dc2626';
    if (course.theme === 'circuit2') barColor = '#0284c7';
    if (course.theme === 'circuit3') barColor = '#f97316';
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
    const mtn = new THREE.Mesh(mtnGeo, mtnMat);
    g.add(mtn);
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
// 2. サーキット1 / 2 / 3（高原ジグザグ）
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
      [d, 2.25, -edge], [d, 2.25, edge],
      [-edge, 2.25, d], [edge, 2.25, d],
    ]) {
      const m = new THREE.Mesh(blockGeo, blockMats[ci % blockMats.length]);
      m.position.set(bx, by, bz);
      worldGroup.add(m);
      ci++;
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
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.75;
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.y = 6.5;
      tree.add(trunk, crown);
      tree.position.set(wx, 0, wz);
      worldGroup.add(tree);
    }
  }

  if (variant === 'circuit2') {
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

  if (variant === 'circuit3') {
    addMountains(worldGroup, '#475569', 30, true, true);
  } else {
    addMountains(worldGroup, variant === 'circuit2' ? '#60a5fa' : '#38bdf8');
  }
  addClouds(worldGroup, 54);
}

// ==========================================
// 3. ハッピースタジアム：大型電光掲示板アニメーション（15秒ごとに切替！）
//    ・0〜15秒：赤と黄色の動くスタジアム画面
//    ・15〜30秒：文字＆音ゼロ！アイコンと泡の動きで表現する「サイダー広告」
// ==========================================
function drawFourPointStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
}

function drawLedBorder(ctx, w, h, t, colA, colB) {
  const step = 12;
  const phase = Math.floor(t * 6);
  for (let x = 6; x < w; x += step) {
    const idx = Math.floor(x / step);
    ctx.fillStyle = (idx + phase) % 2 === 0 ? colA : colB;
    ctx.beginPath();
    ctx.arc(x, 5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, h - 5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStadiumRedYellowScreen(ctx, w, h, t) {
  // ベース：鮮やかな黄色
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, w, h);

  // 斜めに流れるオレンジ＆白の光の帯
  ctx.save();
  const offset = (t * 48) % 44;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  for (let x = -60 + offset; x < w + 60; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 18, 0);
    ctx.lineTo(x - 10, h);
    ctx.lineTo(x - 28, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 中央の力強い赤いスタジアム帯（上下にわずかに脈動）
  const bandH = 34 + Math.sin(t * 5.0) * 3.5;
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, (h - bandH) / 2, w, bandH);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, (h - bandH) / 2 - 3, w, 3);
  ctx.fillRect(0, (h + bandH) / 2, w, 3);

  // 中央帯の中を流れる白黒チェッカー・矢印模様（文字なし！）
  const chevronOff = (t * 72) % 36;
  ctx.fillStyle = '#fde047';
  for (let x = -36 + chevronOff; x < w + 36; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, h / 2 - 10);
    ctx.lineTo(x + 12, h / 2);
    ctx.lineTo(x, h / 2 + 10);
    ctx.lineTo(x + 8, h / 2 + 10);
    ctx.lineTo(x + 20, h / 2);
    ctx.lineTo(x + 8, h / 2 - 10);
    ctx.closePath();
    ctx.fill();
  }

  // 四隅にキラキラ星アイコン
  const s1 = 7 + Math.sin(t * 6) * 2.5;
  const s2 = 7 + Math.cos(t * 6) * 2.5;
  drawFourPointStar(ctx, 26, 24, s1, '#ef4444');
  drawFourPointStar(ctx, w - 26, 24, s2, '#ef4444');
  drawFourPointStar(ctx, 26, h - 24, s2, '#ef4444');
  drawFourPointStar(ctx, w - 26, h - 24, s1, '#ef4444');

  drawLedBorder(ctx, w, h, t, '#ffffff', '#ef4444');
}

function drawCiderAdScreen(ctx, w, h, t) {
  // 1) 爽快なサイダーブルーのグラデーション背景
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.52, '#38bdf8');
  grad.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 2) ゆっくり回転する爽やかな白い光線（サンバースト）
  ctx.save();
  ctx.translate(w * 0.5, h * 0.55);
  ctx.rotate(t * 0.35);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  for (let i = 0; i < 10; i++) {
    ctx.rotate((Math.PI * 2) / 10);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-14, -180);
    ctx.lineTo(14, -180);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3) 画面下から勢いよく昇るシュワシュワ炭酸の泡（28個！）
  for (let i = 0; i < 28; i++) {
    const speed = 26 + (i % 5) * 11;
    const bx = ((i * 37) % (w - 16)) + 8 + Math.sin(t * 3 + i) * 5;
    const by = h - (((t * speed + i * 29) % (h + 24)) - 12);
    const br = 2.2 + (i % 4) * 1.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 泡のツヤ点
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx - br * 0.32, by - br * 0.32, Math.max(0.8, br * 0.25), 0, Math.PI * 2);
    ctx.fill();
  }

  // 4) 左側：リズムに乗って揺れる「サイダー瓶」アイコン（文字なし！）
  ctx.save();
  ctx.translate(82, 72 + Math.sin(t * 4.2) * 3.5);
  ctx.rotate(Math.sin(t * 3.0) * 0.11 - 0.08);

  // 瓶のシルエット（爽やかなエメラルドガラス）
  ctx.fillStyle = '#ecfeff';
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-7, -44);
  ctx.lineTo(7, -44);
  ctx.lineTo(8, -26);
  ctx.quadraticCurveTo(18, -18, 18, -4);
  ctx.lineTo(18, 36);
  ctx.quadraticCurveTo(18, 42, 12, 42);
  ctx.lineTo(-12, 42);
  ctx.quadraticCurveTo(-18, 42, -18, 36);
  ctx.lineTo(-18, -4);
  ctx.quadraticCurveTo(-18, -18, -8, -26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 瓶の中の青いサイダー液
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.moveTo(-15, -6 + Math.sin(t * 6) * 2);
  ctx.quadraticCurveTo(0, -10 - Math.sin(t * 6) * 2, 15, -6 + Math.sin(t * 6) * 2);
  ctx.lineTo(15, 36);
  ctx.quadraticCurveTo(15, 39, 11, 39);
  ctx.lineTo(-11, 39);
  ctx.quadraticCurveTo(-15, 39, -15, 36);
  ctx.closePath();
  ctx.fill();

  // 瓶のラベル（文字なし！白帯＋水色波＋星マーク）
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-15, 6, 30, 19);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(-15, 6, 30, 3);
  ctx.fillRect(-15, 22, 30, 3);
  drawFourPointStar(ctx, 0, 15.5, 6.2, '#38bdf8');

  // 王冠キャップ（銀＆水色）
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-8, -48, 16, 6);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(-8, -48, 16, 2.5);

  // 瓶の白い光沢ハイライト
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillRect(-12, -10, 4, 42);
  ctx.restore();

  // 5) 右側：氷＆レモンの輪切り入り「シュワシュワ・サイダーグラス」アイコン！
  ctx.save();
  ctx.translate(174, 76 + Math.cos(t * 4.2) * 3.0);
  ctx.rotate(Math.cos(t * 3.0) * 0.06 + 0.04);

  // グラスの縁に添えた黄色いレモンの輪切り！
  ctx.save();
  ctx.translate(22, -26);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  for (let s = 0; s < 6; s++) {
    const a0 = (s / 6) * Math.PI * 2 + 0.12;
    const a1 = ((s + 1) / 6) * Math.PI * 2 - 0.12;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 10.5, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // グラス本体
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-22, -28);
  ctx.lineTo(22, -28);
  ctx.lineTo(17, 36);
  ctx.lineTo(-17, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // グラス内の冷たいサイダー液
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(-19, -15);
  ctx.lineTo(19, -15);
  ctx.lineTo(15, 33);
  ctx.lineTo(-15, 33);
  ctx.closePath();
  ctx.fill();

  // ぷかぷか浮く半透明の氷キューブ2個！
  const iceBob = Math.sin(t * 5) * 2;
  ctx.save();
  ctx.translate(-6, -4 + iceBob);
  ctx.rotate(-0.22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-7, -7, 14, 14);
  ctx.strokeRect(-7, -7, 14, 14);
  ctx.restore();

  ctx.save();
  ctx.translate(7, 8 - iceBob);
  ctx.rotate(0.28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-6, -6, 12, 12);
  ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();

  // グラスの上から弾ける水しぶき＆泡しぶき！
  for (let b = 0; b < 5; b++) {
    const prog = (t * 2.2 + b * 0.21) % 1;
    const sx = (b - 2) * 8 * (0.5 + prog);
    const sy = -24 - prog * 24;
    const sr = (1 - prog * 0.5) * 4.2;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6) キラキラの爽快スパークル星
  const sp1 = 8 + Math.sin(t * 7) * 3;
  const sp2 = 7 + Math.cos(t * 7) * 2.5;
  drawFourPointStar(ctx, 32, 32, sp1, '#ffffff');
  drawFourPointStar(ctx, 130, 26, sp2, '#fef08a');
  drawFourPointStar(ctx, 226, 38, sp1, '#ffffff');
  drawFourPointStar(ctx, 128, 100, sp2, '#ffffff');

  drawLedBorder(ctx, w, h, t, '#ffffff', '#0284c7');
}

function drawStadiumBillboard(ctx, t) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  // 15秒ごとに 赤黄色スタジアム画面 ⇔ サイダー広告画面 を交互に切替！
  const cycle = t % 30;
  const isCider = cycle >= 15;

  if (isCider) {
    drawCiderAdScreen(ctx, w, h, t);
  } else {
    drawStadiumRedYellowScreen(ctx, w, h, t);
  }

  // 15秒切替の瞬間（前後0.35秒）に白い光のワイプ演出！
  const distToEdge = Math.min(Math.abs(cycle - 15), Math.min(cycle, 30 - cycle));
  if (distToEdge < 0.35) {
    const alpha = (1 - distToEdge / 0.35) * 0.85;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

// ==========================================
// 4. ハッピースタジアム（観客席・動く大型ビジョン・星空・特大ジャンプ台・赤リング！）
// ==========================================
function buildStadiumScenery(worldGroup, course, trackPoints, jumpPads, rings) {
  const edge = WORLD_SIZE / 2 - 11; // 149

  // 1) 内側の赤黄ガードフェンス
  const wallGeo = new THREE.BoxGeometry(10, 4.2, 2.4);
  const wallMatA = new THREE.MeshLambertMaterial({ color: '#ef4444' });
  const wallMatB = new THREE.MeshLambertMaterial({ color: '#facc15' });
  let wc = 0;
  for (let d = -edge; d <= edge; d += 10) {
    for (const [bx, by, bz, ry] of [
      [d, 2.1, -edge, 0], [d, 2.1, edge, 0],
      [-edge, 2.1, d, Math.PI / 2], [edge, 2.1, d, Math.PI / 2],
    ]) {
      const m = new THREE.Mesh(wallGeo, wc % 2 === 0 ? wallMatA : wallMatB);
      m.position.set(bx, by, bz);
      m.rotation.y = ry;
      worldGroup.add(m);
      wc++;
    }
  }

  // 2) 360度を囲む3段スタジアム観客スタンド
  const tierMat = new THREE.MeshLambertMaterial({ color: '#334155' });
  const roofBandMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  const span = WORLD_SIZE + 36;
  for (let t = 0; t < 3; t++) {
    const dist = edge + 10 + t * 11;
    const h = 7 + t * 7;
    const boxNS = new THREE.BoxGeometry(span, h, 10);
    const boxEW = new THREE.BoxGeometry(10, h, span);

    const nStand = new THREE.Mesh(boxNS, tierMat);
    nStand.position.set(0, h / 2, -dist);
    const sStand = new THREE.Mesh(boxNS, tierMat);
    sStand.position.set(0, h / 2, dist);
    const wStand = new THREE.Mesh(boxEW, tierMat);
    wStand.position.set(-dist, h / 2, 0);
    const eStand = new THREE.Mesh(boxEW, tierMat);
    eStand.position.set(dist, h / 2, 0);
    worldGroup.add(nStand, sStand, wStand, eStand);
  }
  const topDist = edge + 34;
  for (const [x, z, sx, sz] of [
    [0, -topDist, span, 2], [0, topDist, span, 2],
    [-topDist, 0, 2, span], [topDist, 0, 2, span],
  ]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(sx, 2.2, sz), roofBandMat);
    band.position.set(x, 24, z);
    worldGroup.add(band);
  }

  // 3) 600人のカラフルな観客（ピョコピョコ飛び跳ねる！）
  const crowdCount = 600;
  const crowdPos = new Float32Array(crowdCount * 3);
  const crowdBaseY = new Float32Array(crowdCount);
  const crowdPhase = new Float32Array(crowdCount);
  const crowdCols = new Float32Array(crowdCount * 3);
  const palette = [
    new THREE.Color('#ff4757'), new THREE.Color('#ffd32a'),
    new THREE.Color('#2ed573'), new THREE.Color('#1e90ff'),
    new THREE.Color('#ff6b81'), new THREE.Color('#ffffff'),
  ];
  for (let i = 0; i < crowdCount; i++) {
    const side = i % 4;
    const tier = Math.floor(i / 4) % 3;
    const dist = edge + 9 + tier * 11 + (Math.random() - 0.5) * 4;
    const along = (Math.random() - 0.5) * (WORLD_SIZE - 8);
    const y = 7.8 + tier * 7.0;

    let x = 0, z = 0;
    if (side === 0) { x = along; z = -dist; }
    else if (side === 1) { x = along; z = dist; }
    else if (side === 2) { x = -dist; z = along; }
    else { x = dist; z = along; }

    crowdPos[i * 3] = x;
    crowdPos[i * 3 + 1] = y;
    crowdPos[i * 3 + 2] = z;
    crowdBaseY[i] = y;
    crowdPhase[i] = Math.random() * Math.PI * 2;

    const col = palette[i % palette.length];
    crowdCols[i * 3] = col.r;
    crowdCols[i * 3 + 1] = col.g;
    crowdCols[i * 3 + 2] = col.b;
  }
  const crowdGeo = new THREE.BufferGeometry();
  crowdGeo.setAttribute('position', new THREE.BufferAttribute(crowdPos, 3));
  crowdGeo.setAttribute('color', new THREE.BufferAttribute(crowdCols, 3));
  const crowdPoints = new THREE.Points(
    crowdGeo,
    new THREE.PointsMaterial({ size: 3.4, vertexColors: true })
  );
  worldGroup.add(crowdPoints);

  // 4) ナイター照明塔（4隅）
  const poleGeo = new THREE.CylinderGeometry(1.4, 2.0, 56, 8);
  const poleMat = new THREE.MeshLambertMaterial({ color: '#cbd5e1' });
  const lightBoxGeo = new THREE.BoxGeometry(18, 7, 3);
  const lightGlowMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', fog: false });
  for (const [cx, cz] of [[-175, -175], [175, -175], [-175, 175], [175, 175]]) {
    const tower = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 28;
    const head = new THREE.Mesh(lightBoxGeo, lightGlowMat);
    head.position.y = 55;
    head.lookAt(0, 0, 0);
    tower.add(pole, head);
    tower.position.set(cx, 0, cz);
    worldGroup.add(tower);
  }

  // 5) 動く大型電光掲示板（南北2台で軽量1枚のCanvasTextureを共有！）
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 256;
  boardCanvas.height = 128;
  const boardCtx = boardCanvas.getContext('2d');
  drawStadiumBillboard(boardCtx, 0);

  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  const boardFrameMat = new THREE.MeshLambertMaterial({ color: '#0f172a' });
  const boardScreenMat = new THREE.MeshBasicMaterial({ map: boardTex, fog: false });

  for (const [bz, rotY] of [[-188, 0], [188, Math.PI]]) {
    const board = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(76, 28, 4), boardFrameMat);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(68, 22), boardScreenMat);
    screen.position.z = 2.18;
    board.add(frame, screen);
    board.position.set(0, 38, bz);
    board.rotation.y = rotY;
    worldGroup.add(board);
  }

  // 6) スタジアムの夜空いっぱいに輝く満天の星空（480個・3色！）
  const starCount = 480;
  const starPos = new Float32Array(starCount * 3);
  const starCols = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#fef08a'),
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = Math.abs((Math.sin(i * 19.73) * 43758.5453) % 1) * Math.PI * 2;
    const phi = 0.14 * Math.PI + Math.abs((Math.sin(i * 61.37) * 43758.5453) % 1) * 0.35 * Math.PI;
    const r = 270 + (i % 5) * 8;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r + 18;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;

    const sc = starPalette[i % starPalette.length];
    starCols[i * 3] = sc.r;
    starCols[i * 3 + 1] = sc.g;
    starCols[i * 3 + 2] = sc.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
  const starPoints = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ size: 2.8, vertexColors: true, fog: false })
  );
  worldGroup.add(starPoints);

  // 7) 舞い散るカラフル紙吹雪パーティクル
  const confCount = 220;
  const confPos = new Float32Array(confCount * 3);
  const confCols = new Float32Array(confCount * 3);
  for (let i = 0; i < confCount; i++) {
    confPos[i * 3] = (Math.random() - 0.5) * WORLD_SIZE;
    confPos[i * 3 + 1] = 8 + Math.random() * 50;
    confPos[i * 3 + 2] = (Math.random() - 0.5) * WORLD_SIZE;
    const col = palette[i % palette.length];
    confCols[i * 3] = col.r;
    confCols[i * 3 + 1] = col.g;
    confCols[i * 3 + 2] = col.b;
  }
  const confGeo = new THREE.BufferGeometry();
  confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3));
  confGeo.setAttribute('color', new THREE.BufferAttribute(confCols, 3));
  const confettiPoints = new THREE.Points(
    confGeo,
    new THREE.PointsMaterial({ size: 2.0, vertexColors: true })
  );
  worldGroup.add(confettiPoints);

  // 8) 終盤の特大3Dジャンプ台
  const n = trackPoints.length;
  if (course.jumpPadSpecs) {
    for (const spec of course.jumpPadSpecs) {
      const idx = spec.index % n;
      const pA = canvasToWorld(trackPoints[idx].x, trackPoints[idx].y);
      const pB = canvasToWorld(trackPoints[(idx + 1) % n].x, trackPoints[(idx + 1) % n].y);
      const padAngle = Math.atan2(-(pB.x - pA.x), -(pB.z - pA.z));

      const rampGroup = new THREE.Group();
      const slope = new THREE.Mesh(
        new THREE.BoxGeometry(22, 0.8, 14),
        new THREE.MeshLambertMaterial({ color: '#f97316' })
      );
      slope.rotation.x = 0.26;
      slope.position.set(0, 1.65, 0);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(8, 0.9, 13.4),
        new THREE.MeshBasicMaterial({ color: '#fef08a' })
      );
      stripe.rotation.x = 0.26;
      stripe.position.set(0, 1.72, 0);

      const sideMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      const sideGeo = new THREE.BoxGeometry(1.1, 3.8, 1.1);
      const lp = new THREE.Mesh(sideGeo, sideMat);
      lp.position.set(-11.2, 2.2, -6.2);
      const rp = new THREE.Mesh(sideGeo, sideMat);
      rp.position.set(11.2, 2.2, -6.2);

      rampGroup.add(slope, stripe, lp, rp);
      rampGroup.position.set(pA.x, 0, pA.z);
      rampGroup.rotation.y = padAngle;
      worldGroup.add(rampGroup);

      jumpPads.push({
        x: pA.x,
        z: pA.z,
        angle: padAngle,
        halfWidth: 11.5,
        halfLen: 7.5,
        launchVy: spec.launchVy || 25.5,
        boostSpeed: spec.boostSpeed || 75,
        boostDuration: spec.boostDuration || 1.5,
      });
    }
  }

  // 9) 空中の巨大な赤い光るリング
  if (course.ringSpecs) {
    for (const spec of course.ringSpecs) {
      const idx = spec.index % n;
      const pA = canvasToWorld(trackPoints[idx].x, trackPoints[idx].y);
      const pB = canvasToWorld(trackPoints[(idx + 1) % n].x, trackPoints[(idx + 1) % n].y);
      const ringAngle = Math.atan2(-(pB.x - pA.x), -(pB.z - pA.z));

      const ringGroup = new THREE.Group();
      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(spec.radius, 0.95, 12, 34),
        new THREE.MeshBasicMaterial({ color: '#ff1e42' })
      );
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(spec.radius - 0.85, 0.42, 10, 28),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      const flareGeo = new THREE.OctahedronGeometry(0.95, 0);
      const flareMat = new THREE.MeshBasicMaterial({ color: '#fb923c' });
      const flareGroup = new THREE.Group();
      for (let f = 0; f < 8; f++) {
        const fa = (f / 8) * Math.PI * 2;
        const fl = new THREE.Mesh(flareGeo, flareMat);
        fl.position.set(Math.cos(fa) * (spec.radius + 1.15), Math.sin(fa) * (spec.radius + 1.15), 0);
        flareGroup.add(fl);
      }

      ringGroup.add(outerRing, innerRing, flareGroup);
      ringGroup.position.set(pA.x, spec.height, pA.z);
      ringGroup.rotation.y = ringAngle;
      worldGroup.add(ringGroup);

      rings.push({
        x: pA.x,
        z: pA.z,
        y: spec.height,
        radius: spec.radius,
        angle: ringAngle,
        mesh: ringGroup,
        flareGroup,
        pulseTimer: 0,
        cooldown: 0,
      });
    }
  }

  return {
    crowdPoints,
    crowdBaseY,
    crowdPhase,
    confettiPoints,
    starPoints,
    boardCtx,
    boardTex,
    boardRefreshAccum: 0,
  };
}

// ==========================================
// 5. ルビーレイク（雄大な連山を背景にした宝石の湖！）
// ==========================================
function buildLakeScenery(worldGroup, getSurfaceType, spinners) {
  const rockGeo = new THREE.DodecahedronGeometry(5.2, 0);
  const rockMat = new THREE.MeshLambertMaterial({ color: '#4c0519' });
  const edge = WORLD_SIZE / 2 - 11;
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, bz] of [[d, -edge], [d, edge], [-edge, d], [edge, d]]) {
      const m = new THREE.Mesh(rockGeo, rockMat);
      m.position.set(bx, 3.2, bz);
      m.scale.set(1.1, 1.35, 1.1);
      worldGroup.add(m);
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
        const gem = new THREE.Mesh(rubyGeo, rubyMat);
        gem.scale.set(0.85, 1.45, 0.85);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.25, 6, 16), rubyCoreMat);
        ring.rotation.x = Math.PI / 2;
        gemGroup.add(gem, ring);
        gemGroup.position.set(wx, 6.2, wz);
        worldGroup.add(gemGroup);
        spinners.push({ mesh: gemGroup, axis: 'y', speed: 1.2 });
      } else if (i % 3 === 1) {
        const boat = new THREE.Group();
        const hull = new THREE.Mesh(hullGeo, hullMat);
        hull.position.y = 0.5;
        const sail = new THREE.Mesh(sailGeo, sailMat);
        sail.position.set(0, 3.8, 0);
        boat.add(hull, sail);
        boat.position.set(wx, 0, wz);
        boat.rotation.y = i * 0.9;
        worldGroup.add(boat);
      } else {
        const rock = new THREE.Mesh(rockGeo, rockMat);
        rock.position.set(wx, 1.5, wz);
        rock.scale.set(1.2, 0.7, 1.2);
        worldGroup.add(rock);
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

// ==========================================
// 6. 既存の森・草原・雪原・吊り橋ビルダー
// ==========================================
function buildForestScenery(worldGroup, getSurfaceType) {
  const logGeo = new THREE.CylinderGeometry(2.8, 3.2, 7.5, 7);
  const logMat = new THREE.MeshLambertMaterial({ color: '#5c3a21' });
  const edge = WORLD_SIZE / 2 - 11;
  for (let d = -edge; d <= edge; d += 11) {
    for (const [bx, by, bz] of [
      [d, 3.75, -edge], [d, 3.75, edge], [-edge, 3.75, d], [edge, 3.75, d],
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
  const postGeo = new THREE.BoxGeometry(1.2, 4.0, 1.2);
  const railGeoX = new THREE.BoxGeometry(12, 0.65, 0.5);
  const railGeoZ = new THREE.BoxGeometry(0.5, 0.65, 12);
  const fenceMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
  const edge = WORLD_SIZE / 2 - 11;
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, bz, isZ] of [
      [d, -edge, false], [d, edge, false], [-edge, d, true], [edge, d, true],
    ]) {
      const p = new THREE.Mesh(postGeo, fenceMat);
      p.position.set(bx, 2.0, bz);
      worldGroup.add(p);
      const r = new THREE.Mesh(isZ ? railGeoZ : railGeoX, fenceMat);
      r.position.set(bx, 2.8, bz);
      worldGroup.add(r);
    }
  }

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

  const bottomBall = new THREE.Mesh(new THREE.SphereGeometry(1.55, 12, 10), snowMat);
  bottomBall.position.y = 1.4;
  const topBall = new THREE.Mesh(new THREE.SphereGeometry(1.08, 12, 10), snowMat);
  topBall.position.y = 3.55;
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.45, 10), scarfMat);
  scarf.position.y = 2.65;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.05, 10), hatMat);
  hat.position.set(0, 4.9, 0);
  hat.rotation.z = 0.12;
  const eyeGeo = new THREE.SphereGeometry(0.15, 6, 6);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat);
  eyeL.position.set(-0.36, 3.8, 0.96);
  const eyeR = new THREE.Mesh(eyeGeo, darkMat);
  eyeR.position.set(0.36, 3.8, 0.96);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 7), noseMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 3.55, 1.32);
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
      m.position.set(bx, by, bz);
      worldGroup.add(m);
      ci++;
    }
  }

  const scarfPalette = ['#ef4444', '#22c55e', '#f59e0b', '#ec4899', '#3b82f6'];
  let smCount = 0;
  const tryAddSnowman = (wx, wz, scale, faceAngle) => {
    for (const o of obstacles) {
      if (Math.hypot(o.x - wx, o.z - wz) < 8.5) return;
    }
    const mesh = createSnowmanMesh(scale, scarfPalette[smCount % scarfPalette.length]);
    mesh.position.set(wx, 0, wz);
    mesh.rotation.y = faceAngle;
    worldGroup.add(mesh);
    obstacles.push({ x: wx, z: wz, radius: 1.72 * scale, mesh, hitTimer: 0, type: 'snowman' });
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
// 7. コースを丸ごと構築して返すメイン関数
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

    // ハッピースタジアム：観客応援・紙吹雪・星空回転・動く大型電光掲示板（20fps軽量更新！）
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

      if (stadiumFx.starPoints) {
        stadiumFx.starPoints.rotation.y += dt * 0.006;
      }

      stadiumFx.boardRefreshAccum += dt;
      if (stadiumFx.boardRefreshAccum >= 0.05) {
        stadiumFx.boardRefreshAccum = 0;
        drawStadiumBillboard(stadiumFx.boardCtx, sceneryClock);
        stadiumFx.boardTex.needsUpdate = true;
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
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 44, 0, Math.PI * 2);
        ctx.fill();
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
