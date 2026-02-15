# Neuroscience

Biological foundations informing the entity's architecture for perception, memory, motivation, and behavior.

This document captures the neuroscience principles being adapted — not replicated — for a digital system. The goal is **functional analogy**, not biological simulation.

---

## Guiding Metaphor

The brain is not a computer. It is a prediction engine embedded in a body, situated in an environment, driven by needs. The useful insights from neuroscience are not about neurons — they are about **organization**: how systems that perceive, remember, decide, and act can be structured so that coherent behavior emerges without a central controller.

---

## Perception

*How the entity takes in and processes information from its environment.*

<!--
TODO: Document your thinking on:
- What constitutes the entity's sensory channels?
- How is raw input filtered into meaningful percepts?
- Is there attentional gating? What controls what the entity notices?
- Predictive processing: does it perceive what it expects, or what surprises it?
-->

> [!LLM-CONTEXT]
> Perception should be active, not passive. The entity should not receive a neutral feed of data — it should attend to things based on internal state (needs, goals, curiosity). Implement attentional filtering wherever raw environment data is processed.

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

<!--
TODO: Document your thinking on:
- What are the entity's basic drives? (curiosity, social connection, competence, safety?)
- Homeostatic regulation: does it have needs that must be maintained?
- Intrinsic vs. extrinsic motivation
- How do drives compete for behavioral control?
- Dopaminergic learning: reward prediction error as a learning signal
-->

> [!LLM-CONTEXT]
> The entity must have internal drives that can produce action without external input. At minimum, implement something analogous to curiosity (seeking novelty/information) and social drive (seeking interaction). These drives should fluctuate based on internal state, not be static parameters.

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
