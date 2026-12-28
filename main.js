import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.js';
import {
  initAudio,
  isSoundEnabled,
  setSoundEnabled,
  preloadBgm,
  stopBgm,
  startBgmForCourse,
  sfx,
} from './audio.js?v=3';
import {
  WORLD_SIZE,
  TEX_SIZE,
  CUPS,
  COURSES,
  getCourseById,
  getCupById,
  worldToCanvas,
  canvasToWorld,
  disposeObject3D,
} from './courses_data.js?v=3';
import { buildCourseRuntime } from './courses_builder.js?v=3';

// ==========================================
// 1. 基本定数 & 記録保存（Ver 0.2の記録を引き継ぎ）
// ==========================================
const TOTAL_LAPS = 3;
const KART_RADIUS = 1.65;
const STORAGE_KEY = 'super_pocket_kart_records_v2';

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

// BGMファイルの事前読み込み開始
preloadBgm(bgmStatusEl);

// ==========================================
// 3. Three.js シーン & カートモデル構築
// ==========================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth || 1, window.innerHeight || 1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#57c1ff');
scene.fog = new THREE.Fog('#7dd3fc', 110, 310);

const camera = new THREE.PerspectiveCamera(
  62,
  (window.innerWidth || 1) / (window.innerHeight || 1),
  0.5,
  480
);

const hemiLight = new THREE.HemisphereLight('#ffffff', '#4a9e42', 1.15);
scene.add(hemiLight);
const dirLight = new THREE.DirectionalLight('#fffbe0', 1.2);
dirLight.position.set(80, 140, 60);
scene.add(dirLight);

// カート3Dモデル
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
for (const [wx, wy, wz, isFront] of [
  [-1.18, 0.48, -1.15, true],
  [1.18, 0.48, -1.15, true],
  [-1.25, 0.52, 1.05, false],
  [1.25, 0.52, 1.05, false],
]) {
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
// 4. パーティクル管理（火花・ダート・雪しぶき）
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
// 5. 入力管理（スマホマルチタッチ＋キーボード）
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
  sfx.uiToggle();
});

