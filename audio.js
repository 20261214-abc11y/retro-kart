// ==========================================
// サウンド統括モジュール（全4BGM・観客歓声SE・全効果音）
// ==========================================
import { buildStadiumBgmBuffer, buildSpaceBgmBuffer } from './audio_bgm.js?v=5';
import { buildHighwayBgmBuffer } from './audio_highway.js?v=6';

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
let masterBus = null;
let masterLimiter = null;
let masterOutGain = null;
let soundEnabled = true;

// BGMキャッシュ＆再生状態（全4曲すべて超軽量1本ループ再生！）
let bgmRawBytes = null;
let kurayamiBuffer = null;
let stadiumBuffer = null;
let stadiumPromise = null;
let spaceBuffer = null;
let spacePromise = null;
let highwayBuffer = null;
let highwayPromise = null;
let bgmSource = null;
let bgmGain = null;
let bgmToken = 0;

// ハッピースタジアム観客歓声SE
let crowdBakedBuffer = null;
let crowdRenderPromise = null;
let crowdSource = null;
let crowdMasterGain = null;
let crowdToken = 0;

export function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      audioCtx = new AC();
      masterBus = audioCtx.createGain();
      masterBus.gain.value = 1.0;

      masterLimiter = audioCtx.createDynamicsCompressor();
      masterLimiter.threshold.value = -2.0;
      masterLimiter.knee.value = 8.0;
      masterLimiter.ratio.value = 6.0;
      masterLimiter.attack.value = 0.003;
      masterLimiter.release.value = 0.12;

      masterOutGain = audioCtx.createGain();
      masterOutGain.gain.value = 0.85;

      masterBus.connect(masterLimiter);
      masterLimiter.connect(masterOutGain);
      masterOutGain.connect(audioCtx.destination);
    }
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
    bgmGain.gain.setValueAtTime(Math.max(0.0001, bgmGain.gain.value), now);
    bgmGain.gain.linearRampToValueAtTime(soundEnabled ? 0.52 : 0.0001, now + 0.08);
  }
  if (crowdMasterGain) {
    crowdMasterGain.gain.cancelScheduledValues(now);
    crowdMasterGain.gain.setValueAtTime(Math.max(0.0001, crowdMasterGain.gain.value), now);
    crowdMasterGain.gain.linearRampToValueAtTime(soundEnabled ? 0.24 : 0.0001, now + 0.08);
  }
}

document.addEventListener('visibilitychange', () => {
  if (!audioCtx) return;
  if (document.hidden) {
    audioCtx.suspend().catch(() => {});
  } else if (soundEnabled) {
    audioCtx.resume().catch(() => {});
  }
});

// ==========================================
// 1. BGM先読み・事前焼き上げキャッシュ（全4曲）
// ==========================================
export async function preloadBgm(statusEl) {
  for (const url of BGM_CANDIDATES) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        bgmRawBytes = await res.arrayBuffer();
        if (statusEl) {
          statusEl.textContent = '🎵 全4曲BGM準備OK（つりばし / スタジアム / ハイウェイ / 宇宙）';
          statusEl.style.color = '#15803d';
        }
        return;
      }
    } catch (_) {}
  }
  if (statusEl) {
    statusEl.textContent = '🎵 内蔵3曲BGM準備OK（スタジアム / ハイウェイ / うちゅうきち）';
    statusEl.style.color = '#0369a1';
  }
}

async function ensureStadiumBuffer() {
  if (stadiumBuffer) return stadiumBuffer;
  if (stadiumPromise) return stadiumPromise;
  stadiumPromise = buildStadiumBgmBuffer(audioCtx).then((buf) => {
    stadiumBuffer = buf;
    return buf;
  }).catch(() => {
    stadiumPromise = null;
    return null;
  });
  return stadiumPromise;
}

async function ensureSpaceBuffer() {
  if (spaceBuffer) return spaceBuffer;
  if (spacePromise) return spacePromise;
  spacePromise = buildSpaceBgmBuffer(audioCtx).then((buf) => {
    spaceBuffer = buf;
    return buf;
  }).catch(() => {
    spacePromise = null;
    return null;
  });
  return spacePromise;
}

