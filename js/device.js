/**
 * बचपना.इन — Cross-device helper (Mobile Touch + Laptop Keyboard/Mouse)
 */
(function () {
  const isTouch = () => (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );

  function deviceType() {
    return window.innerWidth < 768 && isTouch() ? 'mobile' : 'desktop';
  }

  function vibrate(pattern = 25) {
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (_) {}
    }
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    ta.remove();
    return ok;
  }

  // Global Escape key closes visible modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => {
        if (m.getAttribute('data-dismissible') !== 'false') {
          m.classList.add('hidden');
        }
      });
    }
  });

  // Cryptographically unbiased Fisher-Yates shuffle (zero rotation/bias!)
  function cryptoShuffle(arr) {
    const copy = [...arr];
    const buf = new Uint32Array(1);
    for (let i = copy.length - 1; i > 0; i--) {
      const limit = Math.floor(0x100000000 / (i + 1)) * (i + 1);
      let r;
      do {
        window.crypto.getRandomValues(buf);
        r = buf[0];
      } while (r >= limit);
      const j = r % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function randomCode(len = 5) {
    // Easy-to-read uppercase letters/digits (excludes ambiguous 0/O/1/I)
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const buf = new Uint32Array(len);
    window.crypto.getRandomValues(buf);
    let out = '';
    for (let i = 0; i < len; i++) {
      out += chars[buf[i] % chars.length];
    }
    return out;
  }

  function randomId(prefix = 'p') {
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    return prefix + '_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  // SHA-256 commit-reveal helper for secret moves (Hand Cricket)
  async function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle) {
      const data = new TextEncoder().encode(str);
      const hashBuf = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Simple non-HTTPS localhost fallback hash
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'f_' + (h >>> 0).toString(16).padStart(8, '0');
  }

  window.BACHPANA_DEVICE = {
    isTouch,
    deviceType,
    vibrate,
    copyText,
    cryptoShuffle,
    randomCode,
    randomId,
    sha256Hex
  };
})();
