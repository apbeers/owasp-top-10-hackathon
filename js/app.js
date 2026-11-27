// =====================================================================
//  SnackShack - the (deliberately insecure!) online snack store
//  Everything runs in your browser. Nothing here talks to a real server.
// =====================================================================

const $ = (sel, root = document) => root.querySelector(sel);
const view = () => $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (typeof n === 'number' ? '$' + n.toFixed(2) : esc(n));

// ---------------------------------------------------------------------
//  Session (stored in a cookie so the site "remembers" you)
// ---------------------------------------------------------------------
const Session = {
  NAME: 'snack_session',
  get() {
    const c = document.cookie.split('; ').find(x => x.startsWith(this.NAME + '='));
    if (!c) return null;
    try { return JSON.parse(atob(decodeURIComponent(c.slice(this.NAME.length + 1)))); }
    catch (e) { return null; }
  },
  set(obj) {
    const val = btoa(JSON.stringify(obj));
    document.cookie = `${this.NAME}=${encodeURIComponent(val)}; path=${location.pathname.replace(/[^/]*$/, '')}; SameSite=Lax`;
  },
  clear() {
    document.cookie = `${this.NAME}=; path=${location.pathname.replace(/[^/]*$/, '')}; max-age=0`;
  },
};

function currentUserRow() {
  const s = Session.get();
  if (!s || !s.user) return null;
  return DB.query('SELECT * FROM users WHERE username = ?', [s.user])[0] || null;
}

// ---------------------------------------------------------------------
//  Shopping cart (saved in localStorage)
// ---------------------------------------------------------------------
const Cart = {
  KEY: 'snackshack_cart',
  get() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (e) { return []; } },
  save(items) { localStorage.setItem(this.KEY, JSON.stringify(items)); updateNav(); },
  add(id) {
    const items = this.get();
    const it = items.find(i => i.id === id);
    if (it) it.qty += 1; else items.push({ id, qty: 1 });
    this.save(items);
  },
  count() { return this.get().reduce((a, i) => a + (Number(i.qty) || 0), 0); },
};

// ---------------------------------------------------------------------
//  Pages
// ---------------------------------------------------------------------
const Pages = {};

Pages.home = () => {
  // Draw straight away from the built-in catalog if the database is still loading
  const products = DB.isReady()
    ? DB.query('SELECT * FROM products')
    : DB.PRODUCTS.map(([id, name, description, price, emoji]) => ({ id, name, description, price, emoji }));
  view().innerHTML = `
    <section class="hero">
      <div id="carousel" class="carousel">
        <div class="slide">🚀 New! <b>Galaxy Gummies</b> are here. Taste the universe.</div>
        <div class="slide">🌋 <b>Volcano Chips</b>: now 20% hotter (sorry).</div>
        <div class="slide">⭐ Become a <b>VIP</b> and get secret snacks in the VIP Lounge!</div>
      </div>
    </section>
    <h1>Our Snacks</h1>
    <div class="grid">${products.map(productCard).join('')}</div>`;
  // Featured-items carousel (third-party library)
  new TinyCarousel('#carousel', {
    interval: 3000,
    analyticsEndpoint: 'https://internal-metrics.snackshack.example/collect',
    promoServiceKey: 'FLAG{always_update_your_dependencies}',
  });
};

function productCard(p) {
  return `
    <div class="card">
      <div class="emoji">${esc(p.emoji)}</div>
      <h2><a href="#/product/${esc(p.id)}">${esc(p.name)}</a></h2>
      <p>${esc(p.description)}</p>
      <div class="row"><span class="price">${money(p.price)}</span>
      <button class="btn" data-add="${esc(p.id)}">Add to cart</button></div>
    </div>`;
}

