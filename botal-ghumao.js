(function () {
  const i18n = window.BACHPANA_I18N, ui = window.BACHPANA_UI, room = window.BACHPANA_ROOM, sfx = window.BACHPANA_AUDIO;
  const meta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === 'botal-ghumao');
  let state = null, qDraft = '', aDraft = '', spinning = false;

  function broadcast() { if (room.isHost() && state) room.send('game_state', { state }); }

  function startMatch(players) {
    const scores = {}; players.forEach((p) => { scores[p.id] = 0; });
    const target = players[Math.floor(Math.random() * players.length)];
    state = {
      round: 1,
      players: players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })),
      targetId: target ? target.id : null,
      targetName: target ? target.name : '',
      questions: [],
      answer: null,
      scores
    };
    qDraft = ''; aDraft = ''; broadcast(); render();
  }

  function spinBottle() {
    if (!room.isHost() || !state || !state.players.length) return;
    spinning = true; render();
    sfx.schoolBell();
    setTimeout(() => {
      const target = state.players[Math.floor(Math.random() * state.players.length)];
      state.round += 1;
      state.targetId = target.id;
      state.targetName = target.name;
      state.questions = [];
      state.answer = null;
      spinning = false;
      broadcast();
      render();
    }, 1150);
  }

  function render() {
    const area = shell.getPlayArea(); if (!area || !state) return;
    const hi = i18n.lang === 'hi';
    const me = room.getProfile();
    const isTarget = state.targetId === me.id;
    const isHost = room.isHost();

    area.innerHTML = `
      <div class="paper-card anim-pop" style="max-width:780px;margin:0 auto;text-align:center;">
        <div class="flex items-center justify-between flex-wrap gap-1 mb-2">
          <span class="chip chip-blue">${hi ? 'राउंड' : 'Round'} ${state.round}</span>
          <span class="chip chip-yellow">${hi ? 'जवाब देगा' : 'Target'}: <strong>${ui.esc(state.targetName || '-')}</strong></span>
        </div>
        <div style="font-size:4.2rem;margin:10px 0;" class="${spinning ? 'bottle-spin-anim' : ''}">🍾</div>
        ${isHost ? `<button type="button" id="bg-spin-btn" class="btn btn-yellow btn-sm mb-2">🍾 ${i18n.t('spinBottle')}</button>` : ''}

        <div class="lobby-layout" style="text-align:left;">
          <div class="paper-card" style="padding:16px;">
            <label class="field-label">${i18n.t('askQuestion')}</label>
            <div class="input-group">
              <input id="bg-q-in" class="text-input" value="${ui.esc(qDraft)}" placeholder="${i18n.t('questionPh')}" />
              <button type="button" id="bg-q-send" class="btn btn-primary btn-sm">${hi ? 'भेजें' : 'Send'}</button>
            </div>
            <div class="mt-2">
              ${state.questions.map((q) => `<div class="player-row mt-1"><span><strong>${ui.esc(q.by)}:</strong> ${ui.esc(q.text)}</span></div>`).join('')}
            </div>
          </div>

          <div class="paper-card" style="padding:16px;">
            <label class="field-label">${hi ? 'जवाब बॉक्स' : 'Answer Box'}</label>
            ${isTarget ? `
              <div class="input-group">
                <input id="bg-a-in" class="text-input" value="${ui.esc(aDraft)}" placeholder="${i18n.t('answerPh')}" />
                <button type="button" id="bg-a-send" class="btn btn-green btn-sm">${i18n.t('sendAnswer')}</button>
              </div>
            ` : `<p class="room-hint">${hi ? `केवल <strong>${ui.esc(state.targetName)}</strong> ही जवाब लिख सकते हैं।` : `Sirf <strong>${ui.esc(state.targetName)}</strong> hi jawab likh sakte hain.`}</p>`}
            ${state.answer ? `
              <div class="setup-banner mt-2" style="background:#eef4fc;border-color:#93c5fd;color:#1e3a8a;">
                <strong>${ui.esc(state.answer.by)}:</strong> ${ui.esc(state.answer.text)}
              </div>
              ${isHost ? `<button type="button" id="bg-award-btn" class="btn btn-green btn-sm mt-1">${i18n.t('givePoint')} ⭐</button>` : ''}
            ` : ''}
          </div>
        </div>
      </div>`;

    const sp = document.getElementById('bg-spin-btn'); if (sp) sp.addEventListener('click', spinBottle);
    const qi = document.getElementById('bg-q-in'), qs = document.getElementById('bg-q-send');
    if (qi) qi.addEventListener('input', () => { qDraft = qi.value; });
    if (qs && qi) qs.addEventListener('click', () => {
      if (!qi.value.trim()) return;
      sfx.click();
      room.send('player_action', { kind: 'bg_q', text: qi.value.trim(), by: me.name });
      qDraft = '';
    });
    const ai = document.getElementById('bg-a-in'), as = document.getElementById('bg-a-send');
    if (ai) ai.addEventListener('input', () => { aDraft = ai.value; });
    if (as && ai) as.addEventListener('click', () => {
      if (!isTarget || !ai.value.trim()) return;
      sfx.win();
      room.send('player_action', { kind: 'bg_a', text: ai.value.trim(), by: me.name });
      aDraft = '';
    });
    const aw = document.getElementById('bg-award-btn');
    if (aw) aw.addEventListener('click', () => {
      if (!state.targetId) return;
      state.scores[state.targetId] = (state.scores[state.targetId] || 0) + 10;
      spinBottle();
    });
  }

  const shell = ui.initGamePageShell({
    gameMeta: meta,
    extraSettingsHtml: () => `<p style="margin:0;color:var(--ink-muted);">${i18n.lang === 'hi' ? 'सवाल सब पूछें, जवाब सिर्फ़ चुने गए खिलाड़ी का।' : 'Sawaal sab poochein, jawab sirf chune gaye ka.'}</p>`,
    onStartGame: (p) => startMatch(p),
    onSyncState: () => state,
    onEvent: (ev, payload) => {
      if (ev === 'game_state' && payload.state) { state = payload.state; render(); }
      else if (ev === 'state_snapshot' && payload.state && payload.targetId === room.getProfile().id) { state = payload.state; render(); }
      else if (ev === 'player_action' && room.isHost() && state) {
        if (payload.kind === 'bg_q') { state.questions.push({ by: payload.by || 'Friend', text: String(payload.text || '').slice(0, 140) }); broadcast(); render(); }
        else if (payload.kind === 'bg_a' && payload._from === state.targetId) { state.answer = { by: payload.by || state.targetName, text: String(payload.text || '').slice(0, 180) }; broadcast(); render(); }
      }
    }
  });
  i18n.onChange(() => { if (state) render(); });
})();
