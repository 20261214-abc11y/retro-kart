// ==========================================
// サウンド・シームレスBGM・スタジアム観客歓声モジュール
// ==========================================

const BGM_CANDIDATES = [
  './kurayami_bgm.mp3',
  './kurayami_bgm.wav',
  './kurayami_bgm.m4a',
  './kurayami_bgm.ogg',
];
// くらやみつりばしBGM（BPM128）：0:00〜0:15イントロ、0:15〜1:00を自然ループ
const BGM_LOOP_START = 15.0;
const BGM_LOOP_END = 60.0;

let audioCtx = null;
let soundEnabled = true;

// 外部ファイルBGM管理
let bgmRawBytes = null;
let bgmDecodedBuffer = null;
let bgmSource = null;
let bgmGain = null;
let bgmToken = 0;

// 内蔵シンセBGM（ハッピースタジアム専用）管理
let synthTimer = null;
let synthBgmGain = null;
let synthStep = 0;
let synthNextTime = 0;
let drumNoiseBuffer = null;

// スタジアム観客歓声SE（「ワーーッ！」）管理
let crowdBuffer = null;
let crowdSource = null;
let crowdLfo1 = null;
let crowdLfo2 = null;
let crowdMasterGain = null;
let crowdFilterA = null;
let crowdFilterB = null;
let crowdToken = 0;

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(flag) {
  soundEnabled = Boolean(flag);
  if (!audioCtx) return;
  const now = audioCtx.currentTime;

  if (bgmGain) {
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
    bgmGain.gain.linearRampToValueAtTime(soundEnabled ? 0.55 : 0.0001, now + 0.12);
  }
  if (synthBgmGain) {
    synthBgmGain.gain.cancelScheduledValues(now);
    synthBgmGain.gain.setValueAtTime(synthBgmGain.gain.value, now);
    synthBgmGain.gain.linearRampToValueAtTime(soundEnabled ? 0.42 : 0.0001, now + 0.12);
  }
  if (crowdMasterGain) {
    crowdMasterGain.gain.cancelScheduledValues(now);
    crowdMasterGain.gain.setValueAtTime(crowdMasterGain.gain.value, now);
    crowdMasterGain.gain.linearRampToValueAtTime(soundEnabled ? 0.34 : 0.0001, now + 0.12);
  }
}

// 別アプリ切替時の自動一時停止／復帰
document.addEventListener('visibilitychange', () => {
  if (!audioCtx) return;
  if (document.hidden) {
    audioCtx.suspend().catch(() => {});
  } else if (soundEnabled) {
    audioCtx.resume().catch(() => {});
  }
});

// ==========================================
// 1. くらやみつりばし外部BGMの先読み
// ==========================================
export async function preloadBgm(statusEl) {
  for (const url of BGM_CANDIDATES) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        bgmRawBytes = await res.arrayBuffer();
        if (statusEl) {
          statusEl.textContent = `🎵 BGM準備OK（つりばし: ${url.replace('./', '')} / スタジアム: 内蔵曲）`;
          statusEl.style.color = '#15803d';
        }
        return;
      }
    } catch (_) {}
  }
  if (statusEl) {
    statusEl.textContent = '🎵 ハッピースタジアムBGM内蔵OK（つりばしBGM未配置）';
    statusEl.style.color = '#0369a1';
  }
}

// ==========================================
// 2. ハッピースタジアム専用オリジナルBGM（BPM 144）
// ==========================================
const STADIUM_BPM = 144;
const STEP_DUR = 60 / STADIUM_BPM / 2; // 8分音符（約0.208秒）

// 64ステップ（8小節）の明るくノリノリなブラス風リード
const STADIUM_LEAD = [
  72, 0, 76, 79, 0, 76, 72, 74,   // Bar 1 (C)
  77, 0, 76, 74, 72, 0, 69, 0,    // Bar 2 (F)
  74, 0, 71, 74, 79, 0, 77, 74,   // Bar 3 (G)
  76, 0, 72, 0, 79, 0, 79, 0,     // Bar 4 (C -> G!)
  81, 0, 79, 77, 0, 76, 74, 72,   // Bar 5 (F)
  79, 0, 77, 74, 0, 71, 74, 79,   // Bar 6 (G)
  76, 79, 83, 0, 81, 79, 76, 72,  // Bar 7 (Em -> Am)
  74, 0, 76, 77, 79, 0, 74, 71,   // Bar 8 (Dm7 -> G7)
];

