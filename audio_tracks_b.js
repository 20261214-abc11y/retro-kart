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

const SN_CHORDS = [
  [55, 59, 62], [50, 54, 57], [52, 55, 59], [47, 50, 54],
  [48, 52, 55], [55, 59, 62], [57, 60, 64], [50, 54, 57],
  [52, 55, 59], [48, 52, 55], [50, 54, 57], [55, 59, 62],
  [48, 52, 55], [57, 60, 64], [50, 54, 57], [50, 54, 60],
  [55, 59, 62], [48, 52, 55], [50, 54, 57], [52, 55, 59],
  [48, 52, 55], [50, 54, 57], [55, 59, 62], [50, 54, 57],
];
const SN_BASS = [
  43, 50, 40, 47, 48, 43, 45, 50,
  40, 48, 50, 43, 48, 45, 50, 50,
  43, 48, 50, 40, 48, 50, 43, 50,
];
const SN_LEAD = [
  79, 0, 83, 79, 74, 0, 79, 83,
  81, 0, 78, 74, 0, 74, 78, 81,
  79, 0, 76, 71, 76, 0, 79, 76,
  74, 0, 71, 0, 66, 0, 71, 74,
  72, 0, 76, 79, 84, 0, 79, 76,
  74, 0, 79, 0, 83, 0, 79, 74,
  76, 0, 79, 81, 79, 0, 76, 72,
  74, 0, 78, 81, 0, 78, 74, 0,
  76, 0, 79, 83, 0, 81, 79, 76,
  72, 0, 76, 79, 0, 76, 74, 72,
  74, 0, 78, 81, 0, 78, 74, 78,
  79, 0, 83, 0, 79, 0, 74, 0,
  72, 0, 76, 79, 84, 0, 83, 79,
  81, 0, 79, 76, 72, 0, 76, 81,
  78, 0, 74, 78, 81, 0, 78, 74,
  81, 0, 84, 0, 81, 0, 78, 0,
  83, 0, 79, 74, 79, 0, 83, 86,
  84, 0, 79, 76, 72, 0, 76, 79,
  81, 0, 78, 74, 78, 0, 81, 84,
  83, 0, 79, 76, 71, 0, 76, 79,
  84, 0, 83, 79, 76, 0, 79, 84,
  81, 0, 78, 74, 78, 0, 81, 0,
  79, 0, 83, 86, 0, 83, 79, 74,
  78, 0, 81, 0, 78, 0, 74, 0,
];

function playCelesta(ctx, midi, time, target, vol = 0.10, dur = 0.32) {
  const f = midiToFreq(midi);
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  const o3 = ctx.createOscillator();
  o1.type = 'sine'; o2.type = 'sine'; o3.type = 'sine';
  o1.frequency.setValueAtTime(f, time);
  o2.frequency.setValueAtTime(f * 2, time);
  o3.frequency.setValueAtTime(f * 3.99, time);

  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.0001, time);
  g1.gain.linearRampToValueAtTime(vol, time + 0.004);
  g1.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.0001, time);
  g2.gain.linearRampToValueAtTime(vol * 0.35, time + 0.004);
  g2.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.65);

  const g3 = ctx.createGain();
  g3.gain.setValueAtTime(0.0001, time);
  g3.gain.linearRampToValueAtTime(vol * 0.18, time + 0.003);
  g3.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

  o1.connect(g1); g1.connect(target);
  o2.connect(g2); g2.connect(target);
  o3.connect(g3); g3.connect(target);
  o1.start(time); o2.start(time); o3.start(time);
  o1.stop(time + dur + 0.02); o2.stop(time + dur * 0.7); o3.stop(time + 0.07);
}

function playWinterOboe(ctx, midi, time, dur, target) {
  const f = midiToFreq(midi);
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  o1.type = 'triangle'; o2.type = 'sawtooth';
  o1.frequency.setValueAtTime(f, time);
  o2.frequency.setValueAtTime(f, time);

  const g2 = ctx.createGain(); g2.gain.value = 0.36;
  const peak = ctx.createBiquadFilter();
  peak.type = 'peaking'; peak.frequency.value = 1380; peak.Q.value = 2.0; peak.gain.value = 4.2;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 2700;

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.115, time + 0.018);
  amp.gain.linearRampToValueAtTime(0.095, Math.max(time + 0.035, time + dur - 0.035));
  amp.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.03);

  o1.connect(peak); o2.connect(g2); g2.connect(peak);
  peak.connect(lp); lp.connect(amp); amp.connect(target);
  o1.start(time); o2.start(time);
  o1.stop(time + dur + 0.045); o2.stop(time + dur + 0.045);
}

