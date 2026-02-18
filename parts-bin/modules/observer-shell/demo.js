// Inline components for browser demo - Phase 2B (Terrarium Interaction)
// In production, these would be bundled from the parts-bin

// ===== EVENT BUS =====
class EventBus {
  constructor() {
    this.subscribers = new Map();
  }

  on(category, callback) {
    if (!this.subscribers.has(category)) {
      this.subscribers.set(category, new Set());
    }
    this.subscribers.get(category).add(callback);
  }

  off(category, callback) {
    if (!this.subscribers.has(category)) return;
    this.subscribers.get(category).delete(callback);
    if (this.subscribers.get(category).size === 0) {
      this.subscribers.delete(category);
    }
  }

  emit(category, data) {
    if (!this.subscribers.has(category)) return;
    const callbacks = Array.from(this.subscribers.get(category));
    callbacks.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in event callback for '${category}':`, error);
      }
    });
  }
}

// ===== BOUNDED VALUE =====
class BoundedValue {
  constructor(initial, min, max) {
    this.min = min;
    this.max = max;
    this.value = this._clamp(initial);
  }

  _clamp(value) {
    return Math.max(this.min, Math.min(this.max, value));
  }

  set(newValue) {
    this.value = this._clamp(newValue);
  }

  add(delta) {
    this.value = this._clamp(this.value + delta);
  }

  get() {
    return this.value;
  }
}

// ===== DECAY TIMER =====
class DecayTimer {
  constructor(initialValue, target, rate, min = -Infinity, max = Infinity) {
    this.initialValue = initialValue;
    this.target = target;
    this.rate = rate;
    this.value = new BoundedValue(initialValue, min, max);
  }

  update(elapsedMs) {
    const elapsedSeconds = elapsedMs / 1000;
    const change = this.rate * elapsedSeconds;
    const current = this.value.get();
    const distance = this.target - current;

    if (Math.abs(distance) < Math.abs(change)) {
      this.value.set(this.target);
    } else {
      const direction = distance > 0 ? 1 : -1;
      this.value.add(change * direction);
    }

    return this.value.get();
  }

  get() {
    return this.value.get();
  }

  set(newValue) {
    this.value.set(newValue);
  }

  reset() {
    this.value.set(this.initialValue);
  }
}

// ===== DRIVE MANAGER =====
class DriveManager {
  constructor(driveConfig, eventBus) {
    this.drives = new Map();
    this.thresholds = new Map();
    this.thresholdCrossed = new Map();
    this.eventBus = eventBus;

    for (const [name, config] of Object.entries(driveConfig)) {
      const { baseline, decayRate, threshold } = config;
      const timer = new DecayTimer(baseline, 1.0, decayRate, 0.0, 1.0);
      this.drives.set(name, timer);
      this.thresholds.set(name, threshold || 0.8);
      this.thresholdCrossed.set(name, false);
    }
  }

  update(elapsedMs) {
    for (const [name, timer] of this.drives) {
      const oldValue = timer.get();
      const newValue = timer.update(elapsedMs);

      if (oldValue !== newValue) {
        this.eventBus.emit('drive:changed', {
          drive: name,
          oldValue,
          newValue,
          delta: newValue - oldValue
        });
      }
    }
  }

  getState() {
    const state = {};
    for (const [name, timer] of this.drives) {
      state[name] = timer.get();
    }
    return state;
  }

  getDrive(driveName) {
    if (!this.drives.has(driveName)) {
      throw new Error(`Unknown drive: ${driveName}`);
    }
    return this.drives.get(driveName).get();
  }

  setDrive(driveName, value) {
    if (!this.drives.has(driveName)) {
      throw new Error(`Unknown drive: ${driveName}`);
    }
    this.drives.get(driveName).set(value);
  }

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
  }

  resetDrive(driveName) {
    if (!this.drives.has(driveName)) {
      throw new Error(`Unknown drive: ${driveName}`);
    }
    this.drives.get(driveName).reset();
  }

  getDriveNames() {
    return Array.from(this.drives.keys());
  }
}

// ===== MOOD DERIVER =====
class MoodDeriver {
  constructor(eventBus = null) {
    this.eventBus = eventBus;
    this.lastMoodLabel = null;
  }

  getMood(driveState) {
    const valence = this._computeValence(driveState);
    const arousal = this._computeArousal(driveState);
    const label = this._labelMood(valence, arousal, driveState);

    if (this.eventBus && label !== this.lastMoodLabel) {
      this.eventBus.emit('mood:changed', {
        oldMood: this.lastMoodLabel,
        newMood: label,
        valence,
        arousal
      });
      this.lastMoodLabel = label;
    }

    return { valence, arousal, label };
  }

  _computeValence(drives) {
    const { curiosity = 0, comfort = 0, hunger = 0, fatigue = 0 } = drives;
    let valence = 0;
    valence += (1 - comfort) * 0.3;
    valence += (1 - hunger) * 0.3;
    valence += (1 - fatigue) * 0.2;
    const normalized = (valence - 0.4) * 2;
    return Math.max(-1, Math.min(1, normalized));
  }

  _computeArousal(drives) {
    const { curiosity = 0, hunger = 0, fatigue = 0 } = drives;
    let arousal = 0;
    arousal += curiosity * 0.5;
    arousal += hunger * 0.4;
    arousal -= fatigue * 0.6;
    return Math.max(0, Math.min(1, arousal));
  }

  _labelMood(valence, arousal, drives) {
    if (arousal > 0.6) {
      return valence > 0.2 ? 'curious' : 'anxious';
    } else if (arousal > 0.3) {
      return valence > 0.2 ? 'content' : 'neutral';
    } else {
      return valence > 0.2 ? 'relaxed' : 'sleepy';
    }
  }
}

// ===== ACTION SELECTOR =====
class ActionSelector {
  constructor(eventBus, config = {}) {
    this.eventBus = eventBus;
    this.noiseLevel = config.noiseLevel ?? 0.1;
    this.inhibitionThreshold = config.inhibitionThreshold ?? 0.3;
    this.actionCooldown = config.actionCooldown ?? 0;
    this.lastDecisionTime = 0;
  }

  select(driveState, availableActions) {
    const now = Date.now();

    if (this.actionCooldown > 0 && (now - this.lastDecisionTime) < this.actionCooldown) {
      return null;
    }

    if (!availableActions || availableActions.length === 0) {
      this.eventBus.emit('decision:inhibited', {
        driveState,
        reason: 'no actions available'
      });
      return null;
    }

    const weights = {};
    for (const action of availableActions) {
      const driveValue = driveState[action.satisfiesDrive] ?? 0;
      const baseWeight = action.weight ?? 1.0;
      const noise = 1.0 + (Math.random() * 2 - 1) * this.noiseLevel;
      weights[action.id] = driveValue * baseWeight * noise;
    }

    const validActions = availableActions.filter(action =>
      weights[action.id] >= this.inhibitionThreshold
    );

    if (validActions.length === 0) {
      this.eventBus.emit('decision:inhibited', {
        driveState,
        weights,
        reason: 'all actions below inhibition threshold'
      });
      return null;
    }

    const validWeights = validActions.map(action => weights[action.id]);
    const totalWeight = validWeights.reduce((sum, w) => sum + w, 0);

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

    if (!selectedAction) {
      selectedAction = validActions[validActions.length - 1];
      selectedWeight = validWeights[validWeights.length - 1];
    }

    this.lastDecisionTime = now;

    this.eventBus.emit('decision:made', {
      action: selectedAction,
      driveState,
      weights,
      selectedWeight,
      totalWeight
    });

    return selectedAction;
  }
}

// ===== SIMPLE ENVIRONMENT =====
class SimpleEnvironment {
  constructor(eventBus, config = {}) {
    this.eventBus = eventBus;
    this.width = config.width ?? 400;
    this.height = config.height ?? 300;
    this.entityRadius = config.entityRadius ?? 5;
    this.discoveryRange = config.discoveryRange ?? 25;

    this.entityPosition = {
      x: config.startX ?? this.width / 2,
      y: config.startY ?? this.height / 2
    };

    this.objects = (config.objects ?? []).map(obj => ({
      ...obj,
      discovered: false
    }));

    this.discoveredObjects = new Set();
  }

  moveEntity(direction, distance) {
    const from = { ...this.entityPosition };

    if (direction === 'random') {
      const directions = ['north', 'south', 'east', 'west', 'northeast', 'northwest', 'southeast', 'southwest'];
      direction = directions[Math.floor(Math.random() * directions.length)];
    }

    let dx = 0;
    let dy = 0;

    switch (direction.toLowerCase()) {
      case 'north': dy = -distance; break;
      case 'south': dy = distance; break;
      case 'east': dx = distance; break;
      case 'west': dx = -distance; break;
      case 'northeast': dx = distance / Math.sqrt(2); dy = -distance / Math.sqrt(2); break;
      case 'northwest': dx = -distance / Math.sqrt(2); dy = -distance / Math.sqrt(2); break;
      case 'southeast': dx = distance / Math.sqrt(2); dy = distance / Math.sqrt(2); break;
      case 'southwest': dx = -distance / Math.sqrt(2); dy = distance / Math.sqrt(2); break;
      default: throw new Error(`Unknown direction: ${direction}`);
    }

    let newX = this.entityPosition.x + dx;
    let newY = this.entityPosition.y + dy;

    const collisions = [];

    if (newX - this.entityRadius < 0) {
      newX = this.entityRadius;
      collisions.push({ type: 'edge', edge: 'west', position: { x: newX, y: newY } });
    }
    if (newX + this.entityRadius > this.width) {
      newX = this.width - this.entityRadius;
      collisions.push({ type: 'edge', edge: 'east', position: { x: newX, y: newY } });
    }
    if (newY - this.entityRadius < 0) {
      newY = this.entityRadius;
      collisions.push({ type: 'edge', edge: 'north', position: { x: newX, y: newY } });
    }
    if (newY + this.entityRadius > this.height) {
      newY = this.height - this.entityRadius;
      collisions.push({ type: 'edge', edge: 'south', position: { x: newX, y: newY } });
    }

    this.entityPosition = { x: newX, y: newY };

    const actualDistance = Math.sqrt(
      Math.pow(newX - from.x, 2) + Math.pow(newY - from.y, 2)
    );

    const discoveries = [];

    for (const obj of this.objects) {
      const dist = this._calculateDistance(this.entityPosition, obj);

      const collisionDist = this.entityRadius + obj.radius;
      if (dist < collisionDist) {
        collisions.push({
          type: 'object',
          object: obj,
          position: { ...this.entityPosition }
        });
      }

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

    nearby.sort((a, b) => a.distance - b.distance);

    return nearby;
  }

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

  addObject(object) {
    this.objects.push({
      ...object,
      discovered: false
    });
  }

  removeObject(objectId) {
    const index = this.objects.findIndex(obj => obj.id === objectId);
    if (index !== -1) {
      this.objects.splice(index, 1);
      this.discoveredObjects.delete(objectId);
    }
  }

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

  _calculateDistance(p1, p2) {
    return Math.sqrt(
      Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2)
    );
  }
}

// ===== SIMPLE PERCEPTION =====
const TYPE_PROPERTIES = {
  food: { valence: 0.5, baseArousal: 0.4, importance: 0.8 },
  obstacle: { valence: -0.5, baseArousal: 0.6, importance: 0.6 },
  landmark: { valence: 0.0, baseArousal: 0.2, importance: 0.5 }
};

class SimplePerception {
  constructor(eventBus, environment, config = {}) {
    this.eventBus = eventBus;
    this.environment = environment;
    this.range = config.range ?? 60;
    this.fieldOfView = config.fieldOfView ?? 360;
    this.minSalience = config.minSalience ?? 0.1;
    this.heading = config.heading ?? 0;
    this.tickCount = 0;
  }

  perceive() {
    this.tickCount++;

    const nearby = this.environment.getNearby(this.range);
    const inFOV = this._filterByFieldOfView(nearby);
    const percepts = inFOV.map(obj => this._generatePercept(obj));
    const salientPercepts = percepts.filter(p => p.salience >= this.minSalience);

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

  _generatePercept(obj) {
    const typeProps = TYPE_PROPERTIES[obj.type] || {
      valence: 0.0,
      baseArousal: 0.3,
      importance: 0.5
    };

    const novelty = obj.discovered ? 0.3 : 1.0;
    const proximityFactor = 1.0 - (obj.distance / this.range);
    const arousal = Math.min(1.0, typeProps.baseArousal + proximityFactor * 0.4);
    const salience = novelty * typeProps.importance;

    const direction = this._calculateDirection(obj);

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

  _filterByFieldOfView(objects) {
    if (this.fieldOfView >= 360) {
      return objects;
    }

    const entityState = this.environment.getState().entity;

    return objects.filter(obj => {
      const dx = obj.x - entityState.x;
      const dy = obj.y - entityState.y;
      const angleToObject = Math.atan2(dy, dx) * (180 / Math.PI);

      const normalizedHeading = ((this.heading % 360) + 360) % 360;
      const normalizedAngle = ((angleToObject % 360) + 360) % 360;

      let diff = Math.abs(normalizedHeading - normalizedAngle);
      if (diff > 180) {
        diff = 360 - diff;
      }

      return diff <= this.fieldOfView / 2;
    });
  }

  _calculateDirection(obj) {
    const entityState = this.environment.getState().entity;
    const dx = obj.x - entityState.x;
    const dy = obj.y - entityState.y;

    const angle = Math.atan2(dy, dx) * (180 / Math.PI);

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
}

// ===== SPRITE RENDERER =====
class SpriteRenderer {
  constructor(eventBus, canvasContext, config = {}) {
    this.eventBus = eventBus;
    this.ctx = canvasContext;
    this.spriteSize = config.spriteSize ?? 24;
    this.color = config.color ?? '#4ecdc4';
    this.animationSpeed = config.animationSpeed ?? 1.0;

    this.frame = 0;
    this.bounceOffset = 0;
    this.jitterOffset = { x: 0, y: 0 };
  }

  render(position, mood, name) {
    const valence = mood.valence ?? 0;
    const arousal = mood.arousal ?? 0;

    const speedMult = 0.5 + (arousal * 1.5);
    const bounceAmount = valence > 0 ? (2 + valence * 3) : 0;
    const jitterAmount = (arousal > 0.6 && valence < 0) ? 2 : 0;

    this.frame += this.animationSpeed * speedMult;

    this.bounceOffset = bounceAmount > 0
      ? Math.sin(this.frame * 0.1) * bounceAmount
      : 0;

    if (jitterAmount > 0) {
      this.jitterOffset = {
        x: (Math.random() * 2 - 1) * jitterAmount,
        y: (Math.random() * 2 - 1) * jitterAmount
      };
    } else {
      this.jitterOffset = { x: 0, y: 0 };
    }

    const finalX = position.x + this.jitterOffset.x;
    const finalY = position.y + this.bounceOffset + this.jitterOffset.y;

    // Lobster emoji
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = `${this.spriteSize}px serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('🦞', finalX, finalY);

    // Name above creature
    if (name) {
      this.ctx.font = '10px Monaco, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'bottom';
      this.ctx.shadowColor = 'rgba(0,0,0,0.8)';
      this.ctx.shadowBlur = 3;
      this.ctx.fillStyle = '#aaa';
      this.ctx.fillText(name, finalX, finalY - this.spriteSize / 2 - 4);
      this.ctx.shadowColor = 'transparent';
      this.ctx.shadowBlur = 0;
    }

    // Mood label below creature
    if (mood.label) {
      this.ctx.font = '11px Monaco, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.shadowColor = 'rgba(0,0,0,0.8)';
      this.ctx.shadowBlur = 3;
      this.ctx.fillStyle = '#e0e0e0';
      this.ctx.fillText(mood.label, finalX, finalY + this.spriteSize / 2 + 4);
      this.ctx.shadowColor = 'transparent';
      this.ctx.shadowBlur = 0;
    }

    this.eventBus.emit('sprite:rendered', {
      position: { x: finalX, y: finalY },
      mood,
      frame: this.frame,
      bounceOffset: this.bounceOffset,
      jitterOffset: this.jitterOffset
    });
  }

