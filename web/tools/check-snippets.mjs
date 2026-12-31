// Optional, isolated check. Load public dependency types. Never execute example code.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
fs.mkdirSync('output', { recursive: true })
const dir = fs.mkdtempSync('output/verify-')
try {
  const copy = (src, dest) => fs.copyFileSync(src, dir + '/' + dest)
  for (const file of ['package.json', 'package-lock.json']) copy('docs/verify-sdk/' + file, file)
  const samples = { sdk: 'content/snippet.txt', vercel: 'content/vercel.txt' }
  const checks = {}
  for (const [name, source] of Object.entries(samples)) {
    copy(source, name + '.ts')
    checks[name] = createHash('sha256').update(fs.readFileSync(source)).digest('hex')
  }
  const options = { cwd: dir, stdio: 'inherit' }
  // npm run provides the CLI entry point, including on Windows where npm is a .cmd shim.
  const install = ['ci', '--ignore-scripts', '--no-audit', '--no-fund']
  if (process.env.npm_execpath)
    execFileSync(process.execPath, [process.env.npm_execpath, ...install], options)
  else execFileSync('npm', install, options)
  execFileSync(
    process.execPath,
    [
      path.resolve('engine/node_modules/typescript/bin/tsc'),
      '--ignoreConfig',
      '--noEmit',
      '--skipLibCheck',
      '--strict',
      '--target',
      'ES2022',
      '--module',
      'ESNext',
      '--moduleResolution',
      'bundler',
      'sdk.ts',
      'vercel.ts',
    ],
    options,
  )
  const details = {
    sha256: checks,
    types: JSON.parse(fs.readFileSync(dir + '/package.json')).dependencies,
  }
  fs.writeFileSync('output/snippets.json', JSON.stringify(details, null, 2))
  console.log('Typecheck passed for SDK and Vercel AI snippets.')
} finally {
  fs.rmSync(dir, { recursive: true, force: true })
}