function playSleighBell(ctx, noiseBuf, time, target, accent = 1.0) {
  const mix = ctx.createGain();
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 10800;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.042 * accent, time + 0.005);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

  for (const f of [5420, 6830, 8190, 9620]) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, time);
    const og = ctx.createGain(); og.gain.value = 0.22;
    o.connect(og); og.connect(mix); o.start(time); o.stop(time + 0.12);
  }
  const n = ctx.createBufferSource(); n.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 7600; bp.Q.value = 1.8;
  const ng = ctx.createGain(); ng.gain.value = 0.45;
  n.connect(bp); bp.connect(ng); ng.connect(mix); n.start(time); n.stop(time + 0.12);

  mix.connect(lp); lp.connect(amp); amp.connect(target);
}

export async function buildSnowBgmBuffer(audioCtx) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !audioCtx) return null;

  const sr = 32000;
  const step8 = 60 / 152 / 2;
  const totalBars = 24;
  const loopDur = step8 * 8 * totalBars;
  const offCtx = new OAC(1, Math.ceil((loopDur + 1.3) * sr), sr);

  const comp = offCtx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 3.0;
  comp.connect(offCtx.destination);

  const fxBus = offCtx.createGain(); fxBus.connect(comp);
  const del = offCtx.createDelay(0.45); del.delayTime.value = step8 * 1.5;
  const delG = offCtx.createGain(); delG.gain.value = 0.2;
  fxBus.connect(del); del.connect(delG); delG.connect(comp);

  const noiseBuf = createNoiseBuf(offCtx, 0.5);
  const totalSteps = totalBars * 8;

  for (let s = 0; s < totalSteps; s++) {
    const t = s * step8;
    const bar = Math.floor(s / 8);
    const b = s % 8;
    const chord = SN_CHORDS[bar];

    const lm = SN_LEAD[s];
    if (lm > 0) {
      const nextRest = SN_LEAD[(s + 1) % totalSteps] === 0;
      const dur = nextRest ? step8 * 1.85 : step8 * 0.92;
      playCelesta(offCtx, lm, t, fxBus, 0.095, dur + 0.16);
      playWinterOboe(offCtx, lm, t, dur, fxBus);
    }

    if (b === 1 || b === 3 || b === 5 || b === 7) {
      playCelesta(offCtx, chord[b % 3] + 12, t, fxBus, 0.042, 0.2);
    }

    if (b === 2 || b === 6) {
      for (const m of chord) {
        const po = offCtx.createOscillator(); const pg = offCtx.createGain();
        po.type = 'triangle'; po.frequency.setValueAtTime(midiToFreq(m), t);
        pg.gain.setValueAtTime(0.0001, t); pg.gain.linearRampToValueAtTime(0.042, t + 0.005);
        pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        po.connect(pg); pg.connect(comp); po.start(t); po.stop(t + 0.16);
      }
    }

    if (b === 0 || b === 2 || b === 4 || b === 6) {
      const bm = (b === 0 || b === 4) ? SN_BASS[bar] : SN_BASS[bar] + 12;
      const bo = offCtx.createOscillator(); const bg = offCtx.createGain();
      bo.type = 'triangle'; bo.frequency.setValueAtTime(midiToFreq(bm), t);
      bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(0.24, t + 0.004);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + step8 * 1.15);
      bo.connect(bg); bg.connect(comp); bo.start(t); bo.stop(t + step8 * 1.2);
    }

    if (b % 2 === 0) {
      playSleighBell(offCtx, noiseBuf, t, comp, b === 0 || b === 4 ? 1.0 : 0.72);
    }
    if (b === 0 || b === 4) {
      const k = offCtx.createOscillator(); const kg = offCtx.createGain();
      k.type = 'sine'; k.frequency.setValueAtTime(140, t); k.frequency.exponentialRampToValueAtTime(48, t + 0.08);
      kg.gain.setValueAtTime(0.0001, t); kg.gain.linearRampToValueAtTime(0.27, t + 0.003);
      kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      k.connect(kg); kg.connect(comp); k.start(t); k.stop(t + 0.16);
    }
    if (b === 2 || b === 6) {
      const sn = offCtx.createBufferSource(); sn.buffer = noiseBuf;
      const bp = offCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2100; bp.Q.value = 1.0;
      const sg = offCtx.createGain();
      sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.12, t + 0.003);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      sn.connect(bp); bp.connect(sg); sg.connect(comp); sn.start(t); sn.stop(t + 0.13);
    }
  }

  const rendered = await offCtx.startRendering();
  return finalizeLoop(audioCtx, rendered, Math.round(loopDur * sr), sr, 0.78);
}

