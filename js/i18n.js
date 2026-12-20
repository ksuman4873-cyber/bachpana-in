/**
 * बचपना.इन — हिंदी (hi) & Hinglish (hl) live language switcher
 */
(function () {
  const KEY = 'bachpana_lang';

  const DICT = {
    hi: {
      brand: 'बचपना.इन',
      tagline: 'पुरानी यादें • नए दोस्त • बिना लॉगिन',
      heroTitle: 'एक रूम कोड, पाँच क्लासिक बचपन वाले खेल!',
      heroSub: 'बिना अकाउंट बनाए अपना निकनेम डालो, रूम बनाओ या व्हाट्सएप लिंक से जुड़ो — मोबाइल और लैपटॉप दोनों पर लाइव खेलो।',
      yourName: 'अपना निकनेम',
      namePlaceholder: 'जैसे: अमन, प्रिया, रवि...',
      pickAvatar: 'अवतार चुनें',
      createRoom: 'नया रूम बनाएँ',
      joinRoom: 'जुड़ें',
      roomCodePh: 'रूम कोड',
      roomCodeLabel: 'रूम कोड:',
      copyLink: 'लिंक कॉपी',
      shareWa: 'WhatsApp पर बुलाएँ',
      linkCopied: 'जॉइन लिंक कॉपी हो गया!',
      codeCopied: 'रूम कोड कॉपी हो गया!',
      waitingPlayers: 'दोस्तों के जुड़ने का इंतज़ार हो रहा है...',
      onlinePlayers: 'जुड़े हुए खिलाड़ी',
      hostBadge: 'होस्ट',
      youBadge: 'तुम',
      kickBtn: 'हटाएँ',
      startGame: 'गेम शुरू करें',
      needMorePlayers: 'शुरू करने के लिए कम से कम {n} खिलाड़ी चाहिए (अभी {c} जुड़े हैं)',
      hostOnlyStart: 'सिर्फ़ होस्ट गेम शुरू कर सकता है। होस्ट का इंतज़ार करें...',
      switchGame: 'दूसरा गेम चुनें',
      backHome: '← होम पेज',
      soundOn: 'आवाज़ चालू',
      soundOff: 'आवाज़ बंद',
      leaveRoom: 'रूम छोड़ें',
      roundsLabel: 'कुल राउंड',
      connecting: 'लाइव रूम से जुड़ रहे हैं...',
      connected: 'लाइव कनेक्टेड',
      disconnected: 'कनेक्शन टूटा — दोबारा जुड़ रहे हैं...',
      invalidCode: 'कृपया सही रूम कोड डालें (कम से कम 4 अक्षर)।',
      invalidName: 'कृपया पहले अपना छोटा निकनेम लिखें।',
      kickedMsg: 'होस्ट ने आपको इस रूम से हटा दिया है।',
      setupTitle: 'लाइव मल्टीप्लेयर जोड़ने का बस एक कदम बाकी है!',
      setupBody: 'असली मल्टीप्लेयर रूम चलाने के लिए <code>js/config.js</code> में अपना <strong>Supabase Project URL</strong> और <strong>Publishable / anon key</strong> डालें। यह वेबसाइट बिना किसी नक़ली खिलाड़ी के असली लाइव रूम पर ही चलती है।',
      sdkMissing: 'इंटरनेट या नेटवर्क की वजह से Supabase लाइब्रेरी लोड नहीं हो पाई। पेज रीफ़्रेश करके दोबारा कोशिश करें।',
      playNow: 'रूम बनाकर खेलें →',
      playersRange: '{min}–{max} खिलाड़ी',
      howToPlayTitle: 'कैसे खेलें?',
      how1Title: '1. गेम चुनें',
      how1Text: 'ऊपर किसी भी कार्ड पर टैप करके उसका लाइव पेज खोलें।',
      how2Title: '2. कोड भेजें',
      how2Text: 'बिन लॉगिन निकनेम लिखकर रूम कोड या WhatsApp लिंक दोस्तों को भेजें।',
      how3Title: '3. लाइव धमाल',
      how3Text: 'मोबाइल हो या लैपटॉप — सबकी स्क्रीन रियलटाइम में सिंक होगी!',
      about: 'हमारे बारे में',
      privacy: 'गोपनीयता नीति',
      contact: 'संपर्क करें',
      footerNote: 'बचपना.इन — दोस्तों और परिवार के साथ पुरानी यादें ताज़ा करने के लिए बनाया गया।',
      winnerTitle: 'विजेता परिणाम कार्ड',
      downloadCard: 'पोस्टर डाउनलोड करें',
      shareScoreWa: 'स्कोर WhatsApp पर भेजें',
      playAgain: 'फिर से खेलें',
      lobbyReturn: 'लॉबी में वापस',
      rulesTitle: 'खेल के नियम',
      scoreLabel: 'पॉइंट्स',
      rankLabel: 'रैंक',
      playerLabel: 'खिलाड़ी',
      roundLabel: 'राउंड',
      deviceMobile: 'मोबाइल',
      deviceDesktop: 'लैपटॉप'
    },
    hl: {
      brand: 'Bachpana.in',
      tagline: 'Purani Yaadein • Naye Dost • Bina Login',
      heroTitle: 'Ek room code, paanch classic bachpan wale khel!',
      heroSub: 'Bina account banaye apna nickname daalo, room banao ya WhatsApp link se judo — mobile aur laptop dono par live khelo.',
      yourName: 'Apna Nickname',
      namePlaceholder: 'Jaise: Aman, Priya, Ravi...',
      pickAvatar: 'Avatar chunein',
      createRoom: 'Naya Room Banayein',
      joinRoom: 'Judein',
      roomCodePh: 'ROOM CODE',
      roomCodeLabel: 'Room Code:',
      copyLink: 'Link Copy',
      shareWa: 'WhatsApp par bulayein',
      linkCopied: 'Join link copy ho gaya!',
      codeCopied: 'Room code copy ho gaya!',
      waitingPlayers: 'Doston ke judne ka intezaar ho raha hai...',
      onlinePlayers: 'Jude hue khiladi',
      hostBadge: 'Host',
      youBadge: 'Tum',
      kickBtn: 'Hatayein',
      startGame: 'Game Shuru Karein',
      needMorePlayers: 'Shuru karne ke liye kam se kam {n} khiladi chahiye (abhi {c} jude hain)',
      hostOnlyStart: 'Sirf host game shuru kar sakta hai. Host ka intezaar karein...',
      switchGame: 'Dusra Game Chunein',
      backHome: '← Home Page',
      soundOn: 'Sound On',
      soundOff: 'Sound Off',
      leaveRoom: 'Room Chhodein',
      roundsLabel: 'Kul Rounds',
      connecting: 'Live room se jud rahe hain...',
      connected: 'Live Connected',
      disconnected: 'Connection toota — dobara jud rahe hain...',
      invalidCode: 'Kripya sahi room code daalein (kam se kam 4 akshar).',
      invalidName: 'Kripya pehle apna chhota nickname likhein.',
      kickedMsg: 'Host ne aapko is room se hata diya hai.',
      setupTitle: 'Live multiplayer jodne ka bas ek kadam baaki hai!',
      setupBody: 'Asli multiplayer room chalane ke liye <code>js/config.js</code> mein apna <strong>Supabase Project URL</strong> aur <strong>Publishable / anon key</strong> daalein. Yeh website bina kisi fake player ke asli live room par hi chalti hai.',
      sdkMissing: 'Internet ya network ki wajah se Supabase library load nahi ho payi. Page refresh karke dobara koshish karein.',
      playNow: 'Room banakar khelein →',
      playersRange: '{min}–{max} khiladi',
      howToPlayTitle: 'Kaise Khelein?',
      how1Title: '1. Game Chunein',
      how1Text: 'Upar kisi bhi card par tap karke uska live page kholein.',
      how2Title: '2. Code Bhejein',
      how2Text: 'Bina login nickname likhkar room code ya WhatsApp link doston ko bhejein.',
      how3Title: '3. Live Dhamaal',
      how3Text: 'Mobile ho ya laptop — sabki screen realtime mein sync hogi!',
      about: 'Hamare Baare Mein',
      privacy: 'Privacy Policy',
      contact: 'Sampark Karein',
      footerNote: 'Bachpana.in — Doston aur parivar ke saath purani yaadein taaza karne ke liye banaya gaya.',
      winnerTitle: 'Winner Result Card',
      downloadCard: 'Poster Download Karein',
      shareScoreWa: 'Score WhatsApp par bhejein',
      playAgain: 'Phir Se Khelein',
      lobbyReturn: 'Lobby mein Wapas',
      rulesTitle: 'Khel ke Niyam',
      scoreLabel: 'Points',
      rankLabel: 'Rank',
      playerLabel: 'Khiladi',
      roundLabel: 'Round',
      deviceMobile: 'Mobile',
      deviceDesktop: 'Laptop'
    }
  };

  let current = localStorage.getItem(KEY) === 'hl' ? 'hl' : 'hi';
  const listeners = new Set();

  function t(key, vars) {
    let str = (DICT[current] && DICT[current][key]) || DICT.hi[key] || key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp(`\{${k}\}`, 'g'), vars[k]);
      });
    }
    return str;
  }

  function applyDom() {
    document.documentElement.lang = current === 'hi' ? 'hi' : 'hi-Latn';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
    });
    document.querySelectorAll('.lang-toggle button').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === current);
    });
  }

  function setLang(lang) {
    current = lang === 'hl' ? 'hl' : 'hi';
    localStorage.setItem(KEY, current);
    applyDom();
    listeners.forEach((fn) => fn(current));
  }

  window.BACHPANA_I18N = {
    get lang() { return current; },
    t,
    pick(obj) {
      if (!obj) return '';
      if (typeof obj === 'string') return obj;
      return obj[current] || obj.hi || obj.hl || '';
    },
    setLang,
    applyDom,
    onChange(fn) { listeners.add(fn); }
  };
})();
