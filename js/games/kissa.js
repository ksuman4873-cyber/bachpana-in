/**
 * बचपना.इन — यह किस्सा किसका है? (108 Desi Nostalgia Questions, Anonymous Submit & Guessing)
 */
(function () {
  const i18n = window.BACHPANA_I18N;
  const ui = window.BACHPANA_UI;
  const room = window.BACHPANA_ROOM;
  const dev = window.BACHPANA_DEVICE;
  const sfx = window.BACHPANA_AUDIO;
  const meta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === 'kissa');

  let qBank = null;
  fetch('/data/kissa-questions.json').then((r) => r.json()).then((d) => { qBank = d; }).catch(() => {});

  let settings = { cat: 'all', totalRounds: 3 };
  let state = null;
  let timerHandle = null;
  let mySubmitted = false;

  function broadcastState() {
    if (room.isHost() && state) room.send('game_state', { state });
  }

  function clearTimer() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  }

  function startMatch(players) {
    if (!qBank) return;
    const pool = settings.cat === 'all'
      ? qBank.questions
      : qBank.questions.filter((q) => q.cat === settings.cat);
    const shuffledDeck = dev.cryptoShuffle(pool).slice(0, settings.totalRounds);
    const scores = {};
    const stats = {};
    players.forEach((p) => { scores[p.id] = 0; stats[p.id] = { correct: 0, fooled: 0 }; });

    state = {
      phase: 'writing',
      round: 0,
      totalRounds: shuffledDeck.length,
      deck: shuffledDeck,
      question: null,
      players: players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })),
      scores,
      stats,
      submissions: {}, // { playerId: text }
      stories: [],     // shuffled [{ authorId, text }]
      storyIdx: 0,
      guesses: {},     // { voterId: guessedAuthorId }
      timerEndUtc: 0
    };
    nextQuestionRound();
  }

  function nextQuestionRound() {
    state.round += 1;
    state.question = state.deck[state.round - 1];
    state.submissions = {};
    state.stories = [];
    state.storyIdx = 0;
    state.guesses = {};
    state.phase = 'writing';
    state.timerEndUtc = Date.now() + 65000;
    broadcastState();
  }

  function moveToGuessing() {
    if (!state || state.phase !== 'writing') return;
    const filled = Object.entries(state.submissions)
      .filter(([, text]) => String(text || '').trim().length > 0)
      .map(([authorId, text]) => ({ authorId, text: String(text).trim() }));
    if (!filled.length) {
      // Skip cleanly if nobody typed
      if (state.round >= state.totalRounds) state.phase = 'final';
      else { nextQuestionRound(); return; }
      broadcastState();
      return;
    }
    state.stories = dev.cryptoShuffle(filled);
    state.storyIdx = 0;
    state.guesses = {};
    state.phase = 'guessing';
    state.timerEndUtc = Date.now() + 30000;
    broadcastState();
  }

  function revealCurrentStory() {
    if (!state || state.phase !== 'guessing') return;
    const story = state.stories[state.storyIdx];
    if (!story) return;
    let fooledCount = 0;
    const roundGain = {};
    state.players.forEach((p) => { roundGain[p.id] = 0; });

    Object.entries(state.guesses).forEach(([voterId, guessedId]) => {
      if (voterId === story.authorId) return;
      if (guessedId === story.authorId) {
        roundGain[voterId] += 10;
        state.stats[voterId].correct += 1;
      } else {
        fooledCount += 1;
      }
    });
    const authorBonus = Math.min(15, fooledCount * 5);
    roundGain[story.authorId] = (roundGain[story.authorId] || 0) + authorBonus;
    state.stats[story.authorId].fooled += fooledCount;

    Object.entries(roundGain).forEach(([pid, pts]) => {
      state.scores[pid] = (state.scores[pid] || 0) + pts;
    });
    state.lastGain = roundGain;
    state.phase = 'reveal';
    state.timerEndUtc = 0;
    broadcastState();
  }

  let prevKey = '';

  function render() {
    clearTimer();
    const area = shell.getPlayArea();
    if (!area || !state) return;
    const hi = i18n.lang === 'hi';
    const me = room.getProfile();
    const curKey = `${state.round}-${state.phase}-${state.storyIdx}`;
    if (curKey !== prevKey) {
      if (state.phase === 'writing') { mySubmitted = false; sfx.schoolBell(); }
      else if (state.phase === 'guessing') sfx.paperFlip();
      else if (state.phase === 'reveal') sfx.correct();
      prevKey = curKey;
    }

    if (state.phase === 'final') {
      const topDetective = [...state.players].sort((a, b) => (state.stats[b.id]?.correct || 0) - (state.stats[a.id]?.correct || 0))[0];
      shell.renderWinnerView({
        standings: state.players.map((p) => ({ ...p, score: state.scores[p.id] || 0 })),
        subtitle: topDetective
          ? (hi ? `बेस्ट जासूस: ${topDetective.name}` : `Best Jasoos: ${topDetective.name}`)
          : '',
        onReplay: (players) => startMatch(players)
      });
      return;
    }

    if (state.phase === 'writing') {
      const cnt = Object.keys(state.submissions).length;
      area.innerHTML = `
        <div class="paper-card anim-fade-up">
          <div class="flex flex-wrap items-center justify-between gap-1 mb-2">
            <span class="chip chip-pink">${hi ? 'राउंड' : 'Round'} ${state.round}/${state.totalRounds}</span>
            <span id="k-timer" class="timer-pill">⏳ --</span>
          </div>
          <div class="kissa-prompt-card">
            <span class="chip chip-yellow">🤫 ${hi ? 'गुमनाम सवाल (किसी को नाम नहीं दिखेगा)' : 'Gupt Sawal (Kisi ko naam nahi dikhega)'}</span>
            <div class="kissa-prompt-text">${ui.esc(i18n.pick(state.question))}</div>
          </div>
          <textarea id="k-ans-input" class="textarea-input mt-2" maxlength="180" placeholder="${hi ? 'अपना मज़ेदार असली किस्सा यहाँ लिखो...' : 'Apna mazedaar asli kissa yahan likho...'}" ${mySubmitted ? 'disabled' : ''}></textarea>
          <button type="button" id="k-submit-btn" class="btn btn-primary btn-lg mt-2" ${mySubmitted ? 'disabled' : ''}>
            ${mySubmitted ? (hi ? '✅ तुम्हारा किस्सा गोपनीय लॉक हो गया!' : '✅ Tumhara kissa lock ho gaya!') : (hi ? '🔒 गुमनाम भेजें' : '🔒 Gumnam Bhejein')}
          </button>
          <p class="mt-1 text-center" style="font-weight:700;color:var(--ink-muted);">
            ${hi ? `भेजा गया: ${cnt}/${state.players.length}` : `Bheja gaya: ${cnt}/${state.players.length}`}
          </p>
        </div>
      `;
      const btn = document.getElementById('k-submit-btn');
      const inp = document.getElementById('k-ans-input');
      if (btn && inp) {
        const doSub = () => {
          const text = inp.value.trim();
          if (!text) { ui.toast(hi ? 'कुछ तो मज़ेदार लिखो!' : 'Kuch to mazedaar likho!', 'error'); return; }
          mySubmitted = true;
          sfx.paperFlip();
          room.send('player_action', { kind: 'submit_story', text });
          render();
        };
        btn.addEventListener('click', doSub);
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSub(); }
        });
      }
      const tEl = document.getElementById('k-timer');
      const tick = () => {
        const rem = Math.max(0, Math.ceil((state.timerEndUtc - Date.now()) / 1000));
        if (tEl) { tEl.textContent = `⏳ ${rem}s`; tEl.classList.toggle('urgent', rem <= 5); }
        if (rem <= 0) {
          clearTimer();
          if (room.isHost()) moveToGuessing();
        }
      };
      tick();
      timerHandle = setInterval(tick, 1000);
      return;
    }

    if (state.phase === 'guessing') {
      const story = state.stories[state.storyIdx];
      const amAuthor = story.authorId === me.id;
      const myGuess = state.guesses[me.id];
      const guessCount = Object.keys(state.guesses).length;
      area.innerHTML = `
        <div class="paper-card anim-fade-up">
          <div class="flex flex-wrap items-center justify-between gap-1 mb-1">
            <span class="chip chip-pink">${hi ? 'किस्सा' : 'Kissa'} ${state.storyIdx + 1}/${state.stories.length}</span>
            <span id="k-timer" class="timer-pill">⏳ --</span>
          </div>
          <p class="text-center" style="margin:6px 0;color:var(--ink-muted);font-weight:700;">${ui.esc(i18n.pick(state.question))}</p>
          <div class="story-note">${ui.esc(story.text)}</div>
          ${amAuthor ? `
            <p class="text-center chip chip-yellow" style="display:table;margin:10px auto;">
              🤫 ${hi ? 'चुप रहना! यह तुम्हारा किस्सा है — देखते हैं कौन पकड़ पाता है।' : 'Chup rehna! Yeh tumhara kissa hai — dekhte hain kaun pakad pata hai.'}
            </p>
          ` : `
            <h4 class="text-center" style="margin:10px 0 4px;font-family:var(--font-display);">${hi ? 'अंदाज़ा लगाओ — यह किसका किस्सा है?' : 'Andaza lagao — yeh kiska kissa hai?'}</h4>
            <div class="kissa-guess-grid">
              ${state.players.filter((p) => p.id !== me.id).map((p) => `
                <button type="button" class="kissa-guess-btn ${myGuess === p.id ? 'picked' : ''}" data-guess="${ui.esc(p.id)}">
                  <span style="font-size:1.7rem;">${ui.esc(p.avatar)}</span>
                  <span>${ui.esc(p.name)}</span>
                </button>
              `).join('')}
            </div>
          `}
          <p class="text-center mt-2" style="font-weight:700;color:var(--ink-muted);">
            ${hi ? `वोट: ${guessCount}/${Math.max(1, state.players.length - 1)}` : `Votes: ${guessCount}/${Math.max(1, state.players.length - 1)}`}
          </p>
          ${room.isHost() ? `<button type="button" id="k-force-rev" class="btn btn-yellow btn-sm" style="margin:8px auto 0;display:flex;">${hi ? 'अभी नाम खोलें' : 'Abhi Naam Kholein'}</button>` : ''}
        </div>
      `;
      area.querySelectorAll('[data-guess]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sfx.click();
          room.send('player_action', { kind: 'guess', targetId: btn.getAttribute('data-guess') });
        });
      });
      const fr = document.getElementById('k-force-rev');
      if (fr) fr.addEventListener('click', () => revealCurrentStory());
      const tEl = document.getElementById('k-timer');
      const tick = () => {
        const rem = Math.max(0, Math.ceil((state.timerEndUtc - Date.now()) / 1000));
        if (tEl) { tEl.textContent = `⏳ ${rem}s`; tEl.classList.toggle('urgent', rem <= 5); }
        if (rem <= 0) {
          clearTimer();
          if (room.isHost()) revealCurrentStory();
        }
      };
      tick();
      timerHandle = setInterval(tick, 1000);
      return;
    }

    if (state.phase === 'reveal') {
      const story = state.stories[state.storyIdx];
      const author = state.players.find((p) => p.id === story.authorId);
      const isLastStory = state.storyIdx + 1 >= state.stories.length;
      const isLastRound = state.round >= state.totalRounds;
      area.innerHTML = `
        <div class="paper-card anim-pop text-center">
          <div class="story-note">${ui.esc(story.text)}</div>
          <div class="author-reveal-banner">
            <div style="font-size:0.95rem;font-weight:700;">${hi ? 'यह किस्सा था...' : 'Yeh kissa tha...'}</div>
            <div style="font-family:var(--font-display);font-size:1.8rem;font-weight:900;color:#14532d;">
              ${ui.esc(author?.avatar)} ${ui.esc(author?.name)} 🎉
            </div>
            <div class="chip chip-yellow mt-1">
              ${hi ? `सही पकड़ने पर +10 • भ्रमित करने पर +5 (अधिकतम +15)` : `Sahi pakadne par +10 • Fool karne par +5 (max +15)`}
            </div>
          </div>
          <table class="score-table mt-2">
            <tbody>
              ${[...state.players].sort((a, b) => (state.scores[b.id] || 0) - (state.scores[a.id] || 0)).map((p) => `
                <tr>
                  <td>${ui.esc(p.avatar)} ${ui.esc(p.name)}</td>
                  <td>+${state.lastGain?.[p.id] || 0}</td>
                  <td style="text-align:right;"><strong>${state.scores[p.id] || 0}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          ${room.isHost() ? `
            <button type="button" id="k-next-btn" class="btn btn-green btn-lg mt-2">
              ${!isLastStory ? (hi ? 'अगला किस्सा देखें →' : 'Agla Kissa Dekhein →')
                : (!isLastRound ? (hi ? 'अगला सवाल →' : 'Agla Sawal →')
                : (hi ? '🏆 फाइनल परिणाम देखें' : '🏆 Final Result Dekhein'))}
            </button>
          ` : `<p class="mt-2" style="font-weight:700;color:var(--ink-muted);">${hi ? 'होस्ट के आगे बढ़ाने का इंतज़ार...' : 'Host ka intezaar...'}</p>`}
        </div>
      `;
      const nb = document.getElementById('k-next-btn');
      if (nb) nb.addEventListener('click', () => {
        sfx.click();
        if (!isLastStory) {
          state.storyIdx += 1;
          state.guesses = {};
          state.phase = 'guessing';
          state.timerEndUtc = Date.now() + 30000;
          broadcastState();
        } else if (!isLastRound) {
          nextQuestionRound();
        } else {
          state.phase = 'final';
          broadcastState();
        }
      });
    }
  }

  function handleAction(payload) {
    if (!room.isHost() || !state) return;
    if (payload.kind === 'submit_story' && state.phase === 'writing') {
      state.submissions[payload._from] = String(payload.text || '').trim().slice(0, 180);
      if (state.players.every((p) => Boolean(state.submissions[p.id]))) {
        moveToGuessing();
      } else {
        broadcastState();
      }
    } else if (payload.kind === 'guess' && state.phase === 'guessing') {
      const story = state.stories[state.storyIdx];
      if (!story || payload._from === story.authorId) return;
      state.guesses[payload._from] = payload.targetId;
      const eligible = state.players.filter((p) => p.id !== story.authorId);
      if (eligible.every((p) => Boolean(state.guesses[p.id]))) {
        revealCurrentStory();
      } else {
        broadcastState();
      }
    }
  }

  const shell = ui.initGamePageShell({
    gameMeta: meta,
    extraSettingsHtml: () => {
      const hi = i18n.lang === 'hi';
      return `
        <h3 style="margin:0 0 8px;font-family:var(--font-display);">${hi ? 'किस्सा पैक चुनें' : 'Kissa Pack Chunein'}</h3>
        <select id="k-cat" class="select-input mb-1">
          <option value="all">${hi ? 'सभी 108 देसी सवाल (मिक्स)' : 'Sabhi 108 Desi Sawal (Mix)'}</option>
          <option value="school">${hi ? 'स्कूल के दिन' : 'School ke Din'}</option>
          <option value="friends">${hi ? 'दोस्तों की शरारत' : 'Doston ki Shararat'}</option>
          <option value="family">${hi ? 'परिवार और घर' : 'Parivar aur Ghar'}</option>
          <option value="mohalla">${hi ? 'मोहल्ला और बचपन' : 'Mohalla aur Bachpan'}</option>
        </select>
        <label style="font-weight:700;">${i18n.t('roundsLabel')}</label>
        <select id="k-rounds" class="select-input mt-1">
          <option value="3" selected>3 ${hi ? 'सवाल' : 'Sawal'}</option>
          <option value="5">5 ${hi ? 'सवाल' : 'Sawal'}</option>
          <option value="7">7 ${hi ? 'सवाल' : 'Sawal'}</option>
        </select>
      `;
    },
    onStartGame: (players) => {
      settings.cat = document.getElementById('k-cat')?.value || 'all';
      settings.totalRounds = Number(document.getElementById('k-rounds')?.value) || 3;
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
