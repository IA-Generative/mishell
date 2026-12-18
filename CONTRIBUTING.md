# Contributing

The skills are hosted here ([`skills/`](skills)), except those of an external source, which are
proposed in their own repository.

| You want to… | Do |
|---|---|
| report a broken bundle or a skill that does not load | open an issue, with the command you typed and the output of `claude plugin list` |
| add or change a hosted skill | a PR on `skills/<family>/<skill>/` (below) |
| change a `fabnum-*` skill of `skills/fabnum` | change it in `dnum-mi/transversal-doc`, where it is generated, then copy it here |
| change a DSO agent or command | edit `dso/opencode/`, then `node dso/generate-claude.mjs` |
| change an external source | a PR that changes its `sha` |

## Propose a PR

1. Use a dedicated branch, never commit on `main`.
2. A new skill: folder name = `name` in its `SKILL.md`, unique in the repository. A new family
   (`skills/<family>/`) is also declared in [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json)
   and in [`plugin/mishell.js`](plugin/mishell.js).
3. An external source is pinned by full `sha` (40 characters). Before adding one: read its whole
   `SKILL.md`, check that it runs nothing external at install time, and record its licence in
   [docs/external-sources.md](docs/external-sources.md).
4. In the PR: what changes in the bundle. A PR that touches a hook, a script or an agent permission
   says so: it runs on the machines that install the bundle.
5. Check:
   ```bash
   claude plugin validate .
   MISHELL_ONLINE=1 MISHELL_CLAUDE=1 MISHELL_OPENCODE=1 node --test tests/*.test.mjs
   ```
   The second check installs the bundles on both agents (temporary configs, without touching yours).
   Whether the skills are actually *used* is checked separately, with a real model: see
   [docs/testing.md](docs/testing.md).

## Take a change from an original

[`sources.json`](sources.json) records where each file comes from. `MISHELL_DRIFT=1` lists the
originals that changed since. Take what you want by hand (the files here were adapted, so do not
overwrite them blindly), then move the `sha` of that source.
