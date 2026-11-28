window.AeroBistro = window.AeroBistro || {};

window.AeroBistro.Config = {
  VIRTUAL_W: 1200,
  VIRTUAL_H: 750,
  STATIONS: [
    { id: 'lobby',  label: 'Касса',   icon: '🛎️', color: '#0ea5e9' },
    { id: 'grill',  label: 'Гриль',   icon: '🔥', color: '#f97316' },
    { id: 'build',  label: 'Сборка',  icon: '🍔', color: '#22c55e' },
    { id: 'fryer',  label: 'Фритюр',  icon: '🍟', color: '#eab308' },
    { id: 'bakery', label: 'Пекарня', icon: '🍩', color: '#ec4899' },
    { id: 'drinks', label: 'Напитки', icon: '🥤', color: '#06b6d4' },
  ],
  BURGER_TOPPINGS: [
    { id: 'bun_bottom', label: 'Низ булки', color: '#f59e0b', h: 18 },
    { id: 'patty',      label: 'Котлета',   color: '#78350f', h: 16 },
    { id: 'cheese',     label: 'Сыр',       color: '#facc15', h: 8  },
    { id: 'lettuce',    label: 'Салат',     color: '#4ade80', h: 10 },
    { id: 'tomato',     label: 'Томат',     color: '#ef4444', h: 10 },
    { id: 'sauce',      label: 'Соус',      color: '#fb923c', h: 7  },
    { id: 'bun_top',    label: 'Верх булки',color: '#f59e0b', h: 24 },
  ],
  GLAZES: [
    { id: 'berry', label: 'Ягода', color: '#ec4899' },
    { id: 'mint',  label: 'Мята',  color: '#10b981' },
    { id: 'mango', label: 'Манго', color: '#f59e0b' },
  ],
  DRINKS: [
    { id: 'aqua',   label: 'Аква-лайм', color: '#06b6d4' },
    { id: 'citrus', label: 'Цитрус',    color: '#fb923c' },
    { id: 'berry',  label: 'Ягодный',   color: '#a855f7' },
  ],
  FRYER_ITEMS: [
    { id: 'fries',  label: 'Картофель фри', color: '#facc15' },
    { id: 'shrimp', label: 'Креветки',      color: '#fb7185' },
  ],
  UPGRADES: [
    { id: 'fast_grill', name: 'Турбо-гриль',     desc: 'Котлеты жарятся на 35% быстрее',      price: 45, icon: '🔥' },
    { id: 'fast_fryer', name: 'Аэро-фритюр',     desc: 'Фри и креветки готовы на 35% быстрее',price: 55, icon: '🍟' },
    { id: 'patience',   name: 'Аквариум в зале', desc: 'Гости ждут на 30% дольше',            price: 65, icon: '🐠' },
    { id: 'tips_boost', name: 'Глянцевый декор', desc: '+25% к чаевым за каждый заказ',       price: 80, icon: '✨' },
    { id: 'auto_pour',  name: 'Умный диспенсер', desc: 'Напитки наливаются точнее и быстрее', price: 60, icon: '🥤' },
  ],
  CUSTOMER_PALETTES: [
    { name: 'Алиса', body: '#38bdf8', accent: '#0284c7' },
    { name: 'Макс',  body: '#4ade80', accent: '#16a34a' },
    { name: 'Лиза',  body: '#f472b6', accent: '#db2777' },
    { name: 'Тимур', body: '#fb923c', accent: '#ea580c' },
    { name: 'Соня',  body: '#a78bfa', accent: '#7c3aed' },
    { name: 'Даня',  body: '#2dd4bf', accent: '#0d9488' },
  ],
};
