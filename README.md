# 🍿 SnackShack: OWASP Top 10 Hackathon

A deliberately insecure fake online store, **SnackShack**, for high-school students to practice
finding and exploiting the **OWASP Top 10 (2025)** web security risks.

**▶️ Play it here: [apbeers.github.io/owasp-top-10-hackathon](https://apbeers.github.io/owasp-top-10-hackathon/)**

Built for a cyber security hackathon at [The Hockaday School](https://www.hockaday.org). The site's colors
and fonts match the school's website.

- Runs **entirely in the browser**: static files, no server, no backend. Each student's copy is isolated
  in their own browser, so nothing they do affects anyone else.
- The database is real **SQLite compiled to WebAssembly** ([sql.js](https://github.com/sql-js/sql.js), vendored in `lib/`),
  so SQL injection behaves like it would on a real site.
- **No frontend frameworks or libraries.** Plain HTML, CSS and JavaScript. The Poppins and Saira Extra Condensed fonts are self-hosted in `fonts/` (SIL Open Font License), so the site makes no outside requests. (`js/vendor/tinycarousel` is a *fake*
  "third-party library" that is part of the supply-chain challenge.)
- Scores are tracked automatically in a **browser cookie** (`hq_progress`), with a checksum so hand-edited scores show up as "tampered".
- Built-in **Help** section for every challenge: explains the concept, lists terms to search for,
  and gives step-by-step nudges *without* giving away the answer.
- **"How to prevent it" after each solve.** Solving a challenge unlocks a panel on its Help page (linked from the
  "Challenge solved" pop-up) explaining how real developers stop that attack, with a vulnerable vs. safer code example.

## Challenges

| OWASP 2025 category | Challenge | Points |
|---|---|---|
| A01 Broken Access Control | Nosy Neighbor, Back Door Admin | 100, 150 |
| A02 Security Misconfiguration | Robots Know Things | 100 |
| A03 Software Supply Chain Failures | Outdated Parts | 200 |
| A04 Cryptographic Failures | Encoding Is Not Encryption | 150 |
| A05 Injection | Who Needs Passwords?, Search Everything, Pop-up Review | 150, 250, 200 |
| A06 Insecure Design | Free Lunch | 150 |
| A07 Authentication Failures | Weakest Link | 150 |
| A08 Software or Data Integrity Failures | VIP For Free | 200 |
| A09 Security Logging & Alerting Failures | Fake News in the Logs | 200 |
| A10 Mishandling of Exceptional Conditions | Fail Open | 150 |
| **Total** | **13 challenges** | **2150** |

## Hosting on GitHub Pages

The site is deployed by a GitHub Actions pipeline (`.github/workflows/pipeline.yml`) with two stages:

1. **Exploit and scoring tests**: plays through every challenge in a real browser (see [Testing](#testing)).
2. **Deploy to GitHub Pages**: runs only if every test passed, so a change that accidentally breaks or
   "fixes" a challenge never goes live.

One-time setup: in **Settings → Pages**, set **Source** to **GitHub Actions**. After that, every push to `main`
is tested and then deployed to `https://<your-username>.github.io/<repo-name>/`. Each run's page shows a
checklist of every challenge test. Pull requests run the tests but don't deploy.

## Running locally

WebAssembly can't load from `file://` URLs, so serve the folder with a web server:

```bash
npm start                    # serves the site at http://127.0.0.1:8000
# or, without Node:
python3 -m http.server 8000
```

## Testing

```bash
npm install
npx playwright install chromium   # first time only
npm test                          # plays through every challenge
npm run lighthouse                # Lighthouse audit, fails below 100
```

**`npm test`** (`tests/challenges.test.mjs`) drives a real browser through every challenge the way a student
would: typing SQL injection into the login and search forms, posting an XSS review, editing the cookie and the cart, and so on.
It checks that each exploit still works and awards its points, and that normal use *doesn't*. For example, a correct
badge doesn't score "Fail Open", and a normal checkout doesn't score "Free Lunch". It also plays through to a perfect
2150 and checks score tampering detection and reset. If you change the site and accidentally "fix" one of the
intended vulnerabilities, this suite will fail. It runs as the first stage of the GitHub Actions pipeline, and the site only deploys if it passes.

**`npm run lighthouse`** (`tests/lighthouse.mjs`) runs Lighthouse's Performance, Accessibility and Best Practices
audits on the main pages, on both mobile and desktop settings. Every page currently scores 100. Set
`MIN_SCORE=95` to loosen the threshold; full HTML reports are saved to `.lighthouse/`.

## Running the event (1 to 2 hours)

1. **(10 min) Intro:** what OWASP is, why we learn to attack (so we can defend), and the ethics: only attack
   systems you have permission to attack. SnackShack is fair game; real websites are not.
2. **(5 min) Toolkit demo:** open DevTools (F12) and show the Elements, Console, and Application/Storage tabs.
   The Help page has a "Hacker Toolkit" section that covers this.
3. **(60 to 90 min) Hack!** Students work solo or in pairs. Easy starters: *Robots Know Things*, *Nosy Neighbor*,
   *Who Needs Passwords?*
4. **(10 min) Debrief:** for each category, ask a student who solved it to explain *how they'd fix it*.

**Resetting:** the Challenges page has buttons to reset the SnackShack database and the student's score.

**Answer key:** see [`INSTRUCTOR.md`](INSTRUCTOR.md). ⚠️ If the repository is public, students can find that file
too. Consider keeping the answer key in a private copy instead.

## Project layout

```
index.html                 SnackShack single-page app shell
staff-notes.html           "hidden" page listed in robots.txt (A02)
robots.txt
backup/users-2026.csv      leftover data export (A04)
css/style.css
js/score.js                challenge list + cookie scoring (harness)
js/hq.js                   scoreboard + help pages (harness)
js/db.js                   SQLite WASM setup + seed data
js/app.js                  SnackShack pages (the vulnerable code)
js/vendor/tinycarousel/    fake outdated third-party library (A03)
lib/                       sql.js (SQLite WebAssembly), MIT license
fonts/                     self-hosted Poppins + Saira Extra Condensed (OFL)
tests/challenges.test.mjs  end-to-end exploit tests (npm test)
tests/lighthouse.mjs       Lighthouse audit (npm run lighthouse)
tests/server.mjs           local server that behaves like GitHub Pages
```
