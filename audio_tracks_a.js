// ==========================================
// 内蔵オリジナルBGM集 A（事前焼き上げ・音割れ＆ノイズ完全ゼロ）
// 1. ポケットサーキット（1〜4共通 / 約34.8秒）
// 2. エメラルドフォレスト（約32.5秒）
// 3. そよかぜそうげん（約32.0秒）
// ==========================================

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function createNoiseBuf(ctx, sec = 0.5) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function finalizeLoop(audioCtx, rendered, loopSamples, sr, targetPeak = 0.78) {
  const src = rendered.getChannelData(0);
  const finalBuf = audioCtx.createBuffer(1, loopSamples, sr);
  const out = finalBuf.getChannelData(0);

  let mean = 0;
  for (let i = 0; i < loopSamples; i++) {
    let v = src[i] || 0;
    if (loopSamples + i < src.length) v += src[loopSamples + i];
    out[i] = v;
    mean += v;
  }
  mean /= loopSamples;

  let maxPeak = 0;
  for (let i = 0; i < loopSamples; i++) {
    out[i] -= mean;
    const a = Math.abs(out[i]);
    if (a > maxPeak) maxPeak = a;
  }
  const scale = maxPeak > 0.0001 ? targetPeak / maxPeak : 1.0;
  for (let i = 0; i < loopSamples; i++) out[i] *= scale;
  return finalBuf;
}

// 共通：ポコポコ弾むマリンバ／木琴音
function playMarimba(ctx, midi, time, target, vol = 0.11, dur = 0.16) {
  const f = midiToFreq(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sine';
  osc2.type = 'sine';
  osc1.frequency.setValueAtTime(f, time);
  osc2.frequency.setValueAtTime(f * 4, time); // 木琴特有の4倍音アタック

  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.0001, time);
  g1.gain.linearRampToValueAtTime(vol, time + 0.004);
  g1.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.0001, time);
  g2.gain.linearRampToValueAtTime(vol * 0.25, time + 0.003);
  g2.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);

  osc1.connect(g1); g1.connect(target);
  osc2.connect(g2); g2.connect(target);
  osc1.start(time); osc2.start(time);
  osc1.stop(time + dur + 0.02); osc2.stop(time + 0.045);
}

// ==========================================
// 1. ポケットサーキット（1・2・3・4共通 / BPM 138 / 20小節 ≒ 34.78秒）
//    青空の下を駆ける王道SFCマリオサーキット風ドライブ・フュージョン！
// ==========================================
const PC_CHORDS = [
  // Aメロ（8小節）
  [60, 64, 67], [55, 59, 62], [57, 60, 64], [52, 55, 59],
  [53, 57, 60], [60, 64, 67], [62, 65, 69], [55, 59, 62],
  // Bメロ（4小節：転調感でワクワク！）
  [53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64],
  // サビ（8小節：青空へ突き抜ける王道サビ！）
  [53, 57, 60], [55, 59, 62], [60, 64, 67], [57, 60, 64],
  [53, 57, 60], [55, 59, 62], [60, 64, 67], [55, 59, 62],
];
const PC_BASS = [
  48, 43, 45, 40, 41, 48, 50, 43,
  41, 43, 40, 45,
  41, 43, 48, 45, 41, 43, 48, 43,
];
const PC_LEAD = [
  // Aメロ（8小節）
  76, 0, 79, 76, 72, 0, 74, 76,
  74, 0, 71, 0, 67, 0, 71, 74,
  72, 0, 76, 72, 69, 0, 72, 76,
  71, 0, 67, 0, 71, 0, 74, 0,
  77, 0, 76, 74, 72, 0, 69, 72,
  76, 0, 79, 0, 76, 0, 72, 0,
  74, 0, 76, 77, 74, 0, 72, 74,
  79, 0, 77, 74, 71, 0, 74, 0,
  // Bメロ（4小節）
  77, 0, 81, 0, 79, 77, 76, 72,
  74, 0, 79, 0, 77, 74, 71, 74,
  76, 0, 79, 83, 0, 79, 76, 71,
  72, 0, 76, 81, 0, 79, 76, 72,
  // サビ（8小節）
  81, 0, 79, 77, 0, 76, 77, 81,
  79, 0, 77, 74, 0, 71, 74, 79,
  76, 0, 79, 84, 0, 83, 79, 76,
  81, 0, 79, 76, 72, 0, 76, 0,
  77, 0, 76, 74, 72, 0, 74, 77,
  79, 0, 77, 74, 71, 0, 74, 79,
  84, 0, 79, 76, 72, 0, 76, 79,
  74, 0, 79, 0, 79, 0, 74, 0,
];

