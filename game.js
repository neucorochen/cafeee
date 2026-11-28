window.AeroBistro = window.AeroBistro || {};

(function () {
  const {
    VIRTUAL_W, VIRTUAL_H, STATIONS, BURGER_TOPPINGS, GLAZES, DRINKS, FRYER_ITEMS, UPGRADES
  } = window.AeroBistro.Config;
  const { loadSave, writeSave, resetSave } = window.AeroBistro.Save;
  const audio = window.AeroBistro.audio;
  const { Spring, pointInRect, clamp } = window.AeroBistro.Physics;
  const ParticleSystem = window.AeroBistro.ParticleSystem;
  const { drawAeroBackground, drawGlassPanel, drawGlossButton, drawGlossyCustomer, roundRectPath } = window.AeroBistro.Aero;
  const { generateOrder, scoreOrder, drawOrderTicket } = window.AeroBistro.Orders;

  class AeroBistroGame {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.save = loadSave();
      audio.enabled = this.save.soundOn;

      this.particles = new ParticleSystem();
      this.scene = 'menu';
      this.station = 'lobby';
      this.time = 0;

      this.buttons = [];
      this.buttonSprings = new Map();
      this.toast = null;

      this.initDayState();
      this.bindEvents();
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    initDayState() {
      this.dayGoal = 4 + Math.min(4, this.save.day);
      this.servedToday = 0;
      this.earnedToday = 0;
      this.tipsToday = 0;
      this.currentCustomer = generateOrder(this.save.day);
      this.activeOrder = null;

      this.tray = { burger: [], pattyQuality: 'ok', fryer: null, bakery: null, drink: null };
      this.grillSlots = [
        { state: 'empty', sideA: 0, sideB: 0, flipped: false },
        { state: 'empty', sideA: 0, sideB: 0, flipped: false },
      ];
      this.cookedPatties = [];
      this.fryer = { item: null, progress: 0 };
      this.donut = { baked: false, progress: 0, glaze: null };
      this.drinkPour = { flavor: DRINKS[0].id, level: 0, pouring: false, ice: false };
      this.pointerDown = false;
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = VIRTUAL_W * dpr;
      this.canvas.height = VIRTUAL_H * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    toVirtual(e) {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * VIRTUAL_W,
        y: ((clientY - rect.top) / rect.height) * VIRTUAL_H,
      };
    }

    bindEvents() {
      const onDown = (e) => {
        e.preventDefault();
        this.pointerDown = true;
        const pt = this.toVirtual(e);
        this.handleClick(pt.x, pt.y);
      };
      const onUp = () => {
        this.pointerDown = false;
        this.drinkPour.pouring = false;
      };
      this.canvas.addEventListener('mousedown', onDown);
      window.addEventListener('mouseup', onUp);
      this.canvas.addEventListener('touchstart', onDown, { passive: false });
      window.addEventListener('touchend', onUp);
    }

    showToast(text, color = '#0284c7') {
      this.toast = { text, color, timer: 2.2 };
    }

    getSpring(id) {
      if (!this.buttonSprings.has(id)) this.buttonSprings.set(id, new Spring(1, 260, 14));
      return this.buttonSprings.get(id);
    }

    addButton(id, x, y, w, h, label, color, onClick, active = false) {
      this.buttons.push({ id, x, y, w, h, label, color, onClick, active });
      const sp = this.getSpring(id);
      drawGlossButton(this.ctx, x, y, w, h, label, color, active, sp.value);
    }

    handleClick(x, y) {
      for (let i = this.buttons.length - 1; i >= 0; i--) {
        const b = this.buttons[i];
        if (pointInRect(x, y, b)) {
          this.getSpring(b.id).impulse(-3.2);
          b.onClick();
          return;
        }
      }
    }

    update(dt) {
      this.time += dt;
      this.particles.update(dt);
      for (const sp of this.buttonSprings.values()) sp.update(dt);

      if (this.toast) {
        this.toast.timer -= dt;
        if (this.toast.timer <= 0) this.toast = null;
      }
      if (this.scene !== 'day') return;

      if (this.currentCustomer) {
        const slow = this.save.upgrades.patience ? 0.7 : 1.0;
        this.currentCustomer.patience = clamp(this.currentCustomer.patience - dt * 0.009 * slow, 0, 1);
      }

      const grillSpeed = this.save.upgrades.fast_grill ? 0.24 : 0.17;
      for (const slot of this.grillSlots) {
        if (slot.state === 'cooking') {
          if (!slot.flipped) slot.sideA = clamp(slot.sideA + dt * grillSpeed, 0, 1.5);
          else slot.sideB = clamp(slot.sideB + dt * grillSpeed, 0, 1.5);
        }
      }

      if (this.fryer.item) {
        const fryerSpeed = this.save.upgrades.fast_fryer ? 0.28 : 0.2;
        this.fryer.progress = clamp(this.fryer.progress + dt * fryerSpeed, 0, 1.5);
      }

      if (this.donut.progress > 0 && !this.donut.baked) {
        this.donut.progress = clamp(this.donut.progress + dt * 0.35, 0, 1);
        if (this.donut.progress >= 1) {
          this.donut.baked = true;
          audio.ding();
          this.showToast('Пончик испечён! Выберите глазурь 🍩', '#ec4899');
        }
      }

      if (this.drinkPour.pouring && this.pointerDown) {
        const rate = this.save.upgrades.auto_pour ? 0.42 : 0.35;
        this.drinkPour.level = clamp(this.drinkPour.level + dt * rate, 0, 1.15);
      }
    }

    render() {
      const ctx = this.ctx;
      this.buttons = [];
      drawAeroBackground(ctx, VIRTUAL_W, VIRTUAL_H, this.time);
      this.particles.drawAmbient(ctx);

      if (this.scene === 'menu') this.renderMenu(ctx);
      else if (this.scene === 'day') this.renderDay(ctx);
      else if (this.scene === 'summary') this.renderSummary(ctx);
      else if (this.scene === 'shop') this.renderShop(ctx);

      this.particles.drawBursts(ctx);

      if (this.toast) {
        drawGlassPanel(ctx, VIRTUAL_W / 2 - 220, 82, 440, 44, 22, 'rgba(255,255,255,0.92)');
        ctx.fillStyle = this.toast.color;
        ctx.font = 'bold 16px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.toast.text, VIRTUAL_W / 2, 104);
      }
    }

    renderMenu(ctx) {
      drawGlassPanel(ctx, 260, 120, 680, 490, 32, 'rgba(255,255,255,0.72)');
      ctx.fillStyle = '#0369a1';
      ctx.font = 'bold 54px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('AeroBistro', VIRTUAL_W / 2, 210);

      ctx.fillStyle = '#0f172a';
      ctx.font = '20px "Segoe UI", sans-serif';
      ctx.fillText('Frutiger Aero Кафе • Гриль • Фритюр • Пекарня • Напитки', VIRTUAL_W / 2, 255);

      ctx.fillStyle = '#0284c7';
      ctx.font = 'bold 18px "Segoe UI", sans-serif';
      ctx.fillText(`День ${this.save.day}   •   Баланс: $${this.save.money}   •   Обслужено: ${this.save.totalServed}`, VIRTUAL_W / 2, 305);

      this.addButton('play', 440, 355, 320, 64, `▶ Начать День ${this.save.day}`, '#10b981', () => {
        audio.pop();
        this.initDayState();
        this.scene = 'day';
        this.station = 'lobby';
      });
      this.addButton('shop_menu', 440, 435, 320, 54, '✨ Магазин улучшений', '#0ea5e9', () => {
        audio.click();
        this.scene = 'shop';
      });
      this.addButton('reset', 490, 510, 220, 42, 'Сбросить прогресс', '#64748b', () => {
        audio.click();
        this.save = resetSave();
        this.showToast('Прогресс сброшен', '#64748b');
      });
    }

    renderTopBar(ctx) {
      drawGlassPanel(ctx, 18, 14, VIRTUAL_W - 36, 58, 18, 'rgba(255,255,255,0.75)');
      ctx.fillStyle = '#0369a1';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`☀️ День ${this.save.day}`, 36, 43);
      ctx.fillText(`💰 $${this.save.money}`, 160, 43);
      ctx.fillText(`🍽️ Заказы: ${this.servedToday}/${this.dayGoal}`, 290, 43);

      this.addButton('sound', VIRTUAL_W - 260, 23, 110, 40, this.save.soundOn ? '🔊 Звук' : '🔇 Тихо', '#0ea5e9', () => {
        this.save.soundOn = !this.save.soundOn;
        audio.enabled = this.save.soundOn;
        writeSave(this.save);
      });
      this.addButton('to_menu', VIRTUAL_W - 140, 23, 110, 40, '🏠 Меню', '#64748b', () => {
        audio.click();
        this.scene = 'menu';
      });
    }

    renderStationTabs(ctx) {
      const startX = 24, w = 184, gap = 10;
      STATIONS.forEach((st, idx) => {
        this.addButton(`tab_${st.id}`, startX + idx * (w + gap), VIRTUAL_H - 68, w, 52, `${st.icon} ${st.label}`, st.color, () => {
          audio.click();
          this.station = st.id;
        }, this.station === st.id);
      });
    }

    renderDay(ctx) {
      this.renderTopBar(ctx);
      if (this.activeOrder) drawOrderTicket(ctx, this.activeOrder, VIRTUAL_W - 310, 86, 290, 210);
      this.renderTrayPreview(ctx, VIRTUAL_W - 310, 310, 290, 355);

      const area = { x: 20, y: 86, w: 850, h: 580 };
      drawGlassPanel(ctx, area.x, area.y, area.w, area.h, 24, 'rgba(255,255,255,0.68)');

      if (this.station === 'lobby') this.renderLobby(ctx, area);
      else if (this.station === 'grill') this.renderGrill(ctx, area);
      else if (this.station === 'build') this.renderBuild(ctx, area);
      else if (this.station === 'fryer') this.renderFryer(ctx, area);
      else if (this.station === 'bakery') this.renderBakery(ctx, area);
      else if (this.station === 'drinks') this.renderDrinks(ctx, area);

      this.renderStationTabs(ctx);
    }

    renderTrayPreview(ctx, x, y, w, h) {
      drawGlassPanel(ctx, x, y, w, h, 18, 'rgba(255,255,255,0.78)');
      ctx.fillStyle = '#0369a1';
      ctx.font = 'bold 17px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('📦 Поднос заказа', x + 16, y + 28);

      ctx.font = '15px "Segoe UI", sans-serif';
      ctx.fillStyle = '#0f172a';
      const bStatus = this.tray.burger.length ? `Слоёв: ${this.tray.burger.length} (${this.tray.pattyQuality})` : 'пусто';
      const fStatus = this.tray.fryer ? `${this.tray.fryer.label} (${this.tray.fryer.quality})` : 'пусто';
      const kStatus = this.tray.bakery ? `Пончик (${this.tray.bakery.label})` : 'пусто';
      const dStatus = this.tray.drink ? `${this.tray.drink.label} ${this.tray.drink.ice ? '🧊' : ''}` : 'пусто';

      ctx.fillText(`🍔 Бургер: ${bStatus}`, x + 16, y + 66);
      ctx.fillText(`🍟 Фритюр: ${fStatus}`, x + 16, y + 100);
      ctx.fillText(`🍩 Выпечка: ${kStatus}`, x + 16, y + 134);
      ctx.fillText(`🥤 Напиток: ${dStatus}`, x + 16, y + 168);

      this.addButton('clear_tray', x + 20, y + 210, w - 40, 44, '🗑 Очистить поднос', '#ef4444', () => {
        audio.click();
        this.tray = { burger: [], pattyQuality: 'ok', fryer: null, bakery: null, drink: null };
        this.showToast('Поднос очищен', '#ef4444');
      });

      if (this.activeOrder) {
        this.addButton('serve_now', x + 20, y + 270, w - 40, 56, '✅ Выдать заказ!', '#10b981', () => this.serveCustomer());
      }
    }

    serveCustomer() {
      if (!this.activeOrder) return;
      const res = scoreOrder(this.activeOrder, this.tray);
      const finalTip = Math.round(res.tip * (this.save.upgrades.tips_boost ? 1.25 : 1.0));
      this.save.money += res.basePay + finalTip;
      this.save.totalServed += 1;
      this.servedToday += 1;
      this.earnedToday += res.basePay;
      this.tipsToday += finalTip;
      writeSave(this.save);

      audio.cash();
      this.particles.spawnBurst(440, 320, '#facc15', 20);
      this.showToast(`Оценка ${res.percent}%! +$${res.basePay} и чаевые $${finalTip}`, '#16a34a');

      this.tray = { burger: [], pattyQuality: 'ok', fryer: null, bakery: null, drink: null };
      this.activeOrder = null;

      if (this.servedToday >= this.dayGoal) {
        this.currentCustomer = null;
        this.scene = 'summary';
      } else {
        this.currentCustomer = generateOrder(this.save.day);
        this.station = 'lobby';
      }
    }

    renderLobby(ctx, area) {
      ctx.fillStyle = '#0369a1';
      ctx.font = 'bold 26px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🛎️ Зал и Касса', area.x + 28, area.y + 42);
      if (!this.currentCustomer) return;

      drawGlossyCustomer(ctx, area.x + 240, area.y + 260, this.currentCustomer.palette, this.currentCustomer.patience, Math.sin(this.time * 3) * 5);
      drawGlassPanel(ctx, area.x + 40, area.y + 370, area.w - 80, 170, 20, 'rgba(186,230,253,0.75)');

      const px = area.x + 140, py = area.y + 150;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(px, py, 200, 16);
      ctx.fillStyle = this.currentCustomer.patience > 0.4 ? '#22c55e' : '#ef4444';
      ctx.fillRect(px + 2, py + 2, 196 * this.currentCustomer.patience, 12);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.fillText(`Гость: ${this.currentCustomer.customerName}`, area.x + 420, area.y + 210);

      if (!this.currentCustomer.taken) {
        ctx.font = '17px "Segoe UI", sans-serif';
        ctx.fillText('Гость готов сделать заказ!', area.x + 420, area.y + 245);
        this.addButton('take_order', area.x + 420, area.y + 275, 250, 56, '📝 Принять заказ', '#0ea5e9', () => {
          audio.pop();
          this.currentCustomer.taken = true;
          this.activeOrder = this.currentCustomer;
          this.showToast('Заказ принят! Переходите на кухню 🍔', '#0284c7');
        });
      } else {
        ctx.font = '17px "Segoe UI", sans-serif';
        ctx.fillText('Заказ в работе — соберите блюда по станциям.', area.x + 420, area.y + 245);
        this.addButton('go_grill', area.x + 420, area.y + 275, 250, 52, '🔥 На Гриль', '#f97316', () => {
          audio.click();
          this.station = 'grill';
        });
      }
    }

    renderGrill(ctx, area) {
      ctx.fillStyle = '#c2410c';
      ctx.font = 'bold 26px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🔥 Станция Гриля', area.x + 28, area.y + 42);

      ctx.fillStyle = '#334155';
      ctx.font = '16px "Segoe UI", sans-serif';
      ctx.fillText(`Готовых котлет: ${this.cookedPatties.length}  (идеал: 70%–100% с обеих сторон)`, area.x + 28, area.y + 74);
      drawGlassPanel(ctx, area.x + 40, area.y + 110, 770, 260, 22, 'rgba(30,41,59,0.85)');

      this.grillSlots.forEach((slot, i) => {
        const sx = area.x + 110 + i * 340, sy = area.y + 150;
        if (slot.state === 'empty') {
          this.addButton(`put_patty_${i}`, sx, sy + 50, 240, 60, '🥩 Положить котлету', '#f97316', () => {
            audio.sizzle();
            slot.state = 'cooking'; slot.sideA = 0; slot.sideB = 0; slot.flipped = false;
          });
        } else {
          const cur = slot.flipped ? slot.sideB : slot.sideA;
          ctx.fillStyle = cur > 1.15 ? '#1c1917' : cur > 0.65 ? '#78350f' : '#dc2626';
          ctx.beginPath();
          ctx.ellipse(sx + 120, sy + 60, 88, 44, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.6)';
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 14px "Segoe UI", sans-serif';
          ctx.fillText(`Сторона 1: ${Math.min(100, Math.round(slot.sideA * 100))}%`, sx + 20, sy + 130);
          ctx.fillText(`Сторона 2: ${Math.min(100, Math.round(slot.sideB * 100))}%`, sx + 20, sy + 152);

          this.addButton(`flip_${i}`, sx, sy + 168, 115, 42, '🔄 Переверн.', '#0ea5e9', () => {
            audio.sizzle();
            slot.flipped = !slot.flipped;
          });
          this.addButton(`take_${i}`, sx + 125, sy + 168, 115, 42, '🍽 Снять', '#22c55e', () => {
            const okA = slot.sideA >= 0.65 && slot.sideA <= 1.15;
            const okB = slot.sideB >= 0.65 && slot.sideB <= 1.15;
            const burnt = slot.sideA > 1.15 || slot.sideB > 1.15;
            const qual = burnt ? 'burnt' : (okA && okB ? 'perfect' : 'ok');
            this.cookedPatties.push(qual);
            slot.state = 'empty';
            audio.ding();
            this.showToast(`Котлета снята (${qual})!`, qual === 'perfect' ? '#16a34a' : '#f59e0b');
          });
        }
      });
    }

    renderBuild(ctx, area) {
      ctx.fillStyle = '#15803d';
      ctx.font = 'bold 26px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🍔 Сборка Бургера', area.x + 28, area.y + 42);

      BURGER_TOPPINGS.forEach((top, idx) => {
        const extra = top.id === 'patty' ? ` (${this.cookedPatties.length})` : '';
        this.addButton(`add_${top.id}`, area.x + 30, area.y + 85 + idx * 62, 230, 50, `+ ${top.label}${extra}`, top.color, () => {
          if (top.id === 'patty') {
            if (this.cookedPatties.length === 0) {
              audio.error();
              this.showToast('Сначала пожарьте котлету на Гриле!', '#ef4444');
              return;
            }
            this.tray.pattyQuality = this.cookedPatties.shift();
          }
          audio.pop();
          this.tray.burger.push(top.id);
          this.particles.spawnBurst(area.x + 540, area.y + 380 - this.tray.burger.length * 20, top.color, 8);
        });
      });

      drawGlassPanel(ctx, area.x + 320, area.y + 90, 480, 450, 22, 'rgba(255,255,255,0.75)');
      const cx = area.x + 560;
      let curY = area.y + 440;

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.ellipse(cx, curY + 12, 140, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.stroke();

      for (const id of this.tray.burger) {
        const def = BURGER_TOPPINGS.find(t => t.id === id);
        if (!def) continue;
        curY -= def.h + 4;
        ctx.fillStyle = def.color;
        if (id === 'bun_top') {
          ctx.beginPath();
          ctx.arc(cx, curY + def.h, 82, Math.PI, 0);
          ctx.closePath();
        } else {
          roundRectPath(ctx, cx - 82, curY, 164, def.h, 10);
        }
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      this.addButton('reset_burger', area.x + 440, area.y + 480, 240, 44, '↩ Сбросить бургер', '#ef4444', () => {
        audio.click();
        this.tray.burger = [];
      });
    }

    renderFryer(ctx, area) {
      ctx.fillStyle = '#a16207';
      ctx.font = 'bold 26px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🍟 Фритюрница', area.x + 28, area.y + 42);
      drawGlassPanel(ctx, area.x + 60, area.y + 100, 720, 320, 24, 'rgba(254,240,138,0.65)');

      if (!this.fryer.item) {
        FRYER_ITEMS.forEach((it, idx) => {
          this.addButton(`fry_${it.id}`, area.x + 150 + idx * 290, area.y + 210, 250, 68, `🔥 Жарить: ${it.label}`, it.color, () => {
            audio.sizzle();
            this.fryer.item = it;
            this.fryer.progress = 0;
          });
        });
      } else {
        const pct = Math.min(100, Math.round(this.fryer.progress * 100));
        const status = this.fryer.progress > 1.15 ? 'Сгорело!' : this.fryer.progress >= 0.75 ? 'Идеально золотистое!' : 'Жарится...';
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 24px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${this.fryer.item.label}: ${pct}% — ${status}`, area.x + 420, area.y + 200);

        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(area.x + 180, area.y + 230, 480, 28);
        ctx.fillStyle = this.fryer.progress > 1.15 ? '#ef4444' : this.fryer.progress >= 0.75 ? '#22c55e' : '#eab308';
        ctx.fillRect(area.x + 184, area.y + 234, 472 * Math.min(1, this.fryer.progress), 20);

        this.addButton('pull_fryer', area.x + 290, area.y + 295, 260, 56, '📦 Достать на поднос', '#10b981', () => {
          const q = this.fryer.progress > 1.15 ? 'burnt' : (this.fryer.progress >= 0.75 ? 'perfect' : 'raw');
          this.tray.fryer = { id: this.fryer.item.id, label: this.fryer.item.label, quality: q };
          this.fryer.item = null; this.fryer.progress = 0;
          audio.ding();
          this.showToast(`На подносе: ${this.tray.fryer.label} (${q})`, '#16a34a');
        });
      }
    }

    renderBakery(ctx, area) {
      ctx.fillStyle = '#be185d';
      ctx.font = 'bold 26px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🍩 Пекарня и Глазурь', area.x + 28, area.y + 42);
      drawGlassPanel(ctx, area.x + 60, area.y + 100, 720, 380, 24, 'rgba(252,231,243,0.72)');

      if (!this.donut.baked && this.donut.progress === 0) {
        this.addButton('bake_donut', area.x + 270, area.y + 240, 300, 68, '🔥 Испечь пончик', '#ec4899', () => {
          audio.pop();
          this.donut.progress = 0.01;
        });
      } else if (!this.donut.baked) {
        ctx.fillStyle = '#be185d';
        ctx.font = 'bold 24px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Выпекается... ${Math.round(this.donut.progress * 100)}%`, area.x + 420, area.y + 270);
      } else {
        const cx = area.x + 420, cy = area.y + 220;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(cx, cy, 68, 0, Math.PI * 2); ctx.fill();
        if (this.donut.glaze) {
          ctx.fillStyle = this.donut.glaze.color;
          ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#fce7f3';
        ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();

        GLAZES.forEach((g, idx) => {
          this.addButton(`glaze_${g.id}`, area.x + 120 + idx * 210, area.y + 330, 185, 50, `✨ ${g.label}`, g.color, () => {
            audio.pop();
            this.donut.glaze = g;
            this.particles.spawnBurst(cx, cy, g.color, 12);
          });
        });

        if (this.donut.glaze) {
          this.addButton('pack_donut', area.x + 280, area.y + 405, 280, 52, '📦 Положить на поднос', '#10b981', () => {
            this.tray.bakery = { glaze: this.donut.glaze.id, label: this.donut.glaze.label };
            this.donut = { baked: false, progress: 0, glaze: null };
            audio.ding();
            this.showToast('Пончик добавлен на поднос! 🍩', '#ec4899');
          });
        }
      }
    }

    renderDrinks(ctx, area) {
      ctx.fillStyle = '#0e7490';
      ctx.font = 'bold 26px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🥤 Станция Напитков', area.x + 28, area.y + 42);

      DRINKS.forEach((d, idx) => {
        this.addButton(`drink_${d.id}`, area.x + 40, area.y + 100 + idx * 68, 210, 54, d.label, d.color, () => {
          audio.click();
          this.drinkPour.flavor = d.id;
          this.drinkPour.level = 0;
        }, this.drinkPour.flavor === d.id);
      });

      this.addButton('toggle_ice', area.x + 40, area.y + 320, 210, 52, this.drinkPour.ice ? '🧊 Лёд: ДА' : '🧊 Лёд: НЕТ', '#38bdf8', () => {
        audio.pop();
        this.drinkPour.ice = !this.drinkPour.ice;
      });

      const cx = area.x + 520, cy = area.y + 160, cupW = 140, cupH = 220;
      drawGlassPanel(ctx, cx - cupW / 2, cy, cupW, cupH, 18, 'rgba(255,255,255,0.55)');

      const flavorObj = DRINKS.find(d => d.id === this.drinkPour.flavor) || DRINKS[0];
      const fillH = Math.min(cupH - 12, (cupH - 12) * this.drinkPour.level);
      ctx.fillStyle = flavorObj.color;
      ctx.fillRect(cx - cupW / 2 + 6, cy + cupH - 6 - fillH, cupW - 12, fillH);

      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 4;
      ctx.strokeRect(cx - cupW / 2 - 8, cy + cupH * 0.14, cupW + 16, cupH * 0.18);

      this.addButton('pour_hold', area.x + 360, area.y + 410, 160, 56, '💧 Налить (жать)', '#06b6d4', () => {
        audio.pop();
        this.drinkPour.pouring = true;
      });
      this.addButton('pack_drink', area.x + 540, area.y + 410, 200, 56, '📦 На поднос', '#10b981', () => {
        const perfect = this.drinkPour.level >= 0.72 && this.drinkPour.level <= 0.98;
        this.tray.drink = { flavor: flavorObj.id, label: flavorObj.label, ice: this.drinkPour.ice, quality: perfect ? 'perfect' : 'ok' };
        this.drinkPour.level = 0;
        audio.ding();
        this.showToast(`Напиток готов (${this.tray.drink.quality})!`, '#06b6d4');
      });
    }

    renderSummary(ctx) {
      drawGlassPanel(ctx, 290, 140, 620, 440, 28, 'rgba(255,255,255,0.82)');
      ctx.fillStyle = '#0369a1';
      ctx.font = 'bold 40px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🎉 День ${this.save.day} завершён!`, VIRTUAL_W / 2, 220);

      ctx.fillStyle = '#0f172a';
      ctx.font = '22px "Segoe UI", sans-serif';
      ctx.fillText(`Обслужено гостей: ${this.servedToday}`, VIRTUAL_W / 2, 285);
      ctx.fillText(`Заработано: $${this.earnedToday}   •   Чаевые: $${this.tipsToday}`, VIRTUAL_W / 2, 325);
      ctx.fillText(`Общий баланс: $${this.save.money}`, VIRTUAL_W / 2, 365);

      this.addButton('next_day', 360, 430, 230, 58, `▶ День ${this.save.day + 1}`, '#10b981', () => {
        audio.pop();
        this.save.day += 1;
        writeSave(this.save);
        this.initDayState();
        this.scene = 'day';
        this.station = 'lobby';
      });
      this.addButton('go_shop', 610, 430, 230, 58, '✨ В магазин', '#0ea5e9', () => {
        audio.click();
        this.save.day += 1;
        writeSave(this.save);
        this.scene = 'shop';
      });
    }

    renderShop(ctx) {
      drawGlassPanel(ctx, 110, 50, 980, 650, 28, 'rgba(255,255,255,0.8)');
      ctx.fillStyle = '#0369a1';
      ctx.font = 'bold 34px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('✨ Магазин улучшений', 150, 108);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#15803d';
      ctx.fillText(`Баланс: $${this.save.money}`, 1040, 108);

      UPGRADES.forEach((up, idx) => {
        const y = 145 + idx * 92;
        drawGlassPanel(ctx, 150, y, 900, 78, 16, 'rgba(255,255,255,0.85)');
        ctx.textAlign = 'left';
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 20px "Segoe UI", sans-serif';
        ctx.fillText(`${up.icon} ${up.name}`, 175, y + 30);
        ctx.fillStyle = '#475569';
        ctx.font = '15px "Segoe UI", sans-serif';
        ctx.fillText(up.desc, 175, y + 56);

        const owned = !!this.save.upgrades[up.id];
        this.addButton(`buy_${up.id}`, 860, y + 15, 165, 48, owned ? '✅ Куплено' : `Купить $${up.price}`, owned ? '#64748b' : '#10b981', () => {
          if (owned) return;
          if (this.save.money < up.price) {
            audio.error();
            this.showToast('Недостаточно средств!', '#ef4444');
            return;
          }
          this.save.money -= up.price;
          this.save.upgrades[up.id] = true;
          writeSave(this.save);
          audio.cash();
          this.showToast(`Куплено: ${up.name}!`, '#16a34a');
        });
      });

      this.addButton('shop_back', 470, 620, 260, 54, `▶ Играть День ${this.save.day}`, '#0ea5e9', () => {
        audio.pop();
        this.initDayState();
        this.scene = 'day';
        this.station = 'lobby';
      });
    }
  }

  window.AeroBistro.AeroBistroGame = AeroBistroGame;
})();
