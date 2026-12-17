# Brightwell crew poll: how everyone picked today

## Why

It's fun to see how your choice compares with everyone else's. After the daily
pick, the reveal screen shows what share of today's players chose each of the
four planets. These are fun statistics, not records: approximate numbers are fine.

## Goals

- A **Brightwell Crew Poll** panel on the daily reveal screen, under the share /
  endless buttons and above the planet tabs:

  ```
  ┌ BRIGHTWELL CREW POLL ────────────┐
  │ I   ████████░░░░  41%  ★ you     │
  │ II  ██░░░░░░░░░░  12%            │
  │ III ██████░░░░░░  30%            │
  │ IV  ███░░░░░░░░░  17%            │
  │ 1,204 colonists today            │
  └──────────────────────────────────┘
  ```

- Each player's daily pick is counted once. The count is sent at the moment the
  pick is first saved (`commitPick`, daily mode, first time), so reloads,
  second tabs and returning later the same day don't count again.
- The panel shows on every visit to today's reveal screen, including returning
  later in the day, with fresh numbers each time.
- States:
  - loading: `Receiving transmission…`
  - loaded: bars, percentages, ★ on your pick, total colonists
  - failed: `Connection to Brightwell Interstellar lost.` (offline, quota used up,
    Firebase down, bad response: all the same message)
- Strictly the free Firebase plan (Spark, no billing account). When a quota runs out,
  Firebase refuses the request until the daily reset, and the panel shows the
  failed state. Nothing can ever be charged.

## Non-goals

