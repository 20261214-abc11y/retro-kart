import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js';
import { WORLD_SIZE, TEX_SIZE, canvasToWorld } from './courses_data.js?v=6';

// ==========================================
// 1. ハッピースタジアム：15秒切替・動く大型電光掲示板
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
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  const offset = (t * 48) % 44;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  for (let x = -60 + offset; x < w + 60; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 18, 0);
    ctx.lineTo(x - 10, h); ctx.lineTo(x - 28, h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  const bandH = 34 + Math.sin(t * 5.0) * 3.5;
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, (h - bandH) / 2, w, bandH);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, (h - bandH) / 2 - 3, w, 3);
  ctx.fillRect(0, (h + bandH) / 2, w, 3);

  const chevronOff = (t * 72) % 36;
  ctx.fillStyle = '#fde047';
  for (let x = -36 + chevronOff; x < w + 36; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, h / 2 - 10); ctx.lineTo(x + 12, h / 2); ctx.lineTo(x, h / 2 + 10);
    ctx.lineTo(x + 8, h / 2 + 10); ctx.lineTo(x + 20, h / 2); ctx.lineTo(x + 8, h / 2 - 10);
    ctx.closePath(); ctx.fill();
  }

  const s1 = 7 + Math.sin(t * 6) * 2.5;
  const s2 = 7 + Math.cos(t * 6) * 2.5;
  drawFourPointStar(ctx, 26, 24, s1, '#ef4444');
  drawFourPointStar(ctx, w - 26, 24, s2, '#ef4444');
  drawFourPointStar(ctx, 26, h - 24, s2, '#ef4444');
  drawFourPointStar(ctx, w - 26, h - 24, s1, '#ef4444');
  drawLedBorder(ctx, w, h, t, '#ffffff', '#ef4444');
}

function drawCiderAdScreen(ctx, w, h, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.52, '#38bdf8');
  grad.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.55);
  ctx.rotate(t * 0.35);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  for (let i = 0; i < 10; i++) {
    ctx.rotate((Math.PI * 2) / 10);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-14, -180); ctx.lineTo(14, -180);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  for (let i = 0; i < 28; i++) {
    const speed = 26 + (i % 5) * 11;
    const bx = ((i * 37) % (w - 16)) + 8 + Math.sin(t * 3 + i) * 5;
    const by = h - (((t * speed + i * 29) % (h + 24)) - 12);
    const br = 2.2 + (i % 4) * 1.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(bx - br * 0.32, by - br * 0.32, Math.max(0.8, br * 0.25), 0, Math.PI * 2); ctx.fill();
  }

  // 左：サイダー瓶
  ctx.save();
  ctx.translate(82, 72 + Math.sin(t * 4.2) * 3.5);
  ctx.rotate(Math.sin(t * 3.0) * 0.11 - 0.08);
  ctx.fillStyle = '#ecfeff';
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-7, -44); ctx.lineTo(7, -44); ctx.lineTo(8, -26);
  ctx.quadraticCurveTo(18, -18, 18, -4); ctx.lineTo(18, 36);
  ctx.quadraticCurveTo(18, 42, 12, 42); ctx.lineTo(-12, 42);
  ctx.quadraticCurveTo(-18, 42, -18, 36); ctx.lineTo(-18, -4);
  ctx.quadraticCurveTo(-18, -18, -8, -26);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.moveTo(-15, -6 + Math.sin(t * 6) * 2);
  ctx.quadraticCurveTo(0, -10 - Math.sin(t * 6) * 2, 15, -6 + Math.sin(t * 6) * 2);
  ctx.lineTo(15, 36); ctx.quadraticCurveTo(15, 39, 11, 39);
  ctx.lineTo(-11, 39); ctx.quadraticCurveTo(-15, 39, -15, 36);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#ffffff'; ctx.fillRect(-15, 6, 30, 19);
  ctx.fillStyle = '#0284c7'; ctx.fillRect(-15, 6, 30, 3); ctx.fillRect(-15, 22, 30, 3);
  drawFourPointStar(ctx, 0, 15.5, 6.2, '#38bdf8');
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-8, -48, 16, 6);
  ctx.fillStyle = '#0284c7'; ctx.fillRect(-8, -48, 16, 2.5);
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillRect(-12, -10, 4, 42);
  ctx.restore();

  // 右：氷＆レモンのサイダーグラス
  ctx.save();
  ctx.translate(174, 76 + Math.cos(t * 4.2) * 3.0);
  ctx.rotate(Math.cos(t * 3.0) * 0.06 + 0.04);

  ctx.save();
  ctx.translate(22, -26);
  ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(0, 0, 12.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fde047';
  for (let s = 0; s < 6; s++) {
    const a0 = (s / 6) * Math.PI * 2 + 0.12;
    const a1 = ((s + 1) / 6) * Math.PI * 2 - 0.12;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 10.5, a0, a1); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-22, -28); ctx.lineTo(22, -28); ctx.lineTo(17, 36); ctx.lineTo(-17, 36);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(-19, -15); ctx.lineTo(19, -15); ctx.lineTo(15, 33); ctx.lineTo(-15, 33);
  ctx.closePath(); ctx.fill();

  const iceBob = Math.sin(t * 5) * 2;
  ctx.save(); ctx.translate(-6, -4 + iceBob); ctx.rotate(-0.22);
  ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.5;
  ctx.fillRect(-7, -7, 14, 14); ctx.strokeRect(-7, -7, 14, 14); ctx.restore();

  ctx.save(); ctx.translate(7, 8 - iceBob); ctx.rotate(0.28);
  ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.5;
  ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12); ctx.restore();

  for (let b = 0; b < 5; b++) {
    const prog = (t * 2.2 + b * 0.21) % 1;
    const sx = (b - 2) * 8 * (0.5 + prog);
    const sy = -24 - prog * 24;
    const sr = (1 - prog * 0.5) * 4.2;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  const sp1 = 8 + Math.sin(t * 7) * 3;
  const sp2 = 7 + Math.cos(t * 7) * 2.5;
  drawFourPointStar(ctx, 32, 32, sp1, '#ffffff');
  drawFourPointStar(ctx, 130, 26, sp2, '#fef08a');
  drawFourPointStar(ctx, 226, 38, sp1, '#ffffff');
  drawFourPointStar(ctx, 128, 100, sp2, '#ffffff');
  drawLedBorder(ctx, w, h, t, '#ffffff', '#0284c7');
}

