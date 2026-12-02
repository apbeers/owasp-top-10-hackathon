// =====================================================================
//  HACKATHON HQ - scoring engine
//  (This file is part of the training harness, not the "SnackShack"
//   company site. Progress is stored in a browser cookie.)
// =====================================================================

const CHALLENGES = [
  { id: 'a01-idor',    cat: 'A01', name: 'Nosy Neighbor',        points: 100,
    goal: "View an order that belongs to somebody else." },
  { id: 'a01-admin',   cat: 'A01', name: 'Back Door Admin',      points: 150,
    goal: "Reach the admin panel without being an admin." },
  { id: 'a02-robots',  cat: 'A02', name: 'Robots Know Things',   points: 100,
    goal: "Find the page the developers didn't want search engines to see." },
  { id: 'a03-vendor',  cat: 'A03', name: 'Outdated Parts',       points: 200,
    goal: "SnackShack uses an old third-party library. Find out what is wrong with that version and use it." },
  { id: 'a04-crypto',  cat: 'A04', name: 'Encoding Is Not Encryption', points: 150,
    goal: "Log in as the store manager using their real password." },
  { id: 'a05-sqli-login', cat: 'A05', name: 'Who Needs Passwords?', points: 150,
    goal: "Log in as the admin without knowing the admin password." },
  { id: 'a05-sqli-union', cat: 'A05', name: 'Search Everything',  points: 250,
    goal: "Make the product search show data that isn't products (look for the secret vault)." },
  { id: 'a05-xss',     cat: 'A05', name: 'Pop-up Review',        points: 200,
    goal: "Write a product review that makes the browser run your JavaScript (make an alert box pop up)." },
  { id: 'a06-free',    cat: 'A06', name: 'Free Lunch',           points: 150,
    goal: "Place an order where the total is $0.00 or less." },
  { id: 'a07-brute',   cat: 'A07', name: 'Weakest Link',         points: 150,
    goal: "Log in as the summer intern. Nobody told you their password." },
  { id: 'a08-cookie',  cat: 'A08', name: 'VIP For Free',         points: 200,
    goal: "Get into the VIP Lounge without buying a VIP membership." },
  { id: 'a09-forge',   cat: 'A09', name: 'Fake News in the Logs', points: 200,
    goal: "Add a fake entry to the security log that looks like a real one." },
  { id: 'a10-failopen',cat: 'A10', name: 'Fail Open',            points: 150,
    goal: "Get through the Staff Door without a valid badge." },
];

const CATEGORIES = {
  A01: 'Broken Access Control',
  A02: 'Security Misconfiguration',
  A03: 'Software Supply Chain Failures',
  A04: 'Cryptographic Failures',
  A05: 'Injection',
  A06: 'Insecure Design',
  A07: 'Authentication Failures',
  A08: 'Software or Data Integrity Failures',
  A09: 'Security Logging & Alerting Failures',
  A10: 'Mishandling of Exceptional Conditions',
};

const Score = (() => {
  const COOKIE = 'hq_progress';
  const NAME_COOKIE = 'hq_player';
  // Cookie path = folder the site is served from (works on GitHub Pages project sites)
  const PATH = location.pathname.replace(/[^/]*$/, '') || '/';
  const SALT = 'snack-hq-2026';

  function getCookie(name) {
    const m = document.cookie.split('; ').find(c => c.startsWith(name + '='));
    return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
  }
  function setCookie(name, value) {
    document.cookie = `${name}=${encodeURIComponent(value)}; path=${PATH}; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
  }
  function delCookie(name) {
    document.cookie = `${name}=; path=${PATH}; max-age=0`;
  }
  function checksum(str) {
    let h = 5381;
    const s = SALT + str + SALT;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  function load() {
    const raw = getCookie(COOKIE);
    if (!raw) return { solved: [], tampered: false };
    const [ids, sum] = raw.split('|');
    const list = ids ? ids.split(',').filter(Boolean) : [];
    return { solved: list, tampered: checksum(list.join(',')) !== sum };
  }
  function save(list) {
    const ids = list.join(',');
    setCookie(COOKIE, ids + '|' + checksum(ids));
  }

  function isSolved(id) { return load().solved.includes(id); }

  function solve(id) {
    const ch = CHALLENGES.find(c => c.id === id);
    if (!ch) return;
    const state = load();
    if (state.solved.includes(id)) return;
    state.solved.push(id);
    save(state.solved);
    // On staff-notes.html the help pages live in index.html
    const helpUrl = (document.getElementById('view') ? '' : 'index.html') + '#/help/' + id;
    toast(`🏆 Challenge solved: <b>${ch.name}</b> (+${ch.points} pts)<br>
      <a href="${helpUrl}">🛡️ Learn how to prevent it →</a>`, 10000);
    document.dispatchEvent(new CustomEvent('score-changed'));
  }

  function total() {
    const s = load().solved;
    return CHALLENGES.filter(c => s.includes(c.id)).reduce((a, c) => a + c.points, 0);
  }
  function max() { return CHALLENGES.reduce((a, c) => a + c.points, 0); }

  function reset() { delCookie(COOKIE); document.dispatchEvent(new CustomEvent('score-changed')); }

  function playerName() { return getCookie(NAME_COOKIE) || ''; }
  function setPlayerName(n) { setCookie(NAME_COOKIE, n.slice(0, 40)); }

  function toast(html, ms = 5000) {
    let box = document.getElementById('hq-toasts');
    if (!box) {
      box = document.createElement('div');
      box.id = 'hq-toasts';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    const t = document.createElement('div');
    t.className = 'hq-toast';
    t.innerHTML = html;
    box.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, ms);
  }

  return { load, solve, isSolved, total, max, reset, playerName, setPlayerName, toast };
})();
