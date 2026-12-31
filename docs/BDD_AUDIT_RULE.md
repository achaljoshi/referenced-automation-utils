# The BDD-only audit rule (`bdd-plain-spec`)

Family rule (Achal, 2026-12-20; scope corrected 2026-12-29): the **consumer** repos
`api`, `ui` and `ui-api` have **only playwright-bdd tests**. The **utility** repos
`utils`, `sap` and `sas` are exempt — they hold each system's functions plus plain unit
tests for them, and BDD features live only in the consumer repos (SAP/SAS behaviour
scenarios live in `ui-api`). `referenced-automation-utils` hosts the enforcement, so
the check exists once, in the shared framework audit, instead of once per repo.

## How the scope is decided

- `src/governance/frameworkAudit.ts`: `bddOnlyFindings()` + the exported
  `BDD_ONLY_PACKAGES` list (the three consumer `@automation/referenced-automation-*`
  package names).
- A repo counts as BDD-only when its `package.json` name is in that list, unless its
  `.framework-audit.json` sets `bddOnly` explicitly (`true` forces the rule on for any
  repo, `false` records an opt-out decision).
- The utility repos declare `"bddOnly": false` explicitly in their
  `.framework-audit.json`, so their exemption is a per-repo declaration on top of the
  default list, not just an absence from it.
- The rule walks `tests/**` for `*.spec.ts`, excludes `tests/support/**` (support code
  is not a test), and reports one **high** finding (`bdd-plain-spec`) per governed repo
  with the count and the first five files as evidence. `.features-gen/` is generated
  BDD output outside `tests/` and is never counted.
- Tests: `tests/frameworkAudit.spec.ts`, describe block "bdd-only rule" — a plain spec
  in a consumer package is flagged (support excluded, generated-folder specs counted),
  the utility repos (utils, sap, sas) are exempt by default and by explicit
  declaration, a features-only consumer repo is clean, a utility repo that declares
  `bddOnly: true` is governed again, and the `bddOnly` config override works both ways.
- Documented in `docs/governance/AUDIT.md` and in the `automation-framework-audit`
  CLI usage text.

## History

- **2026-12-20 (Phase 0 of the BDD-only conversion):** the rule was implemented with
  all five non-utils repos in scope; while a repo's conversion was in progress the
  finding was its progress meter (167 plain specs at the baseline), deliberately not
  accepted away in any repo.
- **2026-12-21:** the conversion completed and all five repos audited clean; the
  consumer repos' CI audit jobs were wired to `--fail-on high`.
- **2026-12-29 → 2026-12-31 (feature relocation):** Achal corrected the family
  architecture — `sap` and `sas` are utility repos like `utils`. Their features moved
  to `ui-api` (sas) or were already covered there (sap), their pre-conversion unit
  specs were restored, and this rule was rescoped to the three consumer repos
  (Phase 3 of the relocation, branch `muse/feature-relocation` in each repo). The
  final family sweep after the rescope: 0 critical / 0 high in all six repos,
  `bdd-plain-spec` 0 everywhere.

## Notes

- The audit CLI's `--fail-on` is manual (default never fails); the consumer repos'
  CI audit jobs pass `--fail-on high`, so the rule blocks there. The utility repos'
  CI audit jobs also run with `--fail-on high` — the audit still checks everything
  else in them.
- `tests/auth.setup.ts` (ui-api) needs no exclusion in code: it is not a `*.spec.ts`
  file. If a setup file is ever named `*.spec.ts`, it would be flagged — correctly,
  by this rule's letter; rename it rather than weakening the rule.
