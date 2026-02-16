/*
NAME:        TickLoop
PURPOSE:     The entity's internal clock that drives all temporal updates
INPUTS:      tickRateMs (number), eventBus (EventBus instance)
OUTPUTS:     Regular tick events at specified interval
DEPENDENCIES: EventBus
VERSION:     1

EXAMPLE:
  const bus = new EventBus();
  const loop = new TickLoop(100, bus); // 100ms ticks

  bus.on('tick', (data) => {
    console.log('Tick', data.count, 'elapsed:', data.elapsedMs);
  });

  loop.start();
  // ... ticks happen ...
  loop.pause();
  loop.resume();
  loop.setSpeed(2.0); // Double speed
  loop.stop();

LIMITATIONS:
  - Uses setInterval (not perfectly precise timing)
  - No sub-tick precision
  - Speed multiplier affects interval, not elapsed time calculation
  - Cannot go slower than 1x speed (use pause instead)
*/

class TickLoop {
  /**
   * Create a tick loop
   * @param {number} tickRateMs - Milliseconds per tick (e.g., 100 for 10 ticks/second)
   * @param {EventBus} eventBus - Event bus for emitting tick events
   */
  constructor(tickRateMs, eventBus) {
    this.baseTickRate = tickRateMs;
    this.tickRate = tickRateMs;
    this.eventBus = eventBus;
    this.intervalId = null;
    this.tickCount = 0;
    this.lastTickTime = null;
    this.speedMultiplier = 1.0;
    this.isPaused = false;
    this.isRunning = false;
  }

  /**
   * Start the tick loop
   */
  start() {
    if (this.isRunning) {
      return; // Already running
    }

    this.isRunning = true;
    this.isPaused = false;
    this.tickCount = 0;
    this.lastTickTime = Date.now();

    this._startInterval();
  }

  /**
   * Start the interval timer
   * @private
   */
  _startInterval() {
    this.intervalId = setInterval(() => {
      this._tick();
    }, this.tickRate);
  }

  /**
   * Execute one tick
   * @private
   */
  _tick() {
    if (this.isPaused) {
      return;
    }

    const now = Date.now();
    const elapsedMs = this.lastTickTime ? now - this.lastTickTime : this.tickRate;
    this.lastTickTime = now;

    this.tickCount++;

    this.eventBus.emit('tick', {
      count: this.tickCount,
      elapsedMs,
      timestamp: now
    });
  }

  /**
   * Stop the tick loop completely
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    this.isPaused = false;
    this.tickCount = 0;
    this.lastTickTime = null;
  }

  /**
   * Pause the tick loop (can be resumed)
   */
  pause() {
    if (!this.isRunning) {
      return;
    }

    this.isPaused = true;
  }

  /**
   * Resume from pause
   */
  resume() {
    if (!this.isRunning || !this.isPaused) {
      return;
    }

    this.isPaused = false;
    this.lastTickTime = Date.now(); // Reset to avoid huge elapsed time
  }

  /**
   * Set speed multiplier
   * @param {number} multiplier - Speed multiplier (1.0 = normal, 2.0 = 2x speed)
   */
  setSpeed(multiplier) {
    if (multiplier <= 0) {
      throw new Error('Speed multiplier must be positive');
    }

    this.speedMultiplier = multiplier;
    this.tickRate = this.baseTickRate / multiplier;

    // Restart interval with new rate if running
    if (this.isRunning && this.intervalId) {
      clearInterval(this.intervalId);
      this._startInterval();
    }
  }

  /**
   * Get current tick count
   * @returns {number} Number of ticks since start
   */
  getTickCount() {
    return this.tickCount;
  }

  /**
   * Get current speed multiplier
   * @returns {number} Current speed multiplier
   */
  getSpeed() {
    return this.speedMultiplier;
  }

  /**
   * Check if running
   * @returns {boolean} True if running
   */
  running() {
    return this.isRunning && !this.isPaused;
  }

  /**
   * Check if paused
   * @returns {boolean} True if paused
   */
  paused() {
    return this.isPaused;
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TickLoop;
}
