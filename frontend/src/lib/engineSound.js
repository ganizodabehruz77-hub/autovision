// Синтез звука двигателя через Web Audio API — без внешних аудиофайлов.

const PROFILES = {
  sport: { base: 46, harmonics: [1, 2, 3.02], gain: 0.22, cutoff: 900 },
  suv: { base: 34, harmonics: [1, 1.5, 2.01], gain: 0.2, cutoff: 650 },
  sedan: { base: 120, harmonics: [1, 2.5], gain: 0.07, cutoff: 2200 }, // электромотор: высокий тихий гул
};

export class EngineSound {
  constructor(bodyType = "sport") {
    this.profile = PROFILES[bodyType] || PROFILES.sport;
    this.ctx = null;
    this.running = false;
  }

  start() {
    if (this.running) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    const ctx = this.ctx;
    const { base, harmonics, gain, cutoff } = this.profile;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = cutoff;
    this.filter.Q.value = 4;
    this.filter.connect(this.master).connect(ctx.destination);

    this.oscs = harmonics.map((h, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "sawtooth" : "square";
      osc.frequency.value = base * h;
      const g = ctx.createGain();
      g.gain.value = 1 / (i + 1.5);
      osc.connect(g).connect(this.filter);
      osc.start();
      return { osc, h };
    });

    // Неровность холостого хода
    this.lfo = ctx.createOscillator();
    this.lfo.frequency.value = 7;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = gain * 0.25;
    this.lfo.connect(lfoGain).connect(this.master.gain);
    this.lfo.start();

    // Стартер и прогазовка
    const t = ctx.currentTime;
    this.master.gain.setValueAtTime(0, t);
    this.master.gain.linearRampToValueAtTime(gain * 0.6, t + 0.15);
    this.master.gain.linearRampToValueAtTime(gain, t + 0.6);
    this.oscs.forEach(({ osc, h }) => {
      osc.frequency.setValueAtTime(base * h * 0.4, t);
      osc.frequency.exponentialRampToValueAtTime(base * h * 2.6, t + 0.55);
      osc.frequency.exponentialRampToValueAtTime(base * h, t + 1.4);
    });
    this.running = true;
  }

  // rpm: 0..1
  setLoad(rpm) {
    if (!this.running) return;
    const t = this.ctx.currentTime;
    const f = 1 + rpm * 3.2;
    this.oscs.forEach(({ osc, h }) => osc.frequency.setTargetAtTime(this.profile.base * h * f, t, 0.08));
    this.filter.frequency.setTargetAtTime(this.profile.cutoff * (1 + rpm * 1.5), t, 0.1);
  }

  rev() {
    if (!this.running) return;
    const t = this.ctx.currentTime;
    this.oscs.forEach(({ osc, h }) => {
      const b = this.profile.base * h;
      osc.frequency.cancelScheduledValues(t);
      osc.frequency.setValueAtTime(osc.frequency.value, t);
      osc.frequency.exponentialRampToValueAtTime(b * 3.4, t + 0.25);
      osc.frequency.exponentialRampToValueAtTime(b, t + 1.1);
    });
  }

  stop() {
    if (!this.running) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(0, t + 0.4);
    this.running = false;
    setTimeout(() => ctx.close(), 500);
  }
}
