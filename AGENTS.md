# Instructions for an agent working on this repository

This repository **hosts the skills** of its bundles (`skills/<family>/<skill>/`), the DSO agents,
command and permission hook (`dso/`), the OpenCode plugin (`plugin/mishell.js`), the Claude Code
marketplace (`.claude-plugin/marketplace.json`), documentation and tests (`tests/`). Why:
`docs/adr/0001-host-the-skills.md`. Where each file comes from: `sources.json`.

## Invariants

1. **Every external source is pinned by full `sha`**: never a branch, never a tag. Skills hosted here
   follow `main`. `skills/fabnum` is a copy: change it in `dnum-mi/transversal-doc`, not here.
2. **Nothing runs at install time**: no install script. The only hooks are those of `mishell-dso`
   (instructions at session start, permissions of the `cpin-*` agents).
3. **No secrets**, no sensitive internal URL, no person's name in an example.
4. **Delivery by PR.** Never commit directly on `main`: a bundle merged here reaches every machine
   at the next update.
5. The README is for humans and stays short; the detail goes in `docs/`. A piece of information
   lives in **one place only**.
6. **Claude Code and OpenCode are two equal installation agents.** Every installation command given
   for one is given for the other (`claude plugin …` / `opencode.json` block), or the docs say why
   there is no OpenCode equivalent. The detail lives in `docs/installation.md`; no "other agents"
   section and no link to `install.sh`. OpenCode does not read the marketplace: it loads the `mishell`
   plugin, whose `base` and `more` groups hold the same hosted skills as the bundles (a test checks it).
7. **Documentation and comments are written in English.** Skills, and code and documents brought from
   another repository, keep their original language. Skill names stay as published in their original.
8. **DSO agents and commands are written once**, in `dso/opencode/`; `dso/claude/{agents,commands}` and
   `permissions.json` are generated (`node dso/generate-claude.mjs`). Never an `agents/`, `commands/`
   or `hooks/` folder at the root: Claude Code would load it in every plugin. `dso/socle.md` and
   `dso/instructions.md` stay under 10 000 characters (Claude Code truncates beyond).

## Before proposing a PR

```bash
claude plugin validate .
MISHELL_ONLINE=1 MISHELL_CLAUDE=1 MISHELL_OPENCODE=1 node --test tests/*.test.mjs
git status --short
```

Without the variables, only the offline checks run. `MISHELL_ONLINE` verifies the external `sha`;
`MISHELL_CLAUDE` installs the bundles in an isolated Claude Code config (temporary
`CLAUDE_CONFIG_DIR`, no login and no model call); `MISHELL_OPENCODE` does the same for OpenCode with
the plugin of the checkout. `MISHELL_DRIFT=1` (originals) and `MISHELL_LLM=1` (real prompts, costs
model calls and copies credentials under the git-ignored `private/`): see `docs/testing.md`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues of `IA-Generative/mishell` (`gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
