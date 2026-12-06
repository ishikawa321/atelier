import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { parseForESLint, clearCaches } from '@typescript-eslint/parser'

const require = createRequire(import.meta.url)
const parserRequire = createRequire(require.resolve('@typescript-eslint/typescript-estree'))

test('typescript-estree resolves patched minimatch and retains default-project glob behavior', () => {
  const version = parserRequire('minimatch/package.json').version
  const [major, minor, patch] = version.split('.').map(Number)
  assert.ok(major > 11 || (major === 11 && (minor > 0 || patch >= 1)), `Vulnerable minimatch: ${version}`)
  const { minimatch } = parserRequire('minimatch')
  assert.equal(minimatch('config.ts', '*.ts', { dot: true }), true)
  assert.equal(minimatch('.config.ts', '*.ts', { dot: true }), true)
  assert.equal(minimatch('nested/config.ts', '*.ts', { dot: true }), false)
  assert.equal(minimatch('config.js', '*.ts', { dot: true }), false)
  try {
    const result = parseForESLint('const value: number = 1;', {
      filePath: `${process.cwd()}/minimatch-compat.ts`,
      tsconfigRootDir: process.cwd(),
      projectService: { allowDefaultProject: ['minimatch-compat.ts'] },
    })
    assert.ok(result.services.program, 'Type-aware default project should be created')
    assert.equal(result.ast.body[0].type, 'VariableDeclaration')
  } finally { clearCaches() }
})