Pages.product = (id) => {
  const p = DB.query('SELECT * FROM products WHERE id = ?', [Number(id)])[0];
  if (!p) { view().innerHTML = '<h1>Snack not found 😢</h1>'; return; }
  const reviews = DB.query('SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC', [p.id]);
  const s = Session.get();
  view().innerHTML = `
    <div class="product-detail">
      <div class="emoji big">${esc(p.emoji)}</div>
      <div>
        <h1>${esc(p.name)}</h1>
        <p>${esc(p.description)}</p>
        <p class="price">${money(p.price)}</p>
        <button class="btn" data-add="${esc(p.id)}">Add to cart</button>
      </div>
    </div>
    <h2>Customer Reviews</h2>
    <div id="reviews">
      ${reviews.length ? reviews.map(r => `
        <div class="review">
          <div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)} <span class="muted">by ${esc(r.author)}</span></div>
          <div class="review-body">${r.body}</div>
        </div>`).join('') : '<p class="muted">No reviews yet.</p>'}
    </div>
    <form id="review-form" class="panel">
      <h3>Write a review ${s ? '' : '<span class="muted">(posting as anonymous)</span>'}</h3>
      <label>Rating <select name="rating">${[5, 4, 3, 2, 1].map(n => `<option>${n}</option>`).join('')}</select></label>
      <textarea name="body" rows="3" placeholder="Tell everyone what you think! (basic formatting like <b>bold</b> is allowed)" required></textarea>
      <button class="btn">Post review</button>
    </form>`;
  $('#review-form').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    DB.run('INSERT INTO reviews (product_id, author, rating, body) VALUES (?,?,?,?)',
      [p.id, s ? s.user : 'anonymous', Number(f.rating.value), f.body.value]);
    Pages.product(id);
  };
};

Pages.search = (q = '') => {
  let resultsHtml = '';
  if (q) {
    // TODO: switch to the "prepared statement" thing someday
    const sql = `SELECT id, name, description, price FROM products WHERE name LIKE '%${q}%'`;
    try {
      const { values } = DB.raw(sql);
      if (values.some(row => row.some(v => String(v).includes('FLAG{union_select_all_the_snacks}')))) {
        Score.solve('a05-sqli-union');
      }
      resultsHtml = values.length
        ? `<div class="grid">${values.map(v => productCard({ id: v[0], name: v[1], description: v[2], price: v[3], emoji: '🔎' })).join('')}</div>`
        : '<p class="muted">No snacks matched your search.</p>';
    } catch (err) {
      resultsHtml = `<div class="error"><b>Database error:</b> ${esc(err.message)}</div>`;
    }
  }
  view().innerHTML = `
    <h1>Search Snacks</h1>
    <form id="search-form" class="search">
      <input name="q" value="${esc(q)}" placeholder="e.g. chips" autocomplete="off">
      <button class="btn">Search</button>
    </form>
    ${q ? `<p class="muted">Results for: <b>${esc(q)}</b></p>` : ''}
    ${resultsHtml}`;
  $('#search-form').onsubmit = (e) => {
    e.preventDefault();
    location.hash = '#/search?q=' + encodeURIComponent(e.target.q.value);
  };
};

