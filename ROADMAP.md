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

## Phase 1.5: Enhanced Interactions ✅

*Make the creature actually do things — eat, investigate, rest, react.*

### 1.5.1 — Direction Resolver (Primitive)

Converts two points into 8-cardinal direction strings. Used by action generation to know *which way* to approach or flee.

### 1.5.2 — Action Generator (Module)

Transforms percepts into available actions. Percept-driven: sees food → generates `approach_food1` and `eat_food1` actions. Sees obstacle → generates `flee_obstacle1`. Always includes baseline actions (explore random, rest).

### 1.5.3 — Creature V2 (Module)

Enhanced orchestrator that handles interaction effects. Eating food removes it from the environment and satisfies hunger. Food respawns after a timer. Fatigue accumulates from movement.

### 1.5.4 — Observer: Mobile-First Layout

Vertical stack layout — terrarium dominates the screen, collapsible bottom panel with log strip and controls. Lobster emoji (🦞) as sprite with mood label traveling underneath. Designed for phone shareability.

**Milestone:** Lobster 🦞 explores, eats food, gets full, rests when fatigued. Food respawns. Mood label visible. Watchable on a phone.

---

## Phase 2: Memory & Interaction

*The creature remembers. The user participates. This is where it stops being a screensaver and starts being a pet.*

Right now the lobster is a reflex machine — it perceives, selects, acts, forgets. Every tick is stateless. Two lobsters with identical configs in identical environments would behave identically. It cannot pass the Chiang Test. Memory is the unlock that makes everything else meaningful.

This phase has two parallel tracks: **memory primitives** (so the creature can learn) and **terrarium interaction** (so the user can play).

### Track A: Memory

#### 2.1 — Episodic Memory (Module)

Stores events as structured episodes — not raw percepts, but compressed summaries of what happened and what it meant.

```
Episode: {
  tick, timestamp,
  event: "ate food1",
  location: { x, y },
  drivesBefore: { hunger: 0.7, ... },
  drivesAfter: { hunger: 0.3, ... },
  mood: "content",
  salience: 0.8
}
```

Episodes decay over time (forgetting curve). High-salience events decay slower. The creature remembers being moved across the terrarium longer than it remembers a routine wander.

```
Methods: record(episode), query({ type?, recency?, salience?, location? }) → episode[], decay(elapsedMs)
Events: memory:recorded, memory:recalled, memory:forgotten
```

#### 2.2 — Associative Map (Primitive)

Location/object → outcome associations. The bridge between "something happened" and "I learned from it."

```
Entry: {
  key: "region:top-left" | "object:food1" | "action:explore",
  association: { valence: 0.6, confidence: 3, lastUpdated: tick }
}
```

Associations strengthen with repeated experience and weaken without reinforcement. After eating food1 three times, the creature develops a positive association with that area. After being dropped in a corner repeatedly, it develops an association with that region (positive if food is nearby, negative if not).

```
Methods: reinforce(key, valence, amount), query(key) → association | null, decayAll(elapsedMs)
```

#### 2.3 — Memory-Informed Action Selection

Wire memory into the creature's tick loop. During action selection:

1. Query episodic memory: "Have I been near this object before? What happened?"
2. Query associative map: "What's my association with this region/object?"
3. Bias action weights based on past experience — positive associations increase approach weight, negative associations increase avoidance weight

This is where behavior *changes over time*. A lobster that's been fed in the top-left corner starts drifting there when hungry, even before it perceives food. A lobster that keeps hitting the obstacle in the center routes around it.

#### 2.4 — Preference Formation

Emergent from 2.1–2.3, but worth naming explicitly. After enough episodic events and associative reinforcement, the creature develops *preferences* — stable biases that persist across sessions.

A preference isn't a config value. It's the accumulated weight of experience. Two lobsters raised in different environments will develop different preferences. This is the beginning of the Chiang Test.

### Track B: Terrarium Interaction

