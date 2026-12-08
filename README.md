# Daleel — insurance coverage checker

**Every coverage decision with its evidence.**

A doctor types a prescription; every line is checked against the patient's
health insurance policy in one click. Each verdict comes back with the exact
policy clause quoted, the arithmetic, and the rule-by-rule trace that produced
it — written to survive an audit or a courtroom, not just a demo.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. No database, no API keys, no internet needed after
install — the whole demo is deterministic and self-contained. The date of service is pinned to 8 December 2026 (`DEMO_AS_OF` in `src/data/policies.ts`), so the sample policies stay in force.

Optional: copy `.env.example` to `.env.local` and set `OPENROUTER_API_KEY` to
enable AI identification of foreign brand names (see below). Without the key
the app runs exactly the same, minus that one assist.

Verify: `npx tsc --noEmit` · `npx eslint .` · `npm run test` (28 engine tests).

## The one design decision that matters

**AI never decides coverage.** Policies are stored as structured, clause-
numbered wording. A deterministic rules engine applies eligibility, benefit,
exclusion, formulary, limit and co-payment provisions in a fixed order. Same
input → same output, every time, with the full trace retained. Free-text
prescription parsing is deterministic fuzzy matching against the catalogue —
lines it cannot match are reported, never guessed.

**Where AI does sit — mirroring the real hospital.** In a real hospital the
"what is this drug?" step belongs to the pharmacist/insurance coder, and the
coverage decision belongs to the payer's (deterministic) adjudication engine.
Daleel keeps both owners in place: when the dictionary cannot match a line
(e.g. an Indian brand like "Dolo 650"), the AI assistant proposes the mapping
*with its reasoning*, the prescriber clicks Confirm — keeping responsibility
exactly where it is today — and only then does the rules engine adjudicate.
The confirmed mapping is recorded in the decision trace as provenance. The AI
runs through OpenRouter (`OPENROUTER_MODEL` picks any model); no key → the
line is simply flagged, as before.

**Product brief & roadmap** (what exists, path to production, client demo
script with exact keystrokes): [docs/PRODUCT_BRIEF.md](docs/PRODUCT_BRIEF.md).

## Demo script (~4 minutes)

1. **Ahmed Al Mansoori** (Gulf Union Emerald Comprehensive) is pre-selected.
   Point at the member card and benefit balances — physiotherapy already 12/12.
2. Click **Load sample prescription**, then **Check coverage**. Seven lines,
   six different verdicts, instantly:
   - Metformin — approved with 10% copay
   - Lipitor — generic substitution required (clause 4.3.2)
   - **Ozempic — approved**: the weight-management exclusion was *considered
     and waived* because he is a registered diabetic (E11.9). Open it and show
     the trace line — this is the money moment.
   - HbA1c — approved in full
   - MRI — prior authorization required
   - Physiotherapy — annual limit exhausted (clause 4.8.1)
   - Multivitamin — excluded (clause 7.4)
3. Open the Lipitor card → **Swap & re-check** → the generic comes back
   approved. A rejection turned into a covered prescription in one click.
   *(With the OpenRouter key set:)* add a line **"Dolo 650"** and re-check —
   the dictionary flags it, the AI identifies it as Indian-brand paracetamol
   with its reasoning, you click **Confirm**, and it comes back adjudicated
   with the identification recorded in the trace. AI reads, the doctor
   confirms, the rules decide.
4. Click **Determination report** → print preview. "This is what you hand an
   auditor — every verdict with the clause quoted and the maths shown."
5. Click **Prior auth request** → the letter to the TPA is already written;
   the doctor only edits the clinical justification.
6. Switch to **Rajesh Nair** and run his sample: Wegovy (same molecule as
   Ozempic) is *excluded* for him under the weight-management exclusion (clause 7.9).
   Ozempic is covered for diabetics through the chronic-register waiver, but Wegovy
   carries the weight-management tag with no such waiver, so it is excluded for diabetics
   too. Same engine, opposite verdict, both fully reasoned.
7. **Fatima Al Hashimi** shows the subtle one: her pharmacy sub-limit has
   AED 120 left. Clexane consumes it (partially covered), so the folic acid on
   the *same prescription* is rejected — the engine consumes limits in
   prescription order, exactly as an insurer would.

## What is real vs. fictional

- Fictional: patients, insurers ("Gulf Union Care", "Falcon Takaful"),
  hospital, prices are plausible Dubai retail rates.
- Modelled on reality: DHA Essential Benefits Plan structure (AED 150k limit,
  copay caps, AED 1,500 pharmacy sub-limit), comprehensive-plan structure,
  WHO ATC drug codes, CPT procedure codes, ICD-10 diagnoses, clause-numbered
  policy wording in market style.

## Where the code lives

| Piece | Path |
|---|---|
| Rules engine (pure, tested) | `src/engine/adjudicate.ts` |
| Free-text parser (no AI) | `src/engine/parse.ts` |
| AI identification endpoint (OpenRouter) | `app/api/identify/route.ts` |
| Policies with clause wording | `src/data/policies.ts` |
| Catalogue (drugs, labs, imaging) | `src/data/catalog.ts` |
| Patients & utilization | `src/data/patients.ts` |
| Screen | `app/page.tsx` + `src/components/` |
| Engine tests | `src/engine/__tests__/` |

## Obvious next steps (not built, on purpose)

- License a real drug database (UAE MoHAP registered list) to replace the demo
  catalogue — the AI assist then only handles the genuine long tail.
- Real policy ingestion: parse an insurer's PDF policy schedule into the
  structured clause format (AI drafts once, a human verifies, the engine runs
  it forever).
- Persistence + audit log storage, multi-user roles, insurer/TPA portal for
  receiving prior-auth requests.
