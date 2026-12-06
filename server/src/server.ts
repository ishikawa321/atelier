import { deliverEmails } from './notifications.js'
import { reconcileOrders } from './payments.js'
import 'dotenv/config'
import { createApp } from './app.js'

const port = Number(process.env.PORT ?? 5000)
const clientOrigin =
  process.env.CLIENT_ORIGIN ?? 'http://127.0.0.1:5173'

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid port number.')
}

const app = createApp(clientOrigin)

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`ATELIER. API: http://127.0.0.1:${port}`)
  console.log(`Health check: http://127.0.0.1:${port}/api/health`)
})

server.on('error', (error) => {
  console.error('Could not start the API:', error.message)
  process.exitCode = 1
})
let reconciling = false
const sweep = setInterval(async () => {
  if (reconciling) return
  reconciling = true
  try { await reconcileOrders(); await deliverEmails() } catch { console.error('Order reconciliation will retry.') } finally { reconciling = false }
}, 60_000)
sweep.unref()
server.on('close', () => clearInterval(sweep))