export function drawStadiumBillboard(ctx, t) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const cycle = t % 30;
  if (cycle >= 15) drawCiderAdScreen(ctx, w, h, t);
  else drawStadiumRedYellowScreen(ctx, w, h, t);

  const distToEdge = Math.min(Math.abs(cycle - 15), Math.min(cycle, 30 - cycle));
  if (distToEdge < 0.35) {
    const alpha = (1 - distToEdge / 0.35) * 0.85;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

// 共通：満天の星空生成
function createStarfield(count = 480, minPhi = 0.14) {
  const starPos = new Float32Array(count * 3);
  const starCols = new Float32Array(count * 3);
  const pal = [new THREE.Color('#ffffff'), new THREE.Color('#bae6fd'), new THREE.Color('#fef08a')];
  for (let i = 0; i < count; i++) {
    const theta = Math.abs((Math.sin(i * 19.73) * 43758.5453) % 1) * Math.PI * 2;
    const phi = minPhi * Math.PI + Math.abs((Math.sin(i * 61.37) * 43758.5453) % 1) * (0.49 - minPhi) * Math.PI;
    const r = 270 + (i % 5) * 8;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r + 18;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    const sc = pal[i % pal.length];
    starCols[i * 3] = sc.r;
    starCols[i * 3 + 1] = sc.g;
    starCols[i * 3 + 2] = sc.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.8, vertexColors: true, fog: false }));
}