  clear() {
    if (this.ctx && this.ctx.canvas) {
      this.ctx.clearRect(0, 0, this.ctx.canvas.width, this.ctx.canvas.height);
    }
  }

  resetAnimation() {
    this.frame = 0;
  }
}

// ===== DIRECTION RESOLVER =====
const OPPOSITES = {
  north: 'south', south: 'north',
  east: 'west', west: 'east',
  northeast: 'southwest', southwest: 'northeast',
  northwest: 'southeast', southeast: 'northwest'
};

function resolveDirection(fromX, fromY, toX, toY) {
  const dx = toX - fromX;
  const dy = toY - fromY;

  if (dx === 0 && dy === 0) return 'none';

  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  if (angle >= -22.5 && angle < 22.5) return 'east';
  if (angle >= 22.5 && angle < 67.5) return 'southeast';
  if (angle >= 67.5 && angle < 112.5) return 'south';
  if (angle >= 112.5 && angle < 157.5) return 'southwest';
  if (angle >= 157.5 || angle < -157.5) return 'west';
  if (angle >= -157.5 && angle < -112.5) return 'northwest';
  if (angle >= -112.5 && angle < -67.5) return 'north';
  if (angle >= -67.5 && angle < -22.5) return 'northeast';

  return 'none';
}

function oppositeDirection(direction) {
  return OPPOSITES[direction] || 'none';
}

