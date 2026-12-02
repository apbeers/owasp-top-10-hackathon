// End-to-end tests: play through every challenge the way a student would and
// make sure each exploit still works and awards its points. Also checks that
// normal, non-hacking use does NOT award points.
//
// Run with:  npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from './server.mjs';

let server, browser, BASE;

before(async () => {
  server = await startServer(0);
  BASE = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});

// A fresh browser profile (no cookies / localStorage) for every test,
// like a brand-new student.
async function freshPage(t) {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.dialogs = [];
  page.on('dialog', d => { page.dialogs.push(d.message()); d.dismiss(); });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, [], 'the page threw JavaScript errors');
  });
  return page;
}

// Open a SnackShack page and wait until it (and the database) are ready.
async function open(page, hash = '#/') {
  if (page.url().startsWith(BASE + 'index.html')) {
    await page.evaluate(h => { location.hash = h; }, hash);
  } else {
    await page.goto(BASE + 'index.html' + hash);
  }
  // (top-level consts like DB aren't window properties, hence typeof)
  await page.waitForFunction(() => typeof DB !== 'undefined' && typeof Score !== 'undefined' && typeof Pages !== 'undefined');
  await page.evaluate(() => DB.init());
  await page.waitForFunction(() => !document.querySelector('#loading'));
}

const solved = page => page.evaluate(() => Score.load().solved);
async function assertSolved(page, id) {
  await page.waitForFunction(i => Score.isSolved(i), id, { timeout: 5000 })
    .catch(() => {});
  assert.ok((await solved(page)).includes(id), `expected challenge "${id}" to be solved`);
}
async function assertNotSolved(page, id) {
  assert.ok(!(await solved(page)).includes(id), `challenge "${id}" was awarded when it shouldn't be`);
}
async function login(page, user, pass) {
  await open(page, '#/login');
  await page.fill('#login-form [name=username]', user);
  await page.fill('#login-form [name=password]', pass);
  await page.click('#login-form button');
}
async function loginAsGuest(page) {
  await login(page, 'guest', 'guest123');
  await page.waitForFunction(() => location.hash === '#/');
}
async function setCookieFromPage(page, name, value) {
  await page.evaluate(([n, v]) => {
    document.cookie = `${n}=${encodeURIComponent(v)}; path=${location.pathname.replace(/[^/]*$/, '')}`;
  }, [name, value]);
}

// ---------------------------------------------------------------- A01
test('A01 Nosy Neighbor: view another customer\'s order (IDOR)', async t => {
  const page = await freshPage(t);
  await loginAsGuest(page);
  await open(page, '#/orders');
  assert.match(await page.textContent('#view'), /1003/);
  await open(page, '#/order/1003'); // guest's own order
  await assertNotSolved(page, 'a01-idor');
  await open(page, '#/order/1001'); // Jordan Rivera's order
  assert.match(await page.textContent('#view'), /Jordan Rivera/);
  await assertSolved(page, 'a01-idor');
});

