const TickLoop = require('./index.js');
const EventBus = require('../event-bus/index.js');

// Use fake timers for testing intervals
jest.useFakeTimers();

describe('TickLoop', () => {
  let bus;
  let loop;

  beforeEach(() => {
    bus = new EventBus();
    loop = new TickLoop(100, bus);
  });

  afterEach(() => {
    loop.stop();
    jest.clearAllTimers();
  });

  test('initializes with correct tick rate', () => {
    expect(loop.baseTickRate).toBe(100);
    expect(loop.tickRate).toBe(100);
  });

  test('starts and emits tick events', () => {
    const callback = jest.fn();
    bus.on('tick', callback);

    loop.start();
    jest.advanceTimersByTime(100);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith({
      count: 1,
      elapsedMs: expect.any(Number),
      timestamp: expect.any(Number)
    });
  });

  test('emits multiple ticks over time', () => {
    const callback = jest.fn();
    bus.on('tick', callback);

    loop.start();
    jest.advanceTimersByTime(500); // 5 ticks at 100ms each

    expect(callback).toHaveBeenCalledTimes(5);
  });

  test('tick count increments', () => {
    loop.start();

    jest.advanceTimersByTime(100);
    expect(loop.getTickCount()).toBe(1);

    jest.advanceTimersByTime(300);
    expect(loop.getTickCount()).toBe(4);
  });

  test('stop halts ticking', () => {
    const callback = jest.fn();
    bus.on('tick', callback);

    loop.start();
    jest.advanceTimersByTime(200);
    expect(callback).toHaveBeenCalledTimes(2);

    loop.stop();
    jest.advanceTimersByTime(200);
    expect(callback).toHaveBeenCalledTimes(2); // No more ticks
  });

  test('pause halts ticking but can resume', () => {
    const callback = jest.fn();
    bus.on('tick', callback);

    loop.start();
    jest.advanceTimersByTime(200);
    expect(callback).toHaveBeenCalledTimes(2);

    loop.pause();
    jest.advanceTimersByTime(200);
    expect(callback).toHaveBeenCalledTimes(2); // No ticks while paused

    loop.resume();
    jest.advanceTimersByTime(100);
    expect(callback).toHaveBeenCalledTimes(3); // Ticking again
  });

  test('setSpeed changes tick rate', () => {
    const callback = jest.fn();
    bus.on('tick', callback);

    loop.start();
    loop.setSpeed(2.0); // 2x speed = 50ms per tick

    jest.advanceTimersByTime(100);
    expect(callback).toHaveBeenCalledTimes(2); // 2 ticks in 100ms at 2x speed
  });

  test('setSpeed with 0.5x makes it slower', () => {
    const callback = jest.fn();
    bus.on('tick', callback);

    loop.start();
    loop.setSpeed(0.5); // 0.5x speed = 200ms per tick

    jest.advanceTimersByTime(400);
    expect(callback).toHaveBeenCalledTimes(2); // 2 ticks in 400ms at 0.5x speed
  });

  test('getSpeed returns current speed multiplier', () => {
    expect(loop.getSpeed()).toBe(1.0);

    loop.setSpeed(3.0);
    expect(loop.getSpeed()).toBe(3.0);
  });

  test('running() returns correct status', () => {
    expect(loop.running()).toBe(false);

    loop.start();
    expect(loop.running()).toBe(true);

    loop.pause();
    expect(loop.running()).toBe(false);

    loop.resume();
    expect(loop.running()).toBe(true);

    loop.stop();
    expect(loop.running()).toBe(false);
  });

  test('paused() returns correct status', () => {
    expect(loop.paused()).toBe(false);

    loop.start();
    expect(loop.paused()).toBe(false);

    loop.pause();
    expect(loop.paused()).toBe(true);

    loop.resume();
    expect(loop.paused()).toBe(false);
  });

  test('stop resets tick count', () => {
    loop.start();
    jest.advanceTimersByTime(300);
    expect(loop.getTickCount()).toBe(3);

    loop.stop();
    expect(loop.getTickCount()).toBe(0);

    loop.start();
    jest.advanceTimersByTime(100);
    expect(loop.getTickCount()).toBe(1); // Restarted from 0
  });

  test('cannot start twice', () => {
    const callback = jest.fn();
    bus.on('tick', callback);

    loop.start();
    loop.start(); // Second start should do nothing

    jest.advanceTimersByTime(100);
    expect(callback).toHaveBeenCalledTimes(1); // Only one tick, not doubled
  });

  test('throws error for zero or negative speed', () => {
    expect(() => {
      loop.setSpeed(0);
    }).toThrow('Speed multiplier must be positive');

    expect(() => {
      loop.setSpeed(-1);
    }).toThrow('Speed multiplier must be positive');
  });

  test('pause when not running does nothing', () => {
    loop.pause();
    expect(loop.paused()).toBe(false); // Can't pause if not running
  });

  test('resume when not paused does nothing', () => {
    loop.start();
    loop.resume(); // Resume when not paused
    expect(loop.running()).toBe(true); // Still running
  });

  test('real-world scenario: drive system updates on tick', () => {
    let driveValue = 0.5;

    bus.on('tick', (data) => {
      // Simulate drive growing over time
      driveValue += 0.01;
    });

    loop.start();
    jest.advanceTimersByTime(1000); // 10 ticks

    expect(driveValue).toBeCloseTo(0.6);
    expect(loop.getTickCount()).toBe(10);
  });

  test('real-world scenario: variable speed simulation', () => {
    const ticks = [];
    bus.on('tick', (data) => {
      ticks.push(data.count);
    });

    loop.start();
    jest.advanceTimersByTime(300); // 3 ticks at 1x
    expect(ticks.length).toBe(3);

    loop.setSpeed(10.0); // 10x speed
    jest.advanceTimersByTime(100); // 10 more ticks at 10x
    expect(ticks.length).toBe(13);

    loop.setSpeed(1.0); // Back to normal
    jest.advanceTimersByTime(200); // 2 more ticks
    expect(ticks.length).toBe(15);
  });
});