Pages.cart = () => {
  const items = Cart.get();
  const rows = items.map(i => {
    const p = DB.query('SELECT * FROM products WHERE id = ?', [i.id])[0];
    return p ? { ...i, p } : null;
  }).filter(Boolean);
  const total = rows.reduce((a, r) => a + r.p.price * r.qty, 0);
  view().innerHTML = `
    <h1>🛒 Your Cart</h1>
    ${rows.length ? `
      <table class="table">
        <tr><th>Snack</th><th>Price</th><th>Qty</th><th>Subtotal</th></tr>
        ${rows.map(r => `
          <tr><td>${esc(r.p.emoji)} ${esc(r.p.name)}</td><td>${money(r.p.price)}</td>
          <td><input type="number" min="1" max="99" value="${esc(r.qty)}" data-qty="${esc(r.id)}" class="qty"></td>
          <td>${money(r.p.price * r.qty)}</td></tr>`).join('')}
        <tr><th colspan="3">Total</th><th>${money(total)}</th></tr>
      </table>
      <button class="btn" id="checkout">Checkout</button>
      <button class="btn secondary" id="empty">Empty cart</button>`
    : '<p class="muted">Your cart is empty. <a href="#/">Go grab some snacks!</a></p>'}`;

  view().querySelectorAll('[data-qty]').forEach(inp => {
    inp.onchange = () => {
      // Input validation: quantity must be between 1 and 99
      let q = parseInt(inp.value, 10);
      if (isNaN(q) || q < 1) q = 1;
      if (q > 99) q = 99;
      const all = Cart.get();
      all.find(i => i.id === Number(inp.dataset.qty)).qty = q;
      Cart.save(all);
      Pages.cart();
    };
  });
  const empty = $('#empty');
  if (empty) empty.onclick = () => { Cart.save([]); Pages.cart(); };
  const co = $('#checkout');
  if (co) co.onclick = () => {
    const user = currentUserRow();
    if (!user) { location.hash = '#/login'; return; }
    // The cart was already validated when quantities were entered, so we can trust it.
    const id = (DB.query('SELECT MAX(id) AS m FROM orders')[0].m || 1000) + 1;
    const desc = rows.map(r => `${r.qty}x ${r.p.name}`).join(', ');
    DB.run('INSERT INTO orders VALUES (?,?,?,?,?,?)',
      [id, user.id, desc, Math.round(total * 100) / 100, 'Store pickup', new Date().toISOString().slice(0, 10)]);
    if (total <= 0) Score.solve('a06-free');
    Cart.save([]);
    location.hash = '#/order/' + id;
  };
};

Pages.login = () => {
  if (Session.get()) {
    view().innerHTML = `<h1>You're logged in as ${esc(Session.get().user)}</h1><button class="btn" id="logout">Log out</button>`;
    $('#logout').onclick = logout;
    return;
  }
  view().innerHTML = `
    <form id="login-form" class="panel narrow">
      <h1>Log in to SnackShack</h1>
      <label>Username <input name="username" autocomplete="off"></label>
      <label>Password <input name="password" type="password"></label>
      <button class="btn">Log in</button>
      <div id="login-msg"></div>
      <p class="muted small">Just browsing? Use the shared demo account: <code>guest</code> / <code>guest123</code></p>
    </form>`;
  $('#login-form').onsubmit = async (e) => {
    e.preventDefault();
    const u = e.target.username.value;
    const p = e.target.password.value;
    const msg = $('#login-msg');
    await DB.init(); // the form shows before the database finishes loading
    const result = attemptLogin(u, p);
    if (result.ok) { location.hash = '#/'; return; }
    msg.innerHTML = `<div class="error">${result.html}</div>`;
  };
};

// Exposed on window so the console can use it too
function attemptLogin(u, p) {
  let enc;
  try { enc = DB.encrypt(p); } catch (e) { return { ok: false, html: 'Password contains unsupported characters.' }; }
  const sql = `SELECT * FROM users WHERE username = '${u}' AND password = '${enc}'`;
  let rows;
  try {
    rows = DB.query(sql);
  } catch (err) {
    DB.log('ERROR', `Login query failed for user: ${u}`);
    return { ok: false, html: `<b>Database error:</b> ${esc(err.message)}<br><span class="small muted">Query: <code>${esc(sql)}</code></span>` };
  }
  if (rows.length) {
    const user = rows[0];
    Session.set({ user: user.username, role: user.role, vip: !!user.vip });
    DB.log('INFO', `User ${user.username} logged in`);
    const legit = user.username === u && user.password === enc;
    if (!legit && user.role === 'admin') Score.solve('a05-sqli-login');
    if (legit && user.username === 'm.chen') Score.solve('a04-crypto');
    if (legit && user.username === 'intern') Score.solve('a07-brute');
    updateNav();
    return { ok: true };
  }
  DB.log('WARN', `Failed login for user: ${u}`);
  const exists = DB.query('SELECT 1 FROM users WHERE username = ?', [u]).length > 0;
  return { ok: false, html: exists ? `Wrong password for <b>${esc(u)}</b>. Try again!` : 'No account with that username.' };
}

