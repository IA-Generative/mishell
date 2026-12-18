# Installation

The repository is **public**: no GitHub login is required. Requirements: [README](../README.md#requirements).

| Agent | Route |
|---|---|
| Claude Code | [`mishell` marketplace](#claude-code) |
| OpenCode | [`mishell` plugin](#opencode) |

The same content can be chosen on both agents, by bundle or by group:
[pick and choose](#pick-and-choose).

## Claude Code

```bash
claude plugin marketplace add IA-Generative/mishell
claude plugin install mishell-base@mishell     # Fabrique Numérique foundation
claude plugin install mishell-more@mishell     # audit, accreditation, ANSSI, RGAA, Cloud Pi Native (optional)
```

- `marketplace add` only registers the catalogue: no skill is loaded before `install`.
- Then run `/reload-plugins`; `claude plugin list` must show the plugin as `enabled`.
- `IA-Generative/mishell` is the source; `mishell` is the name of the marketplace.
- `--scope local`: this project only, without changing versioned files (default `user`: all your
  sessions; `project`: shared with the team through git).
- Update and removal: [Update](#update) and [Uninstall](#uninstall).

## OpenCode

OpenCode does not read the `mishell` marketplace: it loads the **`mishell` plugin** declared in
`opencode.json` (the project's, or `~/.config/opencode/opencode.json`). Tested with OpenCode 1.18.35:
`opencode debug config` and `opencode debug skill` list the expected skills (no model session).

The simplest way: copy [`opencode.jsonc`](../opencode.jsonc) (at the root of this repository) into the
`opencode.json` of your project. It enables **`mishell-base`** and carries permissions ready to adapt:

```json
{ "plugin": [["mishell@git+https://github.com/IA-Generative/mishell.git", { "groups": ["base"] }]] }
```

- `groups`: `base` (= `mishell-base`), `more` (= `mishell-more` without the
  [external sources](#external-sources)), or single families: `cicd`, `fabnum`, `audit`, `dat`,
  `mirai`, `dso`. Default: `base`.
- `dso` also loads the DSO instructions, the `cpin-*` agents and `/deployer-cpin`.
- The plugin is downloaded into OpenCode's cache, nothing is written in the project. It follows `main`;
  to pin a version, add `#<sha>` after `.git`.
- Restart OpenCode after any change to `opencode.json`. Update and removal: [Update](#update) and
  [Uninstall](#uninstall).
- Skill names are flat under OpenCode: do not load the same skill through two routes
  ([duplicates](#avoid-duplicates)).

## Pick and choose

| Claude Code plugin (`mishell` marketplace) | Content | OpenCode group |
|---|---|---|
| `fabnum-cicd-skills` | 5 CI/CD skills | `cicd` |
| `fabnum-transversal-skills` | 11 cross-cutting skills | `fabnum` |
| `mishell-agent-skills` | 5 audit, 2 DAT and 2 MirAI skills | `audit`, `dat`, `mirai` |
| `mishell-dso` | 3 DSO / Cloud Pi Native skills, instructions, `cpin-*` agents, `/deployer-cpin` | `dso` |
| `etalab-anssi-guides`, `etalab-rgaa` | ANSSI guides; RGAA reference | [no plugin](#external-sources) |

`mishell-base` and `mishell-more` group these plugins. For example, DSO only:

```bash
# Claude Code
claude plugin marketplace add IA-Generative/mishell
claude plugin install mishell-dso@mishell --scope local
```

```json
// OpenCode: opencode.json
{ "plugin": [["mishell@git+https://github.com/IA-Generative/mishell.git", { "groups": ["dso"] }]] }
```

## Cloud Pi Native (DSO)

- Deploy with `/deployer-cpin`. In Claude Code, if the short name is not found (it is not in `claude -p`),
  use `/mishell-dso:deployer-cpin`. The orchestrator can also be started directly:
  `claude --agent mishell-dso:cpin-orchestrateur`.
- [Runbook](runbook-deploiement-cpin.md) and [knowledge base](okf/index.md) (in French).
- The console and debug scripts ship with the `deploiement-cpin` skill. Check the machine with its
  `scripts/doctor.sh`. Automated debug needs Playwright, installed only if you agree to it.

## External sources

`etalab-ia/skills` (ANSSI guides, RGAA) is not copied here and has no OpenCode plugin. Clone it **at
the commit pinned** in [`.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json) and
declare the two folders:

```bash
git clone https://github.com/etalab-ia/skills.git ~/skills/etalab && git -C ~/skills/etalab checkout <sha>
```

```json
// OpenCode: opencode.json (absolute paths)
{ "skills": { "paths": ["/home/<you>/skills/etalab/skills/anssi-guides",
                        "/home/<you>/skills/etalab/skills/rgaa"] } }
```

## Update

A new version reaches you after a change is merged in this repository.

### Claude Code

**First**, if a plugin of an earlier catalogue is still installed, uninstall it: it no longer exists,
and `--prune` skips the dependencies as long as it is there.

| Removed plugin | Replaced by |
|---|---|
| `starter-dso-skills` | `mishell-dso` (installed by `mishell-more`) |
| `mishell-audit`, `mishell-dat`, `mishell-skills` | `mishell-agent-skills` |

```bash
claude plugin uninstall starter-dso-skills@mishell --scope local
```

**Then** reinstall the bundle: `claude plugin update` on a bundle leaves its dependencies, which hold
the skills, at their old version.

```bash
claude plugin marketplace update mishell                            # fetch the new catalogue
claude plugin uninstall mishell-base@mishell --scope local --prune  # same scope as at install
claude plugin install mishell-base@mishell --scope local
```

Same two last commands for `mishell-more`. A plugin installed on its own is updated with
`claude plugin update mishell-dso@mishell --scope local`. Restart Claude Code to apply;
`claude plugin list` shows the version (commit) of each plugin.

### OpenCode

1. A plugin that follows `main` is not refreshed by itself: delete its folder in
   `~/.cache/opencode/packages/` (the one whose name starts with `mishell`).
2. If your `opencode.json` still declares `fabnum-cicd@git+…` or a `skills.urls` entry from an earlier
   version of this repository, replace it with the `mishell` plugin.
3. Restart OpenCode, then check with `opencode debug skill`.

## Uninstall

### Claude Code

```bash
claude plugin uninstall mishell-more@mishell --scope local --prune
claude plugin uninstall mishell-base@mishell --scope local --prune
claude plugin marketplace remove mishell                       # optional
```

- `--scope`: the one used at install (`user` if you did not pass one).
- `--prune` also removes the dependencies installed with the bundle (`fabnum-cicd-skills`, …);
  without it they stay.
- `marketplace remove` forgets the catalogue and its plugins on this machine. To use them again,
  run `marketplace add` and `install` again.

### OpenCode

1. Remove from your `opencode.json` the `mishell` plugin entry and any `skills.paths` that came from here.
2. Restart OpenCode. Nothing else is installed.
3. Optional clean-up: the copy in `~/.cache/opencode/packages/`, and the clone of `etalab-ia/skills`
   if you made one.

## Avoid duplicates

Each skill must be loaded only once. The repositories the skills were taken from still publish them:

- not with `agent-skills@eric-skills` (`IA-Generative/agent-skills`), which holds the same `audit`,
  `dat` and `mirai` skills;
- not with `dnum-mi/starter-kit-opencode` (`dso@starter-kit` or its OpenCode plugin): same DSO skills,
  agents and command;
- not with the plugins of `dnum-mi/fabnum-cicd` or `dnum-mi/transversal-doc`;
- not both as a plugin and by hand (copy or symbolic link) for one agent.

## Pinning

The external sources are **pinned by commit** (`sha` field of
[`.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json)). The skills hosted here follow
`main`, which only changes through a reviewed PR.
