/*
NAME:        BoundedValue
PURPOSE:     A number that automatically clamps between min and max
INPUTS:      initial (number), min (number), max (number)
OUTPUTS:     Clamped numeric value
DEPENDENCIES: None
VERSION:     1

EXAMPLE:
  const health = new BoundedValue(50, 0, 100);

  health.set(120);   // Sets to 100 (max)
  health.get();      // Returns 100

  health.add(-30);   // Subtracts 30, now 70
  health.add(-80);   // Would be -10, clamps to 0 (min)
  health.get();      // Returns 0

LIMITATIONS:
  - Only works with numeric values
  - Min must be less than or equal to max
  - No events/callbacks on value changes (use EventBus separately if needed)
*/

class BoundedValue {
  /**
   * Create a bounded value
   * @param {number} initial - Starting value
   * @param {number} min - Minimum allowed value
   * @param {number} max - Maximum allowed value
   */
  constructor(initial, min, max) {
    if (min > max) {
      throw new Error('Min cannot be greater than max');
    }

    this.min = min;
    this.max = max;
    this.value = this._clamp(initial);
  }

  /**
   * Clamp a value between min and max
   * @private
   */
  _clamp(value) {
    return Math.max(this.min, Math.min(this.max, value));
  }

  /**
   * Set the value (will be clamped)
   * @param {number} newValue - Value to set
   */
  set(newValue) {
    this.value = this._clamp(newValue);
  }

  /**
   * Add to the current value (will be clamped)
   * @param {number} delta - Amount to add (can be negative)
   */
  add(delta) {
    this.value = this._clamp(this.value + delta);
  }

  /**
   * Get the current value
   * @returns {number} Current value
   */
  get() {
    return this.value;
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BoundedValue;
}
