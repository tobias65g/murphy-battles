export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  slowedReverb: boolean;
  bassBoost: boolean;
  musicSpeed?: number; // 0.70..1.25
  musicReverb?: number; // 0..1
  musicBass?: number; // 0..1
  musicWarmth?: number; // 0..1
}

const DEFAULT_SPEED = 0.84;
const DEFAULT_REVERB = 0.62;
const DEFAULT_BASS = 0.55;
const DEFAULT_WARMTH = 0.6;

let audioCtx: AudioContext | null = null;
let musicGain: GainNode | null = null;
let musicSubGuard: BiquadFilterNode | null = null;
let musicBassBoost: BiquadFilterNode | null = null;
let musicDryGain: GainNode | null = null;
let musicToneFilter: BiquadFilterNode | null = null;
let musicReverb: ConvolverNode | null = null;
let musicReverbWet: GainNode | null = null;
let musicDelay: DelayNode | null = null;
let musicDelayFilter: BiquadFilterNode | null = null;
let musicDelayFb: GainNode | null = null;
let musicDelayWet: GainNode | null = null;
let musicCompressor: DynamicsCompressorNode | null = null;
let sfxGain: GainNode | null = null;
let sfxCompressor: DynamicsCompressorNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

let settings: Required<AudioSettings> = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.8,
  sfxVolume: 0.8,
  slowedReverb: true,
  bassBoost: true,
  musicSpeed: DEFAULT_SPEED,
  musicReverb: DEFAULT_REVERB,
  musicBass: DEFAULT_BASS,
  musicWarmth: DEFAULT_WARMTH,
};

let bgMusicMode: 'lobby' | 'battle' = 'lobby';
let bgMusicHeld = false;
let bgTimer: ReturnType<typeof setInterval> | null = null;
let bgStep = 0;

const customTrackUrls: Record<'lobby' | 'battle', string | null> = {
  lobby: null,
  battle: null,
};
let customAudioEl: HTMLAudioElement | null = null;
let customMediaSource: MediaElementAudioSourceNode | null = null;
let customMediaConnected = false;
let activeCustomSlot: 'lobby' | 'battle' | null = null;
let activeCustomUrl: string | null = null;
let pendingCustomPlay = false;
let audioUnlocked = false;
let pendingBgStart = false;

function isUserActive(): boolean {
  if (audioUnlocked) return true;
  if (typeof navigator === 'undefined') return false;
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation;
  if (ua?.hasBeenActive) {
    audioUnlocked = true;
    return true;
  }
  return false;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

function clampSpeed(v: number): number {
  return Math.max(0.7, Math.min(1.25, Number.isFinite(v) ? v : DEFAULT_SPEED));
}

function getToneCutoffHz(warmth01: number, isBattle: boolean): number {
  // Exponential sweep: 0 -> 14000 Hz (crisp & bright), 1 -> ~1150 Hz (deep night chill)
  const maxHz = 14000;
  const minHz = isBattle ? 1450 : 1120;
  return maxHz * Math.pow(minHz / maxHz, clamp01(warmth01));
}

function jitter(base: number, pct = 0.045): number {
  return base * (1 + (Math.random() * 2 - 1) * pct);
}

function createReverbImpulse(ctx: AudioContext, durationSec = 3.2, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let prev = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Smooth fade-in to avoid harsh transient + lush exponential tail
      const env = Math.min(1, i / (sampleRate * 0.018)) * Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      // Gentle one-pole lowpass damping for velvety hall warmth (zero metallic hiss)
      const damp = 0.24 + 0.16 * (1 - t);
      prev = prev * (1 - damp) + white * damp;
      data[i] = prev * env;
    }
    // Subtle early reflections for spacious room depth
    const earlyMs = ch === 0 ? [17, 31, 49, 73] : [23, 37, 58, 81];
    for (let r = 0; r < earlyMs.length; r++) {
      const idx = Math.floor((earlyMs[r] / 1000) * sampleRate);
      if (idx < length) {
        data[idx] += (0.28 - r * 0.05) * (ch === 0 ? 1 : -1);
      }
    }
  }
  return impulse;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    if (!isUserActive()) return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();

      musicGain = audioCtx.createGain();
      musicGain.gain.value = settings.musicEnabled ? settings.musicVolume * 1.0 : 0;

      // Sub-rumble guard so bass boost stays tight and clean on all speakers
      musicSubGuard = audioCtx.createBiquadFilter();
      musicSubGuard.type = 'highpass';
      musicSubGuard.frequency.value = 34;
      musicSubGuard.Q.value = 0.7;

      // Gentle warm bass boost shelf scaled live by musicBass (0..+10 dB)
      musicBassBoost = audioCtx.createBiquadFilter();
      musicBassBoost.type = 'lowshelf';
      musicBassBoost.frequency.value = 115;
      musicBassBoost.gain.value = settings.musicBass * 10;

      // Warm analog tape tone filter scaled live by musicWarmth
      musicToneFilter = audioCtx.createBiquadFilter();
      musicToneFilter.type = 'lowpass';
      musicToneFilter.Q.value = 0.65;
      musicToneFilter.frequency.value = getToneCutoffHz(settings.musicWarmth, bgMusicMode === 'battle');

      // Master compressor for lush, balanced music without clipping
      musicCompressor = audioCtx.createDynamicsCompressor();
      musicCompressor.threshold.value = -14;
      musicCompressor.knee.value = 20;
      musicCompressor.ratio.value = 4.0;
      musicCompressor.attack.value = 0.01;
      musicCompressor.release.value = 0.18;

      // Dry path balanced inversely with reverb wetness
      musicDryGain = audioCtx.createGain();
      musicDryGain.gain.value = 0.96 - settings.musicReverb * 0.4;

      // Lush stereo hall reverb bus (ConvolverNode)
      musicReverb = audioCtx.createConvolver();
      musicReverb.buffer = createReverbImpulse(audioCtx, 3.2, 2.5);
      musicReverbWet = audioCtx.createGain();
      musicReverbWet.gain.value = 0.02 + settings.musicReverb * 0.74;

      // Warm filtered feedback delay/echo bus that blooms into the reverb tail
      musicDelay = audioCtx.createDelay(1.0);
      musicDelay.delayTime.value = Math.min(
        0.75,
        (bgMusicMode === 'battle' ? 0.21 : 0.31) / settings.musicSpeed
      );
      musicDelayFilter = audioCtx.createBiquadFilter();
      musicDelayFilter.type = 'lowpass';
      musicDelayFilter.frequency.value = 2800 - settings.musicWarmth * 1500;
      musicDelayFb = audioCtx.createGain();
      musicDelayFb.gain.value = 0.08 + settings.musicReverb * 0.36;
      musicDelayWet = audioCtx.createGain();
      musicDelayWet.gain.value = 0.04 + settings.musicReverb * 0.34;

      musicGain.connect(musicSubGuard);
      musicSubGuard.connect(musicBassBoost);
      musicBassBoost.connect(musicToneFilter);
      musicToneFilter.connect(musicDryGain);
      musicDryGain.connect(musicCompressor);

      musicToneFilter.connect(musicReverb);
      musicReverb.connect(musicReverbWet);
      musicReverbWet.connect(musicCompressor);

      musicToneFilter.connect(musicDelay);
      musicDelay.connect(musicDelayFilter);
      musicDelayFilter.connect(musicDelayFb);
      musicDelayFb.connect(musicDelay);
      musicDelayFilter.connect(musicDelayWet);
      musicDelayWet.connect(musicCompressor);
      // Feed echo softly into reverb for dreamy melting tails
      musicDelayWet.connect(musicReverb);

      musicCompressor.connect(audioCtx.destination);

      // Dedicated SFX bus with soft limiter so intense multi-layer impacts stay crisp
      sfxGain = audioCtx.createGain();
      sfxGain.gain.value = settings.sfxEnabled ? settings.sfxVolume * 0.96 : 0;
      sfxCompressor = audioCtx.createDynamicsCompressor();
      sfxCompressor.threshold.value = -10;
      sfxCompressor.knee.value = 12;
      sfxCompressor.ratio.value = 5.0;
      sfxCompressor.attack.value = 0.003;
      sfxCompressor.release.value = 0.09;
      sfxGain.connect(sfxCompressor);
      sfxCompressor.connect(audioCtx.destination);

      // Longer 0.55s noise buffer for silky wind whooshes, slaps, bursts & explosions
      const len = Math.floor(audioCtx.sampleRate * 0.55);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      noiseBuffer = buf;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function ensureCustomAudioEl(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!customAudioEl) {
    customAudioEl = new Audio();
    customAudioEl.loop = true;
    customAudioEl.preload = 'auto';
    customAudioEl.crossOrigin = 'anonymous';
    customAudioEl.volume = customMediaConnected ? 1.0 : clamp01(settings.musicVolume * 0.82);
  }
  return customAudioEl;
}

