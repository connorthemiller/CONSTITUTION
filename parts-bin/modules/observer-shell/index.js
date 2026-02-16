/*
NAME:        Observer
PURPOSE:     Browser UI controller for visualizing entity internals
INPUTS:      eventBus, tickLoop, canvasElement, controlElements, logElement, options
OUTPUTS:     Visual rendering and event logging of entity state
DEPENDENCIES: EventBus, TickLoop, Browser DOM (Canvas API)
VERSION:     1

EXAMPLE:
  const bus = new EventBus();
  const loop = new TickLoop(100, bus);
  const observer = new Observer(
    bus,
    loop,
    document.getElementById('canvas'),
    {
      start: document.getElementById('startBtn'),
      pause: document.getElementById('pauseBtn'),
      speed: document.getElementById('speedBtn')
    },
    document.getElementById('log')
  );

LIMITATIONS:
  - Browser-only (requires DOM and Canvas API)
  - Single canvas visualization at a time
  - Fixed mood-to-color mapping
  - Log limited to 100 entries
  - No zoom or pan controls
*/

class Observer {
  /**
   * Create an observer
   * @param {EventBus} eventBus - Event bus instance
   * @param {TickLoop} tickLoop - Tick loop instance
   * @param {HTMLCanvasElement} canvasElement - Canvas element for rendering
   * @param {Object} controlElements - Control button elements { start, pause, speed }
   * @param {HTMLElement} logElement - Log container element
   * @param {Object} options - Optional configuration
   */
  constructor(eventBus, tickLoop, canvasElement, controlElements, logElement, options = {}) {
    this.bus = eventBus;
    this.tickLoop = tickLoop;
    this.canvas = canvasElement;
    this.ctx = this.canvas.getContext('2d');
    this.controls = controlElements;
    this.logEl = logElement;
    this.currentSpeed = options.initialSpeed || 1;

    // Store bound event listeners for cleanup
    this.boundListeners = {
      tick: null,
      driveChanged: null,
      moodChanged: null,
      resize: null
    };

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

    // Store bound listener for cleanup
    this.boundListeners.resize = resize;

    // Only add resize listener if window exists (browser environment)
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', resize);
    }
  }

  setupEventListeners() {
    // Tick listener - handles entity updates and rendering
    this.boundListeners.tick = (data) => {
      // Log every 10th tick
      if (data.count % 10 === 0) {
        this.log('tick', `#${data.count}`, 'tick');
      }
    };
    this.bus.on('tick', this.boundListeners.tick);

    // Drive change listener
    this.boundListeners.driveChanged = (data) => {
      this.log(`${data.drive}:  ${data.newValue.toFixed(2)}`, data.drive, 'drive');
    };
    this.bus.on('drive:changed', this.boundListeners.driveChanged);

    // Mood change listener
    this.boundListeners.moodChanged = (data) => {
      this.log(`${data.newMood}  (v:${data.valence.toFixed(2)} a:${data.arousal.toFixed(2)})`, 'mood', 'mood');
    };
    this.bus.on('mood:changed', this.boundListeners.moodChanged);
  }

  setupControls() {
    // Start button
    if (this.controls.start) {
      this.controls.start.onclick = () => {
        this.tickLoop.start();
        this.log('entity started', 'system', 'system');
      };
    }

    // Pause button
    if (this.controls.pause) {
      this.controls.pause.onclick = () => {
        if (this.tickLoop.isPaused) {
          this.tickLoop.resume();
          this.log('resumed', 'system', 'system');
        } else {
          this.tickLoop.pause();
          this.log('paused', 'system', 'system');
        }
      };
    }

    // Speed button
    if (this.controls.speed) {
      this.controls.speed.onclick = () => {
        this.currentSpeed = this.currentSpeed === 1 ? 2 : this.currentSpeed === 2 ? 5 : 1;
        this.tickLoop.setSpeed(this.currentSpeed);
        this.controls.speed.textContent = `Speed: ${this.currentSpeed}x`;
        this.log(`speed: ${this.currentSpeed}x`, 'system', 'system');
      };
    }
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
    // Create log entry
    const entry = typeof document !== 'undefined' ? document.createElement('div') : null;
    if (!entry) return; // Skip if not in browser environment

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

  /**
   * Clean up event listeners and resources
   */
  destroy() {
    // Remove event bus listeners
    if (this.boundListeners.tick) {
      this.bus.off('tick', this.boundListeners.tick);
    }
    if (this.boundListeners.driveChanged) {
      this.bus.off('drive:changed', this.boundListeners.driveChanged);
    }
    if (this.boundListeners.moodChanged) {
      this.bus.off('mood:changed', this.boundListeners.moodChanged);
    }

    // Remove window resize listener
    if (typeof window !== 'undefined' && this.boundListeners.resize) {
      window.removeEventListener('resize', this.boundListeners.resize);
    }

    // Clear control onclick handlers
    if (this.controls.start) this.controls.start.onclick = null;
    if (this.controls.pause) this.controls.pause.onclick = null;
    if (this.controls.speed) this.controls.speed.onclick = null;
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Observer;
}
