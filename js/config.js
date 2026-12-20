/**
 * बचपना.इन (Bachpana.in) — Central Configuration
 *
 * स्टेप: अपना Supabase Project URL और Publishable / anon Key नीचे डालें।
 * चेतावनी: service_role key या कोई भी secret key कभी यहाँ न डालें!
 */
window.BACHPANA_CONFIG = {
  BRAND_HI: 'बचपना.इन',
  BRAND_HL: 'Bachpana.in',
  SITE_URL: 'https://bachpana.in',

  // यहाँ अपनी असली Supabase जानकारी भरें:
  SUPABASE_URL: 'https://idfljfkomlwoksrafuvk.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_Wy0BNmyF0yv3e1E1OGf0Vg_wBx8Gasz',

  REALTIME_PREFIX: 'bachpana-room-',
  ROOM_CODE_LEN: 5,

  AVATARS: ['🦁', '🐼', '🦊', '🐯', '🐸', '🐵', '🦄', '🐧', '🐨', '🦋', '🦖', '🦉', '😎', '🤓', '🤠', '🧙'],

  GAMES: [
    {
      id: 'raja-mantri',
      path: '/games/raja-mantri.html',
      image: '/assets/images/raja-mantri.svg',
      minPlayers: 4,
      maxPlayers: 6,
      chipColor: 'chip-yellow',
      name: { hi: 'राजा-मंत्री-चोर-सिपाही', hl: 'Raja-Mantri-Chor-Sipahi' },
      desc: {
        hi: 'कागज़ की पर्ची मुड़ने जैसा मज़ा! हर राउंड शुद्ध रैंडम — मंत्री चोर पकड़ेगा।',
        hl: 'Kaagaz ki parchi mudne jaisa maza! Har round shuddh random — Mantri Chor pakdega.'
      },
      tag: { hi: 'क्लासिक पर्ची', hl: 'Classic Parchi' }
    },
    {
      id: 'naam-jagah',
      path: '/games/naam-jagah.html',
      image: '/assets/images/naam-jagah.svg',
      minPlayers: 2,
      maxPlayers: 10,
      chipColor: 'chip-blue',
      name: { hi: 'नाम-जगह-जानवर-चीज़', hl: 'Naam-Jagah-Janwar-Cheez' },
      desc: {
        hi: 'घूमता अक्षर, तेज़ टाइमर, देसी कैटेगरी और सबके वोट से मज़ेदार स्कोरिंग।',
        hl: 'Ghoomta akshar, tez timer, desi category aur sabke vote se mazedaar scoring.'
      },
      tag: { hi: 'कॉपी बैटल', hl: 'Copy Battle' }
    },
    {
      id: 'kissa',
      path: '/games/kissa.html',
      image: '/assets/images/kissa.svg',
      minPlayers: 3,
      maxPlayers: 12,
      chipColor: 'chip-pink',
      name: { hi: 'यह किस्सा किसका है?', hl: 'Yeh Kissa Kiska Hai?' },
      desc: {
        hi: '108 देसी सवालों पर गुमनाम जवाब लिखो और पकड़ो कौन दोस्त किस शरारत का मालिक है!',
        hl: '108 desi sawalon par gumnam jawab likho aur pakdo kaun dost kis shararat ka maalik hai!'
      },
      tag: { hi: 'हँसी-मज़ाक़', hl: 'Hansi-Mazaak' }
    },
    {
      id: 'chidiya-ud',
      path: '/games/chidiya-ud.html',
      image: '/assets/images/chidiya-ud.svg',
      minPlayers: 2,
      maxPlayers: 10,
      chipColor: 'chip-green',
      name: { hi: 'चिड़िया उड़', hl: 'Chidiya Ud' },
      desc: {
        hi: 'उँगली या Space दबाए रखो — उड़ने वाली चीज़ आते ही तुरंत छोड़ो वरना गई एक लाइफ!',
        hl: 'Ungli ya Space dabaye rakho — udne wali cheez aate hi turant chhodo warna gayi ek life!'
      },
      tag: { hi: 'तेज़ रिफ़्लेक्स', hl: 'Tez Reflex' }
    },
    {
      id: 'hand-cricket',
      path: '/games/hand-cricket.html',
      image: '/assets/images/hand-cricket.svg',
      minPlayers: 2,
      maxPlayers: 8,
      chipColor: 'chip-orange',
      name: { hi: 'हैंड क्रिकेट', hl: 'Hand Cricket' },
      desc: {
        hi: 'सीक्रेट नंबर लॉक (1–6), टॉस, ओवर और 4 या 8 दोस्तों के लिए नॉकआउट टूर्नामेंट!',
        hl: 'Secret number lock (1–6), toss, over aur 4 ya 8 doston ke liye knockout tournament!'
      },
      tag: { hi: 'बेंच क्रिकेट', hl: 'Bench Cricket' }
    }
  ],

  REACTIONS: [
    { id: 'cheating', emoji: '🚨', hi: 'चीटिंग है!', hl: 'Cheating hai!' },
    { id: 'wah', emoji: '👏', hi: 'अरे वाह!', hl: 'Arre wah!' },
    { id: 'laugh', emoji: '😂', hi: 'हा हा!', hl: 'Ha ha!' },
    { id: 'hurry', emoji: '⏰', hi: 'जल्दी करो!', hl: 'Jaldi karo!' },
    { id: 'fire', emoji: '🔥', hi: 'गज़ब!', hl: 'Gazab!' }
  ]
};

window.isSupabaseConfigured = function () {
  const c = window.BACHPANA_CONFIG;
  return Boolean(
    c &&
    typeof c.SUPABASE_URL === 'string' &&
    c.SUPABASE_URL.startsWith('https://') &&
    typeof c.SUPABASE_ANON_KEY === 'string' &&
    c.SUPABASE_ANON_KEY.trim().length > 20
  );
};
