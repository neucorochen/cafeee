window.AeroBistro = window.AeroBistro || {};

(function () {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }
    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    tone(freq, dur = 0.12, type = 'sine', gainVal = 0.12, slideTo = null) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      g.gain.setValueAtTime(gainVal, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    }
    pop()    { this.tone(420, 0.09, 'sine', 0.14, 780); }
    click()  { this.tone(520, 0.06, 'triangle', 0.1, 640); }
    sizzle() { this.tone(180, 0.15, 'sawtooth', 0.05, 110); }
    ding()   { this.tone(880, 0.18, 'sine', 0.14, 1320); }
    cash()   {
      this.tone(660, 0.1, 'triangle', 0.14, 880);
      setTimeout(() => this.tone(990, 0.16, 'sine', 0.14, 1320), 90);
    }
    error()  { this.tone(240, 0.18, 'sawtooth', 0.1, 140); }
  }

  window.AeroBistro.audio = new SoundEngine();
})();
