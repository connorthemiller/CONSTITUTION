const SpriteRenderer = require('./index.js');
const EventBus = require('../../primitives/event-bus/index.js');

// Mock canvas context
function createMockContext() {
  return {
    canvas: { width: 400, height: 300 },
    fillStyle: '',
    beginPath: jest.fn(),
    arc: jest.fn(),
    fill: jest.fn(),
    clearRect: jest.fn()
  };
}

describe('SpriteRenderer', () => {
  let bus;
  let ctx;
  let renderer;

  beforeEach(() => {
    bus = new EventBus();
    ctx = createMockContext();
    renderer = new SpriteRenderer(bus, ctx, {
      spriteSize: 20,
      color: '#4ecdc4',
      animationSpeed: 1.0
    });
  });

  // ===== Initialization =====

  test('initializes with default values', () => {
    const r = new SpriteRenderer(bus, ctx);
    expect(r.spriteSize).toBe(20);
    expect(r.color).toBe('#4ecdc4');
    expect(r.animationSpeed).toBe(1.0);
  });

  test('initializes with custom config', () => {
    const r = new SpriteRenderer(bus, ctx, {
      spriteSize: 30,
      color: '#ff0000',
      animationSpeed: 2.0
    });
    expect(r.spriteSize).toBe(30);
    expect(r.color).toBe('#ff0000');
    expect(r.animationSpeed).toBe(2.0);
  });

  test('initializes animation state to zero', () => {
    expect(renderer.frame).toBe(0);
    expect(renderer.bounceOffset).toBe(0);
    expect(renderer.jitterOffset).toEqual({ x: 0, y: 0 });
  });

  // ===== Basic Rendering =====

  test('renders sprite at specified position', () => {
    renderer.render({ x: 200, y: 150 }, { valence: 0, arousal: 0 });

    expect(ctx.arc).toHaveBeenCalled();
    const arcCall = ctx.arc.mock.calls[0];
    expect(arcCall[0]).toBeCloseTo(200); // x
    expect(arcCall[1]).toBeCloseTo(150); // y
    expect(arcCall[2]).toBe(10); // radius (spriteSize / 2)
  });

  test('sets correct fill color', () => {
    renderer.render({ x: 200, y: 150 }, { valence: 0, arousal: 0 });

    expect(ctx.fillStyle).toBe('#4ecdc4');
  });

  test('calls canvas drawing methods in correct order', () => {
    renderer.render({ x: 200, y: 150 }, { valence: 0, arousal: 0 });

    const calls = [
      ctx.beginPath.mock.invocationCallOrder[0],
      ctx.arc.mock.invocationCallOrder[0],
      ctx.fill.mock.invocationCallOrder[0]
    ];

    expect(calls[0]).toBeLessThan(calls[1]);
    expect(calls[1]).toBeLessThan(calls[2]);
  });

  // ===== Mood Modulation - Arousal =====

  test('low arousal results in slow animation', () => {
    const mood = { valence: 0, arousal: 0.1 };

    renderer.render({ x: 200, y: 150 }, mood);
    const frame1 = renderer.frame;

    renderer.render({ x: 200, y: 150 }, mood);
    const frame2 = renderer.frame;

    const frameIncrement = frame2 - frame1;
    // Low arousal (0.1) → speedMult = 0.5 + 0.1*1.5 = 0.65
    expect(frameIncrement).toBeCloseTo(0.65, 1);
  });

  test('high arousal results in fast animation', () => {
    const mood = { valence: 0, arousal: 1.0 };

    renderer.render({ x: 200, y: 150 }, mood);
    const frame1 = renderer.frame;

    renderer.render({ x: 200, y: 150 }, mood);
    const frame2 = renderer.frame;

    const frameIncrement = frame2 - frame1;
    // High arousal (1.0) → speedMult = 0.5 + 1.0*1.5 = 2.0
    expect(frameIncrement).toBeCloseTo(2.0, 1);
  });

  test('arousal affects animation speed continuously', () => {
    const mood1 = { valence: 0, arousal: 0.5 };
    const mood2 = { valence: 0, arousal: 0.8 };

    renderer.resetAnimation();
    renderer.render({ x: 200, y: 150 }, mood1);
    const speed1 = renderer.frame;

    renderer.resetAnimation();
    renderer.render({ x: 200, y: 150 }, mood2);
    const speed2 = renderer.frame;

    expect(speed2).toBeGreaterThan(speed1);
  });

  // ===== Mood Modulation - Valence (Bounce) =====

  test('positive valence creates bounce effect', () => {
    const mood = { valence: 0.8, arousal: 0.5 };

    // Render multiple times to capture bounce
    for (let i = 0; i < 10; i++) {
      renderer.render({ x: 200, y: 150 }, mood);
    }

    // Bounce offset should be non-zero
    expect(Math.abs(renderer.bounceOffset)).toBeGreaterThan(0);
  });

  test('negative valence has no bounce', () => {
    const mood = { valence: -0.8, arousal: 0.5 };

    renderer.render({ x: 200, y: 150 }, mood);

    expect(renderer.bounceOffset).toBe(0);
  });

  test('zero valence has no bounce', () => {
    const mood = { valence: 0, arousal: 0.5 };

    renderer.render({ x: 200, y: 150 }, mood);

    expect(renderer.bounceOffset).toBe(0);
  });

  test('higher valence creates larger bounce', () => {
    renderer.frame = 10; // Set consistent frame for comparison

    const mood1 = { valence: 0.3, arousal: 0.5 };
    renderer.render({ x: 200, y: 150 }, mood1);
    const bounce1 = Math.abs(renderer.bounceOffset);

    renderer.frame = 10; // Reset to same frame
    const mood2 = { valence: 0.9, arousal: 0.5 };
    renderer.render({ x: 200, y: 150 }, mood2);
    const bounce2 = Math.abs(renderer.bounceOffset);

    expect(bounce2).toBeGreaterThan(bounce1);
  });

  // ===== Mood Modulation - Jitter =====

  test('high arousal and negative valence creates jitter', () => {
    const mood = { valence: -0.8, arousal: 0.9 };

    renderer.render({ x: 200, y: 150 }, mood);

    // Jitter should be present
    const hasJitter = renderer.jitterOffset.x !== 0 || renderer.jitterOffset.y !== 0;
    expect(hasJitter).toBe(true);
  });

  test('low arousal has no jitter', () => {
    const mood = { valence: -0.8, arousal: 0.3 };

    renderer.render({ x: 200, y: 150 }, mood);

    expect(renderer.jitterOffset).toEqual({ x: 0, y: 0 });
  });

  test('positive valence has no jitter', () => {
    const mood = { valence: 0.8, arousal: 0.9 };

    renderer.render({ x: 200, y: 150 }, mood);

    expect(renderer.jitterOffset).toEqual({ x: 0, y: 0 });
  });

  test('jitter is random', () => {
    const mood = { valence: -0.8, arousal: 0.9 };

    const jitters = [];
    for (let i = 0; i < 5; i++) {
      renderer.render({ x: 200, y: 150 }, mood);
      jitters.push({ ...renderer.jitterOffset });
    }

    // Check that jitter values vary
    const uniqueX = new Set(jitters.map(j => j.x));
    expect(uniqueX.size).toBeGreaterThan(1);
  });

  // ===== Animation State =====

  test('frame counter increments with each render', () => {
    const mood = { valence: 0, arousal: 0.5 };

    const frame1 = renderer.frame;
    renderer.render({ x: 200, y: 150 }, mood);
    const frame2 = renderer.frame;
    renderer.render({ x: 200, y: 150 }, mood);
    const frame3 = renderer.frame;

    expect(frame2).toBeGreaterThan(frame1);
    expect(frame3).toBeGreaterThan(frame2);
  });

  test('resetAnimation clears all animation state', () => {
    const mood = { valence: 0.8, arousal: 0.9 };

    // Render to build up animation state
    for (let i = 0; i < 10; i++) {
      renderer.render({ x: 200, y: 150 }, mood);
    }

    renderer.resetAnimation();

    expect(renderer.frame).toBe(0);
    expect(renderer.bounceOffset).toBe(0);
    expect(renderer.jitterOffset).toEqual({ x: 0, y: 0 });
  });

  // ===== Canvas Operations =====

  test('clear clears the canvas', () => {
    renderer.clear();

    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 400, 300);
  });

  test('clear handles missing canvas gracefully', () => {
    const badCtx = { ...ctx, canvas: null };
    const r = new SpriteRenderer(bus, badCtx);

    expect(() => r.clear()).not.toThrow();
  });

  // ===== Events =====

  test('emits sprite:rendered event', () => {
    const callback = jest.fn();
    bus.on('sprite:rendered', callback);

    renderer.render({ x: 200, y: 150 }, { valence: 0.5, arousal: 0.7 });

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        position: expect.any(Object),
        mood: expect.any(Object),
        frame: expect.any(Number)
      })
    );
  });

  test('render event includes animation state', () => {
    const callback = jest.fn();
    bus.on('sprite:rendered', callback);

    renderer.render({ x: 200, y: 150 }, { valence: 0.5, arousal: 0.7 });

    const event = callback.mock.calls[0][0];
    expect(event).toHaveProperty('bounceOffset');
    expect(event).toHaveProperty('jitterOffset');
  });

  // ===== Parameter Setters =====

  test('setColor changes sprite color', () => {
    renderer.setColor('#ff0000');
    expect(renderer.color).toBe('#ff0000');

    renderer.render({ x: 200, y: 150 }, { valence: 0, arousal: 0 });
    expect(ctx.fillStyle).toBe('#ff0000');
  });

  test('setSize changes sprite size', () => {
    renderer.setSize(30);
    expect(renderer.spriteSize).toBe(30);

    renderer.render({ x: 200, y: 150 }, { valence: 0, arousal: 0 });

    const arcCall = ctx.arc.mock.calls[0];
    expect(arcCall[2]).toBe(15); // radius = 30/2
  });

  test('setSize validates positive size', () => {
    expect(() => renderer.setSize(0)).toThrow();
    expect(() => renderer.setSize(-10)).toThrow();
  });

  test('setAnimationSpeed changes speed multiplier', () => {
    renderer.setAnimationSpeed(2.0);
    expect(renderer.animationSpeed).toBe(2.0);

    const mood = { valence: 0, arousal: 0.5 };
    renderer.render({ x: 200, y: 150 }, mood);

    // With animationSpeed=2.0 and arousal=0.5: speedMult=1.25, frame += 1.0*2.0*1.25 = 2.5
    // Actually: frame += animationSpeed * speedMult = 2.0 * 1.25 = 2.5
    expect(renderer.frame).toBeCloseTo(2.5, 1);
  });

  test('setAnimationSpeed validates non-negative', () => {
    expect(() => renderer.setAnimationSpeed(-1)).toThrow();
  });

  // ===== Edge Cases =====

  test('handles undefined mood gracefully', () => {
    expect(() => renderer.render({ x: 200, y: 150 }, {})).not.toThrow();
  });

  test('handles missing valence and arousal', () => {
    renderer.render({ x: 200, y: 150 }, {});

    // Should default to 0
    expect(renderer.bounceOffset).toBe(0);
  });

  test('handles extreme arousal values', () => {
    const mood1 = { valence: 0, arousal: 0 };
    renderer.render({ x: 200, y: 150 }, mood1);
    const frame1 = renderer.frame;

    renderer.resetAnimation();

    const mood2 = { valence: 0, arousal: 1 };
    renderer.render({ x: 200, y: 150 }, mood2);
    const frame2 = renderer.frame;

    expect(frame2).toBeGreaterThan(frame1);
  });

  test('handles extreme valence values', () => {
    renderer.frame = 10; // Consistent frame

    const mood1 = { valence: -1, arousal: 0.5 };
    renderer.render({ x: 200, y: 150 }, mood1);
    expect(renderer.bounceOffset).toBe(0);

    const mood2 = { valence: 1, arousal: 0.5 };
    renderer.render({ x: 200, y: 150 }, mood2);
    expect(Math.abs(renderer.bounceOffset)).toBeGreaterThan(0);
  });
});
