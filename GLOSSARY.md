# mishell

What the IA-Generative team installs on coding agents, and where each skill comes from.

## Language

**Bundle**:
A named set of skills that a user installs in one step.

**Hosted skill**:
A skill whose original is written and changed in mishell.
_Avoid_: imported skill, repatriated skill

**Copied skill**:
A skill present in mishell whose original is still changed in another repository.
_Avoid_: vendored skill, repatriated skill

**External source**:
A repository whose skills are part of a bundle without being present in mishell.
_Avoid_: third-party dependency, upstream

**Pin**:
The exact commit of an external source that a bundle installs.

**Family**:
A folder of `skills/` grouping the skills of one subject.

**Original**:
The file in another repository that a hosted or copied skill was taken from.
