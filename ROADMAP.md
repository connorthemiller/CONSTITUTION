# Prototyping Roadmap

What to build first, in what order, and why. The goal is to get a living entity visible in the Observer as fast as possible, then iterate.

---

## Principle: Vertical Slice First

Don't build all the primitives, then all the modules, then the Observer, then assemble. Instead, build the **thinnest possible vertical slice** — one of everything, wired together, producing a visible creature. Then widen from there.

The first creature will be simple. That's the point. A creature with 3 drives and 1 sense that you can watch in a browser window is worth more than 20 perfect parts-bin components with no Observer to run them in.

---

## Phase 0: Foundation

*Build the absolute minimum infrastructure to run and observe an entity.*

### 0.1 — Bounded Value (Primitive)

A number that clamps between min and max. The atom everything else is built on.

```
Inputs: initial, min, max
Methods: set(n), add(n), get() → number
```

Tiny. Trivially correct. First thing in the parts bin.

### 0.2 — Decay Timer (Primitive)

A value that drifts toward a target over time. Used for drives, mood decay, anything temporal.

```
Inputs: value, target, rate
Methods: update(elapsed_ms) → new_value, reset()
```

### 0.3 — Event Bus (Primitive)

A simple pub/sub system. Every module emits events; the Observer and other modules subscribe. This is the nervous system's equivalent of an axon — it connects everything without coupling anything.

```
Methods: emit(category, data), on(category, callback), off(category, callback)
```

All Observer logging comes through the event bus. All inter-module communication comes through the event bus. This is the single most important primitive.

### 0.4 — Drive Manager (Module)

Manages a set of named drives (bounded values with decay timers). Emits events when drives change, cross thresholds, or trigger autonomous action.

```
Inputs: drive config (name, baseline, decay_rate, threshold)
Methods: update(elapsed_ms), satisfy(drive_name, amount), get_state()
Events: drive:changed, drive:threshold, drive:urgent
```

This is a **proven design** from mochi's `creature.py`. Adapt, certify, freeze.

### 0.5 — Mood Deriver (Module)

Computes mood from drive state using valence/arousal mapping. No stored mood — it's always derived.

```
Inputs: drive_state
Methods: get_mood() → { valence, arousal, label }
Events: mood:changed (when derived mood shifts category)
```

### 0.6 — Tick Loop (Primitive)

The entity's internal clock. Calls update() on all modules at a fixed interval. Emits tick events. The Observer syncs its rendering to ticks.

```
Inputs: tick_rate_ms (e.g., 100ms)
Methods: start(), stop(), pause(), set_speed(multiplier)
Events: tick (every interval)
```

### 0.7 — Observer Shell (Module)

The minimal Observer: a browser page split into two panels. Left panel: a canvas with a colored dot that moves. Right panel: a scrolling log that displays events from the event bus.

No sprites yet. No config system yet. Just: *a thing that moves, and a log of why.*

**This is the milestone.** When a dot is moving in a browser window and you can read its drive states ticking in the log beside it — the foundation works.

---

## Phase 1: A Creature That Behaves

*Add enough to make the dot feel like a creature, not a screensaver.*

### 1.1 — Action Selector (Module)

Takes drive state and available actions, selects one. Drive-weighted with noise. Emits decisions.

```
Inputs: drive_state, available_actions
Methods: select() → action
Events: decision:made, decision:inhibited
```

### 1.2 — Simple Environment (Module)

A bounded 2D space with edges and a few objects. The creature has a position and can move.

```
State: width, height, entity_position, objects[]
Methods: move(direction, distance), get_nearby(range) → objects
Events: environment:collision, environment:discovery
```

### 1.3 — Simple Perception (Module)

Checks the environment for nearby objects and produces percepts. Range and field-of-view are tunable parameters (neuromodulation!).

```
Inputs: environment state, entity position
Methods: perceive() → percept[]
Events: perception:noticed, perception:nothing_new
```

### 1.4 — Sprite Renderer (Module)

Replace the dot with an animated sprite. Movement style reflects mood (quick when aroused, slow when fatigued, jittery when anxious).

### 1.5 — Basic Creature Config

The first JSON config file that assembles Phase 0 + Phase 1 modules into a running entity.

**Milestone:** A sprite creature moving around a small environment, exploring objects, with drives ticking and decisions logged. You can watch it and say "it's curious about that thing" or "it's getting tired."

---

## Phase 2: Sensory Experience

*Give the creature real things to perceive.*

### 2.1 — Reading Adapter (Module)

Takes a URL or text, uses LLM to produce a percept (summary, novelty, valence, arousal, salience). The entity can "read" a web article and have an internal reaction.

### 2.2 — Seeing Adapter (Module)

Takes an image, uses a vision model (or LLM with vision) to produce a percept. The entity can "look at" a picture and react.

### 2.3 — Ambient Adapter (Module)

Polls time-of-day, weather API, or other ambient data sources. Produces low-salience background percepts that shift mood. The entity knows it's nighttime, or that it's raining.

### 2.4 — Attention Gate (Module)

Filters percepts based on drive state and salience. Not everything perceived is attended to. A fatigued entity ignores low-salience percepts. A curious entity attends to anything novel.

### 2.5 — Working Memory (Module)

Holds recent percepts and current goals. Limited capacity. Older items fade. This is what the entity is "thinking about right now."

**Milestone:** You can drop a web article into the Observer, watch the reading adapter process it, see the percept pass (or fail) the attention gate, watch drives shift in response, and see the creature's behavior change. The entity *read something and it affected its mood.*

---

## Phase 3: Persistence & Continuity

*Make the entity remember and develop.*

### 3.1 — Episodic Memory (Module)

Stores percepts and events as episodes. Retrieval is context-sensitive (drive state, current percepts influence what gets recalled). Memories decay and transform.

### 3.2 — State Persistence (Module)

Save/load full entity state to JSON. Elapsed time calculation on reload (drives grew while you were away). The entity greets you differently after absence.

### 3.3 — Session Awareness (Module)

The entity knows when a session starts and ends. It can reflect on what happened. It acknowledges time away.

**Milestone:** Close the Observer, come back tomorrow, and the creature remembers yesterday. Its drives grew overnight. It's hungry and curious. It may reference something it read yesterday.

---

## Phase 4 and Beyond

These are visible on the horizon but not specified yet:

- **Expression system** (personality through behavioral tendencies, not prompts)
- **Social module** (interaction with caregiver, eventually with other entities)
- **Video/audio adapters** (watching YouTube, listening to music)
- **Developmental stages** (the entity matures over time, gaining capabilities)
- **Config editor** (visual tool for building entity configs, maybe drag-and-drop later)
- **Multi-entity terrarium** (multiple creatures in one environment)

---

## What This Gets You

After Phase 1, you have a **visible, behaving creature** that you can show someone and they'd say "oh, it's exploring."

After Phase 2, you have a creature that **experiences media** — you can share things with it and watch it react.

After Phase 3, you have a creature with **continuity** — it remembers, it develops, it greets you after absence.

Each phase produces something you can watch, enjoy, and learn from in the Observer. No blind building.

---

> [!LLM-CONTEXT]
> **Build in phase order.** Do not skip ahead to Phase 2 components before Phase 0 is complete and running in the Observer.
>
> **Every component goes through the parts-bin certification** before the next one starts: works, tested, documented, frozen.
>
> **Phase 0.7 (Observer Shell) is the most important milestone.** Until there's a visible, running Observer, nothing else matters. A dot moving on screen with a log of why is the foundation everything else builds on.
>
> When the user asks to build a component, check what phase it belongs to and whether its dependencies are in the parts bin. If not, build the dependencies first.
