# Host the skills of the bundles in mishell

mishell used to hold no skill: it pinned five repositories of three organisations, two of them on
commits of unmerged branches. The skills, and the whole DSO chain of `starter-kit-opencode` (agents,
command, hooks, console scripts, knowledge base), now live here, so that one PR changes what the
bundles install. ANSSI guides and RGAA stay external and pinned: others maintain them actively.

## Consequences

- The originals are left untouched and keep evolving: `sources.json` and `MISHELL_DRIFT=1` show what
  changed, and changes are taken by hand. `skills/fabnum` stays a copy for now, because it is
  generated from the documentation of `transversal-doc`.
- The repository now ships hooks, scripts and agents, which run on the machines that install the DSO
  plugin. Review before merge is the control.
- Hosted skills follow `main`; only external sources are still pinned by commit.
- OpenCode installs one `mishell` plugin instead of a list of sources.
- The repositories the skills were taken from have no detected licence, and this repository is public.