function connectCustomAudioToBus(el: HTMLAudioElement): void {
  if (customMediaConnected && customMediaSource) {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    el.volume = 1.0;
    return;
  }
  const ctx = getCtx();
  if (!ctx || !musicGain) return;
  try {
    if (!customMediaSource) {
      customMediaSource = ctx.createMediaElementSource(el);
      customMediaSource.connect(musicGain);
    }
    customMediaConnected = true;
    el.volume = 1.0;
    syncGains();
  } catch {
    customMediaConnected = false;
    el.volume = clamp01(settings.musicVolume * 0.82);
  }
}

function applyCustomPlaybackStyle(el: HTMLAudioElement): void {
  el.volume = customMediaConnected ? 1.0 : clamp01(settings.musicVolume * 0.82);
  const rate = clampSpeed(settings.musicSpeed);
  try {
    // Allow natural vinyl/tape pitch shift whenever speed differs noticeably from 1.0x
    const keepPitch = Math.abs(rate - 1) < 0.025;
    (el as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = keepPitch;
    el.playbackRate = rate;
  } catch {
    // ignore unsupported browsers
  }
}

function syncGains(): void {
  const rev = clamp01(settings.musicReverb);
  const bass = clamp01(settings.musicBass);
  const warmth = clamp01(settings.musicWarmth);
  const speed = clampSpeed(settings.musicSpeed);
  const isBattle = bgMusicMode === 'battle';
  if (audioCtx && musicGain) {
    const target = settings.musicEnabled && !bgMusicHeld ? settings.musicVolume * (0.94 + rev * 0.08) : 0;
    musicGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.03);
  }
  if (audioCtx && musicBassBoost) {
    const targetDb = bass * (isBattle ? 10.2 : 9.4);
    musicBassBoost.gain.setTargetAtTime(targetDb, audioCtx.currentTime, 0.06);
  }
  if (audioCtx && musicToneFilter) {
    const targetHz = getToneCutoffHz(warmth, isBattle);
    musicToneFilter.frequency.setTargetAtTime(targetHz, audioCtx.currentTime, 0.06);
  }
  if (audioCtx && musicDryGain) {
    musicDryGain.gain.setTargetAtTime(0.96 - rev * (isBattle ? 0.34 : 0.42), audioCtx.currentTime, 0.07);
  }
  if (audioCtx && musicReverbWet) {
    musicReverbWet.gain.setTargetAtTime(0.02 + rev * (isBattle ? 0.66 : 0.78), audioCtx.currentTime, 0.08);
  }
  if (audioCtx && musicDelay) {
    const targetDelay = Math.min(0.75, (isBattle ? 0.21 : 0.31) / speed);
    musicDelay.delayTime.setTargetAtTime(targetDelay, audioCtx.currentTime, 0.08);
  }
  if (audioCtx && musicDelayFilter) {
    musicDelayFilter.frequency.setTargetAtTime(2800 - warmth * 1500, audioCtx.currentTime, 0.07);
  }
  if (audioCtx && musicDelayFb) {
    musicDelayFb.gain.setTargetAtTime(0.08 + rev * 0.36, audioCtx.currentTime, 0.07);
  }
  if (audioCtx && musicDelayWet) {
    musicDelayWet.gain.setTargetAtTime(0.04 + rev * (isBattle ? 0.28 : 0.36), audioCtx.currentTime, 0.07);
  }
  if (audioCtx && sfxGain) {
    const target = settings.sfxEnabled ? settings.sfxVolume * 0.96 : 0;
    sfxGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.015);
  }
  if (customAudioEl) {
    applyCustomPlaybackStyle(customAudioEl);
  }
}

export function resumeAudioIfNeeded(): void {
  audioUnlocked = true;
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  if (pendingCustomPlay && customAudioEl && settings.musicEnabled && !bgMusicHeld && customTrackUrls[bgMusicMode]) {
    connectCustomAudioToBus(customAudioEl);
    applyCustomPlaybackStyle(customAudioEl);
    customAudioEl
      .play()
      .then(() => {
        pendingCustomPlay = false;
      })
      .catch(() => {});
  }
  if (pendingBgStart && settings.musicEnabled && !bgMusicHeld) {
    pendingBgStart = false;
    startActiveBgPlayback(false);
  }
}

function playBusTone(
  dest: AudioNode | null,
  freq: number,
  durationSec = 0.09,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  slideToFreq?: number,
  attackSec = 0.006,
  delaySec = 0
): void {
  const ctx = audioCtx;
  if (!ctx || !dest) return;
  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(volume, now + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + durationSec + 0.016);
  } catch {
    // Ignore audio context errors when autoplay blocked
  }
}

function playSfxNoise(
  filterType: BiquadFilterType,
  startHz: number,
  endHz: number,
  Q: number,
  durationSec: number,
  volume: number,
  delaySec = 0,
  attackSec = 0.004
): void {
  if (!settings.sfxEnabled || settings.sfxVolume <= 0.001) return;
  const ctx = getCtx();
  if (!ctx || !sfxGain || !noiseBuffer) return;
  try {
    const now = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = Q;
    filter.frequency.setValueAtTime(Math.max(40, startHz), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + durationSec);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(volume, now + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    src.start(now);
    src.stop(now + durationSec + 0.02);
  } catch {
    // ignore
  }
}

function playSfxTone(
  freq: number,
  durationSec = 0.09,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  slideToFreq?: number,
  attackSec = 0.005,
  delaySec = 0
): void {
  if (!settings.sfxEnabled || settings.sfxVolume <= 0.001) return;
  const ctx = getCtx();
  if (!ctx || !sfxGain) return;
  playBusTone(sfxGain, freq, durationSec, type, volume, slideToFreq, attackSec, delaySec);
}

export function playTone(
  freq: number,
  durationSec = 0.09,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  slideToFreq?: number,
  attackSec = 0.006
): void {
  playSfxTone(freq, durationSec, type, volume, slideToFreq, attackSec, 0);
}

function playFilteredLead(
  freq: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'triangle',
  cutoffMult = 3.8,
  attackSec = 0.009,
  detuneCents = 0,
  startOffsetSec = 0,
  Q = 1.9
): void {
  const ctx = audioCtx;
  if (!ctx || !musicGain) return;
  try {
    const now = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (detuneCents !== 0) osc.detune.setValueAtTime(detuneCents, now);

    filter.type = 'lowpass';
    filter.Q.value = Q;
    filter.frequency.setValueAtTime(Math.min(9200, freq * cutoffMult), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.32), now + durationSec);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(volume, now + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(musicGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.025);
  } catch {
    // ignore
  }
}

function playDetunedSynth(
  freq: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'sawtooth',
  cutoffMult = 4.2,
  spreadCents = 9
): void {
  playFilteredLead(freq, durationSec, volume * 0.56, type, cutoffMult, 0.007, -spreadCents, 0, 1.8);
  playFilteredLead(freq, durationSec, volume * 0.56, type, cutoffMult, 0.007, spreadCents, 0, 1.8);
}

function playMarimba(freq: number, durationSec: number, volume: number): void {
  playBusTone(musicGain, freq, durationSec, 'triangle', volume, undefined, 0.003);
  playBusTone(musicGain, freq * 4, durationSec * 0.24, 'sine', volume * 0.24, undefined, 0.002);
  playBusTone(musicGain, freq * 2, durationSec * 0.45, 'sine', volume * 0.28, undefined, 0.003);
}

function playKick(volume = 0.2, startHz = 170): void {
  const ctx = audioCtx;
  if (!ctx || !musicGain) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.13);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.165);
    osc.connect(gain);
    gain.connect(musicGain);
    osc.start(now);
    osc.stop(now + 0.18);
    // Subtle beater click
    playBusTone(musicGain, 980, 0.018, 'triangle', volume * 0.18, 260, 0.001);
  } catch {
    // ignore
  }
}

function playPercNoise(highpassHz: number, durationSec: number, volume: number, Q = 0.8): void {
  const ctx = audioCtx;
  if (!ctx || !musicGain || !noiseBuffer) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.Q.value = Q;
    filter.frequency.setValueAtTime(highpassHz, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(musicGain);
    src.start(now);
    src.stop(now + durationSec + 0.016);
  } catch {
    // ignore
  }
}

function playWoodblock(freq: number, volume = 0.056): void {
  playBusTone(musicGain, freq, 0.062, 'sine', volume, freq * 0.78, 0.002);
  playBusTone(musicGain, freq * 1.48, 0.032, 'triangle', volume * 0.35, freq * 1.15, 0.002);
}

// 96-step warm school-notebook marimba, Rhodes electric piano & groove bass lobby theme (A: Hook, B: Sunlit Lift, C: Cozy Jazz Bridge)
const LOBBY_LEAD: (number | null)[] = [
  // Section A — bouncy catchy hook (C - Am7 - Fmaj7 - G9)
  523.25, null, 659.25, 783.99, 659.25, null, 587.33, 659.25,
  523.25, null, 440.0, 523.25, 587.33, 659.25, 587.33, null,
  523.25, null, 659.25, 783.99, 880.0, null, 783.99, 659.25,
  698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, null,
  // Section B — brighter sunlit melody
  783.99, null, 880.0, 1046.5, 880.0, null, 783.99, 659.25,
  698.46, null, 783.99, 880.0, 659.25, 587.33, 523.25, null,
  587.33, 659.25, 698.46, 880.0, 783.99, null, 659.25, 587.33,
  659.25, null, 587.33, 523.25, 587.33, 659.25, 783.99, null,
  // Section C — playful kalimba/marimba bridge (Dm7 - Em7 - Fmaj7 - G13)
  698.46, null, 880.0, 698.46, 659.25, null, 523.25, 587.33,
  659.25, null, 783.99, 987.77, 880.0, 783.99, 659.25, null,
  880.0, null, 1046.5, 880.0, 783.99, null, 698.46, 659.25,
  587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 523.25, null,
];

