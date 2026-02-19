# Neuroscience

Biological foundations informing the entity's architecture for perception, memory, motivation, and behavior.

This document captures the neuroscience principles being adapted — not replicated — for a digital system. The goal is **functional analogy**, not biological simulation.

---

## Guiding Metaphor

The brain is not a computer. It is a prediction engine embedded in a body, situated in an environment, driven by needs. The useful insights from neuroscience are not about neurons — they are about **organization**: how systems that perceive, remember, decide, and act can be structured so that coherent behavior emerges without a central controller.

---

## Perception

*How the entity takes in and processes information from its environment.*

### Sensory Channels

A biological creature has eyes, ears, skin. This entity has **input adapters** — modules that translate real-world media into percepts the entity can process. Each adapter is a parts-bin component that converts a specific kind of input into a standardized percept format.

Planned sensory channels:

| Channel | Raw Input | What the Entity "Experiences" |
|---|---|---|
| **Reading** | Web articles, text documents | Content, topic, sentiment, novelty relative to existing knowledge |
| **Seeing** | Images (photos, art, diagrams) | Visual description, objects, mood/tone, aesthetic qualities |
| **Watching** | YouTube videos, video clips | Temporal narrative, visual content, audio tone, pacing |
| **Listening** | Audio, music, speech | Rhythm, tone, content (if speech), emotional quality |
| **Ambient** | Time of day, weather APIs, news feeds | Background environmental context that shifts mood and attention |

Each channel is an **adapter module** — it takes raw media and produces a structured percept. The entity never sees the raw HTML of a web article or the pixel data of an image. It experiences a *processed impression*, just as a human doesn't experience photons but experiences "a red ball."

### The Percept Format

All sensory channels produce percepts in a common format so the rest of the system doesn't need to know which sense generated them:

```
{
  "source": "reading" | "seeing" | "watching" | "listening" | "ambient",
  "summary": "short description of what was perceived",
  "content": "longer processed content (LLM-generated interpretation)",
  "novelty": 0.0-1.0,    // how new/surprising is this relative to memory
  "valence": -1.0-1.0,   // emotional tone (negative to positive)
  "arousal": 0.0-1.0,    // how stimulating/activating
  "salience": 0.0-1.0,   // how relevant to current drives
  "timestamp": tick
}
```

This is the interface contract between perception modules and the rest of the system. Any adapter that produces a valid percept can be plugged in.

### Attentional Gating

Not everything perceived is attended to. Attention is controlled by:

- **Drive state:** A curious entity attends to novel percepts. A socially hungry entity attends to communication. A fatigued entity attends to very little.
- **Salience:** Percepts with high salience (relevant to current drives or goals) pass through the gate. Low-salience percepts are registered but not deeply processed.
- **Surprise:** Percepts that violate expectations get attention regardless of drive state. This is the "startle" pathway.

### How Sensory Experience Works in Practice

Giving the entity a web article to read is not "sending it text." It is:

1. The **reading adapter** processes the article (via LLM summarization)
2. The adapter produces a percept with novelty, valence, arousal, and salience scores
3. The **attention gate** checks whether the percept passes given current drive state
4. If attended to, the percept enters **working memory** and affects drives (curiosity may decrease if satisfied, or increase if the article raises new questions)
5. The entity **reacts** — it may express interest, boredom, confusion, or excitement based on the percept's qualities and its current state

The same article given to the same entity at different times (different drive states) could produce very different reactions. This is the hallmark of genuine perception vs. input processing.

<!--
TODO: Still to figure out:
- How does the LLM actually process images/video? Vision models? Pre-processing pipelines?
- What's the latency budget for perception? Real-time vs. batch?
- Can the entity request sensory input? ("I want to see something new")
-->

> [!LLM-CONTEXT]
> Perception should be active, not passive. The entity should not receive a neutral feed of data — it should attend to things based on internal state (needs, goals, curiosity). Implement attentional filtering wherever raw environment data is processed.
>
> All sensory adapters must produce percepts in the common format defined above. This is the interface contract. An adapter that doesn't produce `novelty`, `valence`, `arousal`, and `salience` fields is not a valid perception module.
>
> When building a sensory adapter, the LLM is used to generate the *entity's interpretation* of the input — not an objective summary. The entity's current state (drives, mood, memories) should influence how it interprets what it perceives.

---

## Memory

*How the entity stores, retrieves, and is shaped by experience.*

### Proven Memory Architecture

Two complementary systems, implemented and tested through Phases 2–4:

**Episodic memory** stores events as compressed episodes — not raw percepts, but summaries of what happened, where, and what it meant. Each episode records the action, location, drive state before and after, mood, and a salience score. High-salience events (being grabbed, discovering something new) are encoded more strongly. Episodes decay over time following a forgetting curve — routine events fade, significant ones persist.