const RL_CHORDS = [
  [52, 55, 59, 62], [48, 52, 55, 59], [50, 54, 57, 62], [55, 59, 62, 66],
  [48, 52, 55, 59], [57, 60, 64, 67], [47, 50, 54, 59], [47, 51, 54, 59],
  [48, 52, 55, 59], [50, 54, 57, 60], [55, 59, 62, 66], [52, 55, 59, 64],
  [48, 52, 55, 59], [50, 54, 57, 62], [47, 50, 54, 59], [52, 55, 59, 62],
  [48, 52, 55, 59], [50, 54, 57, 62], [52, 55, 59, 64], [47, 51, 54, 59],
];
const RL_BASS = [
  40, 48, 50, 43, 48, 45, 47, 47,
  48, 50, 43, 40,
  48, 50, 47, 40, 48, 50, 40, 47,
];
const RL_LEAD = [
  76, 0, 79, 0, 78, 74, 71, 0,
  72, 0, 76, 0, 79, 0, 76, 72,
  74, 0, 78, 0, 81, 79, 78, 74,
  79, 0, 74, 0, 71, 0, 74, 76,
  79, 0, 76, 72, 74, 0, 76, 79,
  81, 0, 79, 76, 72, 0, 76, 0,
  74, 0, 71, 0, 74, 0, 78, 0,
  75, 0, 78, 0, 83, 0, 78, 0,
  79, 0, 83, 0, 84, 83, 79, 76,
  78, 0, 81, 0, 86, 84, 81, 78,
  83, 0, 79, 74, 79, 0, 83, 0,
  88, 0, 86, 83, 79, 0, 76, 0,
  84, 0, 83, 79, 76, 0, 79, 84,
  86, 0, 83, 81, 78, 0, 81, 86,
  83, 0, 79, 78, 74, 0, 78, 83,
  79, 0, 76, 71, 76, 0, 79, 83,
  84, 0, 83, 79, 76, 0, 79, 83,
  81, 0, 78, 74, 78, 0, 81, 84,
  83, 0, 79, 76, 71, 0, 76, 79,
  78, 0, 83, 0, 81, 0, 78, 0,
];

function playStrings(ctx, midi, time, dur, target, vol = 0.12) {
  const f = midiToFreq(midi);
  const pre = ctx.createGain(); pre.gain.value = 0.34;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2450;

  const vib = ctx.createOscillator(); const vg = ctx.createGain();
  vib.type = 'sine'; vib.frequency.value = 5.0; vg.gain.value = 6.0;
  vib.connect(vg); vib.start(time); vib.stop(time + dur + 0.08);

  for (const det of [-6, 0, 6]) {
    const o = ctx.createOscillator();
    o.type = det === 0 ? 'sawtooth' : 'triangle';
    o.frequency.setValueAtTime(f, time);
    o.detune.setValueAtTime(det, time);
    vg.connect(o.detune);
    o.connect(pre); o.start(time); o.stop(time + dur + 0.08);
  }

  const amp = ctx.createGain();
  const atk = Math.min(0.055, dur * 0.25);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(vol, time + atk);
  amp.gain.linearRampToValueAtTime(vol * 0.85, Math.max(time + atk + 0.02, time + dur - 0.04));
  amp.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.06);

  pre.connect(lp); lp.connect(amp); amp.connect(target);
}

function playRubyHarp(ctx, midi, time, target, vol = 0.046) {
  const f = midiToFreq(midi + 12);
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f, time);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(vol, time + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.26);
  o.connect(g); g.connect(target); o.start(time); o.stop(time + 0.28);
}

