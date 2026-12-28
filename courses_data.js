// ==========================================
// カップ＆全6コースのデータ定義・共通ユーティリティ
// ==========================================

export const WORLD_SIZE = 320;
export const TEX_SIZE = 1024;

export const CUPS = [
  {
    id: 'leaf_cup',
    cupNumber: 1,
    label: '第1カップ',
    name: 'リーフカップ',
    icon: '🍃',
    cardClass: 'cup-leaf',
    btnClass: '',
    courseIds: ['pocket_circuit', 'emerald_forest', 'kurayami_bridge'],
    rankThresholds: { S: 142, A: 168, B: 200 },
  },
  {
    id: 'rain_cup',
    cupNumber: 2,
    label: '第2カップ',
    name: 'レインカップ',
    icon: '🌧️',
    cardClass: 'cup-rain',
    btnClass: 'blue-btn',
    courseIds: ['soyokaze_meadow', 'pocket_circuit_2', 'yukidama_snowfield'],
    rankThresholds: { S: 152, A: 180, B: 215 },
  },
];

export const COURSES = [
  // ==========================================
  // 第1カップ：リーフカップ
  // ==========================================
  {
    id: 'pocket_circuit',
    cupNumber: 1,
    courseNumber: 1,
    name: 'ポケットサーキット1',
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
  },

  // ==========================================
  // 第2カップ：レインカップ
  // ==========================================
  {
    id: 'soyokaze_meadow',
    cupNumber: 2,
    courseNumber: 1,
    name: 'そよかぜそうげん',
    icon: '🌼',
    difficulty: '★☆☆',
    shortDesc: '回る風車と花畑が広がる爽やかな大草原',
    theme: 'meadow',
    offroadType: 'grass',
    bgmId: null,
    skyColor: '#60c8ff',
    fogColor: '#bae6fd',
    fogNear: 120,
    fogFar: 325,
    hemiSky: '#ffffff',
    hemiGround: '#65a30d',
    hemiIntensity: 1.25,
    dirColor: '#fffde7',
    dirIntensity: 1.25,
    minimapColor: '#fef08a',
    roadWidth: 96,
    curbWidth: 112,
    boostIndices: [28, 128, 210],
    controlPoints: [
      [840, 640],
      [840, 320],
      [760, 150],
      [520, 130],
      [290, 175],
      [155, 300],
      [165, 500],
      [330, 560],
      [240, 725],
      [290, 875],
      [510, 885],
      [690, 860],
      [820, 780],
    ],
  },
  {
    id: 'pocket_circuit_2',
    cupNumber: 2,
    courseNumber: 2,
    name: 'ポケットサーキット2',
    icon: '🌈',
    difficulty: '★★☆',
    shortDesc: '虹の架かる雨上がり！クネクネ連続S字＆ヘアピン',
    theme: 'circuit2',
    offroadType: 'grass',
    bgmId: null,
    skyColor: '#3b82f6',
    fogColor: '#93c5fd',
    fogNear: 105,
    fogFar: 310,
    hemiSky: '#e0f2fe',
    hemiGround: '#166534',
    hemiIntensity: 1.15,
    dirColor: '#fff7ed',
    dirIntensity: 1.2,
    minimapColor: '#7dd3fc',
    roadWidth: 84,
    curbWidth: 100,
    boostIndices: [20, 130, 265, 375],
    controlPoints: [
      [870, 660],
      [870, 380],
      [850, 180],
      [720, 130],
      [620, 260],
      [500, 140],
      [370, 270],
      [230, 140],
      [125, 230],
      [140, 410],
      [290, 460],
      [440, 440],
      [520, 560],
      [360, 620],
      [170, 620],
      [140, 790],
      [280, 895],
      [470, 860],
      [600, 740],
      [720, 885],
      [855, 815],
    ],
  },
  {
    id: 'yukidama_snowfield',
    cupNumber: 2,
    courseNumber: 3,
    name: 'ゆきだませつげん',
    icon: '⛄',
    difficulty: '★★★',
    shortDesc: '雪だるまだらけの広場と道端をすり抜ける銀世界！',
    theme: 'snow',
    offroadType: 'grass', // 深い雪（ダート減速）
    bgmId: null,
    skyColor: '#bae6fd',
    fogColor: '#e0f2fe',
    fogNear: 85,
    fogFar: 265,
    hemiSky: '#ffffff',
    hemiGround: '#94a3b8',
    hemiIntensity: 1.25,
    dirColor: '#ffffff',
    dirIntensity: 1.15,
    minimapColor: '#ffffff',
    roadWidth: 88,
    curbWidth: 106,
    boostIndices: [34, 100, 212],
    // 途中に通り抜ける大きな「雪だるま広場」（Canvas座標）
    plaza: {
      cx: 400,
      cy: 410,
      rx: 162,
      ry: 128,
    },
    // 広場の中に配置する雪だるま [canvasX, canvasY, scale]
    plazaSnowmen: [
      [485, 338, 1.08],
      [368, 318, 1.00],
      [295, 335, 0.92],
      [535, 375, 0.95],
      [448, 385, 0.98],
      [322, 378, 1.18],
      [512, 425, 1.10],
      [272, 430, 1.00],
      [368, 448, 0.96],
      [468, 470, 1.15],
      [262, 488, 0.95],
      [418, 512, 1.05],
    ],
    controlPoints: [
      [840, 660],
      [840, 340],
      [770, 155],
      [580, 145],
      [460, 290],
      [400, 410], // 広場のど真ん中を通過！
      [310, 520],
      [165, 580],
      [165, 760],
      [290, 875],
      [460, 875],
      [610, 790],
      [785, 845],
      [840, 750],
    ],
  },
];

export function getCourseById(id) {
  return COURSES.find((c) => c.id === id) || COURSES[0];
}

export function getCupById(id) {
  return CUPS.find((c) => c.id === id) || CUPS[0];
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
export function buildSmoothLoop(pts, subdivisions = 20) {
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

export function traceTrackPath(ctx, trackPoints) {
  ctx.beginPath();
  ctx.moveTo(trackPoints[0].x, trackPoints[0].y);
  for (let i = 1; i < trackPoints.length; i++) {
    ctx.lineTo(trackPoints[i].x, trackPoints[i].y);
  }
  ctx.closePath();
}

// コース切替時のメモリリーク防止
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
