window.AeroBistro = window.AeroBistro || {};

(function () {
  class ParticleSystem {
    constructor() {
      this.ambientBubbles = [];
      this.bursts = [];
      for (let i = 0; i < 24; i++) {
        this.ambientBubbles.push(this.makeBubble(Math.random() * 1200, Math.random() * 750));
      }
    }
    makeBubble(x, y) {
      return {
        x, y,
        r: 8 + Math.random() * 24,
        vy: 14 + Math.random() * 26,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.18 + Math.random() * 0.25,
      };
    }
    spawnBurst(x, y, color = '#ffffff', count = 12) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 60 + Math.random() * 140;
        this.bursts.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          r: 4 + Math.random() * 6,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color,
        });
      }
    }
    update(dt) {
      for (const b of this.ambientBubbles) {
        b.y -= b.vy * dt;
        b.phase += dt * 1.4;
        b.x += Math.sin(b.phase) * 14 * dt;
        if (b.y < -40) { b.y = 790; b.x = Math.random() * 1200; }
      }
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const p = this.bursts[i];
        p.life -= dt;
        if (p.life <= 0) { this.bursts.splice(i, 1); continue; }
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    drawAmbient(ctx) {
      for (const b of this.ambientBubbles) {
        ctx.save();
        ctx.globalAlpha = b.alpha;
        const grad = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
        grad.addColorStop(0, 'rgba(255,255,255,0.95)');
        grad.addColorStop(0.55, 'rgba(186,230,253,0.35)');
        grad.addColorStop(1, 'rgba(255,255,255,0.75)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    }
    drawBursts(ctx) {
      for (const p of this.bursts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  window.AeroBistro.ParticleSystem = ParticleSystem;
})();
