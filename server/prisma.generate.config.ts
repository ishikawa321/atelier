import { defineConfig } from 'prisma/config'

// Code generation reads only the schema. Database credentials are required
// for migrations and runtime, but must not be required to compile the app.
export default defineConfig({
  schema: 'prisma/schema.prisma',
})
