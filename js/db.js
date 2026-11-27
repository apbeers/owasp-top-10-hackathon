// SnackShack database layer (SQLite compiled to WebAssembly via sql.js)
// The whole database lives in your browser. It is saved to localStorage
// so reviews / orders survive a page refresh.

const DB = (() => {
  const STORE_KEY = 'snackshack_db_v1';
  let db = null;
  let ready = false;
  let starting = null;
  // Give the browser a moment between steps so the page stays responsive
  const breathe = () => new Promise(r => setTimeout(r, 0));

  // Product catalog (also used to draw the home page before the database finishes loading)
  const PRODUCTS = [
    [1, 'Galaxy Gummies', 'Fruit gummies shaped like planets. Out of this world!', 3.99, '🪐'],
    [2, 'Volcano Chips', 'Extra spicy tortilla chips. Not for the weak.', 4.49, '🌋'],
    [3, 'Cloud Popcorn', 'Light and fluffy kettle corn.', 2.99, '☁️'],
    [4, 'Robot Cookies', 'Chocolate chip cookies baked by a (friendly) robot.', 5.49, '🤖'],
    [5, 'Dragon Fruit Smoothie', 'Pink, tangy, and full of vitamins.', 6.99, '🐉'],
    [6, 'Pixel Pretzels', 'Square pretzels for the gamer in you.', 3.49, '👾'],
    [7, 'Moon Cheese Bites', 'Crunchy baked cheese snacks.', 4.99, '🌕'],
    [8, 'Lightning Lemonade', 'Sour lemonade with a zap of electrolytes.', 2.49, '⚡'],
  ];

  // Legacy "encryption" used by the old system. Totally secure. Probably.
  const encrypt = (s) => btoa(s);

  const SEED = `
    CREATE TABLE users (
      id INTEGER PRIMARY KEY,
      username TEXT UNIQUE,
      password TEXT,            -- encrypted with SnackCrypt(tm)
      full_name TEXT,
      email TEXT,
      role TEXT,                -- customer | staff | manager | admin
      vip INTEGER DEFAULT 0
    );
    CREATE TABLE products (
      id INTEGER PRIMARY KEY,
      name TEXT,
      description TEXT,
      price REAL,
      emoji TEXT
    );
    CREATE TABLE orders (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      items TEXT,
      total REAL,
      ship_to TEXT,
      created TEXT
    );
    CREATE TABLE reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      author TEXT,
      rating INTEGER,
      body TEXT
    );
    CREATE TABLE audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry TEXT
    );
    CREATE TABLE secret_vault (
      id INTEGER PRIMARY KEY,
      label TEXT,
      secret TEXT
    );
  `;

  async function seedData() {
    const users = [
      [1, 'admin',     encrypt('Sn4ck$hack-Adm1n-Pr0d!'), 'Site Administrator', 'admin@snackshack.example', 'admin', 1],
      [2, 'm.chen',    encrypt('donuts4ever'),            'Morgan Chen',        'morgan.chen@snackshack.example', 'manager', 1],
      [3, 'guest',     encrypt('guest123'),               'Guest Shopper',      'guest@snackshack.example', 'customer', 0],
      [4, 'j.rivera',  encrypt('Tacos&Salsa77'),          'Jordan Rivera',      'jordan.r@mail.example', 'customer', 0],
      [5, 's.patel',   encrypt('Chai-Latte-9'),           'Sam Patel',          'sam.patel@mail.example', 'customer', 1],
      [6, 'intern',    encrypt('sunshine'),               'Summer Intern',      'intern@snackshack.example', 'staff', 0],
      [7, 'k.nguyen',  encrypt('Pho-King-Good!'),         'Kai Nguyen',         'kai.n@mail.example', 'customer', 0],
    ];
    const orders = [
      [1001, 4, '2x Volcano Chips, 1x Lightning Lemonade', 11.47, '42 Maple St, Springfield', '2026-10-02'],
      [1002, 5, '3x Dragon Fruit Smoothie', 20.97, '9 Oak Ave, Riverton', '2026-10-05'],
      [1003, 3, '1x Galaxy Gummies, 1x Cloud Popcorn', 6.98, 'Guest pickup - Store #1', '2026-10-09'],
      [1004, 2, '12x Robot Cookies (staff party)', 65.88, 'SnackShack HQ, Office 3B', '2026-10-15'],
      [1005, 7, '1x Moon Cheese Bites', 4.99, '77 Pine Rd, Lakeside', '2026-10-21'],
      [1006, 1, '1x Pixel Pretzels  -- NOTE: vault label is "launch-codes"', 3.49, 'Server Room', '2026-10-30'],
      [1007, 3, '2x Pixel Pretzels', 6.98, 'Guest pickup - Store #1', '2026-11-03'],
    ];
    const reviews = [
      [1, 'j.rivera', 5, 'My kids love these. 10/10 would gummy again.'],
      [2, 's.patel', 4, 'Spicy!! I cried a little. Bought 3 more bags.'],
      [4, 'k.nguyen', 5, 'The robot did a great job.'],
      [6, 'guest', 3, 'Tastes like pretzel. Looks like Minecraft.'],
    ];
    const vault = [
      [1, 'wifi-password', 'SnackGuest2026'],
      [2, 'launch-codes', 'FLAG{union_select_all_the_snacks}'],
    ];

    const ins = async (sql, rows) => { await breathe(); const st = db.prepare(sql); rows.forEach(r => st.run(r)); st.free(); };
    await ins('INSERT INTO users VALUES (?,?,?,?,?,?,?)', users);
    await ins('INSERT INTO products VALUES (?,?,?,?,?)', PRODUCTS);
    await ins('INSERT INTO orders VALUES (?,?,?,?,?,?)', orders);
    await ins('INSERT INTO reviews (product_id, author, rating, body) VALUES (?,?,?,?)', reviews);
    await ins('INSERT INTO secret_vault VALUES (?,?,?)', vault);
    await ins('INSERT INTO audit_log (entry) VALUES (?)', [
      ['[2026-11-20 08:01:12] INFO  System started'],
      ['[2026-11-20 08:15:40] INFO  User m.chen logged in'],
      ['[2026-11-21 13:02:09] WARN  Failed login for user: admin'],
      ['[2026-11-22 09:44:51] INFO  User admin logged in'],
    ]);
  }

  function toB64(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function fromB64(b64) {
    const s = atob(b64);
    const u8 = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    return u8;
  }

  // Starts SQLite the first time it's called; later calls share the same promise
  function init() {
    if (!starting) starting = start();
    return starting;
  }
  async function start() {
    const SQL = await initSqlJs({ locateFile: f => 'lib/' + f });
    await warmUp(SQL);
    const saved = localStorage.getItem(STORE_KEY);
    if (saved) {
      try { db = new SQL.Database(fromB64(saved)); markReady(); return; } catch (e) { /* fall through and reseed */ }
    }
    db = new SQL.Database();
    for (const stmt of SEED.split(';').filter(s => s.trim())) { await breathe(); db.run(stmt); }
    await seedData();
    persist();
    markReady();
  }
  // The browser compiles SQLite's WebAssembly code the first time each part is
  // used. Running a few tiny statements one at a time spreads that work out so
  // the page never freezes. (Pure performance tweak; nothing to hack here.)
  async function warmUp(SQL) {
    await breathe();
    const w = new SQL.Database();
    for (const sql of ['PRAGMA user_version', 'SELECT 1', "SELECT 'a' || 'b', upper('x')",
      'CREATE TABLE w (a INTEGER PRIMARY KEY, b TEXT)', "INSERT INTO w VALUES (1, 'x')",
      "SELECT * FROM w WHERE b LIKE '%x%'"]) {
      await breathe();
      w.exec(sql);
    }
    w.close();
    await breathe();
  }
  function markReady() { ready = true; document.documentElement.dataset.db = 'ready'; }
  function isReady() { return ready; }

  function persist() {
    try { localStorage.setItem(STORE_KEY, toB64(db.export())); } catch (e) { /* storage full / disabled */ }
  }

  // Run a query and return rows as objects. Throws on SQL errors.
  function query(sql, params) {
    const res = db.exec(sql, params);
    if (!res.length) return [];
    const { columns, values } = res[0];
    return values.map(v => Object.fromEntries(columns.map((c, i) => [c, v[i]])));
  }
  // Same as query but also returns raw column/row arrays (handy for display)
  function raw(sql) {
    const res = db.exec(sql);
    return res.length ? res[0] : { columns: [], values: [] };
  }
  function run(sql, params) { db.run(sql, params); persist(); }

  function log(level, msg) {
    const ts = new Date().toISOString().replace('T', ' ').slice(0, 19);
    run('INSERT INTO audit_log (entry) VALUES (?)', [`[${ts}] ${level.padEnd(5)} ${msg}`]);
  }

  function reset() { localStorage.removeItem(STORE_KEY); }

  return { init, isReady, query, raw, run, log, reset, encrypt, PRODUCTS };
})();
