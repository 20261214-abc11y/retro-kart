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
    ctx.beginPath(); ctx.arc(x, 5, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, h - 5, 2.6, 0, Math.PI * 2); ctx.fill();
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

  ctx.save();
  ctx.translate(82, 72 + Math.sin(t * 4.2) * 3.5);
  ctx.rotate(Math.sin(t * 3.0) * 0.11 - 0.08);
  ctx.fillStyle = '#ecfeff'; ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 2.4;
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

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'; ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 2.4;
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
    starCols[i * 3] = sc.r; starCols[i * 3 + 1] = sc.g; starCols[i * 3 + 2] = sc.b;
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
      [d, 2.1, -edge, 0], [d, 2.1, edge, 0], [-edge, 2.1, d, Math.PI / 2], [edge, 2.1, d, Math.PI / 2],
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
// 3. サファイアハイウェイ：青黒いLED矢印電光看板＆全当たり判定
// ==========================================
export function drawArrowBoardCanvas(ctx, t, dir = 'left') {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.fillStyle = '#040814';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#0b152a';
  for (let y = 6; y < h; y += 8) {
    for (let x = 6; x < w; x += 8) {
      ctx.fillRect(x, y, 3, 3);
    }
  }

  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const activeStep = Math.floor(t * 5.2) % 4;
  const xs = dir === 'left' ? [146, 96, 46] : [46, 96, 146];
  const sign = dir === 'left' ? -1 : 1;

  for (let i = 0; i < 3; i++) {
    const isLit = (activeStep === i) || (activeStep === 3);
    const cx = xs[i];
    const cy = h / 2;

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

  const cornerOn = Math.floor(t * 4) % 2 === 0;
  ctx.fillStyle = cornerOn ? '#38bdf8' : '#172554';
  for (const [bx, by] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) {
    ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, Math.PI * 2); ctx.fill();
  }
}

function createSkyscraperTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, 128, 256);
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
      lamp.add(p, a, head); lamp.position.set(lx, 0, lz); lamp.rotation.y = ang;
      worldGroup.add(lamp);

      obstacles.push({ shape: 'circle', x: lx, z: lz, radius: 0.9, mesh: lamp, hitTimer: 0, type: 'metal' });
    }
  }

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
    arch.add(lp, rp, beam, sign, bar); arch.position.set(p0.x, 0, p0.z); arch.rotation.y = gAng;
    worldGroup.add(arch);

    const cosA = Math.cos(gAng);
    const sinA = Math.sin(gAng);
    obstacles.push({ shape: 'circle', x: p0.x - span * cosA, z: p0.z + span * sinA, radius: 1.35, mesh: null, hitTimer: 0, type: 'metal' });
    obstacles.push({ shape: 'circle', x: p0.x + span * cosA, z: p0.z - span * sinA, radius: 1.35, mesh: null, hitTimer: 0, type: 'metal' });
  }

  const arrowBoards = [];
  if (course.arrowBoardSpecs) {
    const darkMetalMat = new THREE.MeshLambertMaterial({ color: '#090d16' });
    const standMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
    const baseMat = new THREE.MeshLambertMaterial({ color: '#0f172a' });
    const roadHalfWorld = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE);
    const boardOffset = roadHalfWorld - 2.6;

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
      const boardAng = courseAng + spec.side * 0.24;

      const c = document.createElement('canvas');
      c.width = 192; c.height = 96;
      const bCtx = c.getContext('2d');
      drawArrowBoardCanvas(bCtx, 0, spec.dir);
      const bTex = new THREE.CanvasTexture(c);
      bTex.colorSpace = THREE.SRGBColorSpace;
      const ledMat = new THREE.MeshBasicMaterial({ map: bTex });

      const boardGroup = new THREE.Group();
      const foot = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.7, 1.8), baseMat); foot.position.y = 0.35;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.0, 0.65), standMat); legL.position.set(-2.2, 1.7, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.0, 0.65), standMat); legR.position.set(2.2, 1.7, 0);
      const casing = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.2, 0.9), darkMetalMat); casing.position.y = 4.6;
      const screenFront = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 3.7), ledMat); screenFront.position.set(0, 4.6, 0.48);
      const screenBack = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 3.7), ledMat); screenBack.position.set(0, 4.6, -0.48); screenBack.rotation.y = Math.PI;
      boardGroup.add(foot, legL, legR, casing, screenFront, screenBack);
      boardGroup.position.set(bx, 0, bz); boardGroup.rotation.y = boardAng;
      worldGroup.add(boardGroup);

      arrowBoards.push({ ctx: bCtx, tex: bTex, dir: spec.dir });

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
    b.scale.set(bw, bh, bd); b.position.set(Math.cos(a) * dist, bh / 2, Math.sin(a) * dist);
    worldGroup.add(b);
    if (bh > 90) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 14, 5), roofMat); ant.position.set(b.position.x, bh + 7, b.position.z);
      const topDot = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 6), beaconMat); topDot.position.set(b.position.x, bh + 14.5, b.position.z);
      worldGroup.add(ant, topDot);
    }
  }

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
      mb.scale.set(bw, bh, bw); mb.position.set(wx, bh / 2, wz);
      worldGroup.add(mb);
      obstacles.push({ shape: 'box', x: wx, z: wz, halfW: bw / 2, halfD: bw / 2, mesh: null, hitTimer: 0, type: 'building' });
    }
  }

  const cloudMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1' });
  const puffGeo = new THREE.SphereGeometry(11, 8, 8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const cl = new THREE.Group();
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat); p2.position.set(10, -1, 0); p2.scale.setScalar(0.85);
    const p3 = new THREE.Mesh(puffGeo, cloudMat); p3.position.set(-10, -1.5, 0); p3.scale.setScalar(0.8);
    cl.add(p1, p2, p3); cl.position.set(Math.cos(a) * 190, 74 + (i % 3) * 10, Math.sin(a) * 190);
    worldGroup.add(cl);
  }

  return { arrowBoards, boardRefreshAccum: 0 };
}