const LOBBY_COUNTER: (number | null)[] = [
  329.63, null, 392.0, null, 329.63, null, 349.23, null,
  261.63, null, 329.63, null, 349.23, null, 392.0, null,
  329.63, null, 392.0, null, 440.0, null, 392.0, null,
  349.23, null, 293.66, null, 293.66, null, 246.94, 293.66,
  523.25, null, 440.0, null, 523.25, null, 493.88, null,
  440.0, null, 392.0, null, 329.63, null, 392.0, null,
  349.23, null, 440.0, null, 392.0, null, 329.63, null,
  392.0, null, 293.66, null, 261.63, null, 329.63, null,
  349.23, null, 440.0, null, 392.0, null, 329.63, null,
  329.63, null, 392.0, null, 493.88, null, 392.0, null,
  349.23, null, 440.0, null, 523.25, null, 440.0, null,
  392.0, null, 349.23, null, 329.63, null, 293.66, 392.0,
];

const LOBBY_BASS = [
  130.81, 196.0, 130.81, 196.0, 146.83, 196.0, 130.81, 196.0,
  110.0, 164.81, 110.0, 164.81, 146.83, 174.61, 196.0, 146.83,
  174.61, 130.81, 174.61, 220.0, 130.81, 196.0, 110.0, 164.81,
  146.83, 174.61, 196.0, 146.83, 196.0, 174.61, 146.83, 123.47,
  130.81, 196.0, 164.81, 196.0, 110.0, 164.81, 130.81, 164.81,
  174.61, 220.0, 174.61, 220.0, 130.81, 196.0, 164.81, 130.81,
  146.83, 174.61, 220.0, 174.61, 196.0, 246.94, 196.0, 146.83,
  130.81, 196.0, 196.0, 146.83, 130.81, 164.81, 196.0, 130.81,
  146.83, 220.0, 174.61, 220.0, 164.81, 196.0, 246.94, 196.0,
  164.81, 246.94, 196.0, 246.94, 130.81, 196.0, 164.81, 130.81,
  174.61, 220.0, 261.63, 220.0, 174.61, 220.0, 196.0, 174.61,
  196.0, 246.94, 293.66, 246.94, 196.0, 174.61, 146.83, 123.47,
];

const LOBBY_CHORDS: Record<number, number[]> = {
  0: [261.63, 329.63, 392.0, 493.88],
  8: [220.0, 261.63, 329.63, 392.0],
  16: [174.61, 220.0, 261.63, 329.63],
  24: [196.0, 246.94, 293.66, 392.0],
  32: [261.63, 329.63, 392.0, 440.0],
  40: [174.61, 220.0, 261.63, 329.63],
  48: [146.83, 220.0, 261.63, 349.23],
  56: [196.0, 246.94, 293.66, 349.23],
  64: [146.83, 220.0, 261.63, 349.23],
  72: [164.81, 246.94, 293.66, 392.0],
  80: [174.61, 220.0, 261.63, 329.63],
  88: [196.0, 246.94, 329.63, 349.23],
};

// 96-step high-energy arena battle theme (A: Riff, B: Heroic Chorus, C: Breakdown + Drop)
const BATTLE_LEAD: (number | null)[] = [
  // Section A — driving hook
  440.0, null, 523.25, 659.25, null, 587.33, 523.25, 493.88,
  440.0, 440.0, 523.25, 659.25, 783.99, null, 659.25, 587.33,
  349.23, null, 440.0, 523.25, null, 659.25, 587.33, 523.25,
  493.88, 587.33, 659.25, 783.99, 880.0, null, 783.99, 659.25,
  // Section B — heroic chorus
  880.0, null, 783.99, 659.25, 783.99, null, 659.25, 523.25,
  587.33, null, 659.25, 783.99, 659.25, null, 493.88, 587.33,
  698.46, null, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99,
  659.25, 783.99, 880.0, 1046.5, 987.77, null, 783.99, 659.25,
  // Section C — intense arcade solo / build-up
  1046.5, null, 880.0, 1046.5, 1174.66, null, 1046.5, 880.0,
  783.99, 880.0, 987.77, null, 783.99, null, 659.25, 587.33,
  698.46, null, 880.0, 1046.5, 880.0, 783.99, 659.25, 523.25,
  659.25, 783.99, 830.61, 987.77, 1046.5, 987.77, 880.0, 659.25,
];

const BATTLE_ARP: number[] = [
  440.0, 523.25, 659.25, 523.25, 440.0, 523.25, 659.25, 783.99,
  392.0, 493.88, 587.33, 493.88, 392.0, 493.88, 587.33, 659.25,
  349.23, 440.0, 523.25, 440.0, 349.23, 440.0, 523.25, 659.25,
  329.63, 415.3, 493.88, 659.25, 493.88, 415.3, 329.63, 493.88,
];

const BATTLE_BASS: number[] = [
  110.0, 220.0, 110.0, 220.0, 110.0, 220.0, 130.81, 146.83,
  98.0, 196.0, 98.0, 196.0, 146.83, 130.81, 110.0, 98.0,
  87.31, 174.61, 87.31, 174.61, 130.81, 174.61, 110.0, 98.0,
  82.41, 164.81, 123.47, 164.81, 164.81, 146.83, 123.47, 98.0,
  110.0, 220.0, 130.81, 261.63, 110.0, 220.0, 164.81, 146.83,
  98.0, 196.0, 123.47, 246.94, 98.0, 196.0, 146.83, 123.47,
  87.31, 174.61, 110.0, 220.0, 130.81, 261.63, 146.83, 130.81,
  82.41, 164.81, 103.83, 207.65, 123.47, 246.94, 164.81, 123.47,
  110.0, 110.0, 220.0, 110.0, 130.81, 261.63, 164.81, 146.83,
  98.0, 98.0, 196.0, 98.0, 123.47, 246.94, 146.83, 123.47,
  87.31, 87.31, 174.61, 130.81, 174.61, 220.0, 174.61, 130.81,
  82.41, 123.47, 164.81, 207.65, 164.81, 123.47, 103.83, 82.41,
];

const BATTLE_CHORDS: Record<number, number[]> = {
  0: [220.0, 261.63, 329.63],
  8: [196.0, 246.94, 293.66],
  16: [174.61, 220.0, 261.63],
  24: [164.81, 207.65, 246.94],
  32: [220.0, 261.63, 329.63, 440.0],
  40: [196.0, 246.94, 293.66, 392.0],
  48: [174.61, 220.0, 261.63, 349.23],
  56: [164.81, 207.65, 329.63, 415.3],
  64: [220.0, 329.63, 440.0],
  72: [196.0, 293.66, 392.0],
  80: [174.61, 261.63, 349.23],
  88: [164.81, 246.94, 329.63, 415.3],
};

