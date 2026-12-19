// Procedural WebAudio: engine hum, lock tone, launches, explosions, klaxon, ambient pad.
// No audio files, no network. Everything starts after the first user gesture.
export class AudioEngine {
  constructor() {
    this.ctx = null; this.master = null; this.engine = null; this.pad = null; this.muted = false;
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    // compressor keeps stacked explosions + engine from clipping
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 8;
    this.master.connect(comp); comp.connect(this.ctx.destination);
    this.startEngine();
    this.startPad();
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }
  startEngine() {
    const c = this.ctx;
    const osc = c.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 58;
    const sub = c.createOscillator(); sub.type = 'sine'; sub.frequency.value = 116;
    const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = c.createGain(); gain.gain.value = 0.035;
    osc.connect(filter); sub.connect(filter); filter.connect(gain); gain.connect(this.master);
    osc.start(); sub.start();
    this.engine = { osc, sub, filter, gain };
  }
  setThrottle(t, flying) {
    if (!this.engine) return;
    const c = this.ctx, now = c.currentTime;
    this.engine.osc.frequency.setTargetAtTime(46 + t * 54, now, 0.2);
    this.engine.sub.frequency.setTargetAtTime(92 + t * 108, now, 0.2);
    this.engine.filter.frequency.setTargetAtTime(300 + t * 700, now, 0.2);
    this.engine.gain.gain.setTargetAtTime(flying ? 0.028 + t * 0.035 : 0.012, now, 0.3);
  }
  startPad() {
    // Slow minor pad loop: two detuned triangles through a gentle lowpass, chord changes.
    const c = this.ctx;
    const gain = c.createGain(); gain.gain.value = 0.028;
    const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
    filter.connect(gain); gain.connect(this.master);
    const chords = [[110, 164.8, 261.6], [98, 146.8, 246.9], [87.3, 130.8, 220], [110, 164.8, 329.6]];
    let step = 0;
    const playChord = () => {
      if (!this.ctx) return;
      const notes = chords[step % chords.length]; step++;
      for (const f of notes) {
        const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
        const g = c.createGain();
        g.gain.setValueAtTime(0, c.currentTime);
        g.gain.linearRampToValueAtTime(0.33, c.currentTime + 1.6);
        g.gain.linearRampToValueAtTime(0, c.currentTime + 4.8);
        o.connect(g); g.connect(filter);
        o.start(); o.stop(c.currentTime + 5);
      }
      this.pad = setTimeout(playChord, 4600);
    };
    playChord();
  }
  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null) {
    if (!this.ctx) return;
    const c = this.ctx;
    const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(this.master);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  noise(dur, vol, freq) {
    if (!this.ctx) return;
    const c = this.ctx;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start();
  }
  lockBeep(final) { this.tone(final ? 1320 : 880, final ? 0.22 : 0.07, 'square', 0.05); }
  launch() { this.noise(0.55, 0.22, 2400); this.tone(300, 0.5, 'sawtooth', 0.05, 900); }
  gun() { this.noise(0.09, 0.12, 3200); }
  explosion() { this.noise(0.8, 0.4, 500); this.tone(70, 0.7, 'sine', 0.3, 34); }
  hurt() { this.noise(0.25, 0.25, 900); this.tone(180, 0.25, 'square', 0.08, 90); }
  klaxon() { this.tone(660, 0.28, 'square', 0.07); setTimeout(() => this.tone(520, 0.28, 'square', 0.07), 300); }
  chime() { this.tone(784, 0.35, 'sine', 0.12); setTimeout(() => this.tone(1175, 0.5, 'sine', 0.12), 160); }
  click() { this.tone(1200, 0.05, 'square', 0.04); }
}
