/**
 * बचपना.इन — Complete v2 Hindi (hi) & Hinglish (hl) live language switcher
 */
(function () {
  const KEY = 'bachpana_lang';

  const DICT = {
    hi: {
      brand: 'बचपना.इन',
      tagline: 'पुरानी यादें • नए दोस्त • बिना लॉगिन',
      heroTitle: 'एक रूम कोड, सात क्लासिक बचपन वाले खेल!',
      heroSub: 'बिना अकाउंट बनाए निकनेम डालो, रूम बनाओ या WhatsApp लिंक से जुड़ो — मोबाइल और लैपटॉप दोनों पर लाइव खेलो।',
      yourName: 'अपना निकनेम',
      namePlaceholder: 'जैसे: अमन, प्रिया, रवि...',
      pickAvatar: 'अवतार चुनें',
      createRoom: 'नया रूम बनाएँ',
      joinRoom: 'जुड़ें',
      roomCodePh: 'रूम कोड',
      roomCodeLabel: 'रूम कोड:',
      roomAutoHint: 'कोड जिस गेम का होगा, अपने आप वही गेम खुलेगा।',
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
      setupBody: 'असली मल्टीप्लेयर रूम चलाने के लिए <code>js/config.js</code> में अपना <strong>Supabase Project URL</strong> और <strong>Publishable / anon key</strong> डालें।',
      sdkMissing: 'नेटवर्क की वजह से Supabase लाइब्रेरी लोड नहीं हो पाई। पेज रीफ़्रेश करें।',
      playNow: 'रूम बनाकर खेलें →',
      playersRange: '{min}–{max} खिलाड़ी',
      how1Title: '1. गेम चुनें',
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
      faqTitle: 'अक्सर पूछे जाने वाले सवाल (FAQ)',
      faqQ1: 'क्या खेलने के लिए लॉगिन या ऐप डाउनलोड करना ज़रूरी है?',
      faqA1: 'नहीं, अपना निकनेम और अवतार चुनकर सीधे रूम कोड या WhatsApp लिंक से जुड़ सकते हैं।',
      faqQ2: 'क्या यह वेबसाइट पूरी तरह मुफ़्त है?',
      faqA2: 'हाँ, खेलने के लिए कोई शुल्क नहीं है और फ़्री प्लान की सीमा पर कोई सरप्राइज़ बिल नहीं आता।',
      faqQ3: 'रूम कोड डालते ही किस गेम में जाएँगे?',
      faqA3: 'जिस रूम का कोड होगा, सिस्टम अपने आप उसी गेम में भेज देता है।',
      faqQ4: 'खेल के बीच में इंटरनेट कट जाए या होस्ट निकल जाए तो?',
      faqA4: 'रीकनेक्ट होने पर आप उसी रूम में लौट सकते हैं, और होस्ट जाने पर अगला खिलाड़ी होस्ट बन जाता है।',
      customQTitle: 'अपना कस्टम सवाल जोड़ें',
      customQPh: 'जैसे: स्कूल में सबसे अजीब बहाना किसने मारा था?',
      customQAdd: 'जोड़ें',
      customQCount: 'सेव किए गए कस्टम सवाल: {n}',
      spinLetter: 'अक्षर घुमाएँ',
      stopSubmit: 'STOP! (सबमिट करें)',
      buzzerBtn: 'बज़र दबाएँ!',
      songInputPh: 'अपना गाना लिखें...',
      givePoint: '+10 पॉइंट दें',
      nextRound: 'अगला राउंड'
    },
    hl: {
      brand: 'Bachpana.in',
      tagline: 'Purani Yaadein • Naye Dost • Bina Login',
      heroTitle: 'Ek room code, saat classic bachpan wale khel!',
      heroSub: 'Bina account banaye nickname daalo, room banao ya WhatsApp link se judo — mobile aur laptop dono par live khelo.',
      yourName: 'Apna Nickname',
      namePlaceholder: 'Jaise: Aman, Priya, Ravi...',
      pickAvatar: 'Avatar chunein',
      createRoom: 'Naya Room Banayein',
      joinRoom: 'Judein',
      roomCodePh: 'ROOM CODE',
      roomCodeLabel: 'Room Code:',
      roomAutoHint: 'Code jis game ka hoga, apne aap wahi game khulega.',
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
      setupBody: 'Asli multiplayer room chalane ke liye <code>js/config.js</code> mein apna <strong>Supabase Project URL</strong> aur <strong>Publishable / anon key</strong> daalein.',
      sdkMissing: 'Network ki wajah se Supabase library load nahi ho payi. Page refresh karein.',
      playNow: 'Room banakar khelein →',
      playersRange: '{min}–{max} khiladi',
      how1Title: '1. Game Chunein',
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
      faqTitle: 'Aksar Puche Jaane Wale Sawal (FAQ)',
      faqQ1: 'Kya khelne ke liye login ya app download karna zaroori hai?',
      faqA1: 'Nahi, apna nickname aur avatar chunkar seedhe room code ya WhatsApp link se jud sakte hain.',
      faqQ2: 'Kya yeh website poori tarah free hai?',
      faqA2: 'Haan, khelne ke liye koi shulk nahi hai aur free plan ki seema par koi surprise bill nahi aata.',
      faqQ3: 'Room code daalte hi kis game mein jayenge?',
      faqA3: 'Jis room ka code hoga, system apne aap usi game mein bhej deta hai.',
      faqQ4: 'Khel ke beech mein internet cut jaye ya host nikal jaye to?',
      faqA4: 'Reconnect hone par aap usi room mein laut sakte hain, aur host jaane par agla khiladi host ban jata hai.',
      customQTitle: 'Apna Custom Sawal Jodein',
      customQPh: 'Jaise: School mein sabse ajeeb bahana kisne maara tha?',
      customQAdd: 'Jodein',
      customQCount: 'Save kiye gaye custom sawal: {n}',
      spinLetter: 'Akshar Ghumayein',
      stopSubmit: 'STOP! (Submit Karein)',
      buzzerBtn: 'Buzzer Dabayein!',
      songInputPh: 'Apna gaana likhein...',
      givePoint: '+10 Points Dein',
      nextRound: 'Agla Round'
    }
  };

  let current = localStorage.getItem(KEY) === 'hl' ? 'hl' : 'hi';
  const listeners = new Set();

  function t(key, vars) {
    let str = (DICT[current] && DICT[current][key]) || DICT.hi[key] || key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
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