// スマホスピーカーでもよく聴こえるファンキーベース
const STADIUM_BASS = [
  48, 0, 48, 55, 48, 0, 52, 55,
  53, 0, 53, 60, 53, 0, 57, 53,
  55, 0, 55, 62, 55, 0, 59, 55,
  48, 0, 52, 55, 55, 0, 55, 50,
  53, 0, 53, 60, 53, 0, 57, 53,
  55, 0, 55, 62, 55, 0, 59, 55,
  52, 0, 52, 59, 57, 0, 57, 52,
  50, 0, 50, 57, 55, 0, 55, 50,
];

// 裏拍を刻むハッピーコード
const STADIUM_CHORDS = [
  [60, 64, 67], // C
  [65, 69, 72], // F
  [62, 67, 71], // G
  [60, 64, 67], // C
  [65, 69, 72], // F
  [62, 67, 71], // G
  [64, 67, 71], // Em
  [62, 67, 71], // G
];

function ensureDrumNoiseBuffer() {
  if (drumNoiseBuffer || !audioCtx) return;
  const len = Math.floor(audioCtx.sampleRate * 0.16);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  drumNoiseBuffer = buf;
}

function scheduleStadiumStep(stepIdx, time) {
  if (!audioCtx || !synthBgmGain) return;
  const s = stepIdx % 64;
  const bar = Math.floor(s / 8);
  const beatInBar = s % 8;

  // 1) ブラス風シンセリード
  const leadMidi = STADIUM_LEAD[s];
  if (leadMidi > 0) {
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToFreq(leadMidi), time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(1100, time + STEP_DUR * 1.4);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.24, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, time + STEP_DUR * 1.45);
    osc.connect(filter);
    filter.connect(g);
    g.connect(synthBgmGain);
    osc.start(time);
    osc.stop(time + STEP_DUR * 1.5);
  }

  // 2) ファンキーベース
  const bassMidi = STADIUM_BASS[s];
  if (bassMidi > 0) {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(bassMidi), time);
    g.gain.setValueAtTime(0.32, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + STEP_DUR * 0.92);
    osc.connect(g);
    g.connect(synthBgmGain);
    osc.start(time);
    osc.stop(time + STEP_DUR * 0.95);
  }

  // 3) 裏拍コードスタブ（ステップ1, 3, 5, 7）
  if (beatInBar % 2 === 1) {
    const chord = STADIUM_CHORDS[bar];
    for (const m of chord) {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(midiToFreq(m), time);
      g.gain.setValueAtTime(0.045, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
      osc.connect(g);
      g.connect(synthBgmGain);
      osc.start(time);
      osc.stop(time + 0.12);
    }
  }

  // 4) スタジアムロック・ドラム（キック・スネア・ハイハット）
  if (beatInBar === 0 || beatInBar === 4 || (bar % 2 === 1 && beatInBar === 3)) {
    const kick = audioCtx.createOscillator();
    const kg = audioCtx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(145, time);
    kick.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    kg.gain.setValueAtTime(0.42, time);
    kg.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
    kick.connect(kg);
    kg.connect(synthBgmGain);
    kick.start(time);
    kick.stop(time + 0.14);
  }
  if (beatInBar === 2 || beatInBar === 6) {
    ensureDrumNoiseBuffer();
    if (drumNoiseBuffer) {
      const sn = audioCtx.createBufferSource();
      sn.buffer = drumNoiseBuffer;
      const filt = audioCtx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 1800;
      const sg = audioCtx.createGain();
      sg.gain.setValueAtTime(0.24, time);
      sg.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
      sn.connect(filt);
      filt.connect(sg);
      sg.connect(synthBgmGain);
      sn.start(time);
      sn.stop(time + 0.12);
    }
  } else {
    ensureDrumNoiseBuffer();
    if (drumNoiseBuffer) {
      const hh = audioCtx.createBufferSource();
      hh.buffer = drumNoiseBuffer;
      const filt = audioCtx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 6500;
      const hg = audioCtx.createGain();
      hg.gain.setValueAtTime(0.075, time);
      hg.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
      hh.connect(filt);
      filt.connect(hg);
      hg.connect(synthBgmGain);
      hh.start(time);
      hh.stop(time + 0.05);
    }
  }
}