function tickBgMusic(): void {
  if (!settings.musicEnabled || bgMusicHeld || settings.musicVolume <= 0.001) return;
  if (customTrackUrls[bgMusicMode]) return;
  const ctx = audioCtx;
  if (!ctx || ctx.state !== 'running' || !musicGain) return;

  const isBattle = bgMusicMode === 'battle';
  const idx = bgStep % 96;
  const p = clampSpeed(settings.musicSpeed);
  const d = (1 / p) * (1 + clamp01(settings.musicReverb) * 0.22);

  if (isBattle) {
    const lead = BATTLE_LEAD[idx];
    const arp = BATTLE_ARP[idx % 32];
    const bass = BATTLE_BASS[idx];
    const chord = BATTLE_CHORDS[idx];
    const isChorus = idx >= 32 && idx < 64;
    const isSolo = idx >= 64;

    if (lead) {
      playDetunedSynth(
        lead * p,
        (isSolo ? 0.14 : isChorus ? 0.2 : 0.16) * d,
        isSolo ? 0.105 : isChorus ? 0.102 : 0.086,
        isSolo ? 'sawtooth' : idx % 4 === 0 ? 'sawtooth' : 'square',
        isSolo ? 5.6 : isChorus ? 4.8 : 3.8,
        isSolo ? 13 : isChorus ? 11 : 7
      );
      if ((isChorus || isSolo) && idx % 4 === 0) {
        playFilteredLead(lead * p * 0.5, 0.22 * d, 0.062, 'sawtooth', 3.0, 0.008, 4);
        playBusTone(musicGain, lead * p * 1.498, 0.12 * d, 'triangle', 0.028, undefined, 0.008);
      }
    }
    if (arp && (isChorus || isSolo || idx % 2 === 1)) {
      playFilteredLead(arp * p * 2, 0.095 * d, isSolo ? 0.036 : isChorus ? 0.032 : 0.022, 'triangle', 4.6, 0.004);
    }
    if (bass) {
      playFilteredLead(bass * p, 0.14 * d, 0.126, 'sawtooth', isChorus || isSolo ? 3.5 : 2.8, 0.006, 0, 0, 2.4);
      playBusTone(musicGain, bass * p * 0.5, 0.16 * d, 'sine', 0.098, undefined, 0.006);
    }
    if (chord) {
      for (const note of chord) {
        playFilteredLead(note * p, 0.52 * d, isChorus ? 0.032 : 0.026, 'sawtooth', 2.6, 0.018);
      }
    } else if ((isChorus || isSolo) && idx % 8 === 3) {
      const prevChord = BATTLE_CHORDS[Math.floor(idx / 8) * 8];
      if (prevChord) {
        for (const note of prevChord) {
          playBusTone(musicGain, note * p * 2, 0.11 * d, 'triangle', 0.016, undefined, 0.006);
        }
      }
    }

    // Punchy arcade drum kit softened & deepened for slowed+reverb groove
    const isFill = idx >= 92 || idx === 62 || idx === 63 || idx === 30 || idx === 31;
    if (isFill) {
      playPercNoise((1250 + (idx % 4) * 440) * p, 0.085 * d, 0.098);
      playBusTone(musicGain, (285 - (idx % 4) * 40) * p, 0.095 * d, 'triangle', 0.084, 92 * p, 0.003);
      if (idx % 2 === 0) playKick(0.24, 176 * p);
    } else {
      if (idx % 4 === 0 || ((isChorus || isSolo) && idx % 16 === 10) || idx % 32 === 22) {
        playKick(isSolo ? 0.235 : 0.22, 168 * p);
      }
      if (idx % 4 === 2) {
        playPercNoise(1650 * p, 0.1 * d, 0.092);
        playBusTone(musicGain, 210 * p, 0.078 * d, 'triangle', 0.076, 98 * p, 0.003);
      } else if (idx % 2 === 1) {
        playPercNoise(
          (idx % 8 === 7 ? 3800 : 6200) * p,
          (idx % 8 === 7 ? 0.07 : 0.032) * d,
          idx % 8 === 7 ? 0.044 : 0.032
        );
      }
      if (isSolo && idx % 16 === 0) {
        playPercNoise(2900 * p, 0.24 * d, 0.046);
      }
    }
  } else {
    const lead = LOBBY_LEAD[idx];
    const counter = LOBBY_COUNTER[idx];
    const bass = LOBBY_BASS[idx];
    const chord = LOBBY_CHORDS[idx];
    const isLift = idx >= 32 && idx < 64;
    const isBridge = idx >= 64;

    if (lead) {
      playMarimba(lead * p, (isBridge ? 0.3 : 0.27) * d, isLift ? 0.094 : isBridge ? 0.088 : 0.08);
      if ((isLift || isBridge) && idx % 4 === 0) {
        playBusTone(musicGain, lead * p * 2, 0.21 * d, 'sine', 0.03, undefined, 0.009);
      }
    }
    if (counter) {
      playFilteredLead(counter * p, 0.26 * d, isBridge ? 0.05 : isLift ? 0.046 : 0.038, 'triangle', 2.9, 0.012);
    }
    if (bass && (idx % 2 === 0 || (isBridge && idx % 4 === 3))) {
      playFilteredLead(bass * p, 0.27 * d, 0.108, 'triangle', 2.9, 0.01);
      playBusTone(musicGain, bass * p * 0.5, 0.25 * d, 'sine', 0.062, undefined, 0.012);
    }
    if (chord) {
      for (const note of chord) {
        // Dreamy Rhodes-like layered sine + soft harmonic bloom melting into hall reverb
        playFilteredLead(note * p, 1.05 * d, 0.032, 'sine', 3.2, 0.034);
        playBusTone(musicGain, note * p * 2, 0.32 * d, 'sine', 0.01, undefined, 0.016);
      }
    } else if (idx % 8 === 4 || (isBridge && idx % 8 === 6)) {
      const barChord = LOBBY_CHORDS[Math.floor(idx / 8) * 8];
      if (barChord) {
        for (const note of barChord) {
          playBusTone(musicGain, note * p, 0.18 * d, 'triangle', 0.019, undefined, 0.01);
        }
      }
    }

    // Soft, cozy slowed-reverb school-notebook groove
    if (idx % 4 === 0 || (isLift && idx % 16 === 10) || (isBridge && idx % 16 === 6)) playKick(0.155, 138 * p);
    if (idx % 4 === 2) playWoodblock((idx % 8 === 2 ? 790 : 980) * p, 0.056);
    if (idx % 2 === 1) playPercNoise(4400 * p, 0.032 * d, idx % 4 === 3 ? 0.028 : 0.018);
    if (idx % 16 === 14) playPercNoise(2400 * p, 0.08 * d, 0.04);
    if (idx === 31 || idx === 63 || idx === 95) {
      playWoodblock(1180 * p, 0.046);
      playWoodblock(940 * p, 0.038);
    }
  }

  bgStep = (bgStep + 1) % 96;
}

