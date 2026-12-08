// Stadion Senja — every sound is synthesized with WebAudio, so the game
// needs no audio files: a kick thump, a referee whistle and a crowd cheer
// built from filtered noise. The context only starts after the player's
// first gesture, and every call is safe to make before that.
export function createAudio() {
  let context = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    } catch {
      return null;
    }
    return context;
  }

  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(frequency, duration, type, volume, slideTo) {
    const ctx = ensure();
    if (!ctx || !enabled) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  function noise(duration, volume, filterFrequency) {
    const ctx = ensure();
    if (!ctx || !enabled) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFrequency;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  return {
    unlock,
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    playKick() {
      tone(140, 0.12, 'sine', 0.5, 55);
      noise(0.06, 0.25, 900);
    },
    playPass() {
      tone(220, 0.07, 'triangle', 0.25, 160);
    },
    playWhistle(kind) {
      if (kind === 'fulltime') {
        tone(2350, 0.35, 'square', 0.16);
        setTimeout(() => tone(2350, 0.35, 'square', 0.16), 380);
        setTimeout(() => tone(2350, 0.7, 'square', 0.16), 760);
      } else {
        tone(2350, 0.5, 'square', 0.16);
      }
    },
    playCheer() {
      noise(2.2, 0.5, 1100);
      noise(1.4, 0.3, 700);
    },
    playClick() {
      tone(660, 0.05, 'triangle', 0.2);
    },
  };
}