#### 2.5 — Tap-to-Drop Objects

Tap anywhere in the terrarium to place an object. An emoji picker lets the user choose what to drop:

| Emoji | Type | Creature Response |
|-------|------|-------------------|
| 🌿 🍕 🍎 | food | Approach, eat, satisfy hunger |
| 🪨 🔥 ⚡ | obstacle | Avoid, flee |
| ⭐ 🏠 🌸 | landmark | Investigate, satisfy curiosity |

Mechanically: tap handler → emoji picker overlay → `environment.addObject()` with type derived from emoji category. The creature's existing perception and action systems handle the rest — no new creature logic needed, just new environment objects.

Dropped objects persist until eaten (food) or until the user removes them (tap to delete). This makes the user a **participant in the environment**, not just a spectator.

#### 2.6 — Drag and Drop Creature

Pick up the lobster and place it somewhere else. The creature should *know* it was moved.

- **Grab:** Touch/mousedown on lobster → emit `creature:grabbed` → freeze autonomous movement, visual feedback (slight scale-up or glow)
- **Drag:** Update position in real-time as the user drags
- **Place:** Release → emit `creature:placed { from, to, distance }` → creature resumes autonomous behavior
- **Reaction:** Sudden displacement triggers an arousal spike. If memory exists, this is a high-salience episodic event. The creature might become anxious (unfamiliar territory) or curious (new area to explore).

Over time with memory, the creature develops associations with being picked up. If it's always placed near food, being grabbed becomes a positive association. If it's dropped in empty corners, it becomes negative.

#### 2.7 — Creature Naming

Each creature gets a user-assigned name displayed above or below the emoji. This is cosmetic now but becomes structural in Phase 3 when multiple creatures coexist and need to be distinguished. The name should be:

- Editable (tap to rename)
- Stored in creature state (persists across sessions once state persistence exists)
- Visible in the log (entries prefixed with creature name)

**Phase 2 Milestone:** Drop a 🍕 in the corner. The lobster finds it, eats it, remembers. Drop another 🍕 in the same spot. Over time the lobster starts hanging out in that corner when hungry — it *learned*. Pick it up, drop it across the terrarium. It's briefly anxious, then orients itself. You named it. It feels like yours.

---

## Phase 3: Individuality & Social

*Multiple creatures, divergent personalities, social dynamics.*

### 3.1 — Multi-Creature Environment

`SimpleEnvironment` extended to track multiple entities. Each creature has its own position, its own drives, its own memory store. The environment is shared — they perceive the same objects and each other.

```
Methods: addEntity(id), moveEntity(id, direction, distance), getEntitiesNearby(id, range)
Events: environment:entityMoved, environment:entityNearby
```

### 3.2 — Social Perception

Creatures perceive other creatures as a new object type. A nearby lobster is a percept with its own valence and arousal — potentially interesting (curiosity), potentially threatening (comfort), or potentially comforting (if associations are positive).

Social percepts carry richer metadata: the other creature's mood label, its name, its recent action. A curious lobster might approach a content lobster. An anxious lobster might avoid a jittery one.

### 3.3 — Per-Creature Identity

Each creature has:
- A **name** (user-assigned, visible in terrarium and log)
- Its own **episodic memory** (personal history)
- Its own **associative map** (learned preferences)
- Its own **drive config** (potentially different baselines — one lobster is naturally more curious, another more hungry)
- A **visual differentiator** (different emoji, color tint on name label, or subtle sprite variation)

### 3.4 — State Persistence

Save/load full creature state to JSON — drives, memory, associations, name, position. On reload, calculate elapsed time (drives grew while you were away). The creature greets you differently after absence because it remembers the state it was in when the session ended.

```
Methods: serialize() → JSON, deserialize(JSON) → creature state
Events: session:started { elapsed }, session:ended
```

### 3.5 — Chiang Test Validation

