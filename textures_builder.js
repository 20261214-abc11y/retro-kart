import { TEX_SIZE, traceTrackPath } from './courses_data.js?v=5';

// ==========================================
// 共通：スタートライン＆ダッシュパネル＆誘導マーク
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
    if (course.theme === 'bridge' || course.theme === 'snow' || course.theme === 'space') {
      grad.addColorStop(0, '#06b6d4');
      grad.addColorStop(0.5, '#f0abfc');
      grad.addColorStop(1, '#38bdf8');
    } else if (course.theme === 'highway') {
      grad.addColorStop(0, '#1d4ed8');
      grad.addColorStop(0.5, '#38bdf8');
      grad.addColorStop(1, '#e0f2fe');
    } else if (course.theme === 'stadium') {
      grad.addColorStop(0, '#dc2626');
      grad.addColorStop(0.5, '#facc15');
      grad.addColorStop(1, '#f97316');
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

  // ハッピースタジアム：特大ジャンプ台の路面誘導マーク
  if (course.jumpPadSpecs) {
    for (const spec of course.jumpPadSpecs) {
      const idx = spec.index % trackPoints.length;
      const pA = trackPoints[idx];
      const pB = trackPoints[(idx + 1) % trackPoints.length];
      const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);

      tCtx.save();
      tCtx.translate(pA.x, pA.y);
      tCtx.rotate(ang);
      tCtx.fillStyle = '#ef4444';
      for (const ox of [-48, -32]) {
        tCtx.beginPath();
        tCtx.moveTo(ox - 8, -22);
        tCtx.lineTo(ox + 8, 0);
        tCtx.lineTo(ox - 8, 22);
        tCtx.lineTo(ox, 22);
        tCtx.lineTo(ox + 16, 0);
        tCtx.lineTo(ox, -22);
        tCtx.closePath();
        tCtx.fill();
      }
      tCtx.restore();
    }
  }
}

