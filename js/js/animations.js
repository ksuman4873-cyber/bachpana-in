/* =========================================================
   Bachpana.in — v5 Shared In-Game Animations Engine
   Usage: BACHPANA_ANIM.stamp('पकड़ा गया!', false);
          BACHPANA_ANIM.confetti(window.innerWidth/2, window.innerHeight/2);
          BACHPANA_ANIM.shake();
          BACHPANA_ANIM.floatScore('+10', x, y);
   ========================================================= */
(function () {
  const COLORS = ['#f59e0b', '#3b82f6', '#ef4444', '#10b981', '#8b5cf6', '#ec4899'];

  const ANIM = {
    /** हल्का स्क्रीन शेक (ग़लत जवाब, OUT!, STOP!) */
    shake(target) {
      const el = target || document.body;
      el.classList.remove('bp-shake');
      void el.offsetWidth;
      el.classList.add('bp-shake');
      setTimeout(() => el.classList.remove('bp-shake'), 500);
    },

    /** बड़ा स्टैम्प पॉप ("पकड़ा गया!", "बच गया!", "STOP!", "OUT!", "SIX!") */
    stamp(text, isWin = false) {
      const wrap = document.createElement('div');
      wrap.className = 'bp-stamp-overlay';
      const badge = document.createElement('div');
      badge.className = 'bp-stamp-badge' + (isWin ? ' is-win' : '');
      badge.textContent = text;
      wrap.appendChild(badge);
      document.body.appendChild(wrap);
      setTimeout(() => wrap.remove(), 1200);
    },

    /** कन्फ़ेटी / स्पार्कल बर्स्ट */
    confetti(x, y, count = 28) {
      const cx = x ?? window.innerWidth / 2;
      const cy = y ?? window.innerHeight / 2;
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('div');
        dot.className = 'bp-confetti';
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const dist = 90 + Math.random() * 170;
        dot.style.left = cx + 'px';
        dot.style.top = cy + 'px';
        dot.style.background = COLORS[i % COLORS.length];
        dot.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
        dot.style.setProperty('--dy', Math.sin(angle) * dist + 140 + 'px');
        document.body.appendChild(dot);
        setTimeout(() => dot.remove(), 1200);
      }
    },

    /** फ़्लोटिंग स्कोर ("+10", "4!", "6!") */
    floatScore(text, x, y) {
      const el = document.createElement('div');
      el.className = 'bp-float-score';
      el.textContent = text;
      el.style.left = (x ?? window.innerWidth / 2) + 'px';
      el.style.top = (y ?? window.innerHeight / 2) + 'px';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1050);
    },

    /** बोतल को असली मोमेंटम फ़िज़िक्स से घुमाना */
    spinBottle(bottleEl, finalAngleDeg, onDone) {
      if (!bottleEl) return;
      bottleEl.classList.add('bp-bottle-spin');
      const total = 360 * 6 + finalAngleDeg;
      bottleEl.style.transform = `rotate(${total}deg)`;
      setTimeout(() => {
        if (typeof onDone === 'function') onDone();
      }, 3850);
    }
  };

  window.BACHPANA_ANIM = ANIM;
})();
