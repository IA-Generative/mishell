# mishell

Skill bundles from the IA-Generative team for coding agents, for both
[Claude Code](https://claude.com/claude-code) and [OpenCode](https://opencode.ai). The skills live
[in this repository](#what-is-in-each-bundle), along with the Cloud Pi Native agents and command; only
the ANSSI guides and RGAA come from an external repository, pinned to a commit.

The repository is **public**: no GitHub login is required.

## Requirements

To install a bundle:

- [Claude Code](https://claude.com/claude-code) or [OpenCode](https://opencode.ai) ≥ 1.18 (tested
  with 1.18.35);
- `git`, and access to github.com;
- for DSO with Claude Code: version ≥ 2.1.275;
- for DSO with Claude Code: Node.js ≥ 20.11. Without it the permission hook does not run and the
  `cpin-*` agents have **no guardrail**.

To change a bundle ([CONTRIBUTING.md](CONTRIBUTING.md)):

- [`gh`](https://cli.github.com), logged in: issues and pull requests;
- Node.js, to run the tests (built-ins only, no `npm install`; tested with 24), and the CLI of
  each agent you check. A model per agent only for `MISHELL_LLM`
  ([docs/testing.md](docs/testing.md)).

## Install

Each step builds on the previous one. Open the one you need.

### 1. The essentials: working principles

Four short principles based on a post by Karpathy
([third-party repository](https://github.com/multica-ai/andrej-karpathy-skills), outside the bundles).

<details>
<summary>Commands</summary>

&nbsp;

```bash
# Claude Code
claude plugin marketplace add multica-ai/andrej-karpathy-skills
claude plugin install andrej-karpathy-skills@karpathy-skills --scope local
```

Optional: a complete development method (TDD, debugging, review). Take only one of the two, they
overlap: [`mattpocock/skills`](https://github.com/mattpocock/skills) (pick and choose) or
[`obra/superpowers`](https://github.com/obra/superpowers) (chained).

```bash
# Claude Code
claude plugin install mattpocock-skills@claude-plugins-official --scope local
# or
claude plugin install superpowers@claude-plugins-official --scope local
```

OpenCode commands, reviewed commits and licences: [docs/external-sources.md](docs/external-sources.md).

</details>

### 2. Starting a project: `mishell-base`

The Fabrique Numérique foundation: front end with Vue and the French design system (VueDsfr), back
end, REST API, CI/CD, deployment.

![Demo: from an intention to a running app with mishell-base and OpenCode](docs/assets/mishell-base-demo.gif)

The app built in this demo: [IA-Generative/mishell-demo](https://github.com/IA-Generative/mishell-demo).

<details open>
<summary>Commands</summary>

&nbsp;

```bash
# Claude Code
claude plugin marketplace add IA-Generative/mishell
claude plugin install mishell-base@mishell --scope local
```

**OpenCode**: copy [opencode.jsonc](opencode.jsonc) into your `opencode.json`. `mishell-base` is
enabled there by default; details in [docs/installation.md](docs/installation.md#opencode).

`--scope local` means this project only, without changing any versioned file (default `user`: all
your sessions; `project`: shared with the team through git).

</details>

### 3. The project grows: `mishell-more`

Audits (pen-test, red-team, RAG), DAT security accreditation files, MirAI, DSO / Cloud Pi Native,
ANSSI guides, RGAA.

![Demo: deploying an app on Cloud Pi Native with the DSO skills and OpenCode](docs/assets/mishell-dso-demo.gif)

The app deployed in this demo: [IA-Generative/translate-rt](https://github.com/IA-Generative/translate-rt).

The steps follow the [DSO runbook for deploying on Cloud Pi Native](docs/runbook-deploiement-cpin.md) (in French).

<details>
<summary>Commands</summary>

&nbsp;

```bash
# Claude Code
claude plugin install mishell-more@mishell --scope local
```

```json
// OpenCode: opencode.json (ANSSI guides and RGAA: see docs/installation.md)
{ "plugin": [["mishell@git+https://github.com/IA-Generative/mishell.git",
              { "groups": ["base", "more"] }]] }
```

`mishell-more` includes DSO: its instructions load in every session, with `/deployer-cpin` and its
agents. Only one family, for example the DSO skills: [pick and choose](docs/installation.md#pick-and-choose).

</details>

## What is in each bundle

| Bundle | Folder | Content | Taken from |
|---|---|---|---|
| `mishell-base` | [`skills/cicd`](skills/cicd) | 5 `fabnum-cicd-*` skills: pipelines, releases, git hooks, Helm, credentials | `dnum-mi/fabnum-cicd` |
| `mishell-base` | [`skills/fabnum`](skills/fabnum) | 11 `fabnum-*` skills: conventions, code style, stack, front end with the French design system (**VueDsfr**), server, REST API, deployment | `dnum-mi/transversal-doc` (a copy, still written there) |
| `mishell-more` | [`skills/audit`](skills/audit) | `audit-repo-ouverture`, `audit-pentest-prep`, `audit-redteam`, `audit-rag`, `audit-tool-owui` | `IA-Generative/agent-skills` |
| `mishell-more` | [`skills/dat`](skills/dat), [`skills/mirai`](skills/mirai) | `dat-generation`, `dat-word`, `mirai-check-service-names`, `mirai-smoke-test` | `IA-Generative/agent-skills` |
| `mishell-more` | [`skills/dso`](skills/dso), [`dso`](dso) | `cicd-fabnum`, `helm-chart-cpin`, `deploiement-cpin`; `/deployer-cpin` and its `cpin-*` agents | `dnum-mi/starter-kit-opencode` |
| `mishell-more` | external | [`anssi-guides`, `rgaa`](https://github.com/etalab-ia/skills) | stays in `etalab-ia/skills` |

Commits taken: [`sources.json`](sources.json). None of the first four repositories has a detected
licence.

## To do

State on 2026-12-18.

- [ ] **Tighten the `cpin-*` agent permissions.** Allowed commands let an agent read secret files and,
  by writing a script that another agent runs, execute code without asking:
  [`starter-kit-opencode#57`](https://github.com/dnum-mi/starter-kit-opencode/issues/57).
- [ ] **Settle the licences** of the repositories the skills were taken from ([`sources.json`](sources.json)) with their authors.
- [ ] **Merge the overlapping CI/CD skills**: `cicd-fabnum`, `fabnum-cicd-*` and `fabnum-cicd`.
- [ ] **Decide on `skills/fabnum`**: host it here, or keep copying it from `transversal-doc`.
- [ ] **Run the drift check regularly** (`MISHELL_DRIFT=1`, [docs/testing.md](docs/testing.md)).
- [ ] **OpenCode parity for `etalab-ia/skills`.** ANSSI guides and RGAA have no OpenCode plugin yet
  (see [docs/installation.md](docs/installation.md#external-sources)).
- [ ] **Replay the model tests** (`MISHELL_LLM=1`) after a change of skills, and widen
  `tests/eval_queries.json`.
- [ ] **Review the third-party sources again.** [docs/external-sources.md](docs/external-sources.md)
  was reviewed on 2026-10-30; the Karpathy repository still has no licence.

## Documentation

- [docs/installation.md](docs/installation.md): installation per agent (Claude Code, OpenCode), pick and choose
- [docs/external-sources.md](docs/external-sources.md): recommended development methods
- [CONTRIBUTING.md](CONTRIBUTING.md): change a bundle, update a pin
- [AGENTS.md](AGENTS.md): repository invariants
