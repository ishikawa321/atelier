import 'dotenv/config'
import { createApp } from './app.js'

// Vercel owns the listener; the local server keeps its own listener and worker.
const clientOrigin = process.env.CLIENT_ORIGIN
if (!clientOrigin) throw new Error('CLIENT_ORIGIN must be set to the deployed website origin.')

export default createApp(clientOrigin)
