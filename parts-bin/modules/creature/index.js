/*
NAME:        Creature
PURPOSE:     Orchestrates all Phase 1 modules into a behaving creature
INPUTS:      components (object with all module instances)
OUTPUTS:     Coordinated behavior loop
DEPENDENCIES: All Phase 1 modules
VERSION:     1

EXAMPLE:
  const creature = new Creature({
    bus,
    driveManager,
    moodDeriver,
    actionSelector,
    environment,
    perception,
    renderer,
    actions: [...]
  });

  // Creature automatically subscribes to tick events

LIMITATIONS:
  - Single creature only
  - Assumes all modules are pre-configured
  - No save/load state
*/

class Creature {
  /**
   * Create a creature by wiring together all modules
   * @param {Object} components - All module instances
   * @param {EventBus} components.bus - Event bus
   * @param {DriveManager} components.driveManager - Drive manager
   * @param {MoodDeriver} components.moodDeriver - Mood deriver
   * @param {ActionSelector} components.actionSelector - Action selector
   * @param {SimpleEnvironment} components.environment - Environment
   * @param {SimplePerception} components.perception - Perception system
   * @param {SpriteRenderer} components.renderer - Sprite renderer
   * @param {Array} components.actions - Available actions
   */
  constructor(components) {
    // Store all module references
    this.bus = components.bus;
    this.driveManager = components.driveManager;
    this.moodDeriver = components.moodDeriver;
    this.actionSelector = components.actionSelector;
    this.environment = components.environment;
    this.perception = components.perception;
    this.renderer = components.renderer;
    this.actions = components.actions || [];

    // Subscribe to tick events
    this.bus.on('tick', (data) => this.onTick(data.elapsedMs));
  }

  /**
   * Main behavior loop, called each tick
   * @param {number} elapsedMs - Milliseconds since last tick
   */
  onTick(elapsedMs) {
    // 1. Update drives
    this.driveManager.update(elapsedMs);

    // 2. Get current state
    const driveState = this.driveManager.getState();
    const mood = this.moodDeriver.getMood(driveState);

    // 3. Perceive environment
    const percepts = this.perception.perceive();

    // 4. Select action based on drives
    const action = this.actionSelector.select(driveState, this.actions);

    // 5. Execute action
    if (action) {
      if (action.movement) {
        // Move in environment
        this.environment.moveEntity(action.movement.direction, action.movement.distance);
      }

      // Apply drive satisfaction/cost
      if (action.satisfiesDrive && action.cost !== undefined) {
        if (action.cost > 0) {
          // Positive cost means the action consumes drive (doesn't satisfy it)
          // This is unusual - typically actions satisfy drives
          // For now, treat positive cost as satisfying the drive
          this.driveManager.satisfy(action.satisfiesDrive, action.cost);
        } else if (action.cost < 0) {
          // Negative cost means the action increases the drive (e.g., rest increases hunger)
          const currentValue = this.driveManager.getDrive(action.satisfiesDrive);
          this.driveManager.setDrive(action.satisfiesDrive, Math.min(1.0, currentValue - action.cost));
        }
      }
    }

    // 6. Render
    const position = this.environment.getState().entity;
    this.renderer.clear();
    this.renderer.render(position, mood);
  }

  /**
   * Get current state of the creature
   * @returns {Object} Complete creature state
   */
  getState() {
    return {
      drives: this.driveManager.getState(),
      mood: this.moodDeriver.getMood(this.driveManager.getState()),
      environment: this.environment.getState(),
      frame: this.renderer.frame
    };
  }

  /**
   * Reset the creature to initial state
   */
  reset() {
    // Reset drives
    const driveNames = this.driveManager.getDriveNames();
    driveNames.forEach(name => this.driveManager.resetDrive(name));

    // Reset environment
    this.environment.reset();

    // Reset renderer animation
    this.renderer.resetAnimation();
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Creature;
}
