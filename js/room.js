/**
 * बचपना.इन — Real Supabase Realtime Room Engine
 * Channel: bachpana-room-{CODE}
 * Features:
 *   - No login (random secret playerId persisted in localStorage)
 *   - Presence (online players, device type, join order, deterministic host transfer)
 *   - Broadcast (game state, UTC timers, actions, reactions, reconnect snapshots, kick)
 *   - Zero-Demo: If Supabase isn't configured, fails honestly with setup message!
 */
(function () {
  const ID_KEY = 'bachpana_player_id';
  const NAME_KEY = 'bachpana_player_name';
  const AVATAR_KEY = 'bachpana_player_avatar';

  let client = null;
  let channel = null;
  let currentCode = '';
  let currentGameId = '';
  let myJoinedAt = 0;
  let playersMap = new Map();
  let kicked = false;
  let handlers = {};

  function getProfile() {
    let id = localStorage.getItem(ID_KEY);
    if (!id) {
      id = window.BACHPANA_DEVICE.randomId('bp');
      localStorage.setItem(ID_KEY, id);
    }
    const name = (localStorage.getItem(NAME_KEY) || '').trim();
    const avatar = localStorage.getItem(AVATAR_KEY) || window.BACHPANA_CONFIG.AVATARS[0];
    return { id, name, avatar };
  }

  function saveProfile(name, avatar) {
    const cleanName = String(name || '').trim().slice(0, 18);
    localStorage.setItem(NAME_KEY, cleanName);
    if (avatar) localStorage.setItem(AVATAR_KEY, avatar);
    return getProfile();
  }

  function getSupabase() {
    if (!window.isSupabaseConfigured()) {
      return { error: 'NOT_CONFIGURED' };
    }
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      return { error: 'SDK_MISSING' };
    }
    if (!client) {
      const cfg = window.BACHPANA_CONFIG;
      client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
        realtime: {
          params: { eventsPerSecond: 15 }
        }
      });
    }
    return { client };
  }

  function getSortedPlayers() {
    return Array.from(playersMap.values()).sort((a, b) => {
      if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
      return a.id.localeCompare(b.id);
    });
  }

  function getHostId() {
    const list = getSortedPlayers();
    return list.length > 0 ? list[0].id : null;
  }

  function isHost() {
    const me = getProfile();
    return Boolean(me.id && getHostId() === me.id);
  }

  function getJoinUrl(gamePath, code) {
    const path = gamePath || window.location.pathname;
    const base = window.location.origin.startsWith('http')
      ? window.location.origin
      : window.BACHPANA_CONFIG.SITE_URL;
    return `${base}${path}?room=${encodeURIComponent(code || currentCode)}`;
  }

  function getWhatsAppShareUrl(gameName, code, gamePath) {
    const link = getJoinUrl(gamePath, code);
    const isHi = window.BACHPANA_I18N.lang === 'hi';
    const msg = isHi
      ? `आ जाओ "${gameName}" खेलते हैं बचपना.इन पर! बिना लॉगिन तुरंत जुड़ो (रूम कोड: ${code}): ${link}`
      : `Aa jao "${gameName}" khelte hain Bachpana.in par! Bina login turant judo (Room Code: ${code}): ${link}`;
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  function rebuildPresence(state) {
    const next = new Map();
    Object.keys(state).forEach((key) => {
      const metas = state[key] || [];
      if (!metas.length) return;
      // Pick the earliest connected entry for that player key
      const sorted = [...metas].sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
      const m = sorted[0];
      if (!m || !m.id) return;
      next.set(m.id, {
        id: m.id,
        name: String(m.name || 'Player').slice(0, 18),
        avatar: m.avatar || '😀',
        device: m.device || 'mobile',
        joinedAt: Number(m.joinedAt) || Date.now()
      });
    });
    const prevHost = getHostId();
    playersMap = next;
    const newHost = getHostId();
    const list = getSortedPlayers();
    if (handlers.onPlayers) handlers.onPlayers(list, newHost);
    if (prevHost && newHost && prevHost !== newHost && handlers.onHostChange) {
      handlers.onHostChange(newHost, newHost === getProfile().id);
    }
  }

  async function send(event, payload = {}) {
    if (!channel) return;
    const me = getProfile();
    try {
      await channel.send({
        type: 'broadcast',
        event,
        payload: {
          ...payload,
          _from: me.id,
          _ts: Date.now()
        }
      });
    } catch (err) {
      console.warn('Broadcast failed:', event, err);
    }
  }

  async function joinRoom({ code, gameId, name, avatar, isCreator = false, callbacks = {} }) {
    kicked = false;
    handlers = callbacks;
    currentCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    currentGameId = gameId || '';

    const sb = getSupabase();
    if (sb.error) return { ok: false, error: sb.error };

    const profile = saveProfile(name, avatar);
    if (!profile.name) return { ok: false, error: 'INVALID_NAME' };
    if (currentCode.length < 4) return { ok: false, error: 'INVALID_CODE' };

    if (channel) {
      try { await channel.unsubscribe(); } catch (_) {}
      channel = null;
    }

    // Preserve earliest join timestamp across refresh within same room if stored
    const roomStampKey = `bachpana_joined_${currentCode}`;
    const savedStamp = Number(sessionStorage.getItem(roomStampKey) || 0);
    if (savedStamp > 0) {
      myJoinedAt = savedStamp;
    } else {
      // Creator gets slightly earlier timestamp to anchor host reliably on fresh room
      myJoinedAt = isCreator ? Date.now() - 500 : Date.now();
      sessionStorage.setItem(roomStampKey, String(myJoinedAt));
    }

    // Update URL cleanly without reload so refresh reconnects to same room
    const url = new URL(window.location.href);
    url.searchParams.set('room', currentCode);
    window.history.replaceState({}, '', url.toString());

    const channelName = `${window.BACHPANA_CONFIG.REALTIME_PREFIX}${currentCode}`;
    channel = sb.client.channel(channelName, {
      config: {
        presence: { key: profile.id },
        broadcast: { self: true, ack: false }
      }
    });

    channel.on('presence', { event: 'sync' }, () => {
      rebuildPresence(channel.presenceState());
    });

    const events = [
      'game_state',
      'player_action',
      'emoji_react',
      'game_select',
      'state_request',
      'state_snapshot',
      'room_kick',
      'chidiya_hold'
    ];
    events.forEach((ev) => {
      channel.on('broadcast', { event: ev }, ({ payload }) => {
        if (!payload) return;
        if (ev === 'room_kick') {
          if (payload.targetId === profile.id && payload._from !== profile.id) {
            kicked = true;
            leaveRoom();
            if (handlers.onKicked) handlers.onKicked();
          }
          return;
        }
        if (ev === 'emoji_react' && handlers.onReaction) {
          handlers.onReaction(payload);
          return;
        }
        if (ev === 'game_select' && handlers.onGameSelect && payload.gamePath) {
          if (payload.gameId !== currentGameId) {
            window.location.href = `${payload.gamePath}?room=${encodeURIComponent(currentCode)}`;
          }
          return;
        }
        if (handlers.onEvent) handlers.onEvent(ev, payload);
      });
    });

    return new Promise((resolve) => {
      let settled = false;
      channel.subscribe(async (status) => {
        if (handlers.onStatus) handlers.onStatus(status);
        if (status === 'SUBSCRIBED') {
          await channel.track({
            id: profile.id,
            name: profile.name,
            avatar: profile.avatar,
            device: window.BACHPANA_DEVICE.deviceType(),
            joinedAt: myJoinedAt
          });
          // Ask host for latest snapshot (for mid-game reconnect)
          setTimeout(() => {
            if (!isHost() && channel) {
              send('state_request', { requesterId: profile.id });
            }
          }, 450);
          if (!settled) {
            settled = true;
            resolve({ ok: true, code: currentCode, profile });
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (!settled) {
            settled = true;
            resolve({ ok: false, error: status });
          }
        }
      });
    });
  }

  async function leaveRoom() {
    if (currentCode) {
      sessionStorage.removeItem(`bachpana_joined_${currentCode}`);
    }
    if (channel) {
      const ch = channel;
      channel = null;
      try {
        await ch.untrack();
        await ch.unsubscribe();
      } catch (_) {}
    }
    playersMap.clear();
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
  }

  async function kickPlayer(targetId) {
    if (!isHost() || !targetId) return;
    await send('room_kick', { targetId });
  }

  async function sendReaction(reactionId) {
    const me = getProfile();
    const r = window.BACHPANA_CONFIG.REACTIONS.find((x) => x.id === reactionId);
    if (!r) return;
    await send('emoji_react', {
      reactionId,
      senderName: me.name || 'Friend',
      senderAvatar: me.avatar
    });
  }

  async function switchGame(gameId, gamePath) {
    if (!isHost()) return;
    await send('game_select', { gameId, gamePath });
  }

  window.BACHPANA_ROOM = {
    getProfile,
    saveProfile,
    getPlayers: getSortedPlayers,
    getHostId,
    isHost,
    getCode: () => currentCode,
    wasKicked: () => kicked,
    getJoinUrl,
    getWhatsAppShareUrl,
    joinRoom,
    leaveRoom,
    send,
    kickPlayer,
    sendReaction,
    switchGame
  };
})();
