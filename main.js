import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js';
import {
  CUPS,
  COURSES,
  getCourseById,
  worldToCanvas,
  canvasToWorld,
  buildCourseRuntime,
  disposeObject3D,
} from './courses.js?v=2';

// ==========================================
// 1. 基本定数 & 記録保存（localStorage）
// ==========================================
const TOTAL_LAPS = 3;
const STORAGE_KEY = 'super_pocket_kart_records_v2';

// くらやみつりばしBGM（BPM128）の自然ループ位置（秒）
// 0:00〜0:15 がイントロ、0:15〜1:00（ちょうど24小節=45秒）を無限ループ！
const BGM_CANDIDATES = [
  './kurayami_bgm.mp3',
  './kurayami_bgm.wav',
  './kurayami_bgm.m4a',
  './kurayami_bgm.ogg',
];
const BGM_LOOP_START = 15.0;
const BGM_LOOP_END = 60.0;

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        courses: parsed.courses || {},
        cups: parsed.cups || {},
      };
    }
  } catch (_) {}
  return { courses: {}, cups: {} };
}

function saveRecords(rec) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
  } catch (_) {}
}

const records = loadRecords();

function formatTime(sec) {
  if (sec === null || sec === undefined || Number.isNaN(sec)) return '--:--.--';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec * 100) % 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

// ==========================================
// 2. DOM要素の取得
// ==========================================
const canvas = document.getElementById('gameCanvas');
const courseBadge = document.getElementById('courseBadge');
const lapText = document.getElementById('lapText');
const timeText = document.getElementById('timeText');
const speedText = document.getElementById('speedText');
const centerBanner = document.getElementById('centerBanner');

const menuBtn = document.getElementById('menuBtn');
const autoBtn = document.getElementById('autoBtn');
const soundBtn = document.getElementById('soundBtn');
const mmCanvas = document.getElementById('minimap');
const mmCtx = mmCanvas.getContext('2d');

const steerPad = document.getElementById('steerPad');
const leftHalf = document.getElementById('leftHalf');
const rightHalf = document.getElementById('rightHalf');
const backBtn = document.getElementById('backBtn');
const gasBtn = document.getElementById('gasBtn');
const driftBtn = document.getElementById('driftBtn');

const overlay = document.getElementById('overlay');
const menuView = document.getElementById('menuView');
const tabCup = document.getElementById('tabCup');
const tabFree = document.getElementById('tabFree');
const cupPanel = document.getElementById('cupPanel');
const cupList = document.getElementById('cupList');
const freePanel = document.getElementById('freePanel');
const courseList = document.getElementById('courseList');
const bgmStatusEl = document.getElementById('bgmStatus');

const resultView = document.getElementById('resultView');
const resultTitle = document.getElementById('resultTitle');
const resultSub = document.getElementById('resultSub');
const resultDetails = document.getElementById('resultDetails');
const nextCourseBtn = document.getElementById('nextCourseBtn');
const retryBtn = document.getElementById('retryBtn');
const backToMenuBtn = document.getElementById('backToMenuBtn');

// ==========================================
// 3. サウンド＆シームレスBGMループ管理
// ==========================================
let audioCtx = null;
let soundEnabled = true;

let bgmRawBytes = null;       // 事前fetchした音声データ
let bgmDecodedBuffer = null;  // デコード済みAudioBuffer
let bgmFoundUrl = null;
let bgmSource = null;
let bgmGain = null;
let bgmToken = 0;             // 非同期競合・二重再生防止トークン

function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

// 起動時にくらやみつりばしBGMファイルを自動検索して先読みしておく
async function preloadKurayamiBgm() {
  for (const url of BGM_CANDIDATES) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        bgmRawBytes = await res.arrayBuffer();
        bgmFoundUrl = url;
        bgmStatusEl.textContent = `🎵 くらやみつりばしBGM 読み込みOK！ (${url.replace('./', '')})`;
        bgmStatusEl.style.color = '#15803d';
        return;
      }
    } catch (_) {}
  }
  bgmStatusEl.textContent = '🎵 BGMファイル(kurayami_bgm.mp3等)未配置（効果音のみで動作中）';
  bgmStatusEl.style.color = '#64748b';
}
preloadKurayamiBgm();

function stopBgm(fadeSec = 0.25) {
  bgmToken++;
  const src = bgmSource;
  const gain = bgmGain;
  bgmSource = null;
  bgmGain = null;
  if (!src) return;

  try {
    if (gain && audioCtx && fadeSec > 0) {
      const now = audioCtx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      setTimeout(() => {
        try { src.stop(); src.disconnect(); } catch (_) {}
        try { gain.disconnect(); } catch (_) {}
      }, Math.ceil(fadeSec * 1000) + 40);
    } else {
      src.stop();
      src.disconnect();
      if (gain) gain.disconnect();
    }
  } catch (_) {}
}

