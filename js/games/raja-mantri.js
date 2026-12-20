/**
 * बचपना.इन — राजा-मंत्री-चोर-सिपाही (Real Multiplayer, Pure Independent Random)
 * Strict Rule: Every round runs a fresh unbiased Fisher-Yates + crypto.getRandomValues shuffle.
 * NO rotation, NO round history tracking — same player CAN get same role multiple times by chance!
 */
(function () {
  const i18n = window.BACHPANA_I18N;
  const ui = window.BACHPANA_UI;
  const room = window.BACHPANA_ROOM;
  const dev = window.BACHPANA_DEVICE;
  const sfx = window.BACHPANA_AUDIO;
  const meta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === 'raja-mantri');

  const ROLE_DEFS = {
    raja:   { emoji: '👑', pts: 1000, hi: 'राजा',   hl: 'Raja',   cls: 'role-raja' },
    mantri: { emoji: '🧐', pts: 800,  hi: 'मंत्री',  hl: 'Mantri', cls: 'role-mantri' },
    wazir:  { emoji: '🪶', pts: 600,  hi: 'वज़ीर',  hl: 'Wazir',  cls: 'role-wazir' },
    sipahi: { emoji: '🛡️', pts: 500,  hi: 'सिपाही', hl: 'Sipahi', cls: 'role-sipahi' },
    kotwal: { emoji: '🎺', pts: 400,  hi: 'कोतवाल', hl: 'Kotwal', cls: 'role-kotwal' },
    chor:   { emoji: '🥷', pts: 0,    hi: 'चोर',    hl: 'Chor',   cls: 'role-chor' }
  };

  const CHOR_TASKS = [
    { hi: 'बचपन में मम्मी से किस बात पर सबसे ज़्यादा डाँट पड़ी थी — 1 लाइन में बताओ!', hl: 'Bachpan mein mummy se kis baat par sabse zyada daant padi thi — 1 line mein batao!' },
    { hi: 'स्कूल में होमवर्क न करने का अपना सबसे फ़र्ज़ी बहाना सुनाओ!', hl: 'School mein homework na karne ka apna sabse farzi bahana sunao!' },
    { hi: 'जिसको सबसे ज़्यादा बार चुपके से चिढ़ाया हो, उसका पहला अक्षर बताओ!', hl: 'Jisko sabse zyada baar chupke se chidhaya ho, uska pehla akshar batao!' },
    { hi: 'अपने पुराने स्कूल की असेंबली वाली कोई एक मज़ेदार याद साझा करो!', hl: 'Apne purane school ki assembly wali koi ek mazedaar yaad share karo!' },
    { hi: 'बचपन के किस कार्टून का थीम सॉन्ग आज भी याद है? 2 लाइन गाकर दिखाओ!', hl: 'Bachpan ke kis cartoon ka theme song aaj bhi yaad hai? 2 line gaakar dikhao!' },
    { hi: 'मम्मी के पर्स या किचन से क्या चुराकर खाया है? ईमानदारी से क़बूल करो!', hl: 'Mummy ke purse ya kitchen se kya churakar khaya hai? Imaandari se qabool karo!' },
    { hi: 'गली क्रिकेट या लूडो में की गई सबसे बड़ी बेईमानी बताओ!', hl: 'Gali cricket ya Ludo mein ki gayi sabse badi beimaani batao!' },
    { hi: 'बचपन का तुम्हारा सबसे अजीब निकनेम क्या था?', hl: 'Bachpan ka tumhara sabse ajeeb nickname kya tha?' },
    { hi: 'परीक्षा में जब कुछ नहीं आया, तो कॉपी में क्या लिख आए थे?', hl: 'Exam mein jab kuch nahi aaya, to copy mein kya likh aaye the?' },
    { hi: 'मेहमानों के आने पर सबसे पहला बहाना बनाकर कहाँ भागते थे?', hl: 'Mehmanon ke aane par sabse pehla bahana banakar kahan bhaagte the?' },
    { hi: 'किसी दोस्त से उधार ली हुई कौन-सी चीज़ आज तक वापस नहीं की?', hl: 'Kisi dost se udhaar li hui kaun-si cheez aaj tak wapas nahi ki?' },
    { hi: 'अपने पास के किसी भी दोस्त की अच्छी आवाज़ में एक लाइन मिमिक्री करो!', hl: 'Apne kisi bhi dost ki aawaaz mein ek line mimicry karo!' }
  ];

  function rolesForCount(n) {
    if (n === 5) return ['raja', 'mantri', 'wazir', 'sipahi', 'chor'];
    if (n >= 6) return ['raja', 'mantri', 'wazir', 'sipahi', 'kotwal', 'chor'];
    return ['raja', 'mantri', 'sipahi', 'chor'];
  }

  let totalRoundsSetting = 5;
  let state = null;
  let myFlipped = false;

  function broadcastState() {
    if (!room.isHost() || !state) return;
    room.send('game_state', { state });
  }

  function startNewMatch(players) {
    const active = players.slice(0, 6);
    const scores = {};
    active.forEach((p) => { scores[p.id] = 0; });
    state = {
      phase: 'dealing',
      round: 0,
      totalRounds: totalRoundsSetting,
      players: active.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar })),
      scores,
      assignments: {},
      rajaRevealed: false,
      mantriRevealed: false,
      guessedId: null,
      roundDelta: {},
      task: null,
      shuffleSeed: Date.now()
    };
    dealFreshRound();
  }

  // PURE INDEPENDENT RANDOM SHUFFLE — NO ROTATION, NO HISTORY!
  function dealFreshRound() {
    state.round += 1;
    state.phase = 'dealing';
    state.rajaRevealed = false;
    state.mantriRevealed = false;
    state.guessedId = null;
    state.roundDelta = {};
    state.task = null;
    state.shuffleSeed = Date.now();

    const pIds = state.players.map((p) => p.id);
    const freshSlips = dev.cryptoShuffle(rolesForCount(pIds.length));
    const nextAssignments = {};
    pIds.forEach((id, idx) => { nextAssignments[id] = freshSlips[idx]; });
    state.assignments = nextAssignments;
    broadcastState();
  }

  function getPlayerByRole(roleKey) {
    return state.players.find((p) => state.assignments[p.id] === roleKey) || null;
  }

  function resolveGuess(suspectId) {
    if (state.phase !== 'guessing' || !suspectId) return;
    const mantri = getPlayerByRole('mantri');
    const chor = getPlayerByRole('chor');
    if (!mantri || !chor) return;

    state.guessedId = suspectId;
    const caught = suspectId === chor.id;
    const delta = {};
    state.players.forEach((p) => {
      const r = state.assignments[p.id];
      if (r === 'mantri') delta[p.id] = caught ? 800 : 0;
      else if (r === 'chor') delta[p.id] = caught ? 0 : 800;
      else delta[p.id] = ROLE_DEFS[r].pts;
      state.scores[p.id] = (state.scores[p.id] || 0) + delta[p.id];
    });
    state.roundDelta = delta;
    state.caught = caught;
    state.task = dev.cryptoShuffle(CHOR_TASKS)[0];
    state.phase = 'result';
    broadcastState();
  }

  let prevPhaseKey = '';

  function render() {
    const area = shell.getPlayArea();
    if (!area || !state) return;
    const me = room.getProfile();
    const myRole = state.assignments[me.id];
    const myDef = ROLE_DEFS[myRole];
    const raja = getPlayerByRole('raja');
    const mantri = getPlayerByRole('mantri');
    const chor = getPlayerByRole('chor');
    const hi = i18n.lang === 'hi';

    const phaseKey = `${state.round}-${state.phase}-${state.rajaRevealed}-${state.mantriRevealed}`;
    if (phaseKey !== prevPhaseKey) {
      if (state.phase === 'dealing' && state.rajaRevealed === false) {
        myFlipped = false;
        sfx.shuffle();
      } else if (state.phase === 'guessing') {
        sfx.whistle();
      } else if (state.phase === 'result') {
        if (state.caught) sfx.correct();
        else sfx.wrong();
      }
      prevPhaseKey = phaseKey;
    }

    if (state.phase === 'final') {
      const standings = state.players.map((p) => ({
        ...p,
        score: state.scores[p.id] || 0
      }));
      shell.renderWinnerView({
        standings,
        subtitle: hi ? `${state.totalRounds} रैंडम राउंड पूरे हुए!` : `${state.totalRounds} random rounds poore hue!`,
        onReplay: (players) => startNewMatch(players)
      });
      return;
    }

    const sortedBoard = [...state.players]
      .map((p) => ({ ...p, score: state.scores[p.id] || 0 }))
      .sort((a, b) => b.score - a.score);

    const isMantri = myRole === 'mantri';
    const isRaja = myRole === 'raja';

    // Hidden suspects (everyone except Raja & Mantri)
    const suspects = state.players.filter((p) => {
      const r = state.assignments[p.id];
      return r !== 'raja' && r !== 'mantri';
    });

    area.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-1 mb-2">
        <span class="chip chip-yellow">🎲 ${hi ? 'राउंड' : 'Round'} ${state.round} / ${state.totalRounds}</span>
        <span class="chip chip-blue">🔀 ${hi ? 'शुद्ध रैंडम पर्ची (कोई बारी नहीं)' : 'Pure Random Parchi'}</span>
      </div>

      <div class="rm-stage">
        <div class="paper-card text-center">
          <h3 style="margin:0 0 4px;font-family:var(--font-display);color:var(--blue-ink);">
            ${hi ? 'तुम्हारी गुप्त पर्ची' : 'Tumhari Gupt Parchi'}
          </h3>
          <p style="margin:0;font-size:0.9rem;color:var(--ink-muted);">
            ${hi ? 'खोलने के लिए पर्ची पर टैप करो' : 'Kholne ke liye parchi par tap karo'}
          </p>
          <div class="chit-scene">
            <div class="chit-card ${myFlipped ? 'flipped' : ''} ${state.phase === 'dealing' && !myFlipped ? 'shuffling' : ''}" id="rm-chit" tabindex="0" role="button" aria-label="Flip paper chit">
              <div class="chit-face chit-front">
                <span style="font-size:3rem;margin-top:24px;">📜</span>
                <strong style="font-family:var(--font-display);font-size:1.35rem;margin-top:8px;">
                  ${hi ? 'पर्ची खोलो!' : 'Parchi Kholo!'}
                </strong>
                <span style="font-size:0.82rem;margin-top:4px;opacity:0.75;">Tap / Enter</span>
              </div>
              <div class="chit-face chit-back ${myDef ? myDef.cls : ''}">
                <div class="role-emoji">${myDef ? myDef.emoji : '❓'}</div>
                <h4 class="role-title">${myDef ? i18n.pick(myDef) : '-'}</h4>
                <div class="role-pts">${myDef ? myDef.pts : 0} pts</div>
              </div>
            </div>
          </div>
        </div>

        <div class="paper-card">
          ${state.phase === 'dealing' ? `
            <h3 style="margin:0 0 8px;font-family:var(--font-display);color:var(--blue-ink);">
              ${hi ? 'चरण 1: राजा की घोषणा' : 'Step 1: Raja ki Ghoshna'}
            </h3>
            ${!state.rajaRevealed ? `
              <p>${hi ? 'सभी दोस्त अपनी पर्ची देखें। जिस दोस्त को <b>राजा</b> मिला है, वह बटन दबाकर बुलाए: <em>“मेरा मंत्री कौन?”</em>' : 'Sabhi dost apni parchi dekhein. Jisko <b>Raja</b> mila hai, wo button dabakar bulaye: <em>“Mera Mantri kaun?”</em>'}</p>
              ${(isRaja || room.isHost()) ? `
                <button type="button" id="rm-raja-call" class="btn btn-yellow btn-lg mt-2">
                  👑 ${isRaja ? (hi ? 'मैं राजा हूँ — मेरा मंत्री कौन?' : 'Main Raja hoon — Mera Mantri kaun?') : (hi ? 'होस्ट: राजा-मंत्री राउंड आगे बढ़ाएँ' : 'Host: Round Aage Badhayein')}
                </button>
              ` : `<p class="chip chip-blue mt-2">${hi ? 'राजा की आवाज़ का इंतज़ार है...' : 'Raja ki aawaaz ka intezaar hai...'}</p>`}
            ` : `
              <div class="chip chip-yellow mb-2">👑 ${hi ? 'राजा' : 'Raja'}: ${ui.esc(raja?.avatar)} ${ui.esc(raja?.name)} (1000)</div>
              <p>${hi ? 'राजा ने पूछा: <b>“मेरा मंत्री कौन?”</b> अब मंत्री अपनी पर्ची दिखाए!' : 'Raja ne pucha: <b>“Mera Mantri kaun?”</b> Ab Mantri apni parchi dikhaye!'}</p>
              ${(isMantri || room.isHost()) ? `
                <button type="button" id="rm-mantri-call" class="btn btn-primary btn-lg mt-2">
                  🧐 ${isMantri ? (hi ? 'मैं मंत्री हूँ — चोर ढूँढने दो!' : 'Main Mantri hoon — Chor dhoondhne do!') : (hi ? 'होस्ट: मंत्री सामने आएँ' : 'Host: Mantri saamne aayein')}
                </button>
              ` : `<p class="chip chip-blue mt-2">${hi ? 'मंत्री के सामने आने का इंतज़ार...' : 'Mantri ke saamne aane ka intezaar...'}</p>`}
            `}
          ` : ''}

          ${state.phase === 'guessing' ? `
            <div class="flex flex-wrap gap-1 mb-2">
              <span class="chip chip-yellow">👑 ${ui.esc(raja?.name)}</span>
              <span class="chip chip-blue">🧐 ${ui.esc(mantri?.name)}</span>
            </div>
            <h3 style="margin:4px 0 6px;font-family:var(--font-display);color:var(--blue-ink);">
              ${hi ? 'चरण 2: असली चोर को पकड़ो!' : 'Step 2: Asli Chor ko Pakdo!'}
            </h3>
            ${isMantri ? `
              <p style="margin:0;">${hi ? 'मंत्री जी, इन बाक़ी खिलाड़ियों में से असली चोर पर टैप करो:' : 'Mantri ji, in baaki khiladiyon mein se asli Chor par tap karo:'}</p>
              <div class="suspect-grid">
                ${suspects.map((p) => `
                  <button type="button" class="suspect-btn" data-suspect="${ui.esc(p.id)}">
                    <span style="font-size:2rem;">${ui.esc(p.avatar)}</span>
                    <span>${ui.esc(p.name)}</span>
                    <span class="chip chip-red">🕵️ ${hi ? 'यही चोर है?' : 'Yahi Chor?'}</span>
                  </button>
                `).join('')}
              </div>
            ` : `
              <p>${hi ? `मंत्री <b>${ui.esc(mantri?.name)}</b> सोच रहे हैं कि असली चोर कौन है...` : `Mantri <b>${ui.esc(mantri?.name)}</b> soch rahe hain ki asli Chor kaun hai...`}</p>
              <div class="suspect-grid">
                ${suspects.map((p) => `
                  <div class="suspect-btn" style="opacity:0.85;">
                    <span style="font-size:1.8rem;">${ui.esc(p.avatar)}</span>
                    <span>${ui.esc(p.name)}</span>
                    <span class="chip">❓</span>
                  </div>
                `).join('')}
              </div>
            `}
          ` : ''}

          ${state.phase === 'result' ? `
            <div class="text-center">
              <div class="hc-event-stamp ${state.caught ? 'boundary' : ''}" style="font-size:1.35rem;">
                ${state.caught
                  ? (hi ? '🚨 चोर पकड़ा गया!' : '🚨 Chor Pakda Gaya!')
                  : (hi ? '💨 चोर बच निकला! पॉइंट्स पलटे!' : '💨 Chor Bach Nikla! Points Palte!')}
              </div>
            </div>
            <div class="round-result-grid">
              ${state.players.map((p) => {
                const r = state.assignments[p.id];
                const def = ROLE_DEFS[r];
                const got = state.roundDelta[p.id] || 0;
                return `
                  <div class="revealed-slip ${def.cls}">
                    <div style="font-size:1.5rem;">${def.emoji}</div>
                    <div><strong>${ui.esc(p.name)}</strong></div>
                    <div style="font-weight:800;">${i18n.pick(def)}</div>
                    <div class="chip mt-1">+${got}</div>
                  </div>
                `;
              }).join('')}
            </div>
            ${state.task ? `
              <div class="task-card">
                <strong>🎯 ${hi ? `चोर (${ui.esc(chor?.name)}) के लिए यादों का सवाल:` : `Chor (${ui.esc(chor?.name)}) ke liye yaadon ka sawal:`}</strong>
                <p style="margin:6px 0 0;font-weight:700;">${ui.esc(i18n.pick(state.task))}</p>
              </div>
            ` : ''}
            ${room.isHost() ? `
              <button type="button" id="rm-next-btn" class="btn btn-green btn-lg mt-2">
                ${state.round >= state.totalRounds
                  ? (hi ? '🏆 विजेता स्कोरकार्ड देखें' : '🏆 Winner Scorecard Dekhein')
                  : (hi ? '🔀 अगला रैंडम राउंड शुरू करें' : '🔀 Agla Random Round Shuru Karein')}
              </button>
            ` : `<p class="text-center mt-2" style="font-weight:700;color:var(--ink-muted);">${hi ? 'अगले राउंड के लिए होस्ट का इंतज़ार...' : 'Agle round ke liye host ka intezaar...'}</p>`}
          ` : ''}

          <div class="mt-3" style="border-top:2px dashed var(--blue-line);padding-top:10px;">
            <strong>📊 ${hi ? 'लाइव स्कोरबोर्ड' : 'Live Scoreboard'}</strong>
            <table class="score-table">
              <tbody>
                ${sortedBoard.map((p, idx) => `
                  <tr class="${idx === 0 ? 'winner-row' : ''}">
                    <td>${idx === 0 ? '🥇' : '#' + (idx + 1)} ${ui.esc(p.avatar)} ${ui.esc(p.name)}</td>
                    <td style="text-align:right;"><strong>${p.score}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const chit = document.getElementById('rm-chit');
    if (chit) {
      const flip = () => {
        myFlipped = !myFlipped;
        sfx.paperFlip();
        dev.vibrate(20);
        chit.classList.toggle('flipped', myFlipped);
      };
      chit.addEventListener('click', flip);
      chit.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
      });
    }

    const rBtn = document.getElementById('rm-raja-call');
    if (rBtn) rBtn.addEventListener('click', () => {
      sfx.schoolBell();
      room.send('player_action', { kind: 'raja_reveal' });
    });

    const mBtn = document.getElementById('rm-mantri-call');
    if (mBtn) mBtn.addEventListener('click', () => {
      room.send('player_action', { kind: 'mantri_reveal' });
    });

    area.querySelectorAll('[data-suspect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        area.querySelectorAll('[data-suspect]').forEach((b) => { b.disabled = true; });
        sfx.click();
        room.send('player_action', { kind: 'mantri_guess', suspectId: btn.getAttribute('data-suspect') });
      });
    });

    const nextBtn = document.getElementById('rm-next-btn');
    if (nextBtn) nextBtn.addEventListener('click', () => {
      sfx.click();
      if (state.round >= state.totalRounds) {
        state.phase = 'final';
        broadcastState();
      } else {
        dealFreshRound();
      }
    });
  }

  function handleAction(payload) {
    if (!room.isHost() || !state) return;
    if (payload.kind === 'raja_reveal' && state.phase === 'dealing') {
      state.rajaRevealed = true;
      broadcastState();
    } else if (payload.kind === 'mantri_reveal' && state.phase === 'dealing' && state.rajaRevealed) {
      state.mantriRevealed = true;
      state.phase = 'guessing';
      broadcastState();
    } else if (payload.kind === 'mantri_guess' && state.phase === 'guessing') {
      const mantri = getPlayerByRole('mantri');
      if (mantri && payload._from === mantri.id) {
        resolveGuess(payload.suspectId);
      }
    }
  }

  const shell = ui.initGamePageShell({
    gameMeta: meta,
    extraSettingsHtml: () => {
      const hi = i18n.lang === 'hi';
      return `
        <h3 style="margin:0 0 8px;font-family:var(--font-display);">${hi ? 'राउंड सेटिंग्स' : 'Round Settings'}</h3>
        <label for="rm-rounds" style="font-weight:700;">${i18n.t('roundsLabel')}</label>
        <select id="rm-rounds" class="select-input mt-1">
          <option value="3">3 ${hi ? 'राउंड' : 'Rounds'}</option>
          <option value="5" selected>5 ${hi ? 'राउंड' : 'Rounds'}</option>
          <option value="7">7 ${hi ? 'राउंड' : 'Rounds'}</option>
          <option value="10">10 ${hi ? 'राउंड' : 'Rounds'}</option>
        </select>
        <p class="mt-2" style="font-size:0.88rem;color:var(--ink-muted);">
          🎲 ${hi ? 'हर राउंड में असली रैंडम शफ़ल चलता है — एक खिलाड़ी को संयोग से लगातार या कई बार वही रोल मिल सकता है।' : 'Har round mein asli random shuffle chalta hai — ek khiladi ko sanyog se lagataar ya kai baar wahi role mil sakta hai.'}
        </p>
      `;
    },
    onStartGame: (players) => {
      const sel = document.getElementById('rm-rounds');
      totalRoundsSetting = sel ? Number(sel.value) || 5 : 5;
      startNewMatch(players);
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
