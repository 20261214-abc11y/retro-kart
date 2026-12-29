// ==========================================
// サウンド・シームレスBGM・スタジアム観客歓声モジュール
// （トランペット＆重厚ドラム＆スプラッシュシンバル＆タンバリン版）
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
let masterBus = null;
let masterLimiter = null;
let masterOutGain = null;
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
let synthComp = null;
let brassBus = null;
let brassDelay = null;
let synthStep = 0;
let synthNextTime = 0;
let drumNoiseBuffer = null;

// スタジアム観客歓声SE（「ワーーッ！」）管理
let crowdBuffer = null;
let crowdSource = null;
let crowdLfo1 = null;
let crowdLfo2 = null;
let crowdMasterGain = null;
let crowdToken = 0;

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// 全音声の出口にリミッターを配置して音割れ（クリッピング）を物理的にゼロ化
export function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      audioCtx = new AC();
      masterBus = audioCtx.createGain();
      masterBus.gain.value = 1.0;

      masterLimiter = audioCtx.createDynamicsCompressor();
      masterLimiter.threshold.value = -4.0;
      masterLimiter.knee.value = 6.0;
      masterLimiter.ratio.value = 18.0;
      masterLimiter.attack.value = 0.001;
      masterLimiter.release.value = 0.09;

      masterOutGain = audioCtx.createGain();
      masterOutGain.gain.value = 0.82;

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
  if (synthBgmGain) {
    synthBgmGain.gain.cancelScheduledValues(now);
    synthBgmGain.gain.setValueAtTime(Math.max(0.0001, synthBgmGain.gain.value), now);
    synthBgmGain.gain.linearRampToValueAtTime(soundEnabled ? 0.52 : 0.0001, now + 0.08);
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
// 1. くらやみつりばし外部BGMの先読み
// ==========================================
export async function preloadBgm(statusEl) {
  for (const url of BGM_CANDIDATES) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        bgmRawBytes = await res.arrayBuffer();
        if (statusEl) {
          statusEl.textContent = `🎵 BGM準備OK（つりばし: ${url.replace('./', '')} / スタジアム: トランペット＆シンバル版）`;
          statusEl.style.color = '#15803d';
        }
        return;
      }
    } catch (_) {}
  }
  if (statusEl) {
    statusEl.textContent = '🎵 ハッピースタジアムBGM内蔵OK（トランペット＆シンバル版）';
    statusEl.style.color = '#0369a1';
  }
}

// ==========================================
// 2. ハッピースタジアム専用BGM（トランペット＆重厚ドラム＆小さいシンバル）
// ==========================================
const STADIUM_BPM = 144;
const STEP_DUR = 60 / STADIUM_BPM / 2; // 8分音符（約0.208秒）

// 元の譜面＆曲調を完全維持（64ステップ＝8小節）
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
  if (!audioCtx || drumNoiseBuffer) return;
  const len = Math.floor(audioCtx.sampleRate * 0.55);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  drumNoiseBuffer = buf;
}

// 🎺 クリーン＆華やかなトランペット（クリックゼロ・適正ゲイン）
function playTrumpetNote(midi, time, duration, targetBus) {
  const freq = midiToFreq(midi);

  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  osc1.type = 'sawtooth';
  osc2.type = 'sawtooth';

  osc1.frequency.setValueAtTime(freq * 0.992, time);
  osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.024);
  osc2.frequency.setValueAtTime(freq * 0.992, time);
  osc2.frequency.exponentialRampToValueAtTime(freq, time + 0.024);
  osc2.detune.setValueAtTime(6.5, time);

  const preMix = audioCtx.createGain();
  preMix.gain.value = 0.5;
  osc1.connect(preMix);
  osc2.connect(preMix);

  if (duration > STEP_DUR * 1.3) {
    const vibLfo = audioCtx.createOscillator();
    const vibGain = audioCtx.createGain();
    vibLfo.type = 'sine';
    vibLfo.frequency.value = 5.5;
    vibGain.gain.setValueAtTime(0.001, time);
    vibGain.gain.linearRampToValueAtTime(0.001, time + 0.12);
    vibGain.gain.linearRampToValueAtTime(7.5, time + 0.28);
    vibLfo.connect(vibGain);
    vibGain.connect(osc1.detune);
    vibGain.connect(osc2.detune);
    vibLfo.start(time);
    vibLfo.stop(time + duration + 0.05);
  }

  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 1.1;
  lp.frequency.setValueAtTime(640, time);
  lp.frequency.exponentialRampToValueAtTime(3400, time + 0.045);
  lp.frequency.exponentialRampToValueAtTime(2200, time + Math.max(0.09, duration * 0.8));

  const bell = audioCtx.createBiquadFilter();
  bell.type = 'peaking';
  bell.frequency.value = 1420;
  bell.Q.value = 1.6;
  bell.gain.value = 4.5;

  const amp = audioCtx.createGain();
  const sustainEnd = Math.max(time + 0.05, time + duration - 0.045);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.14, time + 0.028);
  amp.gain.linearRampToValueAtTime(0.115, sustainEnd);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.03);

  preMix.connect(lp);
  lp.connect(bell);
  bell.connect(amp);
  amp.connect(targetBus);

  osc1.start(time);
  osc2.start(time);
  osc1.stop(time + duration + 0.045);
  osc2.stop(time + duration + 0.045);
}

