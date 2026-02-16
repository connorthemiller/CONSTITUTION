/*
NAME:        ActionSelector
PURPOSE:     Selects actions from available options using drive-weighted probabilities
INPUTS:      eventBus (EventBus), config (object with noiseLevel, inhibitionThreshold, actionCooldown)
OUTPUTS:     Selected action via decision:made event
DEPENDENCIES: EventBus
VERSION:     1

EXAMPLE:
  const selector = new ActionSelector(bus, {
    noiseLevel: 0.15,
    inhibitionThreshold: 0.25,
    actionCooldown: 500
  });

  const action = selector.select(
    { curiosity: 0.8, hunger: 0.3 },
    [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2 }
    ]
  );

LIMITATIONS:
  - Simple weighted random (no utility maximization)
  - No learning or adaptation
  - No action sequencing
  - Global cooldown only
*/

class ActionSelector {
  /**
   * Create an action selector
   * @param {EventBus} eventBus - Event bus for emitting decision events
   * @param {Object} config - Configuration options
   * @param {number} config.noiseLevel - Amount of randomness (0-1, default 0.1)
   * @param {number} config.inhibitionThreshold - Minimum weight to consider (0-1, default 0.3)
   * @param {number} config.actionCooldown - Minimum ms between decisions (default 0)
   */
  constructor(eventBus, config = {}) {
    this.eventBus = eventBus;
    this.noiseLevel = config.noiseLevel ?? 0.1;
    this.inhibitionThreshold = config.inhibitionThreshold ?? 0.3;
    this.actionCooldown = config.actionCooldown ?? 0;
    this.lastDecisionTime = 0;
  }

  /**
   * Select an action from available options based on drive state
   * @param {Object} driveState - Current drive values { driveName: value }
   * @param {Array} availableActions - Actions to choose from
   * @returns {Object|null} Selected action or null if inhibited/on cooldown
   */
  select(driveState, availableActions) {
    const now = Date.now();

    // Check cooldown
    if (this.actionCooldown > 0 && (now - this.lastDecisionTime) < this.actionCooldown) {
      return null;
    }

    // No actions available
    if (!availableActions || availableActions.length === 0) {
      this.eventBus.emit('decision:inhibited', {
        driveState,
        reason: 'no actions available'
      });
      return null;
    }

    // Calculate weights for each action
    const weights = {};
    for (const action of availableActions) {
      const driveValue = driveState[action.satisfiesDrive] ?? 0;
      const baseWeight = action.weight ?? 1.0;
      const noise = 1.0 + (Math.random() * 2 - 1) * this.noiseLevel; // (1-noiseLevel) to (1+noiseLevel)

      weights[action.id] = driveValue * baseWeight * noise;
    }

    // Filter actions below inhibition threshold
    const validActions = availableActions.filter(action =>
      weights[action.id] >= this.inhibitionThreshold
    );

    // All actions inhibited
    if (validActions.length === 0) {
      this.eventBus.emit('decision:inhibited', {
        driveState,
        weights,
        reason: 'all actions below inhibition threshold'
      });
      return null;
    }

    // Normalize weights to probabilities
    const validWeights = validActions.map(action => weights[action.id]);
    const totalWeight = validWeights.reduce((sum, w) => sum + w, 0);

    // Weighted random selection
    let random = Math.random() * totalWeight;
    let selectedAction = null;
    let selectedWeight = 0;

    for (let i = 0; i < validActions.length; i++) {
      random -= validWeights[i];
      if (random <= 0) {
        selectedAction = validActions[i];
        selectedWeight = validWeights[i];
        break;
      }
    }

    // Fallback to last action if rounding issues
    if (!selectedAction) {
      selectedAction = validActions[validActions.length - 1];
      selectedWeight = validWeights[validWeights.length - 1];
    }

    // Update cooldown timer
    this.lastDecisionTime = now;

    // Emit decision event
    this.eventBus.emit('decision:made', {
      action: selectedAction,
      driveState,
      weights,
      selectedWeight,
      totalWeight
    });

    return selectedAction;
  }

  /**
   * Set noise level (for runtime modulation)
   * @param {number} level - New noise level (0-1)
   */
  setNoiseLevel(level) {
    if (level < 0 || level > 1) {
      throw new Error('Noise level must be between 0 and 1');
    }
    this.noiseLevel = level;
  }

  /**
   * Set inhibition threshold (for runtime modulation)
   * @param {number} threshold - New threshold (0-1)
   */
  setInhibitionThreshold(threshold) {
    if (threshold < 0 || threshold > 1) {
      throw new Error('Inhibition threshold must be between 0 and 1');
    }
    this.inhibitionThreshold = threshold;
  }

  /**
   * Set action cooldown (for runtime modulation)
   * @param {number} cooldown - New cooldown in ms
   */
  setActionCooldown(cooldown) {
    if (cooldown < 0) {
      throw new Error('Action cooldown must be >= 0');
    }
    this.actionCooldown = cooldown;
  }

  /**
   * Reset the cooldown timer (for testing)
   */
  resetCooldown() {
    this.lastDecisionTime = 0;
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ActionSelector;
}
