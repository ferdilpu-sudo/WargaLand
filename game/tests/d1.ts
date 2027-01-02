import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { readdirSync, readFileSync } from 'node:fs'

// The part of D1 used by the store, on an in-memory database with the real migrations.
export function d1(through = Infinity) {
  const sqlite = new DatabaseSync(':memory:')
  for (const file of readdirSync('migrations').sort().slice(0, through))
    sqlite.exec(readFileSync('migrations/' + file, 'utf8'))
  const prepare = (sql: string, values: SQLInputValue[] = []) => {
    const execute = () => {
      const statement = sqlite.prepare(sql)
      if (/^\s*SELECT|RETURNING/.test(sql)) return { results: statement.all(...values), meta: { changes: 0 } }
      return { results: [], meta: { changes: Number(statement.run(...values).changes) } }
    }
    return {
      bind: (...next: SQLInputValue[]) => prepare(sql, next),
      run: async () => execute(),
      all: async () => execute(),
      first: async (column?: string) => {
        const row = execute().results[0]
        return row ? (column ? row[column] : row) : null
      },
      execute,
    }
  }
  const batch = async (list: ReturnType<typeof prepare>[]) => {
    sqlite.exec('BEGIN')
    try {
      const results = list.map((s) => s.execute())
      sqlite.exec('COMMIT')
      return results
    } catch (e) {
      sqlite.exec('ROLLBACK')
      throw e
    }
  }
  return { sqlite, db: { prepare, batch } as unknown as D1Database }
}
