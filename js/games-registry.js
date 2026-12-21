/**
 * बचपना.इन — v2 Games Registry Addon
 * Registers Atlas-Stop & Antakshari-Quiz into BACHPANA_CONFIG.GAMES
 * WITHOUT modifying js/config.js (so Supabase keys stay untouched!).
 */
(function () {
  const cfg = window.BACHPANA_CONFIG;
  if (!cfg || !Array.isArray(cfg.GAMES)) return;

  const extraGames = [
    {
      id: 'atlas-stop',
      path: '/games/atlas-stop.html',
      image: '/assets/images/atlas-stop.svg',
      minPlayers: 2,
      maxPlayers: 10,
      chipColor: 'chip-blue',
      name: { hi: 'एटलस-स्टॉप!', hl: 'Atlas-Stop!' },
      desc: {
        hi: 'घूमते अक्षर पर जगह, जानवर, चीज़ और नाम लिखो — तेज़ STOP और लाइव वोटिंग!',
        hl: 'Ghoomte akshar par Jagah, Janwar, Cheez aur Naam likho — tez STOP aur live voting!'
      },
      tag: { hi: 'नया • कॉपी बैटल', hl: 'New • Copy Battle' }
    },
    {
      id: 'antakshari-quiz',
      path: '/games/antakshari-quiz.html',
      image: '/assets/images/antakshari-quiz.svg',
      minPlayers: 2,
      maxPlayers: 12,
      chipColor: 'chip-yellow',
      name: { hi: 'अंताक्षरी-क्विज़', hl: 'Antakshari-Quiz' },
      desc: {
        hi: 'बज़र दबाओ और दिए गए अक्षर से बॉलीवुड गाना बताओ — दोस्तों संग लाइव धमाल!',
        hl: 'Buzzer dabao aur diye gaye akshar se Bollywood gaana batao — doston sang live dhamaal!'
      },
      tag: { hi: 'नया • म्यूज़िक बज़र', hl: 'New • Music Buzzer' }
    }
  ];

  extraGames.forEach((g) => {
    if (!cfg.GAMES.some((x) => x.id === g.id)) {
      cfg.GAMES.push(g);
    }
  });
})();