// ==========================================
// 4. 超リアル地球プロシージャル生成（シームレス3Dノイズ大陸＋別レイヤー雲＋青い大気グロー！）
// ==========================================
function hash3(ix, iy, iz) {
  const s = Math.sin(ix * 127.1 + iy * 311.7 + iz * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz),     n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz), n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1), n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1), n111 = hash3(ix + 1, iy + 1, iz + 1);

  const x00 = n000 + (n100 - n000) * ux;
  const x10 = n010 + (n110 - n010) * ux;
  const x01 = n001 + (n101 - n001) * ux;
  const x11 = n011 + (n111 - n011) * ux;
  const y0 = x00 + (x10 - x00) * uy;
  const y1 = x01 + (x11 - x01) * uy;
  return y0 + (y1 - y0) * uz;
}

function fbm3(x, y, z, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let o = 0; o < octaves; o++) {
    val += amp * noise3(x * freq, y * freq, z * freq);
    freq *= 2.08;
    amp *= 0.5;
  }
  return val;
}

function createRealisticEarthAssets() {
  const W = 512;
  const H = 256;

  // 1) 地表テクスチャ（深海・ターコイズ浅瀬・森林・砂漠・雪山・極氷！）
  const surfCanvas = document.createElement('canvas');
  surfCanvas.width = W; surfCanvas.height = H;
  const sCtx = surfCanvas.getContext('2d');
  const sImg = sCtx.createImageData(W, H);
  const sd = sImg.data;

  // 2) 別レイヤーの立体雲テクスチャ（透明アルファ付き・偏西風＆渦巻き雲！）
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = W; cloudCanvas.height = H;
  const cCtx = cloudCanvas.getContext('2d');
  const cImg = cCtx.createImageData(W, H);
  const cd = cImg.data;

  for (let py = 0; py < H; py++) {
    const v = py / (H - 1);
    const lat = (0.5 - v) * Math.PI; // +PI/2(北極) ～ -PI/2(南極)
    const absLat = Math.abs(lat) / (Math.PI * 0.5); // 0(赤道) ～ 1(極)
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);

    for (let px = 0; px < W; px++) {
      const u = px / W;
      const lon = u * Math.PI * 2;
      const nx = cosLat * Math.cos(lon);
      const ny = sinLat;
      const nz = cosLat * Math.sin(lon);

      const elev = fbm3(nx * 2.2 + 4.1, ny * 2.2 - 1.7, nz * 2.2 + 2.5, 4);
      const dry = fbm3(nx * 3.1 - 6.3, ny * 3.1 + 2.2, nz * 3.1 - 3.4, 3);

      let r = 0, g = 0, b = 0;
      const idx = (py * W + px) * 4;

      if (absLat > 0.80 - (elev - 0.5) * 0.16) {
        // 極地の氷冠＆南極
        r = 236; g = 244; b = 252;
      } else if (elev < 0.515) {
        // 海：深海ブルー → 大陸棚の美しいターコイズ浅瀬！
        const depth = Math.max(0, Math.min(1, (0.515 - elev) / 0.22));
        if (elev > 0.482) {
          const sh = (elev - 0.482) / 0.033;
          r = 12 + sh * 38;
          g = 115 + sh * 78;
          b = 175 + sh * 36;
        } else {
          r = 6 + (1 - depth) * 16;
          g = 42 + (1 - depth) * 68;
          b = 104 + (1 - depth) * 76;
        }
      } else {
        // 陸地：標高＆緯度で森林・草原・砂漠・岩山・雪山を描き分け！
        const hNorm = Math.min(1, (elev - 0.515) / 0.26);
        if (hNorm > 0.72) {
          // 高い雪山＆ヒマラヤ系山脈
          const snowMix = Math.min(1, (hNorm - 0.72) / 0.18);
          r = 135 + snowMix * 105;
          g = 128 + snowMix * 114;
          b = 118 + snowMix * 126;
        } else if (absLat > 0.14 && absLat < 0.44 && dry > 0.53) {
          // 亜熱帯の砂漠（サハラ・アラビア・オーストラリア風）
          const dm = Math.min(1, (dry - 0.53) / 0.18);
          r = 125 + dm * 86;
          g = 148 + dm * 26;
          b = 76 + dm * 42;
        } else if (absLat > 0.58) {
          // 亜寒帯タイガ・ツンドラ
          r = 78 + hNorm * 45;
          g = 108 + hNorm * 28;
          b = 74 + hNorm * 30;
        } else {
          // 豊かな森林グリーン〜草原
          r = 32 + hNorm * 72 + dry * 22;
          g = 102 + (1 - hNorm * 0.35) * 44;
          b = 42 + hNorm * 28;
        }
      }

      sd[idx] = Math.min(255, Math.max(0, r));
      sd[idx + 1] = Math.min(255, Math.max(0, g));
      sd[idx + 2] = Math.min(255, Math.max(0, b));
      sd[idx + 3] = 255;

      // 渦巻くリアル雲（緯度方向に引き伸ばして気流バンド＆低気圧の渦を表現！）
      const swirl = fbm3(nx * 2.8 + 11.2, ny * 2.8, nz * 2.8 - 5.1, 3) * 1.4;
      const cl = fbm3(
        nx * 3.6 + Math.sin(swirl * 3.1) * 0.65,
        ny * 5.2 + Math.cos(swirl * 2.7) * 0.45,
        nz * 3.6 + Math.cos(swirl * 3.1) * 0.65,
        4
      );
      const alpha = cl > 0.535 ? Math.min(1, (cl - 0.535) / 0.22) * 235 : 0;
      cd[idx] = 248;
      cd[idx + 1] = 252;
      cd[idx + 2] = 255;
      cd[idx + 3] = alpha;
    }
  }
  sCtx.putImageData(sImg, 0, 0);
  cCtx.putImageData(cImg, 0, 0);

  const surfaceTex = new THREE.CanvasTexture(surfCanvas);
  surfaceTex.colorSpace = THREE.SRGBColorSpace;
  const cloudTex = new THREE.CanvasTexture(cloudCanvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;

  // 3) レイリー散乱の青い大気リムグロー用スプライト画像
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256; glowCanvas.height = 256;
  const gCtx = glowCanvas.getContext('2d');
  const gGrad = gCtx.createRadialGradient(128, 128, 72, 128, 128, 126);
  gGrad.addColorStop(0.0, 'rgba(56, 189, 248, 0.0)');
  gGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.35)');
  gGrad.addColorStop(0.68, 'rgba(125, 211, 252, 0.62)');
  gGrad.addColorStop(0.84, 'rgba(14, 165, 233, 0.22)');
  gGrad.addColorStop(1.0, 'rgba(2, 132, 199, 0.0)');
  gCtx.fillStyle = gGrad;
  gCtx.fillRect(0, 0, 256, 256);
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.colorSpace = THREE.SRGBColorSpace;

  return { surfaceTex, cloudTex, glowTex };
}

