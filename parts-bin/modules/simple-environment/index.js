/*
NAME:        SimpleEnvironment
PURPOSE:     Bounded 2D space with entity position and discoverable objects
INPUTS:      eventBus (EventBus), config (width, height, objects[], entityRadius, discoveryRange)
OUTPUTS:     Movement results, collision/discovery events
DEPENDENCIES: EventBus
VERSION:     1

EXAMPLE:
  const env = new SimpleEnvironment(bus, {
    width: 400,
    height: 300,
    objects: [
      { id: 'food1', x: 100, y: 100, type: 'food', radius: 10 }
    ]
  });

  const result = env.moveEntity('north', 10);
  // { x: 200, y: 140, collisions: [], discoveries: [...] }

LIMITATIONS:
  - Single entity only
  - Circle collision detection
  - No physics/momentum
  - Static objects
*/

class SimpleEnvironment {
  /**
   * Create a simple 2D environment
   * @param {EventBus} eventBus - Event bus for emitting environment events
   * @param {Object} config - Configuration options
   * @param {number} config.width - Environment width (default 400)
   * @param {number} config.height - Environment height (default 300)
   * @param {number} config.startX - Entity starting X (default center)
   * @param {number} config.startY - Entity starting Y (default center)
   * @param {number} config.entityRadius - Entity collision radius (default 5)
   * @param {number} config.discoveryRange - Distance to discover objects (default 25)
   * @param {Array} config.objects - Initial objects in environment
   */
  constructor(eventBus, config = {}) {
    this.eventBus = eventBus;
    this.width = config.width ?? 400;
    this.height = config.height ?? 300;
    this.entityRadius = config.entityRadius ?? 5;
    this.discoveryRange = config.discoveryRange ?? 25;

    // Entity position
    this.entityPosition = {
      x: config.startX ?? this.width / 2,
      y: config.startY ?? this.height / 2
    };

    // Objects in the environment
    this.objects = (config.objects ?? []).map(obj => ({
      ...obj,
      discovered: false
    }));

    // Track discovered object IDs
    this.discoveredObjects = new Set();
  }

