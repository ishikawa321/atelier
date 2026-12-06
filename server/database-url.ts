import 'dotenv/config'

export function getDatabaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL

  const password = process.env.DATABASE_PASSWORD

  if (!password) {
    throw new Error('DATABASE_PASSWORD is missing from server/.env')
  }

  const username = process.env.DATABASE_USER ?? 'postgres'
  const host = process.env.DATABASE_HOST ?? '127.0.0.1'
  const port = process.env.DATABASE_PORT ?? '5432'
  const database = process.env.DATABASE_NAME ?? 'atelier'

  return (
    `postgresql://${encodeURIComponent(username)}:` +
    `${encodeURIComponent(password)}@${host}:${port}/` +
    `${encodeURIComponent(database)}?schema=public`
  )
}
