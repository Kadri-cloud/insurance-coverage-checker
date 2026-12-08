# Daleel · دليل — Product Brief & Roadmap

**Every coverage decision with its evidence.**

One line for a client: when a doctor prescribes, Daleel checks every item
against the patient's insurance policy in one click and returns a verdict the
hospital can defend — the exact policy clause quoted, the arithmetic shown,
and the rule trail recorded. What takes an insurance desk 20–40 minutes of
phone calls and portal lookups happens in under a second, at the bedside.

---

## 1. The design decision everything rests on

**AI never decides coverage.** Policies live as structured, clause-numbered
data. A deterministic rules engine applies eligibility, benefits, exclusions,
formulary rules, limits and co-payments in a fixed order. Identical input
always produces identical output, and every verdict cites the clause it came
from. That is what makes a decision auditable — by an insurer, a regulator,
or a court.

AI sits exactly where a human expert sits today. In a real hospital, "what is
this drug?" is the pharmacist/coder's job and the coverage decision is the
payer's (already deterministic) engine. Daleel mirrors that: when the
formulary dictionary can't match a line (a foreign brand like "Dolo 650"),
AI proposes the identification *with its reasoning*, the prescriber clicks
Confirm — keeping responsibility where it is today — and only then does the
rules engine decide. The confirmed mapping is recorded in the audit trail.

## 2. What exists today (v0.1 — demo)

- **Patient context** — member card, live benefit balances (annual limit,
  sub-limits, session counts), chronic disease register.
- **Prescription composer** — free text exactly as doctors write it
  (dosage/frequency noise stripped, typos tolerated, synonyms and UAE brand
  names understood) plus autocomplete quick-add. Lines that can't be matched
  are flagged, never guessed.
- **Deterministic adjudication** — eight verdicts: approved, approved with
  copay, partially covered, prior auth required, substitute generic, limit
  exhausted, excluded, not covered. Each with the quoted clause, the maths,
  and the step-by-step rule trace. Limits are consumed in prescription order,
  exactly as a payer would.
- **Diagnosis-aware exclusions** — the same molecule approves for a
  registered diabetic and rejects for weight loss, each with reasons.
- **One-click recovery** — swap a rejected brand to its covered generic and
  re-adjudicate instantly.
- **Documents** — printable Coverage Determination Report (audit-ready) and
  a pre-filled Prior Authorization request letter to the TPA.
- **AI identification (optional)** — OpenRouter-backed, model configurable,
  human-confirmed, fully removable. Without a key the app runs 100% offline.
- **Engineering floor** — pure TypeScript engine with 26 tests, no database,
  no external dependencies at runtime. The demo cannot fail on stage.

**What today's build is not:** the catalogue is ~25 demo items, the two
insurers and all patients are fictional, nothing persists between refreshes,
and there is no login. That is deliberate — it is a demo.

## 3. Path to production

Guiding rule: **smallest correct system at every step.** No microservices, no
event buses, no ML pipelines. A boring, reliable web app with one database.

### Phase 1 — Pilot-ready for one hospital (~4–6 weeks)

The goal: a real insurance desk uses it daily, in shadow mode.

1. **Real formulary** — import the UAE registered-drug list and the
   hospital's own price list to replace the demo catalogue. The AI assist
   then only handles the genuine long tail.
2. **Policy ingestion tooling** — the biggest real cost. An internal screen
   where an insurer's PDF policy schedule is drafted into the structured
   clause format by AI, verified clause-by-clause by a human, then versioned
   and locked. Start with the hospital's top 3 payers — that typically covers
   most patient volume.
3. **Persistence** — PostgreSQL for patients, policies (versioned),
   determinations. Determinations are **append-only**: a check is never
   edited, a re-check is a new record. This is the audit log made real.
4. **Login and roles** — doctor, insurance desk, admin. Nothing fancier.
5. **Shadow-mode pilot** — Daleel runs alongside the existing process; staff
   compare its verdicts to the insurer's actual responses. Every agreement
   builds trust; every disagreement improves a policy file. Measure two
   numbers: minutes saved per patient and denials avoided. Those two numbers
   are the case study that sells hospital #2.

### Phase 2 — Hospital operations (~the following 4–8 weeks)

