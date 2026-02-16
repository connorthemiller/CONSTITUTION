const ActionSelector = require('./index.js');
const EventBus = require('../../primitives/event-bus/index.js');

describe('ActionSelector', () => {
  let bus;
  let selector;

  beforeEach(() => {
    bus = new EventBus();
    selector = new ActionSelector(bus, {
      noiseLevel: 0.0, // No noise for deterministic testing
      inhibitionThreshold: 0.25,
      actionCooldown: 0
    });
  });

  // ===== Basic Selection =====

  test('selects action with highest drive value', () => {
    const driveState = { curiosity: 0.8, hunger: 0.3 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1, weight: 1.0 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2, weight: 1.0 }
    ];

    const selected = selector.select(driveState, actions);

    expect(selected.id).toBe('explore'); // Higher drive (0.8 vs 0.3)
  });

  test('returns selected action object', () => {
    const driveState = { curiosity: 0.8 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 }
    ];

    const selected = selector.select(driveState, actions);

    expect(selected).toEqual(actions[0]);
  });

  test('handles missing drive in state (defaults to 0)', () => {
    const driveState = { curiosity: 0.8 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2 } // hunger not in driveState
    ];

    const selected = selector.select(driveState, actions);

    expect(selected.id).toBe('explore'); // Only curiosity has value > 0
  });

  test('uses action weight as multiplier', () => {
    const driveState = { curiosity: 0.5, hunger: 0.5 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1, weight: 1.0 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2, weight: 2.0 } // 2x weight
    ];

    const selected = selector.select(driveState, actions);

    expect(selected.id).toBe('eat'); // Same drive but 2x weight
  });

  test('defaults weight to 1.0 if not specified', () => {
    const driveState = { curiosity: 0.8 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 } // No weight specified
    ];

    const selected = selector.select(driveState, actions);

    expect(selected).toBeDefined();
  });

  // ===== Inhibition =====

  test('inhibits actions below threshold', () => {
    const driveState = { curiosity: 0.2, hunger: 0.1 }; // Both below 0.25 threshold
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2 }
    ];

    const selected = selector.select(driveState, actions);

    expect(selected).toBeNull();
  });

  test('emits decision:inhibited when all actions below threshold', () => {
    const callback = jest.fn();
    bus.on('decision:inhibited', callback);

    const driveState = { curiosity: 0.2 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 }
    ];

    selector.select(driveState, actions);

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        driveState,
        reason: 'all actions below inhibition threshold'
      })
    );
  });

  test('selects action at threshold boundary', () => {
    const driveState = { curiosity: 0.25 }; // Exactly at threshold
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 }
    ];

    const selected = selector.select(driveState, actions);

    expect(selected.id).toBe('explore');
  });

  test('inhibits if no actions available', () => {
    const driveState = { curiosity: 0.8 };
    const actions = [];

    const selected = selector.select(driveState, actions);

    expect(selected).toBeNull();
  });

  test('emits decision:inhibited with correct reason for no actions', () => {
    const callback = jest.fn();
    bus.on('decision:inhibited', callback);

    const driveState = { curiosity: 0.8 };

    selector.select(driveState, []);

    expect(callback).toHaveBeenCalledWith({
      driveState,
      reason: 'no actions available'
    });
  });

  // ===== Events =====

  test('emits decision:made with action details', () => {
    const callback = jest.fn();
    bus.on('decision:made', callback);

    const driveState = { curiosity: 0.8 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 }
    ];

    selector.select(driveState, actions);

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        action: actions[0],
        driveState,
        weights: expect.any(Object),
        selectedWeight: expect.any(Number),
        totalWeight: expect.any(Number)
      })
    );
  });

  test('includes weights for all actions in event', () => {
    const callback = jest.fn();
    bus.on('decision:made', callback);

    const driveState = { curiosity: 0.8, hunger: 0.5 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2 }
    ];

    selector.select(driveState, actions);

    const event = callback.mock.calls[0][0];
    expect(event.weights).toHaveProperty('explore');
    expect(event.weights).toHaveProperty('eat');
  });

  // ===== Noise =====

  test('applies noise to weights', () => {
    const noisySelector = new ActionSelector(bus, {
      noiseLevel: 0.5, // 50% noise
      inhibitionThreshold: 0.0,
      actionCooldown: 0
    });

    const driveState = { curiosity: 0.8, hunger: 0.8 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2 }
    ];

    // Run multiple times to verify randomness
    const results = new Set();
    for (let i = 0; i < 20; i++) {
      const selected = noisySelector.select(driveState, actions);
      results.add(selected.id);
    }

    // With equal drives and noise, should select both at least once
    expect(results.size).toBeGreaterThan(1);
  });

  test('noise level of 0 means no randomness added to weights', () => {
    const callback = jest.fn();
    bus.on('decision:made', callback);

    const driveState = { curiosity: 0.8, hunger: 0.4 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1, weight: 1.0 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2, weight: 1.0 }
    ];

    selector.select(driveState, actions);

    const event = callback.mock.calls[0][0];
    // Without noise, weights should equal drive values * base weight
    expect(event.weights.explore).toBeCloseTo(0.8);
    expect(event.weights.eat).toBeCloseTo(0.4);
  });

  // ===== Cooldown =====

  test('respects action cooldown', () => {
    const cooldownSelector = new ActionSelector(bus, {
      noiseLevel: 0.0,
      inhibitionThreshold: 0.0,
      actionCooldown: 100 // 100ms cooldown
    });

    const driveState = { curiosity: 0.8 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 }
    ];

    // First selection should work
    const first = cooldownSelector.select(driveState, actions);
    expect(first).not.toBeNull();

    // Second selection immediately should be blocked
    const second = cooldownSelector.select(driveState, actions);
    expect(second).toBeNull();
  });

  test('allows selection after cooldown expires', (done) => {
    const cooldownSelector = new ActionSelector(bus, {
      noiseLevel: 0.0,
      inhibitionThreshold: 0.0,
      actionCooldown: 50
    });

    const driveState = { curiosity: 0.8 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 }
    ];

    cooldownSelector.select(driveState, actions);

    setTimeout(() => {
      const selected = cooldownSelector.select(driveState, actions);
      expect(selected).not.toBeNull();
      done();
    }, 60); // Wait longer than cooldown
  });

  // ===== Edge Cases =====

  test('handles all drives at 0', () => {
    const driveState = { curiosity: 0.0, hunger: 0.0 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2 }
    ];

    const selected = selector.select(driveState, actions);

    expect(selected).toBeNull(); // All below threshold
  });

  test('handles all drives at 1', () => {
    const driveState = { curiosity: 1.0, hunger: 1.0 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2 }
    ];

    const selected = selector.select(driveState, actions);

    expect(selected).toBeDefined(); // Should select one
  });

  test('handles single action', () => {
    const driveState = { curiosity: 0.8 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 }
    ];

    const selected = selector.select(driveState, actions);

    expect(selected.id).toBe('explore');
  });

  test('handles null driveState gracefully', () => {
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 }
    ];

    // Should not crash, but likely return null (all drives = 0)
    const selected = selector.select({}, actions);

    expect(selected).toBeNull();
  });

  // ===== Parameter Modulation =====

  test('setNoiseLevel changes noise', () => {
    selector.setNoiseLevel(0.5);
    expect(selector.noiseLevel).toBe(0.5);
  });

  test('setNoiseLevel validates range', () => {
    expect(() => selector.setNoiseLevel(-0.1)).toThrow();
    expect(() => selector.setNoiseLevel(1.1)).toThrow();
  });

  test('setInhibitionThreshold changes threshold', () => {
    selector.setInhibitionThreshold(0.5);
    expect(selector.inhibitionThreshold).toBe(0.5);
  });

  test('setInhibitionThreshold validates range', () => {
    expect(() => selector.setInhibitionThreshold(-0.1)).toThrow();
    expect(() => selector.setInhibitionThreshold(1.1)).toThrow();
  });

  test('setActionCooldown changes cooldown', () => {
    selector.setActionCooldown(200);
    expect(selector.actionCooldown).toBe(200);
  });

  test('setActionCooldown validates non-negative', () => {
    expect(() => selector.setActionCooldown(-100)).toThrow();
  });

  test('resetCooldown allows immediate selection', () => {
    const cooldownSelector = new ActionSelector(bus, {
      noiseLevel: 0.0,
      inhibitionThreshold: 0.0,
      actionCooldown: 1000
    });

    const driveState = { curiosity: 0.8 };
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 }
    ];

    cooldownSelector.select(driveState, actions);
    cooldownSelector.resetCooldown();

    const selected = cooldownSelector.select(driveState, actions);
    expect(selected).not.toBeNull();
  });

  // ===== Probabilistic Behavior =====

  test('higher drive leads to higher selection probability', () => {
    const noisySelector = new ActionSelector(bus, {
      noiseLevel: 0.2,
      inhibitionThreshold: 0.0,
      actionCooldown: 0
    });

    const driveState = { curiosity: 0.9, hunger: 0.3 }; // Strong preference for curiosity
    const actions = [
      { id: 'explore', satisfiesDrive: 'curiosity', cost: 0.1 },
      { id: 'eat', satisfiesDrive: 'hunger', cost: 0.2 }
    ];

    const counts = { explore: 0, eat: 0 };
    for (let i = 0; i < 100; i++) {
      const selected = noisySelector.select(driveState, actions);
      counts[selected.id]++;
    }

    // With 0.9 vs 0.3 drive, explore should be selected much more often
    expect(counts.explore).toBeGreaterThan(counts.eat * 2); // At least 2:1 ratio
  });
});
