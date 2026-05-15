import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createClient } from "@libsql/client"
import { connect } from "@tursodatabase/database"

const statements = [
  `CREATE TABLE t (
    a TEXT,
    b TEXT,
    deleted INTEGER DEFAULT 0
  )`,
  `CREATE UNIQUE INDEX t_ab_live
    ON t (a, b)
    WHERE deleted = 0`,
  `INSERT INTO t (a, b, deleted)
    VALUES ('a', 'b', 0)`,
  `INSERT INTO t (a, b, deleted)
    VALUES ('a', 'b', 0)
    ON CONFLICT (a, b) WHERE deleted = 0
    DO UPDATE SET b = excluded.b`,
  `SELECT a, b, deleted FROM t`,
]

const runSqlite3 = () => {
  const result = spawnSync("sqlite3", [":memory:", statements.join(";\n")], {
    encoding: "utf8",
  })

  if (result.status !== 0) {
    throw new Error(`sqlite3 failed:\n${result.stderr.trim()}`)
  }

  const output = result.stdout.trim()
  if (output !== "a|b|0") {
    throw new Error(`sqlite3 returned unexpected output: ${output}`)
  }

  console.log("sqlite3: ok")
  console.log(output)
}

const runLibsql = async () => {
  const directory = mkdtempSync(join(tmpdir(), "libsql-partial-upsert-"))
  const dbPath = join(directory, "repro.db")

  try {
    const db = createClient({ url: `file:${dbPath}` })
    try {
      await db.execute(statements[0])
      await db.execute(statements[1])
      await db.execute(statements[2])
      await db.execute(statements[3])

      const result = await db.execute(statements[4])
      const row = result.rows[0]
      const output = `${row?.["a"]}|${row?.["b"]}|${row?.["deleted"]}`
      if (output !== "a|b|0") {
        throw new Error(`libsql returned unexpected output: ${output}`)
      }

      console.log("libsql: ok")
      console.log(output)
    } finally {
      db.close()
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

const runTurso = async () => {
  const directory = mkdtempSync(join(tmpdir(), "turso-partial-upsert-"))
  const dbPath = join(directory, "repro.db")

  try {
    const db = await connect(dbPath)
    try {
      await db.exec("PRAGMA journal_mode = mvcc")
      await db.exec(statements[0])
      await db.exec(statements[1])
      await db.exec(statements[2])
      await db.exec(statements[3])

      const rows = await db.all(statements[4])
      console.log("turso: unexpected success")
      console.log(rows)
      process.exitCode = 1
    } catch (error) {
      console.log("turso: failed as expected")
      console.log(error instanceof Error ? error.message : String(error))
    } finally {
      await db.close()
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

runSqlite3()
await runLibsql()
await runTurso()
