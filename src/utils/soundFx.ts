export type MusicTheme = 'quiz' | 'treasure' | 'adventure';

let sfxCtx: AudioContext | null = null;
let sfxDestination: AudioNode | null = null;
let lastClickSoundAt = 0;

function ensureSfxAudio(): { ctx: AudioContext; dest: AudioNode } | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sfxCtx || sfxCtx.state === 'closed') {
      sfxCtx = new AudioCtx();
      sfxDestination = null;
    }
    if (!sfxDestination) {
      if (typeof sfxCtx.createDynamicsCompressor === 'function') {
        const comp = sfxCtx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-12, sfxCtx.currentTime);
        comp.knee.setValueAtTime(12, sfxCtx.currentTime);
        comp.ratio.setValueAtTime(4, sfxCtx.currentTime);
        comp.attack.setValueAtTime(0.003, sfxCtx.currentTime);
        comp.release.setValueAtTime(0.15, sfxCtx.currentTime);
        comp.connect(sfxCtx.destination);
        sfxDestination = comp;
      } else {
        sfxDestination = sfxCtx.destination;
      }
    }
    if (sfxCtx.state === 'suspended') {
      void sfxCtx.resume().catch(() => {});
    }
    return { ctx: sfxCtx, dest: sfxDestination };
  } catch {
    return null;
  }
}

