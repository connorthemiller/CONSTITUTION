# The Parts Bin

How finished components are built, certified, and preserved so they never need to be rebuilt.

---

## The Problem This Solves

Projects spiral. Code gets rewritten. Refactoring burns time and API credits. The same utility gets reimplemented slightly differently every time it's needed. The fix is not better planning — it is **building things that are actually finished** and then never touching them again.

A finished component is like a brick. You don't redesign the brick when you want a different building. You lay it differently.

---

## The Rule

**A component in the parts bin is frozen.** It does not get edited, refactored, or "improved." If it needs changes, you create a new version as a new component. The old one stays exactly as it is — because other things may depend on it being exactly as it is.

This is not just a convention. It is the core development discipline of this project.

---

## What Goes in the Parts Bin

Components at two size tiers:

### Primitives

Small, single-purpose functions or classes. Trivially correct. Examples:

- A weighted random selector
- A decay/growth timer
- A noise generator (Perlin, simplex, etc.)
- A bounded value (number that clamps between min/max)
- An event emitter
- A ring buffer
- A cooldown timer
- A simple 2D vector math library

Primitives are the atoms. They should be so small that their correctness is obvious.

### Modules

Complete subsystems with clear interfaces. Built from primitives. Examples:

- A spatial memory system
- A drive manager (multiple drives with decay, satisfaction, competition)
- A simple proximity perception system
- A drive-weighted action selector
- A sprite animation controller
- An internals log emitter

Modules are the organs. They are larger but still self-contained — one module, one job, clear inputs and outputs.

---

## The Certification Checklist

A component earns its place in the parts bin when ALL of these are true:

### 1. It works
- It does what it claims to do
- It handles edge cases (empty inputs, zero values, boundary conditions)
- It does not depend on external state or side effects beyond its declared interface

### 2. It is tested
- It has tests that exercise its public interface
- Tests cover normal operation, edge cases, and at least one stress case
- All tests pass

### 3. It is documented
Every component has a header comment or accompanying doc that includes:

```
NAME:        what it's called
PURPOSE:     one sentence — what it does
INPUTS:      what it accepts (types, ranges, constraints)
OUTPUTS:     what it produces
DEPENDENCIES: what other parts-bin components it uses (if any)
EXAMPLE:     a minimal usage example
LIMITATIONS: what it explicitly does NOT do
VERSION:     version number (starts at 1)
```

### 4. It is frozen
- It goes into the parts bin folder
- It does not get edited after that
- If a bug is found, it gets a new version (the old version remains)
- If new features are needed, a new component is created

---

## Folder Structure

```
CONSTITUTION/          ← design philosophy (you are here)
parts-bin/
  primitives/
    weighted-random/
      index.js
      index.test.js
    decay-timer/
      index.js
      index.test.js
    bounded-value/
      index.js
      index.test.js
    ...
  modules/
    spatial-memory/
      index.js
      index.test.js
    basic-drives/
      index.js
      index.test.js
    ...
```

Each component lives in its own folder with its implementation and tests side-by-side. No shared utility folders. No cross-dependencies that aren't declared. Each folder is a self-contained unit.

---

## Versioning

When a component needs to change:

```
parts-bin/
  primitives/
    decay-timer/        ← version 1 (frozen, still works, still used)
      index.js
      index.test.js
    decay-timer-v2/     ← version 2 (new behavior, also frozen once certified)
      index.js
      index.test.js
```

Nothing that depends on v1 breaks. Nothing needs to be refactored. You just start using v2 in new assemblies.

---

## The Anti-Refactoring Principle

Refactoring is the enemy of this project's development process. It burns time, burns API credits, and introduces regressions into working code. The parts bin exists to make refactoring unnecessary:

- **Don't improve working code.** If it passes its tests and does its job, it's done.
- **Don't generalize prematurely.** Build the specific thing you need now. If you need a different thing later, build that too.
- **Don't unify similar components.** Two components that do similar things are fine. Two working bricks are better than one "perfect" brick that took three sessions to refactor.
- **Don't clean up.** Style inconsistencies between components don't matter. Each component is an island.

The only acceptable reason to touch a frozen component is a **correctness bug** — and even then, the fix is a new version, not an edit.

---

## How This Connects to the Toolkit

The parts bin IS the toolkit. The config files described in [Observer](OBSERVER.md) reference parts-bin components by name. When you write:

```json
{
  "perception": { "type": "simple_proximity", ... }
}
```

...that maps to `parts-bin/modules/simple-proximity/`. The Observer loads it, wires it up, and runs it. The component itself doesn't know or care about the Observer, the config system, or the entity it's part of. It just does its job.

---

> [!LLM-CONTEXT]
> **This is the most important operational document for working with this codebase.**
>
> When building components for this project:
> 1. **Check the parts bin first.** Before building anything, check if a primitive or module already exists that does the job.
> 2. **Build to the certification checklist.** Every new component needs: working code, tests, the documentation header, and a clear interface.
> 3. **Keep it small.** If a component is getting complicated, it should probably be split into a primitive and a module that uses that primitive.
> 4. **Never edit a frozen component.** If changes are needed, make a new version.
> 5. **Never refactor.** Do not reorganize, rename, restyle, or "improve" working parts-bin components. The user explicitly does not want this.
> 6. **Declare dependencies.** If a module uses a primitive, that's listed in the DEPENDENCIES field.
>
> The goal is to build components that are finished forever in a single session — small enough to get right the first time, documented enough to understand without re-reading the source, and frozen so they never burn another API call.