// 宇宙基地の天井内側に貼るSFパネル＆照明テクスチャ
function createBaseCeilingTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.strokeRect(24, 24, 208, 208);
  // SF天井蛍光スリットライト（シアン＆白）
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(48, 56, 160, 14);
  ctx.fillRect(48, 186, 160, 14);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(56, 59, 144, 8);
  ctx.fillRect(56, 189, 144, 8);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(116, 116, 24, 24);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 10);
  return tex;
}

// ==========================================
// 5. うちゅうきち：完全密閉の宇宙基地（高い壁＋天井）＆全当たり判定＆超リアル地球！
// ==========================================
export function buildSpaceScenery(worldGroup, course, trackPoints, getSurfaceType, spinners, obstacles) {
  const splitWorldX = ((course.splitX || 500) / TEX_SIZE - 0.5) * WORLD_SIZE; // 約 -3.75
  const edge = WORLD_SIZE / 2 - 11; // 149
  const n = trackPoints.length;
  const CEIL_Y = 23;
  const WALL_H = 24;

  // 1) 宇宙基地エリア（右側）の完全密閉構造：高い外周壁3辺＋SF照明つき天井！
  const baseWallMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const baseOuterRoofMat = new THREE.MeshLambertMaterial({ color: '#334155' });
  const cyanNeonMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  const orangeNeonMat = new THREE.MeshBasicMaterial({ color: '#f97316' });

  const baseMinX = splitWorldX;
  const baseMaxX = edge + 6;
  const baseW = baseMaxX - baseMinX;
  const baseCenterX = (baseMinX + baseMaxX) / 2;
  const baseSpanZ = (edge + 6) * 2;

  // 宇宙基地の巨大な天井スラブ（基地内から見上げるとSF照明天井、外から見ると基地の屋根！）
  const ceilTex = createBaseCeilingTexture();
  const ceilUnderMat = new THREE.MeshBasicMaterial({ map: ceilTex });
  const roofMats = [
    baseOuterRoofMat, baseOuterRoofMat,
    baseOuterRoofMat, // 上面（外から見える屋根）
    ceilUnderMat,     // 下面（基地内から見えるSF照明天井！）
    baseOuterRoofMat, baseOuterRoofMat,
  ];
  const ceilingSlab = new THREE.Mesh(new THREE.BoxGeometry(baseW, 2.0, baseSpanZ), roofMats);
  ceilingSlab.position.set(baseCenterX, CEIL_Y + 1.0, 0);
  worldGroup.add(ceilingSlab);

  // 宇宙基地の東壁・北壁・南壁（高さ24で天井まで隙間ゼロ！地球も星も完全に遮断！）
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(6, WALL_H, baseSpanZ), baseWallMat);
  eastWall.position.set(edge + 3, WALL_H / 2, 0);
  const northBaseWall = new THREE.Mesh(new THREE.BoxGeometry(baseW, WALL_H, 6), baseWallMat);
  northBaseWall.position.set(baseCenterX, WALL_H / 2, -(edge + 3));
  const southBaseWall = new THREE.Mesh(new THREE.BoxGeometry(baseW, WALL_H, 6), baseWallMat);
  southBaseWall.position.set(baseCenterX, WALL_H / 2, edge + 3);
  worldGroup.add(eastWall, northBaseWall, southBaseWall);

  // 基地内壁のネオン誘導ライン（東・北・南）
  const eastLine = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, baseSpanZ - 8), cyanNeonMat);
  eastLine.position.set(edge - 0.1, 6.5, 0);
  const northLine = new THREE.Mesh(new THREE.BoxGeometry(baseW - 4, 0.9, 0.6), cyanNeonMat);
  northLine.position.set(baseCenterX, 6.5, -(edge - 0.1));
  const southLine = new THREE.Mesh(new THREE.BoxGeometry(baseW - 4, 0.9, 0.6), cyanNeonMat);
  southLine.position.set(baseCenterX, 6.5, edge - 0.1);
  worldGroup.add(eastLine, northLine, southLine);

  // 2) 基地⇔月面を完全に分断する高い仕切り壁（西壁 x = splitWorldX）＋エアロック2か所のみ開口！
  const halfSpan = (course.roadWidth / 2) * (WORLD_SIZE / TEX_SIZE) + 2.2; // 15.0
  const airIndices = course.airlockIndices || [128, 271];
  const gateZs = airIndices
    .map((idx) => canvasToWorld(trackPoints[idx % n].x, trackPoints[idx % n].y).z)
    .sort((a, b) => a - b); // [zNorth, zSouth]

  const zMinEdge = -(edge + 6);
  const zMaxEdge = edge + 6;
  const wallThick = 5.0;

  // 3分割の仕切り壁セグメント（北端・中央・南端）を作成＆すべてAABB当たり判定を登録！
  const partitionRanges = [
    [zMinEdge, gateZs[0] - halfSpan],
    [gateZs[0] + halfSpan, gateZs[1] - halfSpan],
    [gateZs[1] + halfSpan, zMaxEdge],
  ];
  for (const [zA, zB] of partitionRanges) {
    const segLen = zB - zA;
    if (segLen <= 1.0) continue;
    const zMid = (zA + zB) / 2;

    const pWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, WALL_H, segLen), baseWallMat);
    pWall.position.set(splitWorldX, WALL_H / 2, zMid);
    // 両面にSFネオンストライプ（基地内はシアン、月面側はオレンジ！）
    const inStrip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, segLen - 1), cyanNeonMat);
    inStrip.position.set(splitWorldX + wallThick / 2 + 0.1, 6.5, zMid);
    const outStrip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, segLen - 1), orangeNeonMat);
    outStrip.position.set(splitWorldX - wallThick / 2 - 0.1, 10.0, zMid);
    worldGroup.add(pWall, inStrip, outStrip);

    // ゲート以外からは絶対に通り抜けられない鉄壁AABBコライダー！
    obstacles.push({
      shape: 'box',
      x: splitWorldX,
      z: zMid,
      halfW: wallThick / 2,
      halfD: segLen / 2,
      mesh: null,
      hitTimer: 0,
      type: 'space_wall',
    });
  }

  // 3) エアロックゲート×2基（仕切り壁の開口部にピタッと嵌め込み＆開口上部の垂れ壁で隙間ゼロ！）
  const airMetal = new THREE.MeshLambertMaterial({ color: '#475569' });
  const gateOpenH = 14.5;
  for (const gz of gateZs) {
    // 開口部の上（y = 14.5〜24）を塞ぐ垂れ壁（基地内から外の地球・星が見えない！）
    const lintelH = WALL_H - gateOpenH;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(wallThick, lintelH, halfSpan * 2), baseWallMat);
    lintel.position.set(splitWorldX, gateOpenH + lintelH / 2, gz);
    worldGroup.add(lintel);

    // エアロックの左右重厚柱＆発光フレーム（東西貫通 orientation: Math.PI / 2）
    const gate = new THREE.Group();
    const lp = new THREE.Mesh(new THREE.BoxGeometry(3.2, gateOpenH + 1, 6.2), airMetal);
    lp.position.set(-halfSpan, (gateOpenH + 1) / 2, 0);
    const rp = new THREE.Mesh(new THREE.BoxGeometry(3.2, gateOpenH + 1, 6.2), airMetal);
    rp.position.set(halfSpan, (gateOpenH + 1) / 2, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 4, 2.4, 6.6), airMetal);
    top.position.set(0, gateOpenH, 0);
    const glowTop = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2, 0.9, 6.9), cyanNeonMat);
    glowTop.position.set(0, gateOpenH - 1.2, 0);
    const glowL = new THREE.Mesh(new THREE.BoxGeometry(0.8, gateOpenH - 1.5, 6.6), orangeNeonMat);
    glowL.position.set(-halfSpan + 1.4, (gateOpenH - 1.5) / 2, 0);
    const glowR = new THREE.Mesh(new THREE.BoxGeometry(0.8, gateOpenH - 1.5, 6.6), orangeNeonMat);
    glowR.position.set(halfSpan - 1.4, (gateOpenH - 1.5) / 2, 0);
    gate.add(lp, rp, top, glowTop, glowL, glowR);
    gate.position.set(splitWorldX, 0, gz);
    gate.rotation.y = Math.PI / 2;
    worldGroup.add(gate);

    // エアロック左右柱の当たり判定も確実に登録！
    obstacles.push({ shape: 'circle', x: splitWorldX, z: gz - halfSpan, radius: 2.2, mesh: null, hitTimer: 0, type: 'metal' });
    obstacles.push({ shape: 'circle', x: splitWorldX, z: gz + halfSpan, radius: 2.2, mesh: null, hitTimer: 0, type: 'metal' });
  }

  // 4) 月エリア側（左側）の外周月面岩壁
  const moonRockGeo = new THREE.DodecahedronGeometry(4.8, 0);
  const moonRockMat = new THREE.MeshLambertMaterial({ color: '#94a3b8' });
  for (let d = -edge; d <= edge; d += 12) {
    for (const [bx, bz] of [[d, -edge], [d, edge], [-edge, d]]) {
      if (bx < splitWorldX - 3) {
        const r = new THREE.Mesh(moonRockGeo, moonRockMat);
        r.position.set(bx, 3.0, bz); r.scale.set(1.2, 1.15, 1.2);
        worldGroup.add(r);
      }
    }
  }

  // 5) 基地内オブジェクト（ドーム・回転レーダー）＆月面オブジェクト（岩・ソーラーパネル）
  //    ※すべてに正確な当たり判定を登録！
  const domeGeo = new THREE.SphereGeometry(7.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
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
      getSurfaceType(wx + 9, wz) === 'grass' &&
      getSurfaceType(wx - 9, wz) === 'grass' &&
      getSurfaceType(wx, wz + 9) === 'grass' &&
      getSurfaceType(wx, wz - 9) === 'grass'
    ) {
      if (wx >= splitWorldX + 12) {
        // 宇宙基地エリア内：強化ドーム＆回転レーダー（天井より低く収まり当たり判定あり！）
        if (i % 3 === 0) {
          const dome = new THREE.Group();
          const d = new THREE.Mesh(domeGeo, domeMat);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(7.3, 0.35, 6, 20), cyanNeonMat);
          ring.rotation.x = Math.PI / 2; ring.position.y = 0.6;
          dome.add(d, ring); dome.position.set(wx, 0, wz);
          worldGroup.add(dome);
          obstacles.push({ shape: 'circle', x: wx, z: wz, radius: 7.2, mesh: null, hitTimer: 0, type: 'metal' });
        } else {
          const radar = new THREE.Group();
          const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 8, 8), airMetal); base.position.y = 4;
          const head = new THREE.Group(); head.position.y = 9.2;
          const dish = new THREE.Mesh(dishGeo, dishMat); dish.rotation.x = Math.PI * 0.35;
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 6), orangeNeonMat); tip.position.set(0, 0.6, 1.4);
          head.add(dish, tip); radar.add(base, head); radar.position.set(wx, 0, wz);
          worldGroup.add(radar);
          spinners.push({ mesh: head, axis: 'y', speed: 1.4 });
          obstacles.push({ shape: 'circle', x: wx, z: wz, radius: 2.2, mesh: radar, hitTimer: 0, type: 'metal' });
        }
      } else if (wx < splitWorldX - 10) {
        // 月エリア内：探査ソーラーパネル＆月面岩塊（すべて当たり判定あり！）
        if (i % 4 === 0) {
          const solar = new THREE.Group();
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 4.5, 6), airMetal); st.position.y = 2.25;
          const panel = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.25, 3.6), solarMat); panel.position.y = 4.6; panel.rotation.x = 0.35;
          solar.add(st, panel); solar.position.set(wx, 0, wz); solar.rotation.y = i;
          worldGroup.add(solar);
          obstacles.push({ shape: 'circle', x: wx, z: wz, radius: 2.5, mesh: solar, hitTimer: 0, type: 'electric_sign' });
        } else {
          const rock = new THREE.Mesh(moonRockGeo, moonRockMat);
          const sc = 0.55 + (i % 4) * 0.22;
          rock.scale.set(sc * 1.2, sc * 0.85, sc); rock.position.set(wx, sc * 1.8, wz);
          worldGroup.add(rock);
          obstacles.push({ shape: 'circle', x: wx, z: wz, radius: 4.3 * sc, mesh: null, hitTimer: 0, type: 'moon_rock' });
        }
      }
    }
  }

  // 6) 超リアルな地球（3D球面ノイズ大陸・砂漠・雪山・極氷＋別速度で流れる立体雲＋青い大気グロー！）
  const { surfaceTex, cloudTex, glowTex } = createRealisticEarthAssets();
  const earthPos = new THREE.Vector3(-195, 118, -175);

  // 地表球体（太陽光で立体的な昼夜陰影＆海面ツヤ反射！）
  const earthSurface = new THREE.Mesh(
    new THREE.SphereGeometry(42, 44, 32),
    new THREE.MeshPhongMaterial({
      map: surfaceTex,
      specular: new THREE.Color('#38bdf8'),
      shininess: 24,
      emissive: new THREE.Color('#061224'),
      emissiveIntensity: 0.45,
      fog: false,
    })
  );
  earthSurface.position.copy(earthPos);
  earthSurface.rotation.z = 0.32; // 本物の地球らしい地軸の傾き！
  worldGroup.add(earthSurface);
  spinners.push({ mesh: earthSurface, axis: 'y', speed: 0.045 });

  // 立体雲レイヤー（地表のすぐ上をわずかに速く回転！）
  const earthClouds = new THREE.Mesh(
    new THREE.SphereGeometry(43.0, 36, 26),
    new THREE.MeshLambertMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      fog: false,
    })
  );
  earthClouds.position.copy(earthPos);
  earthClouds.rotation.z = 0.32;
  worldGroup.add(earthClouds);
  spinners.push({ mesh: earthClouds, axis: 'y', speed: 0.068 });

  // 青い大気レイリー散乱グロー（どの角度から見ても美しい輪郭の輝き！）
  const atmoSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  atmoSprite.position.copy(earthPos);
  atmoSprite.scale.set(112, 112, 1);
  worldGroup.add(atmoSprite);

  const spaceStars = createStarfield(520, 0.08);
  worldGroup.add(spaceStars);
  spinners.push({ mesh: spaceStars, axis: 'y', speed: 0.005 });
}