export function playSoundTone(
  enabled: boolean,
  freq: number,
  duration = 0.14,
  type: OscillatorType = 'triangle',
  volume = 0.42
): void {
  if (!enabled) return;
  try {
    const audio = ensureSfxAudio();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export function playButtonClickSound(): void {
  const nowMs = performance.now();
  if (nowMs - lastClickSoundAt < 45) return;
  lastClickSoundAt = nowMs;
  try {
    const audio = ensureSfxAudio();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.05);
    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.058);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.065);
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export function playSuccessChime(enabled = true): void {
  if (!enabled) return;
  playSoundTone(true, 587.33, 0.14, 'triangle', 0.42);
  window.setTimeout(() => playSoundTone(true, 880, 0.22, 'triangle', 0.44), 110);
}

export function playErrorTone(enabled = true): void {
  if (!enabled) return;
  playSoundTone(true, 220, 0.22, 'sawtooth', 0.3);
}

export function playChestOpenSound(enabled = true): void {
  if (!enabled) return;
  playSoundTone(true, 523.25, 0.14, 'triangle', 0.42);
  window.setTimeout(() => playSoundTone(true, 659.25, 0.14, 'triangle', 0.42), 100);
  window.setTimeout(() => playSoundTone(true, 783.99, 0.2, 'triangle', 0.46), 200);
}

export function playVictoryFanfare(enabled = true): void {
  if (!enabled) return;
  playSoundTone(true, 523.25, 0.15, 'triangle', 0.44);
  window.setTimeout(() => playSoundTone(true, 659.25, 0.15, 'triangle', 0.44), 130);
  window.setTimeout(() => playSoundTone(true, 783.99, 0.18, 'triangle', 0.44), 260);
  window.setTimeout(() => playSoundTone(true, 1046.5, 0.3, 'triangle', 0.48), 390);
}

export function playPortalTransitionSound(durationMs = 2000): void {
  // Langkah ringan -> tarikan gerbang -> denting buka mode
  playSoundTone(true, 260, 0.06, 'triangle', 0.24);
  window.setTimeout(
    () => playSoundTone(true, 300, 0.06, 'triangle', 0.24),
    Math.round(durationMs * 0.1)
  );
  window.setTimeout(
    () => playSoundTone(true, 280, 0.06, 'triangle', 0.24),
    Math.round(durationMs * 0.2)
  );
  window.setTimeout(
    () => playSoundTone(true, 440, 0.14, 'triangle', 0.34),
    Math.round(durationMs * 0.36)
  );
  window.setTimeout(
    () => playSoundTone(true, 523.25, 0.12, 'triangle', 0.34),
    Math.round(durationMs * 0.54)
  );
  window.setTimeout(
    () => playSoundTone(true, 659.25, 0.15, 'triangle', 0.36),
    Math.round(durationMs * 0.68)
  );
  window.setTimeout(
    () => playSoundTone(true, 880, 0.2, 'triangle', 0.4),
    Math.round(durationMs * 0.78)
  );
}

export function playFeatureGateTransitionSound(durationMs = 2000): void {
  // Langkah menghampiri tombol -> bunyi tekan fitur -> gerbang kanan-kiri menutup & terbuka
  playSoundTone(true, 270, 0.055, 'triangle', 0.22);
  window.setTimeout(
    () => playSoundTone(true, 310, 0.055, 'triangle', 0.22),
    Math.round(durationMs * 0.12)
  );
  window.setTimeout(
    () => playSoundTone(true, 587.33, 0.08, 'triangle', 0.36),
    Math.round(durationMs * 0.31)
  );
  window.setTimeout(
    () => playSoundTone(true, 392, 0.12, 'triangle', 0.32),
    Math.round(durationMs * 0.5)
  );
  window.setTimeout(
    () => playSoundTone(true, 659.25, 0.14, 'triangle', 0.36),
    Math.round(durationMs * 0.7)
  );
  window.setTimeout(
    () => playSoundTone(true, 880, 0.18, 'triangle', 0.4),
    Math.round(durationMs * 0.8)
  );
}

// ---------- Offline Game Background Music Synthesizer (3 Games Only) ----------

interface VoiceStyle {
  type: OscillatorType;
  gain: number;
  filterHz: number;
  attackSec: number;
  decayRatio: number;
}

interface MusicPattern {
  tempoMs: number;
  leadStyle: VoiceStyle;
  bassStyle: VoiceStyle;
  harmonyStyle: VoiceStyle;
  melody: number[];
  bass: number[];
  harmony: number[];
}

const MUSIC_PATTERNS: Record<MusicTheme, MusicPattern> = {
  // 1. Kuis Interaktif: Crisp, smart, upbeat quiz rhythm (C major)
  quiz: {
    tempoMs: 300,
    leadStyle: {
      type: 'triangle',
      gain: 0.11,
      filterHz: 2250,
      attackSec: 0.008,
      decayRatio: 0.68,
    },
    bassStyle: {
      type: 'triangle',
      gain: 0.09,
      filterHz: 520,
      attackSec: 0.015,
      decayRatio: 1.4,
    },
    harmonyStyle: {
      type: 'sine',
      gain: 0.055,
      filterHz: 2600,
      attackSec: 0.01,
      decayRatio: 0.75,
    },
    melody: [
      523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 440.0,
      523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 0,
      440.0, 523.25, 587.33, 0, 659.25, 0, 523.25, 0,
      587.33, 0, 523.25, 440.0, 392.0, 0, 0, 0,
    ],
    bass: [
      130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
      110.0, 0, 164.81, 0, 110.0, 0, 164.81, 0,
      174.61, 0, 130.81, 0, 174.61, 0, 130.81, 0,
      196.0, 0, 146.83, 0, 196.0, 0, 0, 0,
    ],
    harmony: [
      0, 392.0, 0, 0, 0, 392.0, 0, 0,
      0, 329.63, 0, 0, 0, 329.63, 0, 0,
      0, 349.23, 0, 0, 0, 392.0, 0, 0,
      0, 392.0, 0, 0, 0, 523.25, 0, 0,
    ],
  },

  // 2. Harta Karun: Mysterious island/temple plucked harp (D Dorian/minor)
  treasure: {
    tempoMs: 390,
    leadStyle: {
      type: 'sawtooth',
      gain: 0.085,
      filterHz: 1100,
      attackSec: 0.014,
      decayRatio: 1.05,
    },
    bassStyle: {
      type: 'triangle',
      gain: 0.1,
      filterHz: 420,
      attackSec: 0.03,
      decayRatio: 2.3,
    },
    harmonyStyle: {
      type: 'sine',
      gain: 0.06,
      filterHz: 1800,
      attackSec: 0.018,
      decayRatio: 1.5,
    },
    melody: [
      293.66, 349.23, 440.0, 0, 493.88, 440.0, 349.23, 0,
      329.63, 392.0, 440.0, 0, 392.0, 0, 329.63, 0,
      293.66, 440.0, 523.25, 0, 587.33, 523.25, 440.0, 0,
      493.88, 0, 440.0, 392.0, 349.23, 0, 293.66, 0,
    ],
    bass: [
      146.83, 0, 0, 0, 146.83, 0, 110.0, 0,
      130.81, 0, 0, 0, 130.81, 0, 98.0, 0,
      116.54, 0, 0, 0, 130.81, 0, 0, 0,
      110.0, 0, 146.83, 0, 146.83, 0, 0, 0,
    ],
    harmony: [
      587.33, 0, 0, 0, 0, 0, 523.25, 0,
      523.25, 0, 0, 0, 0, 0, 440.0, 0,
      587.33, 0, 0, 0, 659.25, 0, 0, 0,
      587.33, 0, 0, 0, 587.33, 0, 0, 0,
    ],
  },

  // 3. Peta Petualangan: Energetic heroic quest/board-game march (G major)
  adventure: {
    tempoMs: 285,
    leadStyle: {
      type: 'square',
      gain: 0.065,
      filterHz: 1250,
      attackSec: 0.01,
      decayRatio: 0.72,
    },
    bassStyle: {
      type: 'triangle',
      gain: 0.1,
      filterHz: 560,
      attackSec: 0.015,
      decayRatio: 1.5,
    },
    harmonyStyle: {
      type: 'triangle',
      gain: 0.055,
      filterHz: 1900,
      attackSec: 0.012,
      decayRatio: 0.9,
    },
    melody: [
      392.0, 493.88, 587.33, 0, 783.99, 659.25, 587.33, 0,
      523.25, 659.25, 783.99, 0, 659.25, 587.33, 493.88, 0,
      440.0, 523.25, 659.25, 0, 587.33, 523.25, 493.88, 0,
      493.88, 587.33, 659.25, 783.99, 783.99, 0, 0, 0,
    ],
    bass: [
      98.0, 0, 146.83, 0, 98.0, 0, 146.83, 0,
      130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
      110.0, 0, 164.81, 0, 146.83, 0, 110.0, 0,
      146.83, 0, 196.0, 0, 98.0, 0, 0, 0,
    ],
    harmony: [
      0, 0, 493.88, 0, 0, 0, 493.88, 0,
      0, 0, 523.25, 0, 0, 0, 523.25, 0,
      0, 0, 523.25, 0, 0, 0, 493.88, 0,
      0, 0, 587.33, 0, 587.33, 0, 0, 0,
    ],
  },
};

let musicCtx: AudioContext | null = null;
let musicMasterGain: GainNode | null = null;
let musicTimer: number | null = null;
let musicStep = 0;
let activeMusicOwner: string | null = null;
let activeMusicTheme: MusicTheme | null = null;
let musicGestureCleanup: (() => void) | null = null;
let musicVisibilityCleanup: (() => void) | null = null;

function ensureMusicContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!musicCtx || musicCtx.state === 'closed') {
      musicCtx = new AudioCtx();
      musicMasterGain = musicCtx.createGain();
      musicMasterGain.gain.setValueAtTime(1, musicCtx.currentTime);
      musicMasterGain.connect(musicCtx.destination);
    } else if (!musicMasterGain) {
      musicMasterGain = musicCtx.createGain();
      musicMasterGain.gain.setValueAtTime(1, musicCtx.currentTime);
      musicMasterGain.connect(musicCtx.destination);
    }
    if (musicCtx.state === 'suspended' && !document.hidden) {
      void musicCtx.resume().catch(() => {});
    }
    return musicCtx;
  } catch {
    return null;
  }
}

