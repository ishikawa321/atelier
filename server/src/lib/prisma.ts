import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.js'

const password = process.env.DATABASE_PASSWORD

if (!process.env.DATABASE_URL && !password) {
  throw new Error('Set DATABASE_URL or DATABASE_PASSWORD in the server environment.')
}

const port = Number(process.env.DATABASE_PORT ?? 5432)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('DATABASE_PORT must be a valid port number.')
}

const adapter = new PrismaPg({
  ...(process.env.DATABASE_URL ? { connectionString: process.env.DATABASE_URL } : {
  user: process.env.DATABASE_USER ?? 'postgres',
  password,
  host: process.env.DATABASE_HOST ?? '127.0.0.1',
  port,
  database: process.env.DATABASE_NAME ?? 'atelier',
  }),
  connectionTimeoutMillis: 5000,
})

export const prisma = new PrismaClient({ adapter })
