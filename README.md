# Buenas Migas 🥄

A private, mobile-first PWA for Arturo and Ainhoa to share one baby feeding
diary: foods tried, meals planned, recipes saved and everything actually eaten.
Interface in **Spanish and English**, switchable at any time.

Live at **<https://artporres.github.io/buenasmigas/>**, rebuilt on every push to `main`.

- **Home** — today's meals by type, feeding overview, upcoming meals, quick actions
- **Foods** — catalog of 72 starter foods + your own, introduction status, consumptions, reactions
- **Planner** — weekly calendar, plan vs. actual, copy / move meals
- **Recipes** — your own recipe book, straight into the planner or the shopping list
- **History** — chronological timeline of everything the baby really ate
- **Shopping list** — shared, reachable from Home and the Planner

Both parents sign in with their own account, share one family workspace, and
every change shows up on the other device through Supabase realtime.

---

## 1. Create the Supabase project

1. Go to <https://supabase.com>, create a project, and wait for it to finish provisioning.
2. Open **SQL Editor → New query**, paste the whole of
   `supabase/00_all_in_one.sql` and press **Run**. That one file creates the
   tables, row level security and realtime, the 72-food starter catalog, the
   `ensure_profile` bootstrap function and the `media` storage bucket for photos.
   (The same thing split in two, if you prefer: `supabase/01_schema.sql` then
   `supabase/02_seed_and_rpc.sql`. Re-running any of them is safe.)
   Then run `supabase/03_add_foods.sql`, `supabase/04_sharing.sql`,
   `supabase/05_recipes.sql`, `supabase/06_babies.sql` and
   `supabase/07_food_descriptions.sql` and `supabase/08_lock_media.sql`, in that order. `04` is what turns a one-family
   install into one where each sign-up creates or joins a family of its own,
   and it makes the photo bucket private; without it the app will sit on the
   welcome screen with nothing to do. `05` gives every family six starter
   recipes, in the language of whoever created it, so the recipes page is not
   empty on the first visit; it also hands them to families that already
   exist, and skips any recipe whose name is already taken. `06` lets a family
   have more than one child — up to four — and moves each food's history out
   of the food and onto the child it belongs to; the app reads that table from
   this version on, so run it before deploying, or every food will look as
   though nobody has ever tried it. `07` gives the note under a food's name one
   column per language, as the name already had, and writes the Spanish of the
   starter catalog; a note a family wrote themselves is left exactly as they
   wrote it. Run it before deploying too: the app writes to those columns when
   a food is edited. `08` makes sure the photo bucket is private and that its
   rules ask whose photo it is. Run it once even on a database that looks
   fine: `02` used to create those rules in a loose shape and `04` tightened
   them, so re-running `02` — which this page said was safe — put the loose
   ones back. `02` no longer touches them.
3. In **Authentication → Providers → Email**, make sure email sign-up is enabled.
4. In **Authentication → URL Configuration**, set **Site URL** to the address the
   app is actually served from. That is where the confirmation link in the sign-up
   email sends you, and the default (`http://localhost:3000`) would land on a dead
   page. This project uses:

   | Field | Value |
   |---|---|
   | **Site URL** | `https://artporres.github.io/buenasmigas/` |
   | **Redirect URLs** | `https://artporres.github.io/buenasmigas/**`<br>`http://localhost:5178/**` |

   La app envía su propia dirección de vuelta (`emailRedirectTo`), así que
   lo que de verdad manda es la lista de **Redirect URLs**: si la dirección
   no encaja con ninguna, Supabase vuelve a caer en el Site URL. Al mover la
   app de sitio hay que tocar las dos.

   Keeping localhost in **Redirect URLs** is what lets you develop against the
   same project without breaking the links in the real sign-up emails.

The family takes exactly two accounts: the first creates it, the second joins it,
and every later sign-up is refused. See *Closing the family* below.

## 2. Point the app at it

