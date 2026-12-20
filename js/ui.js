/**
 * बचपना.इन — Shared UI Helpers (Header, Lobby, Toasts, Floating Reactions, Setup Banner)
 */
(function () {
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(msg, kind = 'info', ms = 2800) {
    let box = document.getElementById('toast-container');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toast-container';
      box.className = 'toast-container';
      document.body.appendChild(box);
    }
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s';
      setTimeout(() => el.remove(), 220);
    }, ms);
  }

  function renderHeader(activeHome = false) {
    const header = document.getElementById('site-header');
    if (!header) return;
    const i18n = window.BACHPANA_I18N;
    const muted = window.BACHPANA_AUDIO.isMuted();
    header.innerHTML = `
      <div class="container header-inner">
        <a href="/" class="brand-title">
          <span class="brand-badge">ब</span>
          <span data-i18n="brand">${esc(i18n.t('brand'))}</span>
        </a>
        <div class="header-controls">
          ${!activeHome ? `<a href="/" class="btn btn-sm" data-i18n="backHome">${esc(i18n.t('backHome'))}</a>` : ''}
          <button type="button" id="sound-toggle-btn" class="btn btn-icon" aria-label="Sound Toggle" title="${esc(muted ? i18n.t('soundOff') : i18n.t('soundOn'))}">
            ${muted ? '🔇' : '🔊'}
          </button>
          <div class="lang-toggle" role="group" aria-label="Language">
            <button type="button" data-lang="hi" class="${i18n.lang === 'hi' ? 'active' : ''}">हिंदी</button>
            <button type="button" data-lang="hl" class="${i18n.lang === 'hl' ? 'active' : ''}">Hinglish</button>
          </div>
        </div>
      </div>
    `;
    header.querySelectorAll('.lang-toggle button').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.BACHPANA_AUDIO.click();
        i18n.setLang(btn.getAttribute('data-lang'));
      });
    });
    const muteBtn = document.getElementById('sound-toggle-btn');
    muteBtn.addEventListener('click', () => {
      const m = window.BACHPANA_AUDIO.toggleMute();
      muteBtn.textContent = m ? '🔇' : '🔊';
      muteBtn.title = m ? i18n.t('soundOff') : i18n.t('soundOn');
    });
  }

  function renderReactionBar() {
    if (document.getElementById('reaction-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'reaction-bar';
    bar.className = 'reaction-bar hidden';
    const layer = document.createElement('div');
    layer.id = 'floating-reactions';
    layer.className = 'floating-reactions';
    document.body.appendChild(layer);
    document.body.appendChild(bar);
    refreshReactionBar();
  }

  function refreshReactionBar() {
    const bar = document.getElementById('reaction-bar');
    if (!bar) return;
    const i18n = window.BACHPANA_I18N;
    bar.innerHTML = window.BACHPANA_CONFIG.REACTIONS.map((r) => `
      <button type="button" class="react-btn" data-react="${r.id}">
        <span>${r.emoji}</span>
        <span>${esc(i18n.pick(r))}</span>
      </button>
    `).join('');
   bar.querySelectorAll('.react-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const now = Date.now();
    if (now - (window.__bpLastReactAt || 0) < 1500) return;
    window.__bpLastReactAt = now;
    window.BACHPANA_AUDIO.react();
    window.BACHPANA_ROOM.sendReaction(btn.getAttribute('data-react'));
  });
});
  }

  function showReactionBar(show) {
    renderReactionBar();
    const bar = document.getElementById('reaction-bar');
    if (bar) bar.classList.toggle('hidden', !show);
  }

  function spawnFloatingReaction(payload) {
    let layer = document.getElementById('floating-reactions');
    if (!layer) {
      renderReactionBar();
      layer = document.getElementById('floating-reactions');
    }
    const r = window.BACHPANA_CONFIG.REACTIONS.find((x) => x.id === payload.reactionId);
    if (!r) return;
    window.BACHPANA_AUDIO.react();
    const el = document.createElement('div');
    el.className = 'float-item';
    el.style.left = `${10 + Math.random() * 68}%`;
    el.textContent = `${r.emoji} ${payload.senderName || ''}: ${window.BACHPANA_I18N.pick(r)}`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 2250);
  }

  function renderSetupNoticeHtml(errType = 'NOT_CONFIGURED') {
    const i18n = window.BACHPANA_I18N;
    if (errType === 'SDK_MISSING') {
      return `<div class="setup-banner"><strong>⚠️ ${esc(i18n.t('sdkMissing'))}</strong></div>`;
    }
    return `
      <div class="setup-banner">
        <strong>⚙️ ${esc(i18n.t('setupTitle'))}</strong>
        <p class="mt-1 mb-1">${i18n.t('setupBody')}</p>
      </div>
    `;
  }

  function renderAvatarPicker(container, selected, onPick) {
    container.innerHTML = window.BACHPANA_CONFIG.AVATARS.map((av) => `
      <button type="button" class="avatar-btn ${av === selected ? 'selected' : ''}" data-avatar="${av}">${av}</button>
    `).join('');
    container.querySelectorAll('.avatar-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.BACHPANA_AUDIO.click();
        container.querySelectorAll('.avatar-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        onPick(btn.getAttribute('data-avatar'));
      });
    });
  }

  function renderPlayersList(container, players, hostId) {
    const me = window.BACHPANA_ROOM.getProfile();
    const i18n = window.BACHPANA_I18N;
    const amHost = hostId === me.id;
    if (!players.length) {
      container.innerHTML = `<p class="text-center">${esc(i18n.t('waitingPlayers'))}</p>`;
      return;
    }
    container.innerHTML = players.map((p) => `
      <div class="player-row ${p.id === me.id ? 'me' : ''}">
        <div class="player-info">
          <span class="player-avatar">${esc(p.avatar)}</span>
          <span class="player-name">${esc(p.name)}</span>
        </div>
        <div class="player-badges">
          <span class="chip">${p.device === 'mobile' ? '📱' : '💻'}</span>
          ${p.id === hostId ? `<span class="chip chip-yellow">👑 ${esc(i18n.t('hostBadge'))}</span>` : ''}
          ${p.id === me.id ? `<span class="chip chip-blue">${esc(i18n.t('youBadge'))}</span>` : ''}
          ${amHost && p.id !== me.id ? `<button type="button" class="btn btn-sm btn-danger" data-kick="${esc(p.id)}" title="${esc(i18n.t('kickBtn'))}">✕</button>` : ''}
        </div>
      </div>
    `).join('');
    container.querySelectorAll('[data-kick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.BACHPANA_AUDIO.click();
        window.BACHPANA_ROOM.kickPlayer(btn.getAttribute('data-kick'));
      });
    });
  }

  // Reusable shared entry + lobby controller for all 5 game pages
  function initGamePageShell({ gameMeta, extraSettingsHtml, onStartGame, onSyncState, onPlayersUpdated, onEvent, onHostChange }) {
    const i18n = window.BACHPANA_I18N;
    const room = window.BACHPANA_ROOM;
    renderHeader(false);
    renderReactionBar();

    const root = document.getElementById('game-app');
    const urlParams = new URLSearchParams(window.location.search);
    const urlRoom = (urlParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    const saved = room.getProfile();
    let chosenAvatar = saved.avatar || window.BACHPANA_CONFIG.AVATARS[0];
    let joined = false;

    function showEntryScreen(errCode = '') {
      showReactionBar(false);
      const showSetup = !window.isSupabaseConfigured() || errCode === 'NOT_CONFIGURED' || errCode === 'SDK_MISSING';
      root.innerHTML = `
        <div class="paper-card tape anim-fade-up" style="max-width:600px;margin:12px auto;">
          <div class="flex items-center gap-2 mb-1">
            <span class="chip ${gameMeta.chipColor}">${esc(i18n.pick(gameMeta.tag))}</span>
            <span class="chip">${esc(i18n.t('playersRange', { min: gameMeta.minPlayers, max: gameMeta.maxPlayers }))}</span>
          </div>
          <h1 style="font-family:var(--font-display);margin:4px 0 6px;color:var(--blue-ink);font-size:clamp(1.5rem,4vw,2rem);">
            ${esc(i18n.pick(gameMeta.name))}
          </h1>
          <p style="margin:0 0 12px;color:var(--ink-muted);">${esc(i18n.pick(gameMeta.desc))}</p>
          ${showSetup ? renderSetupNoticeHtml(errCode || 'NOT_CONFIGURED') : ''}
          <label for="bp-name" style="font-weight:800;">${esc(i18n.t('yourName'))}</label>
          <input id="bp-name" class="text-input mt-1 mb-2" maxlength="18" placeholder="${esc(i18n.t('namePlaceholder'))}" value="${esc(saved.name)}" autocomplete="nickname" />
          <div style="font-weight:800;">${esc(i18n.t('pickAvatar'))}</div>
          <div id="bp-avatars" class="avatar-grid"></div>
          <div style="display:grid;grid-template-columns:1fr;gap:10px;" class="mt-2">
            ${urlRoom ? `
              <button type="button" id="bp-join-url" class="btn btn-green btn-lg">
                ${esc(i18n.t('joinRoom'))} (${esc(urlRoom)}) →
              </button>
              <button type="button" id="bp-create-btn" class="btn btn-primary">
                ${esc(i18n.t('createRoom'))}
              </button>
            ` : `
              <button type="button" id="bp-create-btn" class="btn btn-primary btn-lg">
                ${esc(i18n.t('createRoom'))} →
              </button>
              <div class="input-group">
                <input id="bp-code-input" class="text-input code-input" maxlength="8" placeholder="${esc(i18n.t('roomCodePh'))}" />
                <button type="button" id="bp-join-btn" class="btn btn-yellow">${esc(i18n.t('joinRoom'))}</button>
              </div>
            `}
          </div>
          <div id="bp-entry-err" class="mt-1" style="color:var(--accent-red);font-weight:700;"></div>
        </div>
      `;
      renderAvatarPicker(document.getElementById('bp-avatars'), chosenAvatar, (av) => { chosenAvatar = av; });
      const nameEl = document.getElementById('bp-name');
      const errEl = document.getElementById('bp-entry-err');

      async function attemptJoin(code, isCreator) {
        const name = nameEl.value.trim();
        if (!name) {
          errEl.textContent = i18n.t('invalidName');
          nameEl.focus();
          return;
        }
        if (!code || code.length < 4) {
          errEl.textContent = i18n.t('invalidCode');
          return;
        }
        window.BACHPANA_AUDIO.click();
        errEl.textContent = i18n.t('connecting');
        errEl.style.color = 'var(--blue-ink)';
        const res = await room.joinRoom({
          code,
          gameId: gameMeta.id,
          name,
          avatar: chosenAvatar,
          isCreator,
          callbacks: {
            onStatus: (st) => {
              const badge = document.getElementById('bp-conn-status');
              if (!badge) return;
              if (st === 'SUBSCRIBED') {
                badge.textContent = '🟢 ' + i18n.t('connected');
                badge.className = 'chip chip-green';
              } else {
                badge.textContent = '🟡 ' + i18n.t('disconnected');
                badge.className = 'chip chip-yellow';
              }
            },
            onPlayers: (players, hostId) => {
              const plBox = document.getElementById('bp-lobby-players');
              if (plBox) renderPlayersList(plBox, players, hostId);
              updateStartButton(players, hostId);
              if (onPlayersUpdated) onPlayersUpdated(players, hostId);
            },
            onHostChange: (newHostId, amNewHost) => {
              if (amNewHost) toast(i18n.lang === 'hi' ? 'अब तुम इस रूम के नए होस्ट हो! 👑' : 'Ab tum is room ke naye Host ho! 👑', 'success');
              updateStartButton(room.getPlayers(), newHostId);
              if (onHostChange) onHostChange(newHostId, amNewHost);
            },
            onReaction: spawnFloatingReaction,
            onKicked: () => {
              toast(i18n.t('kickedMsg'), 'error', 4000);
              joined = false;
              showEntryScreen();
            },
            onEvent: (ev, payload) => {
              if (ev === 'state_request' && room.isHost() && onSyncState) {
                const snap = onSyncState();
                if (snap) room.send('state_snapshot', { targetId: payload.requesterId, state: snap });
                return;
              }
              if (onEvent) onEvent(ev, payload);
            }
          }
        });
        if (!res.ok) {
          errEl.style.color = 'var(--accent-red)';
          if (res.error === 'NOT_CONFIGURED' || res.error === 'SDK_MISSING') {
            showEntryScreen(res.error);
          } else {
            errEl.textContent = i18n.t('disconnected') + ` (${res.error})`;
          }
          return;
        }
        joined = true;
        window.BACHPANA_AUDIO.schoolBell();
        showLobbyScreen();
      }

      const createBtn = document.getElementById('bp-create-btn');
      createBtn.addEventListener('click', () => {
        attemptJoin(window.BACHPANA_DEVICE.randomCode(window.BACHPANA_CONFIG.ROOM_CODE_LEN), true);
      });

      const urlJoinBtn = document.getElementById('bp-join-url');
      if (urlJoinBtn) {
        urlJoinBtn.addEventListener('click', () => attemptJoin(urlRoom, false));
      }
      const joinBtn = document.getElementById('bp-join-btn');
      const codeInput = document.getElementById('bp-code-input');
      if (joinBtn && codeInput) {
        joinBtn.addEventListener('click', () => attemptJoin(codeInput.value.trim(), false));
        codeInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') attemptJoin(codeInput.value.trim(), false);
        });
      }
      nameEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          if (urlRoom) attemptJoin(urlRoom, false);
          else createBtn.click();
        }
      });
    }

    function updateStartButton(players, hostId) {
      const btn = document.getElementById('bp-start-btn');
      const hint = document.getElementById('bp-start-hint');
      if (!btn || !hint) return;
      const amHost = hostId === room.getProfile().id;
      const okCount = players.length >= gameMeta.minPlayers && players.length <= gameMeta.maxPlayers;
      if (!amHost) {
        btn.classList.add('hidden');
        hint.textContent = i18n.t('hostOnlyStart');
      } else {
        btn.classList.remove('hidden');
        btn.disabled = !okCount;
        hint.textContent = okCount
          ? ''
          : i18n.t('needMorePlayers', { n: gameMeta.minPlayers, c: players.length });
      }
      const switchWrap = document.getElementById('bp-switch-wrap');
      if (switchWrap) switchWrap.classList.toggle('hidden', !amHost);
    }

    function showLobbyScreen() {
      showReactionBar(true);
      const code = room.getCode();
      const waUrl = room.getWhatsAppShareUrl(i18n.pick(gameMeta.name), code, gameMeta.path);
      const otherGames = window.BACHPANA_CONFIG.GAMES.filter((g) => g.id !== gameMeta.id);

      root.innerHTML = `
        <div class="game-topbar">
          <div class="flex items-center flex-wrap gap-1">
            <div class="room-code-pill">
              <span>${esc(i18n.t('roomCodeLabel'))}</span>
              <span class="room-code-val" id="bp-code-val">${esc(code)}</span>
              <button type="button" id="bp-copy-code" class="btn btn-sm" aria-label="Copy code">📋</button>
            </div>
            <span id="bp-conn-status" class="chip chip-green">🟢 ${esc(i18n.t('connected'))}</span>
          </div>
          <button type="button" id="bp-leave-btn" class="btn btn-sm btn-danger">${esc(i18n.t('leaveRoom'))}</button>
        </div>

        <div id="bp-play-area">
          <div class="lobby-layout anim-fade-up">
            <div class="paper-card">
              <h2 style="font-family:var(--font-display);margin:0 0 6px;color:var(--blue-ink);">
                ${esc(i18n.pick(gameMeta.name))}
              </h2>
              <p style="margin:0 0 12px;color:var(--ink-muted);">${esc(i18n.pick(gameMeta.desc))}</p>
              <div class="flex flex-wrap gap-1 mb-2">
                <a href="${waUrl}" target="_blank" rel="noopener" class="btn btn-whatsapp">📲 ${esc(i18n.t('shareWa'))}</a>
                <button type="button" id="bp-copy-link" class="btn btn-yellow">🔗 ${esc(i18n.t('copyLink'))}</button>
              </div>
              <h3 style="margin:12px 0 6px;font-family:var(--font-display);">
                ${esc(i18n.t('onlinePlayers'))} (${gameMeta.minPlayers}–${gameMeta.maxPlayers})
              </h3>
              <div id="bp-lobby-players" class="players-list"></div>
            </div>

            <div class="paper-card">
              <div id="bp-extra-settings">${extraSettingsHtml ? extraSettingsHtml() : ''}</div>
              <button type="button" id="bp-start-btn" class="btn btn-green btn-lg mt-2" disabled>
                🚀 ${esc(i18n.t('startGame'))}
              </button>
              <p id="bp-start-hint" class="mt-1 text-center" style="font-weight:700;color:var(--ink-muted);"></p>
              <div id="bp-switch-wrap" class="mt-3 hidden" style="border-top:2px dashed var(--blue-line);padding-top:12px;">
                <label style="font-weight:800;">${esc(i18n.t('switchGame'))}:</label>
                <div class="flex flex-wrap gap-1 mt-1">
                  ${otherGames.map((g) => `
                    <button type="button" class="btn btn-sm" data-switch-id="${g.id}" data-switch-path="${g.path}">
                      ${esc(i18n.pick(g.name))}
                    </button>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('bp-copy-code').addEventListener('click', async () => {
        window.BACHPANA_AUDIO.click();
        await window.BACHPANA_DEVICE.copyText(code);
        toast(i18n.t('codeCopied'), 'success');
      });
      document.getElementById('bp-copy-link').addEventListener('click', async () => {
        window.BACHPANA_AUDIO.click();
        await window.BACHPANA_DEVICE.copyText(room.getJoinUrl(gameMeta.path, code));
        toast(i18n.t('linkCopied'), 'success');
      });
      document.getElementById('bp-leave-btn').addEventListener('click', async () => {
        window.BACHPANA_AUDIO.click();
        await room.leaveRoom();
        joined = false;
        showEntryScreen();
      });
      document.getElementById('bp-start-btn').addEventListener('click', () => {
        window.BACHPANA_AUDIO.schoolBell();
        if (onStartGame) onStartGame(room.getPlayers());
      });
      root.querySelectorAll('[data-switch-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          window.BACHPANA_AUDIO.click();
          room.switchGame(btn.getAttribute('data-switch-id'), btn.getAttribute('data-switch-path'));
        });
      });

      const players = room.getPlayers();
      renderPlayersList(document.getElementById('bp-lobby-players'), players, room.getHostId());
      updateStartButton(players, room.getHostId());
    }

    function renderWinnerView({ standings, subtitle, onReplay }) {
      const playArea = document.getElementById('bp-play-area');
      if (!playArea) return;
      window.BACHPANA_AUDIO.win();
      window.BACHPANA_SHARE.launchConfetti(2800);
      const code = room.getCode();
      const sorted = [...standings].sort((a, b) => b.score - a.score);
      const top = sorted[0];
      const waMsg = i18n.lang === 'hi'
        ? `🏆 बचपना.इन (${i18n.pick(gameMeta.name)}) में ${top ? top.name : ''} विजेता रहा (${top ? top.score : 0} pts)! तुम भी खेलो: ${window.BACHPANA_CONFIG.SITE_URL}${gameMeta.path}`
        : `🏆 Bachpana.in (${i18n.pick(gameMeta.name)}) mein ${top ? top.name : ''} winner raha (${top ? top.score : 0} pts)! Tum bhi khelo: ${window.BACHPANA_CONFIG.SITE_URL}${gameMeta.path}`;

      playArea.innerHTML = `
        <div class="paper-card anim-pop" style="max-width:680px;margin:0 auto;text-align:center;">
          <h2 style="font-family:var(--font-display);margin:0;color:var(--blue-ink);">🏆 ${esc(i18n.t('winnerTitle'))}</h2>
          <canvas id="bp-winner-canvas" class="share-preview-canvas"></canvas>
          <table class="score-table">
            <thead>
              <tr><th>${esc(i18n.t('rankLabel'))}</th><th>${esc(i18n.t('playerLabel'))}</th><th>${esc(i18n.t('scoreLabel'))}</th></tr>
            </thead>
            <tbody>
              ${sorted.map((p, idx) => `
                <tr class="${idx === 0 ? 'winner-row' : ''}">
                  <td>${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '#' + (idx + 1)}</td>
                  <td>${esc(p.avatar || '')} ${esc(p.name)}</td>
                  <td><strong>${p.score}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="flex flex-wrap justify-center gap-1 mt-2">
            <button type="button" id="bp-dl-card" class="btn btn-yellow">🖼️ ${esc(i18n.t('downloadCard'))}</button>
            <a href="https://wa.me/?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp">📲 ${esc(i18n.t('shareScoreWa'))}</a>
            ${room.isHost() && onReplay ? `<button type="button" id="bp-replay-btn" class="btn btn-green">🔁 ${esc(i18n.t('playAgain'))}</button>` : ''}
            <button type="button" id="bp-back-lobby" class="btn">${esc(i18n.t('lobbyReturn'))}</button>
          </div>
        </div>
      `;

      const canvas = document.getElementById('bp-winner-canvas');
      window.BACHPANA_SHARE.renderWinnerCard(canvas, {
        gameTitle: i18n.pick(gameMeta.name),
        roomCode: code,
        standings: sorted,
        subtitle: subtitle || ''
      });
      document.getElementById('bp-dl-card').addEventListener('click', () => {
        window.BACHPANA_AUDIO.click();
        window.BACHPANA_SHARE.downloadCanvas(canvas, `bachpana-${gameMeta.id}-${code}.png`);
      });
      document.getElementById('bp-back-lobby').addEventListener('click', () => {
        window.BACHPANA_AUDIO.click();
        showLobbyScreen();
      });
      const repBtn = document.getElementById('bp-replay-btn');
      if (repBtn) repBtn.addEventListener('click', () => {
        window.BACHPANA_AUDIO.schoolBell();
        onReplay(room.getPlayers());
      });
    }

    i18n.onChange(() => {
      renderHeader(false);
      refreshReactionBar();
      if (!joined) showEntryScreen();
      else {
        const plBox = document.getElementById('bp-lobby-players');
        if (plBox) showLobbyScreen();
      }
    });

    showEntryScreen();

    return {
      getPlayArea: () => document.getElementById('bp-play-area'),
      showLobbyScreen,
      renderWinnerView,
      isJoined: () => joined
    };
  }

  window.BACHPANA_UI = {
    esc,
    toast,
    renderHeader,
    renderReactionBar,
    refreshReactionBar,
    showReactionBar,
    spawnFloatingReaction,
    renderSetupNoticeHtml,
    initGamePageShell
  };
})();
