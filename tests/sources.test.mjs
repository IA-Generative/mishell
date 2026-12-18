import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
// Where each hosted or copied file comes from: repository, commit taken, and `ref`, the branch that
// holds the original as long as the default branch does not have it.
const sources = JSON.parse(readFileSync(join(ROOT, 'sources.json'), 'utf8'))

describe('sources.json (offline)', () => {
  test('every source has a full sha and paths that exist here', () => {
    for (const { repo, sha, ref, paths } of sources) {
      assert.match(sha, /^[0-9a-f]{40}$/, repo)
      assert.ok(ref, `${repo}: no ref`)
      for (const { to } of paths) assert.ok(existsSync(join(ROOT, to)), `${repo}: ${to} is missing`)
    }
  })
})

// MISHELL_DRIFT=1: did an original change since it was taken? A failure is a reminder to look, not a
// defect of mishell: take what you want by hand, then move the `sha` in sources.json.
describe('originals (network)', { skip: !process.env.MISHELL_DRIFT }, () => {
  for (const { repo, sha, ref, paths } of sources) {
    test(`${repo} (${ref}): unchanged since ${sha.slice(0, 7)}`, () => {
      const dir = mkdtempSync(join(tmpdir(), 'mishell-drift-'))
      try {
        const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'pipe', encoding: 'utf8' }).trim()
        git('init', '-q')
        const fetch = what => {
          git('fetch', '-q', '--depth', '1', `https://github.com/${repo}.git`, what)
          return git('rev-parse', 'FETCH_HEAD')
        }
        fetch(sha)
        const id = (commit, path) => {
          try { return git('rev-parse', `${commit}:${path}`) } catch { return 'gone' }
        }
        // The default branch wins once it holds every path: the original then lives there, and the
        // branch of its pull request may be deleted.
        let head = fetch('HEAD')
        if (paths.some(({ from }) => id(head, from) === 'gone')) head = fetch(ref)
        assert.deepEqual(paths.filter(({ from }) => id(sha, from) !== id(head, from)).map(p => p.from), [])
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    })
  }
})
