# Turso Partial Unique Index UPSERT Repro

Minimal reproduction for a Turso 0.6.0 compatibility issue where `INSERT ... ON CONFLICT ... WHERE ... DO UPDATE` does not match a partial unique index.

The same SQL succeeds in `sqlite3` and `@libsql/client`, then fails in `@tursodatabase/database`.

## Run

```sh
npm install
npm run repro
```

Expected output:

```text
sqlite3: ok
a|b|0
libsql: ok
a|b|0
turso: failed as expected
failed to consume stmt: Parse error: ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint
```

Requires the `sqlite3` CLI to be installed and available on `PATH`.
