import pg from 'pg'
import { getDatabaseUrl } from './database-url.js'

async function main() {
  const client = new pg.Client({
    connectionString: getDatabaseUrl(),
    connectionTimeoutMillis: 5000,
  })

  try {
    await client.connect()

    const result = await client.query<{ database: string }>(
      'SELECT current_database() AS database',
    )

    console.log(`Connected successfully to: ${result.rows[0]?.database}`)
  } finally {
    await client.end()
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Database connection failed.',
  )
  process.exitCode = 1
})