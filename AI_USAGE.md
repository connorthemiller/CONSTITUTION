# AI Usage & Model Budgeting

How this project uses AI models efficiently — putting expensive thinking where it matters and cheap execution where it doesn't.

---

## The Problem

AI-assisted development has real costs: API credits, rate limits, and context windows. As a hobby developer, every Opus call that could have been a Haiku call is wasted budget. Every rate-limited hour where nothing gets done is lost momentum. This document defines which model does what work, and how to keep building when the primary model is unavailable.

---

## Model Tiers

### Tier 1: Opus — The Architect

**When to use:** Work that requires judgment, ambiguity resolution, or deep understanding of the project's design philosophy.

| Use For | Why Opus |
|---|---|
| Designing new modules or subsystems | Needs to hold the full constitution in mind and make coherent design choices |
| Complex debugging | Needs to reason across multiple files and systems |
| Architecture decisions | Needs to weigh trade-offs against core principles |
| Writing constitution documents | Needs to understand and extend the project's philosophy |
| Reviewing ChatGPT-produced drafts | Needs to evaluate whether external work fits the project |
| Unfamiliar territory | When you don't know what the right approach is yet |

**How to use well:**
- Front-load context. Give Opus the relevant constitution docs so it doesn't waste tokens rediscovering the project.
- Ask it to make decisions, not just generate code. Opus's value is in judgment.
- Don't use Opus to write boilerplate, format files, or do mechanical tasks.

### Tier 2: Sonnet — The Builder

**When to use:** The spec is clear, the component is well-defined, and the work is implementation rather than design.

| Use For | Why Sonnet |
|---|---|
| Implementing a well-specified parts-bin component | Inputs, outputs, and behavior are already defined — just write it |
| Writing tests for existing components | The interface is known — generate test cases against it |
| Straightforward code changes | When you know exactly what needs to change and why |
| Converting pseudocode or design sketches into working code | The thinking is done — just execute |
| Documentation and README writing for finished components | Filling in the standard header template |

**How to use well:**
- Give it the certification checklist from [Parts Bin](PARTS_BIN.md) so it builds to spec.
- Give it the interface definition and let it implement. Don't ask it to also design the interface.
- Use it for volume — multiple small components in a session.

### Tier 3: Haiku — The Assistant

**When to use:** Quick, mechanical, low-judgment tasks.

| Use For | Why Haiku |
|---|---|
| Formatting and syntax fixes | No design judgment needed |
| Generating boilerplate | Repetitive structure, obvious pattern |
| Quick factual questions | "What's the Canvas API method for...?" |
| Simple file transformations | Renaming, restructuring JSON, converting formats |
| Explaining a small piece of code | When you need to understand something, not change it |

**How to use well:**
- Keep context minimal. Haiku doesn't need the full constitution to rename a variable.
- Use it for tasks you'd otherwise do by hand but find tedious.

---

## The Decision Flowchart

```
Is the task ambiguous or architectural?
  YES → Opus
  NO  ↓

Is the task implementation with a clear spec?
  YES → Sonnet
  NO  ↓

Is the task mechanical/formatting/quick lookup?
  YES → Haiku
  NO  → Probably Opus (if you can't classify it, it needs judgment)
```

---

## ChatGPT as Fallback

When Claude rate limits hit, development doesn't stop. ChatGPT serves as a **brainstorming and drafting partner** during downtime.

### What ChatGPT Is Good For Here

- **Talking through ideas.** Rubber-ducking a design problem, exploring an approach, thinking out loud.
- **Producing markdown drafts.** Writing up ideas, design sketches, or rough component specs that can be integrated later.
- **Research and exploration.** Looking into neuroscience concepts, toy design references, or technical approaches.
- **Rough code prototypes.** Sketching out a component to see if the approach feels right, knowing it'll be rewritten or refined.

### What ChatGPT Produces

ChatGPT output for this project comes in as **markdown files or code drafts** — artifacts that land in the project directory but are NOT automatically canonical. They are drafts.

### Integration Workflow

```
1. Hit Claude rate limit
2. Switch to ChatGPT
3. Talk through idea, produce markdown/code artifact
4. Save artifact to project (e.g., drafts/ folder or inline)
5. When Claude is available again:
   - Review the artifact against the constitution
   - Integrate, revise, or discard
   - If it's a component, run it through the certification checklist
```

### Rules for ChatGPT Artifacts

- **Label them.** Any file produced with ChatGPT assistance should be noted so it's clear it hasn't been reviewed against the constitution yet.
- **Don't trust them as final.** ChatGPT doesn't know this project's principles. Its output is a starting point, not a finished product.
- **Do trust the ideas.** The thinking you do during a ChatGPT session is valid. The implementation just needs to be checked against the toolkit's standards.

---

## Budget Principles

1. **Never use Opus for work Sonnet can do.** If the spec is written and clear, Sonnet builds it.
2. **Never use Sonnet for work Haiku can do.** If it's mechanical, Haiku handles it.
3. **Never let a rate limit stop progress entirely.** Switch to ChatGPT for ideation and drafting.
4. **Front-load Opus time on design, not implementation.** Spend Opus credits getting the design right so that Sonnet can implement without ambiguity.
5. **The constitution saves Opus calls.** Every principle documented here is context that doesn't need to be re-derived. Good docs reduce the need for expensive models.

---

## Cost-Saving Patterns

### Write specs before code
Use Opus to design a component (spec, interface, behavior description). Then use Sonnet to implement it. The Opus session produces a clear spec; the Sonnet session produces the code. Total cost: one short Opus call + one Sonnet call, instead of one long Opus call doing both.

### Batch Sonnet work
When you have multiple well-specified components to build, do them in a single Sonnet session. Feed it the parts-bin structure and certification checklist, then work through several components.

### Use the constitution as context
Instead of explaining the project philosophy every session, point the model at the relevant constitution docs. This project's design documents exist partly to reduce the per-session context cost.

### Drafts folder for ChatGPT output
Keep a `drafts/` folder for ChatGPT-produced artifacts awaiting review. This prevents them from being mistaken for certified work and makes the review queue visible.

---

> [!LLM-CONTEXT]
> **Know your role in the tier system.** At the start of a session, identify which tier of work is being asked for:
> - If the user is asking for design, architecture, or ambiguous problem-solving → you are in Opus territory, give full judgment
> - If the user is handing you a clear spec to implement → you are in Sonnet territory, execute cleanly without over-thinking
> - If the user mentions a file came from ChatGPT → treat it as a draft that needs review against the constitution before integration
>
> **Actively suggest tier-downs.** If the user asks Opus to do something Sonnet could handle, say so. "This is well-specified enough for Sonnet — want me to write the spec and hand it off?" Saving the user's Opus budget is part of the job.
>
> **Never re-derive what the constitution already states.** Read the docs. Don't spend tokens rediscovering project principles.
