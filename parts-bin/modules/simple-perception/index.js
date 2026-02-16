/*
NAME:        SimplePerception
PURPOSE:     Generates percepts from environment proximity in standard format
INPUTS:      eventBus (EventBus), environment (SimpleEnvironment), config (range, fieldOfView, minSalience)
OUTPUTS:     Array of percept objects
DEPENDENCIES: EventBus, SimpleEnvironment
VERSION:     1

EXAMPLE:
  const perception = new SimplePerception(bus, env, {
    range: 60,
    fieldOfView: 360,
    minSalience: 0.2
  });

  const percepts = perception.perceive();
  // [{ source: 'proximity', summary: 'food nearby', novelty: 1.0, ... }]

LIMITATIONS:
  - Proximity-based only
  - Simplified FOV (circle sector)
  - Simple novelty (discovered vs not)
  - No memory integration yet
*/

// Type-specific properties for percept generation
const TYPE_PROPERTIES = {
  food: { valence: 0.5, baseArousal: 0.4, importance: 0.8 },
  obstacle: { valence: -0.5, baseArousal: 0.6, importance: 0.6 },
  landmark: { valence: 0.0, baseArousal: 0.2, importance: 0.5 }
};

class SimplePerception {
  /**
   * Create a perception system
   * @param {EventBus} eventBus - Event bus for emitting perception events
   * @param {SimpleEnvironment} environment - Environment to perceive
   * @param {Object} config - Configuration options
   * @param {number} config.range - Perception range in pixels (default 60)
   * @param {number} config.fieldOfView - Field of view in degrees (default 360)
   * @param {number} config.minSalience - Minimum salience to report (default 0.1)
   * @param {number} config.heading - Current heading in degrees (default 0, north)
   */
  constructor(eventBus, environment, config = {}) {
    this.eventBus = eventBus;
    this.environment = environment;
    this.range = config.range ?? 60;
    this.fieldOfView = config.fieldOfView ?? 360;
    this.minSalience = config.minSalience ?? 0.1;
    this.heading = config.heading ?? 0;
    this.tickCount = 0;
  }

  /**
   * Perceive objects in the environment
   * @returns {Array} Array of percept objects in standard format
   */
  perceive() {
    this.tickCount++;

    // Get nearby objects from environment
    const nearby = this.environment.getNearby(this.range);

    // Filter by field of view
    const inFOV = this._filterByFieldOfView(nearby);

    // Generate percepts
    const percepts = inFOV.map(obj => this._generatePercept(obj));

    // Filter by minimum salience
    const salientPercepts = percepts.filter(p => p.salience >= this.minSalience);

    // Emit events
    if (salientPercepts.length > 0) {
      this.eventBus.emit('perception:noticed', {
        percepts: salientPercepts,
        count: salientPercepts.length
      });
    } else {
      this.eventBus.emit('perception:nothing_new', {
        reason: inFOV.length === 0 ? 'no objects in range' : 'all percepts below salience threshold'
      });
    }

    return salientPercepts;
  }

  /**
   * Generate a percept object from an environment object
   * @private
   */
  _generatePercept(obj) {
    const typeProps = TYPE_PROPERTIES[obj.type] || {
      valence: 0.0,
      baseArousal: 0.3,
      importance: 0.5
    };

    // Calculate novelty: 1.0 if new, 0.3 if already discovered
    const novelty = obj.discovered ? 0.3 : 1.0;

    // Calculate arousal: closer objects are more arousing
    const proximityFactor = 1.0 - (obj.distance / this.range); // 1.0 at 0 distance, 0.0 at max range
    const arousal = Math.min(1.0, typeProps.baseArousal + proximityFactor * 0.4);

    // Calculate salience: novelty * importance
    const salience = novelty * typeProps.importance;

    // Determine direction
    const direction = this._calculateDirection(obj);

    // Generate summary and content
    const summary = `${obj.type} ${obj.discovered ? 'seen' : 'nearby'}`;
    const content = `A ${obj.type} object is ${Math.round(obj.distance)}px to the ${direction}`;

    return {
      source: 'proximity',
      summary,
      content,
      novelty,
      valence: typeProps.valence,
      arousal,
      salience,
      timestamp: this.tickCount,
      metadata: {
        objectId: obj.id,
        objectType: obj.type,
        distance: obj.distance,
        direction
      }
    };
  }

  /**
   * Filter objects by field of view
   * @private
   */
  _filterByFieldOfView(objects) {
    // If FOV is 360, everything is visible
    if (this.fieldOfView >= 360) {
      return objects;
    }

    const entityState = this.environment.getState().entity;

    return objects.filter(obj => {
      // Calculate angle to object
      const dx = obj.x - entityState.x;
      const dy = obj.y - entityState.y;
      const angleToObject = Math.atan2(dy, dx) * (180 / Math.PI); // -180 to 180

      // Normalize heading and object angle to 0-360
      const normalizedHeading = ((this.heading % 360) + 360) % 360;
      const normalizedAngle = ((angleToObject % 360) + 360) % 360;

      // Calculate angular difference
      let diff = Math.abs(normalizedHeading - normalizedAngle);
      if (diff > 180) {
        diff = 360 - diff;
      }

      // Check if within FOV
      return diff <= this.fieldOfView / 2;
    });
  }

  /**
   * Calculate cardinal direction to object
   * @private
   */
  _calculateDirection(obj) {
    const entityState = this.environment.getState().entity;
    const dx = obj.x - entityState.x;
    const dy = obj.y - entityState.y;

    const angle = Math.atan2(dy, dx) * (180 / Math.PI); // -180 to 180

    // Convert to cardinal/intercardinal directions
    // 0° = east, 90° = south, 180° = west, -90° = north
    if (angle >= -22.5 && angle < 22.5) return 'east';
    if (angle >= 22.5 && angle < 67.5) return 'southeast';
    if (angle >= 67.5 && angle < 112.5) return 'south';
    if (angle >= 112.5 && angle < 157.5) return 'southwest';
    if (angle >= 157.5 || angle < -157.5) return 'west';
    if (angle >= -157.5 && angle < -112.5) return 'northwest';
    if (angle >= -112.5 && angle < -67.5) return 'north';
    if (angle >= -67.5 && angle < -22.5) return 'northeast';

    return 'unknown';
  }

  /**
   * Set perception range (for runtime modulation)
   * @param {number} range - New range in pixels
   */
  setRange(range) {
    if (range < 0) {
      throw new Error('Range must be >= 0');
    }
    this.range = range;
  }

  /**
   * Set field of view (for runtime modulation)
   * @param {number} fov - New FOV in degrees (0-360)
   */
  setFieldOfView(fov) {
    if (fov < 0 || fov > 360) {
      throw new Error('Field of view must be between 0 and 360');
    }
    this.fieldOfView = fov;
  }

  /**
   * Set minimum salience threshold (for runtime modulation)
   * @param {number} threshold - New threshold (0-1)
   */
  setMinSalience(threshold) {
    if (threshold < 0 || threshold > 1) {
      throw new Error('Minimum salience must be between 0 and 1');
    }
    this.minSalience = threshold;
  }

  /**
   * Set heading direction (for FOV calculations)
   * @param {number} heading - New heading in degrees (0 = north, 90 = east)
   */
  setHeading(heading) {
    this.heading = heading;
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SimplePerception;
}
