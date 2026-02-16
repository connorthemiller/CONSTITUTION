const DecayTimer = require('./index.js');

describe('DecayTimer', () => {

  test('initializes with given value', () => {
    const timer = new DecayTimer(0.5, 1.0, 0.01, 0, 1);
    expect(timer.get()).toBe(0.5);
  });

  test('drifts toward target over time', () => {
    const timer = new DecayTimer(0.5, 1.0, 0.1, 0, 1); // 0.1 per second

    timer.update(1000); // 1 second
    expect(timer.get()).toBeCloseTo(0.6);

    timer.update(1000); // Another second
    expect(timer.get()).toBeCloseTo(0.7);
  });

  test('drifts downward toward lower target', () => {
    const timer = new DecayTimer(0.8, 0.2, 0.1, 0, 1); // Decay down

    timer.update(1000); // 1 second
    expect(timer.get()).toBeCloseTo(0.7);

    timer.update(1000); // Another second
    expect(timer.get()).toBeCloseTo(0.6);
  });

  test('stops at target without overshooting', () => {
    const timer = new DecayTimer(0.9, 1.0, 0.1, 0, 1);

    timer.update(2000); // 2 seconds would move by 0.2, but target is only 0.1 away
    expect(timer.get()).toBe(1.0); // Should be exactly at target
  });

  test('handles fractional milliseconds', () => {
    const timer = new DecayTimer(0.5, 1.0, 0.1, 0, 1);

    timer.update(500); // Half second = 0.05 change
    expect(timer.get()).toBeCloseTo(0.55);
  });

  test('respects bounded min', () => {
    const timer = new DecayTimer(0.1, 0.0, 0.2, 0, 1); // Decay toward 0

    timer.update(1000); // Would go to -0.1, but min is 0
    expect(timer.get()).toBe(0);
  });

  test('respects bounded max', () => {
    const timer = new DecayTimer(0.9, 1.5, 0.2, 0, 1); // Target beyond max

    timer.update(1000); // Would go to 1.1, but max is 1
    expect(timer.get()).toBe(1.0);
  });

  test('set() changes value directly', () => {
    const timer = new DecayTimer(0.8, 1.0, 0.1, 0, 1);

    timer.set(0.3);
    expect(timer.get()).toBe(0.3);

    // Still drifts toward target after being set
    timer.update(1000);
    expect(timer.get()).toBeCloseTo(0.4);
  });

  test('reset() returns to initial value', () => {
    const timer = new DecayTimer(0.5, 1.0, 0.1, 0, 1);

    timer.update(2000);
    expect(timer.get()).toBeCloseTo(0.7);

    timer.reset();
    expect(timer.get()).toBe(0.5);
  });

  test('setTarget() changes drift direction', () => {
    const timer = new DecayTimer(0.5, 1.0, 0.1, 0, 1);

    timer.update(1000);
    expect(timer.get()).toBeCloseTo(0.6);

    // Change target to drift downward
    timer.setTarget(0.0);
    timer.update(1000);
    expect(timer.get()).toBeCloseTo(0.5);
  });

  test('setRate() changes drift speed', () => {
    const timer = new DecayTimer(0.5, 1.0, 0.1, 0, 1);

    timer.update(1000);
    expect(timer.get()).toBeCloseTo(0.6);

    // Double the rate
    timer.setRate(0.2);
    timer.update(1000);
    expect(timer.get()).toBeCloseTo(0.8); // Moved 0.2 instead of 0.1
  });

  test('works with negative values', () => {
    const timer = new DecayTimer(-0.5, 0.5, 0.1, -1, 1);

    timer.update(1000);
    expect(timer.get()).toBeCloseTo(-0.4);

    timer.update(4000);
    expect(timer.get()).toBeCloseTo(0.0);
  });

  test('works with values already at target', () => {
    const timer = new DecayTimer(1.0, 1.0, 0.1, 0, 1);

    timer.update(5000);
    expect(timer.get()).toBe(1.0); // Should stay at target
  });

  test('handles zero elapsed time', () => {
    const timer = new DecayTimer(0.5, 1.0, 0.1, 0, 1);

    timer.update(0);
    expect(timer.get()).toBe(0.5); // No change
  });

  test('handles very small rates', () => {
    const timer = new DecayTimer(0.5, 1.0, 0.001, 0, 1);

    timer.update(1000);
    expect(timer.get()).toBeCloseTo(0.501);
  });

  test('handles very large elapsed times', () => {
    const timer = new DecayTimer(0.5, 1.0, 0.1, 0, 1);

    timer.update(10000); // 10 seconds = 1.0 change, reaches target
    expect(timer.get()).toBe(1.0);
  });

  test('multiple updates accumulate correctly', () => {
    const timer = new DecayTimer(0.0, 1.0, 0.1, 0, 1);

    timer.update(500);  // +0.05
    timer.update(500);  // +0.05
    timer.update(500);  // +0.05
    timer.update(500);  // +0.05

    expect(timer.get()).toBeCloseTo(0.2);
  });

  test('real-world drive scenario: hunger grows over time', () => {
    // Hunger starts at 0.3, grows toward 1.0 at rate of 0.01/second
    const hunger = new DecayTimer(0.3, 1.0, 0.01, 0, 1);

    // 1 hour passes (3600 seconds)
    hunger.update(3600000);
    expect(hunger.get()).toBe(1.0); // Should be maxed out

    // Feed the creature - hunger drops
    hunger.set(0.2);
    expect(hunger.get()).toBe(0.2);

    // 10 seconds pass
    hunger.update(10000);
    expect(hunger.get()).toBeCloseTo(0.3); // Grew by 0.1
  });
});