// 🥁 歪みノイズゼロ＆ズッシリ重厚な3層バスドラム
function playHeavyKick(time, targetBus, accent = 1.0) {
  const sub = audioCtx.createOscillator();
  const subG = audioCtx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(145, time);
  sub.frequency.exponentialRampToValueAtTime(48, time + 0.055);
  sub.frequency.exponentialRampToValueAtTime(38, time + 0.24);
  subG.gain.setValueAtTime(0.0001, time);
  subG.gain.linearRampToValueAtTime(0.36 * accent, time + 0.004);
  subG.gain.exponentialRampToValueAtTime(0.0001, time + 0.26);
  sub.connect(subG);
  subG.connect(targetBus);
  sub.start(time);
  sub.stop(time + 0.28);

  const weight = audioCtx.createOscillator();
  const weightLp = audioCtx.createBiquadFilter();
  const weightG = audioCtx.createGain();
  weight.type = 'triangle';
  weight.frequency.setValueAtTime(115, time);
  weight.frequency.exponentialRampToValueAtTime(62, time + 0.14);
  weightLp.type = 'lowpass';
  weightLp.frequency.value = 240;
  weightG.gain.setValueAtTime(0.0001, time);
  weightG.gain.linearRampToValueAtTime(0.22 * accent, time + 0.005);
  weightG.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
  weight.connect(weightLp);
  weightLp.connect(weightG);
  weightG.connect(targetBus);
  weight.start(time);
  weight.stop(time + 0.2);

  const punch = audioCtx.createOscillator();
  const punchG = audioCtx.createGain();
  punch.type = 'triangle';
  punch.frequency.setValueAtTime(280, time);
  punch.frequency.exponentialRampToValueAtTime(90, time + 0.025);
  punchG.gain.setValueAtTime(0.0001, time);
  punchG.gain.linearRampToValueAtTime(0.14 * accent, time + 0.003);
  punchG.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);
  punch.connect(punchG);
  punchG.connect(targetBus);
  punch.start(time);
  punch.stop(time + 0.038);
}

// 🥁 クリーンで重厚なスタジアム・スネアドラム
function playHeavySnare(time, targetBus) {
  const tone = audioCtx.createOscillator();
  const toneG = audioCtx.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(215, time);
  tone.frequency.exponentialRampToValueAtTime(120, time + 0.095);
  toneG.gain.setValueAtTime(0.0001, time);
  toneG.gain.linearRampToValueAtTime(0.19, time + 0.004);
  toneG.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
  tone.connect(toneG);
  toneG.connect(targetBus);
  tone.start(time);
  tone.stop(time + 0.13);

  if (drumNoiseBuffer) {
    const noise = audioCtx.createBufferSource();
    noise.buffer = drumNoiseBuffer;
    const filt = audioCtx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1550;
    filt.Q.value = 0.7;

    const nG = audioCtx.createGain();
    nG.gain.setValueAtTime(0.0001, time);
    nG.gain.linearRampToValueAtTime(0.17, time + 0.004);
    nG.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);

    noise.connect(filt);
    filt.connect(nG);
    nG.connect(targetBus);
    noise.start(time);
    noise.stop(time + 0.19);
  }
}

// 🥁 クリーンな重厚フロアタム
function playHeavyTom(time, startFreq, endFreq, targetBus) {
  const osc = audioCtx.createOscillator();
  const lp = audioCtx.createBiquadFilter();
  const g = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(startFreq, time);
  osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.17);
  lp.type = 'lowpass';
  lp.frequency.value = 420;
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(0.24, time + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.21);
  osc.connect(lp);
  lp.connect(g);
  g.connect(targetBus);
  osc.start(time);
  osc.stop(time + 0.23);
}

