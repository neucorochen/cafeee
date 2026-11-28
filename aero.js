window.AeroBistro = window.AeroBistro || {};

(function () {
  function roundRectPath(ctx, x, y, w, h, r = 16) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawAeroBackground(ctx, w, h, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(0.38, '#38bdf8');
    sky.addColorStop(0.72, '#bae6fd');
    sky.addColorStop(1, '#dcfce7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    for (let x = 0; x <= w; x += 60) {
      const y = h * 0.72 + Math.sin(x * 0.006 + time * 0.8) * 28;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const flare = ctx.createRadialGradient(w * 0.15, h * 0.12, 10, w * 0.15, h * 0.12, 260);
    flare.addColorStop(0, 'rgba(255,255,255,0.65)');
    flare.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = flare;
    ctx.fillRect(0, 0, w, h);
  }

  function drawGlassPanel(ctx, x, y, w, h, r = 20, tint = 'rgba(255,255,255,0.62)') {
    ctx.save();
    ctx.shadowColor = 'rgba(2, 132, 199, 0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x + 2, y + 2, w - 4, h * 0.42, r - 2);
    const gloss = ctx.createLinearGradient(0, y, 0, y + h * 0.45);
    gloss.addColorStop(0, 'rgba(255,255,255,0.68)');
    gloss.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = gloss;
    ctx.fill();

    roundRectPath(ctx, x, y, w, h, r);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawGlossButton(ctx, x, y, w, h, label, color = '#0ea5e9', active = false, scale = 1) {
    ctx.save();
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    ctx.shadowColor = 'rgba(0, 60, 110, 0.28)';
    ctx.shadowBlur = active ? 16 : 10;
    ctx.shadowOffsetY = active ? 2 : 4;

    roundRectPath(ctx, x, y, w, h, Math.min(22, h / 2));
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    roundRectPath(ctx, x + 4, y + 3, w - 8, h * 0.45, Math.min(18, h / 2));
    const shine = ctx.createLinearGradient(0, y, 0, y + h * 0.48);
    shine.addColorStop(0, 'rgba(255,255,255,0.75)');
    shine.addColorStop(1, 'rgba(255,255,255,0.08)');
    ctx.fillStyle = shine;
    ctx.fill();

    roundRectPath(ctx, x, y, w, h, Math.min(22, h / 2));
    ctx.strokeStyle = active ? '#fef08a' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = active ? 3 : 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 4;
    ctx.fillText(label, cx, cy + 1);
    ctx.restore();
  }

  function drawGlossyCustomer(ctx, x, y, palette, mood = 1, bob = 0) {
    ctx.save();
    ctx.translate(x, y + bob);

    const bodyGrad = ctx.createRadialGradient(-18, 25, 8, 0, 55, 70);
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.25, palette.body);
    bodyGrad.addColorStop(1, palette.accent);

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 70, 52, Math.PI, 0, false);
    ctx.quadraticCurveTo(52, 110, 0, 110);
    ctx.quadraticCurveTo(-52, 110, -52, 70);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.stroke();

    const headGrad = ctx.createRadialGradient(-12, -16, 4, 0, -4, 38);
    headGrad.addColorStop(0, '#ffffff');
    headGrad.addColorStop(0.28, palette.body);
    headGrad.addColorStop(1, palette.accent);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(0, -4, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-11, -8, 4.5, 0, Math.PI * 2);
    ctx.arc(11, -8, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood > 0.5) ctx.arc(0, 0, 10, 0.2 * Math.PI, 0.8 * Math.PI);
    else if (mood > 0.25) { ctx.moveTo(-8, 6); ctx.lineTo(8, 6); }
    else ctx.arc(0, 14, 9, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  window.AeroBistro.Aero = { roundRectPath, drawAeroBackground, drawGlassPanel, drawGlossButton, drawGlossyCustomer };
})();