// 高速道路の複数車線ラインを描くヘルパー（カーブに沿って平行な2本の白破線！）
function traceOffsetPath(ctx, trackPoints, offsetPx) {
  const n = trackPoints.length;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const pPrev = trackPoints[(i - 1 + n) % n];
    const pNext = trackPoints[(i + 1) % n];
    const dx = pNext.x - pPrev.x;
    const dy = pNext.y - pPrev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const px = trackPoints[i].x + nx * offsetPx;
    const py = trackPoints[i].y + ny * offsetPx;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// ==========================================
// 全12コースの地面テクスチャ＋判定マスク生成
// ==========================================
export function generateCourseTextures(course, trackPoints) {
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

  const drawOuterWall = (margin, visualColor) => {
    mCtx.strokeStyle = '#0000ff';
    mCtx.lineWidth = margin * 2;
    mCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);
    tCtx.strokeStyle = visualColor;
    tCtx.lineWidth = margin * 2;
    tCtx.strokeRect(0, 0, TEX_SIZE, TEX_SIZE);
  };

  const drawStandardRoad = (curbA, curbB, roadOuter, roadInner, dashColor, dashLen = 22) => {
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = curbA;
    tCtx.lineWidth = course.curbWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = curbB;
    tCtx.lineWidth = course.curbWidth;
    tCtx.setLineDash([dashLen, dashLen]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ff0000';
    mCtx.lineWidth = course.curbWidth;
    mCtx.stroke();

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = roadOuter;
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = roadInner;
    tCtx.lineWidth = course.roadWidth - 10;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = dashColor;
    tCtx.lineWidth = 3.5;
    tCtx.setLineDash([18, 22]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = course.roadWidth + 2;
    mCtx.stroke();
  };

  if (course.theme === 'circuit') {
    drawTiles('#49b63f', '#3da635');
    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    drawOuterWall(38, '#d9b372');
    drawStandardRoad('#ffffff', '#e53935', '#6e737b', '#7e848d', 'rgba(255,255,255,0.45)');
  } else if (course.theme === 'circuit2') {
    drawTiles('#3ba842', '#319638');
    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    drawOuterWall(38, '#94a3b8');
    drawStandardRoad('#ffffff', '#0284c7', '#475569', '#59677b', 'rgba(224,242,254,0.55)');
  } else if (course.theme === 'circuit3') {
    drawTiles('#5db846', '#4fa63a');
    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    drawOuterWall(38, '#a16207');
    drawStandardRoad('#ffffff', '#f97316', '#525b68', '#646e7d', 'rgba(254,240,138,0.58)', 20);
  } else if (course.theme === 'highway') {
    // サファイアハイウェイ：曇り空の都会＆無人の3車線高速道路！
    drawTiles('#334155', '#2c384a', 32);
    // 都会の街区ライン模様
    tCtx.strokeStyle = 'rgba(96, 165, 250, 0.16)';
    tCtx.lineWidth = 2;
    for (let g = 0; g <= TEX_SIZE; g += 64) {
      tCtx.beginPath();
      tCtx.moveTo(g, 0);
      tCtx.lineTo(g, TEX_SIZE);
      tCtx.moveTo(0, g);
      tCtx.lineTo(TEX_SIZE, g);
      tCtx.stroke();
    }

    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    drawOuterWall(38, '#1e293b');

    // サファイアブルー×白の路肩縁石
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#ffffff';
    tCtx.lineWidth = course.curbWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#2563eb';
    tCtx.lineWidth = course.curbWidth;
    tCtx.setLineDash([24, 24]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ff0000';
    mCtx.lineWidth = course.curbWidth;
    mCtx.stroke();

    // クールな3車線高速アスファルト路面
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#3f4856';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#4b5563';
    tCtx.lineWidth = course.roadWidth - 8;
    tCtx.stroke();

    // 本格的な3車線の白い破線（左右2本！）
    tCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    tCtx.lineWidth = 3;
    tCtx.setLineDash([20, 22]);
    traceOffsetPath(tCtx, trackPoints, -16);
    tCtx.stroke();
    traceOffsetPath(tCtx, trackPoints, 16);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = course.roadWidth + 2;
    mCtx.stroke();
  } else if (course.theme === 'space') {
    // うちゅうきち：左半分(x<500)は月面クレーター、右半分(x>=500)は宇宙基地フロア！
    const splitX = course.splitX || 500;

    // 1) 左半分：月面大地＆大小クレーター
    tCtx.fillStyle = '#94a3b8';
    tCtx.fillRect(0, 0, splitX, TEX_SIZE);
    for (let i = 0; i < 42; i++) {
      const cx = (Math.abs(Math.sin(i * 19.37) * 43758.5) % 1) * (splitX - 40) + 20;
      const cy = (Math.abs(Math.sin(i * 73.11) * 43758.5) % 1) * (TEX_SIZE - 40) + 20;
      const cr = 10 + (i % 5) * 7;
      tCtx.fillStyle = '#64748b';
      tCtx.beginPath();
      tCtx.arc(cx, cy, cr, 0, Math.PI * 2);
      tCtx.fill();
      tCtx.fillStyle = '#cbd5e1';
      tCtx.beginPath();
      tCtx.arc(cx + 2, cy + 2, cr * 0.78, 0, Math.PI * 2);
      tCtx.fill();
      tCtx.fillStyle = '#7c8ca1';
      tCtx.beginPath();
      tCtx.arc(cx + 3, cy + 3, cr * 0.65, 0, Math.PI * 2);
      tCtx.fill();
    }

    // 2) 右半分：宇宙基地メタリック鋼鉄パネル
    for (let y = 0; y < TEX_SIZE; y += 32) {
      for (let x = splitX; x < TEX_SIZE; x += 32) {
        tCtx.fillStyle = (((x / 32) + (y / 32)) % 2 === 0) ? '#1e293b' : '#263449';
        tCtx.fillRect(x, y, 32, 32);
        tCtx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
        tCtx.lineWidth = 1.5;
        tCtx.strokeRect(x + 1, y + 1, 30, 30);
      }
    }

    // 基地と月面の境目（黄黒警戒ライン）
    tCtx.fillStyle = '#facc15';
    tCtx.fillRect(splitX - 5, 0, 10, TEX_SIZE);
    tCtx.fillStyle = '#0f172a';
    for (let y = 0; y < TEX_SIZE; y += 24) {
      tCtx.fillRect(splitX - 5, y, 10, 12);
    }

    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    drawOuterWall(36, '#0f172a');

    // 3) 道路の描き分け：左半分＝月面探査ロード
    tCtx.save();
    tCtx.beginPath();
    tCtx.rect(0, 0, splitX, TEX_SIZE);
    tCtx.clip();

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#e2e8f0';
    tCtx.lineWidth = course.curbWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#38bdf8';
    tCtx.lineWidth = course.curbWidth;
    tCtx.setLineDash([18, 18]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#cbd5e1';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#e2e8f0';
    tCtx.lineWidth = course.roadWidth - 12;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = 'rgba(14, 165, 233, 0.45)';
    tCtx.lineWidth = 3.5;
    tCtx.setLineDash([16, 20]);
    tCtx.stroke();
    tCtx.setLineDash([]);
    tCtx.restore();

    // 4) 道路の描き分け：右半分＝SF宇宙基地デッキロード
    tCtx.save();
    tCtx.beginPath();
    tCtx.rect(splitX, 0, TEX_SIZE - splitX, TEX_SIZE);
    tCtx.clip();

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#06b6d4';
    tCtx.lineWidth = course.curbWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#f97316';
    tCtx.lineWidth = course.curbWidth;
    tCtx.setLineDash([20, 20]);
    tCtx.stroke();
    tCtx.setLineDash([]);

    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#334155';
    tCtx.lineWidth = course.roadWidth;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = '#475569';
    tCtx.lineWidth = course.roadWidth - 10;
    tCtx.stroke();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    tCtx.lineWidth = 4;
    tCtx.setLineDash([22, 18]);
    tCtx.stroke();
    tCtx.setLineDash([]);
    tCtx.restore();

    // 判定マスクは左右シームレスに1本の道として描画
    traceTrackPath(mCtx, trackPoints);
    mCtx.strokeStyle = '#ff0000';
    mCtx.lineWidth = course.curbWidth;
    mCtx.stroke();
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
    drawOuterWall(36, '#14532d');
    drawStandardRoad('#fef3c7', '#92400e', '#b9894c', '#cfa062', 'rgba(255,248,220,0.42)', 20);
  } else if (course.theme === 'meadow') {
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
    drawOuterWall(36, '#4d9c38');
    drawStandardRoad('#ffffff', '#84cc16', '#cfb78d', '#e2cda7', 'rgba(255,255,255,0.6)');
  } else if (course.theme === 'stadium') {
    drawTiles('#a14d12', '#8e410d');
    for (let i = 0; i < 420; i++) {
      const fx = Math.abs(Math.sin(i * 27.13) * 43758.5) % 1 * TEX_SIZE;
      const fy = Math.abs(Math.sin(i * 63.47) * 43758.5) % 1 * TEX_SIZE;
      tCtx.fillStyle = i % 2 === 0 ? 'rgba(254,240,138,0.22)' : 'rgba(120,53,15,0.28)';
      tCtx.fillRect(fx, fy, 5, 5);
    }
    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    drawOuterWall(36, '#451a03');
    drawStandardRoad('#fde047', '#ef4444', '#ca8a04', '#facc15', 'rgba(255,255,255,0.72)', 20);
    tCtx.save();
    traceTrackPath(tCtx, trackPoints);
    tCtx.strokeStyle = 'rgba(180, 83, 9, 0.22)';
    tCtx.lineWidth = course.roadWidth - 22;
    tCtx.setLineDash([6, 18]);
    tCtx.stroke();
    tCtx.setLineDash([]);
    tCtx.restore();
  } else if (course.theme === 'lake') {
    const lakeGrad = tCtx.createLinearGradient(0, 0, TEX_SIZE, TEX_SIZE);
    lakeGrad.addColorStop(0, '#9f1239');
    lakeGrad.addColorStop(0.5, '#be123c');
    lakeGrad.addColorStop(1, '#881337');
    tCtx.fillStyle = lakeGrad;
    tCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    for (let i = 0; i < 340; i++) {
      const wx = Math.abs(Math.sin(i * 17.77) * 43758.5) % 1 * TEX_SIZE;
      const wy = Math.abs(Math.sin(i * 71.33) * 43758.5) % 1 * TEX_SIZE;
      tCtx.fillStyle = i % 3 === 0 ? 'rgba(254,205,211,0.45)' : 'rgba(253,164,175,0.32)';
      tCtx.fillRect(wx, wy, 14 + (i % 14), 3);
    }
    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    drawOuterWall(36, '#4c0519');
    drawStandardRoad('#ffffff', '#fb7185', '#d6c4c9', '#f5eaed', 'rgba(225,29,72,0.35)', 20);
  } else if (course.theme === 'snow') {
    drawTiles('#dbeafe', '#cfe5fb');
    mCtx.fillStyle = '#00ff00';
    mCtx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
    drawOuterWall(36, '#93c5fd');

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

    if (course.plaza) {
      const { cx, cy, rx, ry } = course.plaza;
      tCtx.beginPath();
      tCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      tCtx.fillStyle = '#eef6ff';
      tCtx.fill();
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