async function startBgmForCourse(course) {
  stopBgm(0.15);
  if (course.bgmId !== 'kurayami') return;

  const myToken = ++bgmToken;
  initAudio();
  if (!audioCtx) return;

  // まだ先読みが終わっていない場合は再確認
  if (!bgmDecodedBuffer && !bgmRawBytes) {
    await preloadKurayamiBgm();
  }
  if (myToken !== bgmToken) return;
  if (!bgmDecodedBuffer && !bgmRawBytes) return;

  try {
    if (!bgmDecodedBuffer) {
      // slice(0)でArrayBufferの再利用安全性を確保
      bgmDecodedBuffer = await audioCtx.decodeAudioData(bgmRawBytes.slice(0));
    }
    if (myToken !== bgmToken) return;

    const src = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    src.buffer = bgmDecodedBuffer;
    src.loop = true;

    // 曲長が十分ある場合は 0:15〜1:00 のBPM128グリッドで自然ループ！
    if (bgmDecodedBuffer.duration > 55) {
      src.loopStart = BGM_LOOP_START;
      src.loopEnd = Math.min(BGM_LOOP_END, bgmDecodedBuffer.duration - 0.04);
    } else {
      src.loopStart = 0;
      src.loopEnd = bgmDecodedBuffer.duration;
    }

    const now = audioCtx.currentTime;
    const targetVol = soundEnabled ? 0.55 : 0.0001;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(targetVol, now + 0.35);

    src.connect(gain);
    gain.connect(audioCtx.destination);
    // 最初は 0:00 のイントロから再生開始！
    src.start(0, 0);

    bgmSource = src;
    bgmGain = gain;
  } catch (_) {
    // デコード失敗時はゲームを止めずにSEのみで継続
  }
}

function updateBgmMute() {
  if (!bgmGain || !audioCtx) return;
  const now = audioCtx.currentTime;
  bgmGain.gain.cancelScheduledValues(now);
  bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
  bgmGain.gain.linearRampToValueAtTime(soundEnabled ? 0.55 : 0.0001, now + 0.12);
}

// 効果音（Web Audio API）
function playTone(freq, endFreq, duration, type = 'square', vol = 0.12) {
  if (!soundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

const sfx = {
  jump: () => playTone(260, 520, 0.14, 'triangle', 0.18),
  boost: () => {
    playTone(320, 920, 0.28, 'sawtooth', 0.12);
    setTimeout(() => playTone(480, 1200, 0.22, 'triangle', 0.12), 70);
  },
  bump: () => playTone(140, 60, 0.15, 'sawtooth', 0.16),
  fall: () => playTone(520, 110, 0.5, 'triangle', 0.16),
  respawn: () => {
    playTone(330, 660, 0.15, 'sine', 0.16);
    setTimeout(() => playTone(660, 880, 0.14, 'sine', 0.14), 90);
  },
  count: () => playTone(440, 440, 0.16, 'square', 0.12),
  go: () => playTone(880, 1040, 0.4, 'square', 0.15),
  lap: () => {
    playTone(587, 587, 0.1, 'square', 0.12);
    setTimeout(() => playTone(880, 880, 0.25, 'square', 0.14), 100);
  },
  finish: () => {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => playTone(f, f, 0.2, 'square', 0.13), i * 110);
    });
  },
};

// ==========================================
// 4. Three.js シーン & カートモデル構築
// ==========================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#57c1ff');
scene.fog = new THREE.Fog('#7dd3fc', 110, 310);

const camera = new THREE.PerspectiveCamera(
  62,
  window.innerWidth / window.innerHeight,
  0.5,
  480
);

const hemiLight = new THREE.HemisphereLight('#ffffff', '#4a9e42', 1.15);
scene.add(hemiLight);
const dirLight = new THREE.DirectionalLight('#fffbe0', 1.2);
dirLight.position.set(80, 140, 60);
scene.add(dirLight);

// カート3Dモデル（夜コースでも見やすい光るテールランプ付き！）
const kartRoot = new THREE.Group();
const kartVisual = new THREE.Group();
kartRoot.add(kartVisual);

const redMat = new THREE.MeshLambertMaterial({ color: '#ef233c' });
const whiteMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
const darkMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
const skinMat = new THREE.MeshLambertMaterial({ color: '#ffcdb2' });
const blueMat = new THREE.MeshLambertMaterial({ color: '#2563eb' });
const metalMat = new THREE.MeshLambertMaterial({ color: '#94a3b8' });
const tailGlowMat = new THREE.MeshBasicMaterial({ color: '#ff2a54' });

const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 3.3), redMat);
chassis.position.set(0, 0.65, 0);
kartVisual.add(chassis);

const nose = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.1), whiteMat);
nose.position.set(0, 0.58, -1.9);
kartVisual.add(nose);

const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 0.65), whiteMat);
wing.position.set(0, 1.45, 1.5);
kartVisual.add(wing);

const pipeGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.9, 8);
const tailGeo = new THREE.BoxGeometry(0.36, 0.22, 0.14);
for (const px of [-0.55, 0.55]) {
  const pipe = new THREE.Mesh(pipeGeo, metalMat);
  pipe.rotation.x = Math.PI / 2 - 0.3;
  pipe.position.set(px, 0.95, 1.75);
  kartVisual.add(pipe);

  const tail = new THREE.Mesh(tailGeo, tailGlowMat);
  tail.position.set(px * 1.35, 0.72, 1.66);
  kartVisual.add(tail);
}

