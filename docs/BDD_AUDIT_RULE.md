# The BDD-only audit rule (`bdd-plain-spec`) — Phase 0 status

Family rule (Achal, 2026-12-20): `api`, `ui`, `sap`, `sas` and `ui-api` have **only
playwright-bdd tests**. `referenced-automation-utils` is exempt — it is a pure utility repo
imported by the others — and hosts the enforcement, so the check exists once, in the shared
framework audit, instead of once per repo.

## Implemented (Phase 0, branch `muse/bdd-only`)

- `src/governance/frameworkAudit.ts`: `bddOnlyFindings()` + the exported `BDD_ONLY_PACKAGES`
  list (the five `@automation/referenced-automation-*` package names, utils excluded).
- A repo counts as BDD-only when its `package.json` name is in that list, unless its
  `.framework-audit.json` sets `bddOnly` explicitly (`true` forces the rule on for any repo,
  `false` records an opt-out decision).
- The rule walks `tests/**` for `*.spec.ts`, excludes `tests/support/**` (support code is not
  a test), and reports one **high** finding (`bdd-plain-spec`) per repo with the count and the
  first five files as evidence. `.features-gen/` is generated BDD output outside `tests/`
  and is never counted.
- Tests: `tests/frameworkAudit.spec.ts`, describe block "bdd-only rule" — a plain spec in a
  BDD-only package is flagged (support excluded, generated-folder specs counted), utils is
  exempt, a features-only BDD repo is clean, and the `bddOnly` config override works both ways.
- Documented in `docs/governance/AUDIT.md` and in the `automation-framework-audit` CLI usage text.

## Transition behaviour — read this before wondering why the audit is red

All five BDD-only repos still contain plain specs today (167 files at the Phase 0 baseline;
each repo's `docs/BDD_CONVERSION.md` is the inventory). The rule therefore reports a high
finding in each of them until that repo's conversion phase finishes. That is intentional:
the finding is the conversion's progress meter (its count should only go down).

A repo that needs the audit green for other work during its transition can accept the finding
in its `.framework-audit.json` with a reason and an **expiry** (the existing ignore
mechanism lists it in every report, so it stays visible):

```json
{
  "ignore": [
    { "rule": "bdd-plain-spec", "reason": "BDD-only conversion in progress; inventory in docs/BDD_CONVERSION.md", "owner": "achal", "expires": "2027-06-30" }
  ]
}
```

Phase 0 does **not** add that acceptance to any repo: whether to run red or accept-with-expiry
during the transition is a decision for the conversion phases, per repo.

## Not done / open

- The audit CLI's `--fail-on` is manual (default never fails), so this rule does not block any
  pipeline by itself. Wiring `AUDIT` CI jobs to `--fail-on high` is a Phase 4 decision.
- `tests/auth.setup.ts` (ui-api) needs no exclusion in code: it is not a `*.spec.ts` file.
  If a setup file is ever named `*.spec.ts`, it would be flagged — correctly, by this rule's
  letter; rename it rather than weakening the rule.
