/**
 * बचपना.इन — हैंड क्रिकेट (SHA-256 Commit-Reveal Secret Lock + Knockout Bracket!)
 * Supports 2–8 players (4/8 clean knockout bracket; 3/5/6/7 auto BYE).
 * Mobile tap (1–6) + Laptop keyboard (1–6).
 */
(function () {
  const i18n = window.BACHPANA_I18N;
  const ui = window.BACHPANA_UI;
  const room = window.BACHPANA_ROOM;
  const dev = window.BACHPANA_DEVICE;
  const sfx = window.BACHPANA_AUDIO;
  const meta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === 'hand-cricket');

  let settings = { maxBalls: 12 }; // 6 = 1 over, 12 = 2 overs, 0 = unlimited
  let state = null;
  let localSecret = null; // { key, num, salt, hash }
  let lastRevealedKey = '';

  function broadcastState() {
    if (room.isHost() && state) room.send('game_state', { state });
  }

  function buildRoundMatches(pIds, roundLabel) {
    const shuffled = dev.cryptoShuffle(pIds);
    const matches = [];
    for (let i = 0; i < shuffled.length; i += 2) {
      if (i + 1 < shuffled.length) {
        matches.push({ p1: shuffled[i], p2: shuffled[i + 1], winnerId: null, roundLabel, bye: false });
      } else {
        matches.push({ p1: shuffled[i], p2: null, winnerId: shuffled[i], roundLabel, bye: true });
      }
    }
    return matches;
  }

  function roundTitle(count) {
    if (count === 2) return 'FINAL';
    if (count <= 4) return 'SEMI-FINAL';
    return 'QUARTER-FINAL';
  }

  function startTournament(players) {
    const pIds = players.slice(0, 8).map((p) => p.id);
    const wins = {};
    players.forEach((p) => { wins[p.id] = 0; });
    const matches = buildRoundMatches(pIds, roundTitle(pIds.length));

    state = {
      phase: 'toss',
      players: players.slice(0, 8).map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })),
      wins,
      maxBalls: settings.maxBalls,
      bracket: matches,
      matchIdx: 0,
      roundPlayersCount: pIds.length,
      match: null,
      commits: {}, // { playerId: hash }
      reveals: {}, // { playerId: { num, salt } }
      lastEvent: null,
      tournamentWinner: null
    };
    initNextActiveMatch();
  }

  function initNextActiveMatch() {
    while (state.matchIdx < state.bracket.length && state.bracket[state.matchIdx].bye) {
      state.matchIdx += 1;
    }
    if (state.matchIdx >= state.bracket.length) {
      const winners = state.bracket.map((m) => m.winnerId).filter(Boolean);
      if (winners.length <= 1) {
        state.tournamentWinner = winners[0];
        state.phase = 'final';
        broadcastState();
        return;
      }
      state.bracket = buildRoundMatches(winners, roundTitle(winners.length));
      state.matchIdx = 0;
      initNextActiveMatch();
      return;
    }
    const cur = state.bracket[state.matchIdx];
    state.match = {
      p1: cur.p1,
      p2: cur.p2,
      roundLabel: cur.roundLabel,
      oddEvenCall: null, // 'odd' or 'even' chosen by p1
      tossWinner: null,
      innings: 1,
      superOver: false,
      batterId: null,
      bowlerId: null,
      runs: 0,
      balls: 0,
      target: null,
      innings1Runs: 0,
      matchWinner: null,
      lastBatterNum: null,
      lastBowlerNum: null
    };
    state.commits = {};
    state.reveals = {};
    state.lastEvent = null;
    state.phase = 'toss';
    broadcastState();
  }

  function pName(id) {
    const p = state.players.find((x) => x.id === id);
    return p ? `${p.avatar} ${p.name}` : '-';
  }

  async function submitSecretNum(num, contextKey) {
    const salt = dev.randomId('s');
    const hash = await dev.sha256Hex(`${num}:${salt}`);
    localSecret = { key: contextKey, num, salt, hash };
    sfx.click();
    room.send('player_action', { kind: 'commit', contextKey, hash });
  }

  async function verifyAndResolve() {
    const m = state.match;
    const r1 = state.reveals[m.p1];
    const r2 = state.reveals[m.p2];
    if (!r1 || !r2) return;
    const h1 = await dev.sha256Hex(`${r1.num}:${r1.salt}`);
    const h2 = await dev.sha256Hex(`${r2.num}:${r2.salt}`);
    if (h1 !== state.commits[m.p1] || h2 !== state.commits[m.p2]) {
      // Hash mismatch reset safely
      state.commits = {};
      state.reveals = {};
      broadcastState();
      return;
    }

    if (state.phase === 'toss') {
      const sum = r1.num + r2.num;
      const isOdd = sum % 2 === 1;
      const p1Wins = (m.oddEvenCall === 'odd' && isOdd) || (m.oddEvenCall === 'even' && !isOdd);
      m.tossWinner = p1Wins ? m.p1 : m.p2;
      state.lastEvent = { kind: 'toss', sum, p1Num: r1.num, p2Num: r2.num };
      state.commits = {};
      state.reveals = {};
      state.phase = 'choose_role';
      broadcastState();
      return;
    }

    if (state.phase === 'playing') {
      const batNum = state.reveals[m.batterId].num;
      const bowlNum = state.reveals[m.bowlerId].num;
      m.lastBatterNum = batNum;
      m.lastBowlerNum = bowlNum;
      m.balls += 1;
      state.commits = {};
      state.reveals = {};

      if (batNum === bowlNum) {
        state.lastEvent = { kind: 'OUT', batNum, bowlNum };
        endCurrentInnings();
      } else {
        m.runs += batNum;
        state.lastEvent = { kind: batNum === 6 ? 'SIX' : batNum === 4 ? 'FOUR' : 'RUN', batNum, bowlNum };
        if (m.innings === 2 && m.runs >= m.target) {
          finishMatch(m.batterId);
          return;
        }
        const limitBalls = m.superOver ? 1 : state.maxBalls;
        if (limitBalls > 0 && m.balls >= limitBalls) {
          endCurrentInnings();
        } else {
          broadcastState();
        }
      }
    }
  }

  function endCurrentInnings() {
    const m = state.match;
    if (m.innings === 1) {
      m.innings1Runs = m.runs;
      m.target = m.runs + 1;
      const oldBat = m.batterId;
      m.batterId = m.bowlerId;
      m.bowlerId = oldBat;
      m.innings = 2;
      m.runs = 0;
      m.balls = 0;
      broadcastState();
    } else {
      if (m.runs >= m.target) {
        finishMatch(m.batterId);
      } else if (m.runs === m.innings1Runs) {
        // Tie -> 1-ball Super Over!
        m.superOver = true;
        m.innings = 1;
        m.runs = 0;
        m.balls = 0;
        m.target = null;
        m.innings1Runs = 0;
        state.lastEvent = { kind: 'SUPER_OVER' };
        broadcastState();
      } else {
        finishMatch(m.bowlerId);
      }
    }
  }

  function finishMatch(winnerId) {
    state.match.matchWinner = winnerId;
    state.bracket[state.matchIdx].winnerId = winnerId;
    state.wins[winnerId] = (state.wins[winnerId] || 0) + 100;
    state.phase = 'match_end';
    broadcastState();
  }

  // Keyboard 1–6 shortcuts on laptop
  window.addEventListener('keydown', (e) => {
    if (!state || !['1','2','3','4','5','6'].includes(e.key)) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const btn = document.querySelector(`.hc-key[data-num="${e.key}"]`);
    if (btn && !btn.disabled) btn.click();
  });

  let prevEvStamp = '';

  function render() {
    const area = shell.getPlayArea();
    if (!area || !state) return;
    const hi = i18n.lang === 'hi';
    const me = room.getProfile();
    const m = state.match;

    const evKey = `${state.matchIdx}-${m?.innings}-${m?.balls}-${state.phase}`;
    if (evKey !== prevEvStamp) {
      if (state.lastEvent?.kind === 'OUT') { sfx.out(); dev.vibrate([90, 40, 90]); }
      else if (state.lastEvent?.kind === 'SIX') { sfx.six(); window.BACHPANA_SHARE.launchConfetti(1200); }
      else if (state.lastEvent?.kind === 'FOUR' || state.lastEvent?.kind === 'RUN') sfx.batHit();
      prevEvStamp = evKey;
    }

    if (state.phase === 'final') {
      const standings = state.players.map((p) => ({
        ...p,
        score: state.wins[p.id] || 0
      }));
      shell.renderWinnerView({
        standings,
        subtitle: hi ? `टूर्नामेंट चैंपियन! 🏏` : `Tournament Champion! 🏏`,
        onReplay: (players) => startTournament(players)
      });
      return;
    }

    const amPlaying = m && (me.id === m.p1 || me.id === m.p2);
    const contextKey = `${state.matchIdx}-${state.phase}-${m?.innings}-${m?.balls}`;
    const myCommitted = Boolean(state.commits[me.id]);
    const myRoleLabel = m?.batterId === me.id ? (hi ? '🏏 बल्लेबाज़' : '🏏 Batting') : (hi ? '⚾ गेंदबाज़' : '⚾ Bowling');

    const bracketHtml = state.bracket.length > 1 ? `
      <div class="mt-2" style="border-top:2px dashed var(--blue-line);padding-top:10px;">
        <strong>🏆 ${hi ? 'टूर्नामेंट ब्रैकेट' : 'Tournament Bracket'}</strong>
        <div class="bracket-grid">
          ${state.bracket.map((b, i) => `
            <div class="bracket-match ${i === state.matchIdx ? 'current' : ''} ${b.winnerId ? 'done' : ''}">
              <div class="chip mb-1">${ui.esc(b.roundLabel)}</div>
              <div>${ui.esc(pName(b.p1))}</div>
              <div>${b.bye ? `<em>(${hi ? 'BYE — सीधे आगे' : 'BYE — Direct Next'})</em>` : `vs ${ui.esc(pName(b.p2))}`}</div>
              ${b.winnerId ? `<div style="color:#15803d;font-weight:800;margin-top:4px;">🏆 ${ui.esc(pName(b.winnerId))}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    if (state.phase === 'toss') {
      area.innerHTML = `
        <div class="paper-card anim-fade-up text-center">
          <span class="chip chip-orange">🏏 ${ui.esc(m.roundLabel)} — ${hi ? 'टॉस' : 'TOSS'}</span>
          <h2 style="font-family:var(--font-display);margin:8px 0;">${ui.esc(pName(m.p1))} vs ${ui.esc(pName(m.p2))}</h2>
          ${!m.oddEvenCall ? (
            me.id === m.p1 ? `
              <p><strong>${hi ? 'ऑड (Odd) या ईवन (Even) चुनो:' : 'Odd ya Even chuno:'}</strong></p>
              <div class="flex justify-center gap-2 mt-1">
                <button type="button" class="btn btn-yellow" data-oe="odd">${hi ? 'ऑड (Odd)' : 'Odd'}</button>
                <button type="button" class="btn btn-primary" data-oe="even">${hi ? 'ईवन (Even)' : 'Even'}</button>
              </div>
            ` : `<p>${hi ? `${ui.esc(pName(m.p1))} ऑड/ईवन चुन रहे हैं...` : `${ui.esc(pName(m.p1))} Odd/Even chun rahe hain...`}</p>`
          ) : (
            amPlaying ? `
              <p>${hi ? `कॉल: <b>${m.oddEvenCall.toUpperCase()}</b> — अपना सीक्रेट नंबर (1–6) लॉक करो:` : `Call: <b>${m.oddEvenCall.toUpperCase()}</b> — apna secret number (1–6) lock karo:`}</p>
              <div class="hc-keypad">
                ${[1,2,3,4,5,6].map((n) => `
                  <button type="button" class="hc-key ${localSecret?.key === contextKey && localSecret?.num === n ? 'chosen' : ''}" data-num="${n}" ${myCommitted ? 'disabled' : ''}>${n}</button>
                `).join('')}
              </div>
              <p style="font-weight:700;color:var(--ink-muted);">${myCommitted ? (hi ? '🔒 लॉक! दूसरे खिलाड़ी का इंतज़ार...' : '🔒 Locked! Dusre khiladi ka intezaar...') : (hi ? 'मोबाइल: टैप • लैपटॉप: 1–6 बटन' : 'Mobile: Tap • Laptop: 1–6 keys')}</p>
            ` : `<p>${hi ? 'दोनों खिलाड़ी टॉस खेल रहे हैं — लाइव देखो!' : 'Dono khiladi toss khel rahe hain — live dekho!'}</p>`
          )}
          ${bracketHtml}
        </div>
      `;
      area.querySelectorAll('[data-oe]').forEach((b) => {
        b.addEventListener('click', () => {
          sfx.click();
          room.send('player_action', { kind: 'set_oe', call: b.getAttribute('data-oe') });
        });
      });
      area.querySelectorAll('.hc-key').forEach((b) => {
        b.addEventListener('click', () => submitSecretNum(Number(b.getAttribute('data-num')), contextKey));
      });
      return;
    }

    if (state.phase === 'choose_role') {
      const iWonToss = me.id === m.tossWinner;
      area.innerHTML = `
        <div class="paper-card text-center anim-pop">
          <span class="chip chip-green">🪙 ${hi ? 'टॉस जीता:' : 'Toss Jeeta:'} ${ui.esc(pName(m.tossWinner))}</span>
          <p class="mt-1">${state.lastEvent ? `(${state.lastEvent.p1Num} + ${state.lastEvent.p2Num} = ${state.lastEvent.sum})` : ''}</p>
          ${iWonToss ? `
            <h3 style="font-family:var(--font-display);">${hi ? 'पहले क्या करोगे?' : 'Pehle kya karoge?'}</h3>
            <div class="flex justify-center gap-2 mt-1">
              <button type="button" class="btn btn-yellow btn-lg" style="width:auto;" data-pick-role="bat">🏏 ${hi ? 'बल्लेबाज़ी (Bat)' : 'Batting'}</button>
              <button type="button" class="btn btn-primary btn-lg" style="width:auto;" data-pick-role="bowl">⚾ ${hi ? 'गेंदबाज़ी (Bowl)' : 'Bowling'}</button>
            </div>
          ` : `<p style="font-weight:700;">${hi ? `${ui.esc(pName(m.tossWinner))} बैटिंग या बॉलिंग चुन रहे हैं...` : `${ui.esc(pName(m.tossWinner))} Batting ya Bowling chun rahe hain...`}</p>`}
          ${bracketHtml}
        </div>
      `;
      area.querySelectorAll('[data-pick-role]').forEach((b) => {
        b.addEventListener('click', () => {
          sfx.click();
          room.send('player_action', { kind: 'pick_role', role: b.getAttribute('data-pick-role') });
        });
      });
      return;
    }

    if (state.phase === 'playing') {
      const limitLabel = m.superOver ? '1' : (state.maxBalls > 0 ? String(state.maxBalls) : '∞');
      area.innerHTML = `
        <div class="anim-fade-up">
          <div class="hc-scoreboard">
            <div class="hc-score-main">
              <div>
                <div class="chip chip-yellow mb-1">${m.superOver ? '⚡ SUPER OVER' : `${ui.esc(m.roundLabel)} • ${hi ? 'पारी' : 'Innings'} ${m.innings}`}</div>
                <div>🏏 ${ui.esc(pName(m.batterId))}</div>
                <div style="opacity:0.85;font-size:0.9rem;">⚾ ${ui.esc(pName(m.bowlerId))}</div>
              </div>
              <div style="text-align:right;">
                <div class="hc-runs-big">${m.runs}</div>
                <div style="font-size:0.92rem;font-weight:700;">${hi ? 'गेंद:' : 'Balls:'} ${m.balls}/${limitLabel} ${m.target ? `• ${hi ? 'टारगेट:' : 'Target:'} ${m.target}` : ''}</div>
              </div>
            </div>
          </div>

          ${state.lastEvent && state.lastEvent.kind !== 'toss' ? `
            <div class="text-center mb-2">
              <span class="hc-event-stamp ${state.lastEvent.kind === 'SIX' || state.lastEvent.kind === 'FOUR' ? 'boundary' : ''}">
                ${state.lastEvent.kind === 'OUT' ? (hi ? `OUT! (${state.lastEvent.batNum}=${state.lastEvent.bowlNum})` : `OUT! (${state.lastEvent.batNum}=${state.lastEvent.bowlNum})`)
                  : state.lastEvent.kind === 'SIX' ? 'SIX! +6 🔥'
                  : state.lastEvent.kind === 'FOUR' ? 'FOUR! +4 💥'
                  : state.lastEvent.kind === 'SUPER_OVER' ? 'TIE! SUPER OVER ⚡'
                  : `+${state.lastEvent.batNum} (${state.lastEvent.batNum} vs ${state.lastEvent.bowlNum})`}
              </span>
            </div>
          ` : ''}

          <div class="hc-matchup">
            <div class="hc-hand-card">
              <strong>🏏 ${ui.esc(pName(m.batterId))}</strong>
              <div class="hc-num-display ${state.commits[m.batterId] ? 'locked' : ''}">
                ${state.commits[m.batterId] ? '🔒' : '🤔'}
              </div>
            </div>
            <strong style="font-family:var(--font-display);font-size:1.3rem;">VS</strong>
            <div class="hc-hand-card">
              <strong>⚾ ${ui.esc(pName(m.bowlerId))}</strong>
              <div class="hc-num-display ${state.commits[m.bowlerId] ? 'locked' : ''}">
                ${state.commits[m.bowlerId] ? '🔒' : '🤔'}
              </div>
            </div>
          </div>

          ${amPlaying ? `
            <div class="paper-card text-center">
              <span class="chip chip-blue mb-1">${myRoleLabel}</span>
              <div class="hc-keypad">
                ${[1,2,3,4,5,6].map((n) => `
                  <button type="button" class="hc-key ${localSecret?.key === contextKey && localSecret?.num === n ? 'chosen' : ''}" data-num="${n}" ${myCommitted ? 'disabled' : ''}>${n}</button>
                `).join('')}
              </div>
              <p style="margin:4px 0 0;font-weight:700;color:var(--ink-muted);">
                ${myCommitted ? (hi ? '🔒 तुम्हारा नंबर सीक्रेट लॉक है! दूसरे का इंतज़ार...' : '🔒 Tumhara number secret lock hai! Dusre ka intezaar...') : (hi ? 'SHA-256 सीक्रेट लॉक — मोबाइल टैप या कीबोर्ड 1–6!' : 'SHA-256 secret lock — Mobile tap ya Keyboard 1–6!')}
              </p>
            </div>
          ` : `<div class="paper-card text-center"><strong>👀 ${hi ? 'तुम दर्शक हो — नीचे से चीयर करो!' : 'Tum darshak ho — neeche se cheer karo!'}</strong></div>`}
          ${bracketHtml}
        </div>
      `;
      area.querySelectorAll('.hc-key').forEach((b) => {
        b.addEventListener('click', () => submitSecretNum(Number(b.getAttribute('data-num')), contextKey));
      });
      return;
    }

    if (state.phase === 'match_end') {
      area.innerHTML = `
        <div class="paper-card anim-pop text-center">
          <div style="font-size:3rem;">🏆</div>
          <h2 style="font-family:var(--font-display);margin:4px 0;color:var(--blue-ink);">
            ${ui.esc(pName(m.matchWinner))} ${hi ? 'मैच जीते!' : 'Match Jeete!'}
          </h2>
          ${bracketHtml}
          ${room.isHost() ? `
            <button type="button" id="hc-next-match" class="btn btn-green btn-lg mt-2">
              ${hi ? 'आगे बढ़ें →' : 'Aage Badhein →'}
            </button>
          ` : `<p class="mt-2" style="font-weight:700;color:var(--ink-muted);">${hi ? 'अगले मैच का इंतज़ार...' : 'Agle match ka intezaar...'}</p>`}
        </div>
      `;
      const nb = document.getElementById('hc-next-match');
      if (nb) nb.addEventListener('click', () => {
        sfx.schoolBell();
        state.matchIdx += 1;
        initNextActiveMatch();
      });
    }
  }

  function handleAction(payload) {
    if (!state) return;
    const m = state.match;
    // Everyone participates in commit -> reveal exchange
    if (room.isHost() && m) {
      if (payload.kind === 'set_oe' && state.phase === 'toss' && payload._from === m.p1) {
        m.oddEvenCall = payload.call === 'odd' ? 'odd' : 'even';
        broadcastState();
      } else if (payload.kind === 'pick_role' && state.phase === 'choose_role' && payload._from === m.tossWinner) {
        const other = m.tossWinner === m.p1 ? m.p2 : m.p1;
        if (payload.role === 'bat') { m.batterId = m.tossWinner; m.bowlerId = other; }
        else { m.bowlerId = m.tossWinner; m.batterId = other; }
        state.phase = 'playing';
        broadcastState();
      } else if (payload.kind === 'commit') {
        if (payload._from !== m.p1 && payload._from !== m.p2) return;
        state.commits[payload._from] = payload.hash;
        broadcastState();
        if (state.commits[m.p1] && state.commits[m.p2]) {
          // Ask both players to reveal their committed number+salt
          room.send('game_state', { state, askRevealFor: `${state.matchIdx}-${state.phase}-${m.innings}-${m.balls}` });
        }
      } else if (payload.kind === 'reveal') {
        if (payload._from !== m.p1 && payload._from !== m.p2) return;
        state.reveals[payload._from] = { num: Number(payload.num), salt: String(payload.salt) };
        if (state.reveals[m.p1] && state.reveals[m.p2]) {
          verifyAndResolve();
        }
      }
    }
  }

  const shell = ui.initGamePageShell({
    gameMeta: meta,
    extraSettingsHtml: () => {
      const hi = i18n.lang === 'hi';
      return `
        <h3 style="margin:0 0 8px;font-family:var(--font-display);">${hi ? 'मैच नियम' : 'Match Niyam'}</h3>
        <label style="font-weight:700;">${hi ? 'एक पारी में गेंदें' : 'Ek innings mein balls'}</label>
        <select id="hc-balls" class="select-input mt-1">
          <option value="6">${hi ? '6 गेंद (1 ओवर — तेज़)' : '6 Balls (1 Over — Tez)'}</option>
          <option value="12" selected>${hi ? '12 गेंद (2 ओवर)' : '12 Balls (2 Overs)'}</option>
          <option value="0">${hi ? 'अनलिमिटेड (आउट होने तक)' : 'Unlimited (OUT hone tak)'}</option>
        </select>
        <p class="mt-2" style="font-size:0.86rem;color:var(--ink-muted);">
          🔒 ${hi ? 'दोनों खिलाड़ी जब तक नंबर लॉक नहीं करते, कोई एक-दूसरे का नंबर नहीं देख सकता (SHA-256 सीक्रेट लॉक)।' : 'Dono khiladi jab tak number lock nahi karte, koi ek-dusre ka number nahi dekh sakta (SHA-256 secret lock).'}
        </p>
      `;
    },
    onStartGame: (players) => {
      settings.maxBalls = Number(document.getElementById('hc-balls')?.value);
      if (isNaN(settings.maxBalls)) settings.maxBalls = 12;
      startTournament(players);
    },
    onSyncState: () => state,
    onEvent: (ev, payload) => {
      if (ev === 'game_state' && payload.state) {
        state = payload.state;
        render();
        if (payload.askRevealFor && localSecret && localSecret.key === payload.askRevealFor && lastRevealedKey !== payload.askRevealFor) {
          lastRevealedKey = payload.askRevealFor;
          room.send('player_action', { kind: 'reveal', num: localSecret.num, salt: localSecret.salt });
        }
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