export async function buildCircuitBgmBuffer(audioCtx) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !audioCtx) return null;

  const sr = 32000;
  const step8 = 60 / 138 / 2;
  const totalBars = 20;
  const loopDur = step8 * 8 * totalBars; // 34.78秒！
  const offCtx = new OAC(1, Math.ceil((loopDur + 1.2) * sr), sr);

  const comp = offCtx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 3.0;
  comp.attack.value = 0.004; comp.release.value = 0.12;
  comp.connect(offCtx.destination);

  const fxBus = offCtx.createGain();
  fxBus.connect(comp);
  const del = offCtx.createDelay(0.4); del.delayTime.value = step8 * 1.5;
  const delG = offCtx.createGain(); delG.gain.value = 0.16;
  fxBus.connect(del); del.connect(delG); delG.connect(comp);

  const noiseBuf = createNoiseBuf(offCtx, 0.5);
  const totalSteps = totalBars * 8;

  for (let s = 0; s < totalSteps; s++) {
    const t = s * step8;
    const bar = Math.floor(s / 8);
    const b = s % 8;
    const chord = PC_CHORDS[bar];

    // 1) 爽快サーキット・シンセブラスリード
    const lm = PC_LEAD[s];
    if (lm > 0) {
      const nextRest = PC_LEAD[(s + 1) % totalSteps] === 0;
      const dur = nextRest ? step8 * 1.8 : step8 * 0.92;
      const f = midiToFreq(lm);
      const o1 = offCtx.createOscillator();
      const o2 = offCtx.createOscillator();
      o1.type = 'sawtooth'; o2.type = 'triangle';
      o1.frequency.setValueAtTime(f, t);
      o2.frequency.setValueAtTime(f, t); o2.detune.setValueAtTime(5.5, t);
      const pre = offCtx.createGain(); pre.gain.value = 0.5;
      o1.connect(pre); o2.connect(pre);
      const lp = offCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2;
      lp.frequency.setValueAtTime(1100, t);
      lp.frequency.exponentialRampToValueAtTime(3200, t + 0.04);
      lp.frequency.exponentialRampToValueAtTime(2100, t + dur);
      const amp = offCtx.createGain();
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.linearRampToValueAtTime(0.15, t + 0.018);
      amp.gain.linearRampToValueAtTime(0.125, Math.max(t + 0.04, t + dur - 0.04));
      amp.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.03);
      pre.connect(lp); lp.connect(amp); amp.connect(fxBus);
      o1.start(t); o2.start(t); o1.stop(t + dur + 0.04); o2.stop(t + dur + 0.04);
    }

    // 2) ポコポコ弾むマリンバコード（SFC初代サーキット感！）
    if (b === 1 || b === 3 || b === 5 || b === 7) {
      playMarimba(offCtx, chord[b % chord.length] + 12, t, fxBus, 0.055, 0.14);
    }

    // 3) 軽快な8ビートベース
    const root = PC_BASS[bar];
    const bm = (b === 3 || b === 7) ? root + 7 : (b === 2 || b === 6 ? root + 12 : root);
    if (b === 0 || b === 2 || b === 3 || b === 4 || b === 6 || b === 7) {
      const bo = offCtx.createOscillator();
      const bg = offCtx.createGain();
      bo.type = 'triangle';
      bo.frequency.setValueAtTime(midiToFreq(bm), t);
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.24, t + 0.004);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + step8 * 0.9);
      bo.connect(bg); bg.connect(comp);
      bo.start(t); bo.stop(t + step8 * 0.95);
    }

    // 4) 爽やかレーシング・ドラム
    if ((bar === 0 || bar === 8 || bar === 12) && b === 0) {
      const cs = offCtx.createBufferSource(); cs.buffer = noiseBuf;
      const hp = offCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000;
      const lp = offCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 10500;
      const cg = offCtx.createGain();
      cg.gain.setValueAtTime(0.0001, t); cg.gain.linearRampToValueAtTime(0.065, t + 0.006);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      cs.connect(hp); hp.connect(lp); lp.connect(cg); cg.connect(comp);
      cs.start(t); cs.stop(t + 0.45);
    }
    if (b === 0 || b === 4 || (bar % 2 === 1 && b === 5)) {
      const k = offCtx.createOscillator(); const kg = offCtx.createGain();
      k.type = 'sine'; k.frequency.setValueAtTime(145, t); k.frequency.exponentialRampToValueAtTime(44, t + 0.09);
      kg.gain.setValueAtTime(0.0001, t); kg.gain.linearRampToValueAtTime(0.30, t + 0.003);
      kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      k.connect(kg); kg.connect(comp); k.start(t); k.stop(t + 0.18);
    }
    if (b === 2 || b === 6) {
      const sn = offCtx.createBufferSource(); sn.buffer = noiseBuf;
      const bp = offCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.85;
      const sg = offCtx.createGain();
      sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.15, t + 0.003);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      sn.connect(bp); bp.connect(sg); sg.connect(comp); sn.start(t); sn.stop(t + 0.15);
    }
    const hh = offCtx.createBufferSource(); hh.buffer = noiseBuf;
    const hhp = offCtx.createBiquadFilter(); hhp.type = 'highpass'; hhp.frequency.value = 7600;
    const hlp = offCtx.createBiquadFilter(); hlp.type = 'lowpass'; hlp.frequency.value = 11000;
    const hg = offCtx.createGain();
    hg.gain.setValueAtTime(0.0001, t); hg.gain.linearRampToValueAtTime(b % 2 === 1 ? 0.042 : 0.024, t + 0.003);
    hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    hh.connect(hhp); hhp.connect(hlp); hlp.connect(hg); hg.connect(comp);
    hh.start(t); hh.stop(t + 0.06);
  }

  const rendered = await offCtx.startRendering();
  return finalizeLoop(audioCtx, rendered, Math.round(loopDur * sr), sr, 0.78);
}

