import { readdir, readFile } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import pg from 'pg'
import { getDatabaseUrl } from './database-url.ts'

const client = new pg.Client({ connectionString: getDatabaseUrl() })
await client.connect()
try {
  await client.query('BEGIN')
  await client.query('SELECT pg_advisory_xact_lock(281616)')
  for (const name of (await readdir('prisma/migrations')).sort()) {
    if (name === 'migration_lock.toml') continue
    const sql = await readFile(`prisma/migrations/${name}/migration.sql`, 'utf8')
    const applied = await client.query('SELECT checksum FROM "_prisma_migrations" WHERE migration_name=$1 AND finished_at IS NOT NULL', [name])
    const checksum = createHash('sha256').update(sql).digest('hex')
    if (applied.rowCount) continue
    await client.query(sql)
    await client.query('INSERT INTO "_prisma_migrations" (id, checksum, migration_name, started_at, finished_at, applied_steps_count) VALUES ($1,$2,$3,NOW(),NOW(),1)', [randomUUID(), checksum, name])
    console.log(`Applied ${name}`)
  }
  await client.query('COMMIT')
} catch (error) {
  await client.query('ROLLBACK')
  throw error
} finally {
  await client.end()
}