// ===== ACTION GENERATOR =====
class ActionGenerator {
  constructor(config = {}) {
    this.resolveDirection = config.resolveDirection;
    this.oppositeDirection = config.oppositeDirection;
    this.typeActions = config.typeActions || {};
    this.baselineActions = config.baselineActions || [];
    this.approachDistance = config.approachDistance ?? 15;
    this.interactRange = config.interactRange ?? 15;
  }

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

    for (const baseline of this.baselineActions) {
      actions.push({ ...baseline });
    }

    return actions;
  }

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
      const effectiveInteractRange = this._getInteractRange(typeConfig);

      if (distance <= effectiveInteractRange) {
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

  _getInteractRange(typeConfig) {
    for (const [name, config] of Object.entries(typeConfig)) {
      if (name !== 'approach' && name !== 'flee' && config.interactRange) {
        return config.interactRange;
      }
    }
    return this.interactRange;
  }

  _getInteractAction(typeConfig) {
    for (const [name, config] of Object.entries(typeConfig)) {
      if (name !== 'approach' && name !== 'flee') {
        return { name, config };
      }
    }
    return null;
  }
}

// ===== ASSOCIATIVE MAP =====
class AssociativeMap {
  constructor(config = {}) {
    this.decayRate = config.decayRate ?? 0.001;
    this.maxEntries = config.maxEntries ?? 100;
    this.reinforceAmount = config.reinforceAmount ?? 0.2;
    this.initialStrength = config.initialStrength ?? 0.3;
    this.associations = new Map();
  }

  reinforce(key, valence, tick) {
    const clamped = Math.max(-1, Math.min(1, valence));

    if (this.associations.has(key)) {
      const entry = this.associations.get(key);
      const blendWeight = entry.strength;
      entry.valence = entry.valence * blendWeight + clamped * (1 - blendWeight);
      entry.valence = Math.max(-1, Math.min(1, entry.valence));
      entry.strength = Math.min(1, entry.strength + this.reinforceAmount);
      entry.reinforcements++;
      entry.lastUpdated = tick;
    } else {
      if (this.associations.size >= this.maxEntries) {
        this._evictWeakest();
      }
      this.associations.set(key, {
        valence: clamped,
        strength: this.initialStrength,
        reinforcements: 1,
        lastUpdated: tick
      });
    }
  }

  query(key) {
    if (!this.associations.has(key)) return null;
    return { ...this.associations.get(key) };
  }

  queryByPrefix(prefix) {
    const results = [];
    for (const [key, association] of this.associations) {
      if (key.startsWith(prefix)) {
        results.push({ key, association: { ...association } });
      }
    }
    return results;
  }

  decay(elapsedMs) {
    const decayAmount = this.decayRate * (elapsedMs / 1000);
    const toEvict = [];
    for (const [key, entry] of this.associations) {
      entry.strength -= decayAmount;
      if (entry.strength < 0.05) toEvict.push(key);
    }
    for (const key of toEvict) this.associations.delete(key);
  }

  size() { return this.associations.size; }

  getState() {
    const state = {};
    for (const [key, entry] of this.associations) state[key] = { ...entry };
    return state;
  }

