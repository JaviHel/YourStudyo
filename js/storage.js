// storage.js: the ONLY file that touches localStorage.
// Every key is prefixed with "ys:" so it can't collide with other sites on the same domain.
const YS = (() => {
  const PREFIX = "ys:";
  return {
    load(key, fallback) {
      try {
        const raw = localStorage.getItem(PREFIX + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback; // storage disabled, or the saved text is corrupted
      }
    },
    save(key, value) {
      try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false; // storage full or disabled
      }
    },
    remove(key) {
      try { localStorage.removeItem(PREFIX + key); } catch (e) { /* nothing to do */ }
    },
  };
})();