  /**
   * Move entity in a direction
   * @param {string} direction - Direction to move: 'north', 'south', 'east', 'west', 'northeast', 'northwest', 'southeast', 'southwest', or 'random'
   * @param {number} distance - Distance to move in pixels
   * @returns {Object} Movement result with new position, collisions, and discoveries
   */
  moveEntity(direction, distance) {
    const from = { ...this.entityPosition };

    // Handle random direction
    if (direction === 'random') {
      const directions = ['north', 'south', 'east', 'west', 'northeast', 'northwest', 'southeast', 'southwest'];
      direction = directions[Math.floor(Math.random() * directions.length)];
    }

    // Calculate movement vector
    let dx = 0;
    let dy = 0;

    switch (direction.toLowerCase()) {
      case 'north':
        dy = -distance;
        break;
      case 'south':
        dy = distance;
        break;
      case 'east':
        dx = distance;
        break;
      case 'west':
        dx = -distance;
        break;
      case 'northeast':
        dx = distance / Math.sqrt(2);
        dy = -distance / Math.sqrt(2);
        break;
      case 'northwest':
        dx = -distance / Math.sqrt(2);
        dy = -distance / Math.sqrt(2);
        break;
      case 'southeast':
        dx = distance / Math.sqrt(2);
        dy = distance / Math.sqrt(2);
        break;
      case 'southwest':
        dx = -distance / Math.sqrt(2);
        dy = distance / Math.sqrt(2);
        break;
      default:
        throw new Error(`Unknown direction: ${direction}`);
    }

    // Calculate new position
    let newX = this.entityPosition.x + dx;
    let newY = this.entityPosition.y + dy;

    // Check boundary collisions
    const collisions = [];
    let boundaryHit = false;

    if (newX - this.entityRadius < 0) {
      newX = this.entityRadius;
      boundaryHit = true;
      collisions.push({
        type: 'edge',
        edge: 'west',
        position: { x: newX, y: newY }
      });
    }
    if (newX + this.entityRadius > this.width) {
      newX = this.width - this.entityRadius;
      boundaryHit = true;
      collisions.push({
        type: 'edge',
        edge: 'east',
        position: { x: newX, y: newY }
      });
    }
    if (newY - this.entityRadius < 0) {
      newY = this.entityRadius;
      boundaryHit = true;
      collisions.push({
        type: 'edge',
        edge: 'north',
        position: { x: newX, y: newY }
      });
    }
    if (newY + this.entityRadius > this.height) {
      newY = this.height - this.entityRadius;
      boundaryHit = true;
      collisions.push({
        type: 'edge',
        edge: 'south',
        position: { x: newX, y: newY }
      });
    }

    // Update position
    this.entityPosition = { x: newX, y: newY };

    // Calculate actual distance moved
    const actualDistance = Math.sqrt(
      Math.pow(newX - from.x, 2) + Math.pow(newY - from.y, 2)
    );

    // Check for object collisions and discoveries
    const discoveries = [];

    for (const obj of this.objects) {
      const dist = this._calculateDistance(this.entityPosition, obj);

      // Collision detection (circles overlapping)
      const collisionDist = this.entityRadius + obj.radius;
      if (dist < collisionDist) {
        collisions.push({
          type: 'object',
          object: obj,
          position: { ...this.entityPosition }
        });
      }

      // Discovery detection
      if (dist <= this.discoveryRange && !this.discoveredObjects.has(obj.id)) {
        this.discoveredObjects.add(obj.id);
        obj.discovered = true;
        discoveries.push({
          object: obj,
          distance: dist,
          position: { ...this.entityPosition }
        });
      }
    }

    // Emit events
    this.eventBus.emit('environment:moved', {
      from,
      to: { ...this.entityPosition },
      distance: actualDistance
    });

    if (collisions.length > 0) {
      for (const collision of collisions) {
        this.eventBus.emit('environment:collision', collision);
      }
    }

    if (discoveries.length > 0) {
      for (const discovery of discoveries) {
        this.eventBus.emit('environment:discovery', discovery);
      }
    }

    return {
      position: { ...this.entityPosition },
      collisions,
      discoveries
    };
  }

  /**
   * Get objects within a certain range of entity
   * @param {number} range - Search radius in pixels
   * @returns {Array} Objects within range, sorted by distance (closest first)
   */
  getNearby(range) {
    const nearby = [];

    for (const obj of this.objects) {
      const dist = this._calculateDistance(this.entityPosition, obj);
      if (dist <= range) {
        nearby.push({
          ...obj,
          distance: dist
        });
      }
    }

    // Sort by distance, closest first
    nearby.sort((a, b) => a.distance - b.distance);

    return nearby;
  }

  /**
   * Get current state of environment
   * @returns {Object} Environment state
   */
  getState() {
    return {
      entity: { ...this.entityPosition },
      objects: this.objects.map(obj => ({ ...obj })),
      bounds: {
        width: this.width,
        height: this.height
      }
    };
  }

  /**
   * Reset entity to starting position and clear discoveries
   */
  reset() {
    this.entityPosition = {
      x: this.width / 2,
      y: this.height / 2
    };
    this.discoveredObjects.clear();
    for (const obj of this.objects) {
      obj.discovered = false;
    }
  }

  /**
   * Calculate distance between two points
   * @private
   */
  _calculateDistance(p1, p2) {
    return Math.sqrt(
      Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2)
    );
  }

  /**
   * Add an object to the environment
   * @param {Object} object - Object to add
   */
  addObject(object) {
    this.objects.push({
      ...object,
      discovered: false
    });
  }

  /**
   * Remove an object from the environment
   * @param {string} objectId - ID of object to remove
   */
  removeObject(objectId) {
    const index = this.objects.findIndex(obj => obj.id === objectId);
    if (index !== -1) {
      this.objects.splice(index, 1);
      this.discoveredObjects.delete(objectId);
    }
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SimpleEnvironment;
}