function stopSynthBgm(fadeSec = 0.25) {
  if (synthTimer) {
    clearInterval(synthTimer);
    synthTimer = null;
  }
  const g = synthBgmGain;
  synthBgmGain = null;
  if (g && audioCtx) {
    try {
      const now = audioCtx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(0.0001, now + Math.max(0.05, fadeSec));
      setTimeout(() => {
        try { g.disconnect(); } catch (_) {}
      }, Math.ceil(fadeSec * 1000) + 60);
    } catch (_) {}
  }
}

function startStadiumSynthBgm() {
  stopSynthBgm(0.08);
  initAudio();
  if (!audioCtx) return;

  ensureDrumNoiseBuffer();
  const g = audioCtx.createGain();
  const now = audioCtx.currentTime;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(soundEnabled ? 0.42 : 0.0001, now + 0.25);
  g.connect(audioCtx.destination);
  synthBgmGain = g;

  synthStep = 0;
  synthNextTime = now + 0.06;

  synthTimer = setInterval(() => {
    if (!audioCtx || !synthBgmGain) return;
    if (audioCtx.state !== 'running') return;
    // スリープ復帰後に音が詰まって一気鳴りするのを防ぐ安全ガード
    if (synthNextTime < audioCtx.currentTime - 0.35) {
      synthNextTime = audioCtx.currentTime + 0.05;
    }
    while (synthNextTime < audioCtx.currentTime + 0.16) {
      scheduleStadiumStep(synthStep, synthNextTime);
      synthNextTime += STEP_DUR;
      synthStep = (synthStep + 1) % 64;
    }
  }, 40);
}

// ==========================================
// 3. BGM統合コントロール（つりばし & スタジアム）
// ==========================================
export function stopBgm(fadeSec = 0.25) {
  bgmToken++;
  stopSynthBgm(fadeSec);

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

export async function startBgmForCourse(course) {
  stopBgm(0.15);
  if (!course || !course.bgmId) return;

  if (course.bgmId === 'happy_stadium') {
    startStadiumSynthBgm();
    return;
  }

  if (course.bgmId !== 'kurayami') return;

  const myToken = ++bgmToken;
  initAudio();
  if (!audioCtx) return;

  if (!bgmDecodedBuffer && !bgmRawBytes) {
    await preloadBgm(null);
  }
  if (myToken !== bgmToken) return;
  if (!bgmDecodedBuffer && !bgmRawBytes) return;

  try {
    if (!bgmDecodedBuffer) {
      bgmDecodedBuffer = await audioCtx.decodeAudioData(bgmRawBytes.slice(0));
    }
    if (myToken !== bgmToken) return;

    const src = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    src.buffer = bgmDecodedBuffer;
    src.loop = true;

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
    src.start(0, 0);

    bgmSource = src;
    bgmGain = gain;
  } catch (_) {}
}

// ==========================================
// 4. ハッピースタジアム専用：観客の「ワーーッ！」歓声SE
// ==========================================
function ensureCrowdBuffer() {
  if (crowdBuffer || !audioCtx) return;
  const sr = audioCtx.sampleRate;
  const sec = 4.0;
  const len = Math.floor(sr * sec);
  const buf = audioCtx.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);

  // 温かみのあるピンクノイズ（人の声の質感に近いノイズ）を生成
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    let pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
    b6 = white * 0.115926;
    // わずかな拍手・声の粒立ち揺らぎ
    const swell = 0.86 + 0.14 * Math.sin((i / len) * Math.PI * 6);
    out[i] = Math.max(-1, Math.min(1, pink * swell));
  }

  // ループ繋ぎ目が完全に無音クリックゼロになるよう端をクロスフェード
  const fadeSamples = Math.floor(sr * 0.15);
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    out[i] = out[i] * t + out[len - fadeSamples + i] * (1 - t);
  }
  crowdBuffer = buf;
}