// ==========================================
// 2. ハッピースタジアム3D風景ビルダー
// ==========================================
export function buildStadiumScenery(worldGroup, course, trackPoints, jumpPads, rings) {
  const edge = WORLD_SIZE / 2 - 11;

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
      m.position.set(bx, by, bz); m.rotation.y = ry; worldGroup.add(m); wc++;
    }
  }

  const tierMat = new THREE.MeshLambertMaterial({ color: '#334155' });
  const roofBandMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  const span = WORLD_SIZE + 36;
  for (let t = 0; t < 3; t++) {
    const dist = edge + 10 + t * 11;
    const h = 7 + t * 7;
    const boxNS = new THREE.BoxGeometry(span, h, 10);
    const boxEW = new THREE.BoxGeometry(10, h, span);
    const nS = new THREE.Mesh(boxNS, tierMat); nS.position.set(0, h / 2, -dist);
    const sS = new THREE.Mesh(boxNS, tierMat); sS.position.set(0, h / 2, dist);
    const wS = new THREE.Mesh(boxEW, tierMat); wS.position.set(-dist, h / 2, 0);
    const eS = new THREE.Mesh(boxEW, tierMat); eS.position.set(dist, h / 2, 0);
    worldGroup.add(nS, sS, wS, eS);
  }
  const topDist = edge + 34;
  for (const [x, z, sx, sz] of [
    [0, -topDist, span, 2], [0, topDist, span, 2], [-topDist, 0, 2, span], [topDist, 0, 2, span],
  ]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(sx, 2.2, sz), roofBandMat);
    band.position.set(x, 24, z); worldGroup.add(band);
  }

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
    crowdPos[i * 3] = x; crowdPos[i * 3 + 1] = y; crowdPos[i * 3 + 2] = z;
    crowdBaseY[i] = y; crowdPhase[i] = Math.random() * Math.PI * 2;
    const col = palette[i % palette.length];
    crowdCols[i * 3] = col.r; crowdCols[i * 3 + 1] = col.g; crowdCols[i * 3 + 2] = col.b;
  }
  const crowdGeo = new THREE.BufferGeometry();
  crowdGeo.setAttribute('position', new THREE.BufferAttribute(crowdPos, 3));
  crowdGeo.setAttribute('color', new THREE.BufferAttribute(crowdCols, 3));
  const crowdPoints = new THREE.Points(crowdGeo, new THREE.PointsMaterial({ size: 3.4, vertexColors: true }));
  worldGroup.add(crowdPoints);

  const poleGeo = new THREE.CylinderGeometry(1.4, 2.0, 56, 8);
  const poleMat = new THREE.MeshLambertMaterial({ color: '#cbd5e1' });
  const lightBoxGeo = new THREE.BoxGeometry(18, 7, 3);
  const lightGlowMat = new THREE.MeshBasicMaterial({ color: '#fef9c3', fog: false });
  for (const [cx, cz] of [[-175, -175], [175, -175], [-175, 175], [175, 175]]) {
    const tower = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, poleMat); pole.position.y = 28;
    const head = new THREE.Mesh(lightBoxGeo, lightGlowMat); head.position.y = 55; head.lookAt(0, 0, 0);
    tower.add(pole, head); tower.position.set(cx, 0, cz); worldGroup.add(tower);
  }

  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 256; boardCanvas.height = 128;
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
    board.add(frame, screen); board.position.set(0, 38, bz); board.rotation.y = rotY;
    worldGroup.add(board);
  }

  const starPoints = createStarfield(480, 0.14);
  worldGroup.add(starPoints);

  const confCount = 220;
  const confPos = new Float32Array(confCount * 3);
  const confCols = new Float32Array(confCount * 3);
  for (let i = 0; i < confCount; i++) {
    confPos[i * 3] = (Math.random() - 0.5) * WORLD_SIZE;
    confPos[i * 3 + 1] = 8 + Math.random() * 50;
    confPos[i * 3 + 2] = (Math.random() - 0.5) * WORLD_SIZE;
    const col = palette[i % palette.length];
    confCols[i * 3] = col.r; confCols[i * 3 + 1] = col.g; confCols[i * 3 + 2] = col.b;
  }
  const confGeo = new THREE.BufferGeometry();
  confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3));
  confGeo.setAttribute('color', new THREE.BufferAttribute(confCols, 3));
  const confettiPoints = new THREE.Points(confGeo, new THREE.PointsMaterial({ size: 2.0, vertexColors: true }));
  worldGroup.add(confettiPoints);

  const n = trackPoints.length;
  if (course.jumpPadSpecs) {
    for (const spec of course.jumpPadSpecs) {
      const idx = spec.index % n;
      const pA = canvasToWorld(trackPoints[idx].x, trackPoints[idx].y);
      const pB = canvasToWorld(trackPoints[(idx + 1) % n].x, trackPoints[(idx + 1) % n].y);
      const padAngle = Math.atan2(-(pB.x - pA.x), -(pB.z - pA.z));

      const rampGroup = new THREE.Group();
      const slope = new THREE.Mesh(new THREE.BoxGeometry(22, 0.8, 14), new THREE.MeshLambertMaterial({ color: '#f97316' }));
      slope.rotation.x = 0.26; slope.position.set(0, 1.65, 0);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(8, 0.9, 13.4), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
      stripe.rotation.x = 0.26; stripe.position.set(0, 1.72, 0);
      const sideMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      const sideGeo = new THREE.BoxGeometry(1.1, 3.8, 1.1);
      const lp = new THREE.Mesh(sideGeo, sideMat); lp.position.set(-11.2, 2.2, -6.2);
      const rp = new THREE.Mesh(sideGeo, sideMat); rp.position.set(11.2, 2.2, -6.2);
      rampGroup.add(slope, stripe, lp, rp);
      rampGroup.position.set(pA.x, 0, pA.z); rampGroup.rotation.y = padAngle;
      worldGroup.add(rampGroup);

      jumpPads.push({
        x: pA.x, z: pA.z, angle: padAngle, halfWidth: 11.5, halfLen: 7.5,
        launchVy: spec.launchVy || 25.5, boostSpeed: spec.boostSpeed || 75, boostDuration: spec.boostDuration || 1.5,
      });
    }
  }

  if (course.ringSpecs) {
    for (const spec of course.ringSpecs) {
      const idx = spec.index % n;
      const pA = canvasToWorld(trackPoints[idx].x, trackPoints[idx].y);
      const pB = canvasToWorld(trackPoints[(idx + 1) % n].x, trackPoints[(idx + 1) % n].y);
      const ringAngle = Math.atan2(-(pB.x - pA.x), -(pB.z - pA.z));

      const ringGroup = new THREE.Group();
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(spec.radius, 0.95, 12, 34), new THREE.MeshBasicMaterial({ color: '#ff1e42' }));
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(spec.radius - 0.85, 0.42, 10, 28), new THREE.MeshBasicMaterial({ color: '#fde047' }));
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
      ringGroup.position.set(pA.x, spec.height, pA.z); ringGroup.rotation.y = ringAngle;
      worldGroup.add(ringGroup);

      rings.push({
        x: pA.x, z: pA.z, y: spec.height, radius: spec.radius, angle: ringAngle,
        mesh: ringGroup, flareGroup, pulseTimer: 0, cooldown: 0,
      });
    }
  }

  return { crowdPoints, crowdBaseY, crowdPhase, confettiPoints, starPoints, boardCtx, boardTex, boardRefreshAccum: 0 };
}

