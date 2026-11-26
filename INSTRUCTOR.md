# Instructor Answer Key

> ⚠️ Spoilers! This is the answer key for the instructor. Don't share it with students.

Each entry covers how to solve the challenge, what the bug is, and how a real developer would fix it
(good talking points for the debrief).

---

### A01 · Nosy Neighbor (IDOR), 100
**Solve:** Log in as `guest` / `guest123`, go to My Orders, open an order (`#/order/1003`), then change the
number in the URL to `#/order/1001`.
**Bug:** `Pages.order` checks that you're logged in, but not that the order is yours.
**Fix:** Check on the server that `order.user_id === currentUser.id` on every request.

### A01 · Back Door Admin, 150
**Solve:** Find `#/admin` in the HTML comment in the page source (or the router in `js/app.js`) and visit it while logged in as `guest`.
**Bug:** The link is hidden, but the page itself doesn't check the user's role.
**Fix:** Do the authorization check on the server for every admin request.

### A02 · Robots Know Things, 100
**Solve:** Visit `/robots.txt`, then `/staff-notes.html`.
**Bug:** robots.txt is public and points straight at the "secret" page, and internal notes are deployed to production.
**Fix:** Don't deploy internal files. Protect private pages with authentication, not robots.txt.

### A03 · Outdated Parts, 200
**Solve:** DevTools → Sources → `js/vendor/tinycarousel/tinycarousel-2.1.0.js`. The header says to read
`CHANGELOG.md` (open `js/vendor/tinycarousel/CHANGELOG.md`), which says 2.1.0 shipped a debug method by
mistake. In the console, run `TinyCarousel.debugDump()`. It reveals the options, including `promoServiceKey`.
**Bug:** An old dependency with a known security issue, plus secrets passed to client-side code.
**Fix:** Keep dependencies up to date (Dependabot, `npm audit`), and never put secrets in front-end code.

### A04 · Encoding Is Not Encryption, 150
**Solve:** `staff-notes.html` mentions `/backup/users-2026.csv`. `m.chen`'s "encrypted" password is
`ZG9udXRzNGV2ZXI=`, which is Base64 (note the `=` padding). Decode it (`atob('ZG9udXRzNGV2ZXI=')` in the console,
or CyberChef) to get `donuts4ever`, then log in as `m.chen`. (The passwords can also be dumped through the search SQL injection.)
**Bug:** Base64 is encoding, not encryption. Plus a leftover backup file.
**Fix:** Hash passwords with a slow, salted algorithm (bcrypt, scrypt, Argon2). Never ship backups to a web root.

### A05 · Who Needs Passwords? (SQL injection login), 150
**Solve:** Username `admin' --`, any password. (`' OR 1=1 --` also works, since admin is the first row.)
**Bug:** `` `SELECT * FROM users WHERE username = '${u}' AND password = '...'` `` uses string concatenation.
The error message even prints the query.
**Fix:** Use parameterized queries (`WHERE username = ?`). Don't show raw database errors to users.

### A05 · Search Everything (UNION injection), 250
**Solve:** The search query selects 4 columns. Steps:
1. `' UNION SELECT name, sql, type, 0 FROM sqlite_master --` lists the tables (shows `secret_vault`).
2. `' UNION SELECT id, label, secret, 0 FROM secret_vault --` shows `FLAG{union_select_all_the_snacks}`.
**Bonus:** `' UNION SELECT id, username, password, role FROM users --` dumps every user.
**Fix:** Parameterized queries.

### A05 · Pop-up Review (stored XSS), 200
**Solve:** On any product page, post a review like `<img src=x onerror=alert(1)>`.
A plain `<script>` tag does **not** work, because scripts added with `innerHTML` never run. That's a good teaching moment.
**Bug:** Reviews are rendered with `innerHTML`.
**Fix:** Use `textContent`, or escape/sanitize the HTML. Add a Content-Security-Policy.
**Note:** The XSS lives in that student's own browser. Use *Reset SnackShack database* to get rid of it.

### A06 · Free Lunch, 150
**Solve:** Add something to the cart. The quantity box clamps the value to 1 to 99, but the cart lives in localStorage.
In DevTools → Application → Local Storage, edit `snackshack_cart` to `[{"id":1,"qty":-5}]`
(or run `localStorage.setItem('snackshack_cart','[{"id":1,"qty":-5}]')`). Reload the Cart page and check out.
**Bug:** Validation happens only in the UI, and checkout trusts the stored cart.
**Fix:** Recalculate and validate prices and quantities on the server at checkout.

### A07 · Weakest Link, 150
**Solve:** The About page shows the username `intern`. The login says "Wrong password for intern", which confirms the
account exists, and there's no lockout. The password is `sunshine` (a top-20 common password). Students can guess,
or script it in the console:
```js
['123456','password','qwerty','iloveyou','sunshine'].forEach(p => attemptLogin('intern', p).ok && console.log(p))
```
**Fix:** Rate limiting or lockout, the same generic error message for both cases, banning common passwords, MFA.

### A08 · VIP For Free, 200
**Solve:** Log in as `guest`. The `snack_session` cookie is Base64 JSON:
`{"user":"guest","role":"customer","vip":false}`. Decode it, change `vip` to `true`, re-encode it
(`btoa(...)`), save the cookie, and visit the VIP Lounge. From the console:
```js
document.cookie = 'snack_session=' + encodeURIComponent(btoa(JSON.stringify({user:'guest',role:'customer',vip:true})))
```
**Fix:** Keep authorization data on the server, or sign it (HMAC / signed JWT) and verify the signature.

### A09 · Fake News in the Logs, 200
**Solve:** The Contact form writes the message into the security log. The admin log viewer splits entries by line.
Send a multi-line message whose second line imitates a real entry:
```
Hello!
[2026-11-26 10:00:00] INFO  User admin logged in
```
**Bug:** Log injection (CWE-117). User input is written to logs without removing newlines.
**Fix:** Strip or encode newlines and control characters before logging, use structured (JSON) logs, and alert on suspicious events.

### A10 · Fail Open, 150
**Solve:** At the Staff Door, enter `SNK` (no dash). `code.split('-')` gives `['SNK']`, so `number` is `undefined`,
and `number.trim()` throws a TypeError. The `catch` block returns `ok: true`.
**Bug:** Error handling that grants access ("fail open").
**Fix:** Fail closed: deny on any error, and validate the input format before using it.

---

## Scoring notes
- Progress is stored in the `hq_progress` cookie as `ids|checksum`. If a student edits it by hand, the checksum
  breaks and the Challenges page shows a "tampered" warning. (A determined student can rebuild the checksum
  from `js/score.js`. If they do, that's an A08 lesson in itself: client-side checks can always be bypassed!)
- To verify a winner, ask them to explain one of their exploits.
