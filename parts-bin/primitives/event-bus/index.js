/*
NAME:        EventBus
PURPOSE:     Simple pub/sub system for inter-module communication
INPUTS:      None (instantiated with no arguments)
OUTPUTS:     Event emissions to subscribed callbacks
DEPENDENCIES: None
VERSION:     1

EXAMPLE:
  const bus = new EventBus();

  // Subscribe to events
  const callback = (data) => console.log('Received:', data);
  bus.on('drive:changed', callback);

  // Emit events
  bus.emit('drive:changed', { drive: 'curiosity', value: 0.7 });

  // Unsubscribe
  bus.off('drive:changed', callback);

LIMITATIONS:
  - No wildcard subscriptions (must subscribe to specific categories)
  - No event history/replay
  - Callbacks execute synchronously in subscription order
  - No built-in error isolation between callbacks
*/

class EventBus {
  constructor() {
    // Map of category -> Set of callbacks
    this.subscribers = new Map();
  }

  /**
   * Subscribe to events in a category
   * @param {string} category - Event category to listen to
   * @param {function} callback - Function to call when event emitted
   */
  on(category, callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('Callback must be a function');
    }

    if (!this.subscribers.has(category)) {
      this.subscribers.set(category, new Set());
    }

    this.subscribers.get(category).add(callback);
  }

  /**
   * Unsubscribe from events in a category
   * @param {string} category - Event category to stop listening to
   * @param {function} callback - The callback to remove
   */
  off(category, callback) {
    if (!this.subscribers.has(category)) {
      return; // Silent success - already not subscribed
    }

    this.subscribers.get(category).delete(callback);

    // Clean up empty category
    if (this.subscribers.get(category).size === 0) {
      this.subscribers.delete(category);
    }
  }

  /**
   * Emit an event to all subscribers of a category
   * @param {string} category - Event category to emit to
   * @param {*} data - Data to pass to subscribers
   */
  emit(category, data) {
    if (!this.subscribers.has(category)) {
      return; // Silent success - no subscribers
    }

    // Create a snapshot of callbacks to avoid issues if callbacks modify subscriptions
    const callbacks = Array.from(this.subscribers.get(category));

    // Execute each callback
    callbacks.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        // Isolate errors - one callback's error shouldn't stop others
        console.error(`Error in event callback for '${category}':`, error);
      }
    });
  }

  /**
   * Get count of subscribers for a category (for testing/debugging)
   * @param {string} category - Event category
   * @returns {number} Number of subscribers
   */
  subscriberCount(category) {
    return this.subscribers.has(category) ? this.subscribers.get(category).size : 0;
  }

  /**
   * Clear all subscriptions (for testing)
   */
  clear() {
    this.subscribers.clear();
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = EventBus;
}
