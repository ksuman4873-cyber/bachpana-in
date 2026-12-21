/**
 * बचपना.इन — Antakshari-Quiz (v2 Multiplayer Music Buzzer)
 */
(function () {
  const i18n = window.BACHPANA_I18N;
  const ui = window.BACHPANA_UI;
  const room = window.BACHPANA_ROOM;
  const sfx = window.BACHPANA_AUDIO;
  const meta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === 'antakshari-quiz');

  const PROMPTS = [
    { letter: 'म', hint: ['माँ तुझे सलाम', 'महबूब मेरे', 'मुसाफ़िर हूँ यारों'] },
    { letter: 'क', hint: ['कल हो ना हो', 'काला चश्मा', 'कभी ख़ुशी कभी ग़म'] },
    { letter: 'द', hint: ['दिल चाहता है', 'दीवानी मस्तानी', 'दम मारो दम'] },
    { letter: 'स', hint: ['सूरज हुआ मद्धम', 'सौ आसमान', 'सावन में'] },
    { letter: 'त', hint: ['तुम ही हो', 'तारे ज़मीन पर', 'तुझे देखा तो'] },
    { letter: 'प', hint: ['पहला नशा', 'प्यार किया तो डरना क्या', 'परदेसिया'] }
  ];

  let state = null;
  let mySong = '';

  function broadcastState() {
    if (room.isHost() && state) room.send('game_state', { state });
  }

  function pickPrompt() {
    return PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
  }

  function startMatch(players) {
    const scores = {};
    players.forEach((p) => { scores[p.id] = 0; });
    state = {
      round: 1,
      prompt: pickPrompt(),
      buzzedBy: null,
      buzzedId: null,
      submittedSong: '',
      players: players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })),
      scores
    };
    mySong = '';
    broadcastState();
    render();
  }

  function nextRound() {
    if (!state) return;
    state.round += 1;
    state.prompt = pickPrompt();
    state.buzzedBy = null;
    state.buzzedId = null;
    state.submittedSong = '';
    mySong = '';
    broadcastState();
    render();
  }

  function render() {
    const area = shell.getPlayArea();
    if (!area || !state) return;
    const hi = i18n.lang === 'hi';
    const isHost = room.isHost();
    const sorted = [...state.players].sort((a, b) => (state.scores[b.id] || 0) - (state.scores[a.id] || 0));

    area.innerHTML = `
      <div class="paper-card anim-fade-up" style="max-width:720px;margin:0 auto;text-align:center;">
        <span class="chip chip-yellow">${hi ? 'राउंड' : 'Round'} ${state.round}</span>
        <h2 style="margin:12px 0 6px;font-family:var(--font-display);font-size:1.55rem;">
          ${hi ? `अक्षर '${state.prompt.letter}' से शुरू होने वाला गाना बताओ!` : `Akshar '${state.prompt.letter}' se shuru hone wala gaana batao!`}
        </h2>
        <div class="mt-2">
          <button type="button" id="aq-buzzer-btn" class="btn btn-yellow btn-lg" style="max-width:300px;margin:0 auto;" ${state.buzzedId ? 'disabled' : ''}>
            🔔 ${i18n.t('buzzerBtn')}
          </button>
        </div>
        ${state.buzzedBy ? `
          <div class="setup-banner mt-2" style="background:#eef4fc;border-color:#93c5fd;color:#1e3a8a;">
            <strong>${ui.esc(state.buzzedBy)}</strong> ${hi ? 'ने सबसे पहले बज़र दबाया!' : 'ne sabse pehle buzzer dabaya!'}
            ${state.submittedSong ? `<div class="mt-1">🎵 "${ui.esc(state.submittedSong)}"</div>` : ''}
          </div>
        ` : ''}
        <div class="flex flex-wrap justify-center gap-1 mt-2">
          ${state.prompt.hint.map((s) => `<button type="button" class="btn btn-sm aq-hint-btn" data-song="${ui.esc(s)}">${ui.esc(s)}</button>`).join('')}
        </div>
        <div class="input-group mt-2" style="max-width:460px;margin:14px auto 0;">
          <input id="aq-song-in" class="text-input" value="${ui.esc(mySong)}" placeholder="${i18n.t('songInputPh')}" />
          <button type="button" id="aq-song-send" class="btn btn-primary btn-sm">${hi ? 'भेजें' : 'Bhejein'}</button>
        </div>
        ${isHost ? `
          <div class="flex flex-wrap justify-center gap-1 mt-2">
            ${state.buzzedId ? `<button type="button" id="aq-award-btn" class="btn btn-green btn-sm">${i18n.t('givePoint')}</button>` : ''}
            <button type="button" id="aq-next-btn" class="btn btn-sm">${i18n.t('nextRound')} →</button>
          </div>
        ` : ''}
        <table class="score-table mt-2">
          <tbody>
            ${sorted.map((p, idx) => `
              <tr class="${idx === 0 ? 'winner-row' : ''}">
                <td>${idx === 0 ? '🥇' : '#' + (idx + 1)} ${ui.esc(p.avatar)} ${ui.esc(p.name)}</td>
                <td style="text-align:right;"><strong>${state.scores[p.id] || 0}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    const bz = document.getElementById('aq-buzzer-btn');
    if (bz) bz.addEventListener('click', () => {
      sfx.schoolBell();
      room.send('player_action', { kind: 'aq_buzz', name: room.getProfile().name });
    });
    const sin = document.getElementById('aq-song-in');
    if (sin) sin.addEventListener('input', () => { mySong = sin.value; });
    const sbtn = document.getElementById('aq-song-send');
    if (sbtn) sbtn.addEventListener('click', () => {
      if (!mySong.trim()) return;
      sfx.click();
      room.send('player_action', { kind: 'aq_song', song: mySong.trim() });
    });
    area.querySelectorAll('.aq-hint-btn').forEach((b) => {
      b.addEventListener('click', () => {
        mySong = b.getAttribute('data-song');
        if (sin) sin.value = mySong;
        room.send('player_action', { kind: 'aq_song', song: mySong });
      });
    });
    const aw = document.getElementById('aq-award-btn');
    if (aw) aw.addEventListener('click', () => {
      if (!state.buzzedId) return;
      state.scores[state.buzzedId] = (state.scores[state.buzzedId] || 0) + 10;
      sfx.win();
      nextRound();
    });
    const nx = document.getElementById('aq-next-btn');
    if (nx) nx.addEventListener('click', () => { sfx.click(); nextRound(); });
  }

  const shell = ui.initGamePageShell({
    gameMeta: meta,
    extraSettingsHtml: () => `<p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">${i18n.lang === 'hi' ? 'गाना बताओ, बज़र दबाओ और +10 पॉइंट्स जीतो!' : 'Gaana batao, buzzer dabao aur +10 points jeeto!'}</p>`,
    onStartGame: (players) => startMatch(players),
    onSyncState: () => state,
    onEvent: (ev, payload) => {
      if (ev === 'game_state' && payload.state) {
        state = payload.state;
        render();
      } else if (ev === 'state_snapshot' && payload.state && payload.targetId === room.getProfile().id) {
        state = payload.state;
        render();
      } else if (ev === 'player_action' && room.isHost() && state) {
        if (payload.kind === 'aq_buzz' && !state.buzzedId) {
          state.buzzedId = payload._from;
          state.buzzedBy = payload.name || 'Player';
          broadcastState();
          render();
        } else if (payload.kind === 'aq_song' && payload.song) {
          state.submittedSong = String(payload.song).slice(0, 80);
          broadcastState();
          render();
        }
      }
    }
  });

  i18n.onChange(() => { if (state) render(); });
})();
