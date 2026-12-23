// Shared zero-dependency release admission, cross-platform POSIX PAX tar.gz packager,
// strict archive extractor, and deterministic content-tree digest utilities for Nimi Creative.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

export const EXPECTED_REPOSITORY = 'nimiplatform/nimi-creative'
export const HISTORICAL_BASELINE_TAGS = Object.freeze(
  new Set(['docs/v1.0.0', 'web/v1.0.0', 'portal/v1.0.0']),
)
const STRICT_TAG_RE = /^(docs|web)\/v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/u

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')

export function compareSemver(a, b) {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  assert.equal(pa.length, 3, `Invalid semver: ${a}`)
  assert.equal(pb.length, 3, `Invalid semver: ${b}`)
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i]
  }
  return 0
}

export function computeTreeSha256(entries) {
  const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  const seen = new Set()
  for (const item of sorted) {
    assert.ok(item.path && !seen.has(item.path), `Duplicate or empty tree entry: ${item.path}`)
    seen.add(item.path)
    assert.match(item.sha256, /^[0-9a-f]{64}$/u, `Invalid sha256 for ${item.path}`)
  }
  return sha256(sorted.map((f) => `${f.sha256}  ${f.path}\n`).join(''))
}

// CF0 / Cloudflare Pages dist-only tree digest algorithm (`${relPath}:${sha256}\n` sorted lexicographically)
export function computeColonTreeSha256(entries) {
  const sorted = [...entries].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  return sha256(sorted.map((f) => `${f.path}:${f.sha256}\n`).join(''))
}

/**
 * Walk a Docs `dist` directory and collect deterministic file entries with canonical `dist/` prefix.
 * Matches CF0 / CF2's canonical deployed `dist` tree digest convention (`${sha256}  dist/${relPath}\n`).
 */
