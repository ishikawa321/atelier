# Client dependency exception: GHSA-g3hv-75wg-m249

Checked 2026-11-16.

`@typescript-eslint/typescript-estree@8.72.2` shipped here requests minimatch `^10.2.2` and previously resolved 10.2.6. The advisory affects versions >=7.0.0 and <11.0.1. The current upstream main branch already requests `^11.0.1`, but npm registry lookups failed in this environment, so a newer published typescript-eslint release could not be verified or installed.

The temporary override applies only to `@typescript-eslint/typescript-estree@8.72.2` and pins its minimatch to 11.0.8. ESLint's existing 11.0.8 installation is reused. The vulnerable nested entry was removed from the lockfile and npm reconciled the installation offline; no dependency source files were edited. The lockfile contains only minimatch 11.0.8.

Compatibility: minimatch 11 retains the CommonJS named `minimatch` export used by typescript-estree. Its Node engine is `20 || >=22`; verification used Node 24.12.0. The regression test checks glob matching including dotfiles and a real parser project-service/default-project parse, as well as the installed patched version.

Passed: frontend lint, production build, all 12 client tests, `npm ls minimatch`, and npm lockfile reconciliation.

Fresh online audit attempted with `npm audit --json --offline=false --prefer-online --cache ../.npm-cache --fetch-retries=0 --fetch-timeout=15000`. It failed with ECONNREFUSED 127.0.0.1:9. A clean online audit is NOT established; this remediation is locally validated, with audit verification still blocked.

Remove the scoped override when upgrading to a published typescript-eslint release whose resolved minimatch is >=11.0.1, then repeat lint, build, tests, and online audit. The compatibility test guards against accidentally restoring the vulnerable dependency on a later update.

Sources:
- https://github.com/advisories/GHSA-g3hv-75wg-m249
- https://raw.githubusercontent.com/typescript-eslint/typescript-eslint/main/packages/typescript-estree/package.json
