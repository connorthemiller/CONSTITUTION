# Toy Design

Principles from toy design, interaction design, and play theory that inform how the entity engages, expresses personality, and sustains relationships.

---

## Why Toy Design?

Toys solve a hard problem: they create the *feeling* of aliveness and personality with minimal mechanism. A Furby with 200 words of vocabulary and a tilt sensor can make a child believe it has feelings. This isn't deception — it's **legible behavior design**. The principles that make toys compelling are the same principles that make a digital entity feel like a creature rather than a program.

Key insight: **people don't need complexity to perceive life. They need coherent, responsive behavior.**

---

## Personality & Expression

*How the entity communicates its internal state through observable behavior.*

Personality is not a character sheet. It emerges from consistent behavioral tendencies shaped by experience — drive weights, associative biases, and memory patterns that accumulate over a lifetime. Two digients with identical initial configs diverge because their histories diverge.

**How personality becomes visible:**

- **Preference drift** — Over time, a digient develops favorites: preferred locations, preferred activities, preferred objects. These preferences persist across sessions and are observable in where the creature spends its time. The test: expose a digient to multiple objects over several sessions. It should develop emerging favorites and stable habits.
- **Signature behaviors** — Personality is partly defined by what the entity *won't* do. A cautious digient hesitates before approaching novel objects. A bold one charges in. These tendencies arise from associative map weights, not from explicit personality parameters.
- **Emotional expression** — Internal affect becomes visible through behavioral animation (trail dots, sparkles, flinch, sleepy sway), bubble speech, and the creature journal. A glance should tell you what a digient is feeling.

**The developmental fork test:** Raise two identical digients differently — encourage one to explore, shelter the other. Later, test their response to novelty. If they react differently, personality formation is working.

> [!LLM-CONTEXT]
> Personality should emerge from consistent behavioral tendencies, not from a "personality prompt." Implement personality as biases in perception, action selection, and expression — not as a wrapper around responses. An entity that is "curious" should explore more, not just say curious-sounding things.

---

## Interaction & Engagement

*How the entity creates and sustains engagement with humans and its environment.*

The most powerful engagement driver is the **caregiver effect**: the user's behavior shapes the digient's development, and the digient's development rewards the user's investment. This creates a feedback loop that sustains attention far longer than novelty alone.

**What makes interaction feel real:**

- **The attachment test** — Vary interaction styles: consistent attention, inconsistent attention, neglect. Measure the digient's seeking behavior, trust signals, and emotional tone. The question users care about: "Does my digient miss me?" If the answer is visible in behavior (not just drive values), the system works.
- **Emotional mirroring** — When the user's actions carry emotional valence (gentle feeding vs. sudden displacement), the digient's response should reflect that valence. Over time, consistent caregiver behavior builds positive associations. The digient doesn't just react to individual events — it develops a relationship.
- **Reciprocity** — The digient gives back. It approaches the user's cursor. It expresses recognition. It initiates interaction when social drives are high. Engagement is bilateral, not one-directional.
- **Pacing** — A digient that is always available feels like a tool. Variable responsiveness — sometimes eager, sometimes busy, sometimes sluggish — creates the rhythm of a living thing.

> [!LLM-CONTEXT]
> Good interaction design means the entity's responses feel *earned*, not automatic. Implement variable response timing. Implement non-response as a valid state. The entity should sometimes be "busy" with its own concerns. Availability should not be constant.

---

## Play & Exploration

*How the entity engages with its environment in non-goal-directed ways.*

Play is how digients learn without instruction. Curiosity drives exploration; exploration generates episodes; episodes build associations. The cycle is self-sustaining as long as the environment provides enough novelty.

**Observable play behaviors:**

- **The novel object test** — Introduce something new to the terrarium. Measure: does the digient hesitate or engage immediately? Does it make repeated attempts? Does it express emotion (sparkles for discovery, flinch for caution)? Different personalities produce different exploration styles. This is the simplest test of curiosity as a real drive.
- **The hidden reward task** — Place a reward in a location that requires exploration to find. Test: does the digient experiment, persist, and learn the pattern? Curiosity-driven exploration without explicit reward signals is what separates play from stimulus-response.
- **Boredom as a driver** — When the environment is static, curiosity builds. High curiosity triggers self-initiated exploration. A digient that does nothing when unstimulated is broken. A digient that invents its own activities is working.
- **Novel behavior emergence** — The most powerful sign of play: the digient combines learned behaviors in ways that weren't explicitly programmed. Using a familiar object in a new way. Approaching a landmark from an unusual direction. These moments can't be designed — they can only be enabled.

---

## The Tamagotchi Spectrum

A useful design axis:

```
Pure Simulation ←————————————————→ Pure Expression
(complex internals,                (simple internals,
 opaque behavior)                   legible behavior)
```

Most virtual pets and AI companions collapse to one end. The goal is to find a productive middle: **enough internal complexity that behavior is genuine, enough expressive clarity that observers can form accurate mental models.**

---

## Relationship & Attachment

*How the entity forms and maintains relationships over time.*

Relationship is the accumulation of interaction history into stable behavioral patterns. A digient that has been consistently cared for behaves differently from one that has been neglected — not because it was told to, but because its associative map and episodic memory encode a different history.

**How attachment works:**

- **Trust through consistency** — Repeated positive interactions (feeding, gentle handling, attentive care) build positive associations with the caregiver's presence. Trust is earned, not configured. It's visible in approach behavior: a trusting digient moves toward interaction; a wary one holds back.
- **Attachment styles emerge** — A digient with a consistent caregiver develops secure attachment (approaches readily, explores confidently). One with inconsistent care may become anxious (seeks contact urgently) or avoidant (withdraws). These aren't programmed attachment types — they're the natural output of reinforcement patterns on the associative map.
- **The emotional mirroring test** — Express different emotional tones through interaction (calm, agitated, nurturing). Does the digient mirror the mood, resist it, or redirect? The response pattern reveals the depth of the social model.
- **Repair** — A relationship damaged by neglect or rough handling should be recoverable through sustained positive interaction, but slowly. Memory decay helps — old negative associations weaken — but strong negative episodes leave lasting traces.

---

## Sources & Influences

<!-- List the specific toy design references, products, designers, books,
or play theorists that have been most influential. -->