export function collectDocsDistEntries(distDir) {
  const absDist = path.resolve(distDir)
  assert.ok(fs.existsSync(absDist) && fs.statSync(absDist).isDirectory(), `Missing Docs dist directory: ${absDist}`)
  const entries = []

  function walk(curDir, relPrefix) {
    const dirents = fs
      .readdirSync(curDir, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    for (const d of dirents) {
      if (d.name === '.DS_Store' || d.name.startsWith('._')) continue
      const full = path.join(curDir, d.name)
      const st = fs.lstatSync(full)
      assert.ok(!st.isSymbolicLink(), `Symlink forbidden in Docs dist: ${full}`)
      const relFromDist = relPrefix ? `${relPrefix}/${d.name}` : d.name
      if (st.isDirectory()) {
        walk(full, relFromDist)
      } else if (st.isFile()) {
        const buf = fs.readFileSync(full)
        entries.push({
          path: `dist/${relFromDist}`,
          relPath: relFromDist,
          bytes: buf.length,
          sha256: sha256(buf),
        })
      } else {
        assert.fail(`Special file forbidden in Docs dist: ${full}`)
      }
    }
  }

  walk(absDist, '')
  entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  return entries
}

/**
 * Compute canonical Docs deployed `dist/` tree SHA-256 (keeping `dist/` prefix).
 * For historical W1 (`docs/v1.0.0`, deployment `72c06c90-8137-49d7-a390-7d4ead1f3363`),
 * this produces `5ed909599eccd0af953d2997a7e6ab6be7c89f124fc0171fb1c346f6ce108d00` (493 files),
 * matching CF0 and CF2 bit-for-bit.
 */
export function computeDocsDistTreeSha256(distDir) {
  return computeTreeSha256(collectDocsDistEntries(distDir))
}

export function validateSafeArchiveRelPath(relPath) {
  assert.equal(typeof relPath, 'string', 'Archive entry path must be a string')
  assert.ok(relPath.length > 0 && !relPath.includes('\0'), 'Empty or NUL-containing archive path')
  assert.ok(!relPath.startsWith('/') && !relPath.includes('\\'), `Non-relative archive path: ${relPath}`)
  const clean = relPath.replace(/\/+$/u, '')
  assert.ok(clean.length > 0, `Invalid root slash archive path: ${relPath}`)
  const parts = clean.split('/')
  for (const seg of parts) {
    assert.ok(seg !== '' && seg !== '.' && seg !== '..', `Path traversal or empty segment in ${relPath}`)
    assert.ok(!seg.startsWith('._') && seg !== '.DS_Store', `Forbidden macOS sidecar file in archive: ${relPath}`)
    assert.ok(seg !== '.git' && seg !== '.nimi' && !seg.startsWith('.env'), `Forbidden private/config path in archive: ${relPath}`)
  }
  return clean
}

function writeOctal(buf, offset, length, value) {
  const oct = value.toString(8)
  assert.ok(oct.length < length, `Octal value ${value} overflows ${length}-byte tar field`)
  const padded = oct.padStart(length - 1, '0') + '\0'
  buf.write(padded, offset, length, 'ascii')
}

function buildTarHeader({ name, size, mode, mtime, typeflag, prefix = '' }) {
  const hdr = Buffer.alloc(512, 0)
  const nameBytes = Buffer.from(name, 'utf8')
  const prefixBytes = Buffer.from(prefix, 'utf8')
  assert.ok(nameBytes.length <= 100, `USTAR name overflow (${nameBytes.length} > 100): ${name}`)
  assert.ok(prefixBytes.length <= 155, `USTAR prefix overflow (${prefixBytes.length} > 155): ${prefix}`)

  nameBytes.copy(hdr, 0)
  writeOctal(hdr, 100, 8, mode)
  writeOctal(hdr, 108, 8, 0) // uid = 0
  writeOctal(hdr, 116, 8, 0) // gid = 0
  writeOctal(hdr, 124, 12, size)
  writeOctal(hdr, 136, 12, mtime)
  hdr.fill(0x20, 148, 156) // spaces for checksum calculation
  hdr.write(typeflag, 156, 1, 'ascii')
  hdr.write('ustar\0', 257, 6, 'ascii')
  hdr.write('00', 263, 2, 'ascii')
  // uname (265..296) and gname (297..328) left as NULs ("" empty string) — zero personal workstation metadata
  if (prefixBytes.length > 0) prefixBytes.copy(hdr, 345)

  let sum = 0
  for (let i = 0; i < 512; i += 1) sum += hdr[i]
  const chk = sum.toString(8).padStart(6, '0') + '\0 '
  hdr.write(chk, 148, 8, 'ascii')
  return hdr
}

function formatPaxRecord(key, value) {
  const suffix = ` ${key}=${value}\n`
  let len = Buffer.byteLength(suffix, 'utf8') + 2
  while (true) {
    const candidate = `${len}${suffix}`
    const actual = Buffer.byteLength(candidate, 'utf8')
    if (actual === len) return Buffer.from(candidate, 'utf8')
    len = actual
  }
}

function pad512(buf) {
  const rem = buf.length % 512
  if (rem === 0) return buf
  return Buffer.concat([buf, Buffer.alloc(512 - rem, 0)])
}

/**
 * Create a deterministic, zero-sidecar, cross-platform POSIX PAX `.tar.gz` archive from a staged directory.
 * Rejects symlinks, special files, `.DS_Store`, `._*` AppleDouble files, and `.env` files.
 */
export function createDeterministicTarGz({
  sourceDir,
  wrapperName,
  outTarGzPath,
  fixedMtime = 1766504231,
}) {
  const absRoot = path.resolve(sourceDir)
  assert.ok(fs.existsSync(absRoot) && fs.statSync(absRoot).isDirectory(), `Missing sourceDir: ${absRoot}`)
  const cleanWrapper = validateSafeArchiveRelPath(wrapperName)
  assert.ok(!cleanWrapper.includes('/'), `wrapperName must be a single directory name: ${wrapperName}`)

  const dirs = new Set([cleanWrapper])
  const regFiles = []

  function scan(relDir) {
    const curDir = relDir ? path.join(absRoot, relDir) : absRoot
    const entries = fs
      .readdirSync(curDir, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    for (const entry of entries) {
      if (entry.name === '.DS_Store' || entry.name.startsWith('._')) continue
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name
      const full = path.join(absRoot, rel)
      const st = fs.lstatSync(full)
      assert.ok(!st.isSymbolicLink(), `Symlinks are forbidden in release archive: ${rel}`)
      const arcPath = validateSafeArchiveRelPath(`${cleanWrapper}/${rel}`)
      if (st.isDirectory()) {
        dirs.add(arcPath)
        scan(rel)
      } else if (st.isFile()) {
        regFiles.push({ arcPath, fullPath: full })
      } else {
        assert.fail(`Unsupported special file in release archive: ${rel}`)
      }
    }
  }
  scan('')

  const chunks = []
  const seenPaths = new Set()

  function appendEntry({ arcPath, typeflag, mode, data }) {
    assert.ok(!seenPaths.has(arcPath), `Duplicate archive member: ${arcPath}`)
    seenPaths.add(arcPath)
    const pathUtf8 = Buffer.from(arcPath, 'utf8')
    const isAscii = /^[\x20-\x7e]+$/u.test(arcPath)

    if (!isAscii || pathUtf8.length > 100) {
      const paxPayload = formatPaxRecord('path', arcPath)
      const paxName = `PaxHeaders.0/${path.posix.basename(arcPath)}`.slice(0, 99)
      chunks.push(
        buildTarHeader({
          name: paxName,
          size: paxPayload.length,
          mode: 0o644,
          mtime: fixedMtime,
          typeflag: 'x',
        }),
      )
      chunks.push(pad512(paxPayload))
      chunks.push(
        buildTarHeader({
          name: arcPath.slice(-99),
          size: data.length,
          mode,
          mtime: fixedMtime,
          typeflag,
        }),
      )
    } else {
      chunks.push(
        buildTarHeader({
          name: arcPath,
          size: data.length,
          mode,
          mtime: fixedMtime,
          typeflag,
        }),
      )
    }
    if (data.length > 0) chunks.push(pad512(data))
  }

  for (const d of [...dirs].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) {
    appendEntry({ arcPath: d, typeflag: '5', mode: 0o755, data: Buffer.alloc(0) })
  }
  for (const f of regFiles.sort((a, b) => (a.arcPath < b.arcPath ? -1 : a.arcPath > b.arcPath ? 1 : 0))) {
    appendEntry({ arcPath: f.arcPath, typeflag: '0', mode: 0o644, data: fs.readFileSync(f.fullPath) })
  }

  chunks.push(Buffer.alloc(1024, 0)) // Two 512-byte EOF blocks
  const tarBuffer = Buffer.concat(chunks)
  const gzBuffer = Buffer.from(zlib.gzipSync(tarBuffer, { level: 9 }))
  // Normalize gzip header mtime (bytes 4..7 = 0) and OS byte (byte 9 = 3 Unix) for cross-OS determinism
  gzBuffer.writeUInt32LE(0, 4)
  gzBuffer[9] = 3

  fs.mkdirSync(path.dirname(path.resolve(outTarGzPath)), { recursive: true })
  fs.writeFileSync(outTarGzPath, gzBuffer)
  return {
    archiveBytes: gzBuffer.length,
    archiveSha256: sha256(gzBuffer),
    directoryCount: dirs.size,
    fileCount: regFiles.length,
  }
}

function parseOctal(buf, offset, length) {
  const raw = buf
    .subarray(offset, offset + length)
    .toString('ascii')
    .replace(/\0.*$/u, '')
    .trim()
  return raw ? Number.parseInt(raw, 8) : 0
}

function parsePaxRecords(buf) {
  const attrs = {}
  let pos = 0
  while (pos < buf.length) {
    const spaceIdx = buf.indexOf(0x20, pos)
    assert.ok(spaceIdx > pos, 'Malformed PAX header length')
    const len = Number.parseInt(buf.subarray(pos, spaceIdx).toString('ascii'), 10)
    assert.ok(Number.isInteger(len) && len > 0 && pos + len <= buf.length, 'Invalid PAX record length')
    const record = buf.subarray(spaceIdx + 1, pos + len).toString('utf8')
    assert.ok(record.endsWith('\n'), 'PAX record missing trailing newline')
    const eq = record.indexOf('=')
    assert.ok(eq > 0, 'PAX record missing "="')
    const key = record.slice(0, eq)
    const val = record.slice(eq + 1, -1)
    attrs[key] = val
    pos += len
  }
  return attrs
}

/**
 * Strictly extract a `.tar.gz` archive into `destDir`.
 * Rejects path traversal, symlinks, hardlinks, special device files, duplicate paths,
 * macOS AppleDouble `._*` sidecars, `.DS_Store`, xattr PAX headers, and non-zero/personal unames if `requireCleanMetadata` is true.
 */
export function extractAndVerifyTarGz({
  tarGzPath,
  destDir,
  expectedWrapperName = null,
  requireCleanMetadata = true,
  allowLegacySidecars = false,
}) {
  const gzBuf = fs.readFileSync(tarGzPath)
  const tarBuf = zlib.gunzipSync(gzBuf)
  assert.equal(tarBuf.length % 512, 0, 'Corrupt tar stream (not a multiple of 512 bytes)')

  const absDest = path.resolve(destDir)
  fs.mkdirSync(absDest, { recursive: true })

  const seenMembers = new Set()
  let pendingPax = null
  let extractedFiles = 0
  let extractedDirs = 0
  let skippedLegacySidecars = 0
  let offset = 0

  while (offset < tarBuf.length) {
    const hdr = tarBuf.subarray(offset, offset + 512)
    offset += 512
    if (hdr.every((b) => b === 0)) continue

    // Verify tar header checksum
    const expectedChk = parseOctal(hdr, 148, 8)
    let sum = 0
    for (let i = 0; i < 512; i += 1) sum += i >= 148 && i < 156 ? 0x20 : hdr[i]
    assert.equal(sum, expectedChk, `Tar header checksum mismatch at offset ${offset - 512}`)

    const typeflag = hdr[156] === 0 ? '0' : String.fromCharCode(hdr[156])
    let size = parseOctal(hdr, 124, 12)
    if (pendingPax?.size !== undefined) size = Number.parseInt(pendingPax.size, 10)
    assert.ok(Number.isInteger(size) && size >= 0 && offset + size <= tarBuf.length, 'Invalid tar entry size')
    const data = tarBuf.subarray(offset, offset + size)
    offset += Math.ceil(size / 512) * 512

    if (typeflag === 'x') {
      pendingPax = parsePaxRecords(data)
      for (const k of Object.keys(pendingPax)) {
        if (requireCleanMetadata) {
          assert.ok(
            !k.startsWith('LIBARCHIVE.xattr.') && !k.startsWith('SCHILY.xattr.'),
            `Forbidden macOS xattr PAX header in public archive: ${k}`,
          )
        }
      }
      continue
    }

    assert.ok(
      typeflag === '0' || typeflag === '5',
      `Forbidden tar entry typeflag "${typeflag}" (symlinks, hardlinks, and special files are rejected)`,
    )

    if (requireCleanMetadata) {
      const uname = hdr.subarray(265, 297).toString('utf8').replace(/\0.*$/u, '')
      const gname = hdr.subarray(297, 329).toString('utf8').replace(/\0.*$/u, '')
      assert.equal(uname, '', `Workstation uname leaked in tar header: ${uname}`)
      assert.equal(gname, '', `Workstation gname leaked in tar header: ${gname}`)
    }

    const rawName = hdr.subarray(0, 100).toString('utf8').replace(/\0.*$/u, '')
    const rawPrefix = hdr.subarray(345, 500).toString('utf8').replace(/\0.*$/u, '')
    const combinedName = pendingPax?.path ?? (rawPrefix ? `${rawPrefix}/${rawName}` : rawName)
    pendingPax = null

    if (allowLegacySidecars && !requireCleanMetadata) {
      const trimmed = combinedName.replace(/\/+$/u, '')
      const segs = trimmed.split('/')
      const hasUnsafeTraversal =
        !trimmed ||
        trimmed.startsWith('/') ||
        trimmed.includes('\\') ||
        trimmed.includes('\0') ||
        segs.some((s) => s === '' || s === '.' || s === '..')
      assert.ok(!hasUnsafeTraversal, `Path traversal or invalid archive path: ${combinedName}`)
      if (segs.some((s) => s.startsWith('._') || s === '.DS_Store')) {
        skippedLegacySidecars += 1
        continue
      }
    }

    const cleanRel = validateSafeArchiveRelPath(combinedName)
    if (expectedWrapperName) {
      assert.ok(
        cleanRel === expectedWrapperName || cleanRel.startsWith(`${expectedWrapperName}/`),
        `Archive member escapes expected wrapper "${expectedWrapperName}": ${cleanRel}`,
      )
    }
    assert.ok(!seenMembers.has(cleanRel), `Duplicate archive member rejected: ${cleanRel}`)
    seenMembers.add(cleanRel)

    const targetPath = path.resolve(absDest, cleanRel)
    assert.ok(
      targetPath.startsWith(absDest + path.sep),
      `Path traversal outside destination rejected: ${cleanRel}`,
    )

    if (typeflag === '5') {
      fs.mkdirSync(targetPath, { recursive: true, mode: 0o755 })
      extractedDirs += 1
    } else {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true, mode: 0o755 })
      fs.writeFileSync(targetPath, data, { mode: 0o644 })
      extractedFiles += 1
    }
  }

  return { extractedDirs, extractedFiles, skippedLegacySidecars, members: [...seenMembers] }
}

