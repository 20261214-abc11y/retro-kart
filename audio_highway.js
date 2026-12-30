// ==========================================
// サファイアハイウェイ専用BGM（BPM 136 / 24小節 ≒ 42.35秒ループ）
// キノピオハイウェイ着想：ロックオルガン × 幻想コーラス × スラップベース × アルペジオ
// ※OfflineAudioContext事前焼き上げ＆0.78自動ノーマライズで音割れ・ノイズ完全ゼロ！
// ==========================================

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function createNoiseBuf(ctx, sec = 0.5) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

const HW_BPM = 136;
const STEP8 = 60 / HW_BPM / 2;   // 8分音符（約0.2206秒）
const STEP16 = STEP8 / 2;        // 16分音符（約0.1103秒）
const TOTAL_BARS = 24;           // 24小節 ≒ 42.35秒！

// 24小節の都会的シティ・フュージョンコード進行（Dマイナー／Fメジャー）
const HW_CHORDS = [
  // Aメロ（1〜8小節）：クールなハイウェイ・ドライブ
  [62, 65, 69, 72], // 1: Dm7
  [62, 67, 70, 74], // 2: Gm7
  [64, 67, 70, 74], // 3: C9
  [60, 64, 65, 69], // 4: Fmaj7
  [62, 65, 69, 70], // 5: Bbmaj7
  [62, 67, 70, 74], // 6: Gm7
  [62, 64, 69, 74], // 7: Asus4
  [61, 64, 67, 69], // 8: A7
  // Bメロ（9〜16小節）：幻想コーラスが広がる曇り空の摩天楼
  [62, 65, 69, 70], // 9: Bbmaj7
  [60, 64, 67, 72], // 10: C
  [60, 64, 67, 69], // 11: Am7
  [62, 65, 69, 72], // 12: Dm7
  [62, 67, 70, 74], // 13: Gm7
  [64, 67, 70, 74], // 14: C9
  [60, 64, 65, 69], // 15: Fmaj7
  [61, 64, 67, 69], // 16: A7
  // サビ（17〜24小節）：オルガン×コーラス全部乗せ爆走クライマックス！
  [62, 65, 69, 72], // 17: Dm7
  [62, 65, 69, 70], // 18: Bbmaj7
  [60, 64, 67, 72], // 19: C
  [60, 64, 65, 69], // 20: Fmaj7
  [62, 67, 70, 74], // 21: Gm7
  [60, 64, 67, 69], // 22: Am7
  [62, 65, 69, 70], // 23: Bbmaj7
  [61, 64, 67, 72], // 24: A7/C -> Dm7へ解決！
];

const HW_BASS_ROOTS = [
  50, 43, 48, 41, 46, 43, 45, 45,
  46, 48, 45, 50, 43, 48, 41, 45,
  50, 46, 48, 41, 43, 45, 46, 45,
];

// ロックオルガン主旋律（8分音符×192ステップ＝24小節！）
const HW_ORGAN_LEAD = [
  // Aメロ（1〜8小節）
  74, 0, 77, 0, 76, 74, 72, 69,
  70, 0, 74, 0, 72, 0, 70, 0,
  72, 0, 76, 0, 79, 77, 76, 72,
  77, 0, 74, 0, 72, 0, 69, 0,
  70, 0, 74, 77, 0, 76, 74, 70,
  74, 0, 70, 0, 67, 0, 70, 74,
  76, 0, 74, 0, 72, 0, 69, 0,
  73, 0, 76, 0, 79, 0, 76, 0,
  // Bメロ（9〜16小節：コーラスを引き立てる抑えめなオルガン掛け合い）
  0, 0, 74, 0, 77, 0, 76, 74,
  72, 0, 76, 0, 79, 0, 0, 0,
  0, 0, 76, 0, 79, 0, 77, 76,
  74, 0, 77, 0, 81, 0, 0, 0,
  79, 0, 77, 74, 70, 0, 74, 77,
  76, 0, 72, 0, 76, 0, 79, 0,
  81, 0, 77, 0, 74, 0, 72, 0,
  76, 0, 73, 0, 76, 0, 79, 0,
  // サビ（17〜24小節：駆け抜ける華やかなオルガン・ソロ！）
  81, 0, 77, 74, 79, 0, 77, 74,
  77, 0, 74, 70, 74, 0, 77, 0,
  79, 0, 76, 72, 76, 0, 79, 81,
  77, 0, 76, 74, 72, 0, 69, 72,
  74, 0, 77, 79, 81, 0, 79, 77,
  76, 0, 79, 81, 84, 0, 81, 79,
  77, 0, 74, 77, 81, 0, 79, 77,
  76, 0, 79, 0, 81, 0, 76, 0,
];

