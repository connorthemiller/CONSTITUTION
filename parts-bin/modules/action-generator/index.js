/*
NAME:        ActionGenerator
PURPOSE:     Transforms percepts into available actions for the ActionSelector
INPUTS:      config (typeActions, baselineActions, approachDistance, interactRange)
OUTPUTS:     Array of action objects compatible with ActionSelector
DEPENDENCIES: direction-resolver (resolveDirection, oppositeDirection)
VERSION:     1

EXAMPLE:
  const generator = new ActionGenerator({
    resolveDirection,
    oppositeDirection,
    typeActions: {
      food: {
        approach: { satisfiesDrive: 'hunger', weight: 1.2 },
        eat: { satisfiesDrive: 'hunger', cost: 0.4, weight: 1.5, interactRange: 15 }
      }
    },
    baselineActions: [
      { id: 'explore_random', satisfiesDrive: 'curiosity', cost: 0.05, weight: 0.6,
        movement: { direction: 'random', distance: 15 }, fatigueCost: 0.02 }
    ]
  });

  const actions = generator.generate(percepts);

LIMITATIONS:
  - Pure function: no state between calls
  - One action per percept per type (approach OR interact, not both)
  - No learning or adaptation
*/

class ActionGenerator {
  /**
   * Create an action generator
   * @param {Object} config
   * @param {Function} config.resolveDirection - Direction resolver function
   * @param {Function} config.oppositeDirection - Opposite direction function
   * @param {Object} config.typeActions - Per-type action definitions
   * @param {Array} config.baselineActions - Always-available actions
   * @param {number} config.approachDistance - Distance to move when approaching (default 15)
   * @param {number} config.interactRange - Default range for interaction (default 15)
   */
  constructor(config = {}) {
    this.resolveDirection = config.resolveDirection;
    this.oppositeDirection = config.oppositeDirection;
    this.typeActions = config.typeActions || {};
    this.baselineActions = config.baselineActions || [];
    this.approachDistance = config.approachDistance ?? 15;
    this.interactRange = config.interactRange ?? 15;
  }

  /**
   * Generate actions from percepts
   * @param {Array} percepts - Array of percept objects from SimplePerception
   * @returns {Array} Actions compatible with ActionSelector format
   */
  generate(percepts) {
    const actions = [];

    if (percepts && percepts.length > 0) {
      for (const percept of percepts) {
        const generated = this._actionsForPercept(percept);
        for (const action of generated) {
          actions.push(action);
        }
      }
    }

    // Always append baseline actions
    for (const baseline of this.baselineActions) {
      actions.push({ ...baseline });
    }

    return actions;
  }

  /**
   * Generate actions for a single percept
   * @private
   */
  _actionsForPercept(percept) {
    const objectType = percept.metadata && percept.metadata.objectType;
    if (!objectType) return [];

    const typeConfig = this.typeActions[objectType];
    if (!typeConfig) return [];

    const distance = percept.metadata.distance;
    const direction = percept.metadata.direction;
    const objectId = percept.metadata.objectId;
    const actions = [];

    if (objectType === 'obstacle') {
      // Obstacles generate flee actions
      if (typeConfig.flee) {
        const fleeDir = this.oppositeDirection(direction);
        actions.push({
          id: `flee_${objectId}`,
          satisfiesDrive: typeConfig.flee.satisfiesDrive || null,
          cost: typeConfig.flee.cost ?? 0,
          weight: typeConfig.flee.weight ?? 0.8,
          movement: { direction: fleeDir, distance: this.approachDistance },
          fatigueCost: typeConfig.flee.fatigueCost ?? 0
        });
      }
    } else {
      // Non-obstacle: approach or interact based on distance
      const effectiveInteractRange = this._getInteractRange(typeConfig);

      if (distance <= effectiveInteractRange) {
        // Close enough to interact
        const interactConfig = this._getInteractAction(typeConfig);
        if (interactConfig) {
          actions.push({
            id: `${interactConfig.name}_${objectId}`,
            satisfiesDrive: interactConfig.config.satisfiesDrive || null,
            cost: interactConfig.config.cost ?? 0,
            weight: interactConfig.config.weight ?? 1.0,
            movement: null,
            fatigueCost: interactConfig.config.fatigueCost ?? 0,
            interactTarget: objectId
          });
        }
      } else {
        // Too far, generate approach
        if (typeConfig.approach) {
          actions.push({
            id: `approach_${objectId}`,
            satisfiesDrive: typeConfig.approach.satisfiesDrive || null,
            cost: typeConfig.approach.cost ?? 0,
            weight: typeConfig.approach.weight ?? 1.0,
            movement: { direction: direction, distance: this.approachDistance },
            fatigueCost: typeConfig.approach.fatigueCost ?? 0
          });
        }
      }
    }

    return actions;
  }

  /**
   * Get the interact range for a type config, checking all non-approach actions
   * @private
   */
  _getInteractRange(typeConfig) {
    for (const [name, config] of Object.entries(typeConfig)) {
      if (name !== 'approach' && name !== 'flee' && config.interactRange) {
        return config.interactRange;
      }
    }
    return this.interactRange;
  }

  /**
   * Get the interaction action (first non-approach, non-flee action)
   * @private
   */
  _getInteractAction(typeConfig) {
    for (const [name, config] of Object.entries(typeConfig)) {
      if (name !== 'approach' && name !== 'flee') {
        return { name, config };
      }
    }
    return null;
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ActionGenerator;
}
