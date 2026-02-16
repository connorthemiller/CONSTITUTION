// Inline components for browser demo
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

// ===== DEMO ENTITY =====
class DemoEntity {
  constructor(bus) {
    this.bus = bus;
    this.drives = new DriveManager({
      curiosity: { baseline: 0.3, decayRate: 0.01, threshold: 0.8 },
      hunger: { baseline: 0.2, decayRate: 0.005, threshold: 0.7 }
    }, bus);
    this.mood = new MoodDeriver(bus);
    this.position = { x: 200, y: 200 };
    this.velocity = { x: 0, y: 0 };
    this.targetPos = null;
  }

  update(elapsedMs) {
    this.drives.update(elapsedMs);
    const driveState = this.drives.getState();
    const currentMood = this.mood.getMood(driveState);

    // Simple movement based on curiosity
    if (!this.targetPos || Math.random() < 0.05) {
      this.targetPos = {
        x: Math.random() * 600 + 100,
        y: Math.random() * 400 + 100
      };
    }

    // Move toward target
    const dx = this.targetPos.x - this.position.x;
    const dy = this.targetPos.y - this.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 5) {
      const speed = driveState.curiosity * 2 + 0.5;
      this.velocity.x = (dx / dist) * speed;
      this.velocity.y = (dy / dist) * speed;
      this.position.x += this.velocity.x;
      this.position.y += this.velocity.y;
    }

    return { position: this.position, mood: currentMood, drives: driveState };
  }
}

// ===== OBSERVER =====
class Observer {
  constructor() {
    this.bus = new EventBus();
    this.tickLoop = new TickLoop(100, this.bus);
    this.entity = new DemoEntity(this.bus);
    this.canvas = document.getElementById('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.logEl = document.getElementById('log');
    this.currentSpeed = 1;

    this.setupCanvas();
    this.setupEventListeners();
    this.setupControls();
  }

  setupCanvas() {
    const resize = () => {
      this.canvas.width = this.canvas.clientWidth;
      this.canvas.height = this.canvas.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);
  }

  setupEventListeners() {
    this.bus.on('tick', (data) => {
      const state = this.entity.update(data.elapsedMs);
      this.render(state);
      if (data.count % 10 === 0) {
        this.log('tick', `#${data.count}`, 'tick');
      }
    });

    this.bus.on('drive:changed', (data) => {
      this.log(`${data.drive}:  ${data.newValue.toFixed(2)}`, data.drive, 'drive');
    });

    this.bus.on('mood:changed', (data) => {
      this.log(`${data.newMood}  (v:${data.valence.toFixed(2)} a:${data.arousal.toFixed(2)})`, 'mood', 'mood');
    });
  }

  setupControls() {
    document.getElementById('startBtn').onclick = () => {
      this.tickLoop.start();
      this.log('entity started', 'system', 'system');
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

  render(state) {
    // Clear canvas
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw entity
    const color = state.mood.label === 'curious' ? '#4ecdc4' :
                  state.mood.label === 'content' ? '#95e1d3' :
                  state.mood.label === 'anxious' ? '#ff6b6b' :
                  state.mood.label === 'sleepy' ? '#95a5a6' : '#f7b731';

    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(state.position.x, state.position.y, 10, 0, Math.PI * 2);
    this.ctx.fill();

    // Draw mood label
    this.ctx.fillStyle = '#888';
    this.ctx.font = '12px Monaco';
    this.ctx.fillText(state.mood.label, state.position.x + 15, state.position.y);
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

    // Keep log size manageable
    while (this.logEl.children.length > 100) {
      this.logEl.removeChild(this.logEl.firstChild);
    }
  }
}

// Start the observer
const observer = new Observer();
observer.log('Observer initialized', 'system', 'system');
observer.log('Click "Start" to begin', 'system', 'system');
