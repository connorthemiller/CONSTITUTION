// Inline components for browser demo - Phase 1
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
    this.spriteSize = config.spriteSize ?? 20;
    this.color = config.color ?? '#4ecdc4';
    this.animationSpeed = config.animationSpeed ?? 1.0;

    this.frame = 0;
    this.bounceOffset = 0;
    this.jitterOffset = { x: 0, y: 0 };
  }

  render(position, mood) {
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

    this.ctx.fillStyle = this.color;
    this.ctx.beginPath();
    this.ctx.arc(finalX, finalY, this.spriteSize / 2, 0, Math.PI * 2);
    this.ctx.fill();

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
}

// ===== CREATURE =====
class Creature {
  constructor(components) {
    Object.assign(this, components);
    this.bus.on('tick', (data) => this.onTick(data.elapsedMs));
  }

  onTick(elapsedMs) {
    this.driveManager.update(elapsedMs);

    const driveState = this.driveManager.getState();
    const mood = this.moodDeriver.getMood(driveState);

    this.perception.perceive();

    const action = this.actionSelector.select(driveState, this.actions);

    if (action) {
      if (action.movement) {
        this.environment.moveEntity(action.movement.direction, action.movement.distance);
      }

      if (action.satisfiesDrive && action.cost !== undefined) {
        if (action.cost > 0) {
          this.driveManager.satisfy(action.satisfiesDrive, action.cost);
        } else if (action.cost < 0) {
          const currentValue = this.driveManager.getDrive(action.satisfiesDrive);
          this.driveManager.setDrive(action.satisfiesDrive, Math.min(1.0, currentValue - action.cost));
        }
      }
    }

    const position = this.environment.getState().entity;
    // Don't clear here - let the Observer handle full rendering
    this.renderer.render(position, mood);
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

    // Phase 1 config with responsive positioning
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
        hunger: { baseline: 0.3, decayRate: 0.01, threshold: 0.7 }
      },
      perception: {
        range: 60,
        fieldOfView: 360,
        minSalience: 0.2
      },
      actionSelector: {
        noiseLevel: 0.15,
        inhibitionThreshold: 0.25,
        actionCooldown: 500
      },
      sprite: {
        size: 20,
        color: "#4ecdc4"
      },
      actions: [
        { id: "explore_random", satisfiesDrive: "curiosity", cost: 0.1, weight: 1.0, movement: { direction: "random", distance: 15 } },
        { id: "rest", satisfiesDrive: "hunger", cost: -0.1, weight: 0.5, movement: null }
      ]
    };

    // Create Phase 1 creature
    const driveManager = new DriveManager(config.drives, this.bus);
    const moodDeriver = new MoodDeriver(this.bus);
    const actionSelector = new ActionSelector(this.bus, config.actionSelector);
    const environment = new SimpleEnvironment(this.bus, config.environment);
    const perception = new SimplePerception(this.bus, environment, config.perception);
    const renderer = new SpriteRenderer(this.bus, this.ctx, config.sprite);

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

    this.creature = new Creature({
      bus: this.bus,
      driveManager,
      moodDeriver,
      actionSelector,
      environment,
      perception,
      renderer,
      actions: config.actions
    });

    this.tickLoop = new TickLoop(100, this.bus);

    this.setupEventListeners();
    this.setupControls();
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
      const color = obj.type === 'food' ? '#4ecdc4' :
                    obj.type === 'obstacle' ? '#ff6b6b' : '#95a5a6';
      const alpha = obj.discovered ? '0.5' : '0.2';

      this.ctx.fillStyle = color + alpha.substring(2);
      this.ctx.beginPath();
      this.ctx.arc(obj.x, obj.y, obj.radius, 0, Math.PI * 2);
      this.ctx.fill();

      // Label
      this.ctx.fillStyle = '#666';
      this.ctx.font = '10px Monaco';
      this.ctx.fillText(obj.id, obj.x - 15, obj.y - obj.radius - 5);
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
observer.log('Observer initialized - Phase 1', 'system', 'system');
observer.log('Click "Start" to begin', 'system', 'system');