async function ensureHighwayBuffer() {
  if (highwayBuffer) return highwayBuffer;
  if (highwayPromise) return highwayPromise;
  highwayPromise = buildHighwayBgmBuffer(audioCtx).then((buf) => {
    highwayBuffer = buf;
    return buf;
  }).catch(() => {
    highwayPromise = null;
    return null;
  });
  return highwayPromise;
}

// カウントダウン中に裏で事前焼き上げしてGO!!と同時再生！
export function prepareBgmForCourse(course) {
  if (!course || !course.bgmId) return;
  initAudio();
  if (!audioCtx) return;
  if (course.bgmId === 'happy_stadium') ensureStadiumBuffer();
  else if (course.bgmId === 'space_base') ensureSpaceBuffer();
  else if (course.bgmId === 'sapphire_highway') ensureHighwayBuffer();
}

export function stopBgm(fadeSec = 0.25) {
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
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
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

  const myToken = ++bgmToken;
  initAudio();
  if (!audioCtx || !masterBus) return;

  try {
    let playBuffer = null;
    let loopStart = 0;
    let loopEnd = 0;

    if (course.bgmId === 'happy_stadium') {
      playBuffer = await ensureStadiumBuffer();
      if (myToken !== bgmToken || !playBuffer) return;
      loopEnd = playBuffer.duration;
    } else if (course.bgmId === 'space_base') {
      playBuffer = await ensureSpaceBuffer();
      if (myToken !== bgmToken || !playBuffer) return;
      loopEnd = playBuffer.duration;
    } else if (course.bgmId === 'sapphire_highway') {
      playBuffer = await ensureHighwayBuffer();
      if (myToken !== bgmToken || !playBuffer) return;
      loopEnd = playBuffer.duration;
    } else if (course.bgmId === 'kurayami') {
      if (!kurayamiBuffer && !bgmRawBytes) {
        await preloadBgm(null);
      }
      if (myToken !== bgmToken) return;
      if (!kurayamiBuffer && !bgmRawBytes) return;
      if (!kurayamiBuffer) {
        kurayamiBuffer = await audioCtx.decodeAudioData(bgmRawBytes.slice(0));
      }
      if (myToken !== bgmToken) return;
      playBuffer = kurayamiBuffer;
      if (playBuffer.duration > 55) {
        loopStart = BGM_LOOP_START;
        loopEnd = Math.min(BGM_LOOP_END, playBuffer.duration - 0.04);
      } else {
        loopEnd = playBuffer.duration;
      }
    } else {
      return;
    }

    const src = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    src.buffer = playBuffer;
    src.loop = true;
    src.loopStart = loopStart;
    src.loopEnd = loopEnd;

    const now = audioCtx.currentTime;
    const targetVol = soundEnabled ? 0.52 : 0.0001;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(targetVol, now + 0.25);

    src.connect(gain);
    gain.connect(masterBus);
    src.start(0, 0);

    bgmSource = src;
    bgmGain = gain;
  } catch (_) {}
}