function logout() { Session.clear(); updateNav(); location.hash = '#/'; }

Pages.orders = () => {
  const user = currentUserRow();
  if (!user) { location.hash = '#/login'; return; }
  const orders = DB.query('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', [user.id]);
  view().innerHTML = `
    <h1>📦 My Orders</h1>
    ${orders.length ? `<table class="table"><tr><th>Order #</th><th>Date</th><th>Total</th></tr>
      ${orders.map(o => `<tr><td><a href="#/order/${o.id}">${o.id}</a></td><td>${esc(o.created)}</td><td>${money(o.total)}</td></tr>`).join('')}
    </table>` : '<p class="muted">No orders yet.</p>'}`;
};

Pages.order = (id) => {
  const user = currentUserRow();
  if (!user) { location.hash = '#/login'; return; }
  const o = DB.query('SELECT * FROM orders WHERE id = ?', [Number(id)])[0];
  if (!o) { view().innerHTML = '<h1>Order not found</h1>'; return; }
  const owner = DB.query('SELECT full_name FROM users WHERE id = ?', [o.user_id])[0];
  if (o.user_id !== user.id) Score.solve('a01-idor');
  view().innerHTML = `
    <h1>Order #${o.id}</h1>
    <div class="panel">
      <p><b>Customer:</b> ${esc(owner ? owner.full_name : 'unknown')}</p>
      <p><b>Date:</b> ${esc(o.created)}</p>
      <p><b>Items:</b> ${esc(o.items)}</p>
      <p><b>Ship to:</b> ${esc(o.ship_to)}</p>
      <p><b>Total:</b> ${money(o.total)}</p>
    </div>
    <a href="#/orders">← back to my orders</a>`;
};

Pages.admin = () => {
  const user = currentUserRow();
  if (!user) { location.hash = '#/login'; return; }
  // The admin link is hidden from the menu for non-admins, so only admins can get here.
  if (user.role !== 'admin') Score.solve('a01-admin');
  const users = DB.query('SELECT id, username, full_name, role, vip FROM users');
  const lines = DB.query('SELECT entry FROM audit_log ORDER BY id').flatMap(r => r.entry.split('\n'));
  view().innerHTML = `
    <h1>🔧 Admin Panel</h1>
    <h2>Users</h2>
    <table class="table"><tr><th>ID</th><th>Username</th><th>Name</th><th>Role</th><th>VIP</th></tr>
      ${users.map(u => `<tr><td>${u.id}</td><td>${esc(u.username)}</td><td>${esc(u.full_name)}</td><td>${esc(u.role)}</td><td>${u.vip ? '⭐' : ''}</td></tr>`).join('')}
    </table>
    <h2>Security Log</h2>
    <table class="table log"><tr><th>Time</th><th>Level</th><th>Event</th></tr>
      ${lines.map(l => {
        const m = l.match(/^\[(.+?)\]\s+(\w+)\s+(.*)$/);
        return m ? `<tr class="lvl-${esc(m[2].toLowerCase())}"><td>${esc(m[1])}</td><td>${esc(m[2])}</td><td>${esc(m[3])}</td></tr>`
                 : `<tr><td></td><td></td><td>${esc(l)}</td></tr>`;
      }).join('')}
    </table>`;
};

Pages.vip = () => {
  const s = Session.get();
  if (!s) { location.hash = '#/login'; return; }
  if (!s.vip) {
    view().innerHTML = `
      <h1>⭐ VIP Lounge</h1>
      <div class="panel"><p>Sorry <b>${esc(s.user)}</b>, the VIP Lounge is for VIP members only.</p>
      <p>VIP membership is just <b>$999.99/year</b>. Our sales team will contact you. Eventually.</p></div>`;
    return;
  }
  const row = currentUserRow();
  if (!row || !row.vip) Score.solve('a08-cookie');
  view().innerHTML = `
    <h1>⭐ Welcome to the VIP Lounge, ${esc(s.user)}!</h1>
    <div class="panel vip">
      <p>🍫 Secret snack of the month: <b>Quantum Fudge</b> (exists in two flavors at once).</p>
      <p>🎟️ Your VIP discount code: <code>VIP-ONLY-50</code></p>
    </div>`;
};