// ==========================================
// 2. エメラルドフォレスト（BPM 118 / 16小節 ≒ 32.54秒）
//    木漏れ日とキノコの森！優しいフルート＆木琴＆ポコポコ森のボンゴ太鼓！
// ==========================================
const EF_CHORDS = [
  [55, 59, 62], [50, 54, 57], [52, 55, 59], [47, 50, 54],
  [48, 52, 55], [55, 59, 62], [57, 60, 64], [50, 54, 57],
  [48, 52, 55], [50, 54, 57], [47, 50, 54], [52, 55, 59],
  [48, 52, 55], [50, 54, 57], [55, 59, 62], [50, 54, 57],
];
const EF_BASS = [43, 38, 40, 47, 48, 43, 45, 50, 48, 50, 47, 40, 48, 50, 43, 50];
const EF_FLUTE = [
  74, 0, 79, 78, 74, 0, 71, 74,
  78, 0, 74, 0, 69, 0, 74, 78,
  76, 0, 79, 76, 71, 0, 74, 76,
  74, 0, 71, 0, 66, 0, 71, 74,
  72, 0, 76, 79, 76, 0, 72, 74,
  79, 0, 74, 0, 71, 0, 74, 79,
  76, 0, 79, 81, 79, 0, 76, 72,
  74, 0, 78, 0, 81, 0, 78, 0,
  // サビ（後半8小節）
  79, 0, 84, 83, 79, 0, 76, 79,
  81, 0, 78, 74, 0, 74, 78, 81,
  83, 0, 79, 74, 71, 0, 74, 79,
  76, 0, 79, 83, 0, 79, 76, 71,
  72, 0, 76, 79, 84, 0, 83, 79,
  81, 0, 78, 74, 78, 0, 81, 0,
  79, 0, 74, 71, 67, 0, 71, 74,
  78, 0, 81, 0, 78, 0, 74, 0,
];

