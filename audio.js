// ==========================================
// サウンド・シームレスBGM・スタジアム観客歓声モジュール
// （OfflineAudioContext事前焼き上げ方式：長時間でも音割れ・ノイズ完全ゼロ版）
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

// BGM（くらやみつりばし / ハッピースタジアム共通の超軽量1本再生！）
let bgmRawBytes = null;
let kurayamiBuffer = null;
let stadiumBuffer = null;
let stadiumRenderPromise = null;
let bgmSource = null;
let bgmGain = null;
let bgmToken = 0;

// スタジアム観客歓声SE（事前焼き上げ済み超軽量1本再生！）
let crowdBakedBuffer = null;
let crowdRenderPromise = null;
let crowdSource = null;
let crowdMasterGain = null;
let crowdToken = 0;

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      audioCtx = new AC();
      masterBus = audioCtx.createGain();
      masterBus.gain.value = 1.0;

      // ポンピング歪みを起こさない透明な安全リミッター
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
// 1. くらやみつりばし外部BGMの先読み
// ==========================================
export async function preloadBgm(statusEl) {
  for (const url of BGM_CANDIDATES) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        bgmRawBytes = await res.arrayBuffer();
        if (statusEl) {
          statusEl.textContent = `🎵 BGM準備OK（つりばし: ${url.replace('./', '')} / スタジアム: 高音質軽量版）`;
          statusEl.style.color = '#15803d';
        }
        return;
      }
    } catch (_) {}
  }
  if (statusEl) {
    statusEl.textContent = '🎵 ハッピースタジアムBGM内蔵OK（高音質・音割れ対策版）';
    statusEl.style.color = '#0369a1';
  }
}

// ==========================================
// 2. ハッピースタジアム専用BGMの事前焼き上げ（OfflineAudioContext）
//    ※譜面・トランペット・重厚ドラム・小さいシンバルをそのまま1枚の綺麗な波形に変換！
// ==========================================
const STADIUM_BPM = 144;
const STEP_DUR = 60 / STADIUM_BPM / 2; // 8分音符
const LOOP_STEPS = 64;                 // 8小節
const LOOP_DUR = STEP_DUR * LOOP_STEPS;

const STADIUM_LEAD = [
  72, 0, 76, 79, 0, 76, 72, 74,
  77, 0, 76, 74, 72, 0, 69, 0,
  74, 0, 71, 74, 79, 0, 77, 74,
  76, 0, 72, 0, 79, 0, 79, 0,
  81, 0, 79, 77, 0, 76, 74, 72,
  79, 0, 77, 74, 0, 71, 74, 79,
  76, 79, 83, 0, 81, 79, 76, 72,
  74, 0, 76, 77, 79, 0, 74, 71,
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
  [60, 64, 67], [65, 69, 72], [62, 67, 71], [60, 64, 67],
  [65, 69, 72], [62, 67, 71], [64, 67, 71], [62, 67, 71],
];

function createNoiseBufFor(ctx, sec = 0.55) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function scheduleTrumpetOffline(ctx, midi, time, duration, target) {
  const freq = midiToFreq(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc2.type = 'sawtooth';

  osc1.frequency.setValueAtTime(freq * 0.992, time);
  osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.024);
  osc2.frequency.setValueAtTime(freq * 0.992, time);
  osc2.frequency.exponentialRampToValueAtTime(freq, time + 0.024);
  osc2.detune.setValueAtTime(6.5, time);

  const preMix = ctx.createGain();
  preMix.gain.value = 0.5;
  osc1.connect(preMix);
  osc2.connect(preMix);

  if (duration > STEP_DUR * 1.3) {
    const vib = ctx.createOscillator();
    const vg = ctx.createGain();
    vib.type = 'sine';
    vib.frequency.value = 5.5;
    vg.gain.setValueAtTime(0.001, time);
    vg.gain.linearRampToValueAtTime(0.001, time + 0.12);
    vg.gain.linearRampToValueAtTime(7.5, time + 0.28);
    vib.connect(vg);
    vg.connect(osc1.detune);
    vg.connect(osc2.detune);
    vib.start(time);
    vib.stop(time + duration + 0.05);
  }

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 1.1;
  lp.frequency.setValueAtTime(640, time);
  lp.frequency.exponentialRampToValueAtTime(3400, time + 0.045);
  lp.frequency.exponentialRampToValueAtTime(2200, time + Math.max(0.09, duration * 0.8));

  const bell = ctx.createBiquadFilter();
  bell.type = 'peaking';
  bell.frequency.value = 1420;
  bell.Q.value = 1.6;
  bell.gain.value = 4.5;

  const amp = ctx.createGain();
  const sustainEnd = Math.max(time + 0.05, time + duration - 0.045);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.16, time + 0.028);
  amp.gain.linearRampToValueAtTime(0.13, sustainEnd);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.03);

  preMix.connect(lp);
  lp.connect(bell);
  bell.connect(amp);
  amp.connect(target);

  osc1.start(time);
  osc2.start(time);
  osc1.stop(time + duration + 0.045);
  osc2.stop(time + duration + 0.045);
}