soundBtn.addEventListener('click', () => {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  soundBtn.textContent = next ? '🔊' : '🔇';
  soundBtn.classList.toggle('active', next);
  if (next) sfx.uiToggle();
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
// 6. コースロード・レース＆カップ進行管理
// ==========================================
let currentRuntime = null;
let gamePhase = 'menu'; // 'menu' | 'countdown' | 'racing' | 'finish'
let raceTime = 0;
let currentLap = 1;
let passedSection = 0;

let countdownTimers = [];
let bannerTimer = null;

const session = {
  mode: 'cup',       // 'cup' | 'free'
  cupId: CUPS[0].id,
  cupCourseIdx: 0,
  cupTimes: [],
  cupCompleted: false,
  courseId: COURSES[0].id,
};

const kart = {
  x: 0,
  z: 0,
  y: 0,
  vy: 0,
  angle: 0,
  speed: 0,
  knockVx: 0,
  knockVz: 0,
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
  kart.knockVx = 0;
  kart.knockVz = 0;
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
// 7. メニュー＆リザルト画面（全ボタン効果音つき！）
// ==========================================
function renderMenu() {
  // カップ一覧（第1リーフカップ・第2レインカップ）
  cupList.innerHTML = '';
  for (const cup of CUPS) {
    const bestCup = records.cups[cup.id];
    const div = document.createElement('div');
    div.className = `cup-card ${cup.cardClass || ''}`;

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
      <button class="primary-btn ${cup.btnClass || ''}">🏆 ${cup.name}をスタート！</button>
    `;

    div.querySelector('button').addEventListener('click', () => {
      sfx.uiConfirm();
      session.mode = 'cup';
      session.cupId = cup.id;
      session.cupCourseIdx = 0;
      session.cupTimes = [];
      session.cupCompleted = false;
      startRace(cup.courseIds[0]);
    });
    cupList.appendChild(div);
  }

  // コース個別選択（カップごとにグループ見出し付きで6コース表示）
  courseList.innerHTML = '';
  for (const cup of CUPS) {
    const header = document.createElement('div');
    header.className = 'course-group-title';
    header.textContent = `${cup.icon} ${cup.label}：${cup.name}`;
    courseList.appendChild(header);

    for (const cid of cup.courseIds) {
      const c = getCourseById(cid);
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
        sfx.uiConfirm();
        session.mode = 'free';
        session.cupCompleted = false;
        startRace(c.id);
      });
      courseList.appendChild(btn);
    }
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

  const prevBest = records.courses[c.id];
  let isNewCourseBest = false;
  if (prevBest === undefined || raceTime < prevBest) {
    records.courses[c.id] = raceTime;
    saveRecords(records);
    isNewCourseBest = true;
  }

  if (session.mode === 'cup') {
    const cup = getCupById(session.cupId);
    session.cupTimes[session.cupCourseIdx] = raceTime;
    const isLastCourse = session.cupCourseIdx >= cup.courseIds.length - 1;

    if (!isLastCourse) {
      session.cupCompleted = false;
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
      session.cupCompleted = true;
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
      retryBtn.textContent = `🏆 もういちど${cup.name}に挑戦！`;
    }
  } else {
    session.cupCompleted = false;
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

// メニュー＆リザルトボタンにすべて効果音を設定！
tabCup.addEventListener('click', () => {
  sfx.uiSelect();
  tabCup.classList.add('active');
  tabFree.classList.remove('active');
  cupPanel.classList.remove('hidden');
  freePanel.classList.add('hidden');
});

tabFree.addEventListener('click', () => {
  sfx.uiSelect();
  tabFree.classList.add('active');
  tabCup.classList.remove('active');
  freePanel.classList.remove('hidden');
  cupPanel.classList.add('hidden');
});

menuBtn.addEventListener('click', () => {
  sfx.uiBack();
  openMenu();
});

backToMenuBtn.addEventListener('click', () => {
  sfx.uiBack();
  openMenu();
});

nextCourseBtn.addEventListener('click', () => {
  sfx.uiConfirm();
  const cup = getCupById(session.cupId);
  session.cupCourseIdx++;
  if (session.cupCourseIdx < cup.courseIds.length) {
    startRace(cup.courseIds[session.cupCourseIdx]);
  }
});

retryBtn.addEventListener('click', () => {
  sfx.uiConfirm();
  if (session.mode === 'cup' && session.cupCompleted) {
    const cup = getCupById(session.cupId);
    session.cupCourseIdx = 0;
    session.cupTimes = [];
    session.cupCompleted = false;
    startRace(cup.courseIds[0]);
    return;
  }
  startRace(session.courseId);
});

// ==========================================
// 8. 落下復帰・障害物当たり判定・ラップ進行
// ==========================================
function triggerFallOut() {
  kart.falling = true;
  kart.fallTimer = 0;
  kart.vy = -5;
  kart.speed *= 0.45;
  kart.knockVx = 0;
  kart.knockVz = 0;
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
  kart.knockVx = 0;
  kart.knockVz = 0;
  kart.falling = false;
  kart.fallTimer = 0;
  kart.respawnGrace = 0.45;
  kartVisual.rotation.set(0, 0, 0);
  shadowMesh.visible = true;
  camState.angle = kart.angle;
  sfx.respawn();
}

// 雪だるまなど障害物との当たり判定＆雪しぶき演出
function resolveObstacleCollisions() {
  const obsList = currentRuntime.obstacles;
  if (!obsList || obsList.length === 0) return;
  if (kart.y > 4.2) return;

  const limit = WORLD_SIZE / 2 - 15;
  for (const obs of obsList) {
    const dx = kart.x - obs.x;
    const dz = kart.z - obs.z;
    const minDist = KART_RADIUS + obs.radius;
    const distSq = dx * dx + dz * dz;

    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const nz = dz / dist;

      // 確実に外側へ押し出して挟まり防止
      kart.x = Math.max(-limit, Math.min(limit, obs.x + nx * (minDist + 0.16)));
      kart.z = Math.max(-limit, Math.min(limit, obs.z + nz * (minDist + 0.16)));

      // 弾かれノックバック＆減速
      kart.knockVx = nx * 19;
      kart.knockVz = nz * 19;
      kart.speed = Math.min(kart.speed * 0.35, 14);
      kart.driftDir = 0;
      kart.driftCharge = 0;

      // 雪だるまをボヨヨン揺らす！
      obs.hitTimer = 0.6;

      if (kart.bumpCooldown <= 0) {
        sfx.snowmanHit();
        kart.bumpCooldown = 0.24;
        for (let k = 0; k < 8; k++) {
          spawnParticle(
            obs.x + (Math.random() - 0.5) * 2.2,
            1.6 + Math.random() * 2.2,
            obs.z + (Math.random() - 0.5) * 2.2,
            k % 3 === 0 ? '#bae6fd' : '#ffffff',
            (Math.random() - 0.5) * 14,
            4 + Math.random() * 7,
            (Math.random() - 0.5) * 14,
            0.42
          );
        }
      }
    }
  }
}

function updateLapProgress(nearestIdx) {
  const totalPts = currentRuntime.trackPoints.length;
  const section = Math.floor((nearestIdx / totalPts) * 4);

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
  mmCtx.scale(128 / TEX_SIZE, 128 / TEX_SIZE);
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

// ==========================================
// 9. メイン更新ループ
// ==========================================
function update(dt) {
  if (!currentRuntime) return;

  // 風車回転・降雪・雪だるまの揺れアニメーションを更新
  currentRuntime.updateScenery(dt);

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

      if (surface === 'road' || surface === 'boost') {
        kart.lastSafeIdx = nearest.index;
      }

      if (surface === 'abyss' && kart.y <= 0.15 && kart.respawnGrace <= 0) {
        triggerFallOut();
      } else {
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

        // 移動＋雪だるま弾かれノックバック減衰
        const fx = -Math.sin(kart.angle);
        const fz = -Math.cos(kart.angle);
        const nextX = kart.x + (fx * kart.speed + kart.knockVx) * dt;
        const nextZ = kart.z + (fz * kart.speed + kart.knockVz) * dt;

        const knockDecay = Math.pow(0.015, dt);
        kart.knockVx *= knockDecay;
        kart.knockVz *= knockDecay;

        if (kart.bumpCooldown > 0) kart.bumpCooldown -= dt;

        if (currentRuntime.getSurfaceType(nextX, nextZ) === 'wall') {
          kart.x -= Math.sign(kart.x) * 1.2;
          kart.z -= Math.sign(kart.z) * 1.2;
          kart.speed *= -0.35;
          kart.knockVx = 0;
          kart.knockVz = 0;
          if (kart.bumpCooldown <= 0) {
            sfx.bump();
            kart.bumpCooldown = 0.25;
          }
        } else {
          kart.x = nextX;
          kart.z = nextZ;
        }

        // 雪だるま障害物との当たり判定チェック！
        resolveObstacleCollisions();

        // ジャンプ重力
        if (kart.y > 0 || kart.vy > 0) {
          kart.y += kart.vy * dt;
          kart.vy -= 42 * dt;
          if (kart.y <= 0) {
            kart.y = 0;
            kart.vy = 0;
          }
        }

        // パーティクル演出（テーマごとに色分け！）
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
            const theme = currentRuntime.course.theme;
            let dustColor = '#a3e635';
            if (theme === 'snow') dustColor = '#ffffff';
            else if (theme === 'forest') dustColor = '#86efac';
            else if (theme === 'meadow') dustColor = '#bef264';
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

function handleResize() {
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 200));

// 初期起動
loadCourse(COURSES[0].id);
openMenu();
requestAnimationFrame(animate);
