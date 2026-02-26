# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

Design philosophy and architectural blueprint for building digital creatures ("digients"). This is primarily a **design document directory**, not a codebase -- but it includes a `parts-bin/` of frozen, certified JavaScript components and a working Observer (browser-based terrarium).

## Commands

### Run the Observer (the main demo)

```bash
cd parts-bin/modules/observer-shell
python serve.py
# Opens at http://localhost:8000/observer.html
# Also shows LAN IP for mobile testing
```

Or: `npm start` from the same directory.

### Run tests

Each parts-bin component has its own Jest tests. Run from the component's directory:

```bash
cd parts-bin/primitives/bounded-value
npx jest
```

```bash
cd parts-bin/modules/drive-manager
npx jest
```

There is no project-wide test runner. Tests are per-component by design.

## Architecture

### Parts Bin (`parts-bin/`)

The actual implementation code. Two tiers of frozen, certified components:

- **Primitives** (`parts-bin/primitives/`): Small, single-purpose atoms -- BoundedValue, DecayTimer, EventBus, TickLoop, DirectionResolver
- **Modules** (`parts-bin/modules/`): Complete subsystems built from primitives -- DriveManager, MoodDeriver, ActionSelector, ActionGenerator, SimpleEnvironment, SimplePerception, SpriteRenderer, Creature, CreatureV2, ObserverShell
- **Configs** (`parts-bin/configs/`): JSON assembly files that wire components into running entities

Each component lives in its own folder with `index.js`, `index.test.js`, and `package.json`. Components are CommonJS (`type: "commonjs"`), tested with Jest.

### Observer Shell (`parts-bin/modules/observer-shell/`)

The living demo. `observer.html` + `demo.js` contain the full terrarium: multiple creatures with drives, memory, mood, perception, behavioral expression (trails, sparkles, flinch, sway), bubble speech, drag interaction, creature journal, and localStorage persistence. Phases 0-4 of the roadmap are implemented here.

### Design Documents (root `.md` files)

Define how to build modular, developmental digital entities. Other projects (Mochi, future creature projects) implement these ideas. Start with `CORE_PHILOSOPHY.md` for principles, `ROADMAP.md` for build order, `PARTS_BIN.md` for component discipline.

## Critical Rules

1. **Never edit a frozen parts-bin component.** If changes are needed, create a new version (e.g., `decay-timer-v2/`). The old version stays untouched.
2. **Never refactor working components.** No reorganizing, renaming, restyling, or "improving." This saves API credits and prevents regressions.
3. **Check the parts bin before building.** Reuse existing components.
4. **Build to the certification checklist** (defined in `PARTS_BIN.md`): working code, tests, documentation header (NAME/PURPOSE/INPUTS/OUTPUTS/DEPENDENCIES/EXAMPLE/LIMITATIONS/VERSION), clear interface.
5. **Preserve `> [!LLM-CONTEXT]` blocks** when editing docs -- they contain deliberate instructions for AI collaborators.
6. **This is a design directory.** Don't add implementation code to root-level docs. Code goes in `parts-bin/`.

## Model Tier System

See `AI_USAGE.md` for full details. The short version:
- **Opus**: Architecture, design decisions, ambiguous problems
- **Sonnet**: Clear-spec implementation, volume building
- **Haiku**: Formatting, quick lookups, mechanical tasks

Actively suggest tier-downs. If the spec is clear enough for Sonnet, say so.

## Current Status

Phases 0-4 complete. Phase 5 (sensory experience -- reading adapter, ambient adapter, attention gate, working memory) is next. The Chiang Test (raising two identical creatures differently to verify behavioral divergence) has not been formally validated.

## Key Concepts

- **Chiang Test**: Two identical entities raised differently should diverge meaningfully
- **Event Bus**: All inter-module communication and Observer logging flows through pub/sub events
- **Drives**: Internal motivations (hunger, curiosity, fatigue, comfort) that decay over time and produce behavior
- **Percepts**: Structured sensory input units with valence, arousal, salience
- **Ticks**: Entity's internal clock cycles; all modules update per tick
