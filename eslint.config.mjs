import { defineConfig, globalIgnores } from 'eslint/config'
import vitals from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

const LONELY_AWAIT = 'Put the await on its own line and use its result on the next one.'

export default defineConfig([...vitals, ...typescript,
  // Here and not in tsconfig.json: the files Next generates would fail there.
  { rules: { '@typescript-eslint/no-unused-vars': 'error' } },
  // Every await stands on its own line.
  { files: ['e2e/**'], rules: { 'no-restricted-syntax': ['error', { selector: ':matches(MemberExpression, AwaitExpression, TSNonNullExpression) > AwaitExpression', message: LONELY_AWAIT }] } },
  // Playwright has a use() of its own, it is not a hook.
  { files: ['e2e/**'], rules: { 'react-hooks/rules-of-hooks': 'off' } },
  {
    files: ['src/**'],
    rules: {
      'complexity': ['error', 12],
      'id-denylist': ['error', 'one', 'data', 'item', 'items', 'obj', 'res', 'tmp', 'val', 'mine'],
      'id-length': ['error', { min: 2, properties: 'never', exceptions: ['x', 'y', 'a', 'b', 'i', '_'] }],
      'max-len': ['error', { code: 140, ignoreStrings: true, ignoreTemplateLiterals: true }],
      'max-lines': ['error', 300],
      'max-params': ['error', 3],
      'max-statements-per-line': ['error', { max: 1 }],
      'no-nested-ternary': 'error',
      'no-restricted-syntax': ['error', {
        selector: ':not(ExpressionStatement, VariableDeclarator, AssignmentExpression, ReturnStatement, ArrowFunctionExpression) > AwaitExpression',
        message: LONELY_AWAIT,
      }],
      'one-var': ['error', 'never'],
    },
  },
  // Drawing helpers take coordinates the way the canvas API does.
  { files: ['src/app/*/*/engine/art.ts', 'src/app/*/*/engine/characters/{parts,hr}.ts', 'src/app/*/*/engine/characters/contenders/{things,nephew,careerist,goldenChild,vibeCoder}.ts'], rules: { 'max-params': 'off' } },
  // Shared code knows nothing about the pages, see .agents/ARCHITECTURE.md.
  { files: ['src/{components,i18n,lib}/**'], rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: '(^@/|/)app/', message: 'A page may use shared code, not the other way round.' }] }] } },
  // A page takes its own files by a relative path, so @/app is always another page.
  { files: ['src/app/**'], rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: '^@/app/', message: 'Needed by two pages: move it to components or lib.' }] }] } },
  globalIgnores(['.next/**', 'out/**', 'next-env.d.ts', 'src/lib/database.types.ts'])])
