// The pre-push hook, against a throw-away repository signing with a throw-away SSH key.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const HOOK = fileURLToPath(new URL('../skills/cicd/fabnum-cicd-git-hooks/git-hooks/pre-push/signed-commit', import.meta.url))
const ZERO = '0'.repeat(40)

describe('pre-push signed-commit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mishell-hook-'))
  // Nothing from the user's own git configuration.
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }
  const git = (...args) => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8', stdio: 'pipe' }).trim()
  const commit = signed => {
    git('commit', '-q', '--allow-empty', signed ? '-S' : '--no-gpg-sign', '-m', 'x')
    return git('rev-parse', 'HEAD')
  }
  const push = (...refs) => spawnSync('bash', [HOOK, 'origin'], {
    cwd: dir, env, encoding: 'utf8',
    input: refs.map(([local, remote]) => `refs/heads/a ${local} refs/heads/a ${remote}\n`).join(''),
  }).status
  let base, signed, unsigned

  before(() => {
    execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', join(dir, 'key')])
    writeFileSync(join(dir, 'signers'), `t@example.invalid ${readFileSync(join(dir, 'key.pub'), 'utf8')}`)
    git('init', '-q')
    for (const [name, value] of [['user.name', 't'], ['user.email', 't@example.invalid'], ['gpg.format', 'ssh'],
      ['user.signingkey', join(dir, 'key')], ['gpg.ssh.allowedSignersFile', join(dir, 'signers')]]) git('config', name, value)
    base = commit(true)
    signed = commit(true)
    unsigned = commit(false)
  })
  after(() => rmSync(dir, { recursive: true, force: true }))

  test('a signed commit goes through', () => assert.equal(push([signed, base]), 0))
  test('an unsigned commit is refused on a normal push', () => assert.equal(push([unsigned, base]), 1))
  test('an unsigned commit is refused on a new branch', () => assert.equal(push([unsigned, ZERO]), 1))
  test('a new branch leaves aside what another remote already has', () => {
    const onTop = commit(true)
    git('update-ref', 'refs/remotes/origin/main', unsigned)
    assert.equal(push([onTop, ZERO]), 0)
    git('update-ref', '-d', 'refs/remotes/origin/main')
  })
  test('merging a published unsigned commit goes through', () => {
    const branch = git('symbolic-ref', '--short', 'HEAD')
    git('checkout', '-q', '-b', 'topic', signed)
    const mine = commit(true)
    git('checkout', '-q', '-b', 'upstream', signed)
    const theirs = commit(false)
    git('update-ref', 'refs/remotes/origin/main', theirs)
    git('checkout', '-q', 'topic')
    git('merge', '-q', '--no-ff', '-S', '-m', 'merge', 'upstream')
    assert.equal(push([git('rev-parse', 'HEAD'), mine]), 0)
    git('update-ref', '-d', 'refs/remotes/origin/main')
    assert.equal(push([git('rev-parse', 'HEAD'), mine]), 1)
    git('checkout', '-q', branch)
  })
  test('every pushed ref is checked', () => assert.equal(push([signed, base], [unsigned, base]), 1))
  test('deleting a branch goes through', () => assert.equal(push([ZERO, base]), 0))
  test('an unknown remote commit is refused', () => assert.equal(push([signed, 'f'.repeat(40)]), 1))
})
