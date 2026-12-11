# Runtime and storage — wicked-ledger

`WICKED_RUNTIME` belongs to Crew authentication. Ledger does not read or validate
it: `createDomainStore()` works when Crew selects the team profile as well as
when the variable is unset.

Ledger keeps canonical JSON and a better-sqlite3 index in its configured root.
Choose that root with `createDomainStore({ root })` or `WICKED_QE_LEDGER_DIR`;
the default is `.wicked-qe/`, with `.wicked-testing/` retained for existing stores.
This change does not move verdicts or run records into Postgres.
`WICKED_STORE_URL` configures Estate stores and does not select Ledger storage.

The former `resolveRuntimeProfile` and `assertRuntimeSupported` helpers and the
`wicked-ledger/runtime` export have been removed. Callers should open the Ledger
store directly; Crew owns authentication and Estate owns its store selection.
The former `createDomainStore({ env })` runtime-check option is also removed.