const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.42, 12);
wheelGeo.rotateZ(Math.PI / 2);
const frontWheels = [];
const wheelPositions = [
  [-1.18, 0.48, -1.15, true],
  [1.18, 0.48, -1.15, true],
  [-1.25, 0.52, 1.05, false],
  [1.25, 0.52, 1.05, false],
];
for (const [wx, wy, wz, isFront] of wheelPositions) {
  const w = new THREE.Mesh(wheelGeo, darkMat);
  w.position.set(wx, wy, wz);
  if (!isFront) w.scale.set(1.1, 1.1, 1.1);
  kartVisual.add(w);
  if (isFront) frontWheels.push(w);
}

const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.75), blueMat);
bodyMesh.position.set(0, 1.35, 0.15);
const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), skinMat);
headMesh.position.set(0, 2.15, 0.1);
const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), redMat);
capTop.position.set(0, 2.22, 0.1);
const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.55), redMat);
capBrim.position.set(0, 2.25, -0.45);
kartVisual.add(bodyMesh, headMesh, capTop, capBrim);

const shadowMesh = new THREE.Mesh(
  new THREE.CircleGeometry(1.75, 16),
  new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.38 })
);
shadowMesh.rotation.x = -Math.PI / 2;
shadowMesh.position.y = 0.08;
kartRoot.add(shadowMesh);

scene.add(kartRoot);

// ==========================================
// 5. パーティクル管理（火花・ダート・ターボ）
// ==========================================
const particles = [];
const partGeo = new THREE.BoxGeometry(0.38, 0.38, 0.38);

function spawnParticle(x, y, z, color, vx, vy, vz, life = 0.35) {
  const mat = new THREE.MeshBasicMaterial({ color });
  const mesh = new THREE.Mesh(partGeo, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  particles.push({ mesh, vx, vy, vz, life, maxLife: life });
}

function clearParticles() {
  for (const p of particles) {
    scene.remove(p.mesh);
    p.mesh.material.dispose();
  }
  particles.length = 0;
}

// ==========================================
// 6. 入力管理（スマホマルチタッチ＋キーボード）
// ==========================================
let autoGas = true;
let touchSteer = 0;
let touchDrift = false;
let touchBack = false;
let touchGas = false;
let driftJustPressed = false;
let steerPointerId = null;

function updateSteerVisual() {
  leftHalf.classList.toggle('lit', touchSteer < -0.15);
  rightHalf.classList.toggle('lit', touchSteer > 0.15);
}

function resetInputs() {
  steerPointerId = null;
  touchSteer = 0;
  touchDrift = false;
  touchBack = false;
  touchGas = false;
  driftJustPressed = false;
  updateSteerVisual();
  driftBtn.classList.remove('pressed');
  backBtn.classList.remove('pressed');
  gasBtn.classList.remove('pressed');
}

function updateSteerFromX(clientX) {
  const rect = steerPad.getBoundingClientRect();
  const center = rect.left + rect.width / 2;
  const raw = (clientX - center) / (rect.width * 0.28);
  touchSteer = Math.max(-1, Math.min(1, raw));
  updateSteerVisual();
}

steerPad.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  steerPointerId = e.pointerId;
  try { steerPad.setPointerCapture(e.pointerId); } catch (_) {}
  updateSteerFromX(e.clientX);
});
steerPad.addEventListener('pointermove', (e) => {
  if (e.pointerId === steerPointerId) updateSteerFromX(e.clientX);
});
const endSteer = (e) => {
  if (e.pointerId === steerPointerId) {
    steerPointerId = null;
    touchSteer = 0;
    updateSteerVisual();
  }
};
steerPad.addEventListener('pointerup', endSteer);
steerPad.addEventListener('pointercancel', endSteer);

function bindHoldBtn(el, onChange, onPressOnce) {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    el.classList.add('pressed');
    onChange(true);
    if (onPressOnce) onPressOnce();
  });
  const release = () => {
    el.classList.remove('pressed');
    onChange(false);
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
}

bindHoldBtn(driftBtn, (v) => { touchDrift = v; }, () => { driftJustPressed = true; });
bindHoldBtn(backBtn, (v) => { touchBack = v; });
bindHoldBtn(gasBtn, (v) => { touchGas = v; });

autoBtn.addEventListener('click', () => {
  autoGas = !autoGas;
  autoBtn.textContent = autoGas ? 'AUTO: ON' : 'AUTO: OFF';
  autoBtn.classList.toggle('active', autoGas);
  gasBtn.style.display = autoGas ? 'none' : 'flex';
});

soundBtn.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
  soundBtn.classList.toggle('active', soundEnabled);
  updateBgmMute();
});