function stopCustomPlayback(resetTime = false): void {
  pendingCustomPlay = false;
  if (customAudioEl) {
    try {
      customAudioEl.pause();
      if (resetTime) customAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
  }
}

function stopSynthLoop(): void {
  if (bgTimer) {
    clearInterval(bgTimer);
    bgTimer = null;
  }
}

function startActiveBgPlayback(forceRestart = false): void {
  if (!settings.musicEnabled || bgMusicHeld) {
    pendingBgStart = false;
    stopSynthLoop();
    stopCustomPlayback(forceRestart);
    return;
  }
  if (!isUserActive()) {
    pendingBgStart = true;
    return;
  }
  pendingBgStart = false;

  const customUrl = customTrackUrls[bgMusicMode];
  if (customUrl) {
    stopSynthLoop();
    const el = ensureCustomAudioEl();
    if (!el) return;
    connectCustomAudioToBus(el);
    syncGains();
    applyCustomPlaybackStyle(el);
    if (activeCustomUrl !== customUrl || activeCustomSlot !== bgMusicMode) {
      activeCustomUrl = customUrl;
      activeCustomSlot = bgMusicMode;
      el.src = customUrl;
      el.currentTime = 0;
    } else if (forceRestart) {
      el.currentTime = 0;
    }
    el.play()
      .then(() => {
        pendingCustomPlay = false;
      })
      .catch(() => {
        pendingCustomPlay = true;
      });
    return;
  }

  stopCustomPlayback(forceRestart);
  if (forceRestart) {
    bgStep = 0;
  }
  if (bgTimer && !forceRestart) return;
  stopSynthLoop();
  getCtx();
  syncGains();
  const baseMs = bgMusicMode === 'battle' ? 128 : 192;
  const intervalMs = Math.round(baseMs / clampSpeed(settings.musicSpeed));
  bgTimer = setInterval(tickBgMusic, intervalMs);
}

export function startBgMusic(mode: 'lobby' | 'battle' = bgMusicMode): void {
  bgMusicMode = mode;
  bgMusicHeld = false;
  audioUnlocked = true;
  pendingBgStart = false;
  startActiveBgPlayback(true);
}

export function setBgMusicMode(mode: 'lobby' | 'battle', forceRestart = false): void {
  const modeChanged = bgMusicMode !== mode;
  const wasHeld = bgMusicHeld;
  bgMusicMode = mode;
  bgMusicHeld = false;
  if (modeChanged || wasHeld || forceRestart) {
    bgStep = 0;
    startActiveBgPlayback(modeChanged || forceRestart || wasHeld);
  }
}

export function pauseBgMusic(resetPosition = true): void {
  bgMusicHeld = true;
  pendingBgStart = false;
  stopSynthLoop();
  stopCustomPlayback(resetPosition);
  if (resetPosition) bgStep = 0;
  syncGains();
}

export function stopBgMusic(): void {
  pauseBgMusic(true);
}

export function setAudioSettings(next: Partial<AudioSettings>): void {
  const prevEnabled = settings.musicEnabled;
  const prevSpeed = settings.musicSpeed;
  const nextSlowed = next.slowedReverb ?? settings.slowedReverb;
  const nextBassBool = next.bassBoost ?? settings.bassBoost;
  settings = {
    musicEnabled: next.musicEnabled ?? settings.musicEnabled,
    sfxEnabled: next.sfxEnabled ?? settings.sfxEnabled,
    musicVolume: next.musicVolume !== undefined ? clamp01(next.musicVolume) : settings.musicVolume,
    sfxVolume: next.sfxVolume !== undefined ? clamp01(next.sfxVolume) : settings.sfxVolume,
    slowedReverb: nextSlowed,
    bassBoost: nextBassBool,
    musicSpeed:
      next.musicSpeed !== undefined
        ? clampSpeed(next.musicSpeed)
        : next.slowedReverb !== undefined
          ? next.slowedReverb ? DEFAULT_SPEED : 1.0
          : settings.musicSpeed,
    musicReverb:
      next.musicReverb !== undefined
        ? clamp01(next.musicReverb)
        : next.slowedReverb !== undefined
          ? next.slowedReverb ? DEFAULT_REVERB : 0.12
          : settings.musicReverb,
    musicBass:
      next.musicBass !== undefined
        ? clamp01(next.musicBass)
        : next.bassBoost !== undefined
          ? next.bassBoost ? DEFAULT_BASS : 0
          : settings.musicBass,
    musicWarmth:
      next.musicWarmth !== undefined
        ? clamp01(next.musicWarmth)
        : next.slowedReverb !== undefined
          ? next.slowedReverb ? DEFAULT_WARMTH : 0.1
          : settings.musicWarmth,
  };
  syncGains();

  const speedChanged = Math.abs(prevSpeed - settings.musicSpeed) > 0.005;
  if (!settings.musicEnabled) {
    pendingBgStart = false;
    stopSynthLoop();
    stopCustomPlayback(false);
  } else if (
    isUserActive() &&
    !bgMusicHeld &&
    (!prevEnabled ||
      speedChanged ||
      (!bgTimer && !customTrackUrls[bgMusicMode]) ||
      (customTrackUrls[bgMusicMode] && customAudioEl?.paused))
  ) {
    if (speedChanged && bgTimer && !customTrackUrls[bgMusicMode]) {
      // Restart interval immediately at the new tempo without losing song position
      stopSynthLoop();
      const baseMs = bgMusicMode === 'battle' ? 128 : 192;
      const intervalMs = Math.round(baseMs / clampSpeed(settings.musicSpeed));
      bgTimer = setInterval(tickBgMusic, intervalMs);
    } else {
      startActiveBgPlayback(false);
    }
  }
}

export function setCustomTrack(slot: 'lobby' | 'battle', url: string | null): void {
  const changed = customTrackUrls[slot] !== url;
  customTrackUrls[slot] = url;
  if (slot === bgMusicMode && changed) {
    if (settings.musicEnabled && !bgMusicHeld && isUserActive()) {
      startActiveBgPlayback(true);
    } else {
      stopCustomPlayback(true);
      activeCustomUrl = null;
      activeCustomSlot = null;
    }
  }
}

export function toggleBgMusic(): boolean {
  setAudioSettings({ musicEnabled: !settings.musicEnabled });
  return settings.musicEnabled;
}

export function isBgMusicEnabled(): boolean {
  return settings.musicEnabled;
}

export const soundFx = {
  // Punchy layered impact: sub thump + harmonic body + crisp slap transient
  hit: () => {
    playSfxTone(jitter(135, 0.08), 0.115, 'sine', 0.13, 46, 0.002);
    playSfxTone(jitter(240, 0.08), 0.078, 'sawtooth', 0.068, 86, 0.002);
    playSfxNoise('bandpass', jitter(1650, 0.12), 520, 1.4, 0.068, 0.09, 0, 0.002);
    playSfxTone(jitter(920, 0.1), 0.025, 'triangle', 0.045, 340, 0.001);
  },
  // Crisp kinetic launch: air puff + harmonic snap + body tail
  shoot: () => {
    playSfxTone(jitter(640, 0.06), 0.095, 'triangle', 0.068, 220, 0.003);
    playSfxTone(jitter(320, 0.06), 0.075, 'sine', 0.06, 130, 0.003);
    playSfxNoise('bandpass', jitter(2600, 0.1), 850, 1.8, 0.082, 0.065, 0, 0.003);
  },
  // Bouncy spring jump + airy lift
  jump: () => {
    playSfxTone(jitter(230, 0.05), 0.125, 'sine', 0.08, 540, 0.004);
    playSfxTone(jitter(345, 0.05), 0.09, 'triangle', 0.042, 720, 0.005, 0.014);
    playSfxNoise('highpass', 1400, 3400, 1.0, 0.07, 0.032, 0, 0.005);
  },
  // Elastic trampoline double-boing + sparkle
  bounce: () => {
    playSfxTone(185, 0.135, 'sine', 0.11, 560, 0.003);
    playSfxTone(370, 0.1, 'triangle', 0.065, 860, 0.004, 0.032);
    playSfxNoise('bandpass', 720, 2200, 1.6, 0.085, 0.048, 0, 0.004);
    playSfxTone(740, 0.14, 'sine', 0.045, 1180, 0.005, 0.065);
  },
  // Cinematic wind-slice dash: bandpass gust + sub push + crisp snap
  dash: () => {
    playSfxNoise('bandpass', 420, 3400, 1.15, 0.165, 0.125, 0, 0.006);
    playSfxNoise('highpass', 1800, 4800, 0.9, 0.11, 0.058, 0.02, 0.006);
    playSfxTone(jitter(290, 0.06), 0.13, 'sine', 0.082, 105, 0.003);
    playSfxTone(jitter(640, 0.06), 0.085, 'triangle', 0.044, 240, 0.004);
  },
  emote: () => {
    playSfxTone(587.33, 0.085, 'triangle', 0.072, 783.99, 0.004);
    playSfxTone(783.99, 0.13, 'sine', 0.072, 1046.5, 0.005, 0.068);
  },
  pickup: () => {
    playSfxTone(587.33, 0.085, 'triangle', 0.072, 783.99, 0.003);
    playSfxTone(880, 0.12, 'sine', 0.076, 1174.66, 0.004, 0.055);
    playSfxTone(1318.5, 0.14, 'sine', 0.045, 1567.98, 0.004, 0.095);
  },
  // Satisfying KO chime + bass impact
  kill: () => {
    playSfxTone(110, 0.22, 'sine', 0.14, 42, 0.002);
    playSfxNoise('bandpass', 1400, 460, 1.2, 0.11, 0.095, 0, 0.003);
    playSfxTone(523.25, 0.11, 'triangle', 0.095, 659.25, 0.003, 0.015);
    playSfxTone(659.25, 0.12, 'triangle', 0.095, 783.99, 0.003, 0.075);
    playSfxTone(1046.5, 0.26, 'sine', 0.11, 1318.5, 0.004, 0.135);
    playSfxTone(1567.98, 0.22, 'sine', 0.055, undefined, 0.005, 0.16);
  },
  ko: () => {
    playSfxTone(170, 0.24, 'sawtooth', 0.095, 58, 0.003);
    playSfxTone(92, 0.28, 'sine', 0.12, 38, 0.003);
    playSfxNoise('lowpass', 950, 220, 1.0, 0.2, 0.09, 0, 0.004);
    playSfxTone(165, 0.2, 'triangle', 0.075, 98, 0.004, 0.095);
  },
  // Dramatic energy ultimate surge
  ultimate: () => {
    playSfxNoise('bandpass', 300, 3800, 1.3, 0.28, 0.115, 0, 0.008);
    playSfxTone(220, 0.18, 'sawtooth', 0.078, 520, 0.004);
    playSfxTone(329.63, 0.2, 'square', 0.055, 659.25, 0.004, 0.035);
    playSfxTone(115, 0.28, 'sine', 0.125, 48, 0.004, 0.06);
    playSfxTone(659.25, 0.28, 'triangle', 0.092, 1046.5, 0.005, 0.09);
    playSfxTone(1318.5, 0.24, 'sine', 0.06, 1567.98, 0.005, 0.14);
  },
  chestShake: (step = 0) => {
    const base = 220 + step * 58;
    playSfxTone(base, 0.06, 'triangle', 0.088, base * 1.18, 0.002);
    playSfxTone(base * 1.5, 0.038, 'square', 0.03, base * 1.35, 0.002);
    playSfxNoise('bandpass', 1100 + step * 240, 620, 2.0, 0.042, 0.055, 0, 0.002);
  },
  chestBurst: (rarity = 'Rzadki') => {
    const isEpicPlus =
      rarity === 'Epicki' || rarity === 'Mityczny' || rarity === 'Legendarny' || rarity === 'Hiperskin';
    playSfxNoise('bandpass', 480, 4200, 1.0, 0.34, 0.12, 0, 0.004);
    playSfxTone(135, 0.26, 'sine', 0.12, 48, 0.002);
    playSfxTone(320, 0.15, 'sawtooth', 0.072, 980, 0.003);
    playSfxTone(523.25, 0.15, 'triangle', 0.095, 659.25, 0.003, 0.075);
    playSfxTone(659.25, 0.17, 'triangle', 0.1, 783.99, 0.003, 0.15);
    playSfxTone(1046.5, 0.32, 'sine', 0.115, isEpicPlus ? 1318.5 : 1174.66, 0.004, 0.235);
    if (isEpicPlus) {
      playSfxTone(1318.5, 0.36, 'triangle', 0.095, 1567.98, 0.004, 0.32);
      playSfxTone(1567.98, 0.44, 'sine', 0.11, 2093, 0.004, 0.41);
    }
  },
  chestOpen: () => {
    playSfxNoise('bandpass', 600, 2600, 1.4, 0.14, 0.065, 0, 0.004);
    playSfxTone(440, 0.1, 'triangle', 0.08, 587.33, 0.003);
    playSfxTone(587.33, 0.13, 'triangle', 0.08, 783.99, 0.003, 0.095);
    playSfxTone(880, 0.26, 'sine', 0.09, 1046.5, 0.004, 0.205);
  },
  win: () => {
    playSfxTone(523.25, 0.13, 'triangle', 0.1, undefined, 0.003);
    playSfxTone(261.63, 0.18, 'sine', 0.08, undefined, 0.004);
    playSfxTone(659.25, 0.13, 'triangle', 0.1, undefined, 0.003, 0.095);
    playSfxTone(783.99, 0.15, 'triangle', 0.105, undefined, 0.003, 0.19);
    playSfxTone(1046.5, 0.4, 'triangle', 0.12, undefined, 0.004, 0.295);
    playSfxTone(523.25, 0.42, 'sine', 0.085, undefined, 0.004, 0.295);
    playSfxTone(659.25, 0.36, 'sine', 0.07, undefined, 0.004, 0.295);
    playSfxTone(1318.5, 0.3, 'sine', 0.09, undefined, 0.004, 0.42);
    playSfxTone(1567.98, 0.42, 'sine', 0.095, undefined, 0.004, 0.52);
  },
  countdownTick: (num: number) => {
    const freq = num === 1 ? 659.25 : num === 2 ? 523.25 : 440;
    playSfxTone(freq, 0.15, 'triangle', 0.09, freq * 1.04, 0.003);
    playSfxTone(freq * 0.5, 0.12, 'sine', 0.055, undefined, 0.004);
  },
  countdownGo: () => {
    playSfxTone(523.25, 0.11, 'triangle', 0.095, undefined, 0.003);
    playSfxTone(783.99, 0.22, 'triangle', 0.11, 1046.5, 0.003, 0.075);
    playSfxNoise('bandpass', 1200, 3200, 1.2, 0.12, 0.055, 0.06, 0.004);
  },
  crateHit: () => {
    playSfxTone(jitter(195, 0.08), 0.075, 'square', 0.055, 112, 0.002);
    playSfxTone(jitter(310, 0.07), 0.055, 'triangle', 0.048, 175, 0.002);
    playSfxNoise('bandpass', 950, 380, 1.8, 0.055, 0.085, 0, 0.002);
  },
  crateBreak: () => {
    playSfxTone(255, 0.095, 'sawtooth', 0.082, 86, 0.002);
    playSfxNoise('bandpass', 1200, 320, 1.1, 0.16, 0.125, 0, 0.002);
    playSfxTone(155, 0.13, 'square', 0.068, 62, 0.002, 0.032);
    playSfxTone(660, 0.15, 'triangle', 0.07, 990, 0.004, 0.08);
  },
  powerCube: () => {
    playSfxTone(587.33, 0.09, 'triangle', 0.082, 880, 0.003);
    playSfxTone(880, 0.1, 'triangle', 0.086, 1174.66, 0.003, 0.055);
    playSfxTone(1174.66, 0.2, 'sine', 0.092, 1567.98, 0.004, 0.115);
  },
  speedBoost: () => {
    playSfxNoise('bandpass', 520, 3600, 1.2, 0.22, 0.09, 0, 0.005);
    playSfxTone(340, 0.1, 'sine', 0.075, 680, 0.003);
    playSfxTone(520, 0.12, 'triangle', 0.072, 1040, 0.003, 0.05);
    playSfxTone(780, 0.14, 'sine', 0.062, 1320, 0.003, 0.1);
  },
  meteorWarn: () => {
    playSfxTone(640, 0.16, 'sawtooth', 0.044, 320, 0.005);
    playSfxNoise('bandpass', 1800, 720, 2.0, 0.14, 0.035, 0, 0.006);
  },
  meteorBoom: () => {
    playSfxTone(132, 0.28, 'sawtooth', 0.11, 38, 0.003);
    playSfxTone(88, 0.3, 'sine', 0.14, 32, 0.003, 0.012);
    playSfxNoise('lowpass', 1100, 180, 0.9, 0.32, 0.15, 0, 0.003);
  },
  eventStart: () => {
    playSfxTone(440, 0.11, 'triangle', 0.082, 554.37, 0.004);
    playSfxTone(554.37, 0.11, 'triangle', 0.086, 659.25, 0.004, 0.085);
    playSfxTone(880, 0.24, 'sine', 0.092, 987.77, 0.004, 0.175);
  },
  streak: (count: number) => {
    const base = 523.25 * Math.min(1.5, 1 + Math.max(0, count - 2) * 0.12);
    playSfxTone(base, 0.1, 'triangle', 0.09, base * 1.25, 0.003);
    playSfxTone(base * 1.25, 0.11, 'triangle', 0.095, base * 1.5, 0.003, 0.07);
    playSfxTone(base * 1.5, 0.22, 'sine', 0.105, base * 2, 0.004, 0.145);
  },
  goldenCrate: () => {
    playSfxNoise('highpass', 3200, 6400, 1.0, 0.14, 0.045, 0, 0.003);
    playSfxTone(587.33, 0.095, 'triangle', 0.09, 880, 0.002);
    playSfxTone(880, 0.11, 'triangle', 0.095, 1174.66, 0.002, 0.055);
    playSfxTone(1174.66, 0.13, 'sine', 0.1, 1760, 0.003, 0.11);
    playSfxTone(1567.98, 0.26, 'sine', 0.085, 2093, 0.004, 0.175);
  },
  inkBomb: () => {
    playSfxTone(170, 0.28, 'sawtooth', 0.12, 36, 0.002);
    playSfxTone(108, 0.26, 'sine', 0.14, 30, 0.002);
    playSfxNoise('lowpass', 1400, 200, 0.85, 0.28, 0.15, 0, 0.002);
    playSfxTone(310, 0.16, 'triangle', 0.075, 76, 0.002, 0.04);
  },
  portalCharge: () => {
    playSfxTone(320, 0.09, 'sine', 0.05, 560, 0.003);
  },
  portalWarp: () => {
    playSfxNoise('bandpass', 600, 4200, 1.8, 0.22, 0.075, 0, 0.004);
    playSfxTone(280, 0.13, 'sine', 0.09, 920, 0.002);
    playSfxTone(620, 0.15, 'triangle', 0.085, 1380, 0.003, 0.045);
    playSfxTone(980, 0.18, 'sine', 0.065, 440, 0.004, 0.11);
  },
  zoneCapture: () => {
    playSfxTone(523.25, 0.11, 'triangle', 0.095, 659.25, 0.003);
    playSfxTone(659.25, 0.11, 'triangle', 0.1, 783.99, 0.003, 0.08);
    playSfxTone(783.99, 0.13, 'triangle', 0.105, 1046.5, 0.003, 0.16);
    playSfxTone(1046.5, 0.3, 'sine', 0.11, 1318.5, 0.004, 0.245);
  },
  bountyClaim: () => {
    playSfxTone(659.25, 0.085, 'square', 0.062, 880, 0.002);
    playSfxTone(880, 0.1, 'triangle', 0.1, 1174.66, 0.002, 0.065);
    playSfxTone(1318.5, 0.24, 'sine', 0.105, 1567.98, 0.003, 0.135);
  },
  hyperStart: () => {
    playSfxNoise('bandpass', 380, 4400, 1.3, 0.34, 0.12, 0, 0.006);
    playSfxTone(293.66, 0.13, 'sawtooth', 0.085, 587.33, 0.002);
    playSfxTone(440, 0.14, 'triangle', 0.1, 880, 0.002, 0.065);
    playSfxTone(587.33, 0.16, 'square', 0.068, 1174.66, 0.002, 0.13);
    playSfxTone(880, 0.3, 'sine', 0.115, 1760, 0.004, 0.2);
  },
  perkPick: () => {
    playSfxTone(523.25, 0.085, 'triangle', 0.085, 783.99, 0.002);
    playSfxTone(783.99, 0.11, 'triangle', 0.09, 1046.5, 0.002, 0.055);
    playSfxTone(1046.5, 0.2, 'sine', 0.095, 1318.5, 0.003, 0.115);
  },
  bossSpawn: () => {
    playSfxNoise('lowpass', 720, 180, 0.9, 0.38, 0.12, 0, 0.01);
    playSfxTone(146.83, 0.26, 'sawtooth', 0.1, 73.42, 0.003);
    playSfxTone(110, 0.28, 'square', 0.085, 65.41, 0.003, 0.14);
    playSfxTone(185, 0.36, 'sawtooth', 0.09, 92.5, 0.004, 0.29);
  },
  bossDefeat: () => {
    playSfxNoise('bandpass', 1400, 320, 1.0, 0.24, 0.11, 0, 0.003);
    playSfxTone(392, 0.12, 'triangle', 0.1, 523.25, 0.002);
    playSfxTone(523.25, 0.13, 'triangle', 0.105, 659.25, 0.002, 0.09);
    playSfxTone(659.25, 0.15, 'triangle', 0.105, 783.99, 0.002, 0.18);
    playSfxTone(1046.5, 0.36, 'sine', 0.115, 1567.98, 0.004, 0.28);
  },
  ricochet: () => {
    playSfxTone(jitter(620, 0.08), 0.075, 'triangle', 0.062, 1240, 0.002);
    playSfxTone(jitter(1240, 0.08), 0.045, 'sine', 0.036, 1780, 0.002, 0.015);
  },
  mysteryCrate: () => {
    playSfxNoise('highpass', 2800, 5600, 1.0, 0.1, 0.036, 0, 0.003);
    playSfxTone(587.33, 0.085, 'sine', 0.085, 880, 0.002);
    playSfxTone(739.99, 0.095, 'triangle', 0.09, 1108.73, 0.002, 0.055);
    playSfxTone(987.77, 0.2, 'sine', 0.095, 1479.98, 0.003, 0.115);
  },
};

export type AttackSfxSlot = 'basic' | 'special' | 'ultimate';

/**
 * Unique procedural sound signature for every single (fighterId, slot) combination —
 * 15 fighters × 3 attack slots = 45 distinct attack sounds.
 */
export function playAttackSfx(fighterId: string, slot: AttackSfxSlot): void {
  const isSpec = slot === 'special';
  const isUlt = slot === 'ultimate';

  switch (fighterId) {
    case 'woren': {
      // Wooden pencil scratch, heavy graphite slam & sharpener meteor
      if (isUlt) {
        playSfxTone(140, 0.28, 'sawtooth', 0.11, 52, 0.004);
        playSfxTone(420, 0.22, 'triangle', 0.095, 110, 0.003, 0.04);
        playSfxNoise('lowpass', 2200, 260, 1.0, 0.28, 0.13, 0, 0.005);
        playSfxTone(880, 0.14, 'sine', 0.07, 1320, 0.004, 0.12);
      } else if (isSpec) {
        playSfxTone(320, 0.16, 'triangle', 0.095, 92, 0.003);
        playSfxNoise('bandpass', 2800, 720, 2.2, 0.12, 0.09, 0, 0.002);
        playSfxTone(580, 0.09, 'sawtooth', 0.055, 210, 0.003, 0.04);
      } else {
        playSfxTone(jitter(540, 0.06), 0.085, 'triangle', 0.08, 195, 0.002);
        playSfxNoise('bandpass', 3200, 1200, 2.8, 0.065, 0.06, 0, 0.002);
      }
      break;
    }
    case 'murphy-o': {
      // Juicy mandarin pop + sleek ballpoint click
      if (isUlt) {
        playSfxTone(220, 0.24, 'sine', 0.12, 680, 0.003);
        playSfxTone(680, 0.22, 'triangle', 0.09, 1320, 0.003, 0.05);
        playSfxNoise('bandpass', 1800, 4200, 1.1, 0.24, 0.1, 0, 0.004);
        playSfxTone(110, 0.24, 'sine', 0.11, 48, 0.003, 0.08);
      } else if (isSpec) {
        playSfxTone(780, 0.05, 'square', 0.055, 1120, 0.001);
        playSfxTone(620, 0.11, 'sine', 0.09, 260, 0.003, 0.035);
        playSfxNoise('bandpass', 2400, 900, 1.6, 0.1, 0.08, 0.03, 0.002);
      } else {
        playSfxTone(jitter(890, 0.07), 0.032, 'square', 0.048, 1350, 0.001);
        playSfxTone(jitter(410, 0.06), 0.075, 'sine', 0.075, 220, 0.002, 0.015);
      }
      break;
    }
    case 'murphy-jr': {
      // High-energy mini-pen flick & bouncy pomelo pop
      if (isUlt) {
        playSfxTone(520, 0.09, 'sine', 0.09, 1040, 0.002);
        playSfxTone(660, 0.11, 'triangle', 0.09, 1320, 0.002, 0.055);
        playSfxTone(880, 0.14, 'square', 0.06, 1760, 0.002, 0.11);
        playSfxNoise('highpass', 2600, 6200, 1.4, 0.18, 0.075, 0.02, 0.003);
      } else if (isSpec) {
        playSfxTone(720, 0.08, 'triangle', 0.08, 1180, 0.002);
        playSfxTone(960, 0.085, 'sine', 0.075, 420, 0.002, 0.045);
        playSfxNoise('bandpass', 3800, 1500, 2.2, 0.07, 0.055, 0, 0.002);
      } else {
        playSfxTone(jitter(1080, 0.08), 0.045, 'triangle', 0.07, 1620, 0.001);
        playSfxTone(jitter(640, 0.07), 0.055, 'sine', 0.055, 380, 0.002, 0.018);
      }
      break;
    }
    case 'carlos': {
      // Wet elastic glue squirt & pressurized foam pop
      if (isUlt) {
        playSfxNoise('bandpass', 420, 1800, 2.2, 0.28, 0.12, 0, 0.006);
        playSfxTone(150, 0.22, 'sawtooth', 0.095, 420, 0.004);
        playSfxTone(320, 0.2, 'sine', 0.11, 78, 0.004, 0.08);
        playSfxTone(640, 0.09, 'sine', 0.06, 220, 0.003, 0.16);
      } else if (isSpec) {
        playSfxTone(210, 0.15, 'sine', 0.095, 580, 0.005);
        playSfxNoise('bandpass', 620, 2200, 3.0, 0.13, 0.09, 0, 0.004);
        playSfxTone(520, 0.07, 'triangle', 0.055, 190, 0.002, 0.08);
      } else {
        playSfxTone(jitter(260, 0.08), 0.1, 'sine', 0.085, 510, 0.004);
        playSfxNoise('bandpass', 900, 2100, 3.4, 0.07, 0.06, 0, 0.003);
      }
      break;
    }
    case 'claytom': {
      // Elastic rubbery clay twang, heavy splat & jelly wobble slam
      if (isUlt) {
        playSfxTone(95, 0.3, 'sine', 0.14, 240, 0.005);
        playSfxTone(180, 0.26, 'triangle', 0.09, 55, 0.004, 0.07);
        playSfxNoise('lowpass', 950, 220, 1.4, 0.24, 0.11, 0.02, 0.004);
        playSfxTone(260, 0.14, 'sine', 0.065, 140, 0.003, 0.16);
      } else if (isSpec) {
        playSfxTone(170, 0.18, 'triangle', 0.1, 360, 0.004);
        playSfxTone(310, 0.12, 'sine', 0.08, 115, 0.003, 0.06);
        playSfxNoise('lowpass', 1200, 380, 1.5, 0.09, 0.07, 0, 0.003);
      } else {
        playSfxTone(jitter(195, 0.08), 0.11, 'sine', 0.095, 340, 0.004);
        playSfxTone(jitter(130, 0.07), 0.08, 'triangle', 0.06, 82, 0.003, 0.025);
      }
      break;
    }
    case 'liner': {
      // Precision metallic ruler twang, laser zip & guillotine cleave
      if (isUlt) {
        playSfxNoise('bandpass', 4200, 520, 1.5, 0.28, 0.125, 0, 0.002);
        playSfxTone(1240, 0.2, 'sawtooth', 0.075, 210, 0.002);
        playSfxTone(240, 0.26, 'triangle', 0.11, 88, 0.003, 0.05);
        playSfxTone(1680, 0.14, 'sine', 0.065, 840, 0.002, 0.09);
      } else if (isSpec) {
        playSfxTone(980, 0.13, 'sawtooth', 0.062, 340, 0.002);
        playSfxNoise('bandpass', 3400, 980, 2.0, 0.12, 0.085, 0, 0.002);
        playSfxTone(440, 0.1, 'triangle', 0.07, 660, 0.002, 0.03);
      } else {
        playSfxTone(jitter(720, 0.05), 0.09, 'sawtooth', 0.058, 280, 0.001);
        playSfxNoise('highpass', 2400, 5200, 1.5, 0.06, 0.06, 0, 0.001);
      }
      break;
    }
    case 'sensei-ekierka': {
      // Origami paper slash, spinning katana wind & dojo gong
      if (isUlt) {
        playSfxTone(196, 0.34, 'triangle', 0.12, 184, 0.002);
        playSfxTone(392, 0.28, 'sine', 0.08, 370, 0.003);
        playSfxNoise('highpass', 1800, 5600, 1.2, 0.22, 0.1, 0, 0.002);
        playSfxTone(1320, 0.12, 'sawtooth', 0.055, 660, 0.002, 0.06);
      } else if (isSpec) {
        playSfxNoise('bandpass', 1400, 4800, 2.0, 0.16, 0.095, 0, 0.002);
        playSfxTone(880, 0.11, 'triangle', 0.075, 1760, 0.002);
        playSfxNoise('highpass', 2800, 6200, 1.4, 0.1, 0.06, 0.05, 0.002);
      } else {
        playSfxNoise('highpass', 2200, 5400, 1.8, 0.075, 0.078, 0, 0.001);
        playSfxTone(jitter(1120, 0.06), 0.065, 'triangle', 0.06, 480, 0.001);
      }
      break;
    }
    case 'doublemark': {
      // Twin felt-tip marker zap, alternating cross-pulse & dual plasma laser
      if (isUlt) {
        playSfxTone(440, 0.3, 'sawtooth', 0.082, 1320, 0.004);
        playSfxTone(446, 0.3, 'square', 0.058, 1338, 0.004, 0.015);
        playSfxNoise('bandpass', 1200, 5200, 1.6, 0.32, 0.11, 0, 0.004);
        playSfxTone(140, 0.28, 'sine', 0.11, 64, 0.004, 0.04);
      } else if (isSpec) {
        playSfxTone(680, 0.085, 'square', 0.055, 1020, 0.002);
        playSfxTone(1020, 0.095, 'sawtooth', 0.058, 420, 0.002, 0.055);
        playSfxNoise('bandpass', 2600, 1200, 2.5, 0.1, 0.065, 0.02, 0.002);
      } else {
        playSfxTone(jitter(780, 0.06), 0.06, 'square', 0.045, 520, 0.001);
        playSfxTone(jitter(980, 0.06), 0.06, 'triangle', 0.055, 640, 0.001, 0.032);
      }
      break;
    }
    case 'circle-master': {
      // Metallic compass bell, spinning protractor whirr & orbital mandala chord
      if (isUlt) {
        playSfxTone(523.25, 0.32, 'sine', 0.1, 523.25, 0.002);
        playSfxTone(783.99, 0.3, 'triangle', 0.075, 783.99, 0.003, 0.035);
        playSfxTone(1046.5, 0.28, 'sine', 0.07, 1567.98, 0.003, 0.07);
        playSfxNoise('bandpass', 2400, 5800, 2.0, 0.22, 0.07, 0, 0.003);
      } else if (isSpec) {
        playSfxTone(659.25, 0.15, 'sine', 0.085, 987.77, 0.002);
        playSfxTone(1318.5, 0.14, 'triangle', 0.055, 880, 0.002, 0.045);
        playSfxNoise('bandpass', 3000, 4800, 3.0, 0.12, 0.05, 0, 0.002);
      } else {
        playSfxTone(jitter(920, 0.05), 0.11, 'sine', 0.078, 910, 0.001);
        playSfxTone(jitter(1840, 0.05), 0.06, 'triangle', 0.038, 1380, 0.001);
      }
      break;
    }
    case 'kregielon': {
      // Heavy bowling pin crash, rolling rumble & volcanic strike avalanche
      if (isUlt) {
        playSfxTone(92, 0.34, 'sine', 0.15, 36, 0.002);
        playSfxTone(145, 0.28, 'sawtooth', 0.095, 48, 0.002, 0.02);
        playSfxNoise('lowpass', 1400, 180, 0.85, 0.34, 0.15, 0, 0.002);
        playSfxTone(380, 0.09, 'triangle', 0.07, 190, 0.002, 0.08);
        playSfxTone(470, 0.08, 'triangle', 0.065, 220, 0.002, 0.14);
      } else if (isSpec) {
        playSfxTone(125, 0.22, 'triangle', 0.12, 62, 0.003);
        playSfxNoise('lowpass', 780, 260, 1.1, 0.18, 0.105, 0, 0.003);
        playSfxTone(310, 0.09, 'square', 0.045, 160, 0.002, 0.05);
      } else {
        playSfxTone(jitter(160, 0.07), 0.12, 'triangle', 0.1, 74, 0.002);
        playSfxTone(jitter(420, 0.09), 0.055, 'sine', 0.065, 210, 0.002, 0.012);
        playSfxNoise('bandpass', 900, 320, 1.4, 0.065, 0.07, 0, 0.002);
      }
      break;
    }
    case 'admiros': {
      // Arcane crystal staff bell, spell arpeggio & royal meteor choir
      if (isUlt) {
        playSfxTone(329.63, 0.28, 'triangle', 0.095, 659.25, 0.005);
        playSfxTone(493.88, 0.28, 'sine', 0.09, 987.77, 0.005, 0.05);
        playSfxTone(659.25, 0.34, 'triangle', 0.095, 1318.5, 0.006, 0.1);
        playSfxNoise('bandpass', 640, 3600, 1.3, 0.3, 0.095, 0, 0.008);
      } else if (isSpec) {
        playSfxTone(440, 0.12, 'sine', 0.08, 659.25, 0.003);
        playSfxTone(554.37, 0.13, 'triangle', 0.07, 880, 0.003, 0.04);
        playSfxTone(880, 0.16, 'sine', 0.065, 1108.73, 0.003, 0.08);
      } else {
        playSfxTone(jitter(587.33, 0.05), 0.13, 'sine', 0.08, 880, 0.003);
        playSfxTone(jitter(1174.66, 0.05), 0.09, 'triangle', 0.042, 783.99, 0.002, 0.015);
      }
      break;
    }
    case 'takis': {
      // Spicy chili sizzle-crackle, whip whoosh & inferno spice eruption
      if (isUlt) {
        playSfxNoise('bandpass', 800, 4800, 0.9, 0.34, 0.14, 0, 0.004);
        playSfxTone(185, 0.24, 'sawtooth', 0.1, 68, 0.003);
        playSfxTone(740, 0.16, 'sawtooth', 0.06, 220, 0.002, 0.06);
        playSfxNoise('highpass', 3200, 6800, 1.2, 0.24, 0.08, 0.05, 0.003);
      } else if (isSpec) {
        playSfxNoise('bandpass', 1600, 4600, 1.5, 0.18, 0.1, 0, 0.002);
        playSfxTone(490, 0.14, 'sawtooth', 0.065, 195, 0.002);
        playSfxNoise('highpass', 3600, 5800, 1.5, 0.12, 0.06, 0.04, 0.002);
      } else {
        playSfxNoise('highpass', 2800, 6200, 1.4, 0.085, 0.082, 0, 0.001);
        playSfxTone(jitter(390, 0.08), 0.075, 'sawtooth', 0.055, 175, 0.002);
      }
      break;
    }
    case 'klucz': {
      // Metallic wrench clang, ratchet torque crank & forge hammer slam
      if (isUlt) {
        playSfxTone(180, 0.28, 'square', 0.085, 72, 0.002);
        playSfxTone(740, 0.22, 'triangle', 0.09, 520, 0.001);
        playSfxTone(1480, 0.18, 'sine', 0.06, 1220, 0.001, 0.015);
        playSfxNoise('bandpass', 1600, 480, 1.4, 0.2, 0.11, 0, 0.002);
      } else if (isSpec) {
        playSfxTone(620, 0.05, 'square', 0.05, 860, 0.001);
        playSfxTone(860, 0.05, 'square', 0.05, 620, 0.001, 0.045);
        playSfxTone(420, 0.14, 'triangle', 0.085, 220, 0.002, 0.08);
      } else {
        playSfxTone(jitter(820, 0.06), 0.09, 'triangle', 0.085, 590, 0.001);
        playSfxTone(jitter(1640, 0.06), 0.05, 'square', 0.032, 1180, 0.001);
      }
      break;
    }
    case 'marchewkowy-kolor': {
      // Snappy carrot crunch, corkscrew drill whirr & garden volley
      if (isUlt) {
        playSfxTone(240, 0.24, 'sawtooth', 0.085, 920, 0.004);
        playSfxNoise('bandpass', 2000, 4400, 2.0, 0.24, 0.1, 0, 0.003);
        playSfxTone(440, 0.14, 'triangle', 0.09, 140, 0.002, 0.12);
        playSfxTone(880, 0.12, 'sine', 0.06, 1320, 0.002, 0.16);
      } else if (isSpec) {
        playSfxTone(320, 0.15, 'sawtooth', 0.068, 760, 0.003);
        playSfxNoise('bandpass', 2600, 1400, 2.4, 0.12, 0.08, 0, 0.002);
        playSfxTone(580, 0.07, 'triangle', 0.065, 310, 0.002, 0.06);
      } else {
        playSfxNoise('bandpass', 3000, 1100, 2.2, 0.055, 0.085, 0, 0.001);
        playSfxTone(jitter(490, 0.08), 0.065, 'triangle', 0.075, 290, 0.001);
      }
      break;
    }
    case 'mysi-ninja': {
      // Silky shuriken zip, shadow smoke poof & midnight blade barrage
      if (isUlt) {
        playSfxNoise('bandpass', 1800, 5600, 2.4, 0.12, 0.085, 0, 0.001);
        playSfxNoise('bandpass', 2200, 6200, 2.4, 0.12, 0.085, 0.07, 0.001);
        playSfxNoise('bandpass', 1400, 4800, 2.2, 0.16, 0.1, 0.14, 0.001);
        playSfxTone(1480, 0.1, 'sine', 0.065, 2220, 0.002);
        playSfxTone(1240, 0.16, 'triangle', 0.075, 620, 0.002, 0.12);
      } else if (isSpec) {
        playSfxNoise('lowpass', 1200, 320, 1.2, 0.16, 0.1, 0, 0.003);
        playSfxTone(980, 0.09, 'sine', 0.065, 1960, 0.002, 0.02);
        playSfxNoise('highpass', 3400, 6800, 1.4, 0.08, 0.06, 0.05, 0.001);
      } else {
        playSfxNoise('bandpass', 2800, 5600, 2.8, 0.065, 0.075, 0, 0.001);
        playSfxTone(jitter(1380, 0.07), 0.055, 'sine', 0.058, 2040, 0.001);
      }
      break;
    }
    default: {
      if (isUlt) soundFx.ultimate();
      else soundFx.shoot();
      break;
    }
  }
}