function playFlute(ctx, noiseBuf, midi, time, dur, target) {
  const f = midiToFreq(midi);
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  o1.type = 'sine'; o2.type = 'triangle';
  o1.frequency.setValueAtTime(f * 0.996, time);
  o1.frequency.exponentialRampToValueAtTime(f, time + 0.025);
  o2.frequency.setValueAtTime(f, time);

  const vib = ctx.createOscillator(); const vg = ctx.createGain();
  vib.type = 'sine'; vib.frequency.value = 5.2;
  vg.gain.setValueAtTime(0.001, time); vg.gain.linearRampToValueAtTime(6.0, time + 0.16);
  vib.connect(vg); vg.connect(o1.detune); vg.connect(o2.detune);
  vib.start(time); vib.stop(time + dur + 0.06);

  const g2 = ctx.createGain(); g2.gain.value = 0.22;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.15, time + 0.032);
  amp.gain.linearRampToValueAtTime(0.13, Math.max(time + 0.05, time + dur - 0.04));
  amp.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.04);

  o1.connect(amp); o2.connect(g2); g2.connect(amp); amp.connect(target);
  o1.start(time); o2.start(time);
  o1.stop(time + dur + 0.05); o2.stop(time + dur + 0.05);

  // 優しいフルートの息音
  const br = ctx.createBufferSource(); br.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.min(2800, f * 2.2); bp.Q.value = 2.4;
  const bg = ctx.createGain();
  bg.gain.setValueAtTime(0.0001, time); bg.gain.linearRampToValueAtTime(0.016, time + 0.01);
  bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);
  br.connect(bp); bp.connect(bg); bg.connect(target);
  br.start(time); br.stop(time + 0.05);
}

export async function buildForestBgmBuffer(audioCtx) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !audioCtx) return null;

  const sr = 32000;
  const step8 = 60 / 118 / 2;
  const totalBars = 16;
  const loopDur = step8 * 8 * totalBars; // 32.54秒！
  const offCtx = new OAC(1, Math.ceil((loopDur + 1.2) * sr), sr);

  const comp = offCtx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 2.8;
  comp.connect(offCtx.destination);

  const fxBus = offCtx.createGain(); fxBus.connect(comp);
  const del = offCtx.createDelay(0.45); del.delayTime.value = step8 * 1.5;
  const delG = offCtx.createGain(); delG.gain.value = 0.22;
  fxBus.connect(del); del.connect(delG); delG.connect(comp);

  const noiseBuf = createNoiseBuf(offCtx, 0.4);
  const totalSteps = totalBars * 8;

  for (let s = 0; s < totalSteps; s++) {
    const t = s * step8;
    const bar = Math.floor(s / 8);
    const b = s % 8;
    const chord = EF_CHORDS[bar];

    // 1) 森のフルート主旋律
    const fm = EF_FLUTE[s];
    if (fm > 0) {
      const nextRest = EF_FLUTE[(s + 1) % totalSteps] === 0;
      playFlute(offCtx, noiseBuf, fm, t, nextRest ? step8 * 1.85 : step8 * 0.94, fxBus);
    }

    // 2) 木漏れ日マリンバ＆木琴アルペジオ
    const mNote = chord[b % chord.length] + (b >= 4 ? 12 : 0);
    playMarimba(offCtx, mNote, t, fxBus, 0.075, 0.19);

    // 3) 温かいウッドベース
    if (b === 0 || b === 3 || b === 4 || b === 6) {
      const bm = b === 6 ? EF_BASS[bar] + 7 : EF_BASS[bar];
      const bo = offCtx.createOscillator(); const bg = offCtx.createGain();
      bo.type = 'sine'; bo.frequency.setValueAtTime(midiToFreq(bm), t);
      bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(0.26, t + 0.008);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + step8 * 1.2);
      bo.connect(bg); bg.connect(comp); bo.start(t); bo.stop(t + step8 * 1.25);
    }

    // 4) 森のボンゴ／コンガ太鼓（ポコポコ陽気なパーカッション！）
    if (b === 0 || b === 4) {
      const k = offCtx.createOscillator(); const kg = offCtx.createGain();
      k.type = 'sine'; k.frequency.setValueAtTime(125, t); k.frequency.exponentialRampToValueAtTime(52, t + 0.1);
      kg.gain.setValueAtTime(0.0001, t); kg.gain.linearRampToValueAtTime(0.24, t + 0.004);
      kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      k.connect(kg); kg.connect(comp); k.start(t); k.stop(t + 0.16);
    }
    if (b === 2 || b === 5 || b === 6) {
      const hi = b === 2 || b === 5;
      const bg = offCtx.createOscillator(); const gg = offCtx.createGain();
      bg.type = 'triangle';
      bg.frequency.setValueAtTime(hi ? 330 : 230, t);
      bg.frequency.exponentialRampToValueAtTime(hi ? 215 : 145, t + 0.085);
      gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(0.14, t + 0.004);
      gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      bg.connect(gg); gg.connect(comp); bg.start(t); bg.stop(t + 0.13);
    }
    // 優しい森のシェイカー
    const sh = offCtx.createBufferSource(); sh.buffer = noiseBuf;
    const sbp = offCtx.createBiquadFilter(); sbp.type = 'bandpass'; sbp.frequency.value = 5400; sbp.Q.value = 1.6;
    const sg = offCtx.createGain();
    sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(b % 2 === 1 ? 0.04 : 0.02, t + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    sh.connect(sbp); sbp.connect(sg); sg.connect(comp); sh.start(t); sh.stop(t + 0.065);
  }

  const rendered = await offCtx.startRendering();
  return finalizeLoop(audioCtx, rendered, Math.round(loopDur * sr), sr, 0.78);
}