/**
 * Validate release / deployment admission for `docs/vX.Y.Z` or `web/vX.Y.Z`.
 * Blocks PRs, branch pushes, historical `v1.0.0` baseline tags across all repos, cross-domain tags,
 * lightweight tags, detached/unmerged commits, and repository mismatches.
 */
export function validateReleaseAdmission({
  target,
  eventName,
  ref,
  inputTag = '',
  repository = EXPECTED_REPOSITORY,
  headSha = '',
  gitCwd = process.cwd(),
  mainBranchRef = 'refs/remotes/origin/main',
  checkGit = true,
}) {
  assert.ok(target === 'docs' || target === 'web', `Unknown release target: ${String(target)}`)
  assert.equal(
    repository,
    EXPECTED_REPOSITORY,
    `Unauthorized repository "${String(repository)}" (expected ${EXPECTED_REPOSITORY})`,
  )

  if (eventName === 'pull_request') {
    throw new Error('Pull requests run check/build CI only and are barred from release/deployment admission')
  }

  let candidateTag = ''
  if (eventName === 'push') {
    if (!String(ref || '').startsWith('refs/tags/')) {
      throw new Error(`Branch push "${String(ref)}" runs CI only and is barred from release/deployment admission`)
    }
    candidateTag = String(ref).slice('refs/tags/'.length)
  } else if (eventName === 'workflow_dispatch') {
    candidateTag = String(inputTag || '').trim()
    if (!candidateTag && String(ref || '').startsWith('refs/tags/')) {
      candidateTag = String(ref).slice('refs/tags/'.length)
    }
    assert.ok(candidateTag, 'workflow_dispatch release admission requires an explicit target tag')
  } else {
    throw new Error(`Unsupported trigger event "${String(eventName)}" for formal release admission`)
  }

  if (HISTORICAL_BASELINE_TAGS.has(candidateTag)) {
    throw new Error(
      `Historical baseline tag "${candidateTag}" marks already-live W1/W1.1 production and is permanently excluded from automated deployment or re-release`,
    )
  }

  const m = STRICT_TAG_RE.exec(candidateTag)
  if (!m) {
    throw new Error(
      `Malformed or unsupported release tag "${candidateTag}" (expected strict <docs|web>/vX.Y.Z SemVer)`,
    )
  }
  const [, tagDomain, major, minor, patch] = m
  if (tagDomain !== target) {
    throw new Error(`Tag "${candidateTag}" belongs to "${tagDomain}", not "${target}" pipeline`)
  }
  const version = `${major}.${minor}.${patch}`
  if (compareSemver(version, '1.0.0') <= 0) {
    throw new Error(
      `Tag "${candidateTag}" (v${version}) is not newer than baseline v1.0.0; formal automated releases start strictly above v1.0.0`,
    )
  }

  let resolvedCommit = headSha
  if (checkGit) {
    const git = (args) =>
      execFileSync('git', args, { cwd: gitCwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
    let objType = ''
    try {
      objType = git(['cat-file', '-t', `refs/tags/${candidateTag}`])
    } catch {
      throw new Error(`Tag refs/tags/${candidateTag} does not exist in Git repository`)
    }
    if (objType !== 'tag') {
      throw new Error(
        `Tag "${candidateTag}" is a ${objType} (lightweight tag), but formal releases require an annotated Git tag`,
      )
    }
    const tagCommit = git(['rev-parse', `refs/tags/${candidateTag}^{commit}`])
    if (headSha && tagCommit !== headSha) {
      throw new Error(`Checked-out HEAD (${headSha}) does not match annotated tag ${candidateTag} commit (${tagCommit})`)
    }
    resolvedCommit = tagCommit

    // Verify commit is reachable from main line
    let mainRefToUse = mainBranchRef
    try {
      git(['rev-parse', '--verify', mainRefToUse])
    } catch {
      mainRefToUse = 'refs/heads/main'
    }
    try {
      execFileSync('git', ['merge-base', '--is-ancestor', tagCommit, mainRefToUse], {
        cwd: gitCwd,
        stdio: 'ignore',
      })
    } catch {
      throw new Error(`Tag "${candidateTag}" commit ${tagCommit} is not reachable from main branch (${mainRefToUse})`)
    }
  }

  return {
    target,
    tag: candidateTag,
    version,
    assetPrefix: `${target}-v${version}`,
    commitSha: resolvedCommit,
  }
}