// ✨ 節目のクラッシュシンバル
function playCrashCymbal(time, targetBus) {
  if (!drumNoiseBuffer) return;
  const src = audioCtx.createBufferSource();
  src.buffer = drumNoiseBuffer;
  const hp = audioCtx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 4800;
  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 10200;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(0.075, time + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.44);
  src.connect(hp);
  hp.connect(lp);
  lp.connect(g);
  g.connect(targetBus);
  src.start(time);
  src.stop(time + 0.47);
}

// ✨ 小さいシンバル①：スプラッシュシンバル（澄んだ金属倍音＋歯切れ良い「シャッ！」）
function playSplashCymbal(time, targetBus, accent = 1.0) {
  const mix = audioCtx.createGain();
  const hp = audioCtx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 3400;
  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 10500;

  const amp = audioCtx.createGain();
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.055 * accent, time + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

  // 非整数倍音の金属共鳴で「小さいシンバル」特有の澄んだ響きを作る
  const metalFreqs = [3120, 4180, 5430, 6790];
  for (const f of metalFreqs) {
    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, time);
    const og = audioCtx.createGain();
    og.gain.value = 0.22;
    osc.connect(og);
    og.connect(mix);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  // 金属のキラキラした息吹（クリーンな帯域制限ノイズ）
  if (drumNoiseBuffer) {
    const nSrc = audioCtx.createBufferSource();
    nSrc.buffer = drumNoiseBuffer;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 6200;
    bp.Q.value = 1.4;
    const ng = audioCtx.createGain();
    ng.gain.value = 0.65;
    nSrc.connect(bp);
    bp.connect(ng);
    ng.connect(mix);
    nSrc.start(time);
    nSrc.stop(time + 0.26);
  }

  mix.connect(hp);
  hp.connect(lp);
  lp.connect(amp);
  amp.connect(targetBus);
}

// 🔔 小さいシンバル②：タンバリンのジングル（明るく刻む「チッ・シャッ！」）
function playTambourine(time, targetBus, accent = 1.0) {
  const mix = audioCtx.createGain();
  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 10800;

  const amp = audioCtx.createGain();
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.042 * accent, time + 0.003);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

  // 小さな金属板（ジングル）の澄んだ高音成分
  for (const f of [5280, 6910, 8420]) {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, time);
    const og = audioCtx.createGain();
    og.gain.value = 0.24;
    osc.connect(og);
    og.connect(mix);
    osc.start(time);
    osc.stop(time + 0.095);
  }

  if (drumNoiseBuffer) {
    const nSrc = audioCtx.createBufferSource();
    nSrc.buffer = drumNoiseBuffer;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 7800;
    bp.Q.value = 2.0;
    const ng = audioCtx.createGain();
    ng.gain.value = 0.55;
    nSrc.connect(bp);
    bp.connect(ng);
    ng.connect(mix);
    nSrc.start(time);
    nSrc.stop(time + 0.095);
  }

  mix.connect(lp);
  lp.connect(amp);
  amp.connect(targetBus);
}

