# The Observer

The interface for watching entities live. Without this, every design iteration is blind.

---

## What It Is

The Observer is a browser-based window with two primary panels:

1. **The Terrarium** — A canvas rendering of the entity (an animated sprite/creature) moving and behaving in a small visual environment.
2. **The Internals Log** — A scrolling, chat-like feed showing everything happening inside the entity: perceptions, drive states, decisions made, actions selected, memories retrieved, mood shifts.

The Terrarium shows you *what* the creature is doing. The Internals Log shows you *why*.

```
┌──────────────────────────────────────────────────────────────┐
│  Observer                                              [—][×]│
├────────────────────────────────┬─────────────────────────────┤
│                                │ [perception] noticed: edge  │
│                                │ [drive] curiosity: 0.7 ▲    │
│        ~~                      │ [drive] comfort: 0.4 ▼      │
│       <º )>  ~                 │ [decision] exploring...     │
│        ~~      ·               │ [action] move → northeast   │
│          .  ·    .             │ [affect] valence: +0.3      │
│      ·        .                │ [memory] stored: new area   │
│                                │ [drive] curiosity: 0.6 ▼    │
│                                │ [perception] noticed: object│
│                                │ [decision] investigating... │
│                                │                             │
├────────────────────────────────┴─────────────────────────────┤
│  config: basic_lobster.json  │ tick: 847  │ ▶ running        │
└──────────────────────────────────────────────────────────────┘
```

---

## Why It Matters

This is not a nice-to-have. It is a **core design requirement** for three reasons:

### 1. Iteration Speed

The toolkit is useless if you can't see what a particular assembly of modules actually produces. The Observer closes the loop: configure modules → launch → watch → understand → reconfigure. Without it, you're tuning parameters in the dark.

### 2. The Legibility Test

One of the core principles is *Legibility Without Simplicity* — the entity's behavior should be understandable to observers. The Observer is where that principle is tested. If you watch the Terrarium and can't form a mental model of what the creature is "trying to do," the behavior system needs work. If you can predict its next move sometimes but are surprised other times, the design is working.

### 3. Enjoyment

These are creatures. Watching them live should be **enjoyable**. The Observer is not just a debugger — it is the primary way to experience what you've built. The satisfaction of watching a well-configured entity explore, react, rest, and behave is the reward that drives further development.

---

## The Terrarium

The left panel. A 2D canvas environment where the entity exists as an animated sprite.

### Environment Rendering

- A bounded space (the "terrarium") with simple environmental features: edges, objects, zones, maybe other entities
- The environment itself is defined by the config — different configs can specify different terrarium layouts
- Visual style should be simple and readable — the creature's behavior is the focus, not the graphics

### Creature Rendering

- The entity is represented as an animated sprite with visible behavioral states
- Movement patterns should reflect internal state: purposeful walking vs. idle wandering vs. startled retreat
- The creature's animation should be **legible** — you should be able to glance at it and have a rough sense of what it's doing and how it's "feeling"
- Sprite complexity can range from minimal (a dot with directional movement) to detailed (a multi-frame animated creature) — the system should support both

### What the Terrarium Communicates

At a glance, an observer should be able to read:
- **What** the creature is doing (moving, resting, investigating, avoiding)
- **How** it's doing it (urgently, lazily, cautiously, playfully)
- **Where** its attention is directed (toward an object, toward an edge, toward nothing in particular)

---

## The Internals Log

The right panel. A scrolling feed of the entity's internal events, formatted for human readability.

### Log Categories

Each log entry is tagged with a category so you can mentally filter:

| Tag | Shows |
|---|---|
| `[perception]` | What the entity noticed in its environment |
| `[drive]` | Drive level changes (curiosity ▲, comfort ▼, etc.) |
| `[affect]` | Emotional/mood state shifts |
| `[decision]` | Action selection process — what it chose and (briefly) why |
| `[action]` | The action actually taken |
| `[memory]` | Memory storage or retrieval events |
| `[modulation]` | Parameter changes in modules (neuromodulation events) |

### Log Design Principles

- **Human-readable, not JSON.** The log is for watching, not parsing. Entries should read like a naturalist's field notes, not API responses.
- **Selective, not exhaustive.** Not every internal tick needs a log entry. Log the *interesting* events: state changes, decisions, surprises. A quiet creature should produce a quiet log.
- **Timestamped by tick, not clock.** The entity operates on its own internal clock (tick count), not wall time.

---

## The Config-Driven Workflow

The Observer does not contain the entity's logic. It **visualizes** an entity that is assembled from a config file.

### Workflow

```
1. Write config file (JSON/YAML)
   ↓
2. Launch Observer, point it at the config
   ↓
3. Observer instantiates modules, wires them together
   ↓
4. Entity begins running — Terrarium and Log update live
   ↓
5. Watch, learn, stop, tweak config, relaunch
```

### Config File Structure (Sketch)

The config file specifies **which modules** to load and **how they connect**:

```json
{
  "name": "basic_lobster",
  "environment": {
    "type": "bounded_2d",
    "width": 400,
    "height": 300,
    "features": ["edges", "scattered_objects"]
  },
  "modules": {
    "perception": {
      "type": "simple_proximity",
      "params": { "range": 60, "fov": 120 }
    },
    "drives": {
      "type": "basic_drives",
      "params": {
        "curiosity": { "baseline": 0.5, "decay": 0.01 },
        "comfort": { "baseline": 0.6, "decay": 0.02 }
      }
    },
    "memory": {
      "type": "spatial_memory",
      "params": { "capacity": 100, "decay_rate": 0.005 }
    },
    "action_selection": {
      "type": "drive_weighted",
      "params": { "noise": 0.1 }
    },
    "expression": {
      "type": "sprite_animated",
      "params": { "sprite_sheet": "lobster_basic" }
    }
  },
  "connections": [
    ["perception", "drives"],
    ["perception", "memory"],
    ["drives", "action_selection"],
    ["memory", "action_selection"],
    ["action_selection", "expression"]
  ]
}
```

This is a sketch, not a spec. The actual config schema will emerge as modules are built. The key constraint: **the config is the complete description of an entity assembly.** No hidden wiring.

---

## Technical Direction

- **Stack:** HTML / JavaScript / Canvas (browser-based)
- **Rendering:** Canvas 2D for the Terrarium, DOM for the Internals Log
- **Architecture:** The Observer is a visualization layer that reads from the running entity's event stream. It does not contain entity logic.
- **Entity runtime:** Runs in the same browser context (for now), emitting events that the Observer consumes. Could later be separated into a worker or backend process.

---

## Open Design Questions

- **Playback controls:** Should the Observer support pause, step-forward, speed-up, rewind? (Probably yes, at least pause and speed.)
- **Filtering:** Should the Internals Log be filterable by category? (Probably yes.)
- **Multiple entities:** What does the Observer look like with 2+ entities in the same terrarium?
- **Interaction:** Should the user be able to interact with the terrarium (place objects, poke the creature, add stimuli)? This could be powerful for testing but adds scope.
- **State snapshots:** Should you be able to save and restore the entity's full state at any tick?

---

> [!LLM-CONTEXT]
> The Observer is the primary development and experience tool for this project. When building any module, ensure it emits events that the Observer can consume and display. Every module should be observable — if a module changes state, makes a decision, or processes input, that event should be loggable.
>
> The Observer is **not** the entity. It is a window into the entity. The entity must be able to run without the Observer attached (headless mode), and the Observer must be able to attach to any entity assembly defined by a valid config.
>
> When building Observer components, keep the rendering simple. The creature's behavior is the spectacle, not the graphics.
