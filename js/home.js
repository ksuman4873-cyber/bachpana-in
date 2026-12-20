/**
 * बचपना.इन — Home Page Controller
 */
(function () {
  const i18n = window.BACHPANA_I18N;
  const ui = window.BACHPANA_UI;
  const cfg = window.BACHPANA_CONFIG;

  function renderGames() {
    const grid = document.getElementById('home-games-grid');
    if (!grid) return;
    grid.innerHTML = cfg.GAMES.map((g, idx) => `
      <a href="${g.path}" class="paper-card game-card anim-fade-up" style="animation-delay:${idx * 0.06}s">
        <img src="${g.image}" alt="${ui.esc(i18n.pick(g.name))}" class="game-card-poster" loading="eager" width="360" height="210" />
        <div class="game-card-meta">
          <span class="chip ${g.chipColor}">${ui.esc(i18n.pick(g.tag))}</span>
          <span>👥 ${ui.esc(i18n.t('playersRange', { min: g.minPlayers, max: g.maxPlayers }))}</span>
        </div>
        <h3>${ui.esc(i18n.pick(g.name))}</h3>
        <p>${ui.esc(i18n.pick(g.desc))}</p>
        <span class="btn btn-primary btn-sm" style="width:100%;">${ui.esc(i18n.t('playNow'))}</span>
      </a>
    `).join('');
  }

  function initHome() {
    ui.renderHeader(true);
    i18n.applyDom();
    renderGames();

    const setupWrap = document.getElementById('home-setup-wrap');
    if (setupWrap) {
      setupWrap.innerHTML = window.isSupabaseConfigured() ? '' : ui.renderSetupNoticeHtml('NOT_CONFIGURED');
    }

    const codeInput = document.getElementById('home-room-code');
    const gameSelect = document.getElementById('home-game-select');
    const joinBtn = document.getElementById('home-join-btn');
    const createBtn = document.getElementById('home-quick-create');

    function populateSelect() {
      if (!gameSelect) return;
      const prev = gameSelect.value;
      gameSelect.innerHTML = cfg.GAMES.map((g) => `<option value="${g.path}">${ui.esc(i18n.pick(g.name))}</option>`).join('');
      if (prev) gameSelect.value = prev;
    }
    populateSelect();

    if (joinBtn && codeInput && gameSelect) {
      const goJoin = () => {
        const code = codeInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code.length < 4) {
          ui.toast(i18n.t('invalidCode'), 'error');
          codeInput.focus();
          return;
        }
        window.BACHPANA_AUDIO.click();
        window.location.href = `${gameSelect.value}?room=${encodeURIComponent(code)}`;
      };
      joinBtn.addEventListener('click', goJoin);
      codeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') goJoin(); });
    }

    if (createBtn && gameSelect) {
      createBtn.addEventListener('click', () => {
        window.BACHPANA_AUDIO.click();
        window.location.href = gameSelect.value;
      });
    }

    i18n.onChange(() => {
      ui.renderHeader(true);
      i18n.applyDom();
      renderGames();
      populateSelect();
      if (setupWrap) {
        setupWrap.innerHTML = window.isSupabaseConfigured() ? '' : ui.renderSetupNoticeHtml('NOT_CONFIGURED');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initHome);
})();