// ==========================================
// 2. ハッピースタジアム専用：観客の「ワーーッ！」歓声SE
// ==========================================
async function ensureCrowdBakedBuffer() {
  if (crowdBakedBuffer) return crowdBakedBuffer;
  if (crowdRenderPromise) return crowdRenderPromise;

  crowdRenderPromise = (async () => {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC || !audioCtx) return null;

    const sr = 44100;
    const loopSec = 4.0;
    const padSec = 0.4;
    const totalSamples = Math.ceil((loopSec + padSec) * sr);
    const offCtx = new OAC(1, totalSamples, sr);

    const rawBuf = offCtx.createBuffer(1, totalSamples, sr);
    const rawOut = rawBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < totalSamples; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      let pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
      const swell = 0.86 + 0.14 * Math.sin((i / (loopSec * sr)) * Math.PI * 4);
      rawOut[i] = pink * swell;
    }

    const src = offCtx.createBufferSource();
    src.buffer = rawBuf;

    const filtA = offCtx.createBiquadFilter();
    filtA.type = 'bandpass';
    filtA.frequency.value = 680;
    filtA.Q.value = 1.8;

    const filtB = offCtx.createBiquadFilter();
    filtB.type = 'bandpass';
    filtB.frequency.value = 1420;
    filtB.Q.value = 2.0;

    const gA = offCtx.createGain();
    gA.gain.value = 0.55;
    const gB = offCtx.createGain();
    gB.gain.value = 0.42;

    const lfo1 = offCtx.createOscillator();
    lfo1.type = 'sine';
    lfo1.frequency.value = 0.5;
    const d1 = offCtx.createGain();
    d1.gain.value = 105;
    lfo1.connect(d1);
    d1.connect(filtA.frequency);

    const lfo2 = offCtx.createOscillator();
    lfo2.type = 'sine';
    lfo2.frequency.value = 0.75;
    const d2 = offCtx.createGain();
    d2.gain.value = 165;
    lfo2.connect(d2);
    d2.connect(filtB.frequency);

    src.connect(filtA);
    src.connect(filtB);
    filtA.connect(gA);
    filtB.connect(gB);
    gA.connect(offCtx.destination);
    gB.connect(offCtx.destination);

    src.start(0);
    lfo1.start(0);
    lfo2.start(0);

    const rendered = await offCtx.startRendering();
    const rData = rendered.getChannelData(0);

    const loopSamples = Math.round(loopSec * sr);
    const startOffset = Math.round(0.2 * sr);
    const finalBuf = audioCtx.createBuffer(1, loopSamples, sr);
    const out = finalBuf.getChannelData(0);

    for (let i = 0; i < loopSamples; i++) {
      out[i] = rData[startOffset + i] || 0;
    }
    const fadeLen = Math.floor(0.2 * sr);
    for (let i = 0; i < fadeLen; i++) {
      const t = i / fadeLen;
      const tailVal = rData[startOffset + loopSamples + i] || out[loopSamples - fadeLen + i];
      out[i] = out[i] * t + tailVal * (1 - t);
    }

    let maxPeak = 0;
    for (let i = 0; i < loopSamples; i++) {
      const a = Math.abs(out[i]);
      if (a > maxPeak) maxPeak = a;
    }
    const norm = maxPeak > 0.0001 ? 0.55 / maxPeak : 1.0;
    for (let i = 0; i < loopSamples; i++) {
      out[i] *= norm;
    }

    crowdBakedBuffer = finalBuf;
    return crowdBakedBuffer;
  })();

  try {
    return await crowdRenderPromise;
  } catch (_) {
    crowdRenderPromise = null;
    return null;
  }
}

export function stopCrowdSe(fadeSec = 0.4) {
  crowdToken++;
  const src = crowdSource;
  const g = crowdMasterGain;
  crowdSource = null;
  crowdMasterGain = null;

  if (!src) return;
  try {
    if (g && audioCtx && fadeSec > 0) {
      const now = audioCtx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
      g.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      setTimeout(() => {
        try { src.stop(); src.disconnect(); } catch (_) {}
        try { g.disconnect(); } catch (_) {}
      }, Math.ceil(fadeSec * 1000) + 50);
    } else {
      src.stop();
      src.disconnect();
      if (g) g.disconnect();
    }
  } catch (_) {}
}

export async function startCrowdSe() {
  stopCrowdSe(0.08);
  const myToken = ++crowdToken;
  initAudio();
  if (!audioCtx || !masterBus || myToken !== crowdToken) return;

  ensureStadiumBuffer();

  try {
    const buf = await ensureCrowdBakedBuffer();
    if (myToken !== crowdToken || !buf) return;

    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const master = audioCtx.createGain();
    const now = audioCtx.currentTime;
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(soundEnabled ? 0.36 : 0.0001, now + 0.65);
    master.gain.linearRampToValueAtTime(soundEnabled ? 0.24 : 0.0001, now + 2.2);

    src.connect(master);
    master.connect(masterBus);
    src.start(now);

    crowdSource = src;
    crowdMasterGain = master;
  } catch (_) {}
}

export function boostCrowdSe() {
  if (!soundEnabled || !audioCtx || !crowdMasterGain) return;
  try {
    const now = audioCtx.currentTime;
    crowdMasterGain.gain.cancelScheduledValues(now);
    crowdMasterGain.gain.setValueAtTime(Math.max(0.0001, crowdMasterGain.gain.value), now);
    crowdMasterGain.gain.linearRampToValueAtTime(0.42, now + 0.18);
    crowdMasterGain.gain.linearRampToValueAtTime(0.24, now + 1.8);
  } catch (_) {}
}

