/**
 * बचपना.इन — Home Page Controller (v1.1)
 * Upgrades in v1.1:
 *   - Room code join now silently detects the real active game via Presence
 *   - Shows helpful inline hint and friendly messages when room is missing/offline
 */
(function () {
  const i18n = window.BACHPANA_I18N;
  const ui = window.BACHPANA_UI;
  const cfg = window.BACHPANA_CONFIG;

  function renderGames() {
    const grid = document.getElementById('home-games-grid');
    if (!grid) return;
    grid.innerHTML = cfg.GAMES.map((g, idx) => `
      <a href="${g.path}" class="paper-card game-card anim-fade-up" style="animation-delay:${idx * 0.05}s">
        <div class="game-card-poster-wrap">
          <img src="${g.image}" alt="${ui.esc(i18n.pick(g.name))}" class="game-card-poster" loading="eager" width="360" height="210" />
        </div>
        <div class="game-card-meta">
          <span class="chip ${g.chipColor}">${ui.esc(i18n.pick(g.tag))}</span>
          <span class="player-count-meta">${ui.esc(i18n.t('playersRange', { min: g.minPlayers, max: g.maxPlayers }))}</span>
        </div>
        <h3>${ui.esc(i18n.pick(g.name))}</h3>
        <p>${ui.esc(i18n.pick(g.desc))}</p>
        <span class="btn btn-primary btn-sm game-card-cta">${ui.esc(i18n.t('playNow'))}</span>
      </a>
    `).join('');
  }

  function updateJoinHint() {
    const hint = document.getElementById('home-join-hint');
    if (!hint) return;
    hint.textContent = i18n.lang === 'hi'
      ? 'कोड जिस गेम का होगा, अपने आप वही गेम खुलेगा।'
      : 'Code jis game ka hoga, apne aap wahi game khulega.';
  }

  function initHome() {
    ui.renderHeader(true);
    i18n.applyDom();
    renderGames();
    updateJoinHint();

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

    if (joinBtn && codeInput) {
      let joining = false;
      const goJoin = async () => {
        if (joining) return;
        const code = codeInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code.length < 4) {
          ui.toast(i18n.t('invalidCode'), 'error');
          codeInput.focus();
          return;
        }
        if (!window.BACHPANA_ROOM || typeof window.BACHPANA_ROOM.findRoomGame !== 'function') {
          ui.toast(i18n.t('sdkMissing'), 'error');
          return;
        }
        window.BACHPANA_AUDIO.click();
        joining = true;
        joinBtn.disabled = true;
        joinBtn.textContent = i18n.lang === 'hi' ? 'खोज रहे हैं...' : 'Khoj rahe hain...';

        const res = await window.BACHPANA_ROOM.findRoomGame(code);
        if (res.ok && res.game) {
          const gName = i18n.pick(res.game.name);
          ui.toast(
            i18n.lang === 'hi'
              ? `"${gName}" रूम मिल गया — जुड़ रहे हैं...`
              : `"${gName}" room mil gaya — jud rahe hain...`,
            'success',
            1800
          );
          setTimeout(() => {
            window.location.href = `${res.game.path}?room=${encodeURIComponent(res.code)}`;
          }, 350);
          return;
        }

        joining = false;
        joinBtn.disabled = false;
        joinBtn.textContent = i18n.t('joinRoom');
        const hi = i18n.lang === 'hi';
        if (res.error === 'NOT_CONFIGURED') {
          ui.toast(hi ? 'Supabase सेटअप पूरा नहीं है।' : 'Supabase setup poora nahi hai.', 'error');
        } else if (res.error === 'SDK_MISSING') {
          ui.toast(i18n.t('sdkMissing'), 'error');
        } else if (res.error === 'GAME_UNKNOWN') {
          ui.toast(
            hi
              ? 'यह रूम पुराने पेज पर खुला है — होस्ट को रीफ़्रेश करने बोलें या सीधे गेम कार्ड से जुड़ें।'
              : 'Yeh room purane page par khula hai — host ko refresh karne bolein ya seedhe game card se judein.',
            'error',
            4000
          );
        } else if (res.error === 'ROOM_NOT_FOUND') {
          ui.toast(
            hi
              ? 'यह रूम कोड अभी लाइव नहीं है। कोड जाँचें या नया रूम बनाएँ।'
              : 'Yeh room code abhi live nahi hai. Code jaanchein ya naya room banayein.',
            'error',
            3600
          );
        } else {
          ui.toast(
            hi
              ? 'कनेक्शन धीमा है, कृपया दोबारा कोशिश करें।'
              : 'Connection dheema hai, kripya dobara koshish karein.',
            'error'
          );
        }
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
      updateJoinHint();
      if (setupWrap) {
        setupWrap.innerHTML = window.isSupabaseConfigured() ? '' : ui.renderSetupNoticeHtml('NOT_CONFIGURED');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initHome);
})();
