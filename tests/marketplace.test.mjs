import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const marketplace = JSON.parse(readFileSync(join(ROOT, '.claude-plugin/marketplace.json'), 'utf8'))
const plugins = marketplace.plugins
const names = new Set(plugins.map(p => p.name))
const remote = plugins.filter(p => typeof p.source === 'object')
const repoOf = s => (s.source === 'github' ? s.repo : s.url)
const hosted = plugins.filter(p => typeof p.source === 'string')
// The skills of a hosted plugin: every <skill path>/<skill>/SKILL.md.
const skillDirs = p => p.skills.flatMap(path => readdirSync(join(ROOT, path), { withFileTypes: true })
  .filter(e => e.isDirectory()).map(e => join(ROOT, path, e.name)))

describe('marketplace.json (offline)', () => {
  test('plugin names are unique', () => {
    assert.equal(names.size, plugins.length)
  })

  test('every remote source is pinned by a full sha', () => {
    for (const p of remote) {
      assert.match(p.source.sha ?? '', /^[0-9a-f]{40}$/, `${p.name}: sha missing or truncated`)
    }
  })

  test('every dependency names a plugin of the marketplace', () => {
    for (const p of plugins) {
      for (const dep of p.dependencies ?? []) {
        assert.ok(names.has(dep), `${p.name} depends on ${dep}, which is not in the marketplace`)
      }
    }
  })

  test('a meta-plugin (with dependencies) declares no skill of its own', () => {
    for (const p of hosted.filter(p => p.dependencies)) {
      assert.deepEqual(p.skills, [], `${p.name}: dependencies and non-empty skills`)
    }
  })

  test('every hosted skill has a SKILL.md whose name is its folder, unique in the repository', () => {
    const seen = new Set()
    for (const dir of hosted.flatMap(skillDirs)) {
      const name = dir.split('/').pop()
      assert.match(readFileSync(join(dir, 'SKILL.md'), 'utf8'), new RegExp(`^name: *["']?${name}["']? *$`, 'm'), dir)
      assert.ok(!seen.has(name), `skill name used twice: ${name}`)
      seen.add(name)
    }
  })

  test('every skills folder of the repository is in exactly one plugin', () => {
    const declared = hosted.flatMap(p => p.skills).sort()
    assert.deepEqual(declared, readdirSync(join(ROOT, 'skills')).map(g => `./skills/${g}`).sort())
  })

  // Claude Code loads these default folders for every plugin whose source is "./".
  test('no agents/, commands/ or hooks/ folder at the root', () => {
    for (const name of ['agents', 'commands', 'hooks']) assert.ok(!existsSync(join(ROOT, name)), name)
  })
})

describe('OpenCode plugin and opencode.jsonc', () => {
  const plugin = readFileSync(join(ROOT, 'plugin/mishell.js'), 'utf8')
  const active = readFileSync(join(ROOT, 'opencode.jsonc'), 'utf8').split('\n').filter(line => !line.trim().startsWith('//')).join('\n')
  const listOf = name => new RegExp(`${name}: \\[([^\\]]*)\\]`).exec(plugin)[1].match(/[a-z]+/g)
  const groupsOf = bundle => plugins.find(p => p.name === bundle).dependencies
    .flatMap(dep => plugins.find(p => p.name === dep).skills ?? []).map(path => path.split('/').pop()).sort()

  test('its bundles hold the same hosted skills as the Claude Code ones', () => {
    assert.deepEqual(listOf('base').sort(), groupsOf('mishell-base'))
    assert.deepEqual(listOf('more').sort(), groupsOf('mishell-more'))
  })

  test('mishell-base is enabled by default', () => {
    assert.ok(active.includes('["mishell@git+https://github.com/IA-Generative/mishell.git", { "groups": ["base"] }]'))
  })
})

// MISHELL_ONLINE=1: does the sha exist on the upstream repository? (otherwise the installation fails)
describe('pinned sources (network)', { skip: !process.env.MISHELL_ONLINE }, () => {
  for (const p of remote) {
    test(`${p.name}: sha present on ${repoOf(p.source)}`, () => {
      const dir = mkdtempSync(join(tmpdir(), 'mishell-sha-'))
      try {
        const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'pipe' })
        git('init', '-q')
        git('fetch', '-q', '--depth', '1', `https://github.com/${repoOf(p.source)}.git`, p.source.sha)
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    })
  }
})

// MISHELL_CLAUDE=1: installs the bundles in an isolated Claude Code config (without touching yours,
// no login and no model call) and reads each plugin's inventory with `plugin details`.
describe('Claude Code installation (network)', { skip: !process.env.MISHELL_CLAUDE }, () => {
  const config = mkdtempSync(join(tmpdir(), 'mishell-claude-'))
  after(() => rmSync(config, { recursive: true, force: true }))
  const claude = (...args) =>
    execFileSync('claude', ['plugin', ...args], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: config } })

  test('the bundles install with their dependencies', () => {
    claude('marketplace', 'add', ROOT)
    for (const bundle of ['mishell-base', 'mishell-more']) {
      claude('install', `${bundle}@${marketplace.name}`, '--scope', 'user')
    }
  })

  for (const p of plugins) {
    const expected = typeof p.source === 'string' ? skillDirs(p).length : undefined
    test(`${p.name} exposes ${expected ?? 'some'} skill(s)`, () => {
      const out = claude('details', p.name)
      const count = Number(/Skills \((\d+)\)/.exec(out)?.[1])
      // A command counts as a skill in Claude Code's inventory.
      const commands = p.commands ? readdirSync(join(ROOT, p.commands)).length : 0
      if (expected === undefined) assert.ok(count > 0, `no skill exposed:\n${out}`)
      else assert.equal(count, expected + commands, out)
      assert.equal(Number(/Agents \((\d+)\)/.exec(out)?.[1] ?? 0), p.agents?.length ?? 0, out)
    })
  }
})
