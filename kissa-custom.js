/**
 * बचपना.इन — Custom Kissa Sawal Manager (v2)
 * Saves custom inside-joke questions in localStorage & syncs with room via broadcast.
 */
(function () {
  const STORE_KEY = 'bachpana_custom_kissa_q';

  function loadCustom() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveCustom(arr) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(arr.slice(0, 50)));
    } catch (_) {}
  }

  function addCustom(text) {
    const clean = String(text || '').trim().slice(0, 140);
    if (!clean) return loadCustom();
    const list = loadCustom();
    if (!list.includes(clean)) {
      list.unshift(clean);
      saveCustom(list);
    }
    return list;
  }

  function mountWidget(containerId) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    const i18n = window.BACHPANA_I18N;
    const list = loadCustom();
    wrap.innerHTML = `
      <div class="custom-q-box mt-2">
        <label class="field-label" for="bp-custom-q-input">${i18n.t('customQTitle')}</label>
        <div class="input-group">
          <input id="bp-custom-q-input" class="text-input" maxlength="140" placeholder="${i18n.t('customQPh')}" />
          <button type="button" id="bp-custom-q-btn" class="btn btn-yellow btn-sm">${i18n.t('customQAdd')}</button>
        </div>
        <p id="bp-custom-q-count" class="room-hint">${i18n.t('customQCount', { n: list.length })}</p>
      </div>
    `;
    const btn = document.getElementById('bp-custom-q-btn');
    const inp = document.getElementById('bp-custom-q-input');
    const cnt = document.getElementById('bp-custom-q-count');
    const submit = () => {
      const val = inp.value.trim();
      if (!val) return;
      const updated = addCustom(val);
      inp.value = '';
      cnt.textContent = i18n.t('customQCount', { n: updated.length });
      if (window.BACHPANA_ROOM && window.BACHPANA_ROOM.getCode()) {
        window.BACHPANA_ROOM.send('player_action', { kind: 'custom_kissa_q', text: val });
      }
      window.BACHPANA_UI && window.BACHPANA_UI.toast(
        i18n.lang === 'hi' ? 'कस्टम सवाल जुड़ गया!' : 'Custom sawal jud gaya!',
        'success',
        1800
      );
    };
    btn.addEventListener('click', submit);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  }

  window.BACHPANA_CUSTOM_KISSA = { loadCustom, addCustom, mountWidget };
})();
