# Prototyping Roadmap

What to build first, in what order, and why. The goal is to get a living entity visible in the Observer as fast as possible, then iterate.

---

## Principle: Vertical Slice First

Don't build all the primitives, then all the modules, then the Observer, then assemble. Instead, build the **thinnest possible vertical slice** — one of everything, wired together, producing a visible creature. Then widen from there.

The first creature will be simple. That's the point. A creature with 3 drives and 1 sense that you can watch in a browser window is worth more than 20 perfect parts-bin components with no Observer to run them in.

---

## Phase 0: Foundation ✅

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

## Phase 1: A Creature That Behaves ✅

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

## Phase 2: Memory & Interaction ✅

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

## Phase 3: Individuality & Social ✅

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

### 3.6 — Chiang Test Validation (Not Yet Run)

The structural work is done. What remains is the *empirical* test: raise two creatures differently and verify behavioral divergence. This can be done informally through play — feed one creature in one corner, feed the other elsewhere, and observe over time whether their movement patterns actually diverge. This doesn't need code; it needs observation.

---

## Phase 4: Expression & Communication ✅

*Make internal state visible. A glance should tell you what a creature is feeling, thinking, remembering.*

Phase 3 gave creatures memory, identity, and persistence — but they were opaque. You could read the event log, but you couldn't *glance* at a creature and understand its internal state. Phase 4 makes the invisible visible.

### 4.1 — Behavioral Expression (SpriteRenderer)

Event-driven visual effects layered onto the existing bounce/jitter animations:

| Effect | Trigger | Visual |
|--------|---------|--------|
| Scale pulse | Eating, discovery | 30% size increase, smooth decay |
| Trail | Movement speed > threshold | Species-colored fading dots behind creature |
| Flinch | Grabbed, placed far away | Backward displacement, spring-back |
| Sleepy sway | Mood is "sleepy" | Gentle sinusoidal side-to-side rocking |
| Sparkles | Discovery | Gold particles radiating outward, fading |

Each creature's SpriteRenderer subscribes to events filtered by its own `creatureId`. Effects decay naturally per frame — no timers, no cleanup.

### 4.2 — Bubble Speech

Floating text fragments that surface internal state. Purely algorithmic — no LLM.

A `BubbleSpeech` class subscribes to creature events and maps them to short text pools with priorities (e.g. `creature:grabbed` → "!" at priority 9, `mood:changed` to sleepy → "zzz" at priority 2). Higher priority interrupts lower. A cooldown prevents chatter, bypassed for urgent events (priority ≥ 7). Bubbles fade in, hold, and fade out as white rounded-rect speech bubbles with a triangular tail.

### 4.3 — Creature Journal

Tap a creature to open a journal overlay showing:
- **Header**: species emoji, name, current mood badge
- **Drive bars**: colored fill bars for curiosity, hunger, fatigue
- **Episode log**: formatted episodic memories from most recent to oldest

A `JournalGenerator` class maps grid region keys to readable names ("the top-left corner", "the center") and pattern-matches episode actions to human-readable sentences ("Ate food near the left side", "Was picked up and moved to the center").

### 4.4 — Interaction Model Refactor

The pointer interaction was refactored to distinguish three gestures:
- **Tap** (down + up, no movement): opens journal after 310ms delay
- **Drag** (down + move >5px): picks up creature, existing behavior
- **Double-tap** (two taps within 300ms): opens name input, unchanged

The key change: `pointerdown` on a creature now records a `pendingTap` instead of immediately starting a drag. Only `pointermove` beyond a 5px threshold commits to dragging. This makes tap-to-inspect possible without interfering with drag-to-move.

**Phase 4 Milestone:** Add a creature and watch it explore. You see trail dots behind it as it moves. It eats food — a scale pulse and "yum!" bubble. It discovers something — sparkles and "what's that?". It gets sleepy — gentle swaying and "zzz". Tap it — a journal opens showing its drives, mood, and a narrative of its memories. You can read its life story.

---

## Next Steps (Post–Phase 4)

Phase 4 closed the gap between internal state and external legibility. The creature's body language, speech, and journal make it possible to understand what's happening inside without reading the event log. What's next falls into two categories: **depth** (richer terrarium dynamics) and **reach** (connecting to the outside world).

### Option A: Deepen the Terrarium

Stay inside the terrarium. Make the ecosystem richer before connecting it to anything external.

