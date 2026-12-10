# ವ್ಯಾಪಾರ ಪರವಾನಗಿ ವ್ಯವಸ್ಥೆ · Trade Licence Workflow - Mangaluru City Corporation

**Live demo:** https://mcc-trade-licence.vercel.app · logins below

A bilingual (Kannada ⇄ English) workflow application for **trade licence processing at Mangaluru City Corporation (MCC)**, built for the field and extension-level officers who actually move these files - Health Inspectors at ward offices and the Health Officer who signs the final order.

Built by Krithi, from Mangalore — the businesses, wards and language in the demo data are the ones you see on K.S. Rao Road every day.

---

## 1 · The problem, and who it affects

Every shop in Mangaluru - from the fish stalls at Bokkapatna harbour to Shetty Lunch Homes on K.S. Rao Road - needs a trade licence under the **Karnataka Municipal Corporations Act, 1976**. It is a **SAKALA-guaranteed service**: citizens are legally promised a decision in a fixed time.

On the ground, the file moves through **four very different hands**:

1. **Documents** are checked at the ward office (property tax receipt, owner NOC, FSSAI for food trades…)
2. A **Health Inspector physically visits** the premises and files an inspection report
3. The **fee** is assessed from the schedule of rates (trade type × zone × floor area)
4. The **Health Officer** reads the file and approves, rejects or returns it

Today this runs on paper files, spreadsheets and the state portal, which is built for citizens to *apply* - not for officers to *process*. Inspectors juggle dozens of files with no view of which one is slipping past its SAKALA deadline; reports are written by hand; fee calculations are done from a photocopied rate card; and nobody can answer "where is this application stuck?" without opening the file. The people it affects are both the **officers** (stress, delays, no cover for their decisions) and the **citizens** (the shop that opens late because a file sat on a desk).

## 2 · What the application does

A single worker opens the app and immediately sees **what needs attention first** - overdue SAKALA deadlines first, then files returned for rework, then plain age.

Each application moves through a visible 4-step workflow:

| Step | Kannada | Who | What happens |
|---|---|---|---|
| 1 | ದಾಖಲೆ ಪರಿಶೀಲನೆ · Document verification | Inspector | Tick off the document checklist, flag gaps, then **send for inspection** or **return to applicant** |
| 2 | ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ · Field inspection | Inspector | Site-visit checklist (hygiene, waste disposal, water, fire safety…), notes, **AI-drafted report** |
| 3 | ಶುಲ್ಕ ನಿಗದಿ · Fee assessment | Inspector | Fee computed from the rate card (base × zone × area), editable, payment recorded |
| 4 | ಅಂತಿಮ ನಿರ್ಧಾರ · Final decision | Officer | Full case summary + risk flags → **Approve / Reject / Return**, order note drafted |

Every action — including *that an AI draft was used* - is appended to an **audit timeline** on the application. The officer **always makes the final call**; AI output is only ever a draft to accept, edit or ignore.

### Who does what - the two workers

The two logins see the same dashboard, but their day looks different:

**ಆರೋಗ್ಯ ನಿರೀಕ್ಷಕ · Health Inspector** (ward office — steps 1–3)

1. Opens the dashboard: the **attention-first queue** is their morning list - overdue SAKALA files on top, files returned for rework next
2. Opens the top file → **step 1 · documents**: ticks the checklist against what's in the file; the AI panel flags gaps (missing FSSAI, a bar without registration…) and drafts the verification note. Either *send for inspection* or *return to applicant* with one click
3. Steps 2 · **field inspection**: walks to the shop with the checklist on the phone - hygiene, water, waste, fire safety - ticks what's on the ground, types one rough line of notes; the **AI writes the formal report** on the spot. Accept, tweak, submit
4. Step 3 · **fee**: the rate-card breakdown (trade × zone × area) is computed and shown; adjust if needed, record the payment, send the file up
5. Done - the file is now the **Health Officer's** to decide. The Inspector never makes the final call.

**ಆರೋಗ್ಯಾಧಿಕಾರಿ · Health Officer** (MCC central office — step 4)

1. Opens the dashboard: for them the queue that matters is **"Awaiting decision"** - every file arriving there already has documents verified, inspection done and fee paid
2. Opens a file → **step 4 · decision**: the AI hands them a 4-line **case summary** (who, when, what was checked, what was paid) and lists every unresolved flag from earlier steps - nothing is hidden, nothing needs re-reading
3. Reads the summary, picks **Approve / Reject / Return**; the AI has drafted the order note for the chosen action
4. Edits or accepts the order, records the decision → the licence number is issued (or the file returns to the applicant with reasons), and the full trail is stamped with their name and time

