/**
 * बचपना.इन — नाम-जगह-जानवर-चीज़ (Spinning letter, UTC timer, group voting)
 */
(function () {
  const i18n = window.BACHPANA_I18N;
  const ui = window.BACHPANA_UI;
  const room = window.BACHPANA_ROOM;
  const dev = window.BACHPANA_DEVICE;
  const sfx = window.BACHPANA_AUDIO;
  const meta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === 'naam-jagah');

  let npData = null;
  fetch('/data/np-categories.json').then((r) => r.json()).then((d) => { npData = d; }).catch(() => {});

  let settings = { pack: 'classic', letterMode: 'hi', secs: 60, totalRounds: 5 };
  let state = null;
  let timerHandle = null;
  let spinHandle = null;
  let myDraft = {};
  let submittedThisRound = false;

  function broadcastState() {
    if (room.isHost() && state) room.send('game_state', { state });
  }

  function clearTimers() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    if (spinHandle) { clearInterval(spinHandle); spinHandle = null; }
  }

  function startMatch(players) {
    if (!npData) {
      ui.toast('Loading categories...', 'error');
      return;
    }
    const scores = {};
    players.forEach((p) => { scores[p.id] = 0; });
    state = {
      phase: 'spinning',
      round: 0,
      totalRounds: settings.totalRounds,
      packKey: settings.pack,
      letterMode: settings.letterMode,
      roundSecs: settings.secs,
      categories: npData.packs[settings.pack].categories,
      letter: '?',
      timerEndUtc: 0,
      stoppedBy: null,
      players: players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })),
      scores,
      answers: {}, // { playerId: { catKey: text } }
      votes: {},   // { "catKey|targetId": { voterId: true/false } }
      roundPoints: {}
    };
    startRound();
  }

  function startRound() {
    state.round += 1;
    state.phase = 'spinning';
    state.answers = {};
    state.votes = {};
    state.roundPoints = {};
    state.stoppedBy = null;
    const pool = npData.letters[state.letterMode] || npData.letters.hi;
    state.letter = dev.cryptoShuffle(pool)[0];
    state.timerEndUtc = Date.now() + 2600;
    broadcastState();

    setTimeout(() => {
      if (!room.isHost() || !state || state.phase !== 'spinning') return;
      state.phase = 'writing';
      state.timerEndUtc = Date.now() + state.roundSecs * 1000;
      broadcastState();
    }, 2600);
  }

  function collectAnswersAndVote() {
    if (!room.isHost() || !state || state.phase !== 'writing') return;
    state.phase = 'voting';
    state.timerEndUtc = 0;
    broadcastState();
  }

  function normWord(w) {
    return String(w || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function isAnswerValid(catKey, targetId) {
    const raw = (state.answers[targetId] && state.answers[targetId][catKey]) || '';
    if (!normWord(raw)) return false;
    const vMap = state.votes[`${catKey}|${targetId}`] || {};
    let yes = 0, no = 0;
    Object.values(vMap).forEach((v) => { if (v) yes++; else no++; });
    // Friendly default: ties or zero votes count as valid
    return yes >= no;
  }

  function finalizeRoundPoints() {
    const delta = {};
    state.players.forEach((p) => { delta[p.id] = 0; });

    state.categories.forEach((cat) => {
      const freq = {};
      state.players.forEach((p) => {
        if (!isAnswerValid(cat.key, p.id)) return;
        const w = normWord(state.answers[p.id]?.[cat.key]);
        if (w) freq[w] = (freq[w] || 0) + 1;
      });
      state.players.forEach((p) => {
        if (!isAnswerValid(cat.key, p.id)) return;
        const w = normWord(state.answers[p.id]?.[cat.key]);
        if (!w) return;
        delta[p.id] += (freq[w] > 1 ? 5 : 10);
      });
    });

    state.players.forEach((p) => {
      state.scores[p.id] = (state.scores[p.id] || 0) + delta[p.id];
    });
    state.roundPoints = delta;
    state.phase = 'result';
    broadcastState();
  }

  function submitMyAnswers() {
    if (submittedThisRound) return;
    submittedThisRound = true;
    const payloadAns = {};
    state.categories.forEach((c) => {
      const el = document.getElementById(`np-in-${c.key}`);
      payloadAns[c.key] = el ? el.value.trim().slice(0, 40) : (myDraft[c.key] || '');
    });
    room.send('player_action', { kind: 'submit_answers', answers: payloadAns });
  }

  let lastRenderedKey = '';

  function render() {
    clearTimers();
    const area = shell.getPlayArea();
    if (!area || !state) return;
    const hi = i18n.lang === 'hi';
    const me = room.getProfile();
    const rKey = `${state.round}-${state.phase}`;
    if (rKey !== lastRenderedKey) {
      if (state.phase === 'writing') {
        myDraft = {};
        submittedThisRound = false;
        sfx.schoolBell();
      } else if (state.phase === 'voting') {
        sfx.whistle();
      } else if (state.phase === 'result') {
        sfx.correct();
      }
      lastRenderedKey = rKey;
    }

    if (state.phase === 'final') {
      shell.renderWinnerView({
        standings: state.players.map((p) => ({ ...p, score: state.scores[p.id] || 0 })),
        subtitle: hi ? `${state.totalRounds} राउंड कॉपी बैटल पूरे!` : `${state.totalRounds} round copy battle poore!`,
        onReplay: (players) => startMatch(players)
      });
      return;
    }

    const sortedBoard = [...state.players]
      .map((p) => ({ ...p, score: state.scores[p.id] || 0 }))
      .sort((a, b) => b.score - a.score);

    if (state.phase === 'spinning') {
      area.innerHTML = `
        <div class="paper-card text-center anim-fade-up">
          <span class="chip chip-blue">${hi ? 'राउंड' : 'Round'} ${state.round} / ${state.totalRounds}</span>
          <h2 style="font-family:var(--font-display);margin:10px 0 0;">${hi ? 'अक्षर घूम रहा है...' : 'Akshar ghoom raha hai...'}</h2>
          <div class="letter-wheel-wrap">
            <div id="np-disc" class="letter-disc spinning">?</div>
          </div>
          <p style="font-weight:700;color:var(--ink-muted);">${hi ? 'अपनी पेन और दिमाग़ तैयार रखो!' : 'Apni pen aur dimaag taiyaar rakho!'}</p>
        </div>
      `;
      const disc = document.getElementById('np-disc');
      const pool = (npData && npData.letters[state.letterMode]) || ['क', 'म', 'स', 'र'];
      let idx = 0;
      spinHandle = setInterval(() => {
        if (!disc) return;
        disc.textContent = pool[idx % pool.length];
        sfx.tick();
        idx++;
      }, 120);
      return;
    }

    if (state.phase === 'writing') {
      const doneCount = Object.keys(state.answers).length;
      area.innerHTML = `
        <div class="paper-card anim-fade-up">
          <div class="flex flex-wrap items-center justify-between gap-1 mb-2">
            <span class="chip chip-yellow" style="font-size:1.1rem;">${hi ? 'अक्षर:' : 'Letter:'} <strong style="font-size:1.35rem;margin-left:4px;">${ui.esc(state.letter)}</strong></span>
            <span class="chip chip-blue">${hi ? 'राउंड' : 'Round'} ${state.round}/${state.totalRounds}</span>
            <span id="np-timer" class="timer-pill">⏳ --</span>
          </div>
          ${state.stoppedBy ? `<div class="chip chip-red mb-1">✋ ${ui.esc(state.stoppedBy)} ${hi ? 'ने STOP दबाया — जल्दी भरो!' : 'ne STOP dabaya — jaldi bharo!'}</div>` : ''}
          <div class="np-fields-grid">
            ${state.categories.map((c) => `
              <div class="np-field">
                <label for="np-in-${c.key}">${ui.esc(i18n.pick(c))}</label>
                <input id="np-in-${c.key}" class="text-input" maxlength="40" value="${ui.esc(myDraft[c.key] || '')}" placeholder="${ui.esc(i18n.pick(c.placeholder))}" ${submittedThisRound ? 'disabled' : ''} />
              </div>
            `).join('')}
          </div>
          <div class="flex flex-wrap gap-1 mt-2">
            <button type="button" id="np-stop-btn" class="btn btn-danger btn-lg" ${submittedThisRound ? 'disabled' : ''}>
              ✋ ${submittedThisRound ? (hi ? 'जवाब लॉक हो गए!' : 'Jawab lock ho gaye!') : (hi ? 'लिख लिया — रुको! (STOP)' : 'Likh liya — Ruko! (STOP)')}
            </button>
          </div>
          <p class="mt-1 text-center" style="font-weight:700;color:var(--ink-muted);">
            ${hi ? `सबमिट किया: ${doneCount}/${state.players.length}` : `Submit kiya: ${doneCount}/${state.players.length}`}
          </p>
        </div>
      `;

      state.categories.forEach((c) => {
        const inp = document.getElementById(`np-in-${c.key}`);
        if (inp) {
          inp.addEventListener('input', () => { myDraft[c.key] = inp.value; });
          inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              const idx = state.categories.findIndex((x) => x.key === c.key);
              const nextCat = state.categories[idx + 1];
              if (nextCat) {
                document.getElementById(`np-in-${nextCat.key}`)?.focus();
              } else {
                document.getElementById('np-stop-btn')?.click();
              }
            }
          });
        }
      });

      const stopBtn = document.getElementById('np-stop-btn');
      if (stopBtn) stopBtn.addEventListener('click', () => {
        sfx.whistle();
        submitMyAnswers();
        room.send('player_action', { kind: 'stop_pressed', name: me.name });
        render();
      });

      const timerEl = document.getElementById('np-timer');
      const updateTimer = () => {
        const rem = Math.max(0, Math.ceil((state.timerEndUtc - Date.now()) / 1000));
        if (timerEl) {
          timerEl.textContent = `⏳ ${rem}s`;
          timerEl.classList.toggle('urgent', rem <= 5);
        }
        if (rem <= 5 && rem > 0) sfx.urgentTick();
        if (rem <= 0) {
          clearTimers();
          if (!submittedThisRound) submitMyAnswers();
          if (room.isHost()) {
            setTimeout(() => collectAnswersAndVote(), 650);
          }
        }
      };
      updateTimer();
      timerHandle = setInterval(updateTimer, 1000);
      return;
    }

    if (state.phase === 'voting') {
      area.innerHTML = `
        <div class="paper-card anim-fade-up">
          <div class="flex flex-wrap items-center justify-between gap-1 mb-2">
            <h3 style="margin:0;font-family:var(--font-display);color:var(--blue-ink);">
              🗳️ ${hi ? `सब मिलकर वोट करो (अक्षर: ${ui.esc(state.letter)})` : `Sab milkar vote karo (Letter: ${ui.esc(state.letter)})`}
            </h3>
            <span class="chip chip-yellow">${hi ? 'यूनिक=10 • सेम=5 • ग़लत=0' : 'Unique=10 • Same=5 • Galat=0'}</span>
          </div>
          ${state.categories.map((cat) => {
            const freq = {};
            state.players.forEach((p) => {
              const w = normWord(state.answers[p.id]?.[cat.key]);
              if (w) freq[w] = (freq[w] || 0) + 1;
            });
            return `
              <div class="vote-category-block">
                <strong style="color:var(--blue-ink);font-family:var(--font-display);">${ui.esc(i18n.pick(cat))}</strong>
                ${state.players.map((p) => {
                  const ans = (state.answers[p.id]?.[cat.key] || '').trim();
                  const nw = normWord(ans);
                  const isDup = nw && freq[nw] > 1;
                  const vk = `${cat.key}|${p.id}`;
                  const myVote = state.votes[vk]?.[me.id];
                  const vObj = state.votes[vk] || {};
                  const yesCount = Object.values(vObj).filter(Boolean).length;
                  const noCount = Object.values(vObj).filter((v) => !v).length;
                  return `
                    <div class="vote-row">
                      <div>
                        <strong>${ui.esc(p.avatar)} ${ui.esc(p.name)}:</strong>
                        <span class="vote-word ${!nw ? 'blank' : isDup ? 'dup' : ''}">${nw ? ui.esc(ans) : (hi ? 'खाली' : 'Blank')}</span>
                        ${isDup ? `<span class="chip chip-orange">${hi ? 'सेम (5)' : 'Same (5)'}</span>` : ''}
                      </div>
                      ${nw ? `
                        <div class="vote-btns">
                          <button type="button" class="vote-btn ${myVote === true ? 'active-yes' : ''}" data-vk="${vk}" data-val="1">👍 ${yesCount}</button>
                          <button type="button" class="vote-btn ${myVote === false ? 'active-no' : ''}" data-vk="${vk}" data-val="0">👎 ${noCount}</button>
                        </div>
                      ` : `<span class="chip">0</span>`}
                    </div>
                  `;
                }).join('')}
              </div>
            `;
          }).join('')}
          ${room.isHost() ? `
            <button type="button" id="np-calc-btn" class="btn btn-green btn-lg">
              ✅ ${hi ? 'वोट लॉक करें और पॉइंट्स जोड़ें' : 'Vote Lock karein aur Points jodein'}
            </button>
          ` : `<p class="text-center" style="font-weight:700;color:var(--ink-muted);">${hi ? 'होस्ट के स्कोर लॉक करने का इंतज़ार...' : 'Host ke score lock karne ka intezaar...'}</p>`}
        </div>
      `;
      area.querySelectorAll('[data-vk]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.click();
          room.send('player_action', {
            kind: 'vote',
            vk: btn.getAttribute('data-vk'),
            val: btn.getAttribute('data-val') === '1'
          });
        });
      });
      const calcBtn = document.getElementById('np-calc-btn');
      if (calcBtn) calcBtn.addEventListener('click', () => {
        sfx.correct();
        finalizeRoundPoints();
      });
      return;
    }

    if (state.phase === 'result') {
      area.innerHTML = `
        <div class="paper-card anim-pop">
          <h3 style="margin:0 0 8px;font-family:var(--font-display);color:var(--blue-ink);">
            📊 ${hi ? `राउंड ${state.round} के नतीजे` : `Round ${state.round} ke Nateeje`}
          </h3>
          <table class="score-table">
            <thead><tr><th>${i18n.t('playerLabel')}</th><th>${hi ? 'इस राउंड में' : 'Is Round'}</th><th>${hi ? 'कुल' : 'Total'}</th></tr></thead>
            <tbody>
              ${sortedBoard.map((p, idx) => `
                <tr class="${idx === 0 ? 'winner-row' : ''}">
                  <td>${idx === 0 ? '🥇' : '#' + (idx + 1)} ${ui.esc(p.avatar)} ${ui.esc(p.name)}</td>
                  <td>+${state.roundPoints[p.id] || 0}</td>
                  <td><strong>${p.score}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          ${room.isHost() ? `
            <button type="button" id="np-next-btn" class="btn btn-green btn-lg mt-2">
              ${state.round >= state.totalRounds ? (hi ? '🏆 फाइनल विजेता देखें' : '🏆 Final Winner Dekhein') : (hi ? '🔄 अगला राउंड शुरू करें' : '🔄 Agla Round Shuru Karein')}
            </button>
          ` : `<p class="text-center mt-2" style="font-weight:700;color:var(--ink-muted);">${hi ? 'अगले राउंड का इंतज़ार...' : 'Agle round ka intezaar...'}</p>`}
        </div>
      `;
      const nb = document.getElementById('np-next-btn');
      if (nb) nb.addEventListener('click', () => {
        sfx.click();
        if (state.round >= state.totalRounds) {
          state.phase = 'final';
          broadcastState();
        } else {
          startRound();
        }
      });
    }
  }

  function handleAction(payload) {
    if (!room.isHost() || !state) return;
    if (payload.kind === 'submit_answers' && state.phase === 'writing') {
      state.answers[payload._from] = payload.answers || {};
      const allDone = state.players.every((p) => Boolean(state.answers[p.id]));
      if (allDone) {
        collectAnswersAndVote();
      } else {
        broadcastState();
      }
    } else if (payload.kind === 'stop_pressed' && state.phase === 'writing') {
      if (!state.stoppedBy) {
        state.stoppedBy = payload.name || 'Friend';
        const fiveSecEnd = Date.now() + 5500;
        if (state.timerEndUtc > fiveSecEnd) state.timerEndUtc = fiveSecEnd;
        broadcastState();
      }
    } else if (payload.kind === 'vote' && state.phase === 'voting' && payload.vk) {
      if (!state.votes[payload.vk]) state.votes[payload.vk] = {};
      state.votes[payload.vk][payload._from] = Boolean(payload.val);
      broadcastState();
    }
  }

  const shell = ui.initGamePageShell({
    gameMeta: meta,
    extraSettingsHtml: () => {
      const hi = i18n.lang === 'hi';
      return `
        <h3 style="margin:0 0 8px;font-family:var(--font-display);">${hi ? 'खेल सेटिंग्स' : 'Game Settings'}</h3>
        <label style="font-weight:700;">${hi ? 'कैटेगरी पैक' : 'Category Pack'}</label>
        <select id="np-pack" class="select-input mt-1 mb-1">
          <option value="classic">${hi ? 'क्लासिक (नाम-जगह-जानवर-चीज़)' : 'Classic (Naam-Jagah-Janwar-Cheez)'}</option>
          <option value="desi">${hi ? 'देसी नॉस्टैल्जिया (कार्टून-फ़िल्म-फ़ूड-बहाना)' : 'Desi Nostalgia (Cartoon-Film-Food-Bahana)'}</option>
          <option value="mixed">${hi ? 'मिक्स धमाल (5 कैटेगरी)' : 'Mix Dhamaal (5 Categories)'}</option>
        </select>
        <label style="font-weight:700;">${hi ? 'अक्षर भाषा' : 'Akshar Mode'}</label>
        <select id="np-letter-mode" class="select-input mt-1 mb-1">
          <option value="hi">${hi ? 'हिंदी अक्षर (क, ख, ग...)' : 'Hindi Akshar (Ka, Kha, Ga...)'}</option>
          <option value="en">${hi ? 'English (A, B, C...)' : 'English (A, B, C...)'}</option>
        </select>
        <div class="flex gap-1">
          <div style="flex:1;">
            <label style="font-weight:700;">${hi ? 'समय' : 'Time'}</label>
            <select id="np-secs" class="select-input mt-1">
              <option value="45">45s</option>
              <option value="60" selected>60s</option>
              <option value="90">90s</option>
            </select>
          </div>
          <div style="flex:1;">
            <label style="font-weight:700;">${i18n.t('roundsLabel')}</label>
            <select id="np-rounds" class="select-input mt-1">
              <option value="3">3</option>
              <option value="5" selected>5</option>
              <option value="7">7</option>
            </select>
          </div>
        </div>
      `;
    },
    onStartGame: (players) => {
      settings.pack = document.getElementById('np-pack')?.value || 'classic';
      settings.letterMode = document.getElementById('np-letter-mode')?.value || 'hi';
      settings.secs = Number(document.getElementById('np-secs')?.value) || 60;
      settings.totalRounds = Number(document.getElementById('np-rounds')?.value) || 5;
      startMatch(players);
    },
    onSyncState: () => state,
    onEvent: (ev, payload) => {
      if (ev === 'game_state' && payload.state) {
        state = payload.state;
        render();
      } else if (ev === 'state_snapshot' && payload.state && payload.targetId === room.getProfile().id) {
        state = payload.state;
        render();
      } else if (ev === 'player_action') {
        handleAction(payload);
      }
    }
  });

  i18n.onChange(() => { if (state) render(); });
})();
