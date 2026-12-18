import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'

import { ROOT, openCodeSkills, setupOpenCode, workspaceForOpenCode } from './lib/harness.mjs'

// MISHELL_OPENCODE=1: OpenCode loads the mishell plugin with every group, in an isolated config
// (temporary XDG directories, no login, no model call). MISHELL_OPENCODE_SPEC replaces this checkout by
// another plugin spec, for example `mishell@git+file://<path>` to check what a git install ships.
describe('OpenCode installation (network)', { skip: !process.env.MISHELL_OPENCODE }, () => {
  const isolated = setupOpenCode()
  const ws = workspaceForOpenCode({ spec: process.env.MISHELL_OPENCODE_SPEC, groups: ['base', 'more'] })
  const expected = readdirSync(join(ROOT, 'skills'))
    .flatMap(group => readdirSync(join(ROOT, 'skills', group))).sort()
  let skills
  let duplicates
  let config

  before(() => {
    const found = openCodeSkills({ env: isolated.env, cwd: ws.dir })
    skills = found.skills.filter(s => s.location !== '<built-in>')
    duplicates = found.duplicates
    const run = spawnSync('opencode', ['debug', 'config'], { env: isolated.env, cwd: ws.dir, encoding: 'utf8', timeout: 300_000 })
    assert.equal(run.status, 0, run.stderr)
    config = JSON.parse(run.stdout.slice(run.stdout.indexOf('{')))
  })
  after(() => {
    ws.cleanup()
    rmSync(isolated.dir, { recursive: true, force: true })
  })

  test('every hosted skill is loaded', () => {
    assert.deepEqual(skills.map(s => s.name).sort(), expected)
  })

  // Names are flat under OpenCode: the listing keeps the first skill of a name, so a duplicate only
  // shows in the logs.
  test('no skill name is loaded twice', () => {
    assert.deepEqual(duplicates, [])
  })

  test('dso brings its instructions, agents and command', () => {
    for (const file of ['dso/socle.md', 'dso/instructions.md']) {
      assert.ok(config.instructions.some(path => path.endsWith(file)), file)
    }
    assert.equal(config.agent['cpin-orchestrateur']?.mode, 'primary')
    for (const name of ['cpin-plan', 'cpin-build', 'cpin-review']) assert.equal(config.agent[name]?.mode, 'subagent', name)
    assert.equal(config.command['deployer-cpin']?.agent, 'cpin-orchestrateur')
    assert.ok(!config.agent['cpin-orchestrateur'].prompt.includes('{{MISHELL_ROOT}}'))
  })
})