function scheduleHeavyKickOffline(ctx, time, target, accent = 1.0) {
  const sub = ctx.createOscillator();
  const subG = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(145, time);
  sub.frequency.exponentialRampToValueAtTime(48, time + 0.055);
  sub.frequency.exponentialRampToValueAtTime(38, time + 0.24);
  subG.gain.setValueAtTime(0.0001, time);
  subG.gain.linearRampToValueAtTime(0.38 * accent, time + 0.004);
  subG.gain.exponentialRampToValueAtTime(0.0001, time + 0.26);
  sub.connect(subG);
  subG.connect(target);
  sub.start(time);
  sub.stop(time + 0.28);

  const weight = ctx.createOscillator();
  const weightLp = ctx.createBiquadFilter();
  const weightG = ctx.createGain();
  weight.type = 'triangle';
  weight.frequency.setValueAtTime(115, time);
  weight.frequency.exponentialRampToValueAtTime(62, time + 0.14);
  weightLp.type = 'lowpass';
  weightLp.frequency.value = 240;
  weightG.gain.setValueAtTime(0.0001, time);
  weightG.gain.linearRampToValueAtTime(0.24 * accent, time + 0.005);
  weightG.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
  weight.connect(weightLp);
  weightLp.connect(weightG);
  weightG.connect(target);
  weight.start(time);
  weight.stop(time + 0.2);

  const punch = ctx.createOscillator();
  const punchG = ctx.createGain();
  punch.type = 'triangle';
  punch.frequency.setValueAtTime(280, time);
  punch.frequency.exponentialRampToValueAtTime(90, time + 0.025);
  punchG.gain.setValueAtTime(0.0001, time);
  punchG.gain.linearRampToValueAtTime(0.14 * accent, time + 0.003);
  punchG.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);
  punch.connect(punchG);
  punchG.connect(target);
  punch.start(time);
  punch.stop(time + 0.038);
}

function scheduleHeavySnareOffline(ctx, noiseBuf, time, target) {
  const tone = ctx.createOscillator();
  const toneG = ctx.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(215, time);
  tone.frequency.exponentialRampToValueAtTime(120, time + 0.095);
  toneG.gain.setValueAtTime(0.0001, time);
  toneG.gain.linearRampToValueAtTime(0.20, time + 0.004);
  toneG.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
  tone.connect(toneG);
  toneG.connect(target);
  tone.start(time);
  tone.stop(time + 0.13);

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;
  const filt = ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.value = 1550;
  filt.Q.value = 0.7;
  const nG = ctx.createGain();
  nG.gain.setValueAtTime(0.0001, time);
  nG.gain.linearRampToValueAtTime(0.18, time + 0.004);
  nG.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);
  noise.connect(filt);
  filt.connect(nG);
  nG.connect(target);
  noise.start(time);
  noise.stop(time + 0.19);
}

function scheduleHeavyTomOffline(ctx, time, startFreq, endFreq, target) {
  const osc = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const g = ctx.createGain();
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
  g.connect(target);
  osc.start(time);
  osc.stop(time + 0.23);
}

function scheduleCrashOffline(ctx, noiseBuf, time, target) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 4800;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 10200;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(0.08, time + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.44);
  src.connect(hp);
  hp.connect(lp);
  lp.connect(g);
  g.connect(target);
  src.start(time);
  src.stop(time + 0.47);
}

// 小さいシンバル①：スプラッシュシンバル
function scheduleSplashOffline(ctx, noiseBuf, time, target, accent = 1.0) {
  const mix = ctx.createGain();
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 3400;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 10500;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.06 * accent, time + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

  for (const f of [3120, 4180, 5430, 6790]) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, time);
    const og = ctx.createGain();
    og.gain.value = 0.22;
    osc.connect(og);
    og.connect(mix);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  const nSrc = ctx.createBufferSource();
  nSrc.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 6200;
  bp.Q.value = 1.4;
  const ng = ctx.createGain();
  ng.gain.value = 0.65;
  nSrc.connect(bp);
  bp.connect(ng);
  ng.connect(mix);
  nSrc.start(time);
  nSrc.stop(time + 0.26);

  mix.connect(hp);
  hp.connect(lp);
  lp.connect(amp);
  amp.connect(target);
}

