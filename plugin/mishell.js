/**
 * OpenCode plugin of mishell: registers the skills of the chosen groups and, for `dso`, its instructions,
 * agents (dso/opencode/agents) and command (dso/opencode/commands).
 *
 *   "plugin": [["mishell@git+https://github.com/IA-Generative/mishell.git", { "groups": ["base", "dso"] }]]
 *
 * An agent or a command of the same name that the user declares in opencode.json wins.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const GROUPS = ['cicd', 'fabnum', 'audit', 'dat', 'mirai', 'dso']
// Same content as the Claude Code bundles of the same name (the external sources are not included).
const BUNDLES = { base: ['cicd', 'fabnum'], more: ['audit', 'dat', 'mirai', 'dso'] }
const DEFAULT_GROUPS = ['base']
const FRONTMATTER = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/

function readMarkdown(file) {
  const match = fs.readFileSync(file, 'utf8').match(FRONTMATTER)
  if (!match)
    throw new Error(`mishell: no frontmatter in ${file}`)
  // {{MISHELL_ROOT}}: where the plugin was installed (the OpenCode cache), never a local clone.
  return { meta: Bun.YAML.parse(match[1]) ?? {}, body: match[2].trim().replaceAll('{{MISHELL_ROOT}}', ROOT) }
}

function register(target, dir, bodyKey) {
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.md')).sort()) {
    const name = path.basename(file, '.md')
    const { meta, body } = readMarkdown(path.join(dir, file))
    target[name] = { ...meta, [bodyKey]: body, ...target[name] }
  }
}

function addUnique(list, value) {
  if (!list.includes(value))
    list.push(value)
}

function expand(names) {
  const groups = names.flatMap(name => BUNDLES[name] ?? [name])
  const unknown = groups.filter(group => !GROUPS.includes(group))
  if (unknown.length)
    throw new Error(`mishell: unknown group ${unknown.join(', ')} (expected: ${[...Object.keys(BUNDLES), ...GROUPS].join(', ')})`)
  return [...new Set(groups)]
}

export const MishellPlugin = async (_input, options = {}) => ({
  config: async (config) => {
    config.skills ??= {}
    config.skills.paths ??= []
    const groups = expand(options.groups ?? DEFAULT_GROUPS)
    for (const group of groups)
      addUnique(config.skills.paths, path.join(ROOT, 'skills', group))
    if (!groups.includes('dso'))
      return
    config.instructions ??= []
    config.agent ??= {}
    config.command ??= {}
    for (const file of ['socle.md', 'instructions.md'])
      addUnique(config.instructions, path.join(ROOT, 'dso', file))
    register(config.agent, path.join(ROOT, 'dso/opencode/agents'), 'prompt')
    register(config.command, path.join(ROOT, 'dso/opencode/commands'), 'template')
  },
})
