# Observer Shell - Phase 0

The minimal Observer: a browser interface with two panels showing a living entity.

## What It Is

- **Left Panel (Terrarium)**: A canvas with a colored dot that moves based on internal drives
- **Right Panel (Internals Log)**: A scrolling feed showing the entity's internal state changes

## What It Demonstrates

This is the **Phase 0 milestone**. When you see a dot moving in the browser and can read its drive states in the log beside it, the foundation works.

The entity has:
- **Drives**: Curiosity and hunger that grow over time
- **Mood**: Derived from drive state (curious, content, anxious, sleepy, etc.)
- **Behavior**: Movement influenced by curiosity level
- **Tick Loop**: 100ms internal clock driving all updates

## How to Run

1. Open `observer.html` in a web browser
2. Click "Start" to begin the simulation
3. Watch the dot move and the log update

## Controls

- **Start**: Begin the simulation
- **Pause/Resume**: Pause or resume time
- **Speed**: Cycle between 1x, 2x, and 5x speed

## What to Watch For

- **Drive changes**: Curiosity and hunger slowly increase
- **Mood shifts**: As drives change, mood shifts (curious → content → sleepy)
- **Movement patterns**: High curiosity = faster, more active movement
- **Color changes**: Dot color reflects mood
  - Cyan: Curious
  - Light cyan: Content
  - Red: Anxious
  - Gray: Sleepy

## Components Used

All Phase 0 primitives and modules are integrated here:

**Primitives:**
- EventBus: All components communicate via events
- BoundedValue: Drives stay within 0-1 bounds
- DecayTimer: Drives grow toward 1.0 over time
- TickLoop: 100ms heartbeat

**Modules:**
- DriveManager: Manages curiosity and hunger drives
- MoodDeriver: Computes emotional state from drives

## Next Steps

Phase 1 will add:
- Action selection (deliberate choices based on drives)
- Environment with objects to interact with
- Perception system
- Animated sprites

But for now: **a dot moves, and we know why.**

---

NAME:        Observer Shell
PURPOSE:     Minimal browser interface for watching entities live
INPUTS:      None (self-contained demo)
OUTPUTS:     Visual entity + internals log
DEPENDENCIES: EventBus, BoundedValue, DecayTimer, DriveManager, MoodDeriver, TickLoop
VERSION:     1
