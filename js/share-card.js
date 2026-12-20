/**
 * बचपना.इन — Downloadable Canvas Winner Poster + Confetti Celebration
 */
(function () {
  function launchConfetti(durationMs = 2400) {
    let canvas = document.getElementById('confetti-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'confetti-canvas';
      document.body.appendChild(canvas);
    }
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const colors = ['#fde047', '#ef4444', '#2563eb', '#22c55e', '#f97316', '#ec4899'];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      w: 7 + Math.random() * 7,
      h: 5 + Math.random() * 9,
      vy: 3 + Math.random() * 4.5,
      vx: (Math.random() - 0.5) * 3.2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.22,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    const start = performance.now();
    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (elapsed < durationMs) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(frame);
  }

  function renderWinnerCard(canvas, { gameTitle, roomCode, standings, subtitle }) {
    const W = 720, H = 900;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Notebook paper background
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#cfe0f5';
    ctx.lineWidth = 2;
    for (let y = 60; y < H; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ea7878';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.lineTo(64, H);
    ctx.stroke();

    // Header band
    ctx.fillStyle = '#1e4d8c';
    ctx.fillRect(92, 52, 580, 128);
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 6;
    ctx.strokeRect(92, 52, 580, 128);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px "Baloo 2", "Noto Sans Devanagari", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(window.BACHPANA_I18N.lang === 'hi' ? 'बचपना.इन — परिणाम कार्ड' : 'Bachpana.in — Result Card', 382, 106);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Baloo 2", "Noto Sans Devanagari", sans-serif';
    ctx.fillText(gameTitle, 382, 152);

    // Winner box
    const winner = standings[0] || { name: '-', avatar: '🏆', score: 0 };
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(92, 212, 580, 165);
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 5;
    ctx.strokeRect(92, 212, 580, 165);

    ctx.font = '60px serif';
    ctx.fillText('🏆', 382, 276);
    ctx.fillStyle = '#1b2845';
    ctx.font = 'bold 38px "Baloo 2", "Noto Sans Devanagari", sans-serif';
    ctx.fillText(`${winner.avatar || ''} ${winner.name}`, 382, 324);
    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 26px "Baloo 2", "Noto Sans Devanagari", sans-serif';
    ctx.fillText(`${winner.score} pts`, 382, 360);

    // Leaderboard rows
    ctx.textAlign = 'left';
    const top = standings.slice(0, 6);
    top.forEach((p, idx) => {
      const y = 420 + idx * 62;
      ctx.fillStyle = idx === 0 ? '#fde68a' : '#ffffff';
      ctx.fillRect(92, y, 580, 50);
      ctx.strokeStyle = '#1e3a5f';
      ctx.lineWidth = 3;
      ctx.strokeRect(92, y, 580, 50);
      ctx.fillStyle = '#1e4d8c';
      ctx.font = 'bold 24px "Baloo 2", sans-serif';
      ctx.fillText(`#${idx + 1}`, 110, y + 34);
      ctx.fillStyle = '#1b2845';
      ctx.font = 'bold 24px "Baloo 2", "Noto Sans Devanagari", sans-serif';
      ctx.fillText(`${p.avatar || ''} ${String(p.name).slice(0, 18)}`, 166, y + 34);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#15803d';
      ctx.fillText(`${p.score}`, 650, y + 34);
      ctx.textAlign = 'left';
    });

    // Footer note
    ctx.textAlign = 'center';
    if (subtitle) {
      ctx.fillStyle = '#9d174d';
      ctx.font = 'bold 22px "Baloo 2", "Noto Sans Devanagari", sans-serif';
      ctx.fillText(subtitle.slice(0, 44), 382, 816);
    }
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 20px "Baloo 2", sans-serif';
    ctx.fillText(`Room: ${roomCode || 'LIVE'}  •  bachpana.in`, 382, 860);
  }

  function downloadCanvas(canvas, filename = 'bachpana-result.png') {
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  window.BACHPANA_SHARE = { launchConfetti, renderWinnerCard, downloadCanvas };
})();
