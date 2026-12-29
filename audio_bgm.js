// ==========================================
// 内蔵オリジナルBGM 事前焼き上げエンジン（OfflineAudioContext）
// ・ハッピースタジアム（トランペット＆重厚ドラム＆小さいシンバル）
// ・うちゅうきち（SFスペース・アルペジオ＆シンセリード）
// ※全サンプル自動ノーマライズ＆残響ラップアラウンドで音割れ・ノイズ0%保証！
// ==========================================

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function createNoiseBufFor(ctx, sec = 0.55) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

// 共通：末尾の残響を先頭へ溶け込ませ、DCオフセット除去＆0.78ピークへ正規化！
function finalizeSeamlessLoopBuffer(audioCtx, rendered, loopSamples, sr, targetPeak = 0.78) {
  const srcData = rendered.getChannelData(0);
  const finalBuf = audioCtx.createBuffer(1, loopSamples, sr);
  const out = finalBuf.getChannelData(0);

  let mean = 0;
  for (let i = 0; i < loopSamples; i++) {
    let val = srcData[i] || 0;
    if (loopSamples + i < srcData.length) {
      val += srcData[loopSamples + i];
    }
    out[i] = val;
    mean += val;
  }
  mean /= loopSamples;

  let maxPeak = 0;
  for (let i = 0; i < loopSamples; i++) {
    out[i] -= mean;
    const a = Math.abs(out[i]);
    if (a > maxPeak) maxPeak = a;
  }
  const normScale = maxPeak > 0.0001 ? targetPeak / maxPeak : 1.0;
  for (let i = 0; i < loopSamples; i++) {
    out[i] *= normScale;
  }
  return finalBuf;
}

// ==========================================
// 1. ハッピースタジアム専用BGM（BPM 144 / 8小節ループ）
// ==========================================
const STADIUM_BPM = 144;
const STADIUM_STEP = 60 / STADIUM_BPM / 2;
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

