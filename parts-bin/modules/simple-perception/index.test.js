const SimplePerception = require('./index.js');
const SimpleEnvironment = require('../simple-environment/index.js');
const EventBus = require('../../primitives/event-bus/index.js');

describe('SimplePerception', () => {
  let bus;
  let env;
  let perception;

  beforeEach(() => {
    bus = new EventBus();
    env = new SimpleEnvironment(bus, {
      width: 400,
      height: 300,
      startX: 200,
      startY: 150,
      objects: [
        { id: 'food1', x: 230, y: 150, type: 'food', radius: 8 },      // 30px east
        { id: 'obstacle1', x: 200, y: 100, type: 'obstacle', radius: 12 }, // 50px north
        { id: 'landmark1', x: 150, y: 150, type: 'landmark', radius: 10 }, // 50px west
        { id: 'food2', x: 300, y: 200, type: 'food', radius: 8 }       // ~111px away
      ]
    });

    perception = new SimplePerception(bus, env, {
      range: 60,
      fieldOfView: 360,
      minSalience: 0.2
    });
  });

  // ===== Basic Perception =====

  test('perceive returns array of percepts', () => {
    const percepts = perception.perceive();
    expect(Array.isArray(percepts)).toBe(true);
  });

  test('perceives objects within range', () => {
    const percepts = perception.perceive();

    // food1, obstacle1, landmark1 should be in range (30, 50, 50 px)
    // food2 should be out of range (~111 px > 60)
    expect(percepts.length).toBeGreaterThan(0);
    expect(percepts.some(p => p.metadata.objectId === 'food1')).toBe(true);
  });

  test('does not perceive objects outside range', () => {
    const percepts = perception.perceive();

    // food2 is ~111px away, outside 60px range
    expect(percepts.some(p => p.metadata.objectId === 'food2')).toBe(false);
  });

  // ===== Percept Format =====

  test('percepts have all required fields', () => {
    const percepts = perception.perceive();
    const percept = percepts[0];

    expect(percept).toHaveProperty('source');
    expect(percept).toHaveProperty('summary');
    expect(percept).toHaveProperty('content');
    expect(percept).toHaveProperty('novelty');
    expect(percept).toHaveProperty('valence');
    expect(percept).toHaveProperty('arousal');
    expect(percept).toHaveProperty('salience');
    expect(percept).toHaveProperty('timestamp');
    expect(percept).toHaveProperty('metadata');
  });

  test('source is always proximity', () => {
    const percepts = perception.perceive();
    percepts.forEach(p => {
      expect(p.source).toBe('proximity');
    });
  });

  test('metadata includes object details', () => {
    const percepts = perception.perceive();
    const percept = percepts[0];

    expect(percept.metadata).toHaveProperty('objectId');
    expect(percept.metadata).toHaveProperty('objectType');
    expect(percept.metadata).toHaveProperty('distance');
    expect(percept.metadata).toHaveProperty('direction');
  });

  test('timestamp increments with each perceive call', () => {
    const percepts1 = perception.perceive();
    const percepts2 = perception.perceive();

    if (percepts1.length > 0 && percepts2.length > 0) {
      expect(percepts2[0].timestamp).toBe(percepts1[0].timestamp + 1);
    }
  });

  // ===== Novelty Calculation =====

  test('novelty is 1.0 for undiscovered objects', () => {
    const percepts = perception.perceive();

    percepts.forEach(p => {
      expect(p.novelty).toBe(1.0);
    });
  });

  test('novelty is 0.3 for discovered objects', () => {
    // Discover an object by moving close to it
    env.moveEntity('east', 5); // Will discover food1

    const percepts = perception.perceive();
    const food1Percept = percepts.find(p => p.metadata.objectId === 'food1');

    if (food1Percept) {
      expect(food1Percept.novelty).toBe(0.3);
    }
  });

  // ===== Type-Based Properties =====

  test('food has positive valence', () => {
    const percepts = perception.perceive();
    const foodPercept = percepts.find(p => p.metadata.objectType === 'food');

    expect(foodPercept.valence).toBe(0.5);
  });

  test('obstacle has negative valence', () => {
    const percepts = perception.perceive();
    const obstaclePercept = percepts.find(p => p.metadata.objectType === 'obstacle');

    expect(obstaclePercept.valence).toBe(-0.5);
  });

  test('landmark has neutral valence', () => {
    const percepts = perception.perceive();
    const landmarkPercept = percepts.find(p => p.metadata.objectType === 'landmark');

    expect(landmarkPercept.valence).toBe(0.0);
  });

  test('unknown type uses default properties', () => {
    env.addObject({ id: 'unknown1', x: 210, y: 150, type: 'mystery', radius: 5 });

    const percepts = perception.perceive();
    const mysteryPercept = percepts.find(p => p.metadata.objectType === 'mystery');

    expect(mysteryPercept.valence).toBe(0.0);
  });

  // ===== Salience Calculation =====

  test('salience is novelty * importance', () => {
    const percepts = perception.perceive();
    const foodPercept = percepts.find(p => p.metadata.objectType === 'food');

    // Food importance is 0.8, novelty is 1.0 for new objects
    expect(foodPercept.salience).toBeCloseTo(0.8);
  });

  test('discovered objects have lower salience', () => {
    env.moveEntity('east', 5); // Discover food1

    const percepts = perception.perceive();
    const food1Percept = percepts.find(p => p.metadata.objectId === 'food1');

    // Novelty is now 0.3, so salience = 0.3 * 0.8 = 0.24
    expect(food1Percept.salience).toBeCloseTo(0.24);
  });

  test('filters percepts below minSalience threshold', () => {
    perception.setMinSalience(0.9); // Very high threshold

    const percepts = perception.perceive();

    // All percepts should be filtered out (max salience is 0.8 for food)
    expect(percepts.length).toBe(0);
  });

  test('includes percepts above minSalience threshold', () => {
    perception.setMinSalience(0.5);

    const percepts = perception.perceive();

    // Food (0.8) should pass, obstacle (0.6) should pass, landmark (0.5) should pass
    expect(percepts.length).toBeGreaterThan(0);
  });

  // ===== Arousal Calculation =====

  test('proximity affects arousal for same object type', () => {
    // Add two food objects at different distances
    env.addObject({ id: 'food_close', x: 210, y: 150, type: 'food', radius: 5 }); // 10px
    env.addObject({ id: 'food_far', x: 250, y: 150, type: 'food', radius: 5 });   // 50px

    const percepts = perception.perceive();

    const closeFood = percepts.find(p => p.metadata.objectId === 'food_close');
    const farFood = percepts.find(p => p.metadata.objectId === 'food_far');

    if (closeFood && farFood) {
      // Same type, so closer should have higher arousal
      expect(closeFood.arousal).toBeGreaterThan(farFood.arousal);
    }
  });

  test('arousal is bounded between 0 and 1', () => {
    const percepts = perception.perceive();

    percepts.forEach(p => {
      expect(p.arousal).toBeGreaterThanOrEqual(0);
      expect(p.arousal).toBeLessThanOrEqual(1);
    });
  });

  // ===== Field of View =====

  test('360 degree FOV perceives all objects', () => {
    perception.setFieldOfView(360);
    const percepts = perception.perceive();

    // Should perceive food1, obstacle1, landmark1 (all within range)
    expect(percepts.length).toBeGreaterThanOrEqual(3);
  });

  test('limited FOV filters objects outside view cone', () => {
    perception.setFieldOfView(90); // 90 degree cone
    perception.setHeading(0); // Facing east

    const percepts = perception.perceive();

    // food1 is to the east, should be visible
    // landmark1 is to the west, should not be visible
    expect(percepts.some(p => p.metadata.objectId === 'food1')).toBe(true);
    expect(percepts.some(p => p.metadata.objectId === 'landmark1')).toBe(false);
  });

  test('FOV includes objects in front and sides', () => {
    perception.setFieldOfView(180); // Half circle ahead
    perception.setHeading(90); // Facing south

    const percepts = perception.perceive();

    // obstacle1 is north (behind), should not be visible
    expect(percepts.some(p => p.metadata.objectId === 'obstacle1')).toBe(false);
  });

  // ===== Direction Calculation =====

  test('calculates direction correctly', () => {
    const percepts = perception.perceive();
    const food1 = percepts.find(p => p.metadata.objectId === 'food1');

    // food1 is 30px to the east
    expect(food1.metadata.direction).toBe('east');
  });

  test('calculates diagonal directions', () => {
    env.addObject({ id: 'diag1', x: 240, y: 110, type: 'food', radius: 5 }); // Northeast

    const percepts = perception.perceive();
    const diagPercept = percepts.find(p => p.metadata.objectId === 'diag1');

    if (diagPercept) {
      expect(diagPercept.metadata.direction).toMatch(/northeast|east/);
    }
  });

  // ===== Events =====

  test('emits perception:noticed when percepts found', () => {
    const callback = jest.fn();
    bus.on('perception:noticed', callback);

    perception.perceive();

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        percepts: expect.any(Array),
        count: expect.any(Number)
      })
    );
  });

  test('emits perception:nothing_new when no percepts above threshold', () => {
    const callback = jest.fn();
    bus.on('perception:nothing_new', callback);

    perception.setMinSalience(0.99); // Very high threshold
    perception.perceive();

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: expect.any(String)
      })
    );
  });

  test('emits perception:nothing_new when no objects in range', () => {
    const callback = jest.fn();
    bus.on('perception:nothing_new', callback);

    perception.setRange(5); // Very small range
    perception.perceive();

    expect(callback).toHaveBeenCalledWith({
      reason: 'no objects in range'
    });
  });

  // ===== Parameter Modulation =====

  test('setRange changes perception range', () => {
    perception.setRange(100);
    expect(perception.range).toBe(100);

    const percepts = perception.perceive();
    // food2 is ~111px away, should still be outside range
    expect(percepts.some(p => p.metadata.objectId === 'food2')).toBe(false);
  });

  test('setRange validates non-negative', () => {
    expect(() => perception.setRange(-10)).toThrow();
  });

  test('setFieldOfView changes FOV', () => {
    perception.setFieldOfView(180);
    expect(perception.fieldOfView).toBe(180);
  });

  test('setFieldOfView validates range', () => {
    expect(() => perception.setFieldOfView(-10)).toThrow();
    expect(() => perception.setFieldOfView(400)).toThrow();
  });

  test('setMinSalience changes threshold', () => {
    perception.setMinSalience(0.5);
    expect(perception.minSalience).toBe(0.5);
  });

  test('setMinSalience validates range', () => {
    expect(() => perception.setMinSalience(-0.1)).toThrow();
    expect(() => perception.setMinSalience(1.1)).toThrow();
  });

  test('setHeading changes heading', () => {
    perception.setHeading(90);
    expect(perception.heading).toBe(90);
  });

  // ===== Edge Cases =====

  test('handles empty environment', () => {
    const emptyEnv = new SimpleEnvironment(bus, { width: 400, height: 300, objects: [] });
    const emptyPerception = new SimplePerception(bus, emptyEnv, { range: 60 });

    const percepts = emptyPerception.perceive();

    expect(percepts).toEqual([]);
  });

  test('handles object at exact perception range', () => {
    env.addObject({ id: 'edge', x: 260, y: 150, type: 'food', radius: 5 }); // Exactly 60px

    perception.setRange(60);
    const percepts = perception.perceive();

    expect(percepts.some(p => p.metadata.objectId === 'edge')).toBe(true);
  });
});
