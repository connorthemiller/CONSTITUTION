# Glossary

Shared terminology used across all constitution documents. When a term could mean different things in different disciplines, its specific meaning in *this project* is defined here.

---

**Adapter** — A perception module that converts a specific kind of real-world input (web article, image, video, audio, ambient data) into a standardized percept. The entity's "sense organs."

**Agent loop** — The continuous cycle of perception → reasoning → action → environmental feedback that constitutes the entity's basic operating rhythm. Distinct from a single LLM invocation.

**Affect** — The entity's current emotional/feeling state, represented as internal variables that influence perception, decision-making, and behavior. Not the same as expressed emotion.

**Attention gate** — The filter between perception and cognition. Determines which percepts are deeply processed based on drive state, salience, and surprise. Not everything perceived is attended to.

**Behavior** — An action that arises from internal state + environmental context, as opposed to a *response*, which is a direct reaction to input. Behavior implies motivation; response implies stimulus.

**Bubble speech** — Floating text fragments that surface a creature's internal state in the terrarium. Purely algorithmic, not LLM-generated. Mapped from creature events to short text pools with priorities — high-priority events (being grabbed) interrupt low-priority ones (mood shifts). The creature's "voice" without language.

**Central Pattern Generator (CPG)** — A circuit that produces rhythmic or patterned output without requiring patterned input. In this toolkit: any subsystem configuration that generates endogenous activity (self-initiated behavior) rather than only reacting to stimuli.

**Continuity** — The entity's persistence of self across time and sessions. The quality that makes Tuesday's entity the "same one" as Monday's.

**Degeneracy** — The principle (from Marder's STG research) that many different internal parameterizations can produce functionally equivalent behavior. A well-designed system is robust to variation in its components' specific values.

**Development** — Change in the entity's capacities and character over time as a result of experience, not reconfiguration. Analogous to growth, not software updates.

**Digient** — A digital entity assembled from this toolkit. Term borrowed from Ted Chiang's *The Lifecycle of Software Objects*. Preferred over "creature," "pet," or "agent" when referring to the entities this project produces.

**Drive** — A persistent internal motivation that produces action-seeking when unsatisfied. Analogous to biological drives like hunger or curiosity. Drives fluctuate but do not disappear.

**Endogenous activity** — Behavior that arises from the system's own internal dynamics, not from external input. The entity "doing things" when nothing is happening to it. Evidence that the architecture contains CPG-like patterns.

**Entity** — The thing being assembled from toolkit subsystems. Not an agent (too narrow), not a character (too shallow), not an AI (too broad). A digital being with internal state, environmental embedding, and developmental trajectory. Each entity is a specific composition of modules.

**Environment** — The digital space(s) the entity inhabits and perceives. Not the same as "interface" — an environment has state, structure, and other actors.

**Event bus** — The pub/sub messaging system connecting all modules. Every module emits events; other modules and the Observer subscribe. The nervous system's axons — connects everything without coupling anything.

**Legibility** — The degree to which an observer can form an accurate mental model of the entity's internal state from its external behavior. High legibility = you can tell what it's "feeling" or "wanting."

**Percept** — A structured unit of processed sensory input, produced by an adapter. Contains: source, summary, content, novelty, valence, arousal, salience, timestamp. The common format that all sensory channels output and all downstream modules consume.

**Salience** — How relevant a percept or memory is to current drives and goals. High-salience events get more attention and stronger memory encoding. Salience is computed contextually — the same event can be high-salience to a hungry creature and low-salience to a satiated one.

**Tick** — One cycle of the entity's internal clock. All modules update per tick. The Observer syncs to ticks. Ticks are the entity's subjective time, independent of wall clock.

**Internals Log** — The scrolling, human-readable feed of the entity's internal events (perceptions, drive changes, decisions, memory operations). Shows *why* the creature is doing what it's doing. Implemented as a collapsible overlay panel in the Observer.

**Journal** — A creature's tappable biographical overlay showing drives (as colored fill bars), current mood, and episodic memory formatted as a narrative. Opened by tapping a creature in the terrarium. The journal makes internal state accessible without requiring the activity log.

**Module / Subsystem** — A single swappable component of the toolkit (e.g., a memory system, a drive system, a perception front-end). Has clear interfaces for connecting to other modules. Can be replaced with a different implementation of the same function.

**Neuromodulation** — In the STG: chemical signals that change a circuit's behavior by tuning neuron parameters without changing the circuit's structure. In this toolkit: **context-dependent parameter tuning** — changing how modules behave based on drives, mood, environment, or other signals, without swapping the modules themselves.

**Observer** — The browser-based interface for watching entities live. Contains the Terrarium (visual creature view) and the Internals Log (internal state feed). A visualization layer — it reads from the entity, it does not contain entity logic.

**Substrate** — The underlying computational layer (the LLM) that provides raw cognitive capacity. The entity is built *on* the substrate but is not *the* substrate.

**Terrarium** — The left panel of the Observer. A 2D canvas rendering of the entity as an animated sprite in its environment. Shows *what* the creature is doing.

**Toolkit** — The overall project: a library of composable, swappable subsystems from which different entities can be assembled. Not a single entity design, but the parts and patterns for building many.

---

*Add terms as they emerge in the design process. If you're using a word in a specific way that might be misunderstood, define it here.*