// ==========================================
// 3. サファイアハイウェイ：青黒いLED矢印電光看板の描画（動く青い矢印！）
// ==========================================
export function drawArrowBoardCanvas(ctx, t, dir = 'left') {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  // 周囲は真っ黒〜濃紺黒のLEDパネル
  ctx.fillStyle = '#040814';
  ctx.fillRect(0, 0, w, h);

  // うっすら見える暗いLEDマトリクス格子
  ctx.fillStyle = '#0b152a';
  for (let y = 6; y < h; y += 8) {
    for (let x = 6; x < w; x += 8) {
      ctx.fillRect(x, y, 3, 3);
    }
  }

  // 外枠の濃い青いネオンフレーム
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // 3連の青い光るLED矢印（流れるように順番に強く発光！）
  const activeStep = Math.floor(t * 5.2) % 4; // 0, 1, 2, 3
  const xs = dir === 'left' ? [146, 96, 46] : [46, 96, 146];
  const sign = dir === 'left' ? -1 : 1;

  for (let i = 0; i < 3; i++) {
    const isLit = (activeStep === i) || (activeStep === 3);
    const cx = xs[i];
    const cy = h / 2;

    // 矢印の光彩（外側ブルー → 中心シアン白）
    ctx.save();
    ctx.fillStyle = isLit ? '#0ea5e9' : '#0c2754';
    ctx.beginPath();
    ctx.moveTo(cx + sign * 18, cy);
    ctx.lineTo(cx - sign * 8, cy - 28);
    ctx.lineTo(cx - sign * 22, cy - 28);
    ctx.lineTo(cx + sign * 4, cy);
    ctx.lineTo(cx - sign * 22, cy + 28);
    ctx.lineTo(cx - sign * 8, cy + 28);
    ctx.closePath();
    ctx.fill();

    if (isLit) {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(cx + sign * 13, cy);
      ctx.lineTo(cx - sign * 9, cy - 22);
      ctx.lineTo(cx - sign * 16, cy - 22);
      ctx.lineTo(cx + sign * 6, cy);
      ctx.lineTo(cx - sign * 16, cy + 22);
      ctx.lineTo(cx - sign * 9, cy + 22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 四隅の青いLED点滅ランプ
  const cornerOn = Math.floor(t * 4) % 2 === 0;
  ctx.fillStyle = cornerOn ? '#38bdf8' : '#172554';
  for (const [bx, by] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ==========================================
// 4. サファイアハイウェイ3D風景＆全オブジェクト当たり判定！
// ==========================================
function createSkyscraperTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 246; y += 16) {
    for (let x = 10; x < 118; x += 18) {
      const lit = ((x * 7 + y * 13) % 5) !== 0;
      ctx.fillStyle = lit ? (((x + y) % 3 === 0) ? '#93c5fd' : '#e0f2fe') : '#1e293b';
      ctx.fillRect(x, y, 12, 10);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildHighwayScenery(worldGroup, course, trackPoints, getSurfaceType, obstacles) {
  const edge = WORLD_SIZE / 2 - 11;

  // 1) 外周の遮音壁
  const wallGeo = new THREE.BoxGeometry(12, 5.2, 2.2);
  const wallMat = new THREE.MeshLambertMaterial({ color: '#475569' });
  const stripeGeo = new THREE.BoxGeometry(12, 0.9, 2.4);
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#3b82f6' });
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, bz, ry] of [
      [d, -edge, 0], [d, edge, 0], [-edge, d, Math.PI / 2], [edge, d, Math.PI / 2],
    ]) {
      const w = new THREE.Mesh(wallGeo, wallMat); w.position.set(bx, 2.6, bz); w.rotation.y = ry;
      const st = new THREE.Mesh(stripeGeo, stripeMat); st.position.set(bx, 4.4, bz); st.rotation.y = ry;
      worldGroup.add(w, st);
    }
  }

  // 2) 高速道路沿いの街灯（すべて当たり判定つき！）
  const n = trackPoints.length;
  const halfRoadW = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE) + 2.6;
  const poleGeo = new THREE.CylinderGeometry(0.26, 0.34, 10.5, 6);
  const poleMat = new THREE.MeshLambertMaterial({ color: '#cbd5e1' });
  const armGeo = new THREE.BoxGeometry(2.6, 0.28, 0.28);
  const lampGeo = new THREE.BoxGeometry(1.4, 0.4, 0.8);
  const lampMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });

  for (let i = 10; i < n - 8; i += 16) {
    const p0 = canvasToWorld(trackPoints[i].x, trackPoints[i].y);
    const p1 = canvasToWorld(trackPoints[(i + 1) % n].x, trackPoints[(i + 1) % n].y);
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len;
    const rz = dx / len;
    const ang = Math.atan2(-dx, -dz);

    for (const side of [-1, 1]) {
      const lx = p0.x + rx * halfRoadW * side;
      const lz = p0.z + rz * halfRoadW * side;
      if (getSurfaceType(lx, lz) !== 'grass') continue;

      const lamp = new THREE.Group();
      const p = new THREE.Mesh(poleGeo, poleMat); p.position.y = 5.25;
      const a = new THREE.Mesh(armGeo, poleMat); a.position.set(-side * 1.2, 10.2, 0);
      const head = new THREE.Mesh(lampGeo, lampMat); head.position.set(-side * 2.1, 9.95, 0);
      lamp.add(p, a, head);
      lamp.position.set(lx, 0, lz);
      lamp.rotation.y = ang;
      worldGroup.add(lamp);

      obstacles.push({
        shape: 'circle',
        x: lx,
        z: lz,
        radius: 0.9,
        mesh: lamp,
        hitTimer: 0,
        type: 'metal',
      });
    }
  }

  // 3) サファイアブルーの高速案内アーチ看板（左右の鉄骨柱6本すべて当たり判定つき！）
  const gantryMat = new THREE.MeshLambertMaterial({ color: '#94a3b8' });
  const signBlueMat = new THREE.MeshLambertMaterial({ color: '#1d4ed8' });
  const signAccentMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });
  const span = halfRoadW + 1.5;

  for (const idx of [34, 146, 224]) {
    const p0 = canvasToWorld(trackPoints[idx % n].x, trackPoints[idx % n].y);
    const p1 = canvasToWorld(trackPoints[(idx + 1) % n].x, trackPoints[(idx + 1) % n].y);
    const gAng = Math.atan2(-(p1.x - p0.x), -(p1.z - p0.z));
    const arch = new THREE.Group();
    const lp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 14.5, 1.3), gantryMat); lp.position.set(-span, 7.25, 0);
    const rp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 14.5, 1.3), gantryMat); rp.position.set(span, 7.25, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 2, 1.0, 1.0), gantryMat); beam.position.set(0, 13.8, 0);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(span * 1.35, 4.4, 1.3), signBlueMat); sign.position.set(0, 13.6, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(span * 1.15, 0.7, 1.45), signAccentMat); bar.position.set(0, 12.6, 0);
    arch.add(lp, rp, beam, sign, bar);
    arch.position.set(p0.x, 0, p0.z);
    arch.rotation.y = gAng;
    worldGroup.add(arch);

    // 回転後の左右柱の正確なワールド座標を計算して当たり判定登録！
    const cosA = Math.cos(gAng);
    const sinA = Math.sin(gAng);
    obstacles.push({
      shape: 'circle',
      x: p0.x - span * cosA,
      z: p0.z + span * sinA,
      radius: 1.35,
      mesh: null,
      hitTimer: 0,
      type: 'metal',
    });
    obstacles.push({
      shape: 'circle',
      x: p0.x + span * cosA,
      z: p0.z - span * sinA,
      radius: 1.35,
      mesh: null,
      hitTimer: 0,
      type: 'metal',
    });
  }

  // 4) コース内の「青黒いLED矢印電光看板」×2基（動く青い矢印＆2連コライダー当たり判定！）
  const arrowBoards = [];
  if (course.arrowBoardSpecs) {
    const darkMetalMat = new THREE.MeshLambertMaterial({ color: '#090d16' });
    const standMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
    const baseMat = new THREE.MeshLambertMaterial({ color: '#0f172a' });
    const roadHalfWorld = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE);
    const boardOffset = roadHalfWorld - 2.6; // コース内の道路端ギリギリ内側に配置！

    for (const spec of course.arrowBoardSpecs) {
      const idx = spec.index % n;
      const p0 = canvasToWorld(trackPoints[idx].x, trackPoints[idx].y);
      const p1 = canvasToWorld(trackPoints[(idx + 1) % n].x, trackPoints[(idx + 1) % n].y);
      const dx = p1.x - p0.x;
      const dz = p1.z - p0.z;
      const len = Math.hypot(dx, dz) || 1;
      const rx = -dz / len;
      const rz = dx / len;
      const courseAng = Math.atan2(-dx, -dz);

      const bx = p0.x + rx * boardOffset * spec.side;
      const bz = p0.z + rz * boardOffset * spec.side;
      // 走ってくるドライバーから見やすい角度（わずかに内側向き）
      const boardAng = courseAng + spec.side * 0.24;

      const c = document.createElement('canvas');
      c.width = 192;
      c.height = 96;
      const bCtx = c.getContext('2d');
      drawArrowBoardCanvas(bCtx, 0, spec.dir);
      const bTex = new THREE.CanvasTexture(c);
      bTex.colorSpace = THREE.SRGBColorSpace;
      const ledMat = new THREE.MeshBasicMaterial({ map: bTex });

      const boardGroup = new THREE.Group();
      // 重厚な黒土台＆2本脚
      const foot = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.7, 1.8), baseMat);
      foot.position.y = 0.35;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.0, 0.65), standMat);
      legL.position.set(-2.2, 1.7, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.0, 0.65), standMat);
      legR.position.set(2.2, 1.7, 0);

      // 黒い電光パネル本体＋前後の青い矢印LED画面
      const casing = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.2, 0.9), darkMetalMat);
      casing.position.y = 4.6;
      const screenFront = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 3.7), ledMat);
      screenFront.position.set(0, 4.6, 0.48);
      const screenBack = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 3.7), ledMat);
      screenBack.position.set(0, 4.6, -0.48);
      screenBack.rotation.y = Math.PI;

      boardGroup.add(foot, legL, legR, casing, screenFront, screenBack);
      boardGroup.position.set(bx, 0, bz);
      boardGroup.rotation.y = boardAng;
      worldGroup.add(boardGroup);

      arrowBoards.push({ ctx: bCtx, tex: bTex, dir: spec.dir });

      // 看板の横幅7.6ユニットを完全にカバーする2連コライダー（端を擦ってもすり抜けゼロ！）
      const cosB = Math.cos(boardAng);
      const sinB = Math.sin(boardAng);
      for (const localX of [-1.85, 1.85]) {
        obstacles.push({
          shape: 'circle',
          x: bx + localX * cosB,
          z: bz - localX * sinB,
          radius: 1.85,
          mesh: boardGroup,
          hitTimer: 0,
          type: 'electric_sign',
        });
      }
    }
  }

  // 5) 都会の高層ビル群（外周360度の摩天楼＋コース内街区の中層ビルにAABB当たり判定！）
  const bTex = createSkyscraperTexture();
  const bMats = [
    new THREE.MeshLambertMaterial({ map: bTex, color: '#93c5fd' }),
    new THREE.MeshLambertMaterial({ map: bTex, color: '#cbd5e1' }),
    new THREE.MeshLambertMaterial({ map: bTex, color: '#64748b' }),
  ];
  const roofMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', fog: false });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const dist = 205 + (i % 4) * 18;
    const bw = 18 + (i % 3) * 9;
    const bd = 18 + ((i + 1) % 3) * 8;
    const bh = 50 + (i % 6) * 16;
    const b = new THREE.Mesh(unitBox, bMats[i % bMats.length]);
    b.scale.set(bw, bh, bd);
    b.position.set(Math.cos(a) * dist, bh / 2, Math.sin(a) * dist);
    worldGroup.add(b);

    if (bh > 90) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 14, 5), roofMat);
      ant.position.set(b.position.x, bh + 7, b.position.z);
      const topDot = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 6), beaconMat);
      topDot.position.set(b.position.x, bh + 14.5, b.position.z);
      worldGroup.add(ant, topDot);
    }
  }

  // コース内街区の中層ビル（四角形AABBの壁ぴったり当たり判定を登録！）
  for (let i = 0; i < 36; i++) {
    const rx = (Math.sin(i * 37.13) * 43758.5453) % 1;
    const rz = (Math.sin(i * 71.89) * 43758.5453) % 1;
    const wx = (Math.abs(rx) * 0.78 - 0.39) * WORLD_SIZE;
    const wz = (Math.abs(rz) * 0.78 - 0.39) * WORLD_SIZE;
    if (
      getSurfaceType(wx, wz) === 'grass' &&
      getSurfaceType(wx + 12, wz) === 'grass' &&
      getSurfaceType(wx - 12, wz) === 'grass' &&
      getSurfaceType(wx, wz + 12) === 'grass' &&
      getSurfaceType(wx, wz - 12) === 'grass'
    ) {
      const bh = 22 + (i % 4) * 9;
      const bw = 11 + (i % 3) * 3;
      const mb = new THREE.Mesh(unitBox, bMats[i % bMats.length]);
      mb.scale.set(bw, bh, bw);
      mb.position.set(wx, bh / 2, wz);
      worldGroup.add(mb);

      obstacles.push({
        shape: 'box',
        x: wx,
        z: wz,
        halfW: bw / 2,
        halfD: bw / 2,
        mesh: null,
        hitTimer: 0,
        type: 'building',
      });
    }
  }

  // 6) 曇り空の灰白い雲
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1' });
  const puffGeo = new THREE.SphereGeometry(11, 8, 8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const cl = new THREE.Group();
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat); p2.position.set(10, -1, 0); p2.scale.setScalar(0.85);
    const p3 = new THREE.Mesh(puffGeo, cloudMat); p3.position.set(-10, -1.5, 0); p3.scale.setScalar(0.8);
    cl.add(p1, p2, p3);
    cl.position.set(Math.cos(a) * 190, 74 + (i % 3) * 10, Math.sin(a) * 190);
    worldGroup.add(cl);
  }

  return { arrowBoards, boardRefreshAccum: 0 };
}