function scheduleTrumpet(ctx, midi, time, duration, target) {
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

  if (duration > STADIUM_STEP * 1.3) {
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

function scheduleHeavyKick(ctx, time, target, accent = 1.0) {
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
  const wLp = ctx.createBiquadFilter();
  const wG = ctx.createGain();
  weight.type = 'triangle';
  weight.frequency.setValueAtTime(115, time);
  weight.frequency.exponentialRampToValueAtTime(62, time + 0.14);
  wLp.type = 'lowpass';
  wLp.frequency.value = 240;
  wG.gain.setValueAtTime(0.0001, time);
  wG.gain.linearRampToValueAtTime(0.24 * accent, time + 0.005);
  wG.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
  weight.connect(wLp);
  wLp.connect(wG);
  wG.connect(target);
  weight.start(time);
  weight.stop(time + 0.2);

  const punch = ctx.createOscillator();
  const pG = ctx.createGain();
  punch.type = 'triangle';
  punch.frequency.setValueAtTime(280, time);
  punch.frequency.exponentialRampToValueAtTime(90, time + 0.025);
  pG.gain.setValueAtTime(0.0001, time);
  pG.gain.linearRampToValueAtTime(0.14 * accent, time + 0.003);
  pG.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);
  punch.connect(pG);
  pG.connect(target);
  punch.start(time);
  punch.stop(time + 0.038);
}

function scheduleHeavySnare(ctx, noiseBuf, time, target) {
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

function scheduleHeavyTom(ctx, time, startFreq, endFreq, target) {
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

function scheduleCrash(ctx, noiseBuf, time, target) {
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

function scheduleSplash(ctx, noiseBuf, time, target, accent = 1.0) {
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

function scheduleTambourine(ctx, noiseBuf, time, target, accent = 1.0) {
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

export async function buildStadiumBgmBuffer(audioCtx) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !audioCtx) return null;

  const sr = 44100;
  const loopDur = STADIUM_STEP * 64;
  const offCtx = new OAC(1, Math.ceil((loopDur + 1.1) * sr), sr);

  const comp = offCtx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 10;
  comp.ratio.value = 3.2;
  comp.attack.value = 0.004;
  comp.release.value = 0.12;
  comp.connect(offCtx.destination);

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

  for (let s = 0; s < 64; s++) {
    const time = s * STADIUM_STEP;
    const bar = Math.floor(s / 8);
    const beatInBar = s % 8;

    const leadMidi = STADIUM_LEAD[s];
    if (leadMidi > 0) {
      const nextRest = STADIUM_LEAD[(s + 1) % 64] === 0;
      scheduleTrumpet(offCtx, leadMidi, time, nextRest ? STADIUM_STEP * 1.8 : STADIUM_STEP * 0.94, bBus);
    }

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
      g.gain.exponentialRampToValueAtTime(0.0001, time + STADIUM_STEP * 0.94);
      osc.connect(lp);
      lp.connect(g);
      g.connect(comp);
      osc.start(time);
      osc.stop(time + STADIUM_STEP);
    }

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

    if ((bar === 0 || bar === 4) && beatInBar === 0) scheduleCrash(offCtx, noiseBuf, time, comp);
    if (
      (bar === 1 && beatInBar === 6) || (bar === 3 && beatInBar === 4) ||
      (bar === 5 && beatInBar === 6) || (bar === 6 && beatInBar === 4)
    ) {
      scheduleSplash(offCtx, noiseBuf, time, comp, 1.0);
    }
    if (beatInBar === 2 || beatInBar === 6) {
      scheduleTambourine(offCtx, noiseBuf, time, comp, 1.0);
    } else if (bar >= 4 && beatInBar % 2 === 1) {
      scheduleTambourine(offCtx, noiseBuf, time, comp, 0.62);
    }

    if (beatInBar === 0 || beatInBar === 4) {
      scheduleHeavyKick(offCtx, time, comp, 1.0);
    } else if ((bar % 2 === 1 && beatInBar === 3) || (bar % 2 === 0 && beatInBar === 5)) {
      scheduleHeavyKick(offCtx, time, comp, 0.8);
    }

    if ((bar === 3 || bar === 7) && beatInBar === 6) {
      scheduleHeavySnare(offCtx, noiseBuf, time, comp);
      scheduleHeavyTom(offCtx, time, 142, 80, comp);
    } else if ((bar === 3 || bar === 7) && beatInBar === 7) {
      scheduleHeavyTom(offCtx, time, 110, 60, comp);
      scheduleHeavyKick(offCtx, time, comp, 0.72);
    } else if (beatInBar === 2 || beatInBar === 6) {
      scheduleHeavySnare(offCtx, noiseBuf, time, comp);
    }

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
  return finalizeSeamlessLoopBuffer(audioCtx, rendered, Math.round(loopDur * sr), sr, 0.78);
}

// ==========================================
// 2. 新曲「うちゅうきち」SF専用BGM（BPM 132 / 8小節シームレスループ）
//    ・宇宙的ドリアン進行＋16分音符クリスタルアルペジオ
//    ・付点8分ディレイ付きスペース・シンセリード＋浮遊パッド＋パルスベース
// ==========================================
const SPACE_BPM = 132;
const SPACE_STEP8 = 60 / SPACE_BPM / 2;   // 8分音符（約0.227s）
const SPACE_STEP16 = SPACE_STEP8 / 2;     // 16分音符（約0.114s）

// 神秘と疾走感のスペースリード（8分音符×64ステップ）
const SPACE_LEAD = [
  76, 0, 81, 0, 79, 76, 74, 72,   // Bar 1 (Am)
  76, 0, 72, 0, 69, 0, 72, 74,    // Bar 2 (Fmaj7)
  79, 0, 76, 74, 71, 0, 74, 76,   // Bar 3 (G)
  76, 0, 71, 0, 76, 0, 79, 76,    // Bar 4 (Em7 -> E7)
  81, 0, 84, 0, 83, 81, 79, 76,   // Bar 5 (Am)
  78, 0, 81, 0, 78, 74, 76, 78,   // Bar 6 (D ドリアンの宇宙響き！)
  77, 0, 76, 74, 79, 0, 83, 0,    // Bar 7 (Fmaj7 -> G)
  84, 0, 83, 81, 79, 0, 76, 0,    // Bar 8 (E7 -> Am9)
];

// 各小節の宇宙アルペジオ＆パッド和音（8小節分）
const SPACE_CHORDS = [
  [57, 60, 64, 67], // Am7
  [53, 57, 60, 64], // Fmaj7
  [55, 59, 62, 67], // G
  [52, 56, 59, 64], // E
  [57, 60, 64, 69], // Am
  [50, 54, 57, 62], // D (SFドリアン!)
  [53, 57, 60, 67], // Fadd9 -> G
  [52, 56, 59, 62], // E7
];
const SPACE_BASS_ROOTS = [45, 41, 43, 40, 45, 38, 41, 40];

function scheduleSpaceLead(ctx, midi, time, duration, target) {
  const freq = midiToFreq(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, time);
  osc2.frequency.setValueAtTime(freq, time);
  osc2.detune.setValueAtTime(8, time);

  // 宇宙的な浮遊ビブラート
  const vib = ctx.createOscillator();
  const vg = ctx.createGain();
  vib.type = 'sine';
  vib.frequency.value = 5.2;
  vg.gain.value = 6.5;
  vib.connect(vg);
  vg.connect(osc1.detune);
  vg.connect(osc2.detune);
  vib.start(time);
  vib.stop(time + duration + 0.06);

  const pre = ctx.createGain();
  pre.gain.value = 0.5;
  osc1.connect(pre);
  osc2.connect(pre);

  // スペーシーなレゾナント・スイープフィルター
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 2.4;
  lp.frequency.setValueAtTime(900, time);
  lp.frequency.exponentialRampToValueAtTime(3200, time + 0.07);
  lp.frequency.exponentialRampToValueAtTime(1600, time + duration);

  const amp = ctx.createGain();
  const susEnd = Math.max(time + 0.05, time + duration - 0.05);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.145, time + 0.025);
  amp.gain.linearRampToValueAtTime(0.115, susEnd);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.04);

  pre.connect(lp);
  lp.connect(amp);
  amp.connect(target);

  osc1.start(time);
  osc2.start(time);
  osc1.stop(time + duration + 0.06);
  osc2.stop(time + duration + 0.06);
}

function scheduleSpaceArp(ctx, midi, time, target) {
  const freq = midiToFreq(midi + 12); // 1オクターブ上でキラキラ鳴らす！
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(0.052, time + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, time + SPACE_STEP16 * 1.15);
  osc.connect(g);
  g.connect(target);
  osc.start(time);
  osc.stop(time + SPACE_STEP16 * 1.25);
}

function scheduleSpacePad(ctx, chord, time, barDur, target) {
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1150;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(0.042, time + 0.28);
  g.gain.linearRampToValueAtTime(0.036, time + barDur - 0.18);
  g.gain.exponentialRampToValueAtTime(0.0001, time + barDur + 0.05);
  lp.connect(g);
  g.connect(target);

  for (const m of chord) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(m), time);
    osc.connect(lp);
    osc.start(time);
    osc.stop(time + barDur + 0.08);
  }
}