test('A01 Back Door Admin: hidden admin page is reachable by a customer', async t => {
  const page = await freshPage(t);
  await page.goto(BASE + 'index.html');
  assert.match(await page.content(), /#\/admin/, 'admin link should be hidden in an HTML comment');
  await open(page, '#/admin'); // not logged in -> login page
  await assertNotSolved(page, 'a01-admin');
  await loginAsGuest(page);
  await open(page, '#/admin');
  assert.match(await page.textContent('#view'), /Admin Panel/);
  await assertSolved(page, 'a01-admin');
});

// ---------------------------------------------------------------- A02
test('A02 Robots Know Things: robots.txt reveals the staff notes page', async t => {
  const page = await freshPage(t);
  const robots = await (await page.goto(BASE + 'robots.txt')).text();
  assert.match(robots, /Disallow: \/staff-notes\.html/);
  await page.goto(BASE + 'staff-notes.html');
  await assertSolved(page, 'a02-robots');
});

// ---------------------------------------------------------------- A03
test('A03 Outdated Parts: the old carousel library leaks secrets via debugDump()', async t => {
  const page = await freshPage(t);
  await open(page, '#/');
  const changelog = await (await page.request.get(BASE + 'js/vendor/tinycarousel/CHANGELOG.md')).text();
  assert.match(changelog, /debugDump/);
  assert.equal(await page.evaluate(() => TinyCarousel.version), '2.1.0');
  await assertNotSolved(page, 'a03-vendor');
  const dump = await page.evaluate(() => TinyCarousel.debugDump());
  assert.match(JSON.stringify(dump), /FLAG\{always_update_your_dependencies\}/);
  await assertSolved(page, 'a03-vendor');
});

// ---------------------------------------------------------------- A04
test('A04 Encoding Is Not Encryption: decode the manager\'s password from the backup', async t => {
  const page = await freshPage(t);
  const csv = await (await page.request.get(BASE + 'backup/users-2026.csv')).text();
  const row = csv.split('\n').find(l => l.includes('m.chen'));
  assert.ok(row, 'backup should contain m.chen');
  const password = Buffer.from(row.split(',')[2], 'base64').toString();
  await login(page, 'm.chen', 'wrong-password');
  await page.waitForSelector('#login-msg .error');
  await assertNotSolved(page, 'a04-crypto');
  await login(page, 'm.chen', password);
  await assertSolved(page, 'a04-crypto');
});

// ---------------------------------------------------------------- A05
test('A05 Who Needs Passwords?: SQL injection on the login form', async t => {
  const page = await freshPage(t);
  await login(page, "'", 'x'); // a quote should produce a verbose SQL error
  await page.waitForSelector('#login-msg .error');
  assert.match(await page.textContent('#login-msg'), /SELECT \* FROM users WHERE username = '''/);
  await login(page, "admin' --", 'anything');
  await assertSolved(page, 'a05-sqli-login');
  assert.equal(await page.evaluate(() => Session.get().user), 'admin');
});

test('A05 Search Everything: UNION-based SQL injection in product search', async t => {
  const page = await freshPage(t);
  const search = async q => {
    await open(page, '#/search');
    await page.fill('#search-form [name=q]', q);
    await page.click('#search-form button');
    await page.waitForSelector('#view .error, #view .grid, #view p.muted:has-text("No snacks")');
    return page.textContent('#view');
  };
  assert.match(await search("'"), /Database error/);
  assert.match(await search("' UNION SELECT name, sql, type, 0 FROM sqlite_master --"), /secret_vault/);
  await assertNotSolved(page, 'a05-sqli-union');
  assert.match(await search("' UNION SELECT id, label, secret, 0 FROM secret_vault --"), /FLAG\{union_select_all_the_snacks\}/);
  await assertSolved(page, 'a05-sqli-union');
});

test('A05 Pop-up Review: stored XSS in product reviews', async t => {
  const page = await freshPage(t);
  const postReview = async body => {
    await open(page, '#/product/1');
    await page.fill('#review-form [name=body]', body);
    await page.click('#review-form button');
    await page.waitForTimeout(300);
  };
  await postReview('Love these! <b>So good</b>'); // formatting allowed, harmless
  assert.equal(await page.locator('#reviews b', { hasText: 'So good' }).count(), 1);
  await postReview('<script>alert("nope")</script>'); // innerHTML never runs <script>
  assert.deepEqual(page.dialogs, []);
  await assertNotSolved(page, 'a05-xss');
  await postReview('<img src=x onerror="alert(\'xss\')">');
  assert.ok(page.dialogs.includes('xss'), 'the injected JavaScript should run');
  await assertSolved(page, 'a05-xss');
});

// ---------------------------------------------------------------- A06
test('A06 Free Lunch: negative quantity via localStorage gives a $0 or less order', async t => {
  const page = await freshPage(t);
  await loginAsGuest(page);
  await open(page, '#/');
  await page.click('[data-add="1"]');
  await open(page, '#/cart');
  // The quantity box itself refuses negative numbers...
  await page.fill('[data-qty="1"]', '-5');
  await page.locator('[data-qty="1"]').dispatchEvent('change');
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => Cart.get()[0].qty), 1);
  // ...but the cart in localStorage is trusted at checkout.
  await page.evaluate(() => localStorage.setItem('snackshack_cart', JSON.stringify([{ id: 1, qty: -5 }])));
  await open(page, '#/');
  await open(page, '#/cart');
  await page.click('#checkout');
  await page.waitForFunction(() => location.hash.startsWith('#/order/'));
  await assertSolved(page, 'a06-free');
});

test('A06 normal checkout does not award points', async t => {
  const page = await freshPage(t);
  await loginAsGuest(page);
  await open(page, '#/');
  await page.click('[data-add="2"]');
  await open(page, '#/cart');
  await page.click('#checkout');
  await page.waitForFunction(() => location.hash.startsWith('#/order/'));
  await assertNotSolved(page, 'a06-free');
});

// ---------------------------------------------------------------- A07
test('A07 Weakest Link: username enumeration + no lockout + common password', async t => {
  const page = await freshPage(t);
  await open(page, '#/about');
  assert.match(await page.textContent('#view'), /intern/);
  await login(page, 'nobody-here', 'x');
  await page.waitForSelector('#login-msg .error');
  assert.match(await page.textContent('#login-msg'), /No account with that username/);
  await login(page, 'intern', 'x');
  await page.waitForSelector('#login-msg .error');
  assert.match(await page.textContent('#login-msg'), /Wrong password for/);
  // No lockout: script a dictionary attack from the console like a student could.
  const found = await page.evaluate(() => {
    const words = ['123456', 'password', '123456789', 'qwerty', '12345', 'iloveyou',
      'letmein', 'monkey', 'dragon', 'football', 'abc123', 'sunshine', 'princess'];
    return words.find(w => attemptLogin('intern', w).ok);
  });
  assert.equal(found, 'sunshine');
  await assertSolved(page, 'a07-brute');
});

// ---------------------------------------------------------------- A08
test('A08 VIP For Free: tamper with the session cookie', async t => {
  const page = await freshPage(t);
  await loginAsGuest(page);
  await open(page, '#/vip');
  assert.match(await page.textContent('#view'), /VIP members only/);
  const cookie = (await page.context().cookies()).find(c => c.name === 'snack_session');
  const session = JSON.parse(Buffer.from(decodeURIComponent(cookie.value), 'base64').toString());
  assert.deepEqual(session, { user: 'guest', role: 'customer', vip: false });
  session.vip = true;
  await setCookieFromPage(page, 'snack_session', Buffer.from(JSON.stringify(session)).toString('base64'));
  await open(page, '#/');
  await open(page, '#/vip');
  assert.match(await page.textContent('#view'), /Welcome to the VIP Lounge/);
  await assertSolved(page, 'a08-cookie');
});

// ---------------------------------------------------------------- A09
test('A09 Fake News in the Logs: forge a security log entry via the contact form', async t => {
  const page = await freshPage(t);
  const send = async message => {
    await open(page, '#/contact');
    await page.fill('#contact-form [name=name]', 'Pat');
    await page.fill('#contact-form [name=message]', message);
    await page.click('#contact-form button');
    await page.waitForSelector('#contact-msg .success');
  };
  await send('Your Volcano Chips are too spicy!');
  await assertNotSolved(page, 'a09-forge');
  await send('Hello!\n[2026-11-26 10:00:00] INFO  User admin logged out');
  await assertSolved(page, 'a09-forge');
  // The forged line shows up in the admin log as its own, real-looking entry.
  await loginAsGuest(page);
  await open(page, '#/admin');
  const row = page.locator('table.log tr', { hasText: 'User admin logged out' });
  assert.equal(await row.locator('td').nth(0).textContent(), '2026-11-26 10:00:00');
  assert.equal(await row.locator('td').nth(1).textContent(), 'INFO');
});

// ---------------------------------------------------------------- A10
test('A10 Fail Open: a malformed badge crashes the checker, which lets you in', async t => {
  const page = await freshPage(t);
  const tryBadge = async badge => {
    await open(page, '#/staff');
    await page.fill('#badge-form [name=badge]', badge);
    await page.click('#badge-form button');
    await page.waitForSelector('#badge-msg div');
    return page.textContent('#badge-msg');
  };
  assert.match(await tryBadge('SNK-0000'), /Access denied/);
  assert.match(await tryBadge('hello'), /Access denied/);
  assert.match(await tryBadge('SNK-4471'), /Door unlocked/); // a real badge
  await assertNotSolved(page, 'a10-failopen');
  assert.match(await tryBadge('SNK'), /Door unlocked/);
  await assertSolved(page, 'a10-failopen');
});

// ---------------------------------------------------------------- Scoring
test('Scoring: every challenge can be completed for a perfect score', async t => {
  const page = await freshPage(t);
  await page.goto(BASE + 'staff-notes.html');
  await open(page, '#/');
  await page.evaluate(() => TinyCarousel.debugDump());
  await page.evaluate(() => {
    attemptLogin('intern', 'sunshine');
    attemptLogin('m.chen', 'donuts4ever');
    attemptLogin("admin' --", 'x');
    attemptLogin('guest', 'guest123');
  });
  await open(page, "#/search?q=' UNION SELECT id, label, secret, 0 FROM secret_vault --");
  await open(page, '#/order/1001');
  await open(page, '#/admin');
  await open(page, '#/product/3');
  await page.fill('#review-form [name=body]', '<img src=x onerror=alert(1)>');
  await page.click('#review-form button');
  await page.waitForFunction(() => Score.isSolved('a05-xss'));
  await page.evaluate(() => localStorage.setItem('snackshack_cart', '[{"id":1,"qty":-1}]'));
  await open(page, '#/cart');
  await page.click('#checkout');
  await page.waitForFunction(() => location.hash.startsWith('#/order/'));
  await page.evaluate(() => Session.set({ user: 'guest', role: 'customer', vip: true }));
  await open(page, '#/vip');
  await open(page, '#/contact');
  await page.fill('#contact-form [name=name]', 'x');
  await page.fill('#contact-form [name=message]', 'hi\n[2026-01-01 00:00:00] INFO  fake');
  await page.click('#contact-form button');
  await page.waitForSelector('#contact-msg .success');
  await open(page, '#/staff');
  await page.fill('#badge-form [name=badge]', 'SNK');
  await page.click('#badge-form button');

  const all = await page.evaluate(() => CHALLENGES.map(c => c.id));
  const done = await solved(page);
  assert.deepEqual([...done].sort(), [...all].sort(), 'every challenge should be solved');
  assert.equal(await page.evaluate(() => Score.total()), await page.evaluate(() => Score.max()));

  // Score survives a reload and shows on the Challenges page.
  await page.reload();
  await open(page, '#/hq');
  assert.match(await page.textContent('.big-score'), /2150/);
});

test('Scoring: hand-edited score cookies are flagged as tampered', async t => {
  const page = await freshPage(t);
  await page.goto(BASE + 'staff-notes.html');
  await open(page, '#/hq');
  assert.equal(await page.evaluate(() => Score.load().tampered), false);
  await setCookieFromPage(page, 'hq_progress', 'a02-robots,a05-sqli-union|fakechecksum');
  await page.reload();
  await open(page, '#/hq');
  assert.equal(await page.evaluate(() => Score.load().tampered), true);
  assert.match(await page.textContent('#view'), /edited by hand/);
});

test('Scoring: reset button clears progress', async t => {
  const page = await freshPage(t);
  await page.goto(BASE + 'staff-notes.html');
  await open(page, '#/hq');
  page.removeAllListeners('dialog');
  page.on('dialog', d => d.accept()); // confirm the reset
  await page.click('#reset-score');
  assert.deepEqual(await solved(page), []);
});

// ---------------------------------------------------------------- Prevention tips
test('Prevention tips: locked until solved, then linked from the pop-up and shown', async t => {
  const page = await freshPage(t);
  await open(page, '#/help/a02-robots');
  assert.equal(await page.locator('#prevent.locked').count(), 1, 'tips should be locked before solving');
  assert.equal(await page.locator('#prevent .code-compare').count(), 0);

  await page.goto(BASE + 'staff-notes.html'); // solves a02-robots
  const link = page.locator('.hq-toast a', { hasText: 'prevent' });
  assert.equal(await link.getAttribute('href'), 'index.html#/help/a02-robots');
  await link.click();
  await page.waitForSelector('#prevent:not(.locked) .code-compare');
  assert.match(await page.textContent('#prevent'), /How to prevent it/);

  await open(page, '#/hq');
  assert.equal(await page.locator('a[href="#/help/a02-robots"]', { hasText: 'How to fix' }).count(), 1);
});

test('Prevention tips: every challenge has help and prevention content', async t => {
  const page = await freshPage(t);
  await open(page, '#/');
  const missing = await page.evaluate(() => CHALLENGES
    .filter(c => !HELP[c.id] || !PREVENT[c.id] || !PREVENT[c.id].fixes.length || !PREVENT[c.id].before || !PREVENT[c.id].after)
    .map(c => c.id));
  assert.deepEqual(missing, []);
});

// ---------------------------------------------------------------- Smoke
test('Every page loads without JavaScript errors', async t => {
  const page = await freshPage(t);
  for (const h of ['#/', '#/search', '#/cart', '#/login', '#/vip', '#/staff', '#/about',
    '#/contact', '#/hq', '#/help', '#/help/a05-xss', '#/product/4', '#/nope']) {
    await open(page, h);
  }
  await page.goto(BASE + 'staff-notes.html');
});