// ==========================================
// 3. そよかぜそうげん（BPM 120 / 16小節 ≒ 32.00秒）
//    回る風車と花畑！温かなアコーディオン風リード＆弾むカントリー・ポップ！
// ==========================================
const MD_CHORDS = [
  [53, 57, 60], [60, 64, 67], [62, 65, 69], [57, 60, 64],
  [58, 62, 65], [53, 57, 60], [55, 58, 62], [60, 64, 67],
  [58, 62, 65], [60, 64, 67], [57, 60, 64], [62, 65, 69],
  [58, 62, 65], [60, 64, 67], [53, 57, 60], [60, 64, 67],
];
const MD_BASS = [41, 48, 50, 45, 46, 41, 43, 48, 46, 48, 45, 50, 46, 48, 41, 48];
const MD_LEAD = [
  77, 0, 81, 77, 72, 0, 74, 77,
  76, 0, 79, 0, 72, 0, 76, 79,
  77, 0, 74, 72, 69, 0, 74, 77,
  76, 0, 72, 0, 69, 0, 72, 76,
  74, 0, 77, 82, 0, 81, 77, 74,
  72, 0, 77, 0, 81, 0, 77, 72,
  74, 0, 77, 79, 77, 0, 74, 70,
  72, 0, 76, 79, 0, 76, 72, 0,
  // サビ（後半8小節）
  82, 0, 81, 77, 74, 0, 77, 82,
  79, 0, 76, 72, 0, 72, 76, 79,
  81, 0, 77, 72, 69, 0, 72, 77,
  74, 0, 77, 81, 0, 77, 74, 69,
  70, 0, 74, 77, 82, 0, 81, 77,
  79, 0, 76, 72, 76, 0, 79, 81,
  77, 0, 72, 69, 65, 0, 69, 72,
  76, 0, 79, 0, 76, 0, 72, 0,
];

function playAccordion(ctx, midi, time, dur, target) {
  const f = midiToFreq(midi);
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  o1.type = 'triangle';
  o2.type = 'sawtooth';
  o1.frequency.setValueAtTime(f, time);
  o2.frequency.setValueAtTime(f, time);
  o2.detune.setValueAtTime(9, time); // アコーディオンの優しいミュゼット揺らぎ！

  const g2 = ctx.createGain(); g2.gain.value = 0.28;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2150;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.15, time + 0.025);
  amp.gain.linearRampToValueAtTime(0.13, Math.max(time + 0.04, time + dur - 0.035));
  amp.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.03);

  o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(amp); amp.connect(target);
  o1.start(time); o2.start(time);
  o1.stop(time + dur + 0.045); o2.stop(time + dur + 0.045);
}

