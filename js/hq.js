// =====================================================================
//  HACKATHON HQ - scoreboard + help pages
//  Hints point you toward WHAT to learn, not the exact answer.
// =====================================================================

const HELP = {
  'a01-idor': {
    concept: `<b>Broken Access Control</b> means the app doesn't properly check whether <i>you</i> are
      allowed to see or do something. A classic version: the app checks that you are logged in,
      but not that the thing you asked for actually belongs to you.`,
    lookup: ['IDOR (Insecure Direct Object Reference)', 'OWASP Broken Access Control', 'URL parameter tampering'],
    nudges: [
      'Log in with the demo account and look at your own orders first.',
      'Look closely at the address bar when you open one of your orders. What identifies the order?',
      'Order numbers tend to be in sequence. What happens if you try others?',
    ],
  },
  'a01-admin': {
    concept: `Hiding a link is not the same as protecting a page. If a page is only "secret" because
      nobody links to it, anyone who learns the address can visit it. Real protection means the app checks
      your permissions every time the page loads.`,
    lookup: ['security through obscurity', 'forced browsing', 'how to view page source', 'HTML comments'],
    nudges: [
      'Developers sometimes leave notes to themselves in the HTML. How can you read a page\'s raw HTML?',
      'Look at how the other pages\' addresses are built. What would an admin page probably be called?',
      'The site\'s JavaScript has to know about every page it can show. Can you read the JavaScript?',
    ],
  },
  'a02-robots': {
    concept: `<b>Security Misconfiguration</b> covers things like leftover files, debug pages,
      default settings, and overly detailed error messages. Websites often publish a special file that
      tells search engines what <i>not</i> to index. It's public, so attackers read it too.`,
    lookup: ['robots.txt', 'what is robots.txt used for', 'information disclosure'],
    nudges: [
      'Search engines look for a specific, standard file at the root of every website.',
      'Try adding that file name to the end of the site address.',
    ],
  },
  'a03-vendor': {
    concept: `Almost every website uses code written by other people (libraries, packages,
      plug-ins). When one of those has a known problem and the site never updates it, the site inherits
      the problem. Checking which versions you use and reading their security notes is a big part of defense.`,
    lookup: ['software supply chain security', 'vulnerable and outdated components', 'changelog', 'browser DevTools Sources tab', 'browser DevTools console'],
    nudges: [
      'Open DevTools and look at which JavaScript files the site loads. One of them isn\'t written by SnackShack.',
      'Library files usually say their name and version at the top. Is there a newer version?',
      'Projects list what changed in each version, including security fixes. Is that list anywhere nearby?',
      'Once you know what the problem is, the browser console lets you run JavaScript on the page.',
    ],
  },
  'a04-crypto': {
    concept: `<b>Cryptographic Failures</b> happen when sensitive data like passwords isn't properly protected.
      Many people mix up <i>encoding</i> (anyone can reverse it), <i>encryption</i> (reversible only with a key)
      and <i>hashing</i> (one-way, the right choice for passwords). "Homemade" crypto is a red flag.`,
    lookup: ['encoding vs encryption vs hashing', 'base64', 'why you should never roll your own crypto', 'CyberChef'],
    nudges: [
      'First you need to find where the passwords are stored. Some interesting files might be lying around (see "Robots Know Things").',
      'Look carefully at the "encrypted" passwords. Do they have a recognizable look, like certain letters or symbols at the end?',
      'If you can identify the format, there are free tools (and built-in browser functions) that can reverse it.',
    ],
  },
  'a05-sqli-login': {
    concept: `<b>SQL Injection</b> happens when an app glues your input directly into a database command.
      If your input contains special characters, it can change the <i>meaning</i> of the command instead of
      just being data. The login form builds a SQL query using what you type.`,
    lookup: ['SQL injection', 'SQL WHERE clause', 'SQL comments', 'SQL OR operator', 'parameterized queries (the fix)'],
    nudges: [
      'Try typing a single quote character into the username and see what the error says.',
      'The error message shows you the full query. Imagine what it would look like with your input pasted in.',
      'In SQL, what character starts a comment? What would happen to the password check if it was commented out?',
    ],
  },
  'a05-sqli-union': {
    concept: `The search box also builds SQL from your input. Beyond just breaking a query, injection can
      sometimes <i>combine</i> the results of a second query you write with the normal results. That's how
      attackers pull data from tables they were never supposed to see.`,
    lookup: ['SQL UNION SELECT', 'UNION column count must match', 'sqlite_master table', 'SQLite list all tables'],
    nudges: [
      'Start by breaking the search with a quote, just like on the login page. Read the error.',
      'A SQL keyword lets you stack a second SELECT\'s results under the first. Both must return the same number of columns.',
      'Every SQLite database has a built-in table that lists all the other tables. Find its name.',
      'Once you know the table names, find the one with secrets in it and display its columns.',
    ],
  },
  'a05-xss': {
    concept: `<b>Cross-Site Scripting (XSS)</b> happens when a site shows user input as HTML without cleaning it.
      If you can get HTML into the page, you may be able to get JavaScript into the page, and that code runs for
      everyone who views it. Reviews are shown to every visitor...`,
    lookup: ['stored XSS', 'HTML event handler attributes', 'why innerHTML does not run script tags', 'OWASP XSS prevention'],
    nudges: [
      'The review box says basic formatting is allowed. Try a harmless tag like bold and see what happens.',
      'If HTML works, JavaScript might too. But a plain script tag might not work here. Research why.',
      'Some HTML elements run JavaScript when something happens to them, like when they load or fail to load.',
    ],
  },
  'a06-free': {
    concept: `<b>Insecure Design</b> is a flaw in the <i>plan</i>, not just a bug in the code. A common one:
      validating input only in the browser and then trusting whatever the browser sends later. Anything stored
      in your browser can be changed by you.`,
    lookup: ['client-side validation vs server-side validation', 'business logic vulnerability', 'browser DevTools localStorage'],
    nudges: [
      'Add something to your cart. The quantity box stops you from typing weird numbers... in that box.',
      'Where does the site keep your cart between page loads? DevTools has a tab for site storage.',
      'What would happen to the total if a quantity were something the quantity box never allows?',
    ],
  },
  'a07-brute': {
    concept: `<b>Authentication Failures</b> include weak passwords, no limit on login attempts, and error messages
      that reveal too much. Put those together and an attacker can guess their way in.`,
    lookup: ['username enumeration', 'most common passwords list', 'brute force attack', 'account lockout / rate limiting'],
    nudges: [
      'You already know the username (see the About page). Try a wrong password. Is there any limit on attempts?',
      'People who pick passwords that are "easy to remember" tend to pick the same ones. Lists of them are published every year.',
      'Bonus: the login function is available in the browser console as attemptLogin(user, pass). Could you try many at once with a loop?',
    ],
  },
  'a08-cookie': {
    concept: `<b>Data Integrity Failures</b> happen when an app trusts data that could have been changed, without checking
      that it's genuine. If important facts about you (like "is this person a VIP?") are stored in your browser
      without any tamper-proof signature, you can just... change them.`,
    lookup: ['browser cookies', 'cookie tampering', 'base64 decode', 'signed cookies / JWT signature (the fix)'],
    nudges: [
      'Log in, then look at the cookies this site sets. DevTools has a place for that.',
      'One cookie looks like gibberish. Is it really random, or is it encoded in a common format?',
      'Decode it, change what you need, encode it the same way, and put it back. Then reload.',
    ],
  },
  'a09-forge': {
    concept: `<b>Logging & Alerting Failures</b>: logs are how defenders spot attacks. But if attackers can control what
      gets written to the log, they can hide their tracks or create fake entries that mislead investigators.
      The Contact form writes your message straight into the security log.`,
    lookup: ['log injection', 'log forging', 'CWE-117', 'newline characters'],
    nudges: [
      'Look at the format of real log entries. (You\'ll need admin panel access to see them, or read the JavaScript.)',
      'The log viewer shows each <i>line</i> of the log as a separate entry. What if your message had more than one line?',
      'Make the second line of your message look exactly like a real entry: same brackets, date format and level word.',
    ],
  },
  'a10-failopen': {
    concept: `<b>Mishandling of Exceptional Conditions</b> is about what code does when something goes wrong.
      "Fail closed" means deny access when there's an error. "Fail open" means allow access when there's an error.
      Guess which one is dangerous.`,
    lookup: ['fail open vs fail closed', 'try catch JavaScript', 'error handling security', 'JavaScript TypeError undefined'],
    nudges: [
      'The badge checker runs in your browser, so its code is readable in DevTools. Find it.',
      'Read what it does in the <code>catch</code> part.',
      'What kind of input would make the checking code crash partway through, instead of just saying no?',
    ],
  },
};

