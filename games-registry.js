(function () {
  const cfg = window.BACHPANA_CONFIG;
  if (!cfg || !Array.isArray(cfg.GAMES)) return;

  const posters = {
    'raja-mantri': '/assets/images/raja-mantri.jpg',
    'hand-cricket': '/assets/images/hand-cricket.jpg',
    'naam-jagah': '/assets/images/naam-jagah.jpg',
    'kissa': '/assets/images/kissa.jpg',
    'chidiya-ud': '/assets/images/chidiya-ud.jpg'
  };
  cfg.GAMES.forEach((g) => {
    if (posters[g.id]) g.image = posters[g.id];
  });

  // Replace atlas-stop with botal-ghumao (Spin-the-Bottle Q&A)
  cfg.GAMES = cfg.GAMES.filter((g) => g.id !== 'atlas-stop');

  const extraGames = [
    {
      id: 'botal-ghumao',
      path: '/games/botal-ghumao.html',
      image: '/assets/images/botal-ghumao.jpg',
      minPlayers: 2,
      maxPlayers: 12,
      chipColor: 'chip-blue',
      name: { hi: 'बोतल घुमाओ', hl: 'Botal Ghumao' },
      desc: {
        hi: 'बोतल जिसका नाम चुने, सवाल सब पूछें और जवाब सिर्फ़ वही दे!',
        hl: 'Botal jiska naam chune, sawaal sab poochein aur jawab sirf wahi de!'
      },
      tag: { hi: 'नया • सवाल-जवाब', hl: 'New • Q&A' }
    },
    {
      id: 'antakshari-quiz',
      path: '/games/antakshari-quiz.html',
      image: '/assets/images/antakshari-quiz.jpg',
      minPlayers: 2,
      maxPlayers: 12,
      chipColor: 'chip-yellow',
      name: { hi: 'अंताक्षरी-क्विज़', hl: 'Antakshari-Quiz' },
      desc: {
        hi: 'बज़र दबाओ और दिए गए अक्षर से गाना बताओ!',
        hl: 'Buzzer dabao aur diye gaye akshar se gaana batao!'
      },
      tag: { hi: 'म्यूज़िक बज़र', hl: 'Music Buzzer' }
    }
  ];

  extraGames.forEach((g) => {
    if (!cfg.GAMES.some((x) => x.id === g.id)) cfg.GAMES.push(g);
  });
})();