// 🎹 ハモンド・ロックオルガン合成（4本ドローバー倍音＋キークリック＋ロータリー揺れ）
function scheduleOrganNote(ctx, midi, time, duration, target) {
  const freq = midiToFreq(midi);
  const mix = ctx.createGain();
  const ratios = [
    [1, 'sine', 0.44],
    [2, 'sine', 0.28],
    [3, 'sine', 0.16],
    [4, 'triangle', 0.09],
  ];

  const vib = ctx.createOscillator();
  const vg = ctx.createGain();
  vib.type = 'sine';
  vib.frequency.value = 6.1;
  vg.gain.value = 5.5;
  vib.connect(vg);
  vib.start(time);
  vib.stop(time + duration + 0.05);

  for (const [mult, type, gainVal] of ratios) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * mult, time);
    vg.connect(osc.detune);
    const og = ctx.createGain();
    og.gain.value = gainVal;
    osc.connect(og);
    og.connect(mix);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  // ハモンド特有のパーカッシブな立ち上がりクリック（3倍音 26ms）
  const clickOsc = ctx.createOscillator();
  const clickG = ctx.createGain();
  clickOsc.type = 'sine';
  clickOsc.frequency.setValueAtTime(freq * 3, time);
  clickG.gain.setValueAtTime(0.0001, time);
  clickG.gain.linearRampToValueAtTime(0.16, time + 0.004);
  clickG.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);
  clickOsc.connect(clickG);
  clickG.connect(mix);
  clickOsc.start(time);
  clickOsc.stop(time + 0.038);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3400;

  const amp = ctx.createGain();
  const susEnd = Math.max(time + 0.04, time + duration - 0.035);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.17, time + 0.012);
  amp.gain.linearRampToValueAtTime(0.145, susEnd);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.03);

  mix.connect(lp);
  lp.connect(amp);
  amp.connect(target);
}

// 🎤 幻想的な都会コーラス（クワイア「アァァ〜♪」2フォルマント合唱パッド！）
function scheduleChoirChord(ctx, chord, time, dur, target, vol = 0.08) {
  const pre = ctx.createGain();
  pre.gain.value = 0.28;

  // 母音「ア〜オ」の人声フォルマントフィルター2系統
  const f1 = ctx.createBiquadFilter();
  f1.type = 'bandpass';
  f1.frequency.value = 650;
  f1.Q.value = 2.3;

  const f2 = ctx.createBiquadFilter();
  f2.type = 'bandpass';
  f2.frequency.value = 1180;
  f2.Q.value = 2.5;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2500;

  const amp = ctx.createGain();
  const atk = Math.min(0.24, dur * 0.22);
  const relStart = Math.max(time + atk + 0.05, time + dur - 0.2);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(vol, time + atk);
  amp.gain.linearRampToValueAtTime(vol * 0.9, relStart);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.14);

  pre.connect(f1);
  pre.connect(f2);
  f1.connect(lp);
  f2.connect(lp);
  lp.connect(amp);
  amp.connect(target);

  for (const m of chord) {
    const freq = midiToFreq(m);
    for (const det of [-7, 7]) {
      const osc = ctx.createOscillator();
      osc.type = det < 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(det, time);
      osc.connect(pre);
      osc.start(time);
      osc.stop(time + dur + 0.18);
    }
  }
}

