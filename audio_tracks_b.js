// ==========================================
// 内蔵オリジナルBGM集 B（事前焼き上げ・音割れ＆ノイズ完全ゼロ）
// 1. ゆきだませつげん（バニラレイク着想 / 約37.9秒）
// 2. ルビーレイク（夕焼けの宝石湖＆連山 / 約38.4秒）
// ==========================================

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function createNoiseBuf(ctx, sec = 0.55) {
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

// ==========================================
// 1. ゆきだませつげん（バニラレイク着想 / BPM 152 / 24小節 ≒ 37.89秒）
//    チェレスタ（氷ベル）× スレイベル（そり鈴）× キュート木管リード！
// ==========================================
const SN_CHORDS = [
  // Aメロ（8小節：氷がキラキラ弾ける雪国レース開幕！）
  [55, 59, 62], [50, 54, 57], [52, 55, 59], [47, 50, 54],
  [48, 52, 55], [55, 59, 62], [57, 60, 64], [50, 54, 57],
  // Bメロ（8小節：雪だるま広場をすり抜けるコミカル＆可愛い展開！）
  [52, 55, 59], [48, 52, 55], [50, 54, 57], [55, 59, 62],
  [48, 52, 55], [57, 60, 64], [50, 54, 57], [50, 54, 60],
  // サビ（8小節：銀世界を全開で滑り抜けるキラキラ最高潮！）
  [55, 59, 62], [48, 52, 55], [50, 54, 57], [52, 55, 59],
  [48, 52, 55], [50, 54, 57], [55, 59, 62], [50, 54, 57],
];
const SN_BASS = [
  43, 50, 40, 47, 48, 43, 45, 50,
  40, 48, 50, 43, 48, 45, …
