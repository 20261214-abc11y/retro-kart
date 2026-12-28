// ==========================================
// サウンド＆シームレスBGMループ管理モジュール
// ==========================================

const BGM_CANDIDATES = [
  './kurayami_bgm.mp3',
  './kurayami_bgm.wav',
  './kurayami_bgm.m4a',
  './kurayami_bgm.ogg',
];
// くらやみつりばしBGM（BPM128）：0:00〜0:15イントロ、0:15〜1:00（24小節）を自然ループ
const BGM_LOOP_START = 15.0;
const BGM_LOOP_END = 60.0;

let audioCtx = null;
let soundEnabled = true;

let bgmRawBytes = null;
let bgmDecodedBuffer = null;
let bgmSource = null;
let bgmGain = null;
let bgmToken = 0;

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
  if (bgmGain && audioCtx) {
    const now = audioCtx.currentTime;
    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
    bgmGain.gain.linearRampToValueAtTime(soundEnabled ? 0.55 : 0.0001, now + 0.12);
  }
}

// スマホで別アプリやホーム画面へ切り替えた時に自動で音を一時停止／再開
document.addEventListener('visibilitychange', () => {
  if (!audioCtx) return;
  if (document.hidden) {
    audioCtx.suspend().catch(() => {});
  } else if (soundEnabled) {
    audioCtx.resume().catch(() => {});
  }
});

// 起動時にくらやみつりばしBGMファイルを自動検索して先読み
export async function preloadBgm(statusEl) {
  for (const url of BGM_CANDIDATES) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        bgmRawBytes = await res.arrayBuffer();
        if (statusEl) {
          statusEl.textContent = `🎵 くらやみつりばしBGM 読み込みOK！ (${url.replace('./', '')})`;
          statusEl.style.color = '#15803d';
        }
        return;
      }
    } catch (_) {}
  }
  if (statusEl) {
    statusEl.textContent = '🎵 BGMファイル(kurayami_bgm.mp3等)未配置（効果音のみで動作中）';
    statusEl.style.color = '#64748b';
  }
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
  if (!course || course.bgmId !== 'kurayami') return;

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
// 効果音シンセ（UI音・レース音・雪だるま衝突音）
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
  boost: () => {
    playTone(320, 920, 0.28, 'sawtooth', 0.12, 0.00);
    playTone(480, 1200, 0.22, 'triangle', 0.12, 0.07);
  },
  bump: () => playTone(140, 60, 0.15, 'sawtooth', 0.16),
  snowmanHit: () => {
    // 雪が「ボフッ！」と弾ける音＋可愛いボヨン音
    playNoiseBurst(0.16, 0.22, 1300);
    playTone(230, 110, 0.16, 'triangle', 0.18, 0.0);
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