  _evictWeakest() {
    let weakestKey = null;
    let weakestStrength = Infinity;
    for (const [key, entry] of this.associations) {
      if (entry.strength < weakestStrength) {
        weakestStrength = entry.strength;
        weakestKey = key;
      }
    }
    if (weakestKey !== null) this.associations.delete(weakestKey);
  }
}

// ===== EPISODIC MEMORY =====
class EpisodicMemory {
  constructor(eventBus, config = {}) {
    this.eventBus = eventBus;
    this.maxEpisodes = config.maxEpisodes ?? 200;
    this.decayRate = config.decayRate ?? 0.002;
    this.salienceDecayMultiplier = config.salienceDecayMultiplier ?? 0.5;
    this.evictionThreshold = config.evictionThreshold ?? 0.1;
    this.episodes = [];
    this.nextId = 1;
  }

  record(episode) {
    const totalDriveImpact = this._computeTotalDriveImpact(episode.driveChanges);
    const isInteraction = episode.type === 'interaction';
    const salience = Math.min(1.0, totalDriveImpact * 2.0 + (isInteraction ? 0.3 : 0));

    const recorded = {
      id: this.nextId++,
      tick: episode.tick,
      action: episode.action,
      type: episode.type,
      location: episode.location ? { ...episode.location } : null,
      objectType: episode.objectType || null,
      objectId: episode.objectId || null,
      driveChanges: episode.driveChanges ? { ...episode.driveChanges } : {},
      mood: episode.mood || null,
      salience,
      strength: 1.0
    };

    if (this.episodes.length >= this.maxEpisodes) this._evictWeakest();
    this.episodes.push(recorded);

    this.eventBus.emit('memory:recorded', {
      id: recorded.id,
      action: recorded.action,
      objectType: recorded.objectType,
      salience: recorded.salience
    });

    return { ...recorded };
  }

  query(filter = {}) {
    let results = this.episodes;
    if (filter.type) results = results.filter(ep => ep.type === filter.type);
    if (filter.objectType) results = results.filter(ep => ep.objectType === filter.objectType);
    if (filter.region) results = results.filter(ep => ep.location && ep.location.region === filter.region);
    if (filter.minSalience !== undefined) results = results.filter(ep => ep.salience >= filter.minSalience);
    if (filter.minStrength !== undefined) results = results.filter(ep => ep.strength >= filter.minStrength);
    results = results.slice().sort((a, b) => b.strength - a.strength);
    if (filter.limit) results = results.slice(0, filter.limit);
    return results.map(ep => ({ ...ep }));
  }

  decay(elapsedMs) {
    let forgottenCount = 0;
    this.episodes = this.episodes.filter(ep => {
      const effectiveRate = this.decayRate * (1.0 - ep.salience * this.salienceDecayMultiplier);
      const decayAmount = effectiveRate * (elapsedMs / 1000);
      ep.strength -= decayAmount;
      if (ep.strength < this.evictionThreshold) { forgottenCount++; return false; }
      return true;
    });
    if (forgottenCount > 0) {
      this.eventBus.emit('memory:forgotten', { count: forgottenCount });
    }
  }

  size() { return this.episodes.length; }

  getState() {
    return {
      episodeCount: this.episodes.length,
      episodes: this.episodes.map(ep => ({ ...ep }))
    };
  }

  _computeTotalDriveImpact(driveChanges) {
    if (!driveChanges) return 0;
    let total = 0;
    for (const delta of Object.values(driveChanges)) total += Math.abs(delta);
    return total;
  }

  _evictWeakest() {
    let weakestIdx = 0;
    let weakestScore = Infinity;
    for (let i = 0; i < this.episodes.length; i++) {
      const score = this.episodes[i].strength * this.episodes[i].salience;
      if (score < weakestScore) { weakestScore = score; weakestIdx = i; }
    }
    this.episodes.splice(weakestIdx, 1);
  }
}

// ===== REGION GRID HELPERS =====
function positionToRegion(x, y, envWidth, envHeight, cols, rows) {
  const col = Math.min(cols - 1, Math.max(0, Math.floor(x / (envWidth / cols))));
  const row = Math.min(rows - 1, Math.max(0, Math.floor(y / (envHeight / rows))));
  return `${col},${row}`;
}

function regionToCenter(regionKey, envWidth, envHeight, cols, rows) {
  const [col, row] = regionKey.split(',').map(Number);
  const cellW = envWidth / cols;
  const cellH = envHeight / rows;
  return {
    x: col * cellW + cellW / 2,
    y: row * cellH + cellH / 2
  };
}

// ===== CREATURE V2 =====
class CreatureV2 {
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

    // Memory components
    this.associativeMap = components.associativeMap || null;
    this.episodicMemory = components.episodicMemory || null;
    this.memoryConfig = components.memoryConfig || {};
    this.regionGrid = this.memoryConfig.regionGrid || { cols: 4, rows: 4 };
    this.recallThreshold = this.memoryConfig.recallThreshold ?? 0.3;
    this.memoryActionWeight = this.memoryConfig.memoryActionWeight ?? 1.0;
    this.tickCount = 0;

    this.eatenFood = [];
    this.isGrabbed = false;
    this.name = null;