function scheduleStadiumStep(stepIdx, time) {
  if (!audioCtx || !synthComp || !brassBus) return;
  const s = stepIdx % 64;
  const bar = Math.floor(s / 8);
  const beatInBar = s % 8;

  // 1) 主旋律：トランペット
  const leadMidi = STADIUM_LEAD[s];
  if (leadMidi > 0) {
    const nextRest = STADIUM_LEAD[(s + 1) % 64] === 0;
    const dur = nextRest ? STEP_DUR * 1.8 : STEP_DUR * 0.94;
    playTrumpetNote(leadMidi, time, dur, brassBus);
  }

  // 2) ファンキーベース
  const bassMidi = STADIUM_BASS[s];
  if (bassMidi > 0) {
    const osc = audioCtx.createOscillator();
    const lp = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToFreq(bassMidi), time);
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.19, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, time + STEP_DUR * 0.94);
    osc.connect(lp);
    lp.connect(g);
    g.connect(synthComp);
    osc.start(time);
    osc.stop(time + STEP_DUR);
  }

  // 3) 裏拍コードスタブ
  if (beatInBar % 2 === 1) {
    const chord = STADIUM_CHORDS[bar];
    for (const m of chord) {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(m), time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(0.032, time + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
      osc.connect(g);
      g.connect(synthComp);
      osc.start(time);
      osc.stop(time + 0.12);
    }
  }

  // 4) 重厚スタジアム・ドラム＋小さいシンバル（スプラッシュ＆タンバリン）！
  ensureDrumNoiseBuffer();

  // 1小節目・5小節目の頭にクラッシュシンバル
  if ((bar === 0 || bar === 4) && beatInBar === 0) {
    playCrashCymbal(time, synthComp);
  }

  // 小さいシンバル①：スプラッシュシンバル（フレーズの合間＆キメで爽快に「シャッ！」）
  if (
    (bar === 1 && beatInBar === 6) ||
    (bar === 3 && beatInBar === 4) ||
    (bar === 5 && beatInBar === 6) ||
    (bar === 6 && beatInBar === 4)
  ) {
    playSplashCymbal(time, synthComp, 1.0);
  }

  // 小さいシンバル②：タンバリンのジングル（2・4拍目のアクセント＆後半サビで軽快な裏拍！）
  if (beatInBar === 2 || beatInBar === 6) {
    playTambourine(time, synthComp, 1.0);
  } else if (bar >= 4 && beatInBar % 2 === 1) {
    playTambourine(time, synthComp, 0.62);
  }

  // 重厚バスドラム
  if (beatInBar === 0 || beatInBar === 4) {
    playHeavyKick(time, synthComp, 1.0);
  } else if ((bar % 2 === 1 && beatInBar === 3) || (bar % 2 === 0 && beatInBar === 5)) {
    playHeavyKick(time, synthComp, 0.8);
  }

  // 重厚スネア＆タムフィルイン
  if ((bar === 3 || bar === 7) && beatInBar === 6) {
    playHeavySnare(time, synthComp);
    playHeavyTom(time, 142, 80, synthComp);
  } else if ((bar === 3 || bar === 7) && beatInBar === 7) {
    playHeavyTom(time, 110, 60, synthComp);
    playHeavyKick(time, synthComp, 0.72);
  } else if (beatInBar === 2 || beatInBar === 6) {
    playHeavySnare(time, synthComp);
  }

  // タイトなハイハット
  if (drumNoiseBuffer) {
    const hh = audioCtx.createBufferSource();
    hh.buffer = drumNoiseBuffer;
    const filt = audioCtx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 7400;
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 11000;
    const hg = audioCtx.createGain();
    const isOffbeat = beatInBar % 2 === 1;
    hg.gain.setValueAtTime(0.0001, time);
    hg.gain.linearRampToValueAtTime(isOffbeat ? 0.042 : 0.022, time + 0.003);
    hg.gain.exponentialRampToValueAtTime(0.0001, time + (isOffbeat ? 0.055 : 0.03));
    hh.connect(filt);
    filt.connect(lp);
    lp.connect(hg);
    hg.connect(synthComp);
    hh.start(time);
    hh.stop(time + 0.065);
  }
}

function stopSynthBgm(fadeSec = 0.25) {
  if (synthTimer) {
    clearInterval(synthTimer);
    synthTimer = null;
  }
  const g = synthBgmGain;
  const comp = synthComp;
  const bBus = brassBus;
  const bDel = brassDelay;
  synthBgmGain = null;
  synthComp = null;
  brassBus = null;
  brassDelay = null;

  if (g && audioCtx) {
    try {
      const now = audioCtx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
      g.gain.linearRampToValueAtTime(0.0001, now + Math.max(0.05, fadeSec));
      setTimeout(() => {
        try { if (bDel) bDel.disconnect(); } catch (_) {}
        try { if (bBus) bBus.disconnect(); } catch (_) {}
        try { if (comp) comp.disconnect(); } catch (_) {}
        try { g.disconnect(); } catch (_) {}
      }, Math.ceil(fadeSec * 1000) + 60);
    } catch (_) {}
  }
}