// ==========================================
// 3. 効果音シンセ（金属衝突音・電光看板スパーク衝突音を追加！）
// ==========================================
function playTone(freq, endFreq, duration, type = 'square', vol = 0.12, delay = 0) {
  if (!soundEnabled) return;
  initAudio();
  if (!audioCtx || !masterBus) return;

  try {
    const start = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(masterBus);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch (_) {}
    };
    osc.start(start);
    osc.stop(start + duration + 0.01);
  } catch (_) {}
}

function playNoiseBurst(duration = 0.14, vol = 0.15, cutoff = 1100) {
  if (!soundEnabled) return;
  initAudio();
  if (!audioCtx || !masterBus) return;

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
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterBus);
    src.onended = () => {
      try { src.disconnect(); filter.disconnect(); gain.disconnect(); } catch (_) {}
    };
    src.start(now);
    src.stop(now + duration + 0.01);
  } catch (_) {}
}

export const sfx = {
  uiSelect: () => playTone(620, 880, 0.07, 'triangle', 0.14),
  uiConfirm: () => {
    playTone(523, 523, 0.08, 'triangle', 0.13, 0.00);
    playTone(659, 659, 0.08, 'triangle', 0.13, 0.06);
    playTone(1046, 1046, 0.16, 'triangle', 0.14, 0.12);
  },
  uiBack: () => playTone(460, 270, 0.11, 'triangle', 0.13),
  uiToggle: () => playTone(720, 960, 0.06, 'sine', 0.13),

  jump: () => playTone(260, 520, 0.14, 'triangle', 0.16),
  bigJump: () => {
    playTone(180, 780, 0.36, 'sawtooth', 0.11, 0.00);
    playTone(260, 1040, 0.32, 'triangle', 0.15, 0.05);
  },
  ringPass: () => {
    [1046, 1318, 1568, 1975, 2093].forEach((f, i) => {
      playTone(f, f * 1.04, 0.22, 'triangle', 0.13, i * 0.045);
    });
    playNoiseBurst(0.16, 0.12, 3400);
  },
  boost: () => {
    playTone(320, 920, 0.28, 'sawtooth', 0.10, 0.00);
    playTone(480, 1200, 0.22, 'triangle', 0.11, 0.07);
  },
  bump: () => playTone(140, 60, 0.15, 'sawtooth', 0.13),
  // 街灯・ゲート柱・ビルにぶつかった時の硬い金属＆コンクリート音「ゴンッ・ガンッ！」
  metalHit: () => {
    playTone(185, 68, 0.16, 'sawtooth', 0.15, 0.00);
    playTone(640, 310, 0.13, 'triangle', 0.12, 0.00);
    playNoiseBurst(0.12, 0.16, 2200);
  },
  // 青黒いLED矢印電光看板にぶつかった時の「ガシャン・バチッ！」音
  electricHit: () => {
    playTone(210, 75, 0.17, 'sawtooth', 0.15, 0.00);
    playTone(1180, 420, 0.11, 'square', 0.09, 0.02);
    playTone(880, 1540, 0.09, 'triangle', 0.10, 0.05);
    playNoiseBurst(0.16, 0.17, 3400);
  },
  snowmanHit: () => {
    playNoiseBurst(0.16, 0.18, 1300);
    playTone(230, 110, 0.16, 'triangle', 0.16, 0.0);
    playTone(180, 320, 0.12, 'sine', 0.11, 0.05);
  },
  fall: () => playTone(520, 110, 0.5, 'triangle', 0.15),
  respawn: () => {
    playTone(330, 660, 0.15, 'sine', 0.14, 0.00);
    playTone(660, 880, 0.14, 'sine', 0.13, 0.09);
  },
  count: () => playTone(440, 440, 0.16, 'square', 0.10),
  go: () => playTone(880, 1040, 0.38, 'square', 0.12),
  lap: () => {
    playTone(587, 587, 0.1, 'square', 0.10, 0.00);
    playTone(880, 880, 0.25, 'square', 0.12, 0.10);
  },
  finish: () => {
    [523, 659, 784, 1046].forEach((f, i) => {
      playTone(f, f, 0.2, 'square', 0.11, i * 0.11);
    });
  },
};