// How developers prevent each vulnerability. Only shown AFTER a challenge is
// solved, so it doesn't give the answer away.
const PREVENT = {
  'a01-idor': {
    summary: `The site checked that you were logged in, but never checked that the order was <i>yours</i>.
      Every request for private data has to check ownership on the server, every single time.`,
    fixes: [
      'On the server, only return an order if it belongs to the logged-in user. Otherwise return "not found".',
      'Never rely on IDs being secret. Random IDs make guessing harder, but they are not a substitute for an ownership check.',
      'Write automated tests that try to read other users\' data and expect to be refused.',
    ],
    before: `SELECT * FROM orders WHERE id = ?          -- [orderId]`,
    after: `SELECT * FROM orders WHERE id = ? AND user_id = ?
-- [orderId, loggedInUser.id]   no row? respond 404`,
  },
  'a01-admin': {
    summary: `Hiding a link only hides it from honest people. The admin page itself never checked who was asking.`,
    fixes: [
      '"Deny by default": every admin page and admin API checks the user\'s role on the server before doing anything.',
      'Put the check in one shared place (middleware) so no page can forget it.',
      'Treat anything in the HTML or JavaScript as public. Attackers read it too.',
    ],
    before: `// admin link is hidden in the menu, so we're safe
showAdminPanel();`,
    after: `if (!user || user.role !== 'admin') {
  return res.status(403).send('Forbidden');
}
showAdminPanel();`,
  },
  'a02-robots': {
    summary: `robots.txt is a public file. Listing a "secret" page there is like putting up a sign that says
      "nothing interesting behind this door". The notes page and the backup file should never have been deployed at all.`,
    fixes: [
      'Only deploy the files the site needs. Use a build step or an allowlist so notes, backups and config files can\'t ship by accident.',
      'Protect private pages with a login, not with robots.txt.',
      'Regularly scan your own site for leftover files (backups, .git folders, debug pages).',
    ],
    before: `# robots.txt
Disallow: /staff-notes.html     <- tells everyone where to look`,
    after: `# robots.txt  (only for search-engine manners, never for secrets)
User-agent: *
Allow: /
# staff notes live in the internal wiki, behind a login`,
  },
  'a03-vendor': {
    summary: `SnackShack used a library version with a publicly announced security problem, and passed a secret
      into front-end code where anyone could read it.`,
    fixes: [
      'Keep a list of every library you use and its version (a "software bill of materials").',
      'Turn on automatic alerts and updates, like GitHub Dependabot, or run <code>npm audit</code> regularly.',
      'Read security notes in changelogs, and update quickly when a security release comes out.',
      'Never put secrets (API keys, tokens) in code that runs in the browser.',
    ],
    before: `<script src="tinycarousel-2.1.0.js"></script>
new TinyCarousel('#c', { promoServiceKey: 'SECRET' })`,
    after: `<script src="tinycarousel-2.2.0.js"></script>   <!-- patched -->
new TinyCarousel('#c', { interval: 3000 })       // no secrets client-side`,
  },
  'a04-crypto': {
    summary: `"SnackCrypt" was just Base64, which is an <i>encoding</i>: anyone can reverse it instantly, no key needed.
      Passwords should be <i>hashed</i> with an algorithm designed to be slow, so even a stolen database is hard to crack.`,
    fixes: [
      'Store passwords with a slow, salted password-hashing algorithm: Argon2, bcrypt or scrypt.',
      'Never invent your own encryption ("roll your own crypto"). Use well-tested libraries.',
      'Never leave data exports or backups where the public can download them.',
    ],
    before: `user.password = btoa(password)          // "encrypted"`,
    after: `user.passwordHash = await argon2.hash(password)
// at login:
const ok = await argon2.verify(user.passwordHash, password)`,
  },
  'a05-sqli-login': {
    summary: `The login built its SQL command by gluing your typing into it, so your input could change the command itself.
      The error message even showed you the query.`,
    fixes: [
      'Use parameterized queries (also called prepared statements). The database then treats input as data, never as SQL.',
      'Show users a generic error. Log the details on the server where only developers can see them.',
      'Give the website\'s database account only the permissions it really needs.',
    ],
    before: `db.query(\`SELECT * FROM users
  WHERE username = '\${u}' AND password = '\${p}'\`)`,
    after: `db.query('SELECT * FROM users WHERE username = ? AND password_hash = ?',
         [u, hash])`,
  },
  'a05-sqli-union': {
    summary: `Same root cause as the login: input pasted into SQL. With UNION, an attacker can read <i>any</i> table
      the website's database account can see, not just products.`,
    fixes: [
      'Use parameterized queries everywhere, including searches. The <code>%</code> wildcards go in the parameter, not the SQL.',
      'Least privilege: the account the shop uses to search products shouldn\'t be able to read secret tables at all.',
      'Don\'t show raw database errors to users.',
    ],
    before: `db.query(\`SELECT id, name, description, price
  FROM products WHERE name LIKE '%\${q}%'\`)`,
    after: `db.query('SELECT id, name, description, price FROM products WHERE name LIKE ?',
         ['%' + q + '%'])`,
  },
  'a05-xss': {
    summary: `Reviews were put on the page with <code>innerHTML</code>, so the browser treated them as real HTML,
      including your event handler that ran JavaScript. In a real site, that script could steal other visitors' accounts.`,
    fixes: [
      'Insert user text with <code>textContent</code> (or your framework\'s normal escaping) so it shows up as plain text.',
      'If you must allow some formatting, run it through a trusted sanitizer such as DOMPurify that strips scripts and event handlers.',
      'Add a Content-Security-Policy header as a second layer that blocks inline scripts.',
    ],
    before: `reviewDiv.innerHTML = review.body`,
    after: `reviewDiv.textContent = review.body
// plus a response header:
// Content-Security-Policy: script-src 'self'`,
  },
  'a06-free': {
    summary: `The quantity box checked your input, but checkout trusted whatever the cart in your browser said.
      Anything that happens in the browser can be changed by the user.`,
    fixes: [
      'Do all important checks again on the server. Browser checks are only there to help honest users.',
      'At checkout, the server looks up real prices itself and rejects quantities that aren\'t whole numbers from 1 to 99.',
      'While designing a feature, ask "how could someone abuse this?" (threat modeling).',
    ],
    before: `// trust the cart from the browser
const total = cart.reduce((t, i) => t + i.price * i.qty, 0)`,
    after: `for (const item of cart) {
  if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 99)
    return res.status(400).send('Invalid quantity')
  item.price = db.priceOf(item.id)   // never trust prices from the browser
}`,
  },
  'a07-brute': {
    summary: `Three problems added up: the error message told you the username existed, nothing stopped unlimited
      guesses, and the password was on every "most common passwords" list.`,
    fixes: [
      'Use the same message for a wrong username and a wrong password: "Incorrect username or password."',
      'Limit login attempts: slow down or temporarily lock an account after several failures.',
      'Reject common and previously leaked passwords when people sign up.',
      'Offer multi-factor authentication (MFA), so a guessed password alone isn\'t enough.',
    ],
    before: `exists ? 'Wrong password for intern' : 'No account with that username'`,
    after: `if (tooManyAttempts(ip, username)) return 'Too many attempts. Try again later.'
return 'Incorrect username or password.'`,
  },
  'a08-cookie': {
    summary: `Your VIP status was stored in a cookie that was only Base64-encoded, not signed. The site believed
      whatever the cookie said, so you could simply edit it.`,
    fixes: [
      'Keep important facts (role, VIP status) on the server. The cookie should only hold a long random session ID.',
      'If data must live in the browser, sign it (for example a signed JWT or HMAC) and verify the signature on every request.',
      'Mark session cookies <code>HttpOnly</code>, <code>Secure</code> and <code>SameSite</code>.',
    ],
    before: `snack_session = base64('{"user":"guest","vip":false}')`,
    after: `Set-Cookie: session=7f3a9c1e...; HttpOnly; Secure; SameSite=Lax
// server: const user = sessions.get(cookie.session); if (user.vip) ...`,
  },
  'a09-forge': {
    summary: `Your message was written straight into the security log. Because it contained a new line, the log viewer
      showed part of it as a separate, official-looking entry. Investigators can no longer trust that log.`,
    fixes: [
      'Remove or encode newline and control characters in user input before logging it.',
      'Use structured logs (for example JSON), where user input is always clearly a field value.',
      'Send logs somewhere attackers can\'t edit, and set up alerts for suspicious events like many failed logins.',
    ],
    before: `log(\`Feedback from \${name}: \${message}\`)`,
    after: `log(JSON.stringify({ event: 'feedback', name, message }))
// newlines stay inside the "message" field: "hi\\n[2026-...] INFO ..."`,
  },
  'a10-failopen': {
    summary: `When the badge checker crashed on unexpected input, its error handler said "let them in".
      Security checks must <i>fail closed</i>: if anything goes wrong, the answer is no.`,
    fixes: [
      'In security checks, the error path always denies access.',
      'Validate the input\'s format before using it, so bad input gets a clean "no" instead of a crash.',
      'Test what happens with weird input: empty, too long, missing parts, wrong types.',
    ],
    before: `} catch (err) {
  return { ok: true }   // don't lock staff out!
}`,
    after: `if (!/^SNK-\\d{4}$/.test(code)) return { ok: false }
...
} catch (err) {
  logError(err)
  return { ok: false }  // fail closed
}`,
  },
};

