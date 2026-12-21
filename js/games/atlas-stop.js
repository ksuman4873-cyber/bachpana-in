(function () {
  const i18n = window.BACHPANA_I18N, ui = window.BACHPANA_UI, room = window.BACHPANA_ROOM, sfx = window.BACHPANA_AUDIO;
  const meta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === 'atlas-stop');
  const LETTERS = ['अ','आ','इ','उ','क','ख','ग','घ','च','छ','ज','झ','ट','ठ','ड','त','थ','द','ध','न','प','फ','ब','भ','म','य','र','ल','व','श','स','ह'];
  let state = null, draft = { place: '', animal: '', thing: '', name: '' }, submitted = false;
  function broadcastState() { if (room.isHost() && state) room.send('game_state', { state }); }
  function startMatch(players) {
    const scores = {}; players.forEach((p) => { scores[p.id] = 0; });
    state = { round: 1, letter: LETTERS[Math.floor(Math.random() * LETTERS.length)], players: players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })), scores, entries: {}, stoppedBy: null };
    draft = { place: '', animal: '', thing: '', name: '' }; submitted = false; broadcastState(); render();
  }
  function nextRound(customLetter) {
    if (!state) return;
    state.round += 1;
    state.letter = (customLetter && customLetter.trim()) ? customLetter.trim().slice(0, 2) : LETTERS[Math.floor(Math.random() * LETTERS.length)];
    state.entries = {}; state.stoppedBy = null; draft = { place: '', animal: '', thing: '', name: '' }; submitted = false; broadcastState(); render();
  }
  function render() {
    const area = shell.getPlayArea(); if (!area || !state) return;
    const hi = i18n.lang === 'hi', isHost = room.isHost();
    area.innerHTML = `
      <div class="paper-card anim-fade-up" style="max-width:760px;margin:0 auto;">
        <div class="flex items-center justify-between flex-wrap gap-1 mb-2">
          <span class="chip chip-blue">${hi ? 'राउंड' : 'Round'} ${state.round}</span>
          <span class="chip chip-yellow" style="font-size:1.18rem;padding:6px 18px;">${hi ? 'अक्षर' : 'Akshar'}: <strong>${ui.esc(state.letter)}</strong></span>
        </div>
        ${isHost ? `<div class="input-group mb-2" style="max-width:340px;">
          <input id="as-custom-letter" class="text-input" maxlength="2" placeholder="${hi ? 'अपना अक्षर चुनें' : 'Custom akshar'}" />
          <button type="button" id="as-set-letter" class="btn btn-sm btn-primary">${hi ? 'बदलें' : 'Badlein'}</button>
        </div>` : ''}
        <div class="np-fields-grid">
          <div class="np-field"><label>${hi ? '📍 जगह' : '📍 Jagah'}</label><input id="as-place" class="text-input" value="${ui.esc(draft.place)}" ${submitted ? 'disabled' : ''} placeholder="${ui.esc(state.letter)}..." /></div>
          <div class="np-field"><label>${hi ? '🐾 जानवर' : '🐾 Janwar'}</label><input id="as-animal" class="text-input" value="${ui.esc(draft.animal)}" ${submitted ? 'disabled' : ''} placeholder="${ui.esc(state.letter)}..." /></div>
          <div class="np-field"><label>${hi ? '🎁 चीज़' : '🎁 Cheez'}</label><input id="as-thing" class="text-input" value="${ui.esc(draft.thing)}" ${submitted ? 'disabled' : ''} placeholder="${ui.esc(state.letter)}..." /></div>
          <div class="np-field"><label>${hi ? '🧑 नाम' : '🧑 Naam'}</label><input id="as-name" class="text-input" value="${ui.esc(draft.name)}" ${submitted ? 'disabled' : ''} placeholder="${ui.esc(state.letter)}..." /></div>
        </div>
        <div class="mt-2 flex flex-wrap gap-1 justify-center">
          <button type="button" id="as-stop-btn" class="btn btn-yellow btn-lg" ${submitted ? 'disabled' : ''}>${i18n.t('stopSubmit')}</button>
          ${isHost ? `<button type="button" id="as-next-btn" class="btn btn-primary">${i18n.t('nextRound')} →</button>` : ''}
        </div>
        ${state.stoppedBy ? `<p class="text-center mt-1" style="font-weight:700;color:var(--blue-ink);">🛑 ${ui.esc(state.stoppedBy)} ${hi ? 'ने STOP दबाया!' : 'ne STOP dabaya!'}</p>` : ''}
        <div class="mt-2 text-center"><strong>${hi ? 'सबमिट' : 'Submitted'}: ${Object.keys(state.entries).length}/${state.players.length}</strong></div>
      </div>`;
    ['place','animal','thing','name'].forEach((k) => { const el = document.getElementById('as-'+k); if (el) el.addEventListener('input', () => { draft[k] = el.value; }); });
    const stopBtn = document.getElementById('as-stop-btn');
    if (stopBtn) stopBtn.addEventListener('click', () => { if (submitted) return; submitted = true; sfx.schoolBell(); room.send('player_action', { kind: 'as_submit', entry: draft, name: room.getProfile().name }); render(); });
    const nextBtn = document.getElementById('as-next-btn');
    if (nextBtn) nextBtn.addEventListener('click', () => { sfx.click(); nextRound(); });
    const setBtn = document.getElementById('as-set-letter'), clIn = document.getElementById('as-custom-letter');
    if (setBtn && clIn) setBtn.addEventListener('click', () => { if (!clIn.value.trim()) return; state.letter = clIn.value.trim().slice(0,2); state.entries = {}; state.stoppedBy = null; submitted = false; broadcastState(); render(); });
  }
  const shell = ui.initGamePageShell({
    gameMeta: meta,
    extraSettingsHtml: () => `<p style="margin:0;color:var(--ink-muted);">${i18n.lang === 'hi' ? 'होस्ट कोई भी अक्षर चुन सकता है।' : 'Host koi bhi akshar chun sakta hai.'}</p>`,
    onStartGame: (p) => startMatch(p), onSyncState: () => state,
    onEvent: (ev, payload) => {
      if (ev === 'game_state' && payload.state) { if (state && payload.state.round !== state.round) { submitted = false; draft = { place: '', animal: '', thing: '', name: '' }; } state = payload.state; render(); }
      else if (ev === 'state_snapshot' && payload.state && payload.targetId === room.getProfile().id) { state = payload.state; render(); }
      else if (ev === 'player_action' && room.isHost() && state && payload.kind === 'as_submit') { state.entries[payload._from] = payload.entry; if (!state.stoppedBy) state.stoppedBy = payload.name || 'Player'; broadcastState(); render(); }
    }
  });
  i18n.onChange(() => { if (state) render(); });
})();