// 小さいシンバル②：タンバリンのジングル
function scheduleTambourineOffline(ctx, noiseBuf, time, target, accent = 1.0) {
  const mix = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 10800;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.045 * accent, time + 0.003);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

  for (const f of [5280, 6910, 8420]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, time);
    const og = ctx.createGain();
    og.gain.value = 0.24;
    osc.connect(og);
    og.connect(mix);
    osc.start(time);
    osc.stop(time + 0.095);
  }

  const nSrc = ctx.createBufferSource();
  nSrc.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 7800;
  bp.Q.value = 2.0;
  const ng = ctx.createGain();
  ng.gain.value = 0.55;
  nSrc.connect(bp);
  bp.connect(ng);
  ng.connect(mix);
  nSrc.start(time);
  nSrc.stop(time + 0.095);

  mix.connect(lp);
  lp.connect(amp);
  amp.connect(target);
}

// 8小節を事前焼き上げ＋残響ラップアラウンド＋数学的ノーマライズ（音割れ0%保証！）
async function ensureStadiumBgmBuffer() {
  if (stadiumBuffer) return stadiumBuffer;
  if (stadiumRenderPromise) return stadiumRenderPromise;

  stadiumRenderPromise = (async () => {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC || !audioCtx) return null;

    const sr = 44100;
    const tailDur = 1.1;
    const totalSamples = Math.ceil((LOOP_DUR + tailDur) * sr);
    const offCtx = new OAC(1, totalSamples, sr);

    const comp = offCtx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 10;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.004;
    comp.release.value = 0.12;
    comp.connect(offCtx.destination);

    // トランペット専用バス（スタジアム残響）
    const bBus = offCtx.createGain();
    bBus.gain.value = 1.0;
    bBus.connect(comp);
    const del = offCtx.createDelay(0.25);
    del.delayTime.value = 0.085;
    const delG = offCtx.createGain();
    delG.gain.value = 0.16;
    bBus.connect(del);
    del.connect(delG);
    delG.connect(comp);

    const noiseBuf = createNoiseBufFor(offCtx, 0.55);

    for (let s = 0; s < LOOP_STEPS; s++) {
      const time = s * STEP_DUR;
      const bar = Math.floor(s / 8);
      const beatInBar = s % 8;

      // 1) 主旋律：トランペット
      const leadMidi = STADIUM_LEAD[s];
      if (leadMidi > 0) {
        const nextRest = STADIUM_LEAD[(s + 1) % 64] === 0;
        const dur = nextRest ? STEP_DUR * 1.8 : STEP_DUR * 0.94;
        scheduleTrumpetOffline(offCtx, leadMidi, time, dur, bBus);
      }

      // 2) ファンキーベース
      const bassMidi = STADIUM_BASS[s];
      if (bassMidi > 0) {
        const osc = offCtx.createOscillator();
        const lp = offCtx.createBiquadFilter();
        const g = offCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(midiToFreq(bassMidi), time);
        lp.type = 'lowpass';
        lp.frequency.value = 380;
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(0.20, time + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, time + STEP_DUR * 0.94);
        osc.connect(lp);
        lp.connect(g);
        g.connect(comp);
        osc.start(time);
        osc.stop(time + STEP_DUR);
      }

      // 3) 裏拍コードスタブ
      if (beatInBar % 2 === 1) {
        for (const m of STADIUM_CHORDS[bar]) {
          const osc = offCtx.createOscillator();
          const g = offCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(midiToFreq(m), time);
          g.gain.setValueAtTime(0.0001, time);
          g.gain.linearRampToValueAtTime(0.032, time + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
          osc.connect(g);
          g.connect(comp);
          osc.start(time);
          osc.stop(time + 0.12);
        }
      }

      // 4) 重厚ドラム＋小さいシンバル（スプラッシュ＆タンバリン）
      if ((bar === 0 || bar === 4) && beatInBar === 0) {
        scheduleCrashOffline(offCtx, noiseBuf, time, comp);
      }
      if (
        (bar === 1 && beatInBar === 6) ||
        (bar === 3 && beatInBar === 4) ||
        (bar === 5 && beatInBar === 6) ||
        (bar === 6 && beatInBar === 4)
      ) {
        scheduleSplashOffline(offCtx, noiseBuf, time, comp, 1.0);
      }
      if (beatInBar === 2 || beatInBar === 6) {
        scheduleTambourineOffline(offCtx, noiseBuf, time, comp, 1.0);
      } else if (bar >= 4 && beatInBar % 2 === 1) {
        scheduleTambourineOffline(offCtx, noiseBuf, time, comp, 0.62);
      }

      if (beatInBar === 0 || beatInBar === 4) {
        scheduleHeavyKickOffline(offCtx, time, comp, 1.0);
      } else if ((bar % 2 === 1 && beatInBar === 3) || (bar % 2 === 0 && beatInBar === 5)) {
        scheduleHeavyKickOffline(offCtx, time, comp, 0.8);
      }

      if ((bar === 3 || bar === 7) && beatInBar === 6) {
        scheduleHeavySnareOffline(offCtx, noiseBuf, time, comp);
        scheduleHeavyTomOffline(offCtx, time, 142, 80, comp);
      } else if ((bar === 3 || bar === 7) && beatInBar === 7) {
        scheduleHeavyTomOffline(offCtx, time, 110, 60, comp);
        scheduleHeavyKickOffline(offCtx, time, comp, 0.72);
      } else if (beatInBar === 2 || beatInBar === 6) {
        scheduleHeavySnareOffline(offCtx, noiseBuf, time, comp);
      }

      // タイトなハイハット
      const hh = offCtx.createBufferSource();
      hh.buffer = noiseBuf;
      const filt = offCtx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 7400;
      const lp = offCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 11000;
      const hg = offCtx.createGain();
      const isOffbeat = beatInBar % 2 === 1;
      hg.gain.setValueAtTime(0.0001, time);
      hg.gain.linearRampToValueAtTime(isOffbeat ? 0.044 : 0.024, time + 0.003);
      hg.gain.exponentialRampToValueAtTime(0.0001, time + (isOffbeat ? 0.055 : 0.03));
      hh.connect(filt);
      filt.connect(lp);
      lp.connect(hg);
      hg.connect(comp);
      hh.start(time);
      hh.stop(time + 0.065);
    }

    const rendered = await offCtx.startRendering();
    const srcData = rendered.getChannelData(0);

    // ちょうど8小節分に切り出し、末尾の残響テールを先頭へ溶け込ませて完全シームレス化！
    const loopSamples = Math.round(LOOP_DUR * sr);
    const finalBuf = audioCtx.createBuffer(1, loopSamples, sr);
    const out = finalBuf.getChannelData(0);

    let mean = 0;
    for (let i = 0; i < loopSamples; i++) {
      let val = srcData[i];
      if (loopSamples + i < srcData.length) {
        val += srcData[loopSamples + i];
      }
      out[i] = val;
      mean += val;
    }
    mean /= loopSamples;

    // DCオフセット除去＆全サンプルの最大振幅を安全な 0.78 へ厳密ノーマライズ！
    let maxPeak = 0;
    for (let i = 0; i < loopSamples; i++) {
      out[i] -= mean;
      const a = Math.abs(out[i]);
      if (a > maxPeak) maxPeak = a;
    }
    const normScale = maxPeak > 0.0001 ? 0.78 / maxPeak : 1.0;
    for (let i = 0; i < loopSamples; i++) {
      out[i] *= normScale;
    }

    stadiumBuffer = finalBuf;
    return stadiumBuffer;
  })();

  try {
    return await stadiumRenderPromise;
  } catch (_) {
    stadiumRenderPromise = null;
    return null;
  }
}