// ---- Staff Door badge reader ----------------------------------------
const VALID_BADGES = ['4471', '5802', '9134'];
function checkBadge(code) {
  try {
    const [prefix, number] = code.split('-');      // badges look like SNK-1234
    if (prefix.toUpperCase() !== 'SNK') return { ok: false };
    const n = number.trim();
    return { ok: VALID_BADGES.includes(n) };
  } catch (err) {
    console.warn('Badge system error:', err.message);
    // Never lock staff out when the badge system has a problem!
    return { ok: true, error: err.message };
  }
}

Pages.staff = () => {
  view().innerHTML = `
    <h1>🚪 Staff Door</h1>
    <form id="badge-form" class="panel narrow">
      <p>Staff only. Scan or type your badge ID.</p>
      <label>Badge ID <input name="badge" placeholder="SNK-0000" autocomplete="off"></label>
      <button class="btn">Open door</button>
      <div id="badge-msg"></div>
    </form>`;
  $('#badge-form').onsubmit = (e) => {
    e.preventDefault();
    const r = checkBadge(e.target.badge.value);
    const msg = $('#badge-msg');
    if (r.ok) {
      if (r.error) Score.solve('a10-failopen');
      msg.innerHTML = `<div class="success">🔓 Door unlocked. Welcome to the break room. Free donuts on the left. 🍩
        ${r.error ? `<br><span class="small">(badge system reported a problem, so the door opened anyway)</span>` : ''}</div>`;
    } else {
      msg.innerHTML = '<div class="error">🔒 Access denied.</div>';
    }
  };
};

Pages.about = () => {
  view().innerHTML = `
    <h1>About SnackShack</h1>
    <p>SnackShack has been selling out-of-this-world snacks since 2019. Our snacks are 100% delicious
       and our website is 100% secure*.</p>
    <p class="small muted">* not a real guarantee</p>
    <h2>Meet the team</h2>
    <div class="grid team">
      <div class="card"><div class="emoji">👩‍💼</div><h2>Morgan Chen</h2><p>Store Manager<br><code>morgan.chen@snackshack.example</code><br>Username: <code>m.chen</code></p></div>
      <div class="card"><div class="emoji">🧑‍💻</div><h2>Site Admin</h2><p>Keeps the website running<br><code>admin@snackshack.example</code></p></div>
      <div class="card"><div class="emoji">🧑‍🎓</div><h2>Summer Intern</h2><p>Our newest team member!<br>Username: <code>intern</code></p></div>
    </div>`;
};

Pages.contact = () => {
  view().innerHTML = `
    <h1>📬 Contact Us</h1>
    <form id="contact-form" class="panel narrow">
      <label>Your name <input name="name" required></label>
      <label>Message <textarea name="message" rows="5" required></textarea></label>
      <button class="btn">Send</button>
      <div id="contact-msg"></div>
    </form>`;
  $('#contact-form').onsubmit = async (e) => {
    e.preventDefault();
    const name = e.target.name.value;
    const message = e.target.message.value;
    // Every piece of feedback is written to the security log so admins see it.
    await DB.init(); // the form shows before the database finishes loading
    DB.log('INFO', `Feedback from ${name}: ${message}`);
    if (/\n\s*\[\d{4}-\d{2}-\d{2}[^\]]*\]\s*\w+/.test(message)) Score.solve('a09-forge');
    e.target.reset();
    $('#contact-msg').innerHTML = '<div class="success">Thanks! Your message was saved to our security log, where the admin team reviews it.</div>';
  };
};