// ==========================================
// 5. うちゅうきち：宇宙基地エリア＆月エリア＆青い地球＆エアロック
// ==========================================
function createEarthTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#22c55e';
  for (const [x, y, rx, ry] of [
    [52, 54, 28, 18], [128, 46, 36, 22], [202, 62, 26, 20], [160, 92, 22, 12], [75, 88, 18, 14],
  ]) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.25, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  for (let i = 0; i < 18; i++) {
    const cx = (i * 43) % 240 + 8;
    const cy = 14 + (i * 19) % 100;
    ctx.beginPath(); ctx.ellipse(cx, cy, 18 + (i % 4) * 6, 4.5, -0.15, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSpaceScenery(worldGroup, course, trackPoints, getSurfaceType, spinners) {
  const splitWorldX = ((course.splitX || 500) / TEX_SIZE - 0.5) * WORLD_SIZE;
  const edge = WORLD_SIZE / 2 - 11;
  const n = trackPoints.length;

  const baseWallGeo = new THREE.BoxGeometry(10, 6.0, 3.0);
  const baseWallMat = new THREE.MeshLambertMaterial({ color: '#334155' });
  const neonTrimMat = new THREE.MeshBasicMaterial({ color: '#06b6d4' });
  const moonRockGeo = new THREE.DodecahedronGeometry(4.8, 0);
  const moonRockMat = new THREE.MeshLambertMaterial({ color: '#94a3b8' });

  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, bz, ry] of [
      [d, -edge, 0], [d, edge, 0], [-edge, d, Math.PI / 2], [edge, d, Math.PI / 2],
    ]) {
      if (bx >= splitWorldX) {
        const w = new THREE.Mesh(baseWallGeo, baseWallMat); w.position.set(bx, 3.0, bz); w.rotation.y = ry;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(10, 0.7, 3.2), neonTrimMat); trim.position.set(bx, 5.2, bz); trim.rotation.y = ry;
        worldGroup.add(w, trim);
      } else {
        const r = new THREE.Mesh(moonRockGeo, moonRockMat); r.position.set(bx, 3.0, bz); r.scale.set(1.2, 1.15, 1.2);
        worldGroup.add(r);
      }
    }
  }

  const halfSpan = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE) + 2.2;
  const airMetal = new THREE.MeshLambertMaterial({ color: '#475569' });
  const airCyan = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  const airOrange = new THREE.MeshBasicMaterial({ color: '#f97316' });

  if (course.airlockIndices) {
    for (const idx of course.airlockIndices) {
      const p0 = canvasToWorld(trackPoints[idx % n].x, trackPoints[idx % n].y);
      const p1 = canvasToWorld(trackPoints[(idx + 1) % n].x, trackPoints[(idx + 1) % n].y);
      const ang = Math.atan2(-(p1.x - p0.x), -(p1.z - p0.z));
      const gate = new THREE.Group();
      const lp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 4.5), airMetal); lp.position.set(-halfSpan, 8, 0);
      const rp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 4.5), airMetal); rp.position.set(halfSpan, 8, 0);
      const top = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 6, 3.6, 5.0), airMetal); top.position.set(0, 15.6, 0);
      const glowTop = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 1, 1.0, 5.3), airCyan); glowTop.position.set(0, 13.6, 0);
      const glowL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 12.5, 4.8), airOrange); glowL.position.set(-halfSpan + 1.4, 6.5, 0);
      const glowR = new THREE.Mesh(new THREE.BoxGeometry(0.8, 12.5, 4.8), airOrange); glowR.position.set(halfSpan - 1.4, 6.5, 0);
      gate.add(lp, rp, top, glowTop, glowL, glowR);
      gate.position.set(p0.x, 0, p0.z); gate.rotation.y = ang;
      worldGroup.add(gate);
    }
  }

  const domeGeo = new THREE.SphereGeometry(7.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const domeMat = new THREE.MeshLambertMaterial({ color: '#e2e8f0' });
  const dishGeo = new THREE.ConeGeometry(3.0, 1.6, 10);
  const dishMat = new THREE.MeshLambertMaterial({ color: '#cbd5e1' });
  const solarMat = new THREE.MeshLambertMaterial({ color: '#1d4ed8' });

  for (let i = 0; i < 65; i++) {
    const rx = (Math.sin(i * 43.17) * 43758.5453) % 1;
    const rz = (Math.sin(i * 89.23) * 43758.5453) % 1;
    const wx = (Math.abs(rx) * 0.80 - 0.40) * WORLD_SIZE;
    const wz = (Math.abs(rz) * 0.80 - 0.40) * WORLD_SIZE;
    if (
      getSurfaceType(wx, wz) === 'grass' &&
      getSurfaceType(wx + 8, wz) === 'grass' &&
      getSurfaceType(wx - 8, wz) === 'grass' &&
      getSurfaceType(wx, wz + 8) === 'grass' &&
      getSurfaceType(wx, wz - 8) === 'grass'
    ) {
      if (wx >= splitWorldX + 6) {
        if (i % 3 === 0) {
          const dome = new THREE.Group();
          const d = new THREE.Mesh(domeGeo, domeMat);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.35, 6, 20), airCyan);
          ring.rotation.x = Math.PI / 2; ring.position.y = 0.6;
          dome.add(d, ring); dome.position.set(wx, 0, wz); worldGroup.add(dome);
        } else {
          const radar = new THREE.Group();
          const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 8, 8), airMetal); base.position.y = 4;
          const head = new THREE.Group(); head.position.y = 9.2;
          const dish = new THREE.Mesh(dishGeo, dishMat); dish.rotation.x = Math.PI * 0.35;
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 6), airOrange); tip.position.set(0, 0.6, 1.4);
          head.add(dish, tip); radar.add(base, head); radar.position.set(wx, 0, wz); worldGroup.add(radar);
          spinners.push({ mesh: head, axis: 'y', speed: 1.4 });
        }
      } else if (wx < splitWorldX - 6) {
        if (i % 4 === 0) {
          const solar = new THREE.Group();
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 4.5, 6), airMetal); st.position.y = 2.25;
          const panel = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.25, 3.6), solarMat); panel.position.y = 4.6; panel.rotation.x = 0.35;
          solar.add(st, panel); solar.position.set(wx, 0, wz); solar.rotation.y = i; worldGroup.add(solar);
        } else {
          const rock = new THREE.Mesh(moonRockGeo, moonRockMat);
          const sc = 0.55 + (i % 4) * 0.22;
          rock.scale.set(sc * 1.2, sc * 0.85, sc); rock.position.set(wx, sc * 1.8, wz); worldGroup.add(rock);
        }
      }
    }
  }

  const earthTex = createEarthTexture();
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(34, 22, 22),
    new THREE.MeshBasicMaterial({ map: earthTex, fog: false })
  );
  earth.position.set(-165, 118, -195);
  worldGroup.add(earth);
  spinners.push({ mesh: earth, axis: 'y', speed: 0.08 });

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(34.5, 39.5, 32),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.38, side: THREE.DoubleSide, fog: false })
  );
  halo.position.copy(earth.position); halo.lookAt(0, 10, 0);
  worldGroup.add(halo);

  const spaceStars = createStarfield(520, 0.08);
  worldGroup.add(spaceStars);
  spinners.push({ mesh: spaceStars, axis: 'y', speed: 0.005 });
}