function scheduleSciFiZap(ctx, time, target) {
  // 宇宙基地の電子レーザー風アクセント音「ピュン♪」
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1480, time);
  osc.frequency.exponentialRampToValueAtTime(260, time + 0.14);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(0.065, time + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.15);
  osc.connect(g);
  g.connect(target);
  osc.start(time);
  osc.stop(time + 0.16);
}

export async function buildSpaceBgmBuffer(audioCtx) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !audioCtx) return null;

  const sr = 44100;
  const loopDur = SPACE_STEP8 * 64;
  const offCtx = new OAC(1, Math.ceil((loopDur + 1.5) * sr), sr);

  const comp = offCtx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 10;
  comp.ratio.value = 3.0;
  comp.attack.value = 0.004;
  comp.release.value = 0.12;
  comp.connect(offCtx.destination);

  // 宇宙の広がりを生む付点8分ディレイバス（リード＆アルペジオ用）
  const fxBus = offCtx.createGain();
  fxBus.gain.value = 1.0;
  fxBus.connect(comp);

  const delay1 = offCtx.createDelay(0.6);
  delay1.delayTime.value = SPACE_STEP8 * 1.5; // 付点8分音符ディレイ！
  const delay1G = offCtx.createGain();
  delay1G.gain.value = 0.28;
  const delay1Lp = offCtx.createBiquadFilter();
  delay1Lp.type = 'lowpass';
  delay1Lp.frequency.value = 2800;

  const delay2 = offCtx.createDelay(0.9);
  delay2.delayTime.value = SPACE_STEP8 * 3.0;
  const delay2G = offCtx.createGain();
  delay2G.gain.value = 0.14;

  fxBus.connect(delay1);
  delay1.connect(delay1Lp);
  delay1Lp.connect(delay1G);
  delay1G.connect(comp);
  delay1Lp.connect(delay2);
  delay2.connect(delay2G);
  delay2G.connect(comp);

  const noiseBuf = createNoiseBufFor(offCtx, 0.5);

  // 1) 小節ごとのスペース・パッド和音
  for (let bar = 0; bar < 8; bar++) {
    scheduleSpacePad(offCtx, SPACE_CHORDS[bar], bar * SPACE_STEP8 * 8, SPACE_STEP8 * 8, comp);
  }

  // 2) 16分音符のキラキラSFクリスタルアルペジオ（全128ステップ）
  const arpOrder = [0, 1, 2, 3, 2, 1, 3, 2];
  for (let s16 = 0; s16 < 128; s16++) {
    const bar = Math.floor(s16 / 16);
    const chord = SPACE_CHORDS[bar];
    const note = chord[arpOrder[s16 % arpOrder.length]];
    scheduleSpaceArp(offCtx, note, s16 * SPACE_STEP16, fxBus);
  }

  // 3) 8分音符単位のリード・パルスベース・SFエレクトロドラム
  for (let s = 0; s < 64; s++) {
    const time = s * SPACE_STEP8;
    const bar = Math.floor(s / 8);
    const beatInBar = s % 8;

    // 主旋律スペース・シンセリード
    const leadMidi = SPACE_LEAD[s];
    if (leadMidi > 0) {
      const nextRest = SPACE_LEAD[(s + 1) % 64] === 0;
      scheduleSpaceLead(offCtx, leadMidi, time, nextRest ? SPACE_STEP8 * 1.85 : SPACE_STEP8 * 0.94, fxBus);
    }

    // パルス・シンセベース（オクターブ交互のサイバーな8分刻み！）
    const root = SPACE_BASS_ROOTS[bar];
    const bMidi = (beatInBar % 2 === 1) ? root + 12 : root;
    const bOsc = offCtx.createOscillator();
    const bLp = offCtx.createBiquadFilter();
    const bG = offCtx.createGain();
    bOsc.type = 'sawtooth';
    bOsc.frequency.setValueAtTime(midiToFreq(bMidi), time);
    bLp.type = 'lowpass';
    bLp.Q.value = 2.0;
    bLp.frequency.setValueAtTime(1100, time);
    bLp.frequency.exponentialRampToValueAtTime(260, time + SPACE_STEP8 * 0.85);
    bG.gain.setValueAtTime(0.0001, time);
    bG.gain.linearRampToValueAtTime(0.18, time + 0.005);
    bG.gain.exponentialRampToValueAtTime(0.0001, time + SPACE_STEP8 * 0.9);
    bOsc.connect(bLp);
    bLp.connect(bG);
    bG.connect(comp);
    bOsc.start(time);
    bOsc.stop(time + SPACE_STEP8 * 0.95);

    // SFエレクトロ・キック（タイトな4つ打ち！）
    if (beatInBar % 2 === 0) {
      const kOsc = offCtx.createOscillator();
      const kG = offCtx.createGain();
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(150, time);
      kOsc.frequency.exponentialRampToValueAtTime(44, time + 0.05);
      kOsc.frequency.exponentialRampToValueAtTime(36, time + 0.2);
      kG.gain.setValueAtTime(0.0001, time);
      kG.gain.linearRampToValueAtTime(0.32, time + 0.003);
      kG.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
      kOsc.connect(kG);
      kG.connect(comp);
      kOsc.start(time);
      kOsc.stop(time + 0.24);
    }

    // シャープなデジタルスネア（2・4拍目）
    if (beatInBar === 2 || beatInBar === 6) {
      const sn = offCtx.createBufferSource();
      sn.buffer = noiseBuf;
      const bp = offCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2100;
      bp.Q.value = 1.1;
      const sg = offCtx.createGain();
      sg.gain.setValueAtTime(0.0001, time);
      sg.gain.linearRampToValueAtTime(0.15, time + 0.003);
      sg.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
      sn.connect(bp);
      bp.connect(sg);
      sg.connect(comp);
      sn.start(time);
      sn.stop(time + 0.16);
    }

    // クリーンなエレクトロ・ハイハット（裏拍でキラキラ刻む）
    if (beatInBar % 2 === 1) {
      const hh = offCtx.createBufferSource();
      hh.buffer = noiseBuf;
      const hp = offCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 7800;
      const lp = offCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 11200;
      const hg = offCtx.createGain();
      hg.gain.setValueAtTime(0.0001, time);
      hg.gain.linearRampToValueAtTime(0.048, time + 0.003);
      hg.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);
      hh.connect(hp);
      hp.connect(lp);
      lp.connect(hg);
      hg.connect(comp);
      hh.start(time);
      hh.stop(time + 0.075);
    }

    // 4小節目・8小節目の合間にSF電子レーザーアクセント！
    if ((bar === 3 && beatInBar === 7) || (bar === 7 && beatInBar === 7)) {
      scheduleSciFiZap(offCtx, time, fxBus);
    }
  }

  const rendered = await offCtx.startRendering();
  return finalizeSeamlessLoopBuffer(audioCtx, rendered, Math.round(loopDur * sr), sr, 0.78);
}
