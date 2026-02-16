/*
NAME:        DecayTimer
PURPOSE:     A value that drifts toward a target over time
INPUTS:      value (number), target (number), rate (number per second), min (optional), max (optional)
OUTPUTS:     Updated value after time elapsed
DEPENDENCIES: BoundedValue
VERSION:     1

EXAMPLE:
  // Drive that grows toward 1.0 at 0.01 per second
  const hunger = new DecayTimer(0.5, 1.0, 0.01, 0, 1);

  // After 10 seconds (10000ms)
  hunger.update(10000);
  console.log(hunger.get()); // ~0.6 (increased by 0.1)

  // Satisfy the drive
  hunger.set(0.2);

  // Reset to initial value
  hunger.reset();
  console.log(hunger.get()); // 0.5

LIMITATIONS:
  - Linear decay only (no exponential or other curves)
  - Rate is constant (no dynamic rate adjustment)
  - No event emissions on threshold crossings (combine with EventBus if needed)
*/

const BoundedValue = require('../bounded-value/index.js');

class DecayTimer {
  /**
   * Create a decay timer
   * @param {number} initialValue - Starting value
   * @param {number} target - Value to drift toward
   * @param {number} rate - Amount to change per second
   * @param {number} min - Minimum bound (optional, defaults to -Infinity)
   * @param {number} max - Maximum bound (optional, defaults to Infinity)
   */
  constructor(initialValue, target, rate, min = -Infinity, max = Infinity) {
    this.initialValue = initialValue;
    this.target = target;
    this.rate = rate; // units per second
    this.value = new BoundedValue(initialValue, min, max);
  }

  /**
   * Update the value based on elapsed time
   * @param {number} elapsedMs - Milliseconds elapsed since last update
   * @returns {number} New value after update
   */
  update(elapsedMs) {
    const elapsedSeconds = elapsedMs / 1000;
    const change = this.rate * elapsedSeconds;

    // Determine direction toward target
    const current = this.value.get();
    const distance = this.target - current;

    if (Math.abs(distance) < Math.abs(change)) {
      // Don't overshoot - just reach the target
      this.value.set(this.target);
    } else {
      // Move toward target
      const direction = distance > 0 ? 1 : -1;
      this.value.add(change * direction);
    }

    return this.value.get();
  }

  /**
   * Get current value
   * @returns {number} Current value
   */
  get() {
    return this.value.get();
  }

  /**
   * Set value directly (e.g., to satisfy a drive)
   * @param {number} newValue - New value
   */
  set(newValue) {
    this.value.set(newValue);
  }

  /**
   * Reset to initial value
   */
  reset() {
    this.value.set(this.initialValue);
  }

  /**
   * Set a new target
   * @param {number} newTarget - New target value
   */
  setTarget(newTarget) {
    this.target = newTarget;
  }

  /**
   * Set a new rate
   * @param {number} newRate - New rate (units per second)
   */
  setRate(newRate) {
    this.rate = newRate;
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DecayTimer;
}