Not a module — a design verification. Take two lobsters with identical initial configs. Raise them in different environments (different object placements, different user interactions, different feeding schedules). After sufficient time, their behavior should diverge meaningfully:

- Different location preferences
- Different approach/avoidance biases
- Different arousal baselines (one is calmer, one is more anxious)
- Different reactions to being picked up

If they're still interchangeable, the memory system isn't working deeply enough.

**Phase 3 Milestone:** Two named lobsters in one terrarium. They have different histories. One hangs out near the food corner, the other explores the edges. They notice each other. You can tell them apart by behavior, not just by name. Close the browser, come back tomorrow — they remember.

---

## Phase 4: Sensory Experience

*Give the creature real things to perceive from outside the terrarium.*

### 4.1 — Reading Adapter (Module)

Takes a URL or text, uses LLM to produce a percept (summary, novelty, valence, arousal, salience). The entity can "read" a web article and have an internal reaction.

### 4.2 — Seeing Adapter (Module)

Takes an image, uses a vision model to produce a percept. The entity can "look at" a picture and react.

### 4.3 — Ambient Adapter (Module)

Polls time-of-day, weather API, or other ambient data sources. Produces low-salience background percepts that shift mood. The entity knows it's nighttime, or that it's raining.

### 4.4 — Attention Gate (Module)

Filters percepts based on drive state, memory, and salience. A fatigued entity ignores low-salience percepts. A curious entity attends to anything novel. A creature with positive associations toward a topic pays more attention to related content.

### 4.5 — Working Memory (Module)

Holds recent percepts and current goals. Limited capacity. Older items fade. This is what the entity is "thinking about right now." Interacts with episodic memory — current percepts can trigger recall of related episodes.

**Phase 4 Milestone:** Drop a web article into the Observer. The lobster reads it, reacts, and the experience is stored in episodic memory. Next week you drop a related article — the lobster recalls the first one. Its reaction is informed by history, not just the current percept.

---

## Phase 5 and Beyond

These are visible on the horizon but not specified yet:

- **Expression system** (personality through behavioral tendencies, not prompts)
- **Developmental stages** (the entity matures over time, gaining capabilities)
- **Video/audio adapters** (watching YouTube, listening to music)
- **Environmental complexity** (terrain, weather, day/night cycles in the terrarium)
- **Config editor** (visual tool for building entity configs)
- **Creature breeding/offspring** (combining associative maps and drive configs)

---

## What This Gets You

After Phase 1, you have a **visible, behaving creature** that you can show someone and they'd say "oh, it's exploring."

After Phase 1.5, you have a creature that **interacts with its world** — it eats, investigates, rests, and you can watch it on your phone.

After Phase 2, you have a creature that **remembers and learns** — drop food in a corner, watch it develop a preference. Pick it up, watch it react. It has a name. It feels like a pet.

After Phase 3, you have **multiple creatures with distinct personalities** — raised differently, they behave differently. They persist across sessions. They notice each other. The Chiang Test passes.

After Phase 4, you have creatures that **experience the outside world** — they read articles, react to images, know what time it is. Their memories span media and environment.

Each phase produces something you can watch, enjoy, and learn from in the Observer. No blind building.

---

> [!LLM-CONTEXT]
> **Build in phase order.** Do not skip ahead to Phase 3 components before Phase 2 is complete and running in the Observer.
>
> **Every component goes through the parts-bin certification** before the next one starts: works, tested, documented, frozen.
>
> **Phase 2 has two parallel tracks** (Memory and Interaction). Track B items (tap-to-drop, drag-and-drop) can be built independently of Track A (memory primitives), but the real payoff comes when both exist — interaction events become memorable experiences.
>
> **The Chiang Test is the north star for Phase 3.** If two creatures raised differently don't diverge in behavior, the memory and preference systems need deepening.
>
> When the user asks to build a component, check what phase it belongs to and whether its dependencies are in the parts bin. If not, build the dependencies first.