// ==========================================
// 3. BGM統合コントロール（つりばし & スタジアム どちらも超軽量1本ループ！）
// ==========================================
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
      playBuffer = await ensureStadiumBgmBuffer();
      if (myToken !== bgmToken || !playBuffer) return;
      loopStart = 0;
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
        loopStart = 0;
        loopEnd = playBuffer.duration;
      }
    } else {
      return;
    }

    // たった1個の AudioBufferSourceNode で超軽量ループ再生！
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
// 4. ハッピースタジアム専用：観客の「ワーーッ！」歓声SE（こちらも事前焼き上げで超軽量！）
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

    // 温かみのあるピンクノイズを作成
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
    lfo1.frequency.value = 0.5; // 4秒でちょうど2周期＝ループ境界が完全一致！
    const d1 = offCtx.createGain();
    d1.gain.value = 105;
    lfo1.connect(d1);
    d1.connect(filtA.frequency);

    const lfo2 = offCtx.createOscillator();
    lfo2.type = 'sine';
    lfo2.frequency.value = 0.75; // 4秒でちょうど3周期＝ループ境界が完全一致！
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

    // 4秒ループ切り出し＆クロスフェード＆安全な 0.55 ピークへ厳密ノーマライズ！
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

  // カウントダウン中にスタジアムBGMも裏で一瞬で事前焼き上げしておく！
  ensureStadiumBgmBuffer();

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
// 5. 効果音シンセ（終了時に自動disconnectでメモリ＆CPUリークゼロ！）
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