export async function buildLakeBgmBuffer(audioCtx) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !audioCtx) return null;

  const sr = 32000;
  const step8 = 60 / 125 / 2;
  const step16 = step8 / 2;
  const totalBars = 20;
  const loopDur = step8 * 8 * totalBars;
  const offCtx = new OAC(1, Math.ceil((loopDur + 1.5) * sr), sr);

  const comp = offCtx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 2.8;
  comp.connect(offCtx.destination);

  const fxBus = offCtx.createGain(); fxBus.connect(comp);
  const del1 = offCtx.createDelay(0.5); del1.delayTime.value = step8 * 1.5;
  const delLp = offCtx.createBiquadFilter(); delLp.type = 'lowpass'; delLp.frequency.value = 2600;
  const delG = offCtx.createGain(); delG.gain.value = 0.26;
  fxBus.connect(del1); del1.connect(delLp); delLp.connect(delG); delG.connect(comp);

  const noiseBuf = createNoiseBuf(offCtx, 0.55);
  const barDur = step8 * 8;

  for (let bar = 0; bar < totalBars; bar++) {
    const t = bar * barDur;
    const lp = offCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200;
    const g = offCtx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.048, t + 0.26);
    g.gain.linearRampToValueAtTime(0.042, t + barDur - 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + barDur + 0.08);
    lp.connect(g); g.connect(comp);
    for (const m of RL_CHORDS[bar]) {
      const o = offCtx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(midiToFreq(m), t);
      o.connect(lp); o.start(t); o.stop(t + barDur + 0.1);
    }
  }

  const arpPat = [0, 1, 2, 3, 2, 1, 3, 2];
  for (let s16 = 0; s16 < totalBars * 16; s16++) {
    const bar = Math.floor(s16 / 16);
    const ch = RL_CHORDS[bar];
    playRubyHarp(offCtx, ch[arpPat[s16 % arpPat.length]], s16 * step16, fxBus, bar >= 12 ? 0.05 : 0.038);
  }

  const totalSteps = totalBars * 8;
  for (let s = 0; s < totalSteps; s++) {
    const t = s * step8;
    const bar = Math.floor(s / 8);
    const b = s % 8;

    const lm = RL_LEAD[s];
    if (lm > 0) {
      const nextRest = RL_LEAD[(s + 1) % totalSteps] === 0;
      const dur = nextRest ? step8 * 1.9 : step8 * 0.95;
      playStrings(offCtx, lm, t, dur, fxBus, bar >= 12 ? 0.14 : 0.115);
      playCelesta(offCtx, lm, t, fxBus, 0.055, dur + 0.14);
    }

    if (b === 0 || b === 3 || b === 4 || b === 6) {
      const bm = b === 6 ? RL_BASS[bar] + 7 : RL_BASS[bar];
      const bo = offCtx.createOscillator();
      const blp = offCtx.createBiquadFilter(); blp.type = 'lowpass'; blp.frequency.value = 420;
      const bg = offCtx.createGain();
      bo.type = 'sawtooth'; bo.frequency.setValueAtTime(midiToFreq(bm), t);
      bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(0.20, t + 0.008);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + step8 * 1.25);
      bo.connect(blp); blp.connect(bg); bg.connect(comp); bo.start(t); bo.stop(t + step8 * 1.3);
    }

    if ((bar === 0 || bar === 8 || bar === 12) && b === 0) {
      const cs = offCtx.createBufferSource(); cs.buffer = noiseBuf;
      const hp = offCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4600;
      const lp = offCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 10200;
      const cg = offCtx.createGain();
      cg.gain.setValueAtTime(0.0001, t); cg.gain.linearRampToValueAtTime(0.072, t + 0.008);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      cs.connect(hp); hp.connect(lp); lp.connect(cg); cg.connect(comp); cs.start(t); cs.stop(t + 0.52);
    }
    if (b === 0 || b === 4 || (bar >= 12 && b === 5)) {
      const k = offCtx.createOscillator(); const kg = offCtx.createGain();
      k.type = 'sine'; k.frequency.setValueAtTime(140, t); k.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      kg.gain.setValueAtTime(0.0001, t); kg.gain.linearRampToValueAtTime(0.28, t + 0.004);
      kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      k.connect(kg); kg.connect(comp); k.start(t); k.stop(t + 0.21);
    }
    if (b === 2 || b === 6) {
      const sn = offCtx.createBufferSource(); sn.buffer = noiseBuf;
      const bp = offCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1750; bp.Q.value = 0.8;
      const sg = offCtx.createGain();
      sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.135, t + 0.004);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      sn.connect(bp); bp.connect(sg); sg.connect(comp); sn.start(t); sn.stop(t + 0.17);
    }
    if (b % 2 === 1) {
      const hh = offCtx.createBufferSource(); hh.buffer = noiseBuf;
      const hp = offCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7200;
      const lp = offCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 10800;
      const hg = offCtx.createGain();
      hg.gain.setValueAtTime(0.0001, t); hg.gain.linearRampToValueAtTime(0.036, t + 0.004);
      hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      hh.connect(hp); hp.connect(lp); lp.connect(hg); hg.connect(comp); hh.start(t); hh.stop(t + 0.065);
    }
  }

  const rendered = await offCtx.startRendering();
  return finalizeLoop(audioCtx, rendered, Math.round(loopDur * sr), sr, 0.78);
}
