// Everything here is made on the spot with Web Audio. Silent until switched on.
export function sound() {
  let ctx: AudioContext | null = null;
  let master: GainNode;
  let hum: GainNode;
  let noise: AudioBuffer;
  let on = false;

  function build() {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    hum = ctx.createGain();
    hum.gain.value = 0;
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 400;
    hum.connect(soften).connect(master);
    // Transformers hum at twice the grid's frequency, and Philippine grids run at 60 Hz.
    for (const [freq, type, level] of [[120, 'sawtooth', 0.5], [240.6, 'sine', 0.35], [360, 'sine', 0.12]] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.value = level;
      osc.connect(g).connect(hum);
      osc.start();
    }
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  function hit(kind: BiquadFilterType, freq: number, level: number, length: number, delay = 0) {
    if (!ctx || !on) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = kind;
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    src.connect(filter).connect(g).connect(master);
    src.start(t, Math.random() * 0.5, length);
  }

  return {
    set(value: boolean) {
      on = value;
      if (on && !ctx) build();
      if (ctx) {
        void ctx.resume();
        master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.05);
      }
    },
    /** 0 to 1: how much of the city is still drawing power. */
    level(share: number) {
      if (ctx && on) hum.gain.setTargetAtTime(share * share * 0.09, ctx.currentTime, 0.2);
    },
    clunk() {
      hit('lowpass', 500, 0.9, 0.12);
      hit('lowpass', 160, 1, 0.22, 0.04);
    },
    crack() {
      hit('highpass', 1800, 0.7, 0.09);
      hit('bandpass', 900, 0.8, 0.3, 0.03);
      hit('lowpass', 120, 1, 0.5, 0.05);
    },
  };
}
