const Observer = require('./index.js');
const EventBus = require('../../primitives/event-bus/index.js');
const TickLoop = require('../../primitives/tick-loop/index.js');

// Mock DOM for testing
const createMockElement = (tag) => ({
  tagName: tag,
  className: '',
  textContent: '',
  children: [],
  appendChild: jest.fn(),
  removeChild: jest.fn(),
  get firstChild() { return this.children[0] || null; }
});

global.document = {
  createElement: jest.fn((tag) => createMockElement(tag))
};

describe('Observer', () => {
  let bus, loop, mockCanvas, mockControls, mockLog, observer;
  let mockContext;

  beforeEach(() => {
    bus = new EventBus();
    loop = new TickLoop(100, bus);

    // Mock canvas context
    mockContext = {
      fillStyle: '',
      fillRect: jest.fn(),
      beginPath: jest.fn(),
      arc: jest.fn(),
      fill: jest.fn(),
      fillText: jest.fn()
    };

    // Mock canvas element
    mockCanvas = {
      getContext: jest.fn(() => mockContext),
      clientWidth: 800,
      clientHeight: 600,
      width: 0,
      height: 0
    };

    // Mock control buttons
    mockControls = {
      start: { onclick: null, textContent: 'Start' },
      pause: { onclick: null, textContent: 'Pause' },
      speed: { onclick: null, textContent: 'Speed: 1x' }
    };

    // Mock log element
    mockLog = {
      appendChild: jest.fn(),
      removeChild: jest.fn(),
      scrollTop: 0,
      scrollHeight: 100,
      children: []
    };
  });

  afterEach(() => {
    if (observer) {
      observer.destroy();
    }
  });

  describe('Constructor and Initialization', () => {
    test('initializes with all required parameters', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);

      expect(observer.bus).toBe(bus);
      expect(observer.tickLoop).toBe(loop);
      expect(observer.canvas).toBe(mockCanvas);
      expect(observer.controls).toBe(mockControls);
      expect(observer.logEl).toBe(mockLog);
    });

    test('sets default speed to 1', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      expect(observer.currentSpeed).toBe(1);
    });

    test('accepts custom initial speed in options', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog, { initialSpeed: 2 });
      expect(observer.currentSpeed).toBe(2);
    });

    test('gets canvas 2d context', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      expect(mockCanvas.getContext).toHaveBeenCalledWith('2d');
      expect(observer.ctx).toBe(mockContext);
    });
  });

  describe('Canvas Setup', () => {
    test('sets canvas dimensions from client dimensions', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);

      expect(mockCanvas.width).toBe(800);
      expect(mockCanvas.height).toBe(600);
    });

    test('stores resize listener for cleanup', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      expect(observer.boundListeners.resize).toBeDefined();
      expect(typeof observer.boundListeners.resize).toBe('function');
    });
  });

  describe('Event Listeners', () => {
    test('subscribes to tick events', () => {
      const onSpy = jest.spyOn(bus, 'on');
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);

      expect(onSpy).toHaveBeenCalledWith('tick', expect.any(Function));
    });

    test('subscribes to drive:changed events', () => {
      const onSpy = jest.spyOn(bus, 'on');
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);

      expect(onSpy).toHaveBeenCalledWith('drive:changed', expect.any(Function));
    });

    test('subscribes to mood:changed events', () => {
      const onSpy = jest.spyOn(bus, 'on');
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);

      expect(onSpy).toHaveBeenCalledWith('mood:changed', expect.any(Function));
    });

    test('logs every 10th tick', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const logSpy = jest.spyOn(observer, 'log');

      // Emit tick events
      bus.emit('tick', { count: 9, elapsedMs: 100, timestamp: Date.now() });
      expect(logSpy).not.toHaveBeenCalled();

      bus.emit('tick', { count: 10, elapsedMs: 100, timestamp: Date.now() });
      expect(logSpy).toHaveBeenCalledWith('tick', '#10', 'tick');

      bus.emit('tick', { count: 11, elapsedMs: 100, timestamp: Date.now() });
      expect(logSpy).toHaveBeenCalledTimes(1); // Still only 1 call

      bus.emit('tick', { count: 20, elapsedMs: 100, timestamp: Date.now() });
      expect(logSpy).toHaveBeenCalledTimes(2);
    });

    test('logs drive changes', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const logSpy = jest.spyOn(observer, 'log');

      bus.emit('drive:changed', {
        drive: 'curiosity',
        oldValue: 0.5,
        newValue: 0.6,
        delta: 0.1
      });

      expect(logSpy).toHaveBeenCalledWith('curiosity:  0.60', 'curiosity', 'drive');
    });

    test('logs mood changes', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const logSpy = jest.spyOn(observer, 'log');

      bus.emit('mood:changed', {
        oldMood: 'neutral',
        newMood: 'curious',
        valence: 0.75,
        arousal: 0.85
      });

      expect(logSpy).toHaveBeenCalledWith('curious  (v:0.75 a:0.85)', 'mood', 'mood');
    });
  });

  describe('Control Setup', () => {
    test('start button starts tick loop', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const startSpy = jest.spyOn(loop, 'start');

      expect(mockControls.start.onclick).toBeDefined();
      mockControls.start.onclick();

      expect(startSpy).toHaveBeenCalled();
    });

    test('start button logs system message', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const logSpy = jest.spyOn(observer, 'log');

      mockControls.start.onclick();

      expect(logSpy).toHaveBeenCalledWith('entity started', 'system', 'system');
    });

    test('pause button pauses tick loop', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const pauseSpy = jest.spyOn(loop, 'pause');
      loop.isPaused = false;

      mockControls.pause.onclick();

      expect(pauseSpy).toHaveBeenCalled();
    });

    test('pause button resumes when paused', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const resumeSpy = jest.spyOn(loop, 'resume');
      loop.isPaused = true;

      mockControls.pause.onclick();

      expect(resumeSpy).toHaveBeenCalled();
    });

    test('pause button logs appropriate message', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const logSpy = jest.spyOn(observer, 'log');
      loop.isPaused = false;

      mockControls.pause.onclick();
      expect(logSpy).toHaveBeenCalledWith('paused', 'system', 'system');

      logSpy.mockClear();
      loop.isPaused = true;

      mockControls.pause.onclick();
      expect(logSpy).toHaveBeenCalledWith('resumed', 'system', 'system');
    });

    test('speed button cycles through 1x -> 2x -> 5x -> 1x', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const setSpeedSpy = jest.spyOn(loop, 'setSpeed');

      // Start at 1x
      expect(observer.currentSpeed).toBe(1);

      // Click 1: 1x -> 2x
      mockControls.speed.onclick();
      expect(observer.currentSpeed).toBe(2);
      expect(setSpeedSpy).toHaveBeenCalledWith(2);
      expect(mockControls.speed.textContent).toBe('Speed: 2x');

      // Click 2: 2x -> 5x
      mockControls.speed.onclick();
      expect(observer.currentSpeed).toBe(5);
      expect(setSpeedSpy).toHaveBeenCalledWith(5);
      expect(mockControls.speed.textContent).toBe('Speed: 5x');

      // Click 3: 5x -> 1x
      mockControls.speed.onclick();
      expect(observer.currentSpeed).toBe(1);
      expect(setSpeedSpy).toHaveBeenCalledWith(1);
      expect(mockControls.speed.textContent).toBe('Speed: 1x');
    });

    test('speed button logs speed changes', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const logSpy = jest.spyOn(observer, 'log');

      mockControls.speed.onclick();
      expect(logSpy).toHaveBeenCalledWith('speed: 2x', 'system', 'system');
    });

    test('handles missing control elements gracefully', () => {
      const partialControls = { start: mockControls.start };
      observer = new Observer(bus, loop, mockCanvas, partialControls, mockLog);

      expect(observer.controls.start.onclick).toBeDefined();
      expect(observer.controls.pause).toBeUndefined();
      expect(observer.controls.speed).toBeUndefined();
    });
  });

  describe('Rendering', () => {
    beforeEach(() => {
      // Track all fillStyle assignments
      mockContext.fillStyleHistory = [];
      let currentFillStyle = '';
      Object.defineProperty(mockContext, 'fillStyle', {
        set(value) {
          currentFillStyle = value;
          mockContext.fillStyleHistory.push(value);
        },
        get() { return currentFillStyle; },
        configurable: true
      });
    });

    test('clears canvas with dark background', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const state = {
        position: { x: 100, y: 100 },
        mood: { label: 'curious', valence: 0.5, arousal: 0.5 },
        drives: { curiosity: 0.5 }
      };

      observer.render(state);

      // First fillStyle should be for clearing
      expect(mockContext.fillStyleHistory[0]).toBe('#0a0a0a');
      expect(mockContext.fillRect).toHaveBeenCalledWith(0, 0, 800, 600);
    });

    test('draws entity at correct position', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const state = {
        position: { x: 250, y: 300 },
        mood: { label: 'curious', valence: 0.5, arousal: 0.5 },
        drives: { curiosity: 0.5 }
      };

      observer.render(state);

      expect(mockContext.beginPath).toHaveBeenCalled();
      expect(mockContext.arc).toHaveBeenCalledWith(250, 300, 10, 0, Math.PI * 2);
      expect(mockContext.fill).toHaveBeenCalled();
    });

    test('uses correct color for curious mood', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const state = {
        position: { x: 100, y: 100 },
        mood: { label: 'curious', valence: 0.5, arousal: 0.5 },
        drives: {}
      };

      observer.render(state);
      // Second fillStyle should be for the entity (after clear)
      expect(mockContext.fillStyleHistory[1]).toBe('#4ecdc4');
    });

    test('uses correct color for content mood', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const state = {
        position: { x: 100, y: 100 },
        mood: { label: 'content', valence: 0.5, arousal: 0.5 },
        drives: {}
      };

      observer.render(state);
      expect(mockContext.fillStyleHistory[1]).toBe('#95e1d3');
    });

    test('uses correct color for anxious mood', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const state = {
        position: { x: 100, y: 100 },
        mood: { label: 'anxious', valence: 0.5, arousal: 0.5 },
        drives: {}
      };

      observer.render(state);
      expect(mockContext.fillStyleHistory[1]).toBe('#ff6b6b');
    });

    test('uses correct color for sleepy mood', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const state = {
        position: { x: 100, y: 100 },
        mood: { label: 'sleepy', valence: 0.5, arousal: 0.5 },
        drives: {}
      };

      observer.render(state);
      expect(mockContext.fillStyleHistory[1]).toBe('#95a5a6');
    });

    test('uses default color for unknown mood', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const state = {
        position: { x: 100, y: 100 },
        mood: { label: 'neutral', valence: 0.5, arousal: 0.5 },
        drives: {}
      };

      observer.render(state);
      expect(mockContext.fillStyleHistory[1]).toBe('#f7b731');
    });

    test('draws mood label next to entity', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const state = {
        position: { x: 200, y: 150 },
        mood: { label: 'curious', valence: 0.5, arousal: 0.5 },
        drives: {}
      };

      observer.render(state);

      expect(mockContext.fillText).toHaveBeenCalledWith('curious', 215, 150);
      expect(mockContext.font).toBe('12px Monaco');
    });
  });

  describe('Logging', () => {
    test('creates log entry with correct structure', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      loop.tickCount = 42;

      observer.log('test message', 'test-category', 'test-type');

      expect(mockLog.appendChild).toHaveBeenCalled();
      expect(document.createElement).toHaveBeenCalledWith('div');
      expect(document.createElement).toHaveBeenCalledWith('span');
    });

    test('includes tick count in log entry', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      loop.tickCount = 99;

      observer.log('test', 'cat', 'type');

      const createCalls = document.createElement.mock.results;
      const tickSpan = createCalls.find(call =>
        call.value.textContent === '#99'
      );
      expect(tickSpan).toBeDefined();
    });

    test('includes category in log entry', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);

      observer.log('test', 'system', 'system');

      const createCalls = document.createElement.mock.results;
      const catSpan = createCalls.find(call =>
        call.value.textContent === '[system]'
      );
      expect(catSpan).toBeDefined();
    });

    test('includes message in log entry', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);

      observer.log('hello world', 'test', 'test');

      const createCalls = document.createElement.mock.results;
      const msgSpan = createCalls.find(call =>
        call.value.textContent === 'hello world'
      );
      expect(msgSpan).toBeDefined();
    });

    test('scrolls log to bottom', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      mockLog.scrollHeight = 500;

      observer.log('test', 'cat', 'type');

      expect(mockLog.scrollTop).toBe(500);
    });

    test('limits log to 100 entries', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);

      // Simulate log having exactly 100 children, then add more
      // Mock appendChild to add to children array
      mockLog.appendChild.mockImplementation((child) => {
        mockLog.children.push(child);
      });

      // Fill log with 100 entries first
      for (let i = 0; i < 100; i++) {
        observer.log(`message ${i}`, 'test', 'test');
      }

      expect(mockLog.children.length).toBe(100);
      expect(mockLog.removeChild).not.toHaveBeenCalled();

      // Add 5 more - should trigger removal
      mockLog.removeChild.mockImplementation(() => {
        mockLog.children.shift();
      });

      for (let i = 100; i < 105; i++) {
        observer.log(`message ${i}`, 'test', 'test');
      }

      // Should have removed 5 oldest entries
      expect(mockLog.removeChild).toHaveBeenCalledTimes(5);
    });
  });

  describe('Cleanup', () => {
    test('removes tick event listener on destroy', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const offSpy = jest.spyOn(bus, 'off');

      observer.destroy();

      expect(offSpy).toHaveBeenCalledWith('tick', observer.boundListeners.tick);
    });

    test('removes drive:changed event listener on destroy', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const offSpy = jest.spyOn(bus, 'off');

      observer.destroy();

      expect(offSpy).toHaveBeenCalledWith('drive:changed', observer.boundListeners.driveChanged);
    });

    test('removes mood:changed event listener on destroy', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const offSpy = jest.spyOn(bus, 'off');

      observer.destroy();

      expect(offSpy).toHaveBeenCalledWith('mood:changed', observer.boundListeners.moodChanged);
    });

    test('clears control onclick handlers on destroy', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);

      expect(mockControls.start.onclick).not.toBeNull();
      expect(mockControls.pause.onclick).not.toBeNull();
      expect(mockControls.speed.onclick).not.toBeNull();

      observer.destroy();

      expect(mockControls.start.onclick).toBeNull();
      expect(mockControls.pause.onclick).toBeNull();
      expect(mockControls.speed.onclick).toBeNull();
    });
  });

  describe('Integration', () => {
    test('complete workflow: start, tick, render, pause', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const renderSpy = jest.spyOn(observer, 'render');

      // Start
      mockControls.start.onclick();

      // Simulate entity update and render via tick event
      const state = {
        position: { x: 100, y: 100 },
        mood: { label: 'curious', valence: 0.5, arousal: 0.5 },
        drives: { curiosity: 0.5 }
      };

      // In real usage, entity.update() is called in tick handler and returns state
      // Here we just render directly to test the rendering
      observer.render(state);

      expect(renderSpy).toHaveBeenCalledWith(state);
      expect(mockContext.arc).toHaveBeenCalled();
    });

    test('event bus integration', () => {
      observer = new Observer(bus, loop, mockCanvas, mockControls, mockLog);
      const logSpy = jest.spyOn(observer, 'log');

      // Simulate full event sequence
      bus.emit('tick', { count: 10, elapsedMs: 100, timestamp: Date.now() });
      bus.emit('drive:changed', { drive: 'curiosity', oldValue: 0.5, newValue: 0.6, delta: 0.1 });
      bus.emit('mood:changed', { oldMood: 'neutral', newMood: 'curious', valence: 0.5, arousal: 0.7 });

      expect(logSpy).toHaveBeenCalledTimes(3);
    });
  });
});
