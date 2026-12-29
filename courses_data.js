// ==========================================
// 全4カップ・全12コースのデータ定義・共通ユーティリティ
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
  {
    id: 'mountain_cup',
    cupNumber: 3,
    label: '第3カップ',
    name: 'マウンテンカップ',
    icon: '⛰️',
    cardClass: 'cup-mountain',
    btnClass: 'mountain-btn',
    courseIds: ['pocket_circuit_3', 'happy_stadium', 'ruby_lake'],
    rankThresholds: { S: 155, A: 185, B: 220 },
  },
  {
    id: 'luna_cup',
    cupNumber: 4,
    label: '最終カップ',
    name: 'ルナカップ',
    icon: '🌙',
    cardClass: 'cup-luna',
    btnClass: 'luna-btn',
    courseIds: ['sapphire_highway', 'space_base', 'pocket_circuit_4'],
    rankThresholds: { S: 170, A: 202, B: 240 },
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
    hasCrowdSe: false,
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
      [830, 620], [830, 320], [760, 150], [520, 140], [240, 160],
      [150, 280], [180, 460], [380, 480], [500, 560], [380, 680],
      [190, 720], [230, 860], [520, 880], [780, 850],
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
    hasCrowdSe: false,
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
      [840, 680], [840, 420], [800, 200], [640, 130], [510, 240],
      [420, 360], [300, 170], [140, 210], [140, 420], [250, 560],
      [160, 740], [240, 880], [430, 870], [580, 740], [740, 860], [840, 790],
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
    hasCrowdSe: false,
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
      [820, 660], [820, 340], [760, 160], [540, 140], [300, 170],
      [160, 300], [220, 480], [440, 500], [540, 620], [360, 700],
      [200, 780], [320, 880], [640, 880], [800, 820],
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
    hasCrowdSe: false,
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
      [840, 640], [840, 320], [760, 150], [520, 130], [290, 175],
      [155, 300], [165, 500], [330, 560], [240, 725], [290, 875],
      [510, 885], [690, 860], [820, 780],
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
    hasCrowdSe: false,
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
      [870, 660], [870, 380], [850, 180], [720, 130], [620, 260],
      [500, 140], [370, 270], [230, 140], [125, 230], [140, 410],
      [290, 460], [440, 440], [520, 560], [360, 620], [170, 620],
      [140, 790], [280, 895], [470, 860], [600, 740], [720, 885], [855, 815],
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
    offroadType: 'grass',
    bgmId: null,
    hasCrowdSe: false,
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
    plaza: { cx: 400, cy: 410, rx: 162, ry: 128 },
    plazaSnowmen: [
      [485, 338, 1.08], [368, 318, 1.00], [295, 335, 0.92],
      [535, 375, 0.95], [448, 385, 0.98], [322, 378, 1.18],
      [512, 425, 1.10], [272, 430, 1.00], [368, 448, 0.96],
      [468, 470, 1.15], [262, 488, 0.95], [418, 512, 1.05],
    ],
    controlPoints: [
      [840, 660], [840, 340], [770, 155], [580, 145], [460, 290],
      [400, 410], [310, 520], [165, 580], [165, 760], [290, 875],
      [460, 875], [610, 790], [785, 845], [840, 750],
    ],
  },

  // ==========================================
  // 第3カップ：マウンテンカップ
  // ==========================================
  {
    id: 'pocket_circuit_3',
    cupNumber: 3,
    courseNumber: 1,
    name: 'ポケットサーキット3',
    icon: '🏔️',
    difficulty: '★★☆',
    shortDesc: '高原に続く連続ジグザグ！ドリフト連発の快感',
    theme: 'circuit3',
    offroadType: 'grass',
    bgmId: null,
    hasCrowdSe: false,
    skyColor: '#38bdf8',
    fogColor: '#bae6fd',
    fogNear: 110,
    fogFar: 315,
    hemiSky: '#ffffff',
    hemiGround: '#3f6212',
    hemiIntensity: 1.2,
    dirColor: '#fef9c3',
    dirIntensity: 1.25,
    minimapColor: '#fdba74',
    roadWidth: 82,
    curbWidth: 98,
    boostIndices: [22, 130, 240, 345],
    controlPoints: [
      [875, 690], [875, 360], [855, 165],
      [740, 125], [650, 265], [540, 125], [440, 265], [330, 125], [215, 255],
      [120, 355], [285, 455], [125, 560], [315, 650], [155, 785],
      [295, 895], [435, 760], [555, 895], [680, 755], [810, 880], [875, 800],
    ],
  },
  {
    id: 'happy_stadium',
    cupNumber: 3,
    courseNumber: 2,
    name: 'ハッピースタジアム',
    icon: '🏟️',
    difficulty: '★★★',
    shortDesc: '大歓声の黄色い球場！終盤の特大ジャンプ＆赤リング！',
    theme: 'stadium',
    offroadType: 'grass',
    bgmId: 'happy_stadium',
    hasCrowdSe: true,
    skyColor: '#1e1b4b',
    fogColor: '#312e81',
    fogNear: 105,
    fogFar: 325,
    hemiSky: '#fef08a',
    hemiGround: '#92400e',
    hemiIntensity: 1.28,
    dirColor: '#fffbeb',
    dirIntensity: 1.35,
    minimapColor: '#fde047',
    roadWidth: 88,
    curbWidth: 106,
    boostIndices: [55, 190, 275],
    jumpPadSpecs: [
      { index: 328, launchVy: 25.5, boostSpeed: 75, boostDuration: 1.5 },
    ],
    ringSpecs: [
      { index: 342, height: 8.8, radius: 6.8 },
    ],
    controlPoints: [
      [845, 390], [845, 210], [760, 125], [580, 145], [490, 275],
      [365, 140], [195, 160], [140, 310], [295, 405], [465, 455],
      [440, 595], [240, 560], [145, 690], [260, 865], [490, 815],
      [720, 880], [845, 800], [845, 620],
    ],
  },
  {
    id: 'ruby_lake',
    cupNumber: 3,
    courseNumber: 3,
    name: 'ルビーレイク',
    icon: '💎',
    difficulty: '★★★',
    shortDesc: '雄大な連山を望む茜色の宝石湖！水しぶきを上げて走ろう',
    theme: 'lake',
    offroadType: 'grass',
    bgmId: null,
    hasCrowdSe: false,
    skyColor: '#f43f5e',
    fogColor: '#fda4af',
    fogNear: 95,
    fogFar: 295,
    hemiSky: '#ffe4e6',
    hemiGround: '#881337',
    hemiIntensity: 1.2,
    dirColor: '#fed7aa',
    dirIntensity: 1.3,
    minimapColor: '#fecdd3',
    roadWidth: 88,
    curbWidth: 106,
    boostIndices: [42, 145, 250],
    controlPoints: [
      [835, 650], [835, 340], [770, 160], [550, 135], [310, 155],
      [160, 275], [175, 455], [380, 445], [570, 515], [460, 665],
      [240, 665], [165, 815], [350, 885], [650, 880], [815, 800],
    ],
  },

  // ==========================================
  // 最終カップ（第4カップ）：ルナカップ
  // ==========================================
  {
    id: 'sapphire_highway',
    cupNumber: 4,
    courseNumber: 1,
    name: 'サファイアハイウェイ',
    icon: '🛣️',
    difficulty: '★★☆',
    shortDesc: '曇り空と高層ビル群！無人の高速道路を全開ドライブ',
    theme: 'highway',
    offroadType: 'grass',
    bgmId: null,
    hasCrowdSe: false,
    skyColor: '#64748b',
    fogColor: '#94a3b8',
    fogNear: 95,
    fogFar: 295,
    hemiSky: '#e2e8f0',
    hemiGround: '#1e293b',
    hemiIntensity: 1.12,
    dirColor: '#e2e8f0',
    dirIntensity: 0.98,
    minimapColor: '#60a5fa',
    roadWidth: 96,
    curbWidth: 112,
    boostIndices: [18, 125, 225],
    controlPoints: [
      [850, 680], [850, 290], [780, 140], [520, 130], [240, 145],
      [145, 280], [175, 470], [360, 515], [360, 660], [175, 730],
      [220, 875], [490, 885], [740, 875], [845, 790],
    ],
  },
  {
    id: 'space_base',
    cupNumber: 4,
    courseNumber: 2,
    name: 'うちゅうきち',
    icon: '🚀',
    difficulty: '★★★',
    shortDesc: '曲がり角多めの宇宙基地エリアと青い地球が見える月エリア！',
    theme: 'space',
    offroadType: 'grass',
    bgmId: 'space_base',
    hasCrowdSe: false,
    skyColor: '#050816',
    fogColor: '#0b1129',
    fogNear: 95,
    fogFar: 320,
    hemiSky: '#93c5fd',
    hemiGround: '#1e293b',
    hemiIntensity: 1.12,
    dirColor: '#e0f2fe',
    dirIntensity: 1.25,
    minimapColor: '#38bdf8',
    roadWidth: 82,
    curbWidth: 98,
    splitX: 500, // 右(x>=500): 宇宙基地エリア / 左(x<500): 月エリア
    airlockIndices: [128, 271],
    boostIndices: [52, 175, 255, 340],
    controlPoints: [
      // 宇宙基地エリア前半（右半分：曲がり角多め！）
      [875, 580], [875, 405], [655, 405], [655, 255], [860, 250], [835, 120], [570, 140],
      // 月エリア（左半分：クレーターと青い地球を望む月面！）
      [390, 150], [175, 190], [135, 365], [315, 495], [145, 650], [195, 850], [400, 865],
      // 宇宙基地エリア後半（再びクランク連続でゴールへ！）
      [575, 865], [590, 625], [740, 625], [755, 845], [875, 790],
    ],
  },
  {
    id: 'pocket_circuit_4',
    cupNumber: 4,
    courseNumber: 3,
    name: 'ポケットサーキット4',
    icon: '🏆',
    difficulty: '★★★★',
    isMaxStar: true,
    shortDesc: '唯一の★4！サーキット1・2・3のすべてを合わせ盛りした最終試練',
    theme: 'circuit', // 背景はポケットサーキット1と同じ王道の青空＆芝生！
    offroadType: 'grass',
    bgmId: null,
    hasCrowdSe: false,
    skyColor: '#57c1ff',
    fogColor: '#7dd3fc',
    fogNear: 110,
    fogFar: 310,
    hemiSky: '#ffffff',
    hemiGround: '#4a9e42',
    hemiIntensity: 1.15,
    dirColor: '#fffbe0',
    dirIntensity: 1.2,
    minimapColor: '#fde047',
    roadWidth: 78,
    curbWidth: 94,
    boostIndices: [22, 165, 295, 385, 465],
    controlPoints: [
      // サーキット1：高速ストレート＆第1高速コーナー
      [880, 650], [880, 350], [855, 160],
      // サーキット3：連続ジグザグ地帯
      [740, 120], [655, 250], [555, 120], [460, 250], [355, 120], [240, 235],
      // サーキット2：タイトコーナー＆中央ヘアピン＆連続S字
      [125, 195], [120, 355], [275, 420], [450, 395], [625, 420], [660, 540],
      [480, 545], [345, 610], [165, 560], [125, 725],
      // 1+2+3の総決算：南ジグザグ＆最終シケイン
      [245, 885], [415, 780], [545, 895], [685, 760], [835, 875], [880, 775],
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