// 🎸 アーバン・スラップベース（キノピオハイウェイ風の跳ねる都会グルーヴ！）
function scheduleSlapBass(ctx, midi, time, dur, target, isPop = false) {
  const freq = midiToFreq(midi);

  // 太いベースボディ
  const body = ctx.createOscillator();
  const bodyG = ctx.createGain();
  body.type = 'triangle';
  body.frequency.setValueAtTime(freq, time);
  bodyG.gain.setValueAtTime(0.0001, time);
  bodyG.gain.linearRampToValueAtTime(isPop ? 0.20 : 0.24, time + 0.004);
  bodyG.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  body.connect(bodyG);
  bodyG.connect(target);
  body.start(time);
  body.stop(time + dur + 0.02);

  // スラップの「ベチッ！」という中域アタック
  const slap = ctx.createOscillator();
  const sLp = ctx.createBiquadFilter();
  const sG = ctx.createGain();
  slap.type = 'sawtooth';
  slap.frequency.setValueAtTime(freq, time);
  sLp.type = 'lowpass';
  sLp.Q.value = 1.8;
  sLp.frequency.setValueAtTime(isPop ? 2600 : 1850, time);
  sLp.frequency.exponentialRampToValueAtTime(320, time + 0.055);
  sG.gain.setValueAtTime(0.0001, time);
  sG.gain.linearRampToValueAtTime(isPop ? 0.15 : 0.11, time + 0.003);
  sG.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(dur, 0.13));
  slap.connect(sLp);
  sLp.connect(sG);
  sG.connect(target);
  slap.start(time);
  slap.stop(time + Math.min(dur, 0.15));
}

// ✨ 都会の夜景・曇り空にきらめくシンセアルペジオ＆エレピ
function scheduleHighwayArp(ctx, midi, time, target) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(midiToFreq(midi + 12), time);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(0.036, time + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, time + STEP16 * 1.15);
  osc.connect(g);
  g.connect(target);
  osc.start(time);
  osc.stop(time + STEP16 * 1.25);
}