function startStadiumSynthBgm() {
  stopSynthBgm(0.08);
  initAudio();
  if (!audioCtx || !masterBus) return;

  ensureDrumNoiseBuffer();

  const g = audioCtx.createGain();
  const now = audioCtx.currentTime;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(soundEnabled ? 0.52 : 0.0001, now + 0.22);

  const comp = audioCtx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 10;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.004;
  comp.release.value = 0.12;
  comp.connect(g);
  g.connect(masterBus);

  const bBus = audioCtx.createGain();
  bBus.gain.value = 1.0;
  bBus.connect(comp);

  const del = audioCtx.createDelay(0.25);
  del.delayTime.value = 0.085;
  const delGain = audioCtx.createGain();
  delGain.gain.value = 0.16;
  bBus.connect(del);
  del.connect(delGain);
  delGain.connect(comp);

  synthBgmGain = g;
  synthComp = comp;
  brassBus = bBus;
  brassDelay = del;

  synthStep = 0;
  synthNextTime = now + 0.06;

  synthTimer = setInterval(() => {
    if (!audioCtx || !synthBgmGain) return;
    if (audioCtx.state !== 'running') return;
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

  if (course.bgmId === 'happy_stadium') {
    startStadiumSynthBgm();
    return;
  }

  if (course.bgmId !== 'kurayami') return;

  const myToken = ++bgmToken;
  initAudio();
  if (!audioCtx || !masterBus) return;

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
    const targetVol = soundEnabled ? 0.52 : 0.0001;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(targetVol, now + 0.35);

    src.connect(gain);
    gain.connect(masterBus);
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

  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    let pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.065;
    b6 = white * 0.115926;
    const swell = 0.88 + 0.12 * Math.sin((i / len) * Math.PI * 6);
    out[i] = Math.max(-0.85, Math.min(0.85, pink * swell));
  }

  const fadeSamples = Math.floor(sr * 0.18);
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

  if (!src) return;
  try {
    if (g && audioCtx && fadeSec > 0) {
      const now = audioCtx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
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
  if (!audioCtx || !masterBus || myToken !== crowdToken) return;

  try {
    ensureCrowdBuffer();
    if (!crowdBuffer) return;

    const src = audioCtx.createBufferSource();
    src.buffer = crowdBuffer;
    src.loop = true;

    const filtA = audioCtx.createBiquadFilter();
    filtA.type = 'bandpass';
    filtA.frequency.value = 680;
    filtA.Q.value = 1.8;

    const filtB = audioCtx.createBiquadFilter();
    filtB.type = 'bandpass';
    filtB.frequency.value = 1420;
    filtB.Q.value = 2.0;

    const gainA = audioCtx.createGain();
    gainA.gain.value = 0.48;
    const gainB = audioCtx.createGain();
    gainB.gain.value = 0.36;

    const lfo1 = audioCtx.createOscillator();
    lfo1.type = 'sine';
    lfo1.frequency.value = 0.32;
    const lfo1Depth = audioCtx.createGain();
    lfo1Depth.gain.value = 110;
    lfo1.connect(lfo1Depth);
    lfo1Depth.connect(filtA.frequency);

    const lfo2 = audioCtx.createOscillator();
    lfo2.type = 'sine';
    lfo2.frequency.value = 0.46;
    const lfo2Depth = audioCtx.createGain();
    lfo2Depth.gain.value = 180;
    lfo2.connect(lfo2Depth);
    lfo2Depth.connect(filtB.frequency);

    const master = audioCtx.createGain();
    const now = audioCtx.currentTime;
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(soundEnabled ? 0.36 : 0.0001, now + 0.65);
    master.gain.linearRampToValueAtTime(soundEnabled ? 0.24 : 0.0001, now + 2.2);

    src.connect(filtA);
    src.connect(filtB);
    filtA.connect(gainA);
    filtB.connect(gainB);
    gainA.connect(master);
    gainB.connect(master);
    master.connect(masterBus);

    src.start(now);
    lfo1.start(now);
    lfo2.start(now);

    crowdSource = src;
    crowdLfo1 = lfo1;
    crowdLfo2 = lfo2;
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
// 5. 効果音シンセ（全フェードイン＆マスターバス経由でノイズゼロ）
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
    src.start(now);
    src.stop(now + duration + 0.01);
  } catch (_) {}
}

export const sfx = {
  uiSelect: () => {
    playTone(620, 880, 0.07, 'triangle', 0.14);
  },
  uiConfirm: () => {
    playTone(523, 523, 0.08, 'triangle', 0.13, 0.00);
    playTone(659, 659, 0.08, 'triangle', 0.13, 0.06);
    playTone(1046, 1046, 0.16, 'triangle', 0.14, 0.12);
  },
  uiBack: () => {
    playTone(460, 270, 0.11, 'triangle', 0.13);
  },
  uiToggle: () => {
    playTone(720, 960, 0.06, 'sine', 0.13);
  },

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