- No poll in endless mode (no panel, nothing sent).
- No percentages in the share text or share card (it would spoil the day for
  friends who haven't played).
- No history of past days' polls, no per-region or survival breakdowns.
- No accounts and no anti-cheat beyond the security rules below.

## Anti-goals

- The poll must never affect the game: a slow, failing or missing poll can't
  delay, block or break the pick, diary, reveal, share, stats or offline play.
- No spoilers: the numbers never appear before the pick or during the diary, so
  they can't sway the choice.
- No new build step, no heavy SDK; the site stays plain static files.
- No retry loops or polling that could burn through the free quota.

## Constraints (found in the code)

- The daily round's `seedKey` (`YYYY-MM-DD`, local date) already identifies the
  four planets, the same for everyone who sees them across time zones, so it is the
  poll's document id.
- `commitPick` in `js/game.js` records a daily pick exactly once (and adopts a
  pick made in another tab). The poll's "+1" hooks there, or right after it in
  `js/ui/app.js`. `game.js` stays free of network code (it's DOM- and
  fetch-free so it can be tested).
- `sw.js` ignores cross-origin requests, so Firestore calls pass straight to
  the network and are never cached. No service worker change.
- Free-plan Firestore limits: 20,000 writes and 50,000 reads a day, resetting at
  midnight Pacific time. One pick = 1 write; one reveal-screen view = 1 read.
  That's roughly 20,000 players a day before the failed message appears.

## Approaches

- **Firestore over its REST API with plain `fetch` (chosen, my call).** One
  document per day; a pick is one `commit` call with a server-side `increment`
  on one field, so simultaneous picks never lose counts. No SDK, so nothing to
  load or cache. Quotas are daily, which matches a daily game: a bad day (spam,
  a viral spike) only breaks that day's poll.
- Realtime Database over REST: also supports server-side increments and needs no
  SDK, but its free limits are monthly (10 GB download a month). A spike could
  break the poll for the rest of the month. Dropped.
- Firebase JS SDK from a CDN: the officially supported route, but it adds
  roughly 100 KB+ of code to a small static game, plus CDN and offline
  problems. Dropped: REST does everything needed here.

## Design

### Data

Collection `polls`, one document per day, id = `seedKey`:

```
polls/2026-12-17 = { p0: 491, p1: 144, p2: 362, p3: 207 }
```

`pN` = number of players who picked planet slot N (0–3). Missing document or
missing field = 0.

### Network (new module `js/poll.js`)

- `sendPick(day, slot)`: POST to
  `https://firestore.googleapis.com/v1/projects/<projectId>/databases/<databaseId>/documents:commit?key=<apiKey>`
  with one write that is a transform-only write on `polls/<day>`: `increment` `p<slot>` by 1
  (this creates the document if it doesn't exist). Fire-and-forget: no retry, errors
  swallowed (logged with `console.warn`).
- `fetchPoll(day)`: GET the document; returns `{ counts: [n0, n1, n2, n3] }`.
  404 = all zeros. Any other failure (network error, 429 `RESOURCE_EXHAUSTED`,
  5xx, unparseable body, timeout) rejects. Timeout: about 8 seconds, using
  `AbortController`.
- Firestore returns integers as strings (`{ integerValue: "12" }`): parse
  them, treating anything that isn't a whole number of 0 or more as 0.
- `fetch` is passed in (defaulting to `globalThis.fetch`) so tests can stub it.
- Project id, database id and API key live in a small `js/poll-config.js`. The
  database id is `pocket-planets-colonists-choice` (a named database, not
  `(default)`). The Firebase web API
  key is meant to be public; the security rules are what protect the data.
- **Disabled on localhost / 127.0.0.1 / dev.html** (the existing `isLocal`):
  nothing is sent. The panel shows made-up numbers so the layout can be
  checked locally. A `?debugPoll=fail` / `?debugPoll=loading` local parameter
  forces the other states (matching the existing `debug…` params).

### Pure helpers (also in `js/poll.js`, unit-tested)

- `percentages(counts)`: whole-number percentages that add up to exactly 100,
  using the largest-remainder method. All zeros gives `[0,0,0,0]`.
- `parsePollDoc(json)`: the Firestore document JSON to `[n0..n3]`, defensively.

### Flow

1. Daily pick: `commitPick` records the pick. If it was a *new* pick (not
   adopted from another tab or already made), the UI calls `sendPick(seedKey, slot)`.
   The diary starts immediately; nothing waits on the network.
2. Reveal screen (daily): the panel is added in `loading` state and
   `fetchPoll(seedKey)` starts. When it resolves, the panel fills in; on failure
   it shows the lost-connection line. If the player has already left that screen
   (the panel is no longer on the page), the result is ignored.
3. Your own pick: if the fetched counts are all zero (your write hasn't
   landed, or it failed), add 1 to your slot so you see yourself, not
   "0 colonists". Otherwise show the counts as fetched. My call: simple, and
   close enough for fun statistics.
4. One fetch per reveal render. No refreshing while the screen is open.

### Panel (UI, `js/ui/app.js` + `css/style.css`)

- Lives in `renderReveal`, daily mode only, inserted right after the `after`
  actions block.
- Existing pixel-panel styling; bars in the gold/teal palette; your row marked
  `★ you`. Total line: `1 colonist today` / `1,204 colonists today`
  (`toLocaleString`).
- Bars are plain elements with width set as a percentage; `role="img"` or a visually
  hidden text summary so screen readers hear e.g. "Planet I, 41 percent, your
  pick".
- No sound, and no typewriter effect (my call: keep it calm under the verdict).
- Must fit the 412 × 915 phone baseline without sideways scrolling.

### Security rules (`firestore.rules`, committed in the repo)

- `polls/{day}`: `day` must match `^\d{4}-\d{2}-\d{2}$`.
- read: allowed.
- create: the document has only the keys from `p0`–`p3`, exactly one of them, equal to 1.
- update: exactly one of `p0`–`p3` changed (`diff().affectedKeys()`), it went up
  by exactly 1 (or went from missing to 1), and no other keys exist.
- delete: denied. Every other path: denied.

These stop vandalism (wiping or rewriting counts) but not someone sending lots of
+1s. The worst case is that day's quota running out, which only shows the failed
message. Accepted.

### Setup (done by the user, documented in `docs/DEVELOPMENT.md`)

Already done (2026-12-17): project "Pocket Planets" with **no billing account
linked**, and a Firestore database named `pocket-planets-colonists-choice`. It
currently has the locked default rules (`allow read, write: if false`).

**No billing account is what keeps this free.** Without one, Google can't charge
anything; over-quota requests are refused and the panel shows the failed state.
Never link a billing account to this project.

Free quota caveat: Google's docs say a named (non-`(default)`) database may not
get the free daily quota. With no billing, the worst case is that every poll
request is refused, which is still safe. The first test pick after deploying shows
which it is. If requests are refused from the start, create a `(default)`
database from the Firebase console (console.firebase.google.com → Build →
Firestore Database → Create database, production mode), apply the same rules
there, and change the database id in `js/poll-config.js`.

Remaining steps:

1. **Publish the rules.** In Google Cloud console → Firestore → the database →
   **Security**: the active rule set is shown read-only. Click **Clone rule set**,
   replace its text with the contents of `firestore.rules` from the repo, and
   publish it so it becomes the **Active** set. (In the Firebase console the same
   thing is Firestore Database → **Rules** tab → paste → Publish.) Repeat only if
   `firestore.rules` changes.
2. **Get the API key.** Firebase console → Project settings → General → Your apps
   → add a Web app (no hosting). Copy `apiKey` and `projectId` into
   `js/poll-config.js`. This key is meant to be public.
3. Optional: in Google Cloud console → APIs & Services → Credentials, restrict
   that API key to the GitHub Pages site (`https://assassinsgreed.github.io/*`)
   and to the Cloud Firestore API.

### Tests (existing `tests/` harness)

- `percentages`: sums to 100, ties, all zeros, a single nonzero.
- `parsePollDoc`: normal, missing fields, junk values, wrong shape.
- `fetchPoll` with a stub `fetch`: 200, 404 → zeros, 429 → rejects, network
  error → rejects, timeout → rejects.
- `sendPick` with a stub `fetch`: correct URL and body for slot N; a rejected
  `fetch` doesn't throw.
- UI: daily reveal shows the panel in each state (via the stubbed poll); endless
  reveal has no panel; a repeat `commitPick` doesn't send a second pick.
- Rules are not tested automatically (that needs the Firebase emulator); check
  them once by hand in the console's Rules Playground.

## Left to the builder

- Exact markup and CSS for the panel, and whether the poll's network code is
  injected into app.js or imported directly (whichever keeps tests simplest).
- Exact rules syntax.
- Where the "new pick?" signal comes from (e.g. `commitPick` returning a flag,
  or comparing `round.picked` before and after).