export function stopCrowdSe(fadeSec = 0.4) {
  crowdToken++;
  const src = crowdSource;
  const l1 = crowdLfo1;
  const l2 = crowdLfo2;
  const g = crowdMasterGain;
  crowdSource = null;
  crowdLfo1 = null;
  crowdLfo2 = null;
  crowdMasterGain = null;
  crowdFilterA = null;
  crowdFilterB = null;

  if (!src) return;
  try {
    if (g && audioCtx && fadeSec > 0) {
      const now = audioCtx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      setTimeout(() => {
        try { src.stop(); src.disconnect(); } catch (_) {}
        try { if (l1) { l1.stop(); l1.disconnect(); } } catch (_) {}
        try { if (l2) { l2.stop(); l2.disconnect(); } } catch (_) {}
        try { g.disconnect(); } catch (_) {}
      }, Math.ceil(fadeSec * 1000) + 50);
    } else {
      src.stop();
      src.disconnect();
      if (l1) { l1.stop(); l1.disconnect(); }
      if (l2) { l2.stop(); l2.disconnect(); }
      if (g) g.disconnect();
    }
  } catch (_) {}
}

export function startCrowdSe() {
  stopCrowdSe(0.08);
  const myToken = ++crowdToken;
  initAudio();
  if (!audioCtx || myToken !== crowdToken) return;

  try {
    ensureCrowdBuffer();
    if (!crowdBuffer) return;

    const src = audioCtx.createBufferSource();
    src.buffer = crowdBuffer;
    src.loop = true;

    // 人の声「ワァァァー！」を作る2つのフォルマント・バンドパスフィルター
    const filtA = audioCtx.createBiquadFilter();
    filtA.type = 'bandpass';
    filtA.frequency.value = 700;
    filtA.Q.value = 2.4;

    const filtB = audioCtx.createBiquadFilter();
    filtB.type = 'bandpass';
    filtB.frequency.value = 1450;
    filtB.Q.value = 2.8;

    const gainA = audioCtx.createGain();
    gainA.gain.value = 0.85;
    const gainB = audioCtx.createGain();
    gainB.gain.value = 0.65;

    // 歓声が波打つLFO（大観衆のうねり表現！）
    const lfo1 = audioCtx.createOscillator();
    lfo1.type = 'sine';
    lfo1.frequency.value = 0.32;
    const lfo1Depth = audioCtx.createGain();
    lfo1Depth.gain.value = 140;
    lfo1.connect(lfo1Depth);
    lfo1Depth.connect(filtA.frequency);

    const lfo2 = audioCtx.createOscillator();
    lfo2.type = 'sine';
    lfo2.frequency.value = 0.48;
    const lfo2Depth = audioCtx.createGain();
    lfo2Depth.gain.value = 220;
    lfo2.connect(lfo2Depth);
    lfo2Depth.connect(filtB.frequency);

    const master = audioCtx.createGain();
    const now = audioCtx.currentTime;
    master.gain.setValueAtTime(0.0001, now);
    // コース開始時に「ワァァァーッ！」と盛り上がりながら立ち上がる！
    master.gain.linearRampToValueAtTime(soundEnabled ? 0.56 : 0.0001, now + 0.65);
    master.gain.linearRampToValueAtTime(soundEnabled ? 0.34 : 0.0001, now + 2.2);

    src.connect(filtA);
    src.connect(filtB);
    filtA.connect(gainA);
    filtB.connect(gainB);
    gainA.connect(master);
    gainB.connect(master);
    master.connect(audioCtx.destination);

    src.start(now);
    lfo1.start(now);
    lfo2.start(now);

    crowdSource = src;
    crowdLfo1 = lfo1;
    crowdLfo2 = lfo2;
    crowdMasterGain = master;
    crowdFilterA = filtA;
    crowdFilterB = filtB;
  } catch (_) {}
}

