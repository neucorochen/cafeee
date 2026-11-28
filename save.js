window.AeroBistro = window.AeroBistro || {};

(function () {
  const SAVE_KEY = 'aerobistro_save_v1';

  function getDefaultSave() {
    return { day: 1, money: 20, totalServed: 0, upgrades: {}, soundOn: true };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return getDefaultSave();
      const parsed = JSON.parse(raw);
      return { ...getDefaultSave(), ...parsed, upgrades: { ...(parsed.upgrades || {}) } };
    } catch {
      return getDefaultSave();
    }
  }

  function writeSave(data) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {}
  }

  function resetSave() {
    const fresh = getDefaultSave();
    writeSave(fresh);
    return fresh;
  }

  window.AeroBistro.Save = { getDefaultSave, loadSave, writeSave, resetSave };
})();
