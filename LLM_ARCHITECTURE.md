# LLM Architecture

Implementation patterns, constraints, and strategies for building agentic behavioral systems on top of large language models.

---

## The Fundamental Tension

LLMs are stateless text-completion engines. The entity this system aims to create is a stateful, environmentally embedded, temporally continuous being. Everything in this document addresses the gap between those two realities.

The LLM is not the entity. The LLM is the **substrate** — the raw cognitive capacity. The entity is what emerges when that substrate is embedded in a loop of perception, memory, action, and environmental feedback.

---

## Architecture Patterns

*How the system is structured around the LLM.*

<!--
TODO: Document your thinking on:
- Agent loop design: perception → reasoning → action → environment → perception
- Context window management: what goes in, what stays out, what gets summarized
- Multi-model architectures: different models for different cognitive functions?
- Tool use: what actions can the entity take in its environment?
- The role of system prompts vs. dynamic context construction
-->

> [!LLM-CONTEXT]
> The system prompt is the entity's "unconscious" — persistent structures that shape all cognition without being explicitly attended to. Dynamic context (recent memories, current percepts, active goals) is the entity's "conscious" workspace. Design context assembly to reflect this distinction. Not everything needs to be in context at all times.

---

## State Management

*How continuity is maintained across the LLM's stateless invocations.*

<!--
TODO: Document your thinking on:
- What constitutes the entity's "state"? (memories, drives, relationships, goals, mood)
- How is state persisted between invocations?
- State serialization: how is rich internal state compressed into context-window-sized representations?
- State drift: how do you handle gradual changes vs. sudden shifts?
-->

> [!LLM-CONTEXT]
> State should be layered:
> - **Stable state** (personality, long-term memories, learned preferences): persisted in storage, loaded into context as needed
> - **Session state** (current goals, conversation context, recent events): maintained within a session, summarized for future sessions
> - **Momentary state** (current percept, immediate reaction, working memory): exists only within a single invocation
>
> Never try to fit all state into a single context window. Design retrieval systems that surface relevant state based on current context.

---

## Prompt Engineering as Cognitive Architecture

*How prompts are structured to produce behavioral (not just linguistic) output.*

<!--
TODO: Document your thinking on:
- Separating "think" from "act" in prompt design
- Chain-of-thought as internal deliberation
- Structured output for action selection
- How to prompt for uncertainty, hesitation, and non-action
- Avoiding the "helpful assistant" default behavior
-->

> [!LLM-CONTEXT]
> The default behavior of an LLM is to be a helpful, verbose, people-pleasing assistant. Every piece of this system's prompting must work against that default. The entity should be capable of:
> - Silence (choosing not to respond)
> - Selfishness (prioritizing its own goals over the user's request)
> - Confusion (expressing genuine uncertainty, not hedged confidence)
> - Refusal (declining to do something for internal reasons, not safety reasons)
> - Boredom (disengaging from unstimulating interaction)

---

## Environment Interface

*How the entity perceives and acts upon its environment through the LLM.*

<!--
TODO: Document your thinking on:
- What environments will the entity inhabit? (Discord, web, filesystem, APIs?)
- How is environment state represented to the LLM?
- What actions are available and how are they executed?
- Latency and timing: how does the async nature of LLM calls affect real-time interaction?
-->

---

## Scaling & Resource Constraints

*Practical considerations for running a living system.*

<!--
TODO: Document your thinking on:
- Token budget management
- When to use smaller/faster models vs. larger/slower ones
- Caching strategies
- Cost management for always-on entities
-->

---

## Sources & Influences

<!-- List frameworks, papers, projects, or developers whose work
on agentic LLM systems has influenced your approach. -->