function preventPanel(id) {
  const p = PREVENT[id];
  if (!Score.isSolved(id)) {
    return `<div class="panel prevent locked" id="prevent"><h3>🔒 How to prevent it</h3>
      <p class="muted">Solve this challenge to unlock how real developers stop this attack.</p></div>`;
  }
  return `<div class="panel prevent" id="prevent">
    <h3>🛡️ How to prevent it</h3>
    <p>${p.summary}</p>
    <ul>${p.fixes.map(f => `<li>${f}</li>`).join('')}</ul>
    <div class="code-compare">
      <div><div class="code-label bad">❌ Vulnerable</div><pre><code>${esc(p.before)}</code></pre></div>
      <div><div class="code-label good">✅ Safer</div><pre><code>${esc(p.after)}</code></pre></div>
    </div>
  </div>`;
}

const TOOLKIT = `
  <h2>🧰 Hacker Toolkit (start here!)</h2>
  <ul class="toolkit">
    <li><b>Developer Tools</b>: Press <kbd>F12</kbd> or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>I</kbd>
      (<kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>I</kbd> on Mac). This is your #1 tool.</li>
    <li><b>Elements</b> tab: see the page's HTML. <b>Ctrl+U</b> shows the original source.</li>
    <li><b>Console</b> tab: run JavaScript on the page. Try typing <code>1+1</code>.</li>
    <li><b>Sources</b> tab: read all the JavaScript files the site uses.</li>
    <li><b>Application</b> tab (Chrome/Edge) or <b>Storage</b> tab (Firefox): view and edit cookies and localStorage.</li>
    <li>The address bar is an input too! Try changing parts of URLs.</li>
  </ul>
  <p class="muted small">Rules: only attack SnackShack (this site). Everything runs in your own browser,
    so you can't hurt anyone else. Hacking real websites without permission is illegal.</p>`;

