window.AeroBistro = window.AeroBistro || {};

(function () {
  class Spring {
    constructor(value = 1, stiffness = 220, damping = 16) {
      this.value = value;
      this.target = value;
      this.velocity = 0;
      this.stiffness = stiffness;
      this.damping = damping;
    }
    impulse(v) { this.velocity += v; }
    update(dt) {
      const force = (this.target - this.value) * this.stiffness;
      const damp = -this.velocity * this.damping;
      this.velocity += (force + damp) * dt;
      this.value += this.velocity * dt;
      return this.value;
    }
  }

  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  window.AeroBistro.Physics = { Spring, pointInRect, clamp };
})();