- **Social behavior beyond approach** — Creatures currently approach each other out of curiosity but don't *do* anything when they meet. Add social actions: one creature could follow another, or they could influence each other's mood (a content creature calms a nearby anxious one). This makes the terrarium feel alive without any external input.
- **Environmental complexity** — Day/night cycle (ambient light changes, creatures get fatigued at night). Terrain zones (a "warm" region vs a "cold" region that affects comfort). Weather events that temporarily change the environment.
- **Richer memory integration** — Creatures currently bias action weights from memory, but they could also *plan*: "I'm hungry, I remember food is usually in that corner, I'll head there directly." Route memory (not just location-valence associations but spatial paths).

### Option C: Developmental Intelligence

Build intelligence modules that grow visibly over a digient's lifespan, informed by octopus cognition. Rather than giving creatures fixed capabilities, add developmental stages where new behaviors emerge as the creature matures — expanding perception range, forming more complex associations, developing social preferences. The goal: a user can watch a digient get smarter over the course of days, not just accumulate memories. This builds on the existing drive/memory infrastructure and aligns with the "Developmental stages" item in Phase 6.

**Open design parameters:**

- **Digient lifespan** — For prototyping, a 2–3 day lifespan may be appropriate to witness a full developmental arc. This is a tunable parameter that needs testing — too short and there's no time for attachment, too long and development is invisible.
- **Deployment** — Fly.io is the leading candidate for hosting a shareable prototype (already in use for other projects). This determines persistence strategy, session management, and whether digients run continuously or on-demand.

### Option B: Sensory Experience (External Perception)

Give creatures sensory adapters that let them perceive things beyond the terrarium walls.

- **Reading Adapter** — Feed a URL/text to a creature. An LLM produces a percept (summary, valence, arousal). The creature "reads" and reacts. High-novelty content excites a curious creature; familiar topics get lower attention.
- **Ambient Adapter** — Time-of-day, weather API. Low-salience background percepts that shift mood over the day. The creature knows it's nighttime.
- **Attention Gate** — Filter incoming percepts by drive state and memory. A fatigued creature ignores low-salience input. A creature with positive associations toward a topic attends more closely.
- **Working Memory** — Limited-capacity buffer of recent percepts and goals. What the creature is "thinking about right now."

---

## Phase 5: Sensory Experience

*Give the creature real things to perceive from outside the terrarium.*

### 5.1 — Reading Adapter (Module)

Takes a URL or text, uses LLM to produce a percept (summary, novelty, valence, arousal, salience). The entity can "read" a web article and have an internal reaction.

### 5.2 — Seeing Adapter (Module)

Takes an image, uses a vision model to produce a percept. The entity can "look at" a picture and react.

### 5.3 — Ambient Adapter (Module)

Polls time-of-day, weather API, or other ambient data sources. Produces low-salience background percepts that shift mood. The entity knows it's nighttime, or that it's raining.

### 5.4 — Attention Gate (Module)

Filters percepts based on drive state, memory, and salience. A fatigued entity ignores low-salience percepts. A curious entity attends to anything novel. A creature with positive associations toward a topic pays more attention to related content.

### 5.5 — Working Memory (Module)

Holds recent percepts and current goals. Limited capacity. Older items fade. This is what the entity is "thinking about right now." Interacts with episodic memory — current percepts can trigger recall of related episodes.

**Phase 5 Milestone:** Drop a web article into the Observer. The lobster reads it, reacts, and the experience is stored in episodic memory. Next week you drop a related article — the lobster recalls the first one. Its reaction is informed by history, not just the current percept.

---

## Phase 6 and Beyond

These are visible on the horizon but not specified yet:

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

After Phase 4, you have creatures that **express themselves** — body language, thought bubbles, and a tappable journal that tells their life story. You can glance at a creature and read its internal state.

After Phase 5, you have creatures that **experience the outside world** — they read articles, react to images, know what time it is. Their memories span media and environment.

Each phase produces something you can watch, enjoy, and learn from in the Observer. No blind building.

---

> [!LLM-CONTEXT]
> **Phases 0–4 are complete.** The terrarium has multiple persistent creatures with memory, drives, social perception, localStorage persistence, behavioral expression (trail, sparkles, flinch, sway, scale pulse), bubble speech, and a tappable creature journal. All code lives in `parts-bin/modules/observer-shell/demo.js` and `observer.html`.
>
> **The Chiang Test has not been formally run.** The structural work is in place (per-creature memory, associative maps, independent drive baselines), but divergent behavior hasn't been empirically validated through extended play.
>
> **Next work should follow the "Next Steps (Post–Phase 4)" section above.** Option A (deepen terrarium — social behavior, environmental complexity, richer memory) and Option B (sensory experience — reading adapter, ambient adapter, attention gate) are the two paths forward.
>
> When the user asks to build a component, check what phase it belongs to and whether its dependencies exist in the current codebase.
