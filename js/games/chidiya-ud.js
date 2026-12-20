/**
 * बचपना.इन — चिड़िया उड़ (Mobile Touch + Laptop Spacebar Hold, Fair Network Buffer!)
 */
(function () {
  const i18n = window.BACHPANA_I18N;
  const ui = window.BACHPANA_UI;
  const room = window.BACHPANA_ROOM;
  const dev = window.BACHPANA_DEVICE;
  const sfx = window.BACHPANA_AUDIO;
  const meta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === 'chidiya-ud');

  let wordsBank = null;
  fetch('/data/chidiya-words.json').then((r) => r.json()).then((d) => { wordsBank = d.items; }).catch(() => {});

  let settings = { lives: 3, maxWaves: 15 };
  let state = null;
  let localHolding = false;
  let localReportSent = false;
  let waveTimeout = null;
  let revealTimeout = null;
  let myLastOutcome = null;
  let wasHoldingAtReveal = false;

  function clearWaveTimers() {
    if (waveTimeout) { clearTimeout(waveTimeout); waveTimeout = null; }
    if (revealTimeout) { clearTimeout(revealTimeout); revealTimeout = null; }
  }

  function broadcastState() {
    if (room.isHost() && state) room.send('game_state', { state });
  }

  function startMatch(players) {
    if (!wordsBank) return;
    const lives = {};
    const scores = {};
    players.forEach((p) => { lives[p.id] = settings.lives; scores[p.id] = 0; });
    state = {
      phase: 'ready',
      wave: 0,
      maxWaves: settings.maxWaves,
      startLives: settings.lives,
      deck: dev.cryptoShuffle(wordsBank),
      item: null,
      players: players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })),
      lives,
      scores,
      holdingMap: {},
      waveResults: {},
      revealAtUtc: 0,
      windowMs: 1650,
      graceMs: 260
    };
    scheduleNextWave();
  }

  function scheduleNextWave() {
    clearWaveTimers();
    const alive = state.players.filter((p) => state.lives[p.id] > 0);
    if (alive.length <= 1 || state.wave >= state.maxWaves) {
      state.phase = 'final';
      broadcastState();
      return;
    }
    state.wave += 1;
    state.item = state.deck[(state.wave - 1) % state.deck.length];
    state.phase = 'ready';
    state.waveResults = {};
    state.windowMs = Math.max(950, 1700 - state.wave * 55);
    const delay = 2200 + Math.floor(Math.random() * 1400);
    state.revealAtUtc = Date.now() + delay;
    broadcastState();

    revealTimeout = setTimeout(() => {
      if (!room.isHost() || !state) return;
      state.phase = 'active';
      broadcastState();
      waveTimeout = setTimeout(() => {
        if (!room.isHost() || !state) return;
        finalizeWave();
      }, state.windowMs + state.graceMs + 550);
    }, delay);
  }

  function finalizeWave() {
    state.phase = 'wave_end';
    state.players.forEach((p) => {
      if (state.lives[p.id] <= 0) return;
      const rep = state.waveResults[p.id];
      const safe = rep ? rep.safe : !state.item.flies; // if no report & non-flying kept safe
      if (!safe) {
        state.lives[p.id] = Math.max(0, state.lives[p.id] - 1);
      } else {
        state.scores[p.id] = (state.scores[p.id] || 0) + (rep ? rep.bonus : 5);
      }
    });
    broadcastState();
    setTimeout(() => {
      if (room.isHost() && state && state.phase === 'wave_end') {
        scheduleNextWave();
      }
    }, 2100);
  }

  function reportLocalOutcome(safe, bonus, reason) {
    if (localReportSent || !state || state.lives[room.getProfile().id] <= 0) return;
    localReportSent = true;
    myLastOutcome = { safe, reason };
    if (safe) sfx.whoosh();
    else { sfx.wrong(); dev.vibrate([80, 40, 80]); }
    room.send('player_action', { kind: 'wave_report', wave: state.wave, safe, bonus });
    updateStageFeedback();
  }

  function setHolding(nextVal) {
    if (!state || state.lives[room.getProfile().id] <= 0) return;
    if (localHolding === nextVal) return;
    localHolding = nextVal;
    const pad = document.getElementById('cu-pad');
    if (pad) pad.classList.toggle('holding', localHolding);
    room.send('chidiya_hold', { holding: localHolding });

    if (state.phase === 'active' && !localReportSent) {
      if (!localHolding) {
        // Player lifted finger/space!
        const elapsed = Date.now() - state.revealAtUtc;
        if (state.item.flies) {
          if (!wasHoldingAtReveal) {
            reportLocalOutcome(false, 0, 'not_holding');
          } else {
            const speedBonus = Math.min(5, Math.max(0, Math.round((state.windowMs - elapsed) / 300)));
            reportLocalOutcome(true, 10 + speedBonus, 'lifted_ok');
          }
        } else {
          reportLocalOutcome(false, 0, 'lifted_wrong');
        }
      }
    }
  }

  function updateStageFeedback() {
    const stage = document.getElementById('cu-stage');
    if (!stage || !myLastOutcome) return;
    stage.classList.remove('fly-pop', 'fail-shake');
    stage.classList.add(myLastOutcome.safe ? 'fly-pop' : 'fail-shake');
  }

  // Laptop Spacebar support (guarded against key repeat!)
  function onKeyDown(e) {
    if (e.code !== 'Space' || !state || state.phase === 'final') return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    e.preventDefault();
    if (!e.repeat) setHolding(true);
  }
  function onKeyUp(e) {
    if (e.code !== 'Space' || !state || state.phase === 'final') return;
    e.preventDefault();
    setHolding(false);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  let lastWaveKey = '';

  function render() {
    const area = shell.getPlayArea();
    if (!area || !state) return;
    const hi = i18n.lang === 'hi';
    const me = room.getProfile();
    const myLives = state.lives[me.id] || 0;
    const wk = `${state.wave}-${state.phase}`;

    if (wk !== lastWaveKey) {
      if (state.phase === 'ready') {
        localReportSent = false;
        myLastOutcome = null;
        sfx.tick();
      } else if (state.phase === 'active') {
        wasHoldingAtReveal = localHolding;
        // Check right at active start: if item flies and player wasn't holding at all, evaluate later
        setTimeout(() => {
          if (!state || state.phase !== 'active' || localReportSent || myLives <= 0) return;
          if (state.item.flies && localHolding) {
            reportLocalOutcome(false, 0, 'too_slow');
          } else if (!state.item.flies && localHolding) {
            reportLocalOutcome(true, 5, 'held_ok');
          } else if (!state.item.flies && !localHolding) {
            reportLocalOutcome(false, 0, 'not_holding');
          }
        }, state.windowMs + state.graceMs);
      }
      lastWaveKey = wk;
    }

    if (state.phase === 'final') {
      shell.renderWinnerView({
        standings: state.players.map((p) => ({
          ...p,
          score: (state.scores[p.id] || 0) + (state.lives[p.id] || 0) * 10
        })),
        subtitle: hi ? `तेज़ उँगलियों वाला चैंपियन!` : `Tez ungliyon wala Champion!`,
        onReplay: (players) => startMatch(players)
      });
      return;
    }

    const stageIcon = state.phase === 'ready' ? '✋' : state.item.emoji;
    const stageWord = state.phase === 'ready'
      ? (hi ? 'तैयार? दबाकर रखो!' : 'Ready? Dabakar rakho!')
      : i18n.pick(state.item);

    let subMsg = '';
    if (state.phase === 'wave_end') {
      subMsg = state.item.flies
        ? (hi ? '✅ यह उड़ती है! (हाथ उठाना था)' : '✅ Yeh udti hai! (Haath uthana tha)')
        : (hi ? '🛑 यह नहीं उड़ती! (दबाए रखना था)' : '🛑 Yeh nahi udti! (Dabaye rakhna tha)');
    } else if (state.phase === 'active') {
      subMsg = hi ? 'उड़े तो छोड़ो • न उड़े तो पकड़े रखो!' : 'Ude to chhodo • Na ude to pakde rakho!';
    }

    area.innerHTML = `
      <div class="cu-arena anim-fade-up">
        <div class="flex flex-wrap justify-center gap-1">
          <span class="chip chip-green">${hi ? 'लहर' : 'Wave'} ${state.wave}/${state.maxWaves}</span>
          <span class="chip chip-red">${'❤️'.repeat(myLives)}${'🖤'.repeat(Math.max(0, state.startLives - myLives))}</span>
          <span class="chip chip-yellow">⭐ ${state.scores[me.id] || 0}</span>
        </div>

        <div id="cu-stage" class="cu-word-stage ${myLastOutcome ? (myLastOutcome.safe ? 'fly-pop' : 'fail-shake') : ''}">
          <div class="cu-emoji">${stageIcon}</div>
          <div class="cu-word-text">${ui.esc(stageWord)}</div>
          ${subMsg ? `<div class="chip mt-1">${ui.esc(subMsg)}</div>` : ''}
        </div>

        <div id="cu-pad" class="cu-hold-pad ${localHolding ? 'holding' : ''} ${myLives <= 0 ? 'eliminated' : ''}" role="button" tabindex="0">
          <span style="font-size:2.6rem;">${myLives <= 0 ? '😵' : localHolding ? '👇' : '✋'}</span>
          <div class="cu-hold-title">
            ${myLives <= 0 ? (hi ? 'आउट! अब देखो' : 'OUT! Ab dekho')
              : localHolding ? (hi ? 'पकड़े हो...' : 'Pakde ho...')
              : (hi ? 'दबाकर रखो!' : 'Dabakar rakho!')}
          </div>
          <div class="cu-hold-sub">${hi ? 'मोबाइल: उँगली • लैपटॉप: Space' : 'Mobile: Ungli • Laptop: Space'}</div>
        </div>

        <div class="cu-status-strip">
          ${state.players.map((p) => {
            const lv = state.lives[p.id] || 0;
            const hd = state.holdingMap[p.id];
            return `
              <div class="cu-player-pill ${lv <= 0 ? 'dead' : hd ? 'holding-now' : ''}">
                <span>${ui.esc(p.avatar)} ${ui.esc(p.name)}</span>
                <span>${lv > 0 ? '❤️'.repeat(lv) : '💀'}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const pad = document.getElementById('cu-pad');
    if (pad && myLives > 0) {
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        pad.setPointerCapture?.(e.pointerId);
        setHolding(true);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => {
        pad.addEventListener(ev, () => setHolding(false));
      });
    }
  }

  const shell = ui.initGamePageShell({
    gameMeta: meta,
    extraSettingsHtml: () => {
      const hi = i18n.lang === 'hi';
      return `
        <h3 style="margin:0 0 8px;font-family:var(--font-display);">${hi ? 'रिफ़्लेक्स सेटिंग्स' : 'Reflex Settings'}</h3>
        <label style="font-weight:700;">${hi ? 'लाइफ़ (दिल)' : 'Lives (Dil)'}</label>
        <select id="cu-lives" class="select-input mt-1 mb-1">
          <option value="3" selected>3 ${hi ? 'लाइफ़ (मज़ेदार)' : 'Lives (Fun)'}</option>
          <option value="1">1 ${hi ? 'लाइफ़ (सडन डेथ)' : 'Life (Sudden Death)'}</option>
        </select>
        <label style="font-weight:700;">${hi ? 'कुल शब्द (वेव)' : 'Kul Shabd (Waves)'}</label>
        <select id="cu-waves" class="select-input mt-1">
          <option value="12">12</option>
          <option value="15" selected>15</option>
          <option value="22">22</option>
        </select>
      `;
    },
    onStartGame: (players) => {
      settings.lives = Number(document.getElementById('cu-lives')?.value) || 3;
      settings.maxWaves = Number(document.getElementById('cu-waves')?.value) || 15;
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
      } else if (ev === 'chidiya_hold' && state) {
        state.holdingMap[payload._from] = Boolean(payload.holding);
        const strip = document.querySelectorAll('.cu-player-pill');
        if (strip.length) {
          state.players.forEach((p, idx) => {
            if (!strip[idx]) return;
            strip[idx].classList.toggle('holding-now', Boolean(state.holdingMap[p.id]) && (state.lives[p.id] || 0) > 0);
          });
        }
      } else if (ev === 'player_action' && room.isHost() && state && payload.kind === 'wave_report') {
        if (payload.wave === state.wave) {
          state.waveResults[payload._from] = { safe: Boolean(payload.safe), bonus: Number(payload.bonus) || 0 };
        }
      }
    }
  });

  i18n.onChange(() => { if (state) render(); });
})();