Copy `.env.example` to `.env` and fill in the two values from
**Project Settings → API**:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```

Only the **publishable** key goes here — newer projects call it that and it
starts with `sb_publishable_`; older ones show a long `eyJ…` **anon public** key
instead, and either works. Never the secret or service-role key: this value is
compiled into the JavaScript bundle, where anyone can read it. Row level security
is what keeps the data private, not the key.

`.env` is gitignored. The deployed build gets the same two values from repository
secrets — see *Build and deploy* below.

## 3. Check the connection

```bash
npm run check
```

It uses the publishable key, exactly like the app: it confirms the project answers,
that all eleven tables exist, that row level security really is blocking
anonymous reads, that `ensure_profile()` is installed and that the `media`
bucket is there. Each line tells you what to fix if it fails.

## 4. Run it

```bash
npm install
npm run dev
```

Open the address Vite prints (default <http://localhost:5178>).

The **first account to sign up creates the family**, the baby profile and the
food catalog. The **second account automatically joins that same family** — no
invitations, no codes. So: Arturo signs up, then Ainhoa signs up, and both see
the same diary.

## 5. Build and deploy

```bash
npm run build     # outputs dist/
npm run preview   # serve the production build locally
```

### GitHub Pages — what this repo does

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the site
and publishes it to <https://artporres.github.io/buenasmigas/>. Two details make
a single-page app work from a repository subpath:

- **Base path.** `vite.config.ts` sets `base` to `/buenasmigas/` in production and
  `/` in development, and everything derives from it: the asset URLs, the
  router's `basename` (`src/App.tsx`), and the PWA manifest's `id`, `start_url`
  and `scope`. An asset referenced from code must go through
  `import.meta.env.BASE_URL` — a bare `/icon.svg` ignores the base and 404s.
- **Deep links.** Pages has no rewrite rules, so a small `spaFallback` plugin
  copies `dist/index.html` to `dist/404.html` after each build. Pages serves that
  for any unknown path, the app boots and the router takes over, which is why
  `/buenasmigas/planner` survives a cold load, a refresh and a bookmark.

The workflow reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from
**repository secrets** (Settings → Secrets and variables → Actions); a guard step
fails the build if the placeholder URL ever reaches `dist/`. To deploy by hand:
Actions → *Deploy to GitHub Pages* → **Run workflow**.

### Anywhere else

`dist/` is a plain static site, so Netlify, Vercel or Cloudflare Pages work too.
Serving it from a domain root means setting `REPO_BASE` in `vite.config.ts` back
to `'/'`; add a rewrite of all paths to `/index.html` so the routes survive a
refresh, and point the Supabase **Site URL** at the new address.

### Installing it on a phone

Served over HTTPS, it is installable: open <https://artporres.github.io/buenasmigas/>
in Safari (iPhone) or Chrome (Android) and use **Add to home screen**. It then
runs as a standalone app, without browser chrome, and everything already cached
keeps working offline.

---

## How a few things work

**Planned vs. actual.** A planned meal keeps its original ingredient list
forever. When you tap *Mark as eaten*, the sheet opens pre-filled with the
planned foods; you confirm or adjust them, add a note or a photo, and the app
stores the result as a second, separate list. Nothing is typed twice, and the
history always shows what was really eaten.

**Food status is yours.** Eating a food for the first time moves it from
*Not introduced* to *Introduced* and records the date. It never becomes
*Well tolerated* on its own — that is always an explicit choice by a parent, as
is *Needs review*.

**Reactions are a record, not a diagnosis.** The reaction form stores symptoms,
a descriptive intensity, notes and an optional photo, with a visible warning that
the app does not diagnose allergies or establish any cause. Nothing is inferred
or classified automatically.

**Who did what.** Every meal, consumption and reaction records the parent who
created it, and the meal card shows it.

**Staying in sync.** A realtime channel on the family's tables refreshes the
other parent's screen as soon as something changes, so duplicate records are
unlikely even when you are both in the app.

## Families, and how they stay apart

A sign-up lands with a profile and no family, and the welcome screen offers two
doors: create one, or join one with a code. That is the whole of it — there are
no roles beyond "whoever created the family", who is the only one who can remove
a member or delete the lot.

**An invitation is a code tied to an email address.** `invite_member()` writes
the address down; `accept_invitation()` refuses unless the person signing in has
that same address, so a code typed wrong, forwarded or guessed opens nothing.
Five refusals in an hour and the door stops answering. The invited person is
shown the family's name and the baby's before they commit, because the last
check against a code sent to the wrong person is a human reading it. Codes last
seven days and work once.

Row level security does the rest: every table is scoped to `my_family_id()`, so
a session belonging to another family has nothing to read. **Photos are the part
that needs more than a policy.** The `media` bucket is private and filed by
family (`{family_id}/{folder}/{uuid}.jpg`), the policies compare that first
folder against the caller's family, and the app reads a photo through a signed
link that expires. The service worker caches the file ignoring the signature, so
renewing a link does not mean downloading the picture again.

### Deleting

Three separate things, kept separate on purpose:

| | What goes | What stays |
|---|---|---|
| **Leave the family** | your access to it | the diary, for whoever stays; what you wrote, unsigned |
| **Delete my account** | your account and access | the diary, unless you were the last one in |
| **Delete the family** | every meal, recipe, photo and member profile | the other members' accounts, with no family |

The first is a database function. The other two run in the `delete-account`
edge function, because removing the row in `auth.users` needs the service key —
which must never reach a phone — and because emptying the family's folder in
storage has to be done explicitly: the cascade takes the rows and would leave
every photo behind, paid for and unreachable. There is no grace period.

Deploy it once, with the Supabase CLI:

```bash
supabase functions deploy delete-account
```

## Data model

`families` → `profiles` (both parents) and `babies`. Everything else hangs off
`family_id`: `foods`, `recipes` + `recipe_ingredients`, `meals` + `meal_items`
(`kind` is `planned` or `actual`), `consumptions`, `reactions`, `shopping_items`.

Row level security is on for every table: a row is only readable and writable by
members of its own family, resolved through the `my_family_id()` helper. The
architecture already supports several babies per family — the UI just uses the
first one for now.

## Design

All of the visual language lives in the `@theme` block of `src/index.css`, and
nothing outside it should name a raw colour. Surfaces layer tonally — warm cream
`background` → white `surface` → `surface-variant` — with sage green as
`primary`, soft terracotta as `secondary`, and matching `*-container` tints for
badges and callouts. Status and food-category colours are tokens too, in
`src/lib/constants.ts`, and every status badge pairs its colour with a word so
colour is never the only signal.

Two tokens need care. `on-surface` and `on-surface-variant` are the only colours
for text; `muted` is 2.4:1 on white, so it is for icons, dots and placeholders
and never for words that have to be read.

Headings use Plus Jakarta Sans (`font-display`), everything else Inter. Both are
self-hosted variable fonts, latin subset only — the interface is Spanish and
English, and Inter's latin-ext file alone is larger than both latin files
together. Nothing is fetched from Google at runtime.

## Stack

React 18 · TypeScript · Vite 6 · Tailwind CSS 4 · React Router · TanStack Query ·
Supabase (auth, Postgres, storage, realtime) · vite-plugin-pwa · lucide-react ·
Plus Jakarta Sans + Inter via Fontsource