1. **Real utilization** — balances decrement when a claim is confirmed, not
   at check time; reconciliation against insurer statements.
2. **Prior-auth workflow** — send the generated request by email from inside
   the app, track its status, attach the authorization code to the
   determination.
3. **Eligibility feed** — member active/inactive status via TPA file upload
   first; API only where a payer offers one.
4. **ROI dashboard** — time saved, approval rates, denials avoided, per
   payer. This screen renews the contract.

### Phase 3 — Scale (after pilots prove demand)

1. **HIS/EMR integration (HL7/FHIR)** — prescriptions flow in automatically
   instead of being typed. This is the moment Daleel disappears into the
   doctor's normal workflow.
2. **DHA e-claims alignment** — map to eClaimLink activity codes so the
   pre-check and the eventual claim speak the same language.
3. **Multi-hospital tenancy, Arabic UI, in-UAE hosting hardening.**

## 4. What we will deliberately not build

- An LLM that decides coverage — under any client pressure. It breaks the
  product's core promise.
- Scraping of insurer portals — brittle and contract-poisoning.
- Our own drug database — license one; that is a data product, not ours.
- Speculative insurer APIs before a paying pilot asks for them.

## 5. Honest risks to manage

- **Liability wording** — contracts must state Daleel is decision *support*;
  the hospital confirms with the payer where stakes are high. The audit trail
  is what makes even that conversation short.
- **Policy data quality** — a wrongly-ingested clause produces confidently
  wrong verdicts. Hence human verification and versioning in Phase 1, and
  shadow mode before anyone relies on it.
- **Data protection** — patient data means UAE health-data rules (in-country
  hosting, DHA requirements). Applies from Phase 1 persistence onwards.

---

## 6. Screen-recording script (exact keystrokes)

Record at ~3 minutes. Every line below is copy-paste safe — it parses.

**Scene 1 — the full spectrum (Ahmed Al Mansoori).**
Point at his benefit balances: physiotherapy already 12/12. Click **Load
sample prescription**, then **Check coverage**. Say: "Seven items, six
different outcomes, instantly — and every one carries its proof." Expand
**Ozempic**: the exclusion was considered and waived because he is a
registered diabetic (E11.9). Expand **Physiotherapy**: clause 4.8.1, 12 of 12
used. Expand **Multivitamin**: excluded under clause 7.4, with the clause
quoted in full.

**Scene 2 — rejection to recovery.** Open **Lipitor 20mg** → click
**Swap & re-check** → the generic comes back approved with copay. One click
turned a rejection into a covered prescription.

**Scene 3 — the AI moment (needs OPENROUTER_API_KEY).** Add a line, type:

    Dolo 650

Check coverage. The dictionary flags it, then the AI identifies it as
Indian-brand paracetamol with its reasoning. Click **Confirm & re-check** —
it returns adjudicated, and the trace's first line records: identified by AI,
confirmed by the prescriber. Say: "AI reads, the doctor confirms, the rules
decide."

**Scene 4 — same molecule, opposite verdicts (Rajesh Nair).** Load his
sample: **Wegovy is excluded** — no diabetes on his register — while Ahmed's
Ozempic was approved. Same engine, opposite verdicts, both fully reasoned.

**Scene 5 — the subtle one (Fatima Al Hashimi).** Point at her pharmacy
sub-limit: AED 120 left of 1,500. Load her sample: Clexane consumes the
balance (partially covered — insurer pays exactly AED 120), so the folic acid
on the *same prescription* is rejected. Limits are consumed in prescription
order, exactly as the insurer would.

**Scene 6 — the paperwork.** Click **Determination report** — scroll it
slowly: clause quotes, arithmetic, signature lines. Then **Prior auth
request** — the letter to the TPA is already written; only the clinical
justification is the doctor's to edit. Print preview either one.

**Freestyle lines that also parse** (to show it is not canned):

    Augmentin 625mg bd x 7 days
    Vitamin D level
    Panadol
    full blood count
    Atorvastatn 20mg

The last two show synonym handling (FBC → CBC) and typo tolerance. And the
vitamin D pair makes a lovely aside: the vitamin D *test* is covered
diagnostics; a vitamin *supplement* is excluded — the engine knows the
difference and cites a different clause for each.
