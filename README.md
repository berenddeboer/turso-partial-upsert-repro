# Turso Partial Unique Index UPSERT Repro

Minimal reproduction for a Turso 0.6.0 compatibility issue where `INSERT ... ON CONFLICT ... WHERE ... DO UPDATE` does not match a partial unique index.

The same SQL succeeds in `sqlite3`, then fails in `@tursodatabase/database`.

## Run

```sh
npm install
npm run repro
```

Expected output:

```text
sqlite3: ok
turso: failed as expected
prepare failed: Parse error: ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint
```

Requires the `sqlite3` CLI to be installed and available on `PATH`.