function scheduleStyledNote(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  stepSec: number,
  style: VoiceStyle
): void {
  if (!freq || freq <= 0) return;
  try {
    const now = ctx.currentTime;
    const durationSec = Math.max(0.08, stepSec * style.decayRatio);
    const attackEnd = now + Math.min(style.attackSec, durationSec * 0.45);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = style.type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(style.filterHz, now);
    filter.Q.setValueAtTime(0.7, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(style.gain, attackEnd);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  } catch {
    // Ignore synth errors gracefully
  }
}

function clearMusicListeners(): void {
  if (musicGestureCleanup) {
    musicGestureCleanup();
    musicGestureCleanup = null;
  }
  if (musicVisibilityCleanup) {
    musicVisibilityCleanup();
    musicVisibilityCleanup = null;
  }
}

export function stopBackgroundMusic(owner?: string): void {
  if (owner && activeMusicOwner && owner !== activeMusicOwner) {
    return;
  }
  clearMusicListeners();
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
  if (musicCtx && musicMasterGain && musicCtx.state === 'running') {
    try {
      const now = musicCtx.currentTime;
      musicMasterGain.gain.cancelScheduledValues(now);
      musicMasterGain.gain.setValueAtTime(musicMasterGain.gain.value, now);
      musicMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
    } catch {
      // Ignore ramp errors
    }
  }
  activeMusicOwner = null;
  activeMusicTheme = null;
  musicStep = 0;
}

export function startBackgroundMusic(owner: string, theme: MusicTheme): void {
  if (
    activeMusicOwner === owner &&
    activeMusicTheme === theme &&
    musicTimer !== null
  ) {
    const ctx = ensureMusicContext();
    if (ctx && ctx.state === 'suspended' && !document.hidden) {
      void ctx.resume().catch(() => {});
    }
    return;
  }

  stopBackgroundMusic();
  activeMusicOwner = owner;
  activeMusicTheme = theme;
  musicStep = 0;

  const pattern = MUSIC_PATTERNS[theme];
  const stepSec = pattern.tempoMs / 1000;

  const restoreMasterGain = (ctx: AudioContext) => {
    if (!musicMasterGain) return;
    try {
      const now = ctx.currentTime;
      musicMasterGain.gain.cancelScheduledValues(now);
      musicMasterGain.gain.setValueAtTime(
        Math.max(0.0001, musicMasterGain.gain.value),
        now
      );
      musicMasterGain.gain.linearRampToValueAtTime(1, now + 0.14);
    } catch {
      // Ignore ramp errors
    }
  };

  const tick = () => {
    if (activeMusicOwner !== owner || activeMusicTheme !== theme) return;
    if (document.hidden) return;
    const ctx = musicCtx;
    const dest = musicMasterGain;
    if (!ctx || !dest || ctx.state !== 'running') return;
    const idx = musicStep % pattern.melody.length;
    const melodyFreq = pattern.melody[idx];
    const bassFreq = pattern.bass[idx];
    const harmonyFreq = pattern.harmony[idx];
    if (melodyFreq > 0) {
      scheduleStyledNote(ctx, dest, melodyFreq, stepSec, pattern.leadStyle);
    }
    if (bassFreq > 0) {
      scheduleStyledNote(ctx, dest, bassFreq, stepSec, pattern.bassStyle);
    }
    if (harmonyFreq > 0) {
      scheduleStyledNote(ctx, dest, harmonyFreq, stepSec, pattern.harmonyStyle);
    }
    musicStep = (musicStep + 1) % pattern.melody.length;
  };

  const initialCtx = ensureMusicContext();
  if (initialCtx) {
    restoreMasterGain(initialCtx);
  }
  tick();
  musicTimer = window.setInterval(tick, pattern.tempoMs);

  const unlockOnGesture = () => {
    if (activeMusicOwner !== owner) return;
    const ctx = ensureMusicContext();
    if (ctx && ctx.state === 'running') {
      restoreMasterGain(ctx);
      if (musicGestureCleanup) {
        musicGestureCleanup();
        musicGestureCleanup = null;
      }
    }
  };
  window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
  window.addEventListener('keydown', unlockOnGesture, { passive: true });
  musicGestureCleanup = () => {
    window.removeEventListener('pointerdown', unlockOnGesture);
    window.removeEventListener('keydown', unlockOnGesture);
  };

  const handleVisibility = () => {
    if (activeMusicOwner !== owner) return;
    if (document.hidden) {
      if (musicCtx && musicCtx.state === 'running') {
        void musicCtx.suspend().catch(() => {});
      }
    } else {
      const ctx = ensureMusicContext();
      if (ctx && ctx.state === 'running') {
        restoreMasterGain(ctx);
      }
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);
  musicVisibilityCleanup = () => {
    document.removeEventListener('visibilitychange', handleVisibility);
  };
}