In short: the Inspector's world is *the queue and the checklist*; the Officer's world is *the summary and the signature*. The app gives each exactly that - and neither role can skip what the other did, because every step is logged.

```mermaid
stateDiagram-v2
    [*] --> NEW: ಅರ್ಜಿ ಸಲ್ಲಿಸಿದ್ದಾರೆ
    NEW --> DOCS_VERIFIED: ದಾಖಲೆ ಪರಿಶೀಲನೆ (step 1)
    NEW --> RETURNED: ದಾಖಲೆ ಕೊರತೆ — ಹಿಂತಿರುಗಿಸಿ
    DOCS_VERIFIED --> INSPECTION_DONE: ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ (step 2)
    INSPECTION_DONE --> AWAITING_APPROVAL: ಶುಲ್ಕ ಪಾವತಿ (step 3)
    AWAITING_APPROVAL --> APPROVED: ಅನುಮೋದನೆ (step 4)
    AWAITING_APPROVAL --> REJECTED: ತಿರಸ್ಕರಿಸಿ (step 4)
    AWAITING_APPROVAL --> RETURNED: ಸ್ಪಷ್ಟನೆ ಕೇಳಿ (step 4)
    RETURNED --> NEW: ಅರ್ಜಿದಾರ ಪರಿಹರಿಸಿ ಪುನಃ ಸಲ್ಲಿಸಿದ್ದಾರೆ
    APPROVED --> [*]: ಪರವಾನಗಿ ಸಂಖ್ಯೆ ನೀಡಲಾಗಿದೆ
    REJECTED --> [*]
```

![Dashboard - pending applications with SAKALA deadlines and the attention-first queue](docs/screenshots/dashboard.jpg)

![Application detail - document checklist with AI-suggested verification note, in Kannada](docs/screenshots/application-ai.jpg)

### Logging in

Two role-based accounts ship with the app - **credentials are shared in the submission email** (kept out of this public repository deliberately):

| User | Role |
|---|---|
| Health Inspector | ಆರೋಗ್ಯ ನಿರೀಕ್ಷಕ - handles steps 1–3 (documents, inspection, fee) at the ward office |
| Health Officer | ಆರೋಗ್ಯಾಧಿಕಾರಿ - signs the final decision (step 4) |

## 3 · Where AI helps, and why

The AI is a **deterministic rules engine** (`src/lib/ai.ts`) shaped exactly like an LLM call - same inputs, same structured outputs (flags + draft text + confidence). It needs **no API key**, so the demo works anywhere; swapping in a real model is a single function body away. In every place below, the AI **assists, never decides**.

| Step | AI assist | Why it genuinely helps |
|---|---|---|
| 1 · Documents | Flags missing/mismatched documents (e.g. *FSSAI missing for a bar & restaurant*, harbour-area drainage check) and drafts the verification note | Inspectors check the same 6-item list a hundred times a week; the machine catches the one thing human eyes skip |
| 2 · Inspection | Turns tick-boxes + short field notes into a **formal inspection report in official Kannada**, live as you work | Inspectors are walking shops in the sun; writing formal reports afterwards is the part that gets skipped or sloppily done. Drafting it live removes that burden |
| 3 · Fee | Computes the fee from the schedule of rates with a visible breakdown, and warns when fee collection shouldn't proceed (e.g. FSSAI still missing) | Kills arithmetic errors and "under-charging" disputes; the worker can still override the amount |
| 4 · Decision | Assembles the **whole case file into a 4-line summary**, surfaces unresolved flags from earlier steps, and drafts the order note for each decision type | The officer reads 30 files a day; the summary is the cover sheet that makes each decision defensible |

Design rule enforced in the UI: every AI panel says **"AI ಸಲಹೆ ನೆರವಾಗಿದೆ ಮಾತ್ರ — ಅಂತಿಮ ನಿರ್ಧಾರ ನಿಮ್ಮದು"** (*AI only assists - the final call is always yours*), and using a draft is recorded in the history (`AI ಸಹಾಯದೊಂದಿಗೆ` tag) for accountability.

## 4 · Measuring impact

The application data model is already the measurement instrument:

- **SAKALA compliance rate** - % of applications decided within the 10-day window (the app tracks this per application today)
- **Median days to decision** - step-to-step timestamps are already in the event log, so the bottleneck step can be found, not guessed
- **Return rate & reasons** - structured event data shows *why* files bounce, which is where process fixes (not worker effort) usually belong
- **AI suggestion acceptance rate** - the `ai_assisted` flag in the event log measures whether AI drafts are actually useful, per step