const HQ = {
  scoreboard() {
    const st = Score.load();
    const byCat = Object.keys(CATEGORIES).map(cat => ({ cat, list: CHALLENGES.filter(c => c.cat === cat) }));
    view().innerHTML = `
      <div class="hq">
        <h1>🛡️ Hackathon HQ: Challenges</h1>
        <div class="panel hq-player">
          <label>Hacker name <input id="player-name" value="${esc(Score.playerName())}" maxlength="40" placeholder="e.g. ByteBandit"></label>
          <div class="big-score">${Score.total()} <span>/ ${Score.max()} pts</span></div>
          <div class="progress"><div style="width:${(Score.total() / Score.max() * 100).toFixed(1)}%"></div></div>
          ${st.tampered ? '<p class="error">⚠️ Your score cookie has been edited by hand. Nice try. 😉 Your instructor can see this.</p>' : ''}
        </div>
        <p>Your target is <b>SnackShack</b>, a (fake) online snack store with a LOT of security holes. Each challenge
          matches one category from the <b>OWASP Top 10 (2025)</b>, the industry's list of the most critical web app
          security risks. Solving a challenge awards points automatically. Stuck? Click <b>Help</b>.</p>
        ${byCat.map(({ cat, list }) => `
          <h2 class="cat">${cat}: ${CATEGORIES[cat]}</h2>
          ${list.map(c => {
            const done = st.solved.includes(c.id);
            return `<div class="challenge ${done ? 'done' : ''}">
              <div class="status">${done ? '✅' : '⬜'}</div>
              <div class="info"><b>${c.name}</b> <span class="pts">${c.points} pts</span><br><span>${c.goal}</span></div>
              <a class="btn small secondary" href="#/help/${c.id}" aria-label="${done ? 'How to fix' : 'Help'}: ${c.name}">${done ? '🛡️ How to fix' : 'Help'}</a>
            </div>`;
          }).join('')}`).join('')}
        <h2>Reset</h2>
        <button class="btn secondary" id="reset-db">Reset SnackShack database</button>
        <button class="btn danger" id="reset-score">Reset my score</button>
        <p class="muted small">Resetting the database removes your reviews/orders/log entries but keeps your score.</p>
      </div>`;
    $('#player-name').onchange = (e) => { Score.setPlayerName(e.target.value); updateNav(); };
    $('#reset-db').onclick = () => {
      if (!confirmReal('Reset the SnackShack database?')) return;
      DB.reset(); localStorage.removeItem('snackshack_cart'); Session.clear(); location.hash = '#/'; location.reload();
    };
    $('#reset-score').onclick = () => {
      if (!confirmReal('Erase all your points? This cannot be undone.')) return;
      Score.reset(); HQ.scoreboard();
    };
  },

  help(id) {
    if (id && HELP[id]) {
      const c = CHALLENGES.find(x => x.id === id);
      const h = HELP[id];
      view().innerHTML = `
        <div class="hq">
          <a href="#/help">← all help topics</a>
          <h1>${c.cat}: ${CATEGORIES[c.cat]}</h1>
          <h2>Challenge: ${c.name} ${Score.isSolved(id) ? '✅' : ''}</h2>
          <p class="goal">🎯 <b>Goal:</b> ${c.goal}</p>
          ${Score.isSolved(id) ? preventPanel(id) : ''}
          <div class="panel"><h3>📖 The idea</h3><p>${h.concept}</p></div>
          <div class="panel"><h3>🔍 Things to look up</h3>
            <ul>${h.lookup.map(t => `<li>${t}</li>`).join('')}</ul></div>
          <div class="panel"><h3>💡 Nudges</h3>
            <p class="muted small">Reveal these one at a time. Try on your own first!</p>
            ${h.nudges.map((n, i) => `
              <details class="nudge"><summary>Nudge ${i + 1}</summary><p>${n}</p></details>`).join('')}
          </div>
          ${Score.isSolved(id) ? '' : preventPanel(id)}
          <p><a href="#/hq">← back to challenges</a></p>
        </div>`;
      return;
    }
    view().innerHTML = `
      <div class="hq">
        <h1>❓ Help</h1>
        ${TOOLKIT}
        <h2>📚 Help by challenge</h2>
        <ul class="help-list">
          ${CHALLENGES.map(c => `<li><a href="#/help/${c.id}">${c.cat}: ${c.name}</a> ${Score.isSolved(c.id) ? '✅' : ''}</li>`).join('')}
        </ul>
        <h2>🌐 Learn more</h2>
        <ul>
          <li>Search for <b>"OWASP Top 10"</b> to read the official list and descriptions.</li>
          <li>Search for <b>"OWASP Cheat Sheet Series"</b> to learn how developers fix these problems.</li>
        </ul>
      </div>`;
  },
};

// The real confirm(), so HQ buttons don't trigger the XSS detector
const confirmReal = window.confirm.bind(window);
