const EventBus = require('./index.js');

describe('EventBus', () => {
  let bus;

  beforeEach(() => {
    bus = new EventBus();
  });

  // 1. Basic emit/on works
  test('basic emit and subscribe', () => {
    const mockCallback = jest.fn();

    bus.on('test:event', mockCallback);
    bus.emit('test:event', { value: 42 });

    expect(mockCallback).toHaveBeenCalledTimes(1);
    expect(mockCallback).toHaveBeenCalledWith({ value: 42 });
  });

  // 2. Multiple subscribers to same category
  test('multiple subscribers to same category', () => {
    const callback1 = jest.fn();
    const callback2 = jest.fn();
    const callback3 = jest.fn();

    bus.on('drive:changed', callback1);
    bus.on('drive:changed', callback2);
    bus.on('drive:changed', callback3);

    bus.emit('drive:changed', { drive: 'curiosity' });

    expect(callback1).toHaveBeenCalledTimes(1);
    expect(callback2).toHaveBeenCalledTimes(1);
    expect(callback3).toHaveBeenCalledTimes(1);
  });

  // 3. Category isolation
  test('category isolation', () => {
    const perceptionCallback = jest.fn();
    const driveCallback = jest.fn();

    bus.on('perception:noticed', perceptionCallback);
    bus.on('drive:changed', driveCallback);

    bus.emit('perception:noticed', { object: 'edge' });

    expect(perceptionCallback).toHaveBeenCalledTimes(1);
    expect(driveCallback).toHaveBeenCalledTimes(0);
  });

  // 4. Unsubscribe works
  test('unsubscribe works', () => {
    const callbackA = jest.fn();
    const callbackB = jest.fn();

    bus.on('test:event', callbackA);
    bus.on('test:event', callbackB);

    bus.off('test:event', callbackA);
    bus.emit('test:event', { data: 'test' });

    expect(callbackA).toHaveBeenCalledTimes(0);
    expect(callbackB).toHaveBeenCalledTimes(1);
  });

  // 5. Data integrity
  test('data integrity', () => {
    const testData = {
      value: 42,
      nested: {
        deep: true,
        array: [1, 2, 3]
      }
    };

    const mockCallback = jest.fn();
    bus.on('test:data', mockCallback);
    bus.emit('test:data', testData);

    expect(mockCallback).toHaveBeenCalledWith(testData);
    expect(mockCallback.mock.calls[0][0]).toBe(testData); // Same reference
  });

  // 6. Emit to empty category (no subscribers)
  test('emit to empty category does not throw', () => {
    expect(() => {
      bus.emit('nonexistent:category', { data: 'test' });
    }).not.toThrow();
  });

  // 7. Unsubscribe non-existent callback
  test('unsubscribe non-existent callback does not throw', () => {
    const callback = jest.fn();

    expect(() => {
      bus.off('nonexistent:category', callback);
    }).not.toThrow();

    // Also test unsubscribing from a category that exists but callback doesn't
    bus.on('test:event', () => {});
    expect(() => {
      bus.off('test:event', callback);
    }).not.toThrow();
  });

  // 8. Callback throws error
  test('callback error does not prevent other callbacks from executing', () => {
    const callbackA = jest.fn(() => {
      throw new Error('Callback A failed');
    });
    const callbackB = jest.fn();

    // Suppress console.error for this test
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

    bus.on('test:error', callbackA);
    bus.on('test:error', callbackB);

    bus.emit('test:error', { data: 'test' });

    expect(callbackA).toHaveBeenCalledTimes(1);
    expect(callbackB).toHaveBeenCalledTimes(1); // B should still execute

    consoleErrorSpy.mockRestore();
  });

  // 9. Subscribe during emit
  test('subscribe during emit does not fire for current emit', () => {
    const callbackA = jest.fn(() => {
      // Subscribe B during A's execution
      bus.on('test:event', callbackB);
    });
    const callbackB = jest.fn();

    bus.on('test:event', callbackA);
    bus.emit('test:event', { data: 'test' });

    expect(callbackA).toHaveBeenCalledTimes(1);
    expect(callbackB).toHaveBeenCalledTimes(0); // Should not fire in current emit

    // But should fire in next emit
    bus.emit('test:event', { data: 'test2' });
    expect(callbackB).toHaveBeenCalledTimes(1);
  });

  // 10. Unsubscribe during emit
  test('unsubscribe during emit works without errors', () => {
    const callbackA = jest.fn(function() {
      // Unsubscribe self during execution
      bus.off('test:event', callbackA);
    });

    bus.on('test:event', callbackA);

    expect(() => {
      bus.emit('test:event', { data: 'test' });
    }).not.toThrow();

    expect(callbackA).toHaveBeenCalledTimes(1);

    // Verify it's actually unsubscribed
    bus.emit('test:event', { data: 'test2' });
    expect(callbackA).toHaveBeenCalledTimes(1); // Still only called once
  });

  // 11. Module communication pattern (real-world use case)
  test('module communication pattern', () => {
    // Simulate a drive module emitting state changes
    const driveModule = {
      state: { curiosity: 0.5 },
      changeDrive: function(value) {
        this.state.curiosity = value;
        bus.emit('drive:changed', {
          drive: 'curiosity',
          value: this.state.curiosity
        });
      }
    };

    // Simulate an action selector listening for drive changes
    const actionSelector = {
      lastDriveUpdate: null,
      init: function() {
        bus.on('drive:changed', (data) => {
          this.lastDriveUpdate = data;
        });
      }
    };

    actionSelector.init();
    driveModule.changeDrive(0.8);

    expect(actionSelector.lastDriveUpdate).toEqual({
      drive: 'curiosity',
      value: 0.8
    });
  });

  // Additional utility tests
  test('subscriberCount returns correct count', () => {
    expect(bus.subscriberCount('test:event')).toBe(0);

    bus.on('test:event', () => {});
    expect(bus.subscriberCount('test:event')).toBe(1);

    bus.on('test:event', () => {});
    expect(bus.subscriberCount('test:event')).toBe(2);
  });

  test('clear removes all subscriptions', () => {
    bus.on('event1', () => {});
    bus.on('event2', () => {});
    bus.on('event2', () => {});

    expect(bus.subscriberCount('event1')).toBe(1);
    expect(bus.subscriberCount('event2')).toBe(2);

    bus.clear();

    expect(bus.subscriberCount('event1')).toBe(0);
    expect(bus.subscriberCount('event2')).toBe(0);
  });

  test('throws error if callback is not a function', () => {
    expect(() => {
      bus.on('test:event', 'not a function');
    }).toThrow(TypeError);

    expect(() => {
      bus.on('test:event', null);
    }).toThrow(TypeError);
  });
});
