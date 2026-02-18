# Observer Terrarium — User Manual

A browser-based digital terrarium where small emoji creatures live, explore, eat, remember, grow, and develop personalities over time.

## Getting Started

Open `observer.html` in a browser. You'll see an empty terrarium with a control bar at the bottom.

1. Tap **+ Creature** to add a creature (up to 4).
2. Tap **Start** to begin the simulation.
3. Watch your creature explore, eat, and react to its environment.

The terrarium comes pre-populated with 3 food sources, 1 obstacle, and 1 landmark.

## Controls

| Button | Action |
|--------|--------|
| **Start** | Begin the tick loop |
| **Pause** | Pause/resume the simulation (auto-saves on pause) |
| **1x / 2x / 5x** | Cycle simulation speed |
| **+ Creature** | Add a new creature (max 4, each gets a unique species) |
| **Reset** | Wipe all data and reload from scratch |

## Species

Each creature slot gets a different species emoji:

| Slot | Species | Color |
|------|---------|-------|
| 1 | lobster | #ff6b6b |
| 2 | crab | #ffa502 |
| 3 | shrimp | #ff6348 |
| 4 | squid | #a29bfe |

## Interacting with the Terrarium

### Tap a creature
Opens the **journal** — a panel showing the creature's species, name, developmental stage, current mood, drive levels, and memory log.

### Drag a creature
Press and drag (5px threshold) to pick up and move a creature. The creature reacts with speech ("whoa!") and records the event in memory. Being moved to a new area boosts curiosity.

### Rename a creature
Tap the creature to open its journal, then tap the **pencil icon** next to its name. Type a name (max 12 characters) and press Enter.

### Drop objects
Tap empty space to open the **emoji picker**. Choose an object to place:

| Row | Type | Objects | Effect |
|-----|------|---------|--------|
| Food | food | pizza, apple, herb | Creatures approach and eat these to satisfy hunger. |
| Obstacle | obstacle | rock, fire, lightning | Creatures flee from these. |
| Landmark | landmark | star, house, flower | Creatures investigate these to satisfy curiosity. |

### Remove objects
Tap a user-dropped object to remove it. Built-in environment objects cannot be removed.

## Activity Log

The **"Activity Log"** label at the bottom of the screen toggles the log panel open/closed. The log shows color-coded events:

| Color | Category | What it shows |
|-------|----------|---------------|
| Red | drive | Drive level changes |
| Teal | mood | Mood transitions |
| Green | tick | Tick counter (every 10th tick) |
| Yellow | system | Start/pause/restore messages |
| Purple | decision | Action selection / inhibition |
| Blue | environment | Object discoveries, respawns |
| Light green | perception | Objects perceived |
| Pale yellow | creature | Eating, grabbing, naming, stage changes |
| Pink | memory | Episodes recorded, recalled, forgotten |
| Cyan | terrarium | Objects dropped/removed by user |

The log retains the most recent 100 entries.

## Creature Behavior

### Drives

Each creature has three drives that decay toward 1.0 over time:

| Drive | Baseline | Decay Rate | What satisfies it |
|-------|----------|------------|-------------------|
| **Curiosity** | ~0.5 | 0.02/s | Exploring, investigating landmarks |
| **Hunger** | ~0.3 | 0.015/s | Eating food |
| **Fatigue** | ~0.0 | 0.005/s | Resting |

Drive baselines vary per creature by up to 15%, giving each creature a unique personality.

### Moods

Mood is derived from drive state and expressed below the creature's emoji:

| Mood | Condition |
|------|-----------|
| **curious** | High arousal, positive valence |
| **anxious** | High arousal, negative valence |
| **content** | Medium arousal, positive valence |
| **neutral** | Medium arousal, negative valence |
| **relaxed** | Low arousal, positive valence |
| **sleepy** | Low arousal, negative valence |

### Actions

The creature autonomously selects actions based on drive urgency and what it perceives:

- **approach** — Move toward food, landmarks, or other creatures
- **eat** — Consume food (satisfies hunger, food respawns after 15s)
- **investigate** — Examine a landmark (satisfies curiosity)
- **flee** — Move away from obstacles
- **explore_random** — Wander in a random direction
- **rest** — Stay still (reduces fatigue)
- **recall** — Move toward a remembered region where a drive was previously satisfied

### Speech Bubbles

Creatures speak in short phrases triggered by events, with priority levels:

| Priority | Trigger | Example phrases |
|----------|---------|-----------------|
| 9 | Grabbed by user | "!", "whoa!" |
| 8 | Placed far away | "where am I?", "new place" |
| 8 | Stage transition | "growing up!", "all grown up" |
| 7 | Ate food | "mmm", "yum!", "tasty" |
| 6 | Discovered something new | "what's that?", "new!" |
| 5 | Noticed food nearby | "ooh!", "food!" |
| 4 | Noticed another creature | "oh?", "hello?" |
| 3 | Hungry | "hungry...", "food?" |
| 3 | Anxious mood | "uneasy...", "hmm" |
| 2 | Sleepy mood | "zzz", "tired..." |
| 2 | Recalling familiar area | "home...", "I like here" |

Higher priority overrides lower. A cooldown prevents spam (bypassed for priority 7+).

## Visual Effects

- **Bounce** — Happy creatures bob up and down
- **Jitter** — Anxious creatures shake
- **Sway** — Sleepy creatures drift side to side
- **Trail dots** — Moving creatures leave a fading trail in their species color
- **Sparkles** — Gold particles burst on discoveries
- **Scale pulse** — Brief zoom on eating or discovering
- **Flinch** — Small recoil when grabbed or placed far

## Memory

Each creature has two memory systems:

### Associative Map
Links locations and object types to positive or negative associations. Reinforced by experience, decays over time. When a drive is high, the creature may recall a region where that drive was previously satisfied and navigate toward it.

### Episodic Memory
A log of significant events (up to 200). Each episode records the action, location region, mood, and drive changes. Low-salience episodes (routine wandering) are filtered out. Episodes decay over time — high-salience memories last longer.

### Journal
Tap a creature to view its journal. The journal shows:
- **Header** — Species emoji, name (with rename button), stage badge, mood
- **Drive bars** — Visual bars for curiosity, hunger, and fatigue
- **Memory entries** — Recent episodes formatted as readable sentences (e.g., "Ate food near the top-left corner", "Grew into a juvenile")

## Developmental Stages

Creatures grow through three life stages based on age:

| Stage | Age | Duration at 1x | Sprite Size |
|-------|-----|-----------------|-------------|
| **Hatchling** | 0–3,000 ticks | 0–5 minutes | 75% |
| **Juvenile** | 3,000–18,000 ticks | 5–30 minutes | 88% |
| **Adult** | 18,000+ ticks | 30+ minutes | 100% |

At higher speed multipliers (2x, 5x), ticks fire faster, so creatures develop proportionally faster.

### Learning Rate

Stage determines how quickly creatures form associations and how erratically they behave:

| Parameter | Hatchling | Juvenile | Adult |
|-----------|-----------|----------|-------|
| Reinforcement amount | 0.4 (fast learner) | 0.3 | 0.2 (settled) |
| Action noise | 0.3 (erratic) | 0.2 | 0.1 (predictable) |

Hatchlings learn associations twice as fast as adults and move more randomly. Adults have stable, predictable personalities.

### Habituation

Creatures get bored of familiar objects. Each interaction with an object reduces its novelty for that creature using the formula:

```
factor = 1 / (1 + interactionCount * 0.5 * stageMultiplier)
```

| Stage | Multiplier | Effect |
|-------|------------|--------|
| Hatchling | 0.3 | Everything stays exciting longer |
| Juvenile | 0.6 | Moderate habituation |
| Adult | 1.0 | Gets bored of familiar objects quickly |

### Stage Transitions

When a creature transitions to a new stage:
- A speech bubble appears ("growing up!" or "all grown up")
- The activity log records the transition
- A milestone memory is recorded in episodic memory
- The journal badge updates (e.g., "juvenile - 12m")

## Persistence

The terrarium auto-saves to `localStorage` every 30 seconds while running, on pause, and on page close.

When you return:
- All creatures are restored with their drives, memories, names, and age
- Elapsed real time (capped at 60 minutes) is applied to drive decay, memory decay, and aging
- Creatures that were away long enough may have grown to a new stage
- Food that was eaten continues its respawn timer

Existing saves from before developmental stages (version 1) are migrated automatically — all creatures default to adult stage so they don't regress.

Use the **Reset** button to wipe all saved data and start fresh.

## Environment Layout

The default terrarium contains:

| Object | Position | Type |
|--------|----------|------|
| Pizza | Top-left (15%, 15%) | Food |
| Pizza | Top-right (85%, 15%) | Food |
| Rock | Center (50%, 50%) | Obstacle |
| Star | Bottom-right (85%, 85%) | Landmark |
| Pizza | Bottom-left (15%, 85%) | Food |

The environment is divided into a 4x4 grid of regions for memory purposes. Creatures remember which regions had food, landmarks, or positive experiences.

## Serving

The terrarium is a static HTML+JS application. Open `observer.html` directly in a browser, or serve it with any static file server. See `SERVER.md` for a simple Python server option.
