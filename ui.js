/**
 * बचपना.इन — Shared UI Helpers (v1.1)
 * Includes:
 *   - 1.5s emoji reaction cooldown (window.__bpLastReactAt) to protect Supabase quota
 *   - Switch-game confirmation modal + broadcast notification + seamless auto-rejoin
 *   - Automatic wrong-game redirect if someone pastes another game's room code on a game page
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
      el.style.transform = 'translateY(-6px)';
      el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, ms);
  }

  function removeModalById(id) {
    const existing = document.getElementById(id);
    if (existing) existing.remove();
  }

  function showSwitchConfirmModal({ targetName, roomCode, onConfirm }) {
    removeModalById('bp-switch-modal');
    const i18n = window.BACHPANA_I18N;
    const hi = i18n.lang === 'hi';

    const backdrop = document.createElement('div');
    backdrop.id = 'bp-switch-modal';
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('data-dismissible', 'true');
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'bp-switch-title');

    backdrop.innerHTML = `
      <div class="modal-box paper-card confirm-modal-card">
        <div class="confirm-modal-badge">${hi ? 'गेम स्विच कन्फ़र्मेशन' : 'Game Switch Confirmation'}</div>
        <h3 id="bp-switch-title" class="confirm-modal-title">
          ${hi ? 'दूसरा गेम चुनें?' : 'Dusra game chunein?'}
        </h3>
        <p class="confirm-modal-desc">
          ${hi
            ? `क्या आप वाकई सभी खिलाड़ियों को <strong>${esc(targetName)}</strong> में ले जाना चाहते हैं?`
            : `Kya aap waqai sabhi khiladiyon ko <strong>${esc(targetName)}</strong> mein le jaana chahte hain?`}
        </p>
        <p class="confirm-modal-note">
          ${hi
            ? `रूम कोड <strong>${esc(roomCode)}</strong> वही रहेगा और सभी खिलाड़ी अपने आप नए गेम में जुड़ जाएँगे।`
            : `Room code <strong>${esc(roomCode)}</strong> wahi rahega aur sabhi khiladi apne aap naye game mein jud jayenge.`}
        </p>
        <div class="confirm-modal-actions">
          <button type="button" id="bp-switch-cancel" class="btn">
            ${hi ? 'रद्द करें' : 'Cancel'}
          </button>
          <button type="button" id="bp-switch-confirm" class="btn btn-primary">
            ${hi ? 'हाँ, गेम बदलें →' : 'Haan, Badlein →'}
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const closeModal = () => {
      document.removeEventListener('keydown', onEsc);
      backdrop.remove();
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') closeModal();
    };

    document.addEventListener('keydown', onEsc);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    document.getElementById('bp-switch-cancel').addEventListener('click', () => {
      window.BACHPANA_AUDIO.click();
      closeModal();
    });

    const confirmBtn = document.getElementById('bp-switch-confirm');
    const cancelBtn = document.getElementById('bp-switch-cancel');
    confirmBtn.addEventListener('click', async () => {
      window.BACHPANA_AUDIO.click();
      confirmBtn.disabled = true;
      cancelBtn.disabled = true;
      confirmBtn.textContent = hi ? 'बदल रहे हैं...' : 'Badal rahe hain...';
      try {
        await onConfirm();
      } finally {
        closeModal();
      }
    });
  }


  const GAME_RULES = {
    'raja-mantri': {
      hi: ['4–6 खिलाड़ी पर्ची खोलें।', 'मंत्री चोर को पहचाने।', 'सही पकड़ पर +800, चूकने पर चोर को पॉइंट्स।'],
      hl: ['4–6 khiladi parchi kholein.', 'Mantri chor ko pehchane.', 'Sahi pakad par +800, chookne par chor ko points.']
    },
    'naam-jagah': {
      hi: ['अक्षर से Name, Place, Animal, Thing लिखें।', 'STOP दबाते ही राउंड लॉक।', 'वोटिंग से स्कोर जुड़ता है।'],
      hl: ['Akshar se Name, Place, Animal, Thing likhein.', 'STOP dabate hi round lock.', 'Voting se score judta hai.']
    },
    'kissa': {
      hi: ['सवाल संख्या (10/20/50/कस्टम) चुनें।', 'अपना किस्सा भी जोड़ सकते हैं।', 'अंदाज़ा लगाकर वोट करें।'],
      hl: ['Sawaal count (10/20/50/custom) chunein.', 'Apna kissa bhi jod sakte hain.', 'Andaaza lagakar vote karein.']
    },
    'chidiya-ud': {
      hi: ['उड़ने वाली चीज़ आते ही हाथ उठाएँ।', 'गलत चीज़ पर आउट।', 'तेज़ रिफ़्लेक्स पर बोनस।'],
      hl: ['Udne wali cheez aate hi haath uthayein.', 'Galat cheez par out.', 'Tez reflex par bonus.']
    },
    'hand-cricket': {
      hi: ['1–6 में से नंबर लॉक करें।', 'नंबर सेम होने पर विकेट।', 'सबसे ज़्यादा रन वाला विजेता।'],
      hl: ['1–6 mein se number lock karein.', 'Number same hone par wicket.', 'Sabse zyada run wala winner.']
    },
    'botal-ghumao': {
      hi: ['बोतल जिसका नाम चुने, वही जवाब दे।', 'सवाल कोई भी पूछ सकता है।', 'होस्ट +10 पॉइंट दे सकता है।'],
      hl: ['Botal jiska naam chune, wahi jawab de.', 'Sawaal koi bhi pooch sakta hai.', 'Host +10 points de sakta hai.']
    },
    'antakshari-quiz': {
      hi: ['अक्षर देखकर सबसे पहले बज़र दबाएँ।', 'गाना लिखें या हिंट चुनें।', 'होस्ट +10 पॉइंट दे।'],
      hl: ['Akshar dekhkar sabse pehle buzzer dabayein.', 'Gaana likhein ya hint chunein.', 'Host +10 points de.']
    }
  };
  function openRulesModal(gameId, title) {
    removeModalById('bp-rules-modal');
    const lang = window.BACHPANA_I18N.lang;
    const r = GAME_RULES[gameId] || { hi: ['मज़े से खेलें!'], hl: ['Maze se khelein!'] };
    const lines = r[lang] || r.hi;
    const backdrop = document.createElement('div');
    backdrop.id = 'bp-rules-modal';
    backdrop.className = 'rules-modal-backdrop';
    backdrop.innerHTML = `<div class="paper-card rules-modal-card anim-pop">
      <h3 class="lobby-title">📖 ${esc(title)} — ${esc(window.BACHPANA_I18N.t('rulesTitle'))}</h3>
      <ul style="padding-left:20px;margin:12px 0;">${lines.map((l) => `<li style="margin-bottom:6px;">${esc(l)}</li>`).join('')}</ul>
      <button type="button" id="bp-rules-close" class="btn btn-primary btn-sm">${esc(window.BACHPANA_I18N.t('closeBtn'))}</button>
    </div>`;
    document.body.appendChild(backdrop);
    const close = () => backdrop.remove();
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    document.getElementById('bp-rules-close').addEventListener('click', close);
  }

  function renderHeader(activeHome = false) {
    const header = document.getElementById('site-header');
    if (!header) return;
    const i18n = window.BACHPANA_I18N;
    const muted = window.BACHPANA_AUDIO.isMuted();
    header.innerHTML = `
      <div class="container header-inner">
        <a href="/" class="brand-title">
          <img src="/assets/images/logo.svg" alt="बचपन" class="brand-logo-img" />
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
    // 1.5s cooldown preserved to protect Supabase Realtime message quota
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
    const isAutoSwitch = urlParams.get('auto') === '1';
    const saved = room.getProfile();
    let chosenAvatar = saved.avatar || window.BACHPANA_CONFIG.AVATARS[0];
    let joined = false;
    let switchingRoom = false;

    function showEntryScreen(errCode = '') {
      showReactionBar(false);
      removeModalById('bp-switch-modal');
      const showSetup = !window.isSupabaseConfigured() || errCode === 'NOT_CONFIGURED' || errCode === 'SDK_MISSING';
      root.innerHTML = `
        <div class="paper-card tape anim-fade-up entry-card">
          <div class="flex items-center flex-wrap gap-1 mb-1">
            <span class="chip ${gameMeta.chipColor}">${esc(i18n.pick(gameMeta.tag))}</span>
            <span class="chip">${esc(i18n.t('playersRange', { min: gameMeta.minPlayers, max: gameMeta.maxPlayers }))}</span>
          </div>
          <h1 class="entry-title">
            ${esc(i18n.pick(gameMeta.name))}
          </h1>
          <p class="entry-desc">${esc(i18n.pick(gameMeta.desc))}</p>
          ${showSetup ? renderSetupNoticeHtml(errCode || 'NOT_CONFIGURED') : ''}
          <label for="bp-name" class="field-label">${esc(i18n.t('yourName'))}</label>
          <input id="bp-name" class="text-input mt-1 mb-2" maxlength="18" placeholder="${esc(i18n.t('namePlaceholder'))}" value="${esc(saved.name)}" autocomplete="nickname" />
          <div class="field-label">${esc(i18n.t('pickAvatar'))}</div>
          <div id="bp-avatars" class="avatar-grid"></div>
          <div class="entry-actions mt-2">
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
                <input id="bp-code-input" class="text-input code-input" maxlength="8" autocomplete="off" placeholder="${esc(i18n.t('roomCodePh'))}" />
                <button type="button" id="bp-join-btn" class="btn btn-yellow">${esc(i18n.t('joinRoom'))}</button>
              </div>
            `}
          </div>
          <div id="bp-entry-err" class="mt-1 entry-err"></div>
        </div>
      `;
      renderAvatarPicker(document.getElementById('bp-avatars'), chosenAvatar, (av) => { chosenAvatar = av; });
      const nameEl = document.getElementById('bp-name');
      const errEl = document.getElementById('bp-entry-err');

      async function attemptJoin(code, isCreator, isAuto = false) {
        if (switchingRoom) return;
        const cleanCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
        const name = nameEl.value.trim();
        if (!name) {
          errEl.textContent = i18n.t('invalidName');
          errEl.style.color = 'var(--accent-red)';
          nameEl.focus();
          return;
        }
        if (!cleanCode || cleanCode.length < 4) {
          errEl.textContent = i18n.t('invalidCode');
          errEl.style.color = 'var(--accent-red)';
          return;
        }
        if (!isAuto) window.BACHPANA_AUDIO.click();
        errEl.textContent = i18n.t('connecting');
        errEl.style.color = 'var(--blue-ink)';

        // If joining manually on a game page, auto-redirect if this code belongs to another live game
        if (!isCreator && !isAuto && typeof room.findRoomGame === 'function') {
          const probe = await room.findRoomGame(cleanCode, 3500);
          if (probe.ok && probe.game && probe.game.id !== gameMeta.id) {
            switchingRoom = true;
            room.saveProfile(name, chosenAvatar);
            const targetName = i18n.pick(probe.game.name);
            toast(
              i18n.lang === 'hi'
                ? `यह कोड "${targetName}" का है — सही गेम में ले जा रहे हैं...`
                : `Yeh code "${targetName}" ka hai — sahi game mein le ja rahe hain...`,
              'info',
              2200
            );
            setTimeout(() => {
              window.location.href = `${probe.game.path}?room=${encodeURIComponent(probe.code)}&auto=1`;
            }, 650);
            return;
          }
        }

        const res = await room.joinRoom({
          code: cleanCode,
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
            onGameSelect: (payload) => {
              if (switchingRoom || payload.gameId === gameMeta.id) return;
              switchingRoom = true;
              removeModalById('bp-switch-modal');
              const targetMeta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === payload.gameId);
              const targetLabel = targetMeta ? i18n.pick(targetMeta.name) : (payload.gameName || 'Game');
              toast(
                i18n.lang === 'hi'
                  ? `होस्ट ने गेम बदल दिया — "${targetLabel}" में जा रहे हैं...`
                  : `Host ne game badal diya — "${targetLabel}" mein ja rahe hain...`,
                'success',
                2200
              );
              setTimeout(() => {
                window.location.href = `${payload.gamePath}?room=${encodeURIComponent(room.getCode())}&auto=1`;
              }, 850);
            },
            onReaction: spawnFloatingReaction,
            onKicked: () => {
              removeModalById('bp-switch-modal');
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
        attemptJoin(window.BACHPANA_DEVICE.randomCode(window.BACHPANA_CONFIG.ROOM_CODE_LEN), true, false);
      });

      const urlJoinBtn = document.getElementById('bp-join-url');
      if (urlJoinBtn) {
        urlJoinBtn.addEventListener('click', () => attemptJoin(urlRoom, false, false));
      }
      const joinBtn = document.getElementById('bp-join-btn');
      const codeInput = document.getElementById('bp-code-input');
      if (joinBtn && codeInput) {
        joinBtn.addEventListener('click', () => attemptJoin(codeInput.value.trim(), false, false));
        codeInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') attemptJoin(codeInput.value.trim(), false, false);
        });
      }
      nameEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          if (urlRoom) attemptJoin(urlRoom, false, false);
          else createBtn.click();
        }
      });

      return attemptJoin;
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
              <button type="button" id="bp-copy-code" class="btn btn-sm btn-copy-code" aria-label="Copy code">📋</button>
            </div>
            <span id="bp-conn-status" class="chip chip-green">🟢 ${esc(i18n.t('connected'))}</span>
          </div>
          <div class="flex gap-1"><button type="button" id="bp-rules-btn" class="btn btn-sm">📖 ${esc(i18n.t('rulesBtn'))}</button><button type="button" id="bp-leave-btn" class="btn btn-sm btn-danger">${esc(i18n.t('leaveRoom'))}</button></div>
        </div>

        <div id="bp-play-area">
          <div class="lobby-layout anim-fade-up">
            <div class="paper-card">
              <h2 class="lobby-title">
                ${esc(i18n.pick(gameMeta.name))}
              </h2>
              <p class="lobby-desc">${esc(i18n.pick(gameMeta.desc))}</p>
              <div class="flex flex-wrap gap-1 mb-2">
                <a href="${waUrl}" target="_blank" rel="noopener" class="btn btn-whatsapp">${esc(i18n.t('shareWa'))}</a>
                <button type="button" id="bp-copy-link" class="btn btn-yellow">${esc(i18n.t('copyLink'))}</button>
              </div>
              <h3 class="lobby-subtitle">
                ${esc(i18n.t('onlinePlayers'))} (${gameMeta.minPlayers}–${gameMeta.maxPlayers})
              </h3>
              <div id="bp-lobby-players" class="players-list"></div>
            </div>

            <div class="paper-card">
              <div id="bp-extra-settings">${extraSettingsHtml ? extraSettingsHtml() : ''}</div>
              <button type="button" id="bp-start-btn" class="btn btn-green btn-lg mt-2" disabled>
                ${esc(i18n.t('startGame'))} →
              </button>
              <p id="bp-start-hint" class="mt-1 text-center lobby-hint"></p>
              <div id="bp-switch-wrap" class="mt-3 hidden switch-game-wrap">
                <label class="field-label">${esc(i18n.t('switchGame'))}:</label>
                <div class="flex flex-wrap gap-1 mt-1">
                  ${otherGames.map((g) => `
                    <button type="button" class="btn btn-sm switch-game-btn" data-switch-id="${g.id}" data-switch-path="${g.path}">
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
      const rBtn = document.getElementById('bp-rules-btn'); if (rBtn) rBtn.addEventListener('click', () => openRulesModal(gameMeta.id, i18n.pick(gameMeta.name)));
      document.getElementById('bp-leave-btn').addEventListener('click', async () => {
        window.BACHPANA_AUDIO.click();
        removeModalById('bp-switch-modal');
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
          const targetId = btn.getAttribute('data-switch-id');
          const targetPath = btn.getAttribute('data-switch-path');
          const targetMeta = window.BACHPANA_CONFIG.GAMES.find((g) => g.id === targetId);
          const targetName = targetMeta ? i18n.pick(targetMeta.name) : btn.textContent.trim();
          showSwitchConfirmModal({
            targetName,
            roomCode: code,
            onConfirm: async () => {
              const ok = await room.switchGame(targetId, targetPath, targetName);
              if (!ok) {
                toast(
                  i18n.lang === 'hi'
                    ? 'सिर्फ़ होस्ट गेम बदल सकता है।'
                    : 'Sirf host game badal sakta hai.',
                  'error'
                );
              }
            }
          });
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
        <div class="paper-card anim-pop winner-card">
          <h2 class="lobby-title">🏆 ${esc(i18n.t('winnerTitle'))}</h2>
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
            <button type="button" id="bp-dl-card" class="btn btn-yellow">${esc(i18n.t('downloadCard'))}</button>
            <a href="https://wa.me/?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener" class="btn btn-whatsapp">${esc(i18n.t('shareScoreWa'))}</a>
            ${room.isHost() && onReplay ? `<button type="button" id="bp-replay-btn" class="btn btn-green">${esc(i18n.t('playAgain'))}</button>` : ''}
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

    const attemptJoinFn = showEntryScreen();

    // Seamlessly reconnect into switched game when arriving via ?room=CODE&auto=1
    if (isAutoSwitch && urlRoom && saved.name && window.isSupabaseConfigured() && typeof attemptJoinFn === 'function') {
      setTimeout(() => { attemptJoinFn(urlRoom, false, true); }, 60);
    }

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