**Associative map** stores location/object → outcome associations. The bridge between "something happened" and "I learned from it." After eating food in the top-left corner three times, the creature develops a positive association with that region. Associations strengthen with repeated experience and weaken without reinforcement. This is the substrate of preference formation — stable biases that emerge from accumulated experience, not from configuration.

### How Memory Shapes Behavior

During action selection, the creature queries both systems:
1. Episodic memory: "Have I been near this object before? What happened?"
2. Associative map: "What's my association with this region/object?"
3. Action weights are biased by past experience — positive associations increase approach, negative associations increase avoidance.

A creature that's been fed in one corner drifts there when hungry, even before perceiving food. A creature that keeps hitting an obstacle routes around it. Memory is what makes behavior change over time — without it, the creature is a reflex machine.

### Forgetting and Decay

Memory is not a database. Episodic memories decay over time (salience-weighted — mundane events fade faster). Associative strengths weaken without reinforcement. This is a feature: it prevents the creature from being paralyzed by accumulated history and allows preferences to shift as the environment changes. Forgetting is active pruning, not storage failure.

> [!LLM-CONTEXT]
> Memory is not a database. Retrieval should be context-sensitive (what's relevant now), state-dependent (affected by current drives/mood), and reconstructive (memories may shift over time). Prefer systems where memory degrades and transforms over systems where it is perfectly preserved.

---

## Motivation & Drive

*What makes the entity act without being prompted.*

### Proven Drive Model

Multiple prototypes (mochi, companion) have tested and validated a drive-based architecture. This is settled design, not speculation:

**Core drives** (tested, all prototypes):
- **Hunger** — Need for input/stimulation. Grows over time. Satisfied by sensory experience.
- **Fatigue** — Need for rest/consolidation. Grows with activity. Satisfied by idle time.
- **Social contact** — Need for interaction. Grows with absence. Satisfied by engagement with caregiver.
- **Curiosity** — Need for novelty. Grows when environment is static. Satisfied by new percepts.
- **Comfort** — Need for safety/familiarity. Drops when environment changes rapidly. Restored by routine.

**How drives work:**
- Each drive is a **bounded value** (0.0–1.0) that decays toward a need state over time
- **Time decay is the heartbeat** — drives grow between sessions, creating the feeling that the entity *needs* you when you return
- **Mood is derived from drives**, not stored independently. A creature with high curiosity and low fatigue feels "excited." One with high fatigue and low social contact feels "lonely-tired."
- Drives **compete** for behavioral control — the most urgent drive biases action selection

### The Time Decay Heartbeat

This is the single most important mechanism in the system. Between sessions:

```
elapsed_hours = (now - last_update) / 3600
drive.value += drive.decay_rate * elapsed_hours
drive.value = clamp(drive.value, 0.0, 1.0)
```

When the entity is "greeted" after absence, it acknowledges the time gap. This is what makes it feel alive — it experienced the passage of time (in the form of growing needs) even when no one was watching.

### Autonomous Action Triggers

Drives don't just wait to be satisfied — they trigger behavior at thresholds:

- Curiosity > 0.8 → entity seeks novel percepts on its own
- Social contact > 0.7 → entity initiates interaction
- Fatigue > 0.9 → entity becomes sluggish, may "rest"

This produces **endogenous activity** — the CPG pattern from the STG. The entity does things because it needs to, not because it was asked.

<!--
TODO: Still to figure out:
- Dopaminergic learning: should drive satisfaction produce a reward signal that shapes future behavior?
- Can new drives emerge through development, or is the drive set fixed?
- How do drives interact with sensory channels? (Does curiosity specifically seek "reading" vs. "seeing"?)
-->

> [!LLM-CONTEXT]
> The drive model described above is **proven and settled.** Use it as the starting architecture. Drives are bounded values with time decay, mood is derived from drive state, and threshold-triggered autonomous actions produce endogenous activity.
>
> The entity must have internal drives that can produce action without external input. At minimum, implement curiosity (seeking novelty/information) and social drive (seeking interaction). These drives should fluctuate based on internal state, not be static parameters.

---

## Decision & Action Selection

*How the entity chooses what to do.*

### Drive-Weighted Competition

Action selection follows a basal ganglia–inspired model: multiple candidate actions compete, weighted by drive state, and the winner is selected with noise.

The pipeline:
1. **Action generation** — Perception produces percepts; the action generator transforms percepts into candidate actions (see food → generate `approach_food`, `eat_food`; see obstacle → generate `flee`). Baseline actions (explore, rest) are always available.
2. **Weight assignment** — Each candidate action is scored by its relevance to current drive state. A hungry creature weights `eat_food` highly; a curious creature weights `investigate`. Memory biases are added — positive associations increase weight, negative associations decrease it.
3. **Selection with noise** — The highest-weighted action usually wins, but noise prevents deterministic behavior. A creature occasionally does something suboptimal because its drives are in tension, not because it made an error.
4. **Inhibition** — Not acting is a valid outcome. A fatigued creature may inhibit exploration. A cautious creature may suppress approach toward a novel object. Inhibition is a behavioral choice, not a system failure.

This produces visible internal tension: a creature torn between curiosity and comfort hesitates, approaches, retreats, then commits. Observers read this as deliberation. It's the emergent product of competing drives, not a scripted animation.

> [!LLM-CONTEXT]
> Action selection should involve competition between multiple candidate behaviors, not a single reasoning chain producing one output. The entity should sometimes inhibit actions — choosing not to speak, not to approach, not to respond — as a meaningful behavioral choice.

---

## Affect & Emotion

*The entity's internal feeling-states and their role in behavior.*

### Valence/Arousal Mood Derivation

Mood is not stored independently — it is **derived from drive state** every tick using a two-dimensional model:

- **Valence** (negative to positive) — Computed from drive satisfaction. A creature with well-satisfied drives has positive valence; one with urgent unmet needs has negative valence.
- **Arousal** (low to high) — Computed from drive urgency and recent events. High curiosity or recent surprises produce high arousal; fatigue and routine produce low arousal.

The two dimensions map to mood labels: high valence + high arousal = "excited"; low valence + low arousal = "lonely-tired"; high valence + low arousal = "content"; low valence + high arousal = "anxious."

### How Affect Influences the System

Mood is not cosmetic. It feeds back into perception, memory, and action selection:

- **Perception** — Arousal widens or narrows the attention gate. A highly aroused creature notices more; a sluggish one filters aggressively.
- **Memory** — Events experienced during high-arousal states are encoded with higher salience and decay more slowly. Emotional memories persist.
- **Action selection** — Mood biases the competition. An anxious creature weights safety-seeking actions higher. A content creature is more tolerant of novelty.
- **Expression** — Mood drives the behavioral animation layer (sleepy sway, sparkles, trail speed) and bubble speech. The creature's emotional state is legible to observers at a glance.

---

## Learning & Plasticity

*How the entity changes as a result of experience.*

### Developmental Learning

Learning follows the octopus model: **act → experience outcome → update biases.** The creature doesn't simulate deeply or pre-plan — it explores, encounters consequences, and adjusts. This produces intelligence that feels natural rather than calculated.

The reinforcement loop: every action that satisfies or frustrates a drive updates the associative map. Eating food in a location strengthens the positive association with that region. Being displaced to an empty area creates a negative association. Over many cycles, the creature develops a behavioral landscape — a map of the world colored by experience.

### Plasticity Windows

Early-life plasticity should be high — a young digient's learning rate is elevated, making first experiences disproportionately formative. As the creature matures, learning rates decrease. This has two effects:

1. **Early divergence** — Two digients with different early experiences diverge quickly, because first impressions carry heavy weight. This amplifies the Chiang Test.
2. **Personality stabilization** — Older digients have more settled preferences. They can still learn, but change is gradual rather than dramatic. This creates the feeling of a formed character.

The octopus precedent: octopuses live 1–3 years and must learn everything within that window. Evolution favored fast adaptation over inherited knowledge. For digients with short prototype lifespans, the same principle applies — strong early plasticity maximizes the observable development within a compressed timeline.

### Consolidation

Rest and downtime serve a function. When the creature's fatigue drive triggers rest behavior, the system has an opportunity for memory consolidation — strengthening high-salience associations, pruning low-salience episodes, and stabilizing learned preferences. Downtime is not dead time; it's when learning solidifies.

---

## Sources & Influences

**The stomatogastric ganglion (STG)** — Eve Marder's research on the lobster/crab STG. The primary biological reference for this project's modular architecture. Key lessons: degeneracy (many parameterizations produce equivalent behavior), neuromodulation (context changes circuit behavior without rewiring), and CPG patterns (endogenous activity without external input). See [STOMATOGASTRIC.md](STOMATOGASTRIC.md) for the full treatment.

**Octopus cognition** — A second biological reference, complementary to the STG. Where the STG demonstrates modular circuit design, octopuses demonstrate how intelligence emerges from short-lived, embodied creatures without inherited social knowledge. Key lessons adapted for digient design: distributed control (semi-autonomous subsystems proposing actions to a lightweight arbitrator), developmental learning (action → outcome → updated biases rather than deep planning), curiosity as intrinsic motivation (exploration without immediate reward), rapid adaptation within short lifespans (high early-life plasticity, fast learning rates), and expressive embodiment (internal state made visible through behavior, not narration).
