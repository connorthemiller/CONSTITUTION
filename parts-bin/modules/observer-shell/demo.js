// Inline components for browser demo - Phase 3 (Individuality & Social)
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
  constructor(driveConfig, eventBus, creatureId = null) {
    this.drives = new Map();
    this.thresholds = new Map();
    this.thresholdCrossed = new Map();
    this.eventBus = eventBus;
    this.creatureId = creatureId;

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
          creatureId: this.creatureId,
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
      creatureId: this.creatureId,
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
  constructor(eventBus = null, creatureId = null) {
    this.eventBus = eventBus;
    this.creatureId = creatureId;
    this.lastMoodLabel = null;
  }

  getMood(driveState) {
    const valence = this._computeValence(driveState);
    const arousal = this._computeArousal(driveState);
    const label = this._labelMood(valence, arousal, driveState);

    if (this.eventBus && label !== this.lastMoodLabel) {
      this.eventBus.emit('mood:changed', {
        creatureId: this.creatureId,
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
  constructor(eventBus, config = {}, creatureId = null) {
    this.eventBus = eventBus;
    this.creatureId = creatureId;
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
        creatureId: this.creatureId,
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
        creatureId: this.creatureId,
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
      creatureId: this.creatureId,
      action: selectedAction,
      driveState,
      weights,
      selectedWeight,
      totalWeight
    });

    return selectedAction;
  }
}

// ===== SIMPLE ENVIRONMENT (Multi-Entity) =====
class SimpleEnvironment {
  constructor(eventBus, config = {}) {
    this.eventBus = eventBus;
    this.width = config.width ?? 400;
    this.height = config.height ?? 300;
    this.discoveryRange = config.discoveryRange ?? 25;

    // Phase 3: Multi-entity support
    this.entities = new Map(); // entityId → { x, y, radius }
    this.discoveredObjects = new Map(); // entityId → Set of objectIds

    this.objects = (config.objects ?? []).map(obj => ({
      ...obj,
      discovered: false
    }));
  }

  addEntity(id, x, y, radius = 5) {
    this.entities.set(id, { x, y, radius });
    this.discoveredObjects.set(id, new Set());
  }

  removeEntity(id) {
    this.entities.delete(id);
    this.discoveredObjects.delete(id);
  }

  getEntityPosition(id) {
    const entity = this.entities.get(id);
    if (!entity) return null;
    return { x: entity.x, y: entity.y };
  }

  setEntityPosition(id, x, y) {
    const entity = this.entities.get(id);
    if (!entity) return;
    entity.x = x;
    entity.y = y;
  }

  moveEntity(entityId, direction, distance) {
    const entity = this.entities.get(entityId);
    if (!entity) return { position: { x: 0, y: 0 }, collisions: [], discoveries: [] };

    const from = { x: entity.x, y: entity.y };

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

    let newX = entity.x + dx;
    let newY = entity.y + dy;

    const collisions = [];

    if (newX - entity.radius < 0) {
      newX = entity.radius;
      collisions.push({ type: 'edge', edge: 'west', position: { x: newX, y: newY } });
    }
    if (newX + entity.radius > this.width) {
      newX = this.width - entity.radius;
      collisions.push({ type: 'edge', edge: 'east', position: { x: newX, y: newY } });
    }
    if (newY - entity.radius < 0) {
      newY = entity.radius;
      collisions.push({ type: 'edge', edge: 'north', position: { x: newX, y: newY } });
    }
    if (newY + entity.radius > this.height) {
      newY = this.height - entity.radius;
      collisions.push({ type: 'edge', edge: 'south', position: { x: newX, y: newY } });
    }

    entity.x = newX;
    entity.y = newY;

    const actualDistance = Math.sqrt(
      Math.pow(newX - from.x, 2) + Math.pow(newY - from.y, 2)
    );

    const discoveries = [];
    const entityDiscovered = this.discoveredObjects.get(entityId);

    for (const obj of this.objects) {
      const dist = this._calculateDistance(entity, obj);

      const collisionDist = entity.radius + obj.radius;
      if (dist < collisionDist) {
        collisions.push({
          type: 'object',
          object: obj,
          position: { x: entity.x, y: entity.y }
        });
      }

      if (dist <= this.discoveryRange && entityDiscovered && !entityDiscovered.has(obj.id)) {
        entityDiscovered.add(obj.id);
        obj.discovered = true;
        discoveries.push({
          object: obj,
          distance: dist,
          position: { x: entity.x, y: entity.y }
        });
      }
    }

    // Entity-to-entity collision detection
    for (const [otherId, other] of this.entities) {
      if (otherId === entityId) continue;
      const dist = this._calculateDistance(entity, other);
      if (dist < entity.radius + other.radius + 10) {
        this.eventBus.emit('environment:entity-collision', {
          entityId, otherId, distance: dist
        });
      }
    }

    this.eventBus.emit('environment:moved', {
      entityId,
      from,
      to: { x: entity.x, y: entity.y },
      distance: actualDistance
    });

    if (collisions.length > 0) {
      for (const collision of collisions) {
        this.eventBus.emit('environment:collision', { ...collision, entityId });
      }
    }

    if (discoveries.length > 0) {
      for (const discovery of discoveries) {
        this.eventBus.emit('environment:discovery', { ...discovery, entityId });
      }
    }

    return {
      position: { x: entity.x, y: entity.y },
      collisions,
      discoveries
    };
  }

  getNearby(entityId, range) {
    const entity = this.entities.get(entityId);
    if (!entity) return [];

    const entityDiscovered = this.discoveredObjects.get(entityId);
    const nearby = [];

    for (const obj of this.objects) {
      const dist = this._calculateDistance(entity, obj);
      if (dist <= range) {
        nearby.push({
          ...obj,
          distance: dist,
          discovered: entityDiscovered ? entityDiscovered.has(obj.id) : false
        });
      }
    }

    nearby.sort((a, b) => a.distance - b.distance);
    return nearby;
  }

  getNearbyEntities(entityId, range) {
    const entity = this.entities.get(entityId);
    if (!entity) return [];

    const nearby = [];
    for (const [otherId, other] of this.entities) {
      if (otherId === entityId) continue;
      const dist = this._calculateDistance(entity, other);
      if (dist <= range) {
        nearby.push({ id: otherId, x: other.x, y: other.y, distance: dist });
      }
    }
    nearby.sort((a, b) => a.distance - b.distance);
    return nearby;
  }

  getState() {
    const entities = {};
    for (const [id, entity] of this.entities) {
      entities[id] = { x: entity.x, y: entity.y, radius: entity.radius };
    }
    return {
      entities,
      objects: this.objects.map(obj => ({ ...obj })),
      bounds: { width: this.width, height: this.height }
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
      for (const [, discovered] of this.discoveredObjects) {
        discovered.delete(objectId);
      }
    }
  }

  reset() {
    this.entities.clear();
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

// ===== SIMPLE PERCEPTION (Multi-Entity + Social) =====
const TYPE_PROPERTIES = {
  food: { valence: 0.5, baseArousal: 0.4, importance: 0.8 },
  obstacle: { valence: -0.5, baseArousal: 0.6, importance: 0.6 },
  landmark: { valence: 0.0, baseArousal: 0.2, importance: 0.5 },
  creature: { valence: 0.1, baseArousal: 0.3, importance: 0.7 }
};

class SimplePerception {
  constructor(eventBus, environment, entityId, config = {}) {
    this.eventBus = eventBus;
    this.environment = environment;
    this.entityId = entityId;
    this.range = config.range ?? 60;
    this.fieldOfView = config.fieldOfView ?? 360;
    this.minSalience = config.minSalience ?? 0.1;
    this.heading = config.heading ?? 0;
    this.tickCount = 0;
  }

  perceive() {
    this.tickCount++;

    // Object perception
    const nearby = this.environment.getNearby(this.entityId, this.range);
    const inFOV = this._filterByFieldOfView(nearby);
    const percepts = inFOV.map(obj => this._generatePercept(obj));

    // Entity perception (social)
    const nearbyEntities = this.environment.getNearbyEntities(this.entityId, this.range);
    for (const entity of nearbyEntities) {
      percepts.push(this._generateEntityPercept(entity));
    }

    const salientPercepts = percepts.filter(p => p.salience >= this.minSalience);

    if (salientPercepts.length > 0) {
      this.eventBus.emit('perception:noticed', {
        creatureId: this.entityId,
        percepts: salientPercepts,
        count: salientPercepts.length
      });
    } else {
      this.eventBus.emit('perception:nothing_new', {
        creatureId: this.entityId,
        reason: inFOV.length === 0 && nearbyEntities.length === 0
          ? 'no objects in range'
          : 'all percepts below salience threshold'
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

  _generateEntityPercept(entity) {
    const typeProps = TYPE_PROPERTIES.creature;
    const proximityFactor = 1.0 - (entity.distance / this.range);
    const arousal = Math.min(1.0, typeProps.baseArousal + proximityFactor * 0.4);
    const direction = this._calculateDirection(entity);

    return {
      source: 'proximity',
      summary: 'creature nearby',
      content: `A creature is ${Math.round(entity.distance)}px to the ${direction}`,
      novelty: 0.8,
      valence: typeProps.valence,
      arousal,
      salience: typeProps.importance * 0.8,
      timestamp: this.tickCount,
      metadata: {
        objectId: entity.id,
        objectType: 'creature',
        distance: entity.distance,
        direction,
        entityId: entity.id
      }
    };
  }

  _filterByFieldOfView(objects) {
    if (this.fieldOfView >= 360) {
      return objects;
    }

    const entityPos = this.environment.getEntityPosition(this.entityId);
    if (!entityPos) return objects;

    return objects.filter(obj => {
      const dx = obj.x - entityPos.x;
      const dy = obj.y - entityPos.y;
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
    const entityPos = this.environment.getEntityPosition(this.entityId);
    if (!entityPos) return 'unknown';
    const dx = obj.x - entityPos.x;
    const dy = obj.y - entityPos.y;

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

// ===== SPRITE RENDERER (Per-Species) =====
const SPECIES_COLORS = {
  '🦞': '#ff6b6b',
  '🦀': '#ffa502',
  '🦐': '#ff6348',
  '🦑': '#a29bfe'
};

class SpriteRenderer {
  constructor(eventBus, canvasContext, config = {}) {
    this.eventBus = eventBus;
    this.ctx = canvasContext;
    this.spriteSize = config.spriteSize ?? 24;
    this.species = config.species || '🦞';
    this.animationSpeed = config.animationSpeed ?? 1.0;
    this.creatureId = config.creatureId || null;

    this.frame = 0;
    this.bounceOffset = 0;
    this.jitterOffset = { x: 0, y: 0 };

    // Behavioral expression effects
    this.effects = {
      scalePulse: 0,
      trail: [],
      flinch: { x: 0, y: 0, active: false },
      sleepySway: 0,
      sparkles: []
    };
    this.lastPosition = null;

    this.setupEffectListeners();
  }

  setupEffectListeners() {
    this.eventBus.on('creature:ate', (data) => {
      if (data.creatureId === this.creatureId) {
        this.effects.scalePulse = 1.0;
      }
    });

    this.eventBus.on('environment:discovery', (data) => {
      if (data.entityId === this.creatureId) {
        this.effects.scalePulse = 1.0;
        this._spawnSparkles(8);
      }
    });

    this.eventBus.on('creature:grabbed', (data) => {
      if (data.creatureId === this.creatureId) {
        this.effects.flinch = { x: 0, y: -4, active: true };
      }
    });

    this.eventBus.on('creature:placed', (data) => {
      if (data.creatureId === this.creatureId && data.distance > 50) {
        this.effects.flinch = { x: 0, y: -4, active: true };
      }
    });
  }

  _updateEffects(position, mood) {
    // Decay scale pulse
    if (this.effects.scalePulse > 0) {
      this.effects.scalePulse = Math.max(0, this.effects.scalePulse - 0.04);
    }

    // Trail: push position if moving, manage buffer
    if (this.lastPosition) {
      const dx = position.x - this.lastPosition.x;
      const dy = position.y - this.lastPosition.y;
      const speed = Math.sqrt(dx * dx + dy * dy);
      if (speed > 1.5) {
        this.effects.trail.push({ x: this.lastPosition.x, y: this.lastPosition.y, alpha: 0.6 });
        if (this.effects.trail.length > 4) this.effects.trail.shift();
      }
    }
    // Fade trail alphas
    for (let i = this.effects.trail.length - 1; i >= 0; i--) {
      this.effects.trail[i].alpha -= 0.06;
      if (this.effects.trail[i].alpha <= 0) this.effects.trail.splice(i, 1);
    }
    this.lastPosition = { x: position.x, y: position.y };

    // Flinch spring-back
    if (this.effects.flinch.active) {
      this.effects.flinch.x *= 0.7;
      this.effects.flinch.y *= 0.7;
      if (Math.abs(this.effects.flinch.x) < 0.2 && Math.abs(this.effects.flinch.y) < 0.2) {
        this.effects.flinch = { x: 0, y: 0, active: false };
      }
    }

    // Sleepy sway: advance phase only when sleepy
    if (mood.label === 'sleepy') {
      this.effects.sleepySway += 0.06;
    } else {
      // Smoothly decay sway when not sleepy
      this.effects.sleepySway *= 0.9;
    }

    // Update sparkle particles
    for (let i = this.effects.sparkles.length - 1; i >= 0; i--) {
      const s = this.effects.sparkles[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.92;
      s.vy *= 0.92;
      s.alpha -= 0.03;
      if (s.alpha <= 0) this.effects.sparkles.splice(i, 1);
    }
  }

  _spawnSparkles(count) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.5;
      const speed = 1.5 + Math.random() * 2;
      this.effects.sparkles.push({
        x: 0, y: 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1.0
      });
    }
  }

  render(position, mood, name, bubbleState, stageScale = 1.0) {
    const valence = mood.valence ?? 0;
    const arousal = mood.arousal ?? 0;

    // Update effects
    this._updateEffects(position, mood);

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

    // Sleepy sway offset
    const swayOffset = this.effects.sleepySway > 0.01
      ? Math.sin(this.effects.sleepySway) * 3
      : 0;

    const finalX = position.x + this.jitterOffset.x + swayOffset + this.effects.flinch.x;
    const finalY = position.y + this.bounceOffset + this.jitterOffset.y + this.effects.flinch.y;

    const speciesColor = SPECIES_COLORS[this.species] || '#aaa';

    // Draw trail dots
    for (const dot of this.effects.trail) {
      this.ctx.save();
      this.ctx.globalAlpha = dot.alpha;
      this.ctx.fillStyle = speciesColor;
      this.ctx.beginPath();
      this.ctx.arc(dot.x, dot.y, 3, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }

    // Draw sparkles
    for (const s of this.effects.sparkles) {
      this.ctx.save();
      this.ctx.globalAlpha = s.alpha;
      this.ctx.fillStyle = '#ffd700';
      this.ctx.beginPath();
      this.ctx.arc(finalX + s.x, finalY + s.y, 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }

    // Species emoji (with scale pulse + stage scale)
    this.ctx.save();
    const baseScale = stageScale;
    const pulseScale = this.effects.scalePulse > 0 ? 1 + this.effects.scalePulse * 0.3 : 1;
    const totalScale = baseScale * pulseScale;
    if (totalScale !== 1) {
      this.ctx.translate(finalX, finalY);
      this.ctx.scale(totalScale, totalScale);
      this.ctx.translate(-finalX, -finalY);
    }
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = `${this.spriteSize}px serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(this.species, finalX, finalY);
    this.ctx.restore();

    // Name above creature with species color
    if (name) {
      this.ctx.font = '10px Monaco, monospace';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'bottom';
      this.ctx.shadowColor = 'rgba(0,0,0,0.8)';
      this.ctx.shadowBlur = 3;
      this.ctx.fillStyle = speciesColor;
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

    // Bubble speech
    if (bubbleState && bubbleState.opacity > 0) {
      this.ctx.save();
      this.ctx.globalAlpha = bubbleState.opacity;
      this.ctx.font = '11px Monaco, monospace';
      const textWidth = this.ctx.measureText(bubbleState.text).width;
      const padX = 6, padY = 4;
      const bubbleW = textWidth + padX * 2;
      const bubbleH = 18;
      const bubbleX = finalX - bubbleW / 2;
      const bubbleY = finalY - this.spriteSize / 2 - (name ? 22 : 14) - bubbleH;

      // Rounded rect background
      const r = 6;
      this.ctx.fillStyle = 'rgba(255,255,255,0.9)';
      this.ctx.beginPath();
      this.ctx.moveTo(bubbleX + r, bubbleY);
      this.ctx.lineTo(bubbleX + bubbleW - r, bubbleY);
      this.ctx.quadraticCurveTo(bubbleX + bubbleW, bubbleY, bubbleX + bubbleW, bubbleY + r);
      this.ctx.lineTo(bubbleX + bubbleW, bubbleY + bubbleH - r);
      this.ctx.quadraticCurveTo(bubbleX + bubbleW, bubbleY + bubbleH, bubbleX + bubbleW - r, bubbleY + bubbleH);
      this.ctx.lineTo(bubbleX + r, bubbleY + bubbleH);
      this.ctx.quadraticCurveTo(bubbleX, bubbleY + bubbleH, bubbleX, bubbleY + bubbleH - r);
      this.ctx.lineTo(bubbleX, bubbleY + r);
      this.ctx.quadraticCurveTo(bubbleX, bubbleY, bubbleX + r, bubbleY);
      this.ctx.closePath();
      this.ctx.fill();

      // Small tail triangle
      this.ctx.beginPath();
      this.ctx.moveTo(finalX - 4, bubbleY + bubbleH);
      this.ctx.lineTo(finalX, bubbleY + bubbleH + 5);
      this.ctx.lineTo(finalX + 4, bubbleY + bubbleH);
      this.ctx.closePath();
      this.ctx.fill();

      // Text
      this.ctx.fillStyle = '#333';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(bubbleState.text, finalX, bubbleY + bubbleH / 2);
      this.ctx.restore();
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

// ===== BUBBLE SPEECH =====
class BubbleSpeech {
  constructor(eventBus, creatureId) {
    this.eventBus = eventBus;
    this.creatureId = creatureId;

    this.text = '';
    this.priority = 0;
    this.opacity = 0;
    this.timer = 0;
    this.phase = 'none'; // 'none' | 'fadein' | 'hold' | 'fadeout'
    this.cooldownTimer = 0;

    // Timing (ms)
    this.fadeInDuration = 300;
    this.holdDuration = 2000;
    this.fadeOutDuration = 500;
    this.cooldownDuration = 1000;

    this._setupListeners();
  }

  _setupListeners() {
    this.eventBus.on('creature:grabbed', (data) => {
      if (data.creatureId === this.creatureId) {
        this._trigger(['!', 'whoa!'][Math.random() < 0.5 ? 0 : 1], 9);
      }
    });

    this.eventBus.on('creature:placed', (data) => {
      if (data.creatureId === this.creatureId && data.distance > 50) {
        this._trigger(['where am I?', 'new place'][Math.random() < 0.5 ? 0 : 1], 8);
      }
    });

    this.eventBus.on('creature:ate', (data) => {
      if (data.creatureId === this.creatureId) {
        const pool = ['mmm', 'yum!', 'tasty'];
        this._trigger(pool[Math.floor(Math.random() * pool.length)], 7);
      }
    });

    this.eventBus.on('environment:discovery', (data) => {
      if (data.entityId === this.creatureId) {
        this._trigger(['what\'s that?', 'new!'][Math.random() < 0.5 ? 0 : 1], 6);
      }
    });

    this.eventBus.on('perception:noticed', (data) => {
      if (data.creatureId !== this.creatureId) return;
      for (const percept of data.percepts) {
        if (percept.metadata?.objectType === 'food') {
          this._trigger(['ooh!', 'food!'][Math.random() < 0.5 ? 0 : 1], 5);
          return;
        }
        if (percept.metadata?.objectType === 'creature') {
          this._trigger(['oh?', 'hello?'][Math.random() < 0.5 ? 0 : 1], 4);
          return;
        }
      }
    });

    this.eventBus.on('drive:changed', (data) => {
      if (data.creatureId !== this.creatureId) return;
      if (data.drive === 'hunger' && data.newValue > 0.7) {
        this._trigger(['hungry...', 'food?'][Math.random() < 0.5 ? 0 : 1], 3);
      }
    });

    this.eventBus.on('mood:changed', (data) => {
      if (data.creatureId !== this.creatureId) return;
      if (data.newMood === 'anxious') {
        this._trigger(['uneasy...', 'hmm'][Math.random() < 0.5 ? 0 : 1], 3);
      } else if (data.newMood === 'sleepy') {
        this._trigger(['zzz', 'tired...'][Math.random() < 0.5 ? 0 : 1], 2);
      }
    });

    this.eventBus.on('memory:recalled', (data) => {
      if (data.creatureId !== this.creatureId) return;
      if (data.regionCount >= 2) {
        this._trigger(['home...', 'I like here'][Math.random() < 0.5 ? 0 : 1], 2);
      }
    });

    this.eventBus.on('creature:stage-changed', (data) => {
      if (data.creatureId !== this.creatureId) return;
      if (data.newStage === 'juvenile') {
        this._trigger(['growing up!', 'getting bigger'][Math.random() < 0.5 ? 0 : 1], 8);
      } else if (data.newStage === 'adult') {
        this._trigger(['all grown up', 'mature now'][Math.random() < 0.5 ? 0 : 1], 8);
      }
    });
  }

  _trigger(text, priority) {
    // High-priority (>= 7) bypasses cooldown
    if (priority < 7 && this.cooldownTimer > 0) return;
    if (priority <= this.priority && this.phase !== 'none') return;

    this.text = text;
    this.priority = priority;
    this.phase = 'fadein';
    this.timer = 0;
    this.opacity = 0;
    this.cooldownTimer = this.cooldownDuration;
  }

  update(elapsedMs) {
    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - elapsedMs);
    }

    if (this.phase === 'none') return;

    this.timer += elapsedMs;

    if (this.phase === 'fadein') {
      this.opacity = Math.min(1, this.timer / this.fadeInDuration);
      if (this.timer >= this.fadeInDuration) {
        this.phase = 'hold';
        this.timer = 0;
      }
    } else if (this.phase === 'hold') {
      this.opacity = 1;
      if (this.timer >= this.holdDuration) {
        this.phase = 'fadeout';
        this.timer = 0;
      }
    } else if (this.phase === 'fadeout') {
      this.opacity = Math.max(0, 1 - this.timer / this.fadeOutDuration);
      if (this.timer >= this.fadeOutDuration) {
        this.phase = 'none';
        this.opacity = 0;
        this.priority = 0;
        this.text = '';
      }
    }
  }

  getState() {
    if (this.phase === 'none' || this.opacity <= 0) return null;
    return { text: this.text, opacity: this.opacity };
  }
}

// ===== JOURNAL GENERATOR =====
class JournalGenerator {
  constructor(envWidth, envHeight) {
    this.envWidth = envWidth;
    this.envHeight = envHeight;
  }

  regionName(regionKey) {
    const [col, row] = regionKey.split(',').map(Number);
    // Map 4x4 grid to 3x3 readable names
    const colName = col <= 0 ? 'left' : col >= 3 ? 'right' : 'center';
    const rowName = row <= 0 ? 'top' : row >= 3 ? 'bottom' : 'middle';

    if (colName === 'center' && rowName === 'middle') return 'the center';
    if (colName === 'center') return `the ${rowName}`;
    if (rowName === 'middle') return `the ${colName} side`;
    return `the ${rowName}-${colName} corner`;
  }

  formatEpisode(episode) {
    const region = episode.location?.region
      ? this.regionName(episode.location.region)
      : 'somewhere';
    const action = episode.action || '';

    if (action.startsWith('eat_')) return `Ate food near ${region}`;
    if (action.startsWith('investigate_')) return `Investigated something near ${region}`;
    if (action.startsWith('approach_')) {
      if (episode.objectType === 'creature') return `Noticed another creature near ${region}`;
      return `Approached something near ${region}`;
    }
    if (action.startsWith('flee_')) return `Fled from something near ${region}`;
    if (action === 'grabbed_and_placed') return `Was picked up and moved to ${region}`;
    if (action === 'explore_random') return `Wandered near ${region}`;
    if (action === 'rest') return 'Rested for a while';
    if (action.startsWith('recall_')) return `Remembered ${region}`;
    if (action.startsWith('grew_to_')) {
      const stage = action.replace('grew_to_', '');
      return `Grew into a ${stage}`;
    }
    return `Did something near ${region}`;
  }

  generateEntries(episodes, limit = 15) {
    const sorted = episodes.slice().sort((a, b) => b.tick - a.tick);
    return sorted.slice(0, limit).map(ep => ({
      text: this.formatEpisode(ep),
      mood: ep.mood || null,
      tick: ep.tick,
      salience: ep.salience
    }));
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

  loadState(state) {
    this.associations.clear();
    if (!state) return;
    for (const [key, entry] of Object.entries(state)) {
      this.associations.set(key, { ...entry });
    }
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
  constructor(eventBus, config = {}, creatureId = null) {
    this.eventBus = eventBus;
    this.creatureId = creatureId;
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
      creatureId: this.creatureId,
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
      this.eventBus.emit('memory:forgotten', { creatureId: this.creatureId, count: forgottenCount });
    }
  }

  size() { return this.episodes.length; }

  getState() {
    return {
      episodeCount: this.episodes.length,
      episodes: this.episodes.map(ep => ({ ...ep }))
    };
  }

  loadState(state) {
    if (!state || !state.episodes) return;
    this.episodes = state.episodes.map(ep => ({ ...ep }));
    if (this.episodes.length > 0) {
      this.nextId = Math.max(...this.episodes.map(ep => ep.id)) + 1;
    }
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

// ===== CREATURE V2 (Multi-Entity) =====
class CreatureV2 {
  constructor(components) {
    this.bus = components.bus;
    this.id = components.id;
    this.species = components.species;
    this.driveManager = components.driveManager;
    this.moodDeriver = components.moodDeriver;
    this.actionSelector = components.actionSelector;
    this.environment = components.environment;
    this.perception = components.perception;
    this.renderer = components.renderer;
    this.actionGenerator = components.actionGenerator;
    this.foodRespawnMs = components.foodRespawnMs ?? 15000;
    this.driveConfig = components.driveConfig || {};

    // Speech
    this.bubbleSpeech = components.bubbleSpeech || null;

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

    // Developmental stages
    this.ageTicks = 0;
    this.interactionCounts = {};
    this._lastStage = 'hatchling';

    this._tickHandler = (data) => this.onTick(data.elapsedMs);
    this.bus.on('tick', this._tickHandler);
  }

  onTick(elapsedMs) {
    this.tickCount++;
    this.ageTicks++;

    // Check for stage transitions
    const currentStage = this.stage;
    if (currentStage !== this._lastStage) {
      this._applyStageModifiers();
      this.bus.emit('creature:stage-changed', {
        creatureId: this.id,
        oldStage: this._lastStage,
        newStage: currentStage,
        ageTicks: this.ageTicks
      });
      this._lastStage = currentStage;
    }

    // 1. Update drives
    this.driveManager.update(elapsedMs);

    // 2. Compute mood
    const driveState = this.driveManager.getState();
    const mood = this.moodDeriver.getMood(driveState);

    // 2b. Update bubble speech
    if (this.bubbleSpeech) this.bubbleSpeech.update(elapsedMs);

    // 3. Decay memories
    if (this.associativeMap) this.associativeMap.decay(elapsedMs);
    if (this.episodicMemory) this.episodicMemory.decay(elapsedMs);

    // If grabbed, skip autonomous behavior but still render
    if (this.isGrabbed) {
      this._processRespawns(elapsedMs);
      const position = this.environment.getEntityPosition(this.id);
      if (position) this.renderer.render(position, mood, this.name, this.bubbleSpeech?.getState(), this.stageScale);
      return;
    }

    // Snapshot drives before action for memory recording
    const drivesBefore = { ...driveState };

    // 4. Perceive
    const percepts = this.perception.perceive();

    // 4b. Apply habituation
    this._applyHabituation(percepts);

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
      // Track interaction counts for habituation
      if (action.interactTarget) this._trackInteraction(action.interactTarget);
    }

    // 9. Record episode
    if (action) {
      const drivesAfter = this.driveManager.getState();
      this._recordMemory(action, drivesBefore, drivesAfter, mood.label);
    }

    // 10. Process respawns
    this._processRespawns(elapsedMs);

    // 11. Render
    const position = this.environment.getEntityPosition(this.id);
    if (position) this.renderer.render(position, mood, this.name, this.bubbleSpeech?.getState(), this.stageScale);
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

    const entityPos = this.environment.getEntityPosition(this.id);
    if (!entityPos) return [];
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
        creatureId: this.id,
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

    const pos = this.environment.getEntityPosition(this.id);
    if (!pos) return;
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
    let experienceValence = 0;
    for (const delta of Object.values(driveChanges)) {
      experienceValence -= delta;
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
      this.environment.moveEntity(this.id, action.movement.direction, action.movement.distance);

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
      creatureId: this.id,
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
      creatureId: this.id,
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
      position: this.environment.getEntityPosition(this.id),
      frame: this.renderer.frame,
      eatenFood: this.eatenFood.map(f => ({ id: f.id, timeRemaining: f.timeRemaining }))
    };
  }

  get stage() {
    if (this.ageTicks < 3000) return 'hatchling';
    if (this.ageTicks < 18000) return 'juvenile';
    return 'adult';
  }

  get stageScale() {
    if (this.stage === 'hatchling') return 0.75;
    if (this.stage === 'juvenile') return 0.88;
    return 1.0;
  }

  _applyStageModifiers() {
    const stage = this.stage;
    if (this.associativeMap) {
      this.associativeMap.reinforceAmount =
        stage === 'hatchling' ? 0.4 : stage === 'juvenile' ? 0.3 : 0.2;
    }
    this.actionSelector.noiseLevel =
      stage === 'hatchling' ? 0.3 : stage === 'juvenile' ? 0.2 : 0.1;
  }

  _applyHabituation(percepts) {
    const stageMultiplier = this.stage === 'hatchling' ? 0.3
      : this.stage === 'juvenile' ? 0.6 : 1.0;

    for (const percept of percepts) {
      const objId = percept.metadata?.objectId;
      if (!objId) continue;
      const count = this.interactionCounts[objId] || 0;
      const factor = 1 / (1 + count * 0.5 * stageMultiplier);
      percept.salience *= factor;
      percept.novelty *= factor;
    }
  }

  _trackInteraction(objectId) {
    if (!objectId) return;
    this.interactionCounts[objectId] = (this.interactionCounts[objectId] || 0) + 1;
  }

  destroy() {
    this.bus.off('tick', this._tickHandler);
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

// ===== SPECIES ROSTER =====
const SPECIES = ['🦞', '🦀', '🦐', '🦑'];

// ===== OBSERVER (Multi-Creature + Persistence) =====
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

    // Shared config
    this.config = {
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
        spriteSize: 24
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
          },
          creature: {
            approach: { satisfiesDrive: 'curiosity', weight: 0.8 }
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

    // Create shared environment
    this.sharedEnvironment = new SimpleEnvironment(this.bus, this.config.environment);

    // Multi-creature state
    this.creatures = new Map(); // id → CreatureV2
    this.nextCreatureIndex = 0;
    this.draggingCreatureId = null;
    this.dragStartPos = null;
    this.userObjectCounter = 0;
    this.emojiPickerPos = null;
    this.autoSaveInterval = null;
    this.pendingTap = null;      // { creatureId, pos, pointerId, time }
    this.journalGenerator = null; // lazy init on first showJournal

    // Setup canvas and rendering BEFORE creating creatures
    this.setupCanvas();

    // Subscribe to tick BEFORE creatures do — environment renders first
    this.bus.on('tick', (data) => {
      this.renderEnvironment();
      if (data.count % 10 === 0) {
        this.log(`#${data.count}`, 'tick', 'tick');
      }
    });

    this.tickLoop = new TickLoop(100, this.bus);

    this.setupEventListeners();
    this.setupControls();
    this.setupPanel();
    this.setupTerrariumInteraction();

    // Try to restore from localStorage
    this.log('Phase 3 - Individuality & Social', 'system', 'system');
    if (!this.loadFromStorage()) {
      // First visit: add a creature so there's something alive immediately
      this.addCreature();
      this.log('Tap to drop objects \u00b7 Drag creatures \u00b7 Tap creature for journal', 'system', 'system');
      this.renderEnvironment();
    }

    this.updateCreatureIndicator();
    this.updateAddCreatureBtn();
    this.startAutoSave();

    // Auto-start the simulation
    this.tickLoop.start();
    this.log('started', 'system', 'system');
  }

  // ===== Creature Factory =====
  addCreature(restoreData = null) {
    if (this.creatures.size >= 4) return null;

    let id, species, driveConfig, startX, startY;

    if (restoreData) {
      id = restoreData.id;
      species = restoreData.species;
      driveConfig = restoreData.driveConfig;
      startX = restoreData.position.x;
      startY = restoreData.position.y;
    } else {
      id = `creature_${this.nextCreatureIndex++}`;
      species = SPECIES[this.creatures.size % SPECIES.length];

      // Randomize drive baselines ±15% for personality variance
      driveConfig = {};
      for (const [name, config] of Object.entries(this.config.drives)) {
        const variance = 0.15;
        const randomFactor = 1 + (Math.random() * 2 - 1) * variance;
        driveConfig[name] = {
          baseline: Math.max(0, Math.min(1, config.baseline * randomFactor)),
          decayRate: config.decayRate * (1 + (Math.random() * 2 - 1) * variance * 0.5),
          threshold: config.threshold
        };
      }

      startX = Math.random() * (this.sharedEnvironment.width - 20) + 10;
      startY = Math.random() * (this.sharedEnvironment.height - 20) + 10;
    }

    // Register entity in shared environment
    this.sharedEnvironment.addEntity(id, startX, startY, 5);

    // Create per-creature components
    const driveManager = new DriveManager(driveConfig, this.bus, id);
    const moodDeriver = new MoodDeriver(this.bus, id);
    const actionSelector = new ActionSelector(this.bus, this.config.actionSelector, id);
    const perception = new SimplePerception(this.bus, this.sharedEnvironment, id, this.config.perception);
    const renderer = new SpriteRenderer(this.bus, this.ctx, {
      spriteSize: this.config.sprite.spriteSize,
      species,
      creatureId: id
    });
    const actionGenerator = new ActionGenerator(this.config.actionGenerator);
    const associativeMap = new AssociativeMap(this.config.memory.associativeMap);
    const episodicMemory = new EpisodicMemory(this.bus, this.config.memory.episodicMemory, id);
    const bubbleSpeech = new BubbleSpeech(this.bus, id);

    const creature = new CreatureV2({
      bus: this.bus,
      id,
      species,
      driveManager,
      moodDeriver,
      actionSelector,
      environment: this.sharedEnvironment,
      perception,
      renderer,
      actionGenerator,
      foodRespawnMs: this.config.foodRespawnMs,
      bubbleSpeech,
      associativeMap,
      episodicMemory,
      memoryConfig: this.config.memory,
      driveConfig
    });

    // Restore state if provided
    if (restoreData) {
      creature.name = restoreData.name || null;
      // Restore drives
      for (const [drive, value] of Object.entries(restoreData.drives || {})) {
        try { driveManager.setDrive(drive, value); } catch (e) { /* skip unknown drives */ }
      }
      // Restore memories
      if (restoreData.associativeMap) associativeMap.loadState(restoreData.associativeMap);
      if (restoreData.episodicMemory) episodicMemory.loadState(restoreData.episodicMemory);
      // Restore eaten food
      if (restoreData.eatenFood) creature.eatenFood = restoreData.eatenFood;
      // Restore developmental state (v2) or default to adult for v1 saves
      creature.ageTicks = restoreData.ageTicks ?? 18000;
      creature.interactionCounts = restoreData.interactionCounts || {};
      creature._lastStage = creature.stage;
      creature._applyStageModifiers();
    }

    this.creatures.set(id, creature);
    this.updateCreatureIndicator();
    this.updateAddCreatureBtn();

    if (!restoreData) {
      this.log(`new creature ${species} (${id})`, 'system', 'system');
    }

    return creature;
  }

  // ===== Canvas Setup =====
  setupCanvas() {
    const resize = () => {
      const rect = this.canvas.getBoundingClientRect();
      this.canvas.width = rect.width;
      this.canvas.height = rect.height;

      this.sharedEnvironment.width = rect.width;
      this.sharedEnvironment.height = rect.height;
      this.renderEnvironment();
    };
    resize();
    window.addEventListener('resize', resize);
  }

  // ===== Environment Rendering =====
  renderEnvironment() {
    // Draw background
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw environment objects
    const state = this.sharedEnvironment.getState();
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

  // ===== Event Listeners =====
  setupEventListeners() {
    const prefix = (creatureId) => {
      if (!creatureId) return '';
      const creature = this.creatures.get(creatureId);
      return creature ? `${creature.species} ` : '';
    };

    this.bus.on('drive:changed', (data) => {
      // Only log significant changes to avoid noise with multiple creatures
      if (Math.abs(data.delta) > 0.01) {
        this.log(`${prefix(data.creatureId)}${data.drive}: ${data.newValue.toFixed(2)}`, data.drive, 'drive');
      }
    });

    this.bus.on('mood:changed', (data) => {
      this.log(`${prefix(data.creatureId)}${data.newMood} (v:${data.valence.toFixed(2)} a:${data.arousal.toFixed(2)})`, 'mood', 'mood');
    });

    this.bus.on('decision:made', (data) => {
      this.log(`${prefix(data.creatureId)}action: ${data.action.id}`, 'decision', 'decision');
    });

    this.bus.on('decision:inhibited', (data) => {
      this.log(`${prefix(data.creatureId)}inhibited: ${data.reason}`, 'decision', 'decision');
    });

    this.bus.on('environment:discovery', (data) => {
      this.log(`${prefix(data.entityId)}discovered: ${data.object.id} (${Math.round(data.distance)}px)`, 'environment', 'environment');
    });

    this.bus.on('perception:noticed', (data) => {
      this.log(`${prefix(data.creatureId)}perceived ${data.count} object(s)`, 'perception', 'perception');
    });

    this.bus.on('creature:acted', (data) => {
      if (data.interactTarget) {
        this.log(`${prefix(data.creatureId)}${data.actionId} \u2192 ${data.interactTarget}`, 'creature', 'creature');
      }
    });

    this.bus.on('creature:ate', (data) => {
      this.log(`${prefix(data.creatureId)}ate ${data.objectId} (respawns in ${(data.respawnIn / 1000).toFixed(0)}s)`, 'creature', 'creature');
    });

    this.bus.on('environment:respawned', (data) => {
      this.log(`${data.objectId} respawned`, 'environment', 'environment');
    });

    this.bus.on('memory:recorded', (data) => {
      this.log(`${prefix(data.creatureId)}recorded: ${data.action} (${data.objectType || 'none'}) sal:${data.salience.toFixed(2)}`, 'memory', 'memory');
    });

    this.bus.on('memory:recalled', (data) => {
      this.log(`${prefix(data.creatureId)}recall: ${data.regionCount} region(s) for ${data.drive} (${data.driveValue.toFixed(2)})`, 'memory', 'memory');
    });

    this.bus.on('memory:forgotten', (data) => {
      this.log(`${prefix(data.creatureId)}forgot ${data.count} episode(s) (decay)`, 'memory', 'memory');
    });

    // Terrarium interaction events
    this.bus.on('terrarium:object-added', (data) => {
      this.log(`dropped ${data.emoji} ${data.type} at (${Math.round(data.x)}, ${Math.round(data.y)})`, 'terrarium', 'terrarium');
    });

    this.bus.on('terrarium:object-removed', (data) => {
      this.log(`removed ${data.type} at (${Math.round(data.x)}, ${Math.round(data.y)})`, 'terrarium', 'terrarium');
    });

    this.bus.on('creature:grabbed', (data) => {
      this.log(`${prefix(data.creatureId)}grabbed`, 'creature', 'creature');
    });

    this.bus.on('creature:placed', (data) => {
      this.log(`${prefix(data.creatureId)}placed (traveled ${data.distance}px)`, 'creature', 'creature');
    });

    this.bus.on('creature:named', (data) => {
      this.log(`${prefix(data.creatureId)}named "${data.name}"`, 'creature', 'creature');
    });

    this.bus.on('creature:stage-changed', (data) => {
      this.log(`${prefix(data.creatureId)}grew to ${data.newStage}!`, 'creature', 'creature');

      // Record milestone memory
      const creature = this.creatures.get(data.creatureId);
      if (creature && creature.episodicMemory) {
        const pos = this.sharedEnvironment.getEntityPosition(data.creatureId);
        const mood = creature.moodDeriver.getMood(creature.driveManager.getState());
        creature.episodicMemory.record({
          tick: creature.tickCount,
          action: `grew_to_${data.newStage}`,
          type: 'milestone',
          location: pos ? { x: pos.x, y: pos.y, region: positionToRegion(
            pos.x, pos.y,
            this.sharedEnvironment.width, this.sharedEnvironment.height,
            creature.regionGrid.cols, creature.regionGrid.rows
          )} : null,
          driveChanges: {},
          mood: mood.label
        });
      }
    });
  }

  // ===== Controls =====
  setupControls() {
    document.getElementById('startBtn').onclick = () => {
      this.tickLoop.start();
      this.log('started', 'system', 'system');
    };

    document.getElementById('pauseBtn').onclick = () => {
      if (this.tickLoop.isPaused) {
        this.tickLoop.resume();
        this.log('resumed', 'system', 'system');
      } else {
        this.tickLoop.pause();
        this.saveToStorage();
        this.log('paused (saved)', 'system', 'system');
      }
    };

    document.getElementById('speedBtn').onclick = () => {
      this.currentSpeed = this.currentSpeed === 1 ? 2 : this.currentSpeed === 2 ? 5 : 1;
      this.tickLoop.setSpeed(this.currentSpeed);
      document.getElementById('speedBtn').textContent = `${this.currentSpeed}x`;
      this.log(`speed: ${this.currentSpeed}x`, 'system', 'system');
    };

    document.getElementById('addCreatureBtn').onclick = () => {
      this.addCreature();
    };

    document.getElementById('resetBtn').onclick = () => {
      localStorage.removeItem('constitution_terrarium');
      location.reload();
    };

    // Auto-save on page unload
    window.addEventListener('beforeunload', () => {
      if (this.creatures.size > 0) {
        this.saveToStorage();
      }
    });
  }

  // ===== Panel =====
  setupPanel() {
    const panel = document.getElementById('bottomPanel');
    const handle = document.getElementById('panelHandle');
    const label = document.getElementById('panelToggleLabel');

    handle.addEventListener('click', () => {
      panel.classList.toggle('expanded');
      label.textContent = panel.classList.contains('expanded')
        ? '▼ Activity Log'
        : '▲ Activity Log';
    });
  }

  // ===== Terrarium Interaction =====
  setupTerrariumInteraction() {
    const picker = document.getElementById('emojiPicker');
    const nameOverlay = document.getElementById('nameInput');
    const nameField = document.getElementById('nameField');
    const journalOverlay = document.getElementById('journalOverlay');
    const journalPanel = document.getElementById('journalPanel');
    const journalClose = document.getElementById('journalClose');

    // --- Coordinate conversion ---
    const getCanvasCoords = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    };

    // --- Hit detection: multiple creatures ---
    const hitCreature = (pos) => {
      let closest = null;
      let closestDist = Infinity;
      for (const [id] of this.creatures) {
        const entityPos = this.sharedEnvironment.getEntityPosition(id);
        if (!entityPos) continue;
        const dx = pos.x - entityPos.x;
        const dy = pos.y - entityPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 24 && dist < closestDist) {
          closest = id;
          closestDist = dist;
        }
      }
      return closest; // creature ID or null
    };

    const hitObject = (pos) => {
      const state = this.sharedEnvironment.getState();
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
      const rect = this.canvas.getBoundingClientRect();
      const pickerW = 148;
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
      nameOverlay.dataset.creatureId = '';
    };

    // --- Name input for double-tap ---
    const showNameInput = (hitId) => {
      const entityPos = this.sharedEnvironment.getEntityPosition(hitId);
      const creature = this.creatures.get(hitId);
      nameField.value = creature.name || '';
      nameOverlay.style.left = `${entityPos.x - 60}px`;
      nameOverlay.style.top = `${entityPos.y - 50}px`;
      nameOverlay.dataset.creatureId = hitId;
      nameOverlay.classList.add('visible');
      setTimeout(() => nameField.focus(), 0);
    };

    // --- Commit drag (start actual drag from pendingTap) ---
    const commitDrag = () => {
      if (!this.pendingTap) return;
      const { creatureId, pointerId } = this.pendingTap;
      this.draggingCreatureId = creatureId;
      this.dragStartPos = { ...this.sharedEnvironment.getEntityPosition(creatureId) };
      const creature = this.creatures.get(creatureId);
      if (creature) creature.isGrabbed = true;
      this.canvas.setPointerCapture(pointerId);
      this.bus.emit('creature:grabbed', { creatureId });
      this.pendingTap = null;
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

      this.sharedEnvironment.addObject({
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
      const creatureId = nameOverlay.dataset.creatureId;
      if (val && creatureId) {
        const creature = this.creatures.get(creatureId);
        if (creature) {
          creature.name = val;
          this.bus.emit('creature:named', { creatureId, name: val });
        }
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
      setTimeout(() => commitName(), 100);
    });

    // Prevent pointer events on overlays from reaching canvas
    nameOverlay.addEventListener('pointerdown', (e) => e.stopPropagation());

    // Journal overlay dismiss
    journalOverlay.addEventListener('pointerdown', (e) => {
      // Click on backdrop (outside panel) → close
      if (e.target === journalOverlay) {
        this.hideJournal();
      }
    });
    journalPanel.addEventListener('pointerdown', (e) => e.stopPropagation());
    journalClose.addEventListener('click', () => this.hideJournal());

    // Rename button in journal header
    const journalRename = document.getElementById('journalRename');
    journalRename.addEventListener('click', () => {
      const creatureId = journalOverlay.dataset.creatureId;
      if (creatureId) {
        this.hideJournal();
        showNameInput(creatureId);
      }
    });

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

      // If journal showing, dismiss it
      if (journalOverlay.classList.contains('visible')) {
        this.hideJournal();
        return;
      }

      // Check for creature hit
      const hitId = hitCreature(pos);

      if (hitId) {
        // Record as pendingTap — drag starts if pointer moves > 5px, otherwise it's a tap
        this.pendingTap = { creatureId: hitId, pos: { ...pos }, pointerId: e.pointerId, time: Date.now() };
        this.canvas.setPointerCapture(e.pointerId);
        return;
      }

      // Check for tap on user-dropped object (removal)
      const hitObj = hitObject(pos);
      if (hitObj && hitObj.id.includes('_user_')) {
        this.sharedEnvironment.removeObject(hitObj.id);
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
      const pos = getCanvasCoords(e);

      // If pendingTap exists and pointer moved > 5px → commit to drag
      if (this.pendingTap) {
        const dx = pos.x - this.pendingTap.pos.x;
        const dy = pos.y - this.pendingTap.pos.y;
        if (Math.sqrt(dx * dx + dy * dy) > 5) {
          commitDrag();
        }
      }

      if (!this.draggingCreatureId) return;
      const entity = this.sharedEnvironment.entities.get(this.draggingCreatureId);
      if (!entity) return;
      this.sharedEnvironment.setEntityPosition(
        this.draggingCreatureId,
        Math.max(entity.radius, Math.min(this.sharedEnvironment.width - entity.radius, pos.x)),
        Math.max(entity.radius, Math.min(this.sharedEnvironment.height - entity.radius, pos.y))
      );
    });

    const endDrag = (e) => {
      // If pendingTap is still active (no drag started) → it's a tap → open journal
      if (this.pendingTap) {
        const tappedCreatureId = this.pendingTap.creatureId;
        this.pendingTap = null;
        this.showJournal(tappedCreatureId);
        return;
      }

      if (!this.draggingCreatureId) return;

      const creature = this.creatures.get(this.draggingCreatureId);
      if (!creature) {
        this.draggingCreatureId = null;
        this.dragStartPos = null;
        return;
      }

      creature.isGrabbed = false;

      const currentPos = this.sharedEnvironment.getEntityPosition(this.draggingCreatureId);
      const dx = currentPos.x - this.dragStartPos.x;
      const dy = currentPos.y - this.dragStartPos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > 3) {
        this.bus.emit('creature:placed', {
          creatureId: this.draggingCreatureId,
          from: this.dragStartPos,
          to: currentPos,
          distance: Math.round(distance)
        });

        // Record memory event
        const mood = creature.moodDeriver.getMood(creature.driveManager.getState());
        creature.recordExternalEvent({
          action: 'grabbed_and_placed',
          type: 'manipulation',
          location: { x: currentPos.x, y: currentPos.y },
          driveChanges: { curiosity: 0.15 },
          mood: mood.label,
          associativeValence: 0.2
        });

        // Negative reinforcement for origin if mood was positive
        if (creature.associativeMap && mood.valence > 0.2) {
          const originRegion = positionToRegion(
            this.dragStartPos.x, this.dragStartPos.y,
            this.sharedEnvironment.width, this.sharedEnvironment.height,
            creature.regionGrid.cols, creature.regionGrid.rows
          );
          creature.associativeMap.reinforce(
            `region:${originRegion}`, -0.1, creature.tickCount
          );
        }
      }

      this.draggingCreatureId = null;
      this.dragStartPos = null;
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  // ===== Journal =====
  showJournal(creatureId) {
    const creature = this.creatures.get(creatureId);
    if (!creature) return;

    // Lazy-init journal generator
    if (!this.journalGenerator) {
      this.journalGenerator = new JournalGenerator(
        this.sharedEnvironment.width,
        this.sharedEnvironment.height
      );
    }

    const overlay = document.getElementById('journalOverlay');
    const speciesEl = document.getElementById('journalSpecies');
    const nameEl = document.getElementById('journalName');
    const stageEl = document.getElementById('journalStage');
    const moodEl = document.getElementById('journalMood');
    const drivesEl = document.getElementById('journalDrives');
    const entriesEl = document.getElementById('journalEntries');

    // Store creature ID for rename button
    overlay.dataset.creatureId = creatureId;

    // Header
    speciesEl.textContent = creature.species;
    nameEl.textContent = creature.name || 'unnamed';
    const mood = creature.moodDeriver.getMood(creature.driveManager.getState());
    moodEl.textContent = mood.label || '';

    // Stage badge
    const ageMinutes = Math.floor(creature.ageTicks / 600);
    stageEl.textContent = `${creature.stage} \u00b7 ${ageMinutes}m`;

    // Drive bars
    const driveState = creature.driveManager.getState();
    const driveColors = {
      curiosity: '#a29bfe',
      hunger: '#ff6b6b',
      fatigue: '#ffeaa7'
    };
    drivesEl.innerHTML = '';
    for (const [name, value] of Object.entries(driveState)) {
      const row = document.createElement('div');
      row.className = 'journal-drive-row';
      const label = document.createElement('span');
      label.className = 'journal-drive-label';
      label.textContent = name;
      const bar = document.createElement('div');
      bar.className = 'journal-drive-bar';
      const fill = document.createElement('div');
      fill.className = 'journal-drive-fill';
      fill.style.width = `${(value * 100).toFixed(0)}%`;
      fill.style.backgroundColor = driveColors[name] || SPECIES_COLORS[creature.species] || '#888';
      bar.appendChild(fill);
      row.appendChild(label);
      row.appendChild(bar);
      drivesEl.appendChild(row);
    }

    // Episodes
    entriesEl.innerHTML = '';
    if (creature.episodicMemory) {
      const episodes = creature.episodicMemory.query({});
      if (episodes.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'journal-empty';
        empty.textContent = 'No memories yet';
        entriesEl.appendChild(empty);
      } else {
        const formatted = this.journalGenerator.generateEntries(episodes, 15);
        for (const entry of formatted) {
          const el = document.createElement('div');
          el.className = 'journal-entry';
          el.textContent = entry.text;
          if (entry.mood) {
            const moodSpan = document.createElement('span');
            moodSpan.className = 'journal-entry-mood';
            moodSpan.textContent = `(${entry.mood})`;
            el.appendChild(moodSpan);
          }
          entriesEl.appendChild(el);
        }
      }
    } else {
      const empty = document.createElement('div');
      empty.className = 'journal-empty';
      empty.textContent = 'No memories yet';
      entriesEl.appendChild(empty);
    }

    overlay.classList.add('visible');
  }

  hideJournal() {
    document.getElementById('journalOverlay').classList.remove('visible');
  }

  // ===== UI Updates =====
  updateCreatureIndicator() {
    const indicator = document.getElementById('creatureIndicator');
    if (!indicator) return;
    const species = [];
    for (const [, creature] of this.creatures) {
      species.push(creature.species);
    }
    indicator.textContent = species.join(' ');
  }

  updateAddCreatureBtn() {
    const btn = document.getElementById('addCreatureBtn');
    if (btn) btn.disabled = this.creatures.size >= 4;
  }

  // ===== Persistence =====
  saveToStorage() {
    const state = {
      version: 2,
      savedAt: Date.now(),
      creatures: [],
      environment: {
        objects: this.sharedEnvironment.objects.map(obj => ({ ...obj }))
      },
      nextCreatureIndex: this.nextCreatureIndex,
      userObjectCounter: this.userObjectCounter
    };

    for (const [id, creature] of this.creatures) {
      const pos = this.sharedEnvironment.getEntityPosition(id);
      state.creatures.push({
        id,
        name: creature.name,
        species: creature.species,
        position: pos,
        drives: creature.driveManager.getState(),
        associativeMap: creature.associativeMap ? creature.associativeMap.getState() : null,
        episodicMemory: creature.episodicMemory ? creature.episodicMemory.getState() : null,
        driveConfig: creature.driveConfig,
        eatenFood: creature.eatenFood.map(f => ({ ...f })),
        ageTicks: creature.ageTicks,
        interactionCounts: creature.interactionCounts
      });
    }

    try {
      localStorage.setItem('constitution_terrarium', JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save terrarium state:', e);
    }
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem('constitution_terrarium');
      if (!raw) return false;

      const state = JSON.parse(raw);
      if (!state || (state.version !== 1 && state.version !== 2)) return false;

      // Restore environment objects
      this.sharedEnvironment.objects = state.environment.objects.map(obj => ({ ...obj }));

      // Restore counters
      this.nextCreatureIndex = state.nextCreatureIndex || 0;
      this.userObjectCounter = state.userObjectCounter || 0;

      // Calculate elapsed time
      const elapsed = Date.now() - state.savedAt;
      const elapsedMinutes = Math.floor(elapsed / 60000);
      const cappedElapsedMs = Math.min(elapsed, 60 * 60 * 1000); // cap at 60 minutes

      // Restore creatures
      for (const creatureData of state.creatures) {
        this.addCreature(creatureData);
      }

      // Apply elapsed time to drives, memory decay, and aging
      const elapsedTicks = Math.floor(cappedElapsedMs / 100); // 100ms per tick
      for (const [, creature] of this.creatures) {
        creature.driveManager.update(cappedElapsedMs);
        if (creature.associativeMap) creature.associativeMap.decay(cappedElapsedMs);
        if (creature.episodicMemory) creature.episodicMemory.decay(cappedElapsedMs);
        // Age by elapsed real time
        creature.ageTicks += elapsedTicks;
        const newStage = creature.stage;
        if (newStage !== creature._lastStage) {
          creature._applyStageModifiers();
          this.bus.emit('creature:stage-changed', {
            creatureId: creature.id,
            oldStage: creature._lastStage,
            newStage,
            ageTicks: creature.ageTicks
          });
          creature._lastStage = newStage;
        }
      }

      this.renderEnvironment();
      this.log(`restored ${state.creatures.length} creature(s) (away for ${elapsedMinutes}m)`, 'system', 'system');

      return true;
    } catch (e) {
      console.error('Failed to load terrarium state:', e);
      return false;
    }
  }

  startAutoSave() {
    if (this.autoSaveInterval) return;
    this.autoSaveInterval = setInterval(() => {
      if (this.tickLoop.isRunning && !this.tickLoop.isPaused && this.creatures.size > 0) {
        this.saveToStorage();
      }
    }, 30000);
  }

  // ===== Logging =====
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
