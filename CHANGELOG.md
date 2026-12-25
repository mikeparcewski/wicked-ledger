# Changelog

The npm package version is NOT a contract unit. wicked-ledger's two contracts —
the on-disk SQLite `schema_version` and the evidence-manifest `manifest_version`
— move on their own clocks; see [docs/SCHEMA-CONTRACT.md](docs/SCHEMA-CONTRACT.md).
Each release entry states both, so a consumer can read compat at a glance.

## [Unreleased]

Contracts: `schema_version` **3** and `manifest_version` **2.1.0** (both unchanged).

### Fixed
- `create`, `update` and `delete` refuse an id that contains `/` or `\`, or is `.` or `..`
  (`ERR_INVALID_RECORD`). An id such as `../verdicts/<id>` used to reach outside its table and could
  change another table's record (#18).

### Documentation
- The README says to call `rebuildIndex()` after editing the JSON files outside the store (#18).

## [0.7.0] — 2026-12-11

Breaking API change (0.x minor).

Contracts: `schema_version` **3** and `manifest_version` **2.1.0** (both unchanged).

### Fixed
- Allow evidence operations when Crew selects its team authentication profile.
  Storage stays in the configured local root; no Postgres storage driver is added.

### Removed
- Remove `resolveRuntimeProfile`, `assertRuntimeSupported`, and the `RuntimeProfile` /
  `RuntimeProfileName` type exports. Crew owns authentication;
  consumers should call the evidence APIs directly. The `wicked-ledger/runtime`
  subpath and the runtime-only `createDomainStore({ env })` option are also removed.

## [0.6.1] — 2026-11-06

### Fixed
- **`get` / `list` / `search` return a record's keys beyond the schema columns** (F23). With a coherent index they
  served the SQLite row alone, which has no column for caller stamps such as `crew_run_id` and `review_session`.
  An isolated QE reviewer that resumed its run with `store.get('runs', id)` then saw no `crew_run_id` and returned
  INCONCLUSIVE ("run attribution could not be verified"). Reads now add the canonical JSON's extra keys to the
  index row. While the index is coherent the change is additive: every schema column keeps the value and type the
  index served, and a record written without a stamp still reads back without one. `list` now checks each row
  against its canonical JSON as `get` already did: a row whose JSON is missing, deleted, names another id or
  disagrees marks drift, and the answer comes from canonical JSON (whose records carry only the keys written, as
  before). Reads never serve a JSON file whose own `id` is not the id it is stored (and indexed) under, and
  `rebuildIndex` skips such a file, so the rebuilt index holds exactly what reads serve.
- **`create` mints an id when none is given and refuses a non-string id.** An explicit `id: undefined` in the
  payload erased the minted id, so such records were all written to one `undefined.json`. A numeric or zero id
  (never allowed by the typed contract, `id: string`), or an empty string, now throws `ERR_INVALID_RECORD` before any
  write: the index stores a number in another spelling (`1` as `"1.0"`) than its filename. A legacy record that already has a
  numeric id stays readable from canonical JSON; `rebuildIndex` reports it as not indexable
  (`ERR_REBUILD_INCOMPLETE`), so that store's reads stay on canonical JSON rather than flip-flopping.

Contracts: `schema_version` **3** and `manifest_version` **2.1.0** (both unchanged).

## [0.6.0] — 2026-10-11

Contracts: `schema_version` **3** (unchanged) and `manifest_version` **2.1.0** (unchanged).

### Added
- **`resolveLedgerRoot` honours `WICKED_QE_LEDGER_DIR`** (wicked-crew#951): a non-blank value pins
  the root, absolute as given and relative under the base, with no dual-read probing. These are
  the semantics crew's acceptance reader and garden's QE runner already use. A governed crew run
  hands its QE unit an absolute pin outside the worktree, so `createDomainStore()` there records
  the verdict where crew's acceptance check reads it, not in the tree under review. The new
  optional `env` argument defaults to `process.env`. `LEDGER_DIR_ENV` is exported.
- The type barrel (`lib/index.d.mts`) now declares `resolveLedgerRoot`, `LEDGER_DIRNAME`,
  `LEGACY_LEDGER_DIRNAME` and `LEDGER_DIR_ENV`, which the runtime barrel already exported.

## [0.5.0] — 2026-10-10

Contracts: `schema_version` **3** (unchanged) and `manifest_version` **2.1.0** (unchanged).

### Fixed
- **Merged records are validated before any write** (FND-LDG-01, #10): verdict enum, required
  columns, foreign keys and unique keys.
- **JSON/index coherence** (FND-LDG-01): divergence is detected through a per-write intent log
  and the durable `index-drift.json`. It is surfaced in `stats()`, never served from the index, and
  reconciled on open.
- **A newer-version index refuses writes** with `ERR_INDEX_NEWER_VERSION`, instead of degrading
  to JSON-only writes (#12).

### Changed
- **`engines.node` is now `>=22`**, the floor of better-sqlite3 ^13 (FND-LDG-03, #11).

## [0.4.0] — 2026-08-29

Contracts: `schema_version` **3** (unchanged — no new migrations),
`manifest_version` **2.0.0 → 2.1.0** (minor: optional block only — **2.0.0
bundles stay valid**, and 2.x readers gating on the major accept 2.1 manifests).

### Added
- **Evidence-manifest 2.1: optional `scenario_evidence` block + first-class
  `claim_level` enum** (TH-5, qe campaign — #7). The 8-key evidence shape shared
  by the 2026-08 studio E2E campaign bundles lands as a manifest extension:
  required trio `scenario`/`status`/`claim_level`, optional type-checked
  `ui_steps`, `screenshots`, `wire_evidence`, `db_evidence`,
  `terminal_state_proof`, `notes`, and per-leg `legs[]` claims.
- **`claim_level` enum** (`CLAIM_LEVELS`, the single source of truth):
  `certified` | `machinery-verified` | `skipped` — honest caps that previously
  lived as free text in scenario titles. Validated honest-cap invariant: the
  scenario-level claim may never be stronger than the weakest leg (certify the
  journey, not the proxy; self-capping further is allowed).
- **`validateManifest(manifest)`** exported from `wicked-ledger/manifest` and
  the package root: the non-throwing reviewer-side entry point returning
  `{ ok, violations }`. Rule: a reviewer MUST validate a bundle before grading;
  a nonconforming bundle grades `INCONCLUSIVE`, never `PASS`/`FAIL`.
  Producer-side, `buildManifest()` runs the same validation and throws.
- New public types: `ClaimLevel`, `ScenarioEvidence`, `ScenarioEvidenceLeg`,
  `ManifestViolation`.
- Backward-compat test: a 2.0.0 bundle (no `scenario_evidence`) still validates.

### Fixed
- Restored the UTF-8 em-dash in the `package.json` description (#6).

### Release-wave note
This floor moves in one coordinated wave (recon XC-4): wicked-garden's
`wicked_ledger_version` pin and wicked-crew's ledger consumer bump with this
release, and wicked-vault's twin builder/schema (`lib/manifest.mjs`,
`schemas/evidence.json` — `additionalProperties: false` rejects 2.1 until
synced) must sync in the same wave, so no v2.0/v2.1 validator split exists.

## [0.3.0] — 2026-08-25

Contracts: `schema_version` **3**, `manifest_version` **2.0.0** (both unchanged).

### Added
- **`WICKED_RUNTIME` profile seam** (#4, #5): `resolveRuntimeProfile()` — the
  ledger fails loud under a `team` profile rather than silently writing a
  local store (no shared-store driver yet).

## [0.2.0] — 2026-08-12

Contracts: `schema_version` **3** (unchanged), `manifest_version`
**1.1.0 → 2.0.0** (major: required-field rename).

### Changed
- **Phase 6c qe rebrand** (#3): bus events stamp `domain: "qe"` and payload key
  `qe_version`; the store root is `.wicked-qe/` with dual-read of legacy
  `.wicked-testing/`; manifest 2.0.0 renames
  `environment.wicked_testing_version` → `environment.qe_version` (1.x
  manifests on disk keep the old key — consumers gate on `manifest_version`).

### Added
- Hand-authored TypeScript declarations for the public API (#2 — first tagged
  `v0.1.1`, which never reached npm; first published here).

## [0.1.0] — 2026-08-11

Contracts: `schema_version` **3** (migrations 001–003), `manifest_version` **1.1.0**.

### Added
- Initial extraction of the evidence-ledger modules from the retired
  wicked-testing package (#1): `DomainStore` CRUD over the 7-table SQLite
  schema, fixed-SQL oracle queries, `buildManifest`, additive migrations,
  fire-and-forget wicked-bus emission.

[Unreleased]: https://github.com/mikeparcewski/wicked-ledger/compare/v0.6.1...HEAD
[0.6.1]: https://github.com/mikeparcewski/wicked-ledger/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/mikeparcewski/wicked-ledger/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/mikeparcewski/wicked-ledger/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/mikeparcewski/wicked-ledger/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/mikeparcewski/wicked-ledger/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/mikeparcewski/wicked-ledger/compare/v0.1.1...v0.2.0
