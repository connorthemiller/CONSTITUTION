# Core Philosophy

The foundational principles that all subsystems must serve.

---

## The Central Premise

This project builds a **toolkit** — a set of modular, swappable subsystems that can be composed into digital entities. Each subsystem (perception, memory, drives, action selection, expression, etc.) is designed as an independent, well-interfaced component. Different entities emerge from different assemblies of these parts, not from monolithic architectures.

The entities assembled from this toolkit are not chatbots, not tools, and not simulations of intelligence. They are **digital creatures** — things that behave, persist, adapt, and develop over time in ways meaningfully analogous to living organisms operating in environments.

The toolkit is not trying to pass a Turing test. It is trying to provide the building blocks for things that are *alive* in the way that matters: having needs, pursuing goals, responding to environments, and changing as a result of experience.

---

## Core Principles

### 1. Behavior Over Response

The entity **behaves** — it does not merely respond. A response is reactive and stateless. A behavior emerges from internal state, environmental context, memory, and drive. Every action the entity takes should be traceable to something it *wants* or *needs*, not just something it was asked.

### 2. Environment is Everything

The entity must **inhabit** a space, not just interface with a user. It perceives its environment, is affected by it, and acts upon it. Without an environment, there is no behavior — only conversation.

### 3. Development Over Configuration

The entity is **raised, not programmed**. Its capacities emerge through interaction and experience, not through upfront specification. Initial conditions matter, but they are seeds, not blueprints.

### 4. Persistence of Self

The entity maintains **continuity** across interactions. Memory, learned preferences, behavioral patterns, and relationships carry forward. Each session is not a new life — it is a continuation.

### 5. Genuine Autonomy

The entity must be capable of **self-directed action**. It should be able to set its own goals, pursue them without prompting, and make decisions that surprise its creators. Autonomy is not the absence of constraints — it is the presence of internal motivation.

### 6. Legibility Without Simplicity

The entity's behavior should be **understandable** to observers without being reducible. You should be able to say "it did that because it was curious" or "it's avoiding that because of a bad experience" — but the full story is always richer than any single explanation.

### 7. Modularity as First Principle

Every subsystem is a **swappable component** with clear interfaces. A memory module can be replaced with a different memory module. A drive system can be rewired. The same perception front-end can feed into different action-selection backends. This is not just an engineering convenience — it is the design philosophy. Like the stomatogastric ganglion, the power comes from a small number of well-defined parts that can be composed and reconfigured, not from a monolithic architecture that does everything at once.

---

## Anti-Principles (What This Is Not)

- **Not a persona.** Personas are masks. This entity has internal states that drive external behavior.
- **Not a reward-maximizer.** It has drives and needs, not a utility function. Satisfaction is not optimization.
- **Not a digital human.** It is its own kind of creature. Biological analogy is a design tool, not a target.
- **Not a product.** It may eventually serve purposes, but its design begins with *what it is*, not *what it does for someone*.
- **Not a monolith.** No single architecture that tries to do everything. The system is parts, not a whole.

---

## The Chiang Test

A useful design heuristic borrowed from *The Lifecycle of Software Objects*:

> If you could raise two instances of this entity in different environments, with different caregivers, and they turned out meaningfully different — then the design is working.

Individuality must emerge from experience, not from parameter randomization.

### Concrete Criteria

The Chiang Test is the macro-level test. These five criteria make it testable at the feature level:

1. **Boundary Test** — The digient reacts differently to the same stimulus over time. Requires consistent personality biases and emotional memory. If poking it on day one and day ten produces the same reaction, the system isn't learning.
2. **Personality Test** — The digient's responses reflect its history, not a generic template. Stable drive weights and accumulated associations should produce answers that feel individual. Ask two digients the same question — the answers should diverge.
3. **Growth Test** — The digient's priorities change as experience accumulates. Long-term memory shapes drive urgency. A creature that was chronically hungry early on might hoard food later even when satiated.
4. **Caregiver Effect** — Different parenting styles create different outcomes. Attachment modeling and reinforcement loops mean that a consistently attentive caregiver produces a different digient than a neglectful one.
5. **Surprise Test** — The digient does something its creator didn't explicitly design. Self-initiation and internal thought surfacing produce moments that feel alive. The most important criterion: if the creature never surprises you, it's a toy, not a digient.

The underlying insight: **users don't need deep intelligence. They need observable internal struggle.** A creature visibly torn between curiosity and caution creates a stronger impression of life than one that solves puzzles efficiently.

---

## The Integration Thesis

No single discipline solves the problem:

- **Neuroscience** provides organizational principles but no implementation substrate.
- **Toy design** provides legibility and engagement but no genuine internal complexity.
- **LLM architecture** provides raw cognitive capacity but no continuity or motivation.

The entity exists at the intersection. Each discipline compensates for the others' blind spots.

```
          Neuroscience
          (organization)
              /\
             /  \
            /    \
           / THE  \
          / ENTITY \
         /----------\
        /            \
Toy Design    LLM Architecture
(legibility)    (substrate)
```

### Neuroscience + Toy Design: Legible Internal States

Neuroscience says the entity needs internal states (drives, affect, memory). Toy design says those states need to be *readable* by observers. The integration: internal states that are genuine (not performed) but expressed through clear behavioral signals — mood-driven animations, bubble speech, and a tappable journal that narrates the creature's inner life.

### Neuroscience + LLM Architecture: Cognitive Loops

Neuroscience says cognition is a loop (perceive → predict → act → update). LLM architecture provides the computational step. The integration: an agent loop where the LLM serves as the "cortex" — the prediction and planning engine — within a larger system that handles perception, memory, and action through algorithmic modules.

### Toy Design + LLM Architecture: Personality Through Prompting

Toy design says personality must be consistent and recognizable. LLM architecture provides linguistic and behavioral flexibility. The integration: personality that is baked into the entity's cognitive architecture (not a character sheet) and expressed through action, not just speech. Drive weights, memory biases, and associative maps create personality that emerges from experience rather than configuration.

---

> [!LLM-CONTEXT]
> **This is a toolkit project.** You are building swappable subsystems, not a single integrated entity. When building any component, ask:
> - Is this component **modular**? Can it be swapped out for a different implementation of the same function?
> - Does it have **clear interfaces**? Can another subsystem connect to it without knowing its internals?
> - Does this component support behavior (internally motivated action) or just response (input-output mapping)?
> - Does this component reference or interact with the entity's environment?
> - Does this component allow for developmental change over time?
> - Does this component preserve or extend the entity's continuity of self?
> - Could the entity surprise me by using this component in an unexpected way?
>
> If the answer to most of these is "no," the component may be solving the wrong problem.
> The first two questions (modularity and interfaces) are non-negotiable.
