(function () {
  const i18n = window.BACHPANA_I18N, ui = window.BACHPANA_UI, room = window.BACHPANA_ROOM, sfx = window.BACHPANA_AUDIO;
  const meta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === 'antakshari-quiz');
  const LETTERS = ['अ','क','ग','च','ज','त','द','न','प','ब','भ','म','य','र','ल','व','स','ह'];
  const HINTS = {
    'म': ['माँ तुझे सलाम', 'महबूब मेरे', 'मुसाफ़िर हूँ यारों'],
    'क': ['कल हो ना हो', 'काला चश्मा', 'कभी ख़ुशी कभी ग़म'],
    'द': ['दिल चाहता है', 'दीवानी मस्तानी', 'दम मारो दम'],
    'स': ['सूरज हुआ मद्धम', 'सौ आसमान', 'सावन में'],
    'त': ['तुम ही हो', 'तारे ज़मीन पर', 'तुझे देखा तो'],
    'प': ['पहला नशा', 'परदेसिया', 'प्यार किया तो डरना क्या'],
    'अ': ['अगर तुम साथ हो', 'अपना बना ले', 'अखियाँ'],
    'र': ['रातां लम्बियाँ', 'रंग दे बसंती', 'रब ने बना दी जोड़ी']
  };
  let state = null, mySong = '';
  function broadcastState() { if (room.isHost() && state) room.send('game_state', { state }); }
  function pickLetter() { return LETTERS[Math.floor(Math.random() * LETTERS.length)]; }
  function startMatch(players) {
    const scores = {}; players.forEach((p) => { scores[p.id] = 0; });
    state = { round: 1, letter: pickLetter(), buzzedBy: null, buzzedId: null, submittedSong: '', players: players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })), scores };
    mySong = ''; broadcastState(); render();
  }
  function nextRound(customLetter) {
    if (!state) return;
    state.round += 1; state.letter = (customLetter && customLetter.trim()) ? customLetter.trim().slice(0,2) : pickLetter();
    state.buzzedBy = null; state.buzzedId = null; state.submittedSong = ''; mySong = ''; broadcastState(); render();
  }
  function render() {
    const area = shell.getPlayArea(); if (!area || !state) return;
    const hi = i18n.lang === 'hi', isHost = room.isHost();
    const hints = HINTS[state.letter] || [];
    const sorted = [...state.players].sort((a,b) => (state.scores[b.id]||0) - (state.scores[a.id]||0));
    area.innerHTML = `
      <div class="paper-card anim-fade-up" style="max-width:720px;margin:0 auto;text-align:center;">
        <span class="chip chip-yellow">${hi ? 'राउंड' : 'Round'} ${state.round}</span>
        <h2 style="margin:10px 0 6px;font-family:var(--font-display);font-size:1.65rem;">
          ${hi ? `अक्षर '${ui.esc(state.letter)}' से गाना बताओ!` : `Akshar '${ui.esc(state.letter)}' se gaana batao!`}
        </h2>
        ${isHost ? `<div class="input-group" style="max-width:300px;margin:8px auto 12px;">
          <input id="aq-custom-l" class="text-input" maxlength="2" placeholder="${hi ? 'अपना अक्षर' : 'Custom akshar'}" />
          <button type="button" id="aq-set-l" class="btn btn-sm btn-primary">${hi ? 'सेट' : 'Set'}</button>
        </div>` : ''}
        <button type="button" id="aq-buzzer-btn" class="btn btn-yellow btn-lg" style="max-width:300px;margin:0 auto;" ${state.buzzedId ? 'disabled' : ''}>🔔 ${i18n.t('buzzerBtn')}</button>
        ${state.buzzedBy ? `<div class="setup-banner mt-2" style="background:#eef4fc;border-color:#93c5fd;color:#1e3a8a;"><strong>${ui.esc(state.buzzedBy)}</strong> ${hi ? 'ने बज़र दबाया!' : 'ne buzzer dabaya!'}${state.submittedSong ? `<div class="mt-1">🎵 "${ui.esc(state.submittedSong)}"</div>` : ''}</div>` : ''}
        ${hints.length ? `<div class="flex flex-wrap justify-center gap-1 mt-2">${hints.map((s) => `<button type="button" class="btn btn-sm aq-hint-btn" data-song="${ui.esc(s)}">${ui.esc(s)}</button>`).join('')}</div>` : ''}
        <div class="input-group mt-2" style="max-width:440px;margin:14px auto 0;">
          <input id="aq-song-in" class="text-input" value="${ui.esc(mySong)}" placeholder="${i18n.t('songInputPh')}" />
          <button type="button" id="aq-song-send" class="btn btn-primary btn-sm">${hi ? 'भेजें' : 'Bhejein'}</button>
        </div>
        ${isHost ? `<div class="flex flex-wrap justify-center gap-1 mt-2">${state.buzzedId ? `<button type="button" id="aq-award-btn" class="btn btn-green btn-sm">${i18n.t('givePoint')}</button>` : ''}<button type="button" id="aq-next-btn" class="btn btn-sm">${i18n.t('nextRound')} →</button></div>` : ''}
        <table class="score-table mt-2"><tbody>${sorted.map((p,i) => `<tr class="${i===0?'winner-row':''}"><td>${i===0?'🥇':'#'+(i+1)} ${ui.esc(p.avatar)} ${ui.esc(p.name)}</td><td style="text-align:right;"><strong>${state.scores[p.id]||0}</strong></td></tr>`).join('')}</tbody></table>
      </div>`;
    const bz = document.getElementById('aq-buzzer-btn'); if (bz) bz.addEventListener('click', () => { sfx.schoolBell(); room.send('player_action', { kind: 'aq_buzz', name: room.getProfile().name }); });
    const sin = document.getElementById('aq-song-in'); if (sin) sin.addEventListener('input', () => { mySong = sin.value; });
    const sbtn = document.getElementById('aq-song-send'); if (sbtn) sbtn.addEventListener('click', () => { if (!mySong.trim()) return; sfx.click(); room.send('player_action', { kind: 'aq_song', song: mySong.trim() }); });
    area.querySelectorAll('.aq-hint-btn').forEach((b) => b.addEventListener('click', () => { mySong = b.getAttribute('data-song'); room.send('player_action', { kind: 'aq_song', song: mySong }); }));
    const aw = document.getElementById('aq-award-btn'); if (aw) aw.addEventListener('click', () => { if (!state.buzzedId) return; state.scores[state.buzzedId] = (state.scores[state.buzzedId]||0)+10; sfx.win(); nextRound(); });
    const nx = document.getElementById('aq-next-btn'); if (nx) nx.addEventListener('click', () => { sfx.click(); nextRound(); });
    const sl = document.getElementById('aq-set-l'), cli = document.getElementById('aq-custom-l');
    if (sl && cli) sl.addEventListener('click', () => { if (!cli.value.trim()) return; state.letter = cli.value.trim().slice(0,2); state.buzzedBy = null; state.buzzedId = null; state.submittedSong = ''; broadcastState(); render(); });
  }
  const shell = ui.initGamePageShell({
    gameMeta: meta,
    extraSettingsHtml: () => `<p style="margin:0;color:var(--ink-muted);">${i18n.lang === 'hi' ? 'होस्ट कोई भी अक्षर चुन सकता है।' : 'Host koi bhi akshar chun sakta hai.'}</p>`,
    onStartGame: (p) => startMatch(p), onSyncState: () => state,
    onEvent: (ev, payload) => {
      if (ev === 'game_state' && payload.state) { state = payload.state; render(); }
      else if (ev === 'state_snapshot' && payload.state && payload.targetId === room.getProfile().id) { state = payload.state; render(); }
      else if (ev === 'player_action' && room.isHost() && state) {
        if (payload.kind === 'aq_buzz' && !state.buzzedId) { state.buzzedId = payload._from; state.buzzedBy = payload.name || 'Player'; broadcastState(); render(); }
        else if (payload.kind === 'aq_song' && payload.song) { state.submittedSong = String(payload.song).slice(0,80); broadcastState(); render(); }
      }
    }
  });
  i18n.onChange(() => { if (state) render(); });
})();