// 赤いリング通過時やGO時に観客が「ワァァァーーッ！！」と一段盛り上がる！
export function boostCrowdSe() {
  if (!soundEnabled || !audioCtx || !crowdMasterGain) return;
  try {
    const now = audioCtx.currentTime;
    crowdMasterGain.gain.cancelScheduledValues(now);
    crowdMasterGain.gain.setValueAtTime(crowdMasterGain.gain.value, now);
    crowdMasterGain.gain.linearRampToValueAtTime(0.68, now + 0.16);
    crowdMasterGain.gain.linearRampToValueAtTime(0.34, now + 1.8);

    if (crowdFilterB) {
      crowdFilterB.frequency.cancelScheduledValues(now);
      crowdFilterB.frequency.setValueAtTime(1450, now);
      crowdFilterB.frequency.linearRampToValueAtTime(1950, now + 0.2);
      crowdFilterB.frequency.linearRampToValueAtTime(1450, now + 1.6);
    }
  } catch (_) {}
}

// ==========================================
// 5. 効果音シンセ（UI音・レース音・リング通過音）
// ==========================================
function playTone(freq, endFreq, duration, type = 'square', vol = 0.12, delay = 0) {
  if (!soundEnabled) return;
  initAudio();
  if (!audioCtx) return;

  try {
    const start = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + duration);
  } catch (_) {}
}

function playNoiseBurst(duration = 0.14, vol = 0.16, cutoff = 1100) {
  if (!soundEnabled) return;
  initAudio();
  if (!audioCtx) return;

  try {
    const len = Math.floor(audioCtx.sampleRate * duration);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }

    const src = audioCtx.createBufferSource();
    src.buffer = buf;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;

    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);
    src.stop(now + duration);
  } catch (_) {}
}

export const sfx = {
  // メニューUI操作音
  uiSelect: () => {
    playTone(620, 880, 0.07, 'triangle', 0.15);
  },
  uiConfirm: () => {
    playTone(523, 523, 0.08, 'triangle', 0.14, 0.00);
    playTone(659, 659, 0.08, 'triangle', 0.14, 0.06);
    playTone(1046, 1046, 0.16, 'triangle', 0.15, 0.12);
  },
  uiBack: () => {
    playTone(460, 270, 0.11, 'triangle', 0.14);
  },
  uiToggle: () => {
    playTone(720, 960, 0.06, 'sine', 0.14);
  },

  // レース中の効果音
  jump: () => playTone(260, 520, 0.14, 'triangle', 0.18),
  bigJump: () => {
    // 特大ジャンプ台のド派手な飛翔音！
    playTone(180, 780, 0.36, 'sawtooth', 0.14, 0.00);
    playTone(260, 1040, 0.32, 'triangle', 0.18, 0.05);
  },
  ringPass: () => {
    // 赤いリングをくぐった瞬間の爽快チャイム！
    [1046, 1318, 1568, 1975, 2093].forEach((f, i) => {
      playTone(f, f * 1.04, 0.22, 'triangle', 0.16, i * 0.045);
    });
    playNoiseBurst(0.18, 0.16, 3600);
  },
  boost: () => {
    playTone(320, 920, 0.28, 'sawtooth', 0.12, 0.00);
    playTone(480, 1200, 0.22, 'triangle', 0.12, 0.07);
  },
  bump: () => playTone(140, 60, 0.15, 'sawtooth', 0.16),
  snowmanHit: () => {
    playNoiseBurst(0.16, 0.22, 1300);
    playTone(230, 110, 0.16, 'triangle', 0.18, 0.00);
    playTone(180, 320, 0.12, 'sine', 0.12, 0.05);
  },
  fall: () => playTone(520, 110, 0.5, 'triangle', 0.16),
  respawn: () => {
    playTone(330, 660, 0.15, 'sine', 0.16, 0.00);
    playTone(660, 880, 0.14, 'sine', 0.14, 0.09);
  },
  count: () => playTone(440, 440, 0.16, 'square', 0.12),
  go: () => playTone(880, 1040, 0.4, 'square', 0.15),
  lap: () => {
    playTone(587, 587, 0.1, 'square', 0.12, 0.00);
    playTone(880, 880, 0.25, 'square', 0.14, 0.10);
  },
  finish: () => {
    [523, 659, 784, 1046].forEach((f, i) => {
      playTone(f, f, 0.2, 'square', 0.13, i * 0.11);
    });
  },
};