Why I believe it will work: the intervention is deliberately **narrow** - it doesn't digitize the whole corporation; it digitizes the daily queue of one ward office. Field workers keep their own checklist-and-tick mental model, get the paperwork written for them, and every decision is time-stamped. The measurable win comes mostly from *visibility* (nothing sits unseen past its deadline) rather than from speed of any single click.

## 5 · Main technical decisions

| Decision | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript + Server Actions** | One deployable; server components keep DB logic off the client; forms post directly to server actions - no API layer to maintain for a CRUD-workflow app |
| Database | **PostgreSQL via Drizzle ORM — Neon's free tier** | A real cloud database at zero cost, no card; the connection string is one env var (`DATABASE_URL`). Tables are created and demo data seeded automatically on first boot. Drizzle keeps queries type-safe and dialect-neutral - the storage engine was swapped twice during development without touching a single query |
| AI | **Deterministic rules engine with an LLM-shaped interface** (`aiDocCheck`, `aiInspectionDraft`, `aiFeeAdvice`, `aiCaseSummary`) | Reliable demo everywhere, no key leakage, no per-token cost; the function signatures are the integration contract for a real model |
| i18n | Hand-rolled typed dictionary (≈90 strings), language in a cookie | 90 strings don't justify an i18n framework; a typed dictionary makes missing translations a compile error - important when Kannada is involved |
| Auth | HMAC-signed session cookie + hashed demo passwords | Right size for the assignment; the pattern (sign → verify → load user) maps 1:1 to real SSO later |
| Styling | Tailwind CSS 4, Noto Sans Kannada | Mobile-friendly single-column flow for phone-first field use |

**Code layout**

```
src/
  db/         schema.ts · index.ts (pg pool + DDL/seed) · seed.ts (Mangalore demo data)
  lib/        flow.ts (state machine, SAKALA SLA) · fees.ts (rate card) · ai.ts (assistance engine)
              domain.ts (trades/wards/docs, bilingual) · i18n.ts · session.ts · format.ts
  app/        login/ · (console)/ dashboard, applications/[id], new · actions.ts (all server actions)
  components/ ui.tsx (chips, tracker, timeline) · AiNote.tsx · InspectionForm.tsx · DecisionForm.tsx
```

## 6 · Run it locally

```bash
git clone <repo-url>
cd mcc-trade-licence
npm install
```

- Create a free database at **neon.tech** (sign in with GitHub → new project → copy the **Connection string**), then:
  ```bash
  cp .env.example .env    # and paste the string as DATABASE_URL=...
  npm run dev             # → http://localhost:3000
  ```
- **No cloud account?** Run a bundled local Postgres instead:
  ```bash
  npm run pg              # embedded local Postgres on :5433 (first run downloads ~40 MB)
  # in .env: DATABASE_URL=postgresql://mcc:mcc@127.0.0.1:5433/mcc
  npm run dev
  ```
- Log in with the account from the submission email (two roles: Health Inspector and Health Officer)
- On first boot the app creates its tables in your Neon database and seeds the Mangalore demo data — the dashboard is immediately populated
- Any Postgres works (local server, Supabase, Railway…) - only `DATABASE_URL` changes

Production build: `npm run build && npm start`.

**Deploying (Vercel + Neon):**

1. Push the repo to GitHub. In **Vercel** (Neon is already connected to the account), click **New Project → Import** the repo - the Neon integration auto-provides `DATABASE_URL`; no manual env setup needed.
2. Deploy. On first boot the app creates its tables in Neon and seeds the Mangalore demo data; from then on data persists across restarts and redeploys.
3. Free-tier note: serverless functions have brief cold starts; the first visit after a pause takes a few seconds.

*(Alternative: `render.com` — a `render.yaml` blueprint ships with the repo; add `DATABASE_URL` in the service's Environment tab.)*

Run with `node` ≥ 18 (tested on Node 20).

## 7 · Try this flow to see everything

1. Log in as the **Health Inspector**, dashboard shows overdue files first (e.g. *Shetty Lunch Home*, Hampankatta — 12 days old)
2. Open **Hilal Fish Merchants** (step 1) → AI flags the missing FSSAI → accept its draft note → *Documents verified*
3. On the next file, tick the inspection boxes and type one line of field notes → watch the **live AI-drafted report in Kannada** → use it → submit
4. Record the fee (AI shows the rate-card breakdown) → send for decision
5. Switch to the **Health Officer** → open the awaiting file → read the AI case summary → **Approve** — the licence number `MCC/TL/2026/…` is issued and the whole trail is in the history

---

*Demo data only. Names, businesses and fees are illustrative, loosely modelled on real MCC practices; not an official MCC product.*