const keys = {};
window.addEventListener('keydown', (e) => {
  if ((e.code === 'Space' || e.code === 'ShiftLeft') && !keys[e.code]) {
    driftJustPressed = true;
  }
  keys[e.code] = true;
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// ==========================================
// 7. コースロード・レース＆カップ進行管理
// ==========================================
let currentRuntime = null;
let gamePhase = 'menu'; // 'menu' | 'countdown' | 'racing' | 'finish'
let raceTime = 0;
let currentLap = 1;
let passedSection = 0;

let countdownTimers = [];
let bannerTimer = null;

// カップ戦／フリーランの進行状態
const session = {
  mode: 'cup',       // 'cup' | 'free'
  cupId: CUPS[0].id,
  cupCourseIdx: 0,
  cupTimes: [],      // 各コースのクリアタイム
  courseId: COURSES[0].id,
};

const kart = {
  x: 0,
  z: 0,
  y: 0,
  vy: 0,
  angle: 0,
  speed: 0,
  driftDir: 0,
  driftCharge: 0,
  boostTimer: 0,
  visualSlide: 0,
  bumpCooldown: 0,
  falling: false,
  fallTimer: 0,
  respawnGrace: 0,
  lastSafeIdx: 0,
};

const camState = { x: 0, z: 0, angle: 0 };

function clearCountdown() {
  for (const id of countdownTimers) clearTimeout(id);
  countdownTimers = [];
}

function showBanner(text, duration = 850) {
  if (bannerTimer) clearTimeout(bannerTimer);
  centerBanner.textContent = text;
  centerBanner.style.transform = 'translate(-50%, -50%) scale(1.15)';
  setTimeout(() => {
    centerBanner.style.transform = 'translate(-50%, -50%) scale(1)';
  }, 80);
  if (duration > 0) {
    bannerTimer = setTimeout(() => {
      centerBanner.textContent = '';
    }, duration);
  }
}

function loadCourse(courseId) {
  clearParticles();

  if (currentRuntime && currentRuntime.worldGroup) {
    scene.remove(currentRuntime.worldGroup);
    disposeObject3D(currentRuntime.worldGroup);
  }

  currentRuntime = buildCourseRuntime(courseId, renderer);
  const c = currentRuntime.course;
  scene.add(currentRuntime.worldGroup);

  // コースの空・霧・太陽光を切り替え
  scene.background.set(c.skyColor);
  scene.fog.color.set(c.fogColor);
  scene.fog.near = c.fogNear;
  scene.fog.far = c.fogFar;
  hemiLight.color.set(c.hemiSky);
  hemiLight.groundColor.set(c.hemiGround);
  hemiLight.intensity = c.hemiIntensity;
  dirLight.color.set(c.dirColor);
  dirLight.intensity = c.dirIntensity;

  session.courseId = c.id;
  resetKartToStart();
}

function resetKartToStart() {
  if (!currentRuntime) return;
  kart.x = currentRuntime.startWorld.x;
  kart.z = currentRuntime.startWorld.z;
  kart.y = 0;
  kart.vy = 0;
  kart.angle = currentRuntime.startAngle;
  kart.speed = 0;
  kart.driftDir = 0;
  kart.driftCharge = 0;
  kart.boostTimer = 0;
  kart.visualSlide = 0;
  kart.bumpCooldown = 0;
  kart.falling = false;
  kart.fallTimer = 0;
  kart.respawnGrace = 0;
  kart.lastSafeIdx = 0;

  kartVisual.rotation.set(0, 0, 0);
  shadowMesh.visible = true;

  camState.angle = kart.angle;
  camState.x = kart.x + Math.sin(kart.angle) * 14;
  camState.z = kart.z + Math.cos(kart.angle) * 14;

  raceTime = 0;
  currentLap = 1;
  passedSection = 0;

  const c = currentRuntime.course;
  if (session.mode === 'cup') {
    courseBadge.textContent = `CUP ${c.cupNumber}-${c.courseNumber} ${c.name}`;
  } else {
    courseBadge.textContent = `${c.icon} ${c.name}`;
  }
  lapText.textContent = `LAP 1 / ${TOTAL_LAPS}`;
  timeText.textContent = '00:00.00';
}

function startRace(courseId) {
  initAudio();
  clearCountdown();
  resetInputs();

  overlay.classList.add('hidden');
  menuView.classList.add('hidden');
  resultView.classList.add('hidden');

  loadCourse(courseId);
  gamePhase = 'countdown';

  // カウントダウン開始と同時にくらやみつりばしBGMのイントロを流し始める！
  startBgmForCourse(currentRuntime.course);

  showBanner('3', 850);
  sfx.count();
  countdownTimers.push(setTimeout(() => { showBanner('2', 850); sfx.count(); }, 950));
  countdownTimers.push(setTimeout(() => { showBanner('1', 850); sfx.count(); }, 1900));
  countdownTimers.push(setTimeout(() => {
    gamePhase = 'racing';
    showBanner('GO!!', 900);
    sfx.go();
  }, 2850));
}

// ==========================================
// 8. メニュー＆リザルト画面の描画
// ==========================================
function renderMenu() {
  // カップ一覧
  cupList.innerHTML = '';
  for (const cup of CUPS) {
    const bestCup = records.cups[cup.id];
    const div = document.createElement('div');
    div.className = 'cup-card';

    const pillsHtml = cup.courseIds.map((cid, idx) => {
      const c = getCourseById(cid);
      const b = records.courses[cid];
      return `
        <div class="course-pill">
          <span>${idx + 1}. ${c.icon} ${c.name}</span>
          <span style="font-size:11px; color:#64748b;">${b ? formatTime(b) : c.difficulty}</span>
        </div>
      `;
    }).join('');

    div.innerHTML = `
      <div class="cup-header">
        <div class="cup-name">${cup.icon} ${cup.label}：${cup.name}</div>
        <div class="cup-best">BEST ${formatTime(bestCup)}</div>
      </div>
      <div class="cup-course-pills">${pillsHtml}</div>
      <button class="primary-btn" data-cup-id="${cup.id}">🏆 カップをスタート！</button>
    `;

    div.querySelector('button').addEventListener('click', () => {
      session.mode = 'cup';
      session.cupId = cup.id;
      session.cupCourseIdx = 0;
      session.cupTimes = [];
      startRace(cup.courseIds[0]);
    });
    cupList.appendChild(div);
  }

  // コース個別一覧
  courseList.innerHTML = '';
  for (const c of COURSES) {
    const best = records.courses[c.id];
    const btn = document.createElement('button');
    btn.className = 'course-item';
    btn.innerHTML = `
      <div>
        <div class="course-item-title">${c.icon} ${c.cupNumber}-${c.courseNumber} ${c.name}</div>
        <div class="course-item-meta">${c.difficulty} ｜ ${c.shortDesc}</div>
        <div class="course-item-meta" style="color:#b45309; font-weight:800;">BEST: ${formatTime(best)}</div>
      </div>
      <span class="course-play-badge">走る ▶</span>
    `;
    btn.addEventListener('click', () => {
      session.mode = 'free';
      startRace(c.id);
    });
    courseList.appendChild(btn);
  }
}

function openMenu() {
  clearCountdown();
  resetInputs();
  stopBgm(0.3);
  centerBanner.textContent = '';
  gamePhase = 'menu';

  renderMenu();
  menuView.classList.remove('hidden');
  resultView.classList.add('hidden');
  overlay.classList.remove('hidden');
}

function showFinishResult() {
  const c = currentRuntime.course;

  // コース別ベスト更新チェック
  const prevBest = records.courses[c.id];
  let isNewCourseBest = false;
  if (prevBest === undefined || raceTime < prevBest) {
    records.courses[c.id] = raceTime;
    saveRecords(records);
    isNewCourseBest = true;
  }

  if (session.mode === 'cup') {
    const cup = CUPS.find((x) => x.id === session.cupId) || CUPS[0];
    session.cupTimes[session.cupCourseIdx] = raceTime;
    const isLastCourse = session.cupCourseIdx >= cup.courseIds.length - 1;

    if (!isLastCourse) {
      const nextCourse = getCourseById(cup.courseIds[session.cupCourseIdx + 1]);
      resultTitle.textContent = `🏁 第${session.cupCourseIdx + 1}コース クリア！`;
      resultSub.innerHTML = `<div style="font-weight:800; color:#334155;">${c.icon} ${c.name}</div>`;
      resultDetails.innerHTML = `
        <div class="result-row"><span>クリアタイム</span><span>${formatTime(raceTime)} ${isNewCourseBest ? '✨NEW!' : ''}</span></div>
        <div class="result-row"><span>自己ベスト</span><span>${formatTime(records.courses[c.id])}</span></div>
        <div class="result-row"><span>次のコース</span><span>${nextCourse.icon} ${nextCourse.name}</span></div>
      `;
      nextCourseBtn.textContent = `次のコースへ進む！ ▶ (${nextCourse.name})`;
      nextCourseBtn.classList.remove('hidden');
      retryBtn.textContent = 'このコースをやり直す';
    } else {
      // カップ全3コース制覇！
      const totalSec = session.cupTimes.reduce((sum, t) => sum + t, 0);
      const prevCupBest = records.cups[cup.id];
      let isNewCupBest = false;
      if (prevCupBest === undefined || totalSec < prevCupBest) {
        records.cups[cup.id] = totalSec;
        saveRecords(records);
        isNewCupBest = true;
      }

      let rank = 'C';
      if (totalSec <= cup.rankThresholds.S) rank = 'S';
      else if (totalSec <= cup.rankThresholds.A) rank = 'A';
      else if (totalSec <= cup.rankThresholds.B) rank = 'B';

      resultTitle.textContent = `🏆 ${cup.name} 制覇！！`;
      resultSub.innerHTML = `<div class="rank-badge">RANK ${rank}</div>`;

      const rows = cup.courseIds.map((cid, idx) => {
        const courseObj = getCourseById(cid);
        return `<div class="result-row"><span>${idx + 1}. ${courseObj.icon} ${courseObj.name}</span><span>${formatTime(session.cupTimes[idx])}</span></div>`;
      }).join('');

      resultDetails.innerHTML = `
        ${rows}
        <div class="result-row" style="color:#dc2626; font-size:16px; margin-top:4px;">
          <span>合計タイム</span>
          <span>${formatTime(totalSec)} ${isNewCupBest ? '✨NEW!' : ''}</span>
        </div>
        <div class="result-row"><span>カップ自己ベスト</span><span>${formatTime(records.cups[cup.id])}</span></div>
      `;
      nextCourseBtn.classList.add('hidden');
      retryBtn.textContent = '🏆 もういちどカップに挑戦！';
    }
  } else {
    // フリーラン結果
    resultTitle.textContent = '🏁 ゴール！！';
    resultSub.innerHTML = `<div style="font-weight:800; color:#334155;">${c.icon} ${c.name}</div>`;
    resultDetails.innerHTML = `
      <div class="result-row"><span>クリアタイム</span><span>${formatTime(raceTime)} ${isNewCourseBest ? '✨NEW!' : ''}</span></div>
      <div class="result-row"><span>自己ベスト</span><span>${formatTime(records.courses[c.id])}</span></div>
    `;
    nextCourseBtn.classList.add('hidden');
    retryBtn.textContent = 'もういちど走る！';
  }

  menuView.classList.add('hidden');
  resultView.classList.remove('hidden');
  overlay.classList.remove('hidden');
}

// タブ＆ボタンイベント
tabCup.addEventListener('click', () => {
  tabCup.classList.add('active');
  tabFree.classList.remove('active');
  cupPanel.classList.remove('hidden');
  freePanel.classList.add('hidden');
});
tabFree.addEventListener('click', () => {
  tabFree.classList.add('active');
  tabCup.classList.remove('active');
  freePanel.classList.remove('hidden');
  cupPanel.classList.add('hidden');
});

menuBtn.addEventListener('click', openMenu);
backToMenuBtn.addEventListener('click', openMenu);

nextCourseBtn.addEventListener('click', () => {
  const cup = CUPS.find((x) => x.id === session.cupId) || CUPS[0];
  session.cupCourseIdx++;
  if (session.cupCourseIdx < cup.courseIds.length) {
    startRace(cup.courseIds[session.cupCourseIdx]);
  }
});

retryBtn.addEventListener('click', () => {
  if (session.mode === 'cup') {
    const cup = CUPS.find((x) => x.id === session.cupId) || CUPS[0];
    if (session.cupCourseIdx >= cup.courseIds.length - 1 && nextCourseBtn.classList.contains('hidden')) {
      // カップ全制覇後の再挑戦は第1コースから
      session.cupCourseIdx = 0;
      session.cupTimes = [];
      startRace(cup.courseIds[0]);
      return;
    }
  }
  startRace(session.courseId);
});

// ==========================================
// 9. ラップ進行・落下復帰・物理更新ループ
// ==========================================
function triggerFallOut() {
  kart.falling = true;
  kart.fallTimer = 0;
  kart.vy = -5;
  kart.speed *= 0.45;
  kart.driftDir = 0;
  kart.driftCharge = 0;
  kart.boostTimer = 0;
  shadowMesh.visible = false;
  sfx.fall();
  showBanner('コースアウト！', 850);
}

function respawnOnBridge() {
  const pts = currentRuntime.trackPoints;
  const idx = kart.lastSafeIdx % pts.length;
  const pA = canvasToWorld(pts[idx].x, pts[idx].y);
  const pB = canvasToWorld(pts[(idx + 1) % pts.length].x, pts[(idx + 1) % pts.length].y);

  kart.x = pA.x;
  kart.z = pA.z;
  kart.y = 5.5;
  kart.vy = 0;
  kart.angle = Math.atan2(-(pB.x - pA.x), -(pB.z - pA.z));
  kart.speed = 10;
  kart.falling = false;
  kart.fallTimer = 0;
  kart.respawnGrace = 0.45;
  kartVisual.rotation.set(0, 0, 0);
  shadowMesh.visible = true;
  camState.angle = kart.angle;
  sfx.respawn();
}

function updateLapProgress(nearestIdx) {
  const totalPts = currentRuntime.trackPoints.length;
  const section = Math.floor((nearestIdx / totalPts) * 4); // 0, 1, 2, 3

  if (section === passedSection + 1) {
    passedSection = section;
  } else if (passedSection === 3 && section === 0) {
    passedSection = 0;
    currentLap++;
    if (currentLap > TOTAL_LAPS) {
      gamePhase = 'finish';
      resetInputs();
      stopBgm(0.6);
      sfx.finish();
      showBanner('FINISH!!', 1400);
      countdownTimers.push(setTimeout(() => {
        showFinishResult();
      }, 1250));
    } else {
      lapText.textContent = `LAP ${currentLap} / ${TOTAL_LAPS}`;
      sfx.lap();
      showBanner(currentLap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${currentLap}!`, 1150);
    }
  }
}

function drawMinimap() {
  mmCtx.clearRect(0, 0, 128, 128);
  if (!currentRuntime) return;
  currentRuntime.drawMinimapTrack(mmCtx);

  mmCtx.save();
  mmCtx.scale(128 / 1024, 128 / 1024);
  const p = worldToCanvas(kart.x, kart.z);
  mmCtx.fillStyle = '#ff1744';
  mmCtx.strokeStyle = '#ffffff';
  mmCtx.lineWidth = 18;
  mmCtx.beginPath();
  mmCtx.arc(p.x, p.y, 44, 0, Math.PI * 2);
  mmCtx.fill();
  mmCtx.stroke();
  mmCtx.restore();
}

function update(dt) {
  if (!currentRuntime) return;

  let steerInput = touchSteer;
  if (keys['ArrowLeft'] || keys['KeyA']) steerInput = -1;
  if (keys['ArrowRight'] || keys['KeyD']) steerInput = 1;

  const isBack = touchBack || keys['ArrowDown'] || keys['KeyS'];
  const isGas = (autoGas && !isBack) || touchGas || keys['ArrowUp'] || keys['KeyW'];
  const isDriftHeld = touchDrift || keys['Space'] || keys['ShiftLeft'];

  if (gamePhase === 'racing') {
    raceTime += dt;
    timeText.textContent = formatTime(raceTime);

    if (kart.respawnGrace > 0) kart.respawnGrace -= dt;

    if (kart.falling) {
      // 奈落への落下アニメーション → 自動復帰
      kart.fallTimer += dt;
      kart.y += kart.vy * dt;
      kart.vy -= 36 * dt;
      kart.x += -Math.sin(kart.angle) * kart.speed * 0.4 * dt;
      kart.z += -Math.cos(kart.angle) * kart.speed * 0.4 * dt;
      kartVisual.rotation.x += 5.5 * dt;
      kartVisual.rotation.z += 4.2 * dt;

      if (kart.fallTimer >= 0.85) {
        respawnOnBridge();
      }
      driftJustPressed = false;
    } else {
      const surface = currentRuntime.getSurfaceType(kart.x, kart.z);
      const nearest = currentRuntime.findNearestTrackPoint(kart.x, kart.z);

      // 安全な路面上にいるときだけ復帰ポイントを記録
      if (surface === 'road' || surface === 'boost') {
        kart.lastSafeIdx = nearest.index;
      }

      // くらやみつりばし：橋から完全に落ちた判定
      if (surface === 'abyss' && kart.y <= 0.15 && kart.respawnGrace <= 0) {
        triggerFallOut();
      } else {
        // ダッシュパネル判定
        if (surface === 'boost' && kart.boostTimer < 0.8) {
          kart.boostTimer = 1.15;
          sfx.boost();
        }

        // ジャンプ & ドリフト開始
        if (driftJustPressed && kart.y === 0) {
          kart.vy = 11.5;
          sfx.jump();
          if (kart.speed > 22 && Math.abs(steerInput) > 0.15) {
            kart.driftDir = steerInput < 0 ? 1 : -1;
            kart.driftCharge = 0;
          }
        }
        driftJustPressed = false;

        // ドリフト継続・ミニターボ発動
        if (kart.driftDir !== 0) {
          if (!isDriftHeld || kart.speed < 16) {
            if (kart.driftCharge > 1.55) {
              kart.boostTimer = Math.max(kart.boostTimer, 1.05);
              sfx.boost();
            } else if (kart.driftCharge > 0.7) {
              kart.boostTimer = Math.max(kart.boostTimer, 0.55);
              sfx.boost();
            }
            kart.driftDir = 0;
            kart.driftCharge = 0;
          } else {
            kart.driftCharge += dt;
          }
        } else if (isDriftHeld && kart.y === 0 && kart.speed > 26 && Math.abs(steerInput) > 0.4) {
          kart.driftDir = steerInput < 0 ? 1 : -1;
          kart.driftCharge = 0;
        }

        // スピード計算
        let maxSpeed = 52;
        let accel = 34;
        if (surface === 'grass' && kart.boostTimer <= 0) {
          maxSpeed = 24;
          accel = 18;
        } else if (surface === 'curb') {
          maxSpeed = 48;
        }
        if (kart.boostTimer > 0) {
          kart.boostTimer -= dt;
          maxSpeed = 76;
          accel = 95;
        }

        if (isBack) {
          kart.speed -= 52 * dt;
          if (kart.speed < -16) kart.speed = -16;
        } else if (isGas) {
          if (kart.speed < maxSpeed) {
            kart.speed = Math.min(maxSpeed, kart.speed + accel * dt);
          } else {
            kart.speed = Math.max(maxSpeed, kart.speed - 38 * dt);
          }
        } else {
          kart.speed *= Math.pow(0.25, dt);
        }

        // ハンドル回転
        const speedFactor = Math.min(1, Math.abs(kart.speed) / 14);
        const dirSign = kart.speed >= 0 ? 1 : -1;
        if (kart.driftDir !== 0) {
          const turnRate = (kart.driftDir * 1.45 - steerInput * 1.05) * speedFactor;
          kart.angle += turnRate * dt;
        } else {
          kart.angle -= steerInput * 2.15 * speedFactor * dirSign * dt;
        }

        // 移動＆壁判定
        const fx = -Math.sin(kart.angle);
        const fz = -Math.cos(kart.angle);
        const nextX = kart.x + fx * kart.speed * dt;
        const nextZ = kart.z + fz * kart.speed * dt;

        if (kart.bumpCooldown > 0) kart.bumpCooldown -= dt;

        if (currentRuntime.getSurfaceType(nextX, nextZ) === 'wall') {
          kart.x -= Math.sign(kart.x) * 1.2;
          kart.z -= Math.sign(kart.z) * 1.2;
          kart.speed *= -0.35;
          if (kart.bumpCooldown <= 0) {
            sfx.bump();
            kart.bumpCooldown = 0.25;
          }
        } else {
          kart.x = nextX;
          kart.z = nextZ;
        }

        // ジャンプ重力
        if (kart.y > 0 || kart.vy > 0) {
          kart.y += kart.vy * dt;
          kart.vy -= 42 * dt;
          if (kart.y <= 0) {
            kart.y = 0;
            kart.vy = 0;
          }
        }

        // パーティクル演出
        if (kart.y === 0) {
          if (kart.driftDir !== 0 && kart.driftCharge > 0.25) {
            const sparkColor = kart.driftCharge > 1.55 ? '#ff6d00' : (kart.driftCharge > 0.7 ? '#38bdf8' : '#ffffff');
            spawnParticle(
              kart.x - fx * 1.4 + (Math.random() - 0.5) * 1.4,
              0.4,
              kart.z - fz * 1.4 + (Math.random() - 0.5) * 1.4,
              sparkColor,
              (Math.random() - 0.5) * 6,
              3 + Math.random() * 4,
              (Math.random() - 0.5) * 6,
              0.24
            );
          } else if (surface === 'grass' && Math.abs(kart.speed) > 10 && Math.random() < 0.5) {
            const dustColor = currentRuntime.course.theme === 'forest' ? '#86efac' : '#a3e635';
            spawnParticle(
              kart.x - fx * 1.3 + (Math.random() - 0.5) * 1.2,
              0.3,
              kart.z - fz * 1.3 + (Math.random() - 0.5) * 1.2,
              dustColor,
              (Math.random() - 0.5) * 3,
              2.5,
              (Math.random() - 0.5) * 3,
              0.3
            );
          } else if (kart.boostTimer > 0) {
            spawnParticle(
              kart.x - fx * 1.8,
              0.8,
              kart.z - fz * 1.8,
              Math.random() < 0.5 ? '#fde047' : '#ff3d00',
              -fx * 8 + (Math.random() - 0.5) * 3,
              1.5,
              -fz * 8 + (Math.random() - 0.5) * 3,
              0.2
            );
          }
        }

        updateLapProgress(nearest.index);
      }
    }
  } else {
    driftJustPressed = false;
    if (gamePhase === 'finish') {
      kart.speed *= Math.pow(0.2, dt);
      kart.x += -Math.sin(kart.angle) * kart.speed * dt;
      kart.z += -Math.cos(kart.angle) * kart.speed * dt;
    } else if (gamePhase === 'menu') {
      // メニュー表示中は背景カメラがゆっくりコースを眺める演出
      camState.angle += dt * 0.2;
    }
  }

  // カート3Dモデル更新
  kartRoot.position.set(kart.x, 0, kart.z);
  kartRoot.rotation.y = kart.angle;
  kartVisual.position.y = kart.y;

  if (!kart.falling) {
    const targetSlide = kart.driftDir !== 0 ? kart.driftDir * 0.38 : -steerInput * 0.08;
    kart.visualSlide += (targetSlide - kart.visualSlide) * Math.min(1, dt * 10);
    kartVisual.rotation.x = 0;
    kartVisual.rotation.y = kart.visualSlide;
    kartVisual.rotation.z = steerInput * 0.09;
    shadowMesh.scale.setScalar(Math.max(0.55, 1 - Math.max(0, kart.y) * 0.12));
  }

  for (const fw of frontWheels) {
    fw.rotation.y = -steerInput * 0.45;
  }

  // パーティクル更新
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mesh.material.dispose();
      particles.splice(i, 1);
    } else {
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 14 * dt;
      p.mesh.scale.setScalar(p.life / p.maxLife);
    }
  }

  // カメラ追従
  if (gamePhase === 'menu') {
    camera.position.set(
      kart.x + Math.sin(camState.angle) * 18,
      9.5,
      kart.z + Math.cos(camState.angle) * 18
    );
    camera.lookAt(kart.x, 1.8, kart.z);
  } else {
    let angleDiff = kart.angle - camState.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    camState.angle += angleDiff * Math.min(1, dt * 6.5);

    const camDist = 11.5;
    const camHeight = 5.4;
    const lookY = kart.falling ? Math.max(-10, kart.y) : 1.8;
    camera.position.set(
      kart.x + Math.sin(camState.angle) * camDist,
      camHeight + Math.max(0, kart.y) * 0.25,
      kart.z + Math.cos(camState.angle) * camDist
    );
    camera.lookAt(
      kart.x - Math.sin(camState.angle) * 14,
      lookY,
      kart.z - Math.cos(camState.angle) * 14
    );

    const targetFov = kart.boostTimer > 0 ? 74 : 62 + (Math.abs(kart.speed) / 52) * 5;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
  }

  speedText.textContent = `${Math.round(Math.abs(kart.speed) * 2.2)} km/h`;
  drawMinimap();
}

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  renderer.render(scene, camera);
}

// 画面回転＆リサイズ対応
function handleResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 200));

// 初期起動：第1コースを背景にロードしてメニューを表示
loadCourse(COURSES[0].id);
openMenu();
requestAnimationFrame(animate);
