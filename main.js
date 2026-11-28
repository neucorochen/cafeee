(function () {
  const canvas = document.getElementById('gameCanvas');
  const game = new window.AeroBistro.AeroBistroGame(canvas);

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    game.update(dt);
    game.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