    this.bus.on('tick', (data) => this.onTick(data.elapsedMs));
  }

  onTick(elapsedMs) {
    this.tickCount++;

    // 1. Update drives
    this.driveManager.update(elapsedMs);

    // 2. Compute mood
    const driveState = this.driveManager.getState();
    const mood = this.moodDeriver.getMood(driveState);

    // 3. Decay memories
    if (this.associativeMap) this.associativeMap.decay(elapsedMs);
    if (this.episodicMemory) this.episodicMemory.decay(elapsedMs);

    // If grabbed, skip autonomous behavior but still render
    if (this.isGrabbed) {
      this._processRespawns(elapsedMs);
      const position = this.environment.getState().entity;
      this.renderer.render(position, mood, this.name);
      return;
    }

    // Snapshot drives before action for memory recording
    const drivesBefore = { ...driveState };

    // 4. Perceive
    const percepts = this.perception.perceive();

    // 5. Generate actions from percepts
    const actions = this.actionGenerator.generate(percepts);

    // 6. Generate memory actions
    const memoryActions = this._generateMemoryActions(driveState);
    for (const ma of memoryActions) actions.push(ma);

    // 7. Select action
    const action = this.actionSelector.select(driveState, actions);

    // 8. Execute action
    if (action) {
      this._executeAction(action, elapsedMs);
    }

    // 9. Record episode
    if (action) {
      const drivesAfter = this.driveManager.getState();
      this._recordMemory(action, drivesBefore, drivesAfter, mood.label);
    }

    // 10. Process respawns
    this._processRespawns(elapsedMs);

    // 11. Render
    const position = this.environment.getState().entity;
    this.renderer.render(position, mood, this.name);
  }

  _generateMemoryActions(driveState) {
    if (!this.associativeMap || !this.episodicMemory) return [];

    // Find dominant unsatisfied drive above 0.4
    let dominantDrive = null;
    let dominantValue = 0;
    for (const [drive, value] of Object.entries(driveState)) {
      if (value > 0.4 && value > dominantValue) {
        dominantDrive = drive;
        dominantValue = value;
      }
    }
    if (!dominantDrive) return [];

    // Query associative map for regions with positive valence + strength above threshold
    const regionAssociations = this.associativeMap.queryByPrefix('region:');
    const candidates = regionAssociations.filter(r =>
      r.association.valence > 0 && r.association.strength >= this.recallThreshold
    );

    if (candidates.length === 0) return [];

    const envState = this.environment.getState();
    const entityPos = envState.entity;
    const memoryActions = [];

    // Map drive names to the objectTypes that help them
    const driveToObjectType = { hunger: 'food', curiosity: 'landmark' };
    const helpfulObjectType = driveToObjectType[dominantDrive];

    for (const candidate of candidates) {
      const regionKey = candidate.key.replace('region:', '');

      // Check episodic memory for episodes that helped the dominant drive in this region
      const episodes = this.episodicMemory.query({
        region: regionKey,
        minStrength: 0.2,
        limit: 10
      });

      // Filter for episodes where the dominant drive decreased (was helped)
      const helpfulEpisodes = episodes.filter(ep => {
        if (helpfulObjectType && ep.objectType === helpfulObjectType) return true;
        if (ep.driveChanges && ep.driveChanges[dominantDrive] < 0) return true;
        return false;
      });

      if (helpfulEpisodes.length === 0) continue;

      // Generate recall action pointing toward region center
      const center = regionToCenter(
        regionKey,
        this.environment.width,
        this.environment.height,
        this.regionGrid.cols,
        this.regionGrid.rows
      );

      const direction = resolveDirection(entityPos.x, entityPos.y, center.x, center.y);
      if (direction === 'none') continue;

      const episodeWeight = Math.min(1, helpfulEpisodes.length / 3);
      const weight = this.memoryActionWeight * candidate.association.strength * episodeWeight;

      memoryActions.push({
        id: `recall_${regionKey}_for_${dominantDrive}`,
        satisfiesDrive: dominantDrive,
        cost: 0,
        weight: weight,
        movement: { direction, distance: 15 },
        fatigueCost: 0.01
      });
    }

    if (memoryActions.length > 0) {
      this.bus.emit('memory:recalled', {
        regionCount: memoryActions.length,
        drive: dominantDrive,
        driveValue: dominantValue
      });
    }

    return memoryActions;
  }

  _recordMemory(action, drivesBefore, drivesAfter, mood) {
    if (!this.associativeMap || !this.episodicMemory) return;

    // Compute drive deltas
    const driveChanges = {};
    let totalImpact = 0;
    for (const [drive, before] of Object.entries(drivesBefore)) {
      const after = drivesAfter[drive] ?? before;
      const delta = after - before;
      if (Math.abs(delta) > 0.001) {
        driveChanges[drive] = delta;
        totalImpact += Math.abs(delta);
      }
    }

    // Determine episode type
    const isInteraction = !!action.interactTarget;
    const isMovement = !!action.movement;
    const type = isInteraction ? 'interaction' : isMovement ? 'movement' : 'rest';

    // Skip low-salience movement (routine wandering)
    if (type === 'movement' && totalImpact < 0.03) return;

    const envState = this.environment.getState();
    const pos = envState.entity;
    const regionKey = positionToRegion(
      pos.x, pos.y,
      this.environment.width, this.environment.height,
      this.regionGrid.cols, this.regionGrid.rows
    );

    const objectType = this._getObjectType(action.interactTarget);

    // Record episode
    this.episodicMemory.record({
      tick: this.tickCount,
      action: action.id,
      type,
      location: { x: pos.x, y: pos.y, region: regionKey },
      objectType,
      objectId: action.interactTarget || null,
      driveChanges,
      mood
    });

    // Reinforce associative map
    // Experience valence: negative drive deltas are positive (hunger going down = good)
    let experienceValence = 0;
    for (const delta of Object.values(driveChanges)) {
      experienceValence -= delta; // drives going down = positive experience
    }
    experienceValence = Math.max(-1, Math.min(1, experienceValence));

    this.associativeMap.reinforce(`region:${regionKey}`, experienceValence, this.tickCount);
    if (objectType) {
      this.associativeMap.reinforce(`objectType:${objectType}`, experienceValence, this.tickCount);
    }
  }

  _getObjectType(objectId) {
    if (!objectId) return null;

    // Check live environment objects
    const envState = this.environment.getState();
    const liveObj = envState.objects.find(obj => obj.id === objectId);
    if (liveObj) return liveObj.type;

    // Check eaten food array
    const eaten = this.eatenFood.find(f => f.id === objectId);
    if (eaten) return eaten.type;

    return null;
  }

  _executeAction(action, elapsedMs) {
    if (action.movement) {
      this.environment.moveEntity(action.movement.direction, action.movement.distance);

      if (action.fatigueCost && action.fatigueCost > 0) {
        this._addToDrive('fatigue', action.fatigueCost);
      }
    }

    if (action.satisfiesDrive && action.cost > 0) {
      this.driveManager.satisfy(action.satisfiesDrive, action.cost);
    }

    if (action.interactTarget) {
      this._handleInteraction(action);
    }

    this.bus.emit('creature:acted', {
      actionId: action.id,
      satisfiesDrive: action.satisfiesDrive,
      interactTarget: action.interactTarget || null
    });
  }

  _handleInteraction(action) {
    if (action.id.startsWith('eat_')) {
      this._eatFood(action.interactTarget);
    }
  }

  _eatFood(foodId) {
    const envState = this.environment.getState();
    const foodObj = envState.objects.find(obj => obj.id === foodId);

    if (!foodObj) return;

    const isUserDropped = foodObj.id.includes('_user_');

    // Only queue respawn for built-in food, not user-dropped objects
    if (!isUserDropped) {
      this.eatenFood.push({
        id: foodObj.id,
        x: foodObj.x,
        y: foodObj.y,
        type: foodObj.type,
        radius: foodObj.radius,
        timeRemaining: this.foodRespawnMs
      });
    }

    this.environment.removeObject(foodId);

    this.bus.emit('creature:ate', {
      objectId: foodId,
      respawnIn: isUserDropped ? 0 : this.foodRespawnMs
    });
  }

  _processRespawns(elapsedMs) {
    const stillEaten = [];

    for (const food of this.eatenFood) {
      food.timeRemaining -= elapsedMs;

      if (food.timeRemaining <= 0) {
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

  _addToDrive(driveName, amount) {
    try {
      const current = this.driveManager.getDrive(driveName);
      this.driveManager.setDrive(driveName, Math.min(1.0, current + amount));
    } catch (e) {
      // Drive doesn't exist, skip
    }
  }

  recordExternalEvent(eventData) {
    if (!this.episodicMemory) return;

    // Apply drive changes if specified
    if (eventData.driveChanges) {
      for (const [drive, delta] of Object.entries(eventData.driveChanges)) {
        this._addToDrive(drive, delta);
      }
    }

    // Compute region from location
    const location = eventData.location || {};
    if (location.x !== undefined && location.y !== undefined && !location.region) {
      location.region = positionToRegion(
        location.x, location.y,
        this.environment.width, this.environment.height,
        this.regionGrid.cols, this.regionGrid.rows
      );
    }

    const episode = this.episodicMemory.record({
      tick: this.tickCount,
      action: eventData.action,
      type: eventData.type || 'manipulation',
      location,
      objectType: eventData.objectType || null,
      driveChanges: eventData.driveChanges || {},
      mood: eventData.mood || null
    });

    // Reinforce associative map for the location region
    if (this.associativeMap && location.region) {
      const valence = eventData.associativeValence ?? 0.2;
      this.associativeMap.reinforce(`region:${location.region}`, valence, this.tickCount);
    }

    return episode;
  }

  getState() {
    return {
      drives: this.driveManager.getState(),
      mood: this.moodDeriver.getMood(this.driveManager.getState()),
      environment: this.environment.getState(),
      frame: this.renderer.frame,
      eatenFood: this.eatenFood.map(f => ({ id: f.id, timeRemaining: f.timeRemaining }))
    };
  }

  reset() {
    const driveNames = this.driveManager.getDriveNames();
    driveNames.forEach(name => this.driveManager.resetDrive(name));
    this.environment.reset();
    this.renderer.resetAnimation();
    this.eatenFood = [];
  }
}

// ===== TICK LOOP =====
class TickLoop {
  constructor(tickRateMs, eventBus) {
    this.baseTickRate = tickRateMs;
    this.tickRate = tickRateMs;
    this.eventBus = eventBus;
    this.intervalId = null;
    this.tickCount = 0;
    this.lastTickTime = null;
    this.isRunning = false;
    this.isPaused = false;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.tickCount = 0;
    this.lastTickTime = Date.now();
    this.intervalId = setInterval(() => this._tick(), this.tickRate);
  }

  _tick() {
    if (this.isPaused) return;
    const now = Date.now();
    const elapsedMs = this.lastTickTime ? now - this.lastTickTime : this.tickRate;
    this.lastTickTime = now;
    this.tickCount++;
    this.eventBus.emit('tick', { count: this.tickCount, elapsedMs, timestamp: now });
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    this.tickCount = 0;
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    if (!this.isPaused) return;
    this.isPaused = false;
    this.lastTickTime = Date.now();
  }

  setSpeed(multiplier) {
    const wasRunning = this.isRunning && !this.isPaused;
    this.stop();
    this.tickRate = this.baseTickRate / multiplier;
    if (wasRunning) this.start();
  }
}

// ===== OBSERVER =====
class Observer {
  constructor() {
    this.bus = new EventBus();
    this.canvas = document.getElementById('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.logEl = document.getElementById('log');
    this.currentSpeed = 1;

    // Get canvas size for responsive environment
    const canvasRect = this.canvas.getBoundingClientRect();
    const envWidth = canvasRect.width;
    const envHeight = canvasRect.height;

    // Phase 1.5 config with responsive positioning
    const config = {
      environment: {
        width: envWidth,
        height: envHeight,
        objects: [
          { id: "food1", x: envWidth * 0.15, y: envHeight * 0.15, type: "food", radius: 8 },
          { id: "food2", x: envWidth * 0.85, y: envHeight * 0.15, type: "food", radius: 8 },
          { id: "obstacle1", x: envWidth * 0.5, y: envHeight * 0.5, type: "obstacle", radius: 12 },
          { id: "landmark1", x: envWidth * 0.85, y: envHeight * 0.85, type: "landmark", radius: 10 },
          { id: "food3", x: envWidth * 0.15, y: envHeight * 0.85, type: "food", radius: 8 }
        ]
      },
      drives: {
        curiosity: { baseline: 0.5, decayRate: 0.02, threshold: 0.75 },
        hunger: { baseline: 0.3, decayRate: 0.015, threshold: 0.7 },
        fatigue: { baseline: 0.0, decayRate: 0.005, threshold: 0.8 }
      },
      perception: {
        range: 60,
        fieldOfView: 360,
        minSalience: 0.2
      },
      actionSelector: {
        noiseLevel: 0.15,
        inhibitionThreshold: 0.15,
        actionCooldown: 500
      },
      sprite: {
        size: 24,
        color: "#4ecdc4"
      },
      actionGenerator: {
        resolveDirection,
        oppositeDirection,
        typeActions: {
          food: {
            approach: { satisfiesDrive: 'hunger', weight: 1.2 },
            eat: { satisfiesDrive: 'hunger', cost: 0.4, weight: 1.5, interactRange: 15 }
          },
          landmark: {
            approach: { satisfiesDrive: 'curiosity', weight: 1.0 },
            investigate: { satisfiesDrive: 'curiosity', cost: 0.3, weight: 1.2, interactRange: 20 }
          },
          obstacle: {
            flee: { satisfiesDrive: null, weight: 0.8 }
          }
        },
        baselineActions: [
          { id: 'explore_random', satisfiesDrive: 'curiosity', cost: 0.05, weight: 0.6,
            movement: { direction: 'random', distance: 15 }, fatigueCost: 0.02 },
          { id: 'rest', satisfiesDrive: 'fatigue', cost: 0.15, weight: 0.4, movement: null }
        ],
        approachDistance: 15,
        interactRange: 15
      },
      foodRespawnMs: 15000,
      memory: {
        regionGrid: { cols: 4, rows: 4 },
        associativeMap: { decayRate: 0.001, maxEntries: 100, reinforceAmount: 0.2, initialStrength: 0.3 },
        episodicMemory: { maxEpisodes: 200, decayRate: 0.002, salienceDecayMultiplier: 0.5, evictionThreshold: 0.1 },
        recallThreshold: 0.3,
        memoryActionWeight: 1.0
      }
    };

    // Create Phase 1.5 creature
    const driveManager = new DriveManager(config.drives, this.bus);
    const moodDeriver = new MoodDeriver(this.bus);
    const actionSelector = new ActionSelector(this.bus, config.actionSelector);
    const environment = new SimpleEnvironment(this.bus, config.environment);
    const perception = new SimplePerception(this.bus, environment, config.perception);
    const renderer = new SpriteRenderer(this.bus, this.ctx, config.sprite);
    const actionGenerator = new ActionGenerator(config.actionGenerator);

    // Create memory components
    const associativeMap = new AssociativeMap(config.memory.associativeMap);
    const episodicMemory = new EpisodicMemory(this.bus, config.memory.episodicMemory);

    // Setup canvas and rendering BEFORE creating creature
    // This ensures environment renders before sprite
    this.setupCanvas();

    // Subscribe to tick BEFORE creature does, so environment renders first
    this.bus.on('tick', (data) => {
      // Clear and draw environment before creature tick
      this.renderEnvironment();

      if (data.count % 10 === 0) {
        this.log(`#${data.count}`, 'tick', 'tick');
      }
    });

    this.creature = new CreatureV2({
      bus: this.bus,
      driveManager,
      moodDeriver,
      actionSelector,
      environment,
      perception,
      renderer,
      actionGenerator,
      foodRespawnMs: config.foodRespawnMs,
      associativeMap,
      episodicMemory,
      memoryConfig: config.memory
    });

    this.tickLoop = new TickLoop(100, this.bus);

    // Interaction state
    this.isDragging = false;
    this.dragStartPos = null;
    this.userObjectCounter = 0;
    this.lastTapTime = 0;
    this.lastTapPos = null;
    this.emojiPickerPos = null;

    this.setupEventListeners();
    this.setupControls();
    this.setupPanel();
    this.setupTerrariumInteraction();
    this.renderEnvironment();
  }

  setupCanvas() {
    const resize = () => {
      // Set canvas internal resolution to match display size
      const rect = this.canvas.getBoundingClientRect();
      this.canvas.width = rect.width;
      this.canvas.height = rect.height;

      // Update environment bounds to match canvas size (if creature exists)
      if (this.creature) {
        this.creature.environment.width = rect.width;
        this.creature.environment.height = rect.height;
        this.renderEnvironment();
      }
    };
    resize();
    window.addEventListener('resize', resize);
  }

  renderEnvironment() {
    // Draw background
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw environment objects
    const state = this.creature.environment.getState();
    for (const obj of state.objects) {
      const alpha = obj.discovered ? 0.5 : 0.2;
      const color = obj.type === 'food' ? `rgba(78,205,196,${alpha})` :
                    obj.type === 'obstacle' ? `rgba(255,107,107,${alpha})` :
                    `rgba(149,165,166,${alpha})`;

      this.ctx.fillStyle = color;
      this.ctx.beginPath();
      this.ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
      this.ctx.fill();

      // Label — use custom emoji if set, otherwise default by type
      const emoji = obj.emoji || (obj.type === 'food' ? '🍕' : obj.type === 'obstacle' ? '🪨' : '⭐');
      this.ctx.font = '14px serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillText(emoji, obj.x, obj.y);
    }
  }

  setupEventListeners() {
    this.bus.on('drive:changed', (data) => {
      this.log(`${data.drive}:  ${data.newValue.toFixed(2)}`, data.drive, 'drive');
    });

    this.bus.on('mood:changed', (data) => {
      this.log(`${data.newMood}  (v:${data.valence.toFixed(2)} a:${data.arousal.toFixed(2)})`, 'mood', 'mood');
    });

    this.bus.on('decision:made', (data) => {
      this.log(`action: ${data.action.id}`, 'decision', 'decision');
    });

    this.bus.on('decision:inhibited', (data) => {
      this.log(`inhibited: ${data.reason}`, 'decision', 'decision');
    });

    this.bus.on('environment:discovery', (data) => {
      this.log(`discovered: ${data.object.id} (${Math.round(data.distance)}px)`, 'environment', 'environment');
    });

    this.bus.on('perception:noticed', (data) => {
      this.log(`perceived ${data.count} object(s)`, 'perception', 'perception');
    });

    this.bus.on('creature:acted', (data) => {
      if (data.interactTarget) {
        this.log(`${data.actionId} → ${data.interactTarget}`, 'creature', 'creature');
      }
    });

    this.bus.on('creature:ate', (data) => {
      this.log(`ate ${data.objectId} (respawns in ${(data.respawnIn / 1000).toFixed(0)}s)`, 'creature', 'creature');
    });

    this.bus.on('environment:respawned', (data) => {
      this.log(`${data.objectId} respawned`, 'environment', 'environment');
    });

    this.bus.on('memory:recorded', (data) => {
      this.log(`recorded: ${data.action} (${data.objectType || 'none'}) sal:${data.salience.toFixed(2)}`, 'memory', 'memory');
    });

    this.bus.on('memory:recalled', (data) => {
      this.log(`recall: ${data.regionCount} region(s) for ${data.drive} (${data.driveValue.toFixed(2)})`, 'memory', 'memory');
    });

    this.bus.on('memory:forgotten', (data) => {
      this.log(`forgot ${data.count} episode(s) (decay)`, 'memory', 'memory');
    });

    // Terrarium interaction events
    this.bus.on('terrarium:object-added', (data) => {
      this.log(`dropped ${data.emoji} ${data.type} at (${Math.round(data.x)}, ${Math.round(data.y)})`, 'terrarium', 'terrarium');
    });

    this.bus.on('terrarium:object-removed', (data) => {
      this.log(`removed ${data.type} at (${Math.round(data.x)}, ${Math.round(data.y)})`, 'terrarium', 'terrarium');
    });

    this.bus.on('creature:grabbed', () => {
      this.log('grabbed', 'creature', 'creature');
    });

    this.bus.on('creature:placed', (data) => {
      this.log(`placed (traveled ${data.distance}px)`, 'creature', 'creature');
    });

    this.bus.on('creature:named', (data) => {
      this.log(`named "${data.name}"`, 'creature', 'creature');
    });
  }

  setupControls() {
    document.getElementById('startBtn').onclick = () => {
      this.tickLoop.start();
      this.log('creature started', 'system', 'system');
    };

    document.getElementById('pauseBtn').onclick = () => {
      if (this.tickLoop.isPaused) {
        this.tickLoop.resume();
        this.log('resumed', 'system', 'system');
      } else {
        this.tickLoop.pause();
        this.log('paused', 'system', 'system');
      }
    };

    document.getElementById('speedBtn').onclick = () => {
      this.currentSpeed = this.currentSpeed === 1 ? 2 : this.currentSpeed === 2 ? 5 : 1;
      this.tickLoop.setSpeed(this.currentSpeed);
      document.getElementById('speedBtn').textContent = `Speed: ${this.currentSpeed}x`;
      this.log(`speed: ${this.currentSpeed}x`, 'system', 'system');
    };
  }

  setupPanel() {
    const panel = document.getElementById('bottomPanel');
    const handle = document.getElementById('panelHandle');
    handle.addEventListener('click', () => {
      panel.classList.toggle('expanded');
      // Recalc canvas after panel transition finishes
      setTimeout(() => {
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        this.creature.environment.width = rect.width;
        this.creature.environment.height = rect.height;
        this.renderEnvironment();
      }, 320);
    });
  }

  setupTerrariumInteraction() {
    const picker = document.getElementById('emojiPicker');
    const nameOverlay = document.getElementById('nameInput');
    const nameField = document.getElementById('nameField');

    // --- Coordinate conversion ---
    const getCanvasCoords = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    };

    // --- Hit detection ---
    const hitCreature = (pos) => {
      const entityPos = this.creature.environment.entityPosition;
      const dx = pos.x - entityPos.x;
      const dy = pos.y - entityPos.y;
      return Math.sqrt(dx * dx + dy * dy) < 24; // generous touch target
    };

    const hitObject = (pos) => {
      const state = this.creature.environment.getState();
      for (const obj of state.objects) {
        const dx = pos.x - obj.x;
        const dy = pos.y - obj.y;
        if (Math.sqrt(dx * dx + dy * dy) < obj.radius + 8) {
          return obj;
        }
      }
      return null;
    };

    // --- Emoji picker ---
    const showPicker = (x, y) => {
      this.emojiPickerPos = { x, y };
      // Clamp to stay in view
      const rect = this.canvas.getBoundingClientRect();
      const pickerW = 148; // 3 * 44 + gaps + padding
      const pickerH = 148;
      const px = Math.min(x, rect.width - pickerW);
      const py = Math.min(y, rect.height - pickerH);
      picker.style.left = `${Math.max(0, px)}px`;
      picker.style.top = `${Math.max(0, py)}px`;
      picker.classList.add('visible');
    };

    const hidePicker = () => {
      picker.classList.remove('visible');
      this.emojiPickerPos = null;
    };

    const hideNameInput = () => {
      nameOverlay.classList.remove('visible');
    };

    // Emoji option clicks
    picker.addEventListener('pointerdown', (e) => {
      const option = e.target.closest('.emoji-option');
      if (!option) return;
      e.stopPropagation();

      const emoji = option.dataset.emoji;
      const row = option.closest('.emoji-row');
      const type = row.dataset.type;
      const radiusByType = { food: 8, obstacle: 12, landmark: 10 };
      const id = `${type}_user_${this.userObjectCounter++}`;
      const pos = this.emojiPickerPos;

      this.creature.environment.addObject({
        id, x: pos.x, y: pos.y, type,
        radius: radiusByType[type] || 8,
        emoji
      });

      this.bus.emit('terrarium:object-added', { id, emoji, type, x: pos.x, y: pos.y });
      hidePicker();
    });

    // Name input handling
    const commitName = () => {
      const val = nameField.value.trim();
      if (val) {
        this.creature.name = val;
        this.bus.emit('creature:named', { name: val });
      }
      hideNameInput();
    };

    nameField.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitName();
      } else if (e.key === 'Escape') {
        hideNameInput();
      }
    });

    nameField.addEventListener('blur', () => {
      // Small delay so clicking away registers before hiding
      setTimeout(() => commitName(), 100);
    });

    // Prevent pointer events on overlays from reaching canvas
    nameOverlay.addEventListener('pointerdown', (e) => e.stopPropagation());

    // --- Pointer events on canvas ---
    this.canvas.addEventListener('pointerdown', (e) => {
      const pos = getCanvasCoords(e);

      // If picker is showing, dismiss it on tap outside
      if (picker.classList.contains('visible')) {
        hidePicker();
        return;
      }

      // If name input showing, dismiss it
      if (nameOverlay.classList.contains('visible')) {
        commitName();
        return;
      }

      // Check for double-tap on creature (naming)
      const now = Date.now();
      if (hitCreature(pos)) {
        if (now - this.lastTapTime < 300 && this.lastTapPos) {
          // Double-tap → show name input
          const entityPos = this.creature.environment.entityPosition;
          nameField.value = this.creature.name || '';
          nameOverlay.style.left = `${entityPos.x - 60}px`;
          nameOverlay.style.top = `${entityPos.y - 50}px`;
          nameOverlay.classList.add('visible');
          nameField.focus();
          this.lastTapTime = 0;
          return;
        }

        // First tap on creature — start drag
        this.lastTapTime = now;
        this.lastTapPos = { ...pos };
        this.isDragging = true;
        this.dragStartPos = { ...this.creature.environment.entityPosition };
        this.creature.isGrabbed = true;
        this.canvas.setPointerCapture(e.pointerId);
        this.bus.emit('creature:grabbed', {});
        return;
      }

      this.lastTapTime = now;
      this.lastTapPos = { ...pos };

      // Check for tap on user-dropped object (removal)
      const hitObj = hitObject(pos);
      if (hitObj && hitObj.id.includes('_user_')) {
        this.creature.environment.removeObject(hitObj.id);
        this.bus.emit('terrarium:object-removed', {
          id: hitObj.id, type: hitObj.type, x: hitObj.x, y: hitObj.y
        });
        return;
      }

      // Tap on empty space → show emoji picker
      if (!hitObj) {
        showPicker(pos.x, pos.y);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const pos = getCanvasCoords(e);
      // Clamp to bounds
      const env = this.creature.environment;
      env.entityPosition.x = Math.max(env.entityRadius, Math.min(env.width - env.entityRadius, pos.x));
      env.entityPosition.y = Math.max(env.entityRadius, Math.min(env.height - env.entityRadius, pos.y));
    });

    const endDrag = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.creature.isGrabbed = false;

      const currentPos = { ...this.creature.environment.entityPosition };
      const dx = currentPos.x - this.dragStartPos.x;
      const dy = currentPos.y - this.dragStartPos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Emit placed event
      this.bus.emit('creature:placed', {
        from: this.dragStartPos,
        to: currentPos,
        distance: Math.round(distance)
      });

      // Record memory event — arousal spike from being moved
      const mood = this.creature.moodDeriver.getMood(this.creature.driveManager.getState());
      this.creature.recordExternalEvent({
        action: 'grabbed_and_placed',
        type: 'manipulation',
        location: { x: currentPos.x, y: currentPos.y },
        driveChanges: { curiosity: 0.15 },
        mood: mood.label,
        associativeValence: 0.2 // destination gets positive association
      });

      // If creature was grabbed from a content region, reinforce origin with slight negative
      if (this.creature.associativeMap && mood.valence > 0.2) {
        const originRegion = positionToRegion(
          this.dragStartPos.x, this.dragStartPos.y,
          this.creature.environment.width, this.creature.environment.height,
          this.creature.regionGrid.cols, this.creature.regionGrid.rows
        );
        this.creature.associativeMap.reinforce(
          `region:${originRegion}`, -0.1, this.creature.tickCount
        );
      }

      this.dragStartPos = null;
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  log(message, category, type) {
    const entry = document.createElement('div');
    entry.className = 'log-entry';

    const tick = document.createElement('span');
    tick.className = 'log-tick';
    tick.textContent = `#${this.tickLoop.tickCount}`;

    const cat = document.createElement('span');
    cat.className = `log-category ${type}`;
    cat.textContent = `[${category}]`;

    const msg = document.createElement('span');
    msg.className = 'log-message';
    msg.textContent = message;

    entry.appendChild(tick);
    entry.appendChild(cat);
    entry.appendChild(msg);

    this.logEl.appendChild(entry);
    this.logEl.scrollTop = this.logEl.scrollHeight;

    while (this.logEl.children.length > 100) {
      this.logEl.removeChild(this.logEl.firstChild);
    }
  }
}

// Start the observer
const observer = new Observer();
observer.log('Observer initialized - Phase 2B (Terrarium Interaction)', 'system', 'system');
observer.log('Tap to drop objects · Drag the lobster · Double-tap to name it', 'system', 'system');
observer.log('Click "Start" to begin', 'system', 'system');
