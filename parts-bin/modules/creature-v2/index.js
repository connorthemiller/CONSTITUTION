/*
NAME:        CreatureV2
PURPOSE:     Orchestrator v2: wires perception→action-generation→selection with interaction effects
INPUTS:      components (object with all module instances including actionGenerator)
OUTPUTS:     Coordinated behavior loop with eating, investigating, fatigue
DEPENDENCIES: DriveManager, MoodDeriver, ActionSelector, SimpleEnvironment, SimplePerception, SpriteRenderer, ActionGenerator
VERSION:     2

EXAMPLE:
  const creature = new CreatureV2({
    bus,
    driveManager,
    moodDeriver,
    actionSelector,
    environment,
    perception,
    renderer,
    actionGenerator
  });

  // Creature automatically subscribes to tick events
  // Percepts generate dynamic actions each tick
  // Eating food removes it and schedules respawn

LIMITATIONS:
  - Single creature only
  - Assumes all modules are pre-configured
  - No save/load state
*/

class CreatureV2 {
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
   * @param {ActionGenerator} components.actionGenerator - Percept-to-action transformer
   * @param {number} components.foodRespawnMs - Time before eaten food respawns (default 15000)
   */
  constructor(components) {
    this.bus = components.bus;
    this.driveManager = components.driveManager;
    this.moodDeriver = components.moodDeriver;
    this.actionSelector = components.actionSelector;
    this.environment = components.environment;
    this.perception = components.perception;
    this.renderer = components.renderer;
    this.actionGenerator = components.actionGenerator;
    this.foodRespawnMs = components.foodRespawnMs ?? 15000;

    // Track eaten food for respawning
    this.eatenFood = [];

    // Subscribe to tick events
    this.bus.on('tick', (data) => this.onTick(data.elapsedMs));
  }

  /**
   * Main behavior loop, called each tick
   * @param {number} elapsedMs - Milliseconds since last tick
   */
  onTick(elapsedMs) {
    // 1. Update drives (they grow over time)
    this.driveManager.update(elapsedMs);

    // 2. Get current state
    const driveState = this.driveManager.getState();
    const mood = this.moodDeriver.getMood(driveState);

    // 3. Perceive environment
    const percepts = this.perception.perceive();

    // 4. Generate dynamic actions from percepts
    const actions = this.actionGenerator.generate(percepts);

    // 5. Select action based on drives and available actions
    const action = this.actionSelector.select(driveState, actions);

    // 6. Execute action with effects
    if (action) {
      this._executeAction(action, elapsedMs);
    }

    // 7. Process food respawns
    this._processRespawns(elapsedMs);

    // 8. Render (no clear — Observer handles that)
    const position = this.environment.getState().entity;
    this.renderer.render(position, mood);
  }

  /**
   * Execute an action and apply its effects
   * @private
   */
  _executeAction(action, elapsedMs) {
    // Movement
    if (action.movement) {
      this.environment.moveEntity(action.movement.direction, action.movement.distance);

      // Apply fatigue cost for movement
      if (action.fatigueCost && action.fatigueCost > 0) {
        this._addToDrive('fatigue', action.fatigueCost);
      }
    }

    // Drive satisfaction
    if (action.satisfiesDrive && action.cost > 0) {
      this.driveManager.satisfy(action.satisfiesDrive, action.cost);
    }

    // Interaction effects
    if (action.interactTarget) {
      this._handleInteraction(action);
    }

    // Emit acted event
    this.bus.emit('creature:acted', {
      actionId: action.id,
      satisfiesDrive: action.satisfiesDrive,
      interactTarget: action.interactTarget || null
    });
  }

  /**
   * Handle interaction effects (eating, investigating)
   * @private
   */
  _handleInteraction(action) {
    const targetId = action.interactTarget;

    // Check if this is an eat action
    if (action.id.startsWith('eat_')) {
      this._eatFood(targetId);
    }
    // investigate actions just satisfy curiosity via the normal cost mechanism
  }

  /**
   * Eat food: remove from environment, schedule respawn
   * @private
   */
  _eatFood(foodId) {
    // Find the food object before removing it (for respawn)
    const envState = this.environment.getState();
    const foodObj = envState.objects.find(obj => obj.id === foodId);

    if (!foodObj) return;

    // Store food data for respawn
    this.eatenFood.push({
      id: foodObj.id,
      x: foodObj.x,
      y: foodObj.y,
      type: foodObj.type,
      radius: foodObj.radius,
      timeRemaining: this.foodRespawnMs
    });

    // Remove from environment
    this.environment.removeObject(foodId);

    // Emit ate event
    this.bus.emit('creature:ate', {
      objectId: foodId,
      respawnIn: this.foodRespawnMs
    });
  }

  /**
   * Process food respawn timers
   * @private
   */
  _processRespawns(elapsedMs) {
    const stillEaten = [];

    for (const food of this.eatenFood) {
      food.timeRemaining -= elapsedMs;

      if (food.timeRemaining <= 0) {
        // Respawn the food
        this.environment.addObject({
          id: food.id,
          x: food.x,
          y: food.y,
          type: food.type,
          radius: food.radius
        });

        this.bus.emit('environment:respawned', {
          objectId: food.id
        });
      } else {
        stillEaten.push(food);
      }
    }

    this.eatenFood = stillEaten;
  }

  /**
   * Safely add to a drive value (used for fatigue cost)
   * @private
   */
  _addToDrive(driveName, amount) {
    try {
      const current = this.driveManager.getDrive(driveName);
      this.driveManager.setDrive(driveName, Math.min(1.0, current + amount));
    } catch (e) {
      // Drive doesn't exist, skip silently
    }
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
      frame: this.renderer.frame,
      eatenFood: this.eatenFood.map(f => ({ id: f.id, timeRemaining: f.timeRemaining }))
    };
  }

  /**
   * Reset the creature to initial state
   */
  reset() {
    const driveNames = this.driveManager.getDriveNames();
    driveNames.forEach(name => this.driveManager.resetDrive(name));
    this.environment.reset();
    this.renderer.resetAnimation();
    this.eatenFood = [];
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CreatureV2;
}
