/*
NAME:        DriveManager
PURPOSE:     Manages multiple named drives with decay, satisfaction, and threshold triggers
INPUTS:      driveConfig (object), eventBus (EventBus instance)
OUTPUTS:     Drive state updates and threshold events
DEPENDENCIES: BoundedValue, DecayTimer, EventBus
VERSION:     1

EXAMPLE:
  const bus = new EventBus();
  const manager = new DriveManager({
    curiosity: { baseline: 0.5, decayRate: 0.01, threshold: 0.8 },
    hunger: { baseline: 0.3, decayRate: 0.02, threshold: 0.7 }
  }, bus);

  // Time passes
  manager.update(60000); // 1 minute

  // Satisfy a drive
  manager.satisfy('hunger', 0.5);

  // Get current state
  const state = manager.getState();
  // { curiosity: 0.51, hunger: 0.0 }

LIMITATIONS:
  - All drives decay toward 1.0 (need state)
  - All drives bounded 0.0-1.0
  - Only one threshold per drive (not multiple levels)
  - No drive interactions/competition (that's for action selector)
*/

const DecayTimer = require('../../primitives/decay-timer/index.js');

class DriveManager {
  /**
   * Create a drive manager
   * @param {Object} driveConfig - Configuration for each drive
   *   Format: { driveName: { baseline, decayRate, threshold } }
   * @param {EventBus} eventBus - Event bus for emitting drive events
   */
  constructor(driveConfig, eventBus) {
    this.drives = new Map();
    this.thresholds = new Map();
    this.thresholdCrossed = new Map(); // Track if we've already emitted for this crossing
    this.eventBus = eventBus;

    // Initialize each drive
    for (const [name, config] of Object.entries(driveConfig)) {
      const { baseline, decayRate, threshold } = config;

      // Create decay timer for this drive
      // Drives grow toward 1.0 (need state) over time
      const timer = new DecayTimer(baseline, 1.0, decayRate, 0.0, 1.0);

      this.drives.set(name, timer);
      this.thresholds.set(name, threshold || 0.8);
      this.thresholdCrossed.set(name, false);
    }
  }

  /**
   * Update all drives based on elapsed time
   * @param {number} elapsedMs - Milliseconds elapsed since last update
   */
  update(elapsedMs) {
    for (const [name, timer] of this.drives) {
      const oldValue = timer.get();
      const newValue = timer.update(elapsedMs);

      // Emit change event if value changed
      if (oldValue !== newValue) {
        this.eventBus.emit('drive:changed', {
          drive: name,
          oldValue,
          newValue,
          delta: newValue - oldValue
        });
      }

      // Check threshold crossing
      this._checkThreshold(name, oldValue, newValue);
    }
  }

  /**
   * Check if drive crossed threshold
   * @private
   */
  _checkThreshold(driveName, oldValue, newValue) {
    const threshold = this.thresholds.get(driveName);
    const crossed = this.thresholdCrossed.get(driveName);

    // Crossing upward (need increasing)
    if (oldValue < threshold && newValue >= threshold && !crossed) {
      this.thresholdCrossed.set(driveName, true);
      this.eventBus.emit('drive:threshold', {
        drive: driveName,
        value: newValue,
        threshold
      });
    }

    // Crossing downward (need satisfied)
    if (oldValue >= threshold && newValue < threshold && crossed) {
      this.thresholdCrossed.set(driveName, false);
    }

    // Check for urgent state (very high need)
    if (newValue >= 0.9) {
      this.eventBus.emit('drive:urgent', {
        drive: driveName,
        value: newValue
      });
    }
  }

  /**
   * Satisfy a drive (reduce its value)
   * @param {string} driveName - Name of drive to satisfy
   * @param {number} amount - Amount to reduce (positive number)
   */
  satisfy(driveName, amount) {
    if (!this.drives.has(driveName)) {
      throw new Error(`Unknown drive: ${driveName}`);
    }

    const timer = this.drives.get(driveName);
    const oldValue = timer.get();
    const newValue = Math.max(0, oldValue - amount);

    timer.set(newValue);

    this.eventBus.emit('drive:satisfied', {
      drive: driveName,
      oldValue,
      newValue,
      amount
    });

    // Check if threshold was crossed downward
    this._checkThreshold(driveName, oldValue, newValue);
  }

  /**
   * Get current state of all drives
   * @returns {Object} Current drive values
   */
  getState() {
    const state = {};
    for (const [name, timer] of this.drives) {
      state[name] = timer.get();
    }
    return state;
  }

  /**
   * Get value of specific drive
   * @param {string} driveName - Name of drive
   * @returns {number} Current value
   */
  getDrive(driveName) {
    if (!this.drives.has(driveName)) {
      throw new Error(`Unknown drive: ${driveName}`);
    }
    return this.drives.get(driveName).get();
  }

  /**
   * Set a drive to a specific value (for testing/debugging)
   * @param {string} driveName - Name of drive
   * @param {number} value - New value
   */
  setDrive(driveName, value) {
    if (!this.drives.has(driveName)) {
      throw new Error(`Unknown drive: ${driveName}`);
    }

    const timer = this.drives.get(driveName);
    const oldValue = timer.get();
    timer.set(value);

    this.eventBus.emit('drive:changed', {
      drive: driveName,
      oldValue,
      newValue: value,
      delta: value - oldValue
    });

    this._checkThreshold(driveName, oldValue, value);
  }

  /**
   * Reset a drive to its baseline
   * @param {string} driveName - Name of drive to reset
   */
  resetDrive(driveName) {
    if (!this.drives.has(driveName)) {
      throw new Error(`Unknown drive: ${driveName}`);
    }

    this.drives.get(driveName).reset();
  }

  /**
   * Get list of drive names
   * @returns {Array<string>} Array of drive names
   */
  getDriveNames() {
    return Array.from(this.drives.keys());
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DriveManager;
}