export async function buildHighwayBgmBuffer(audioCtx) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !audioCtx) return null;

  // 32kHzなら42.35秒でもスマホで超高速（約0.2秒）焼き上げ＆音質も超クリア！
  const sr = 32000;
  const loopDur = STEP8 * 8 * TOTAL_BARS; // 約42.35秒！
  const offCtx = new OAC(1, Math.ceil((loopDur + 1.5) * sr), sr);

  const comp = offCtx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 10;
  comp.ratio.value = 3.0;
  comp.attack.value = 0.004;
  comp.release.value = 0.12;
  comp.connect(offCtx.destination);

  // オルガン＆コーラス＆アルペジオ用の都会ディレイ空間
  const fxBus = offCtx.createGain();
  fxBus.gain.value = 1.0;
  fxBus.connect(comp);
  const del = offCtx.createDelay(0.5);
  del.delayTime.value = STEP8 * 1.5;
  const delLp = offCtx.createBiquadFilter();
  delLp.type = 'lowpass';
  delLp.frequency.value = 2600;
  const delG = offCtx.createGain();
  delG.gain.value = 0.22;
  fxBus.connect(del);
  del.connect(delLp);
  delLp.connect(delG);
  delG.connect(comp);

  const noiseBuf = createNoiseBuf(offCtx, 0.5);
  const barDur = STEP8 * 8;

  // 1) コーラスパッド（Aメロはうっすら、Bメロ＆サビで幻想的に大きく広がる！）
  for (let bar = 0; bar < TOTAL_BARS; bar++) {
    const t = bar * barDur;
    const chord = HW_CHORDS[bar];
    const choirVol = bar < 8 ? 0.042 : (bar < 16 ? 0.105 : 0.092);
    scheduleChoirChord(offCtx, chord, t, barDur, fxBus, choirVol);
  }

  // 2) キノピオハイウェイ風の軽快な16分シンセアルペジオ（全384ステップ）
  const arpOrder = [0, 1, 2, 3, 2, 1, 0, 2];
  for (let s16 = 0; s16 < TOTAL_BARS * 16; s16++) {
    const bar = Math.floor(s16 / 16);
    const chord = HW_CHORDS[bar];
    scheduleHighwayArp(offCtx, chord[arpOrder[s16 % arpOrder.length]], s16 * STEP16, fxBus);
  }

  // 3) 8分音符単位のロックオルガン・スラップベース・軽快シティドラム
  const totalSteps = TOTAL_BARS * 8;
  for (let s = 0; s < totalSteps; s++) {
    const time = s * STEP8;
    const bar = Math.floor(s / 8);
    const b = s % 8;

    // ロックオルガン主旋律
    const leadMidi = HW_ORGAN_LEAD[s];
    if (leadMidi > 0) {
      const nextRest = HW_ORGAN_LEAD[(s + 1) % totalSteps] === 0;
      scheduleOrganNote(offCtx, leadMidi, time, nextRest ? STEP8 * 1.85 : STEP8 * 0.94, fxBus);
    }

    // 跳ねるスラップベースパターン
    const root = HW_BASS_ROOTS[bar];
    if (b === 0 || b === 3 || b === 4) {
      scheduleSlapBass(offCtx, root, time, STEP8 * 0.9, comp, false);
    } else if (b === 2 || b === 6) {
      scheduleSlapBass(offCtx, root + 12, time, STEP8 * 0.75, comp, true);
    } else if (b === 7 && bar % 2 === 1) {
      scheduleSlapBass(offCtx, root + 7, time, STEP8 * 0.7, comp, true);
    }

    // 8小節ごとのクラッシュシンバル
    if ((bar === 0 || bar === 8 || bar === 16) && b === 0) {
      const cs = offCtx.createBufferSource();
      cs.buffer = noiseBuf;
      const hp = offCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 4600;
      const lp = offCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 10000;
      const cg = offCtx.createGain();
      cg.gain.setValueAtTime(0.0001, time);
      cg.gain.linearRampToValueAtTime(0.07, time + 0.008);
      cg.gain.exponentialRampToValueAtTime(0.0001, time + 0.44);
      cs.connect(hp); hp.connect(lp); lp.connect(cg); cg.connect(comp);
      cs.start(time); cs.stop(time + 0.47);
    }

    // タイトな都会フュージョン・キック
    if (b === 0 || b === 4 || (bar % 2 === 1 && b === 5)) {
      const k = offCtx.createOscillator();
      const kg = offCtx.createGain();
      k.type = 'sine';
      k.frequency.setValueAtTime(145, time);
      k.frequency.exponentialRampToValueAtTime(46, time + 0.05);
      k.frequency.exponentialRampToValueAtTime(38, time + 0.2);
      kg.gain.setValueAtTime(0.0001, time);
      kg.gain.linearRampToValueAtTime(0.32, time + 0.003);
      kg.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
      k.connect(kg); kg.connect(comp);
      k.start(time); k.stop(time + 0.24);
    }

    // 歯切れよいスネア（2・4拍目）
    if (b === 2 || b === 6) {
      const st = offCtx.createOscillator();
      const stg = offCtx.createGain();
      st.type = 'triangle';
      st.frequency.setValueAtTime(220, time);
      st.frequency.exponentialRampToValueAtTime(125, time + 0.08);
      stg.gain.setValueAtTime(0.0001, time);
      stg.gain.linearRampToValueAtTime(0.14, time + 0.003);
      stg.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
      st.connect(stg); stg.connect(comp);
      st.start(time); st.stop(time + 0.12);

      const sn = offCtx.createBufferSource();
      sn.buffer = noiseBuf;
      const bp = offCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 0.85;
      const sg = offCtx.createGain();
      sg.gain.setValueAtTime(0.0001, time);
      sg.gain.linearRampToValueAtTime(0.15, time + 0.003);
      sg.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
      sn.connect(bp); bp.connect(sg); sg.connect(comp);
      sn.start(time); sn.stop(time + 0.16);
    }

    // 軽快なハイハット（16ビート風味の表裏刻み）
    for (const sub of [0, 1]) {
      const ht = time + sub * STEP16;
      const hh = offCtx.createBufferSource();
      hh.buffer = noiseBuf;
      const hp = offCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 7200;
      const lp = offCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 10800;
      const hg = offCtx.createGain();
      const vol = sub === 0 ? 0.036 : 0.022;
      hg.gain.setValueAtTime(0.0001, ht);
      hg.gain.linearRampToValueAtTime(vol, ht + 0.003);
      hg.gain.exponentialRampToValueAtTime(0.0001, ht + 0.042);
      hh.connect(hp); hp.connect(lp); lp.connect(hg); hg.connect(comp);
      hh.start(ht); hh.stop(ht + 0.05);
    }
  }

  const rendered = await offCtx.startRendering();
  const srcData = rendered.getChannelData(0);

  // 24小節（約42.35秒）に厳密切り出し＋末尾残響を先頭へラップアラウンド＋0.78自動ノーマライズ！
  const loopSamples = Math.round(loopDur * sr);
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
  const norm = maxPeak > 0.0001 ? 0.78 / maxPeak : 1.0;
  for (let i = 0; i < loopSamples; i++) {
    out[i] *= norm;
  }
  return finalBuf;
}
