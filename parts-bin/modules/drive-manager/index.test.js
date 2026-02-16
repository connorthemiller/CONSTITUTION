const DriveManager = require('./index.js');
const EventBus = require('../../primitives/event-bus/index.js');

describe('DriveManager', () => {
  let bus;
  let manager;

  beforeEach(() => {
    bus = new EventBus();
    manager = new DriveManager({
      curiosity: { baseline: 0.5, decayRate: 0.1, threshold: 0.8 },
      hunger: { baseline: 0.3, decayRate: 0.05, threshold: 0.7 }
    }, bus);
  });

  test('initializes drives at baseline', () => {
    expect(manager.getDrive('curiosity')).toBe(0.5);
    expect(manager.getDrive('hunger')).toBe(0.3);
  });

  test('getState returns all drive values', () => {
    const state = manager.getState();
    expect(state).toEqual({
      curiosity: 0.5,
      hunger: 0.3
    });
  });

  test('getDriveNames returns list of drives', () => {
    const names = manager.getDriveNames();
    expect(names).toContain('curiosity');
    expect(names).toContain('hunger');
    expect(names.length).toBe(2);
  });

  test('update increases drive values over time', () => {
    manager.update(1000); // 1 second

    expect(manager.getDrive('curiosity')).toBeCloseTo(0.6); // +0.1
    expect(manager.getDrive('hunger')).toBeCloseTo(0.35);   // +0.05
  });

  test('emits drive:changed when drives update', () => {
    const callback = jest.fn();
    bus.on('drive:changed', callback);

    manager.update(1000);

    expect(callback).toHaveBeenCalledTimes(2); // Both drives changed
    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        drive: 'curiosity',
        oldValue: 0.5,
        newValue: expect.closeTo(0.6),
        delta: expect.closeTo(0.1)
      })
    );
  });

  test('satisfy reduces drive value', () => {
    manager.setDrive('hunger', 0.8);

    manager.satisfy('hunger', 0.3);

    expect(manager.getDrive('hunger')).toBeCloseTo(0.5);
  });

  test('satisfy cannot reduce below 0', () => {
    manager.satisfy('hunger', 1.0);

    expect(manager.getDrive('hunger')).toBe(0);
  });

  test('emits drive:satisfied when drive is satisfied', () => {
    const callback = jest.fn();
    bus.on('drive:satisfied', callback);

    manager.setDrive('hunger', 0.8);
    manager.satisfy('hunger', 0.3);

    expect(callback).toHaveBeenCalledWith({
      drive: 'hunger',
      oldValue: 0.8,
      newValue: 0.5,
      amount: 0.3
    });
  });

  test('emits drive:threshold when crossing threshold upward', () => {
    const callback = jest.fn();
    bus.on('drive:threshold', callback);

    manager.setDrive('curiosity', 0.75);
    manager.update(1000); // Should cross 0.8 threshold

    expect(callback).toHaveBeenCalledWith({
      drive: 'curiosity',
      value: expect.closeTo(0.85),
      threshold: 0.8
    });
  });

  test('does not emit threshold multiple times', () => {
    const callback = jest.fn();
    bus.on('drive:threshold', callback);

    manager.setDrive('curiosity', 0.75);
    manager.update(1000); // Cross threshold
    manager.update(1000); // Still above threshold

    expect(callback).toHaveBeenCalledTimes(1); // Only once
  });

  test('re-emits threshold after crossing down then up again', () => {
    const callback = jest.fn();
    bus.on('drive:threshold', callback);

    manager.setDrive('curiosity', 0.85); // Above threshold
    manager.satisfy('curiosity', 0.2);    // Below threshold (0.65)
    manager.update(2000);                 // Cross back up

    expect(callback).toHaveBeenCalled();
  });

  test('emits drive:urgent when drive reaches 0.9+', () => {
    const callback = jest.fn();
    bus.on('drive:urgent', callback);

    manager.setDrive('curiosity', 0.85);
    manager.update(1000); // Should reach 0.95

    expect(callback).toHaveBeenCalledWith({
      drive: 'curiosity',
      value: expect.closeTo(0.95)
    });
  });

  test('setDrive changes drive value directly', () => {
    manager.setDrive('curiosity', 0.9);

    expect(manager.getDrive('curiosity')).toBe(0.9);
  });

  test('setDrive emits drive:changed', () => {
    const callback = jest.fn();
    bus.on('drive:changed', callback);

    manager.setDrive('curiosity', 0.9);

    expect(callback).toHaveBeenCalledWith({
      drive: 'curiosity',
      oldValue: 0.5,
      newValue: 0.9,
      delta: 0.4
    });
  });

  test('resetDrive returns to baseline', () => {
    manager.update(5000);
    expect(manager.getDrive('curiosity')).toBeCloseTo(1.0); // Maxed out

    manager.resetDrive('curiosity');

    expect(manager.getDrive('curiosity')).toBe(0.5); // Back to baseline
  });

  test('throws error for unknown drive', () => {
    expect(() => {
      manager.getDrive('nonexistent');
    }).toThrow('Unknown drive: nonexistent');

    expect(() => {
      manager.satisfy('nonexistent', 0.5);
    }).toThrow('Unknown drive: nonexistent');

    expect(() => {
      manager.setDrive('nonexistent', 0.5);
    }).toThrow('Unknown drive: nonexistent');
  });

  test('drives cap at 1.0', () => {
    manager.update(100000); // Very long time

    expect(manager.getDrive('curiosity')).toBe(1.0);
    expect(manager.getDrive('hunger')).toBe(1.0);
  });

  test('drives stay at 0.0 when satisfied fully', () => {
    manager.satisfy('curiosity', 1.0);
    manager.satisfy('hunger', 1.0);

    expect(manager.getDrive('curiosity')).toBe(0.0);
    expect(manager.getDrive('hunger')).toBe(0.0);
  });

  test('multiple drives update independently', () => {
    const callback = jest.fn();
    bus.on('drive:changed', callback);

    // Only update curiosity
    manager.satisfy('hunger', 1.0); // Set hunger to 0
    manager.update(1000);

    // Curiosity should change, hunger should change from 0
    const calls = callback.mock.calls;
    const curiosityCall = calls.find(c => c[0].drive === 'curiosity');
    const hungerCall = calls.find(c => c[0].drive === 'hunger');

    expect(curiosityCall).toBeDefined();
    expect(hungerCall).toBeDefined();
  });

  test('real-world scenario: creature gets hungry over time', () => {
    const events = [];
    bus.on('drive:changed', (data) => events.push({ type: 'changed', ...data }));
    bus.on('drive:threshold', (data) => events.push({ type: 'threshold', ...data }));
    bus.on('drive:satisfied', (data) => events.push({ type: 'satisfied', ...data }));

    // Hour passes - hunger grows
    manager.update(3600000);
    expect(manager.getDrive('hunger')).toBe(1.0); // Maxed out

    // Feed the creature
    manager.satisfy('hunger', 0.8);
    expect(manager.getDrive('hunger')).toBeCloseTo(0.2);

    // Check that events were emitted
    const satisfiedEvent = events.find(e => e.type === 'satisfied');
    expect(satisfiedEvent).toBeDefined();
    expect(satisfiedEvent.drive).toBe('hunger');
  });

  test('no events emitted when value does not change', () => {
    const callback = jest.fn();
    bus.on('drive:changed', callback);

    manager.update(0); // No time elapsed

    expect(callback).not.toHaveBeenCalled();
  });
});
