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

<!--
TODO: Document your thinking on:
- Working memory vs. long-term storage
- Episodic memory (events) vs. semantic memory (knowledge) vs. procedural memory (how-to)
- Consolidation: how do short-term experiences become lasting?
- Forgetting: is it decay, interference, or active pruning?
- Reconsolidation: do memories change when recalled?
-->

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

<!--
TODO: Document your thinking on:
- Basal ganglia model: competing action plans, winner-take-all selection
- Habit vs. deliberation (model-free vs. model-based)
- Emotional modulation of decisions
- Inhibition: the ability to NOT act
-->

> [!LLM-CONTEXT]
> Action selection should involve competition between multiple candidate behaviors, not a single reasoning chain producing one output. The entity should sometimes inhibit actions — choosing not to speak, not to approach, not to respond — as a meaningful behavioral choice.

---

## Affect & Emotion

*The entity's internal feeling-states and their role in behavior.*

<!--
TODO: Document your thinking on:
- Are emotions represented as dimensions (valence/arousal) or categories?
- How do emotions influence perception, memory, and decision-making?
- Mood vs. emotion (tonic vs. phasic)
- Can the entity's emotional states be read by observers?
-->

---

## Learning & Plasticity

*How the entity changes as a result of experience.*

<!--
TODO: Document your thinking on:
- Hebbian learning: "what fires together wires together"
- Critical periods: are there developmental windows?
- Transfer learning: can skills in one domain bootstrap another?
- The role of sleep/downtime in consolidation
-->

---

## Sources & Influences

<!-- List the specific neuroscience concepts, papers, books, or researchers
that have been most influential in shaping your thinking. -->
