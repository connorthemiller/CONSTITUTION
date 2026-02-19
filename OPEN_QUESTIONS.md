# Open Questions

Active unknowns, unresolved design tensions, and things that need to be figured out through prototyping rather than theorizing.

---

## Big Open Questions

### How long does development take?

The Chiang digients take years to mature. For a prototype, a 2–3 day lifespan is under consideration — long enough to witness a developmental arc, short enough to iterate on the design. What's the right timescale? Can development be accelerated without losing the essential quality of *being raised*?

### What is the entity's relationship to its operator?

Parent? Owner? Collaborator? Does the relationship change over time as the entity matures? The caregiver effect (different parenting styles producing different outcomes) is already built into the system — but the framing of that relationship to users is still open.

### When to introduce LLM perception?

The current system is entirely algorithmic — no LLM in the loop. Adding sensory adapters (reading, seeing, ambient) means introducing LLM calls into the tick cycle. When is the right time, and how do you preserve the real-time feel when LLM latency enters the picture?

### Digient lifespan

For prototyping, short lifespans (2–3 days) allow rapid iteration on developmental stages. But attachment requires time. What's the minimum lifespan for a user to feel genuine loss when a digient dies? Is death the right mechanic at all, or should digients persist indefinitely with plateauing development?

### Deployment platform

Fly.io is the leading candidate for hosting a shareable prototype. Open questions: does each digient get its own process? How is state persisted between sessions? Can multiple users observe the same terrarium?

---

## Technical Open Questions

### Memory architecture depth
- How much memory is too much? When does rich history become noise?
- What's the right granularity for episodic memory?
- How do you implement genuine forgetting (not just storage limits)?

### Environment design
- What makes an environment rich enough to support real behavior?
- What's the minimum viable environment for development?
- How do you represent spatial, temporal, and social structure beyond the current 2D grid?

---

## UX

- **Activity log icon visibility** — The icon to open/close the activity log overlay could be more obvious. Consider a more prominent visual treatment.
- **Touch/click responsiveness** — Pointer interactions (tap-to-inspect, drag-to-move, double-tap-to-name) have some lag and imprecision on mobile. May need gesture threshold tuning, but current behavior is acceptable for prototyping.

---

## Resolved Questions

**What kind of creature is this?**
Crustacean species — lobster, crab, shrimp, squid — in a 2D terrarium. Emoji sprites (🦞🦀🦐🦑) with mood labels. The creature metaphor drives the entire interaction model. *(Resolved: Phase 1.5)*

**What does "alive" mean operationally?**
The Chiang Test (two instances raised differently turn out differently) plus behavioral expression (Phase 4): body language, bubble speech, and a tappable journal that narrates the creature's internal state. Aliveness is legible internal complexity, not conversational sophistication. *(Resolved: Phase 4)*

**Can entities interact with each other meaningfully?**
Yes. Multi-creature terrarium implemented in Phase 3. Creatures perceive each other as social percepts with mood metadata, approach out of curiosity, and develop associations with each other over time. *(Resolved: Phase 3)*

**How do you measure whether the system is working?**
The user tests framework: Boundary Test (reactions change over time), Personality Test (responses reflect history), Growth Test (priorities shift), Caregiver Effect (different care → different outcomes), and Surprise Test (self-initiated behavior). See CORE_PHILOSOPHY.md for the full criteria. *(Resolved: integrated from user tests)*

---

*Move questions here as they get answered, with a note about the resolution.*