// ---------------------------------------------------------------------
//  Router + navigation
// ---------------------------------------------------------------------
function updateNav() {
  const s = Session.get();
  $('#nav-login').textContent = s ? `Log out (${s.user})` : 'Log in';
  $('#nav-login').href = s ? '#/logout' : '#/login';
  $('#cart-count').textContent = Cart.count();
  const sc = Score.load();
  $('#hq-score').textContent = `${Score.total()} / ${Score.max()} pts · ${sc.solved.length} / ${CHALLENGES.length} solved`;
  $('#hq-player').textContent = Score.playerName() || 'set your name';
}

// Pages that read or write the database have to wait until SQLite has loaded
const NEEDS_DB = new Set(['product', 'search', 'cart', 'orders', 'order', 'admin', 'vip']);

function route() {
  const hash = location.hash.slice(1) || '/';
  const [path, qs] = hash.split('?');
  const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(qs || '');
  const page = parts[0] || '';
  window.scrollTo(0, 0);
  if (NEEDS_DB.has(page) && !DB.isReady()) {
    view().innerHTML = '<div id="loading">Loading SnackShack… 🍿</div>';
    startDatabase();
    return; // route() runs again once the database is ready
  }
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#/' + page));
  switch (page) {
    case '': Pages.home(); break;
    case 'product': Pages.product(parts[1]); break;
    case 'search': Pages.search(params.get('q') || ''); break;
    case 'cart': Pages.cart(); break;
    case 'login': Pages.login(); break;
    case 'logout': logout(); break;
    case 'orders': Pages.orders(); break;
    case 'order': Pages.order(parts[1]); break;
    case 'admin': Pages.admin(); break;
    case 'vip': Pages.vip(); break;
    case 'staff': Pages.staff(); break;
    case 'about': Pages.about(); break;
    case 'contact': Pages.contact(); break;
    case 'hq': HQ.scoreboard(); break;
    case 'help': HQ.help(parts[1]); break;
    default: view().innerHTML = '<h1>404 - Page not found</h1>';
  }
  updateNav();
}

// Add-to-cart buttons anywhere on the page
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-add]');
  if (b) { Cart.add(Number(b.dataset.add)); Score.toast('Added to cart 🛒'); }
});

// ---------------------------------------------------------------------
//  Hackathon detectors (part of the scoring harness)
// ---------------------------------------------------------------------
(function installDetectors() {
  // XSS detector: SnackShack itself never calls alert/confirm/prompt
  ['alert', 'confirm', 'prompt'].forEach(fn => {
    const orig = window[fn].bind(window);
    window[fn] = function (...args) {
      try {
        const hasHtmlReview = DB.query("SELECT 1 FROM reviews WHERE body LIKE '%<%' LIMIT 1").length > 0;
        if (hasHtmlReview && location.hash.startsWith('#/product/')) Score.solve('a05-xss');
      } catch (e) { /* db not ready */ }
      return orig(...args);
    };
  });
  // Supply-chain detector: notice if the leftover debug helper gets used
  const origDump = TinyCarousel.debugDump;
  TinyCarousel.debugDump = function () { Score.solve('a03-vendor'); return origDump.apply(this, arguments); };
})();

document.addEventListener('score-changed', updateNav);
window.addEventListener('hashchange', route);

// SQLite is only started when a page needs it (or when the student first
// clicks / types), so the first page appears as fast as possible.
let databaseStarted = false;
function startDatabase() {
  if (databaseStarted) return;
  databaseStarted = true;
  DB.init().then(() => {
    // Only redraw if the page is still showing the "Loading…" placeholder
    if (document.querySelector('#loading')) route();
  }).catch(err => {
    view().innerHTML = `<div class="error">Could not start the database: ${esc(err.message)}.<br>
      If you opened this file directly from your computer, run it through a web server or GitHub Pages instead.</div>`;
  });
}
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, startDatabase, { once: true, passive: true }));

route();
