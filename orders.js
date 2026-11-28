window.AeroBistro = window.AeroBistro || {};

(function () {
  const { GLAZES, DRINKS, FRYER_ITEMS, CUSTOMER_PALETTES } = window.AeroBistro.Config;
  const { drawGlassPanel } = window.AeroBistro.Aero;

  let nextOrderId = 1;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function generateOrder(day) {
    const palette = pick(CUSTOMER_PALETTES);
    const burgerLayers = ['bun_bottom', 'patty'];
    if (Math.random() < 0.75) burgerLayers.push('cheese');
    if (Math.random() < 0.65) burgerLayers.push('lettuce');
    if (Math.random() < 0.55) burgerLayers.push('tomato');
    if (Math.random() < 0.5 || day >= 2) burgerLayers.push('sauce');
    burgerLayers.push('bun_top');

    const fryer = Math.random() < (day === 1 ? 0.5 : 0.75) ? pick(FRYER_ITEMS).id : null;
    const bakery = Math.random() < (day === 1 ? 0.45 : 0.7) ? pick(GLAZES).id : null;
    const drink = Math.random() < 0.8 ? { flavor: pick(DRINKS).id, ice: Math.random() < 0.6 } : null;

    return {
      id: nextOrderId++,
      customerName: palette.name,
      palette,
      taken: false,
      patience: 1.0,
      burger: burgerLayers,
      fryer,
      bakery,
      drink,
    };
  }

  function scoreOrder(order, tray) {
    let points = 0;
    let maxPoints = 0;

    if (order.burger) {
      maxPoints += 40;
      if (tray.burger && tray.burger.length > 0) {
        let matches = 0;
        const len = Math.max(order.burger.length, tray.burger.length);
        for (let i = 0; i < Math.min(order.burger.length, tray.burger.length); i++) {
          if (order.burger[i] === tray.burger[i]) matches++;
        }
        const pattyBonus = tray.pattyQuality === 'perfect' ? 1 : (tray.pattyQuality === 'ok' ? 0.75 : 0.35);
        points += Math.round(40 * (matches / len) * pattyBonus);
      }
    }
    if (order.fryer) {
      maxPoints += 20;
      if (tray.fryer && tray.fryer.id === order.fryer) {
        points += tray.fryer.quality === 'perfect' ? 20 : 12;
      }
    }
    if (order.bakery) {
      maxPoints += 20;
      if (tray.bakery && tray.bakery.glaze === order.bakery) points += 20;
    }
    if (order.drink) {
      maxPoints += 20;
      if (tray.drink && tray.drink.flavor === order.drink.flavor) {
        let dPts = tray.drink.quality === 'perfect' ? 16 : 10;
        if (tray.drink.ice === order.drink.ice) dPts += 4;
        points += dPts;
      }
    }

    const accuracy = maxPoints > 0 ? points / maxPoints : 1;
    const speedBonus = 0.6 + order.patience * 0.4;
    return {
      percent: Math.round(accuracy * 100),
      basePay: Math.round(14 + accuracy * 18),
      tip: Math.round(accuracy * speedBonus * 14),
    };
  }

  function drawOrderTicket(ctx, order, x, y, w, h) {
    drawGlassPanel(ctx, x, y, w, h, 16, 'rgba(255,255,255,0.82)');
    ctx.save();
    ctx.fillStyle = '#0369a1';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Заказ #${order.id} — ${order.customerName}`, x + 14, y + 26);

    let cy = y + 52;
    ctx.font = '14px "Segoe UI", sans-serif';
    ctx.fillStyle = '#0f172a';

    if (order.burger) {
      const names = {
        bun_bottom: 'Низ', patty: 'Котлета', cheese: 'Сыр',
        lettuce: 'Салат', tomato: 'Томат', sauce: 'Соус', bun_top: 'Верх',
      };
      const middle = order.burger.slice(1, -1).map(k => names[k]).join(' + ');
      ctx.fillText('🍔 Бургер:', x + 14, cy);
      cy += 19;
      ctx.fillStyle = '#334155';
      ctx.fillText(`   ${middle}`, x + 14, cy);
      cy += 24;
    }

    ctx.fillStyle = '#0f172a';
    if (order.fryer) {
      ctx.fillText(`🍟 Фритюр: ${order.fryer === 'fries' ? 'Картофель фри' : 'Креветки'}`, x + 14, cy);
      cy += 24;
    }
    if (order.bakery) {
      const g = GLAZES.find(item => item.id === order.bakery);
      ctx.fillText(`🍩 Пончик: ${g ? g.label : order.bakery}`, x + 14, cy);
      cy += 24;
    }
    if (order.drink) {
      const d = DRINKS.find(item => item.id === order.drink.flavor);
      ctx.fillText(`🥤 Напиток: ${d ? d.label : ''} ${order.drink.ice ? '🧊 со льдом' : '(без льда)'}`, x + 14, cy);
    }
    ctx.restore();
  }

  window.AeroBistro.Orders = { generateOrder, scoreOrder, drawOrderTicket };
})();