export async function buildMeadowBgmBuffer(audioCtx) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !audioCtx) return null;

  const sr = 32000;
  const step8 = 60 / 120 / 2; // 0.25秒
  const totalBars = 16;
  const loopDur = step8 * 8 * totalBars; // ぴったり32.00秒！
  const offCtx = new OAC(1, Math.ceil((loopDur + 1.2) * sr), sr);

  const comp = offCtx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 2.8;
  comp.connect(offCtx.destination);

  const fxBus = offCtx.createGain(); fxBus.connect(comp);
  const del = offCtx.createDelay(0.4); del.delayTime.value = step8 * 1.5;
  const delG = offCtx.createGain(); delG.gain.value = 0.16;
  fxBus.connect(del); del.connect(delG); delG.connect(comp);

  const noiseBuf = createNoiseBuf(offCtx, 0.4);
  const totalSteps = totalBars * 8;

  for (let s = 0; s < totalSteps; s++) {
    const t = s * step8;
    const bar = Math.floor(s / 8);
    const b = s % 8;
    const chord = MD_CHORDS[bar];

    // 1) そよ風アコーディオン主旋律
    const lm = MD_LEAD[s];
    if (lm > 0) {
      const nextRest = MD_LEAD[(s + 1) % totalSteps] === 0;
      playAccordion(offCtx, lm, t, nextRest ? step8 * 1.8 : step8 * 0.92, fxBus);
    }

    // 2) アコギ／カントリー・コードの裏拍カッティング（チャッ・チャッ♪）
    if (b === 2 || b === 6 || (bar >= 8 && (b === 3 || b === 7))) {
      for (const m of chord) {
        const po = offCtx.createOscillator();
        const plp = offCtx.createBiquadFilter();
        const pg = offCtx.createGain();
        po.type = 'sawtooth'; po.frequency.setValueAtTime(midiToFreq(m), t);
        plp.type = 'lowpass'; plp.frequency.setValueAtTime(2200, t); plp.frequency.exponentialRampToValueAtTime(650, t + 0.11);
        pg.gain.setValueAtTime(0.0001, t); pg.gain.linearRampToValueAtTime(0.036, t + 0.004);
        pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        po.connect(plp); plp.connect(pg); pg.connect(comp);
        po.start(t); po.stop(t + 0.15);
      }
    }

    // 3) 弾むカントリー2ビートベース（ルート＆5度交互！）
    if (b === 0 || b === 4) {
      const bm = b === 0 ? MD_BASS[bar] : MD_BASS[bar] + 7;
      const bo = offCtx.createOscillator(); const bg = offCtx.createGain();
      bo.type = 'triangle'; bo.frequency.setValueAtTime(midiToFreq(bm), t);
      bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(0.28, t + 0.006);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + step8 * 1.6);
      bo.connect(bg); bg.connect(comp); bo.start(t); bo.stop(t + step8 * 1.65);
    }

    // 4) 軽快なカントリー＆ブラシ・ドラム
    if (b === 0 || b === 4) {
      const k = offCtx.createOscillator(); const kg = offCtx.createGain();
      k.type = 'sine'; k.frequency.setValueAtTime(135, t); k.frequency.exponentialRampToValueAtTime(48, t + 0.09);
      kg.gain.setValueAtTime(0.0001, t); kg.gain.linearRampToValueAtTime(0.26, t + 0.004);
      kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      k.connect(kg); kg.connect(comp); k.start(t); k.stop(t + 0.16);
    }
    if (b === 2 || b === 6) {
      const sn = offCtx.createBufferSource(); sn.buffer = noiseBuf;
      const bp = offCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.0;
      const sg = offCtx.createGain();
      sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.13, t + 0.005);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      sn.connect(bp); bp.connect(sg); sg.connect(comp); sn.start(t); sn.stop(t + 0.13);
    }
    const br = offCtx.createBufferSource(); br.buffer = noiseBuf;
    const hp = offCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6400;
    const lp = offCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 10500;
    const bg = offCtx.createGain();
    bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(b % 2 === 1 ? 0.036 : 0.02, t + 0.005);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    br.connect(hp); hp.connect(lp); lp.connect(bg); bg.connect(comp);
    br.start(t); br.stop(t + 0.065);
  }

  const rendered = await offCtx.startRendering();
  return finalizeLoop(audioCtx, rendered, Math.round(loopDur * sr), sr, 0.78);
}
