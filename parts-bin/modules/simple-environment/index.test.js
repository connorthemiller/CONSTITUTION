const SimpleEnvironment = require('./index.js');
const EventBus = require('../../primitives/event-bus/index.js');

describe('SimpleEnvironment', () => {
  let bus;
  let env;

  beforeEach(() => {
    bus = new EventBus();
    env = new SimpleEnvironment(bus, {
      width: 400,
      height: 300,
      startX: 200,
      startY: 150,
      entityRadius: 5,
      discoveryRange: 25,
      objects: [
        { id: 'obj1', x: 250, y: 150, type: 'food', radius: 10 },
        { id: 'obj2', x: 100, y: 100, type: 'obstacle', radius: 15 }
      ]
    });
  });

  // ===== Initialization =====

  test('initializes with correct dimensions', () => {
    const state = env.getState();
    expect(state.bounds.width).toBe(400);
    expect(state.bounds.height).toBe(300);
  });

  test('initializes entity at specified position', () => {
    const state = env.getState();
    expect(state.entity.x).toBe(200);
    expect(state.entity.y).toBe(150);
  });

  test('initializes entity at center if no start position given', () => {
    const env2 = new SimpleEnvironment(bus, { width: 400, height: 300 });
    const state = env2.getState();
    expect(state.entity.x).toBe(200);
    expect(state.entity.y).toBe(150);
  });

  test('initializes objects as not discovered', () => {
    const state = env.getState();
    expect(state.objects[0].discovered).toBe(false);
    expect(state.objects[1].discovered).toBe(false);
  });

  // ===== Movement - Basic Directions =====

  test('moves north correctly', () => {
    const result = env.moveEntity('north', 10);
    expect(result.position.x).toBe(200);
    expect(result.position.y).toBe(140);
  });

  test('moves south correctly', () => {
    const result = env.moveEntity('south', 10);
    expect(result.position.x).toBe(200);
    expect(result.position.y).toBe(160);
  });

  test('moves east correctly', () => {
    const result = env.moveEntity('east', 10);
    expect(result.position.x).toBe(210);
    expect(result.position.y).toBe(150);
  });

  test('moves west correctly', () => {
    const result = env.moveEntity('west', 10);
    expect(result.position.x).toBe(190);
    expect(result.position.y).toBe(150);
  });

  // ===== Movement - Diagonal Directions =====

  test('moves northeast correctly', () => {
    const result = env.moveEntity('northeast', 10);
    const expected = 10 / Math.sqrt(2);
    expect(result.position.x).toBeCloseTo(200 + expected);
    expect(result.position.y).toBeCloseTo(150 - expected);
  });

  test('moves northwest correctly', () => {
    const result = env.moveEntity('northwest', 10);
    const expected = 10 / Math.sqrt(2);
    expect(result.position.x).toBeCloseTo(200 - expected);
    expect(result.position.y).toBeCloseTo(150 - expected);
  });

  test('moves southeast correctly', () => {
    const result = env.moveEntity('southeast', 10);
    const expected = 10 / Math.sqrt(2);
    expect(result.position.x).toBeCloseTo(200 + expected);
    expect(result.position.y).toBeCloseTo(150 + expected);
  });

  test('moves southwest correctly', () => {
    const result = env.moveEntity('southwest', 10);
    const expected = 10 / Math.sqrt(2);
    expect(result.position.x).toBeCloseTo(200 - expected);
    expect(result.position.y).toBeCloseTo(150 + expected);
  });

  test('moves in random direction', () => {
    const startPos = { ...env.entityPosition };
    const result = env.moveEntity('random', 10);

    // Should have moved somewhere
    const dist = Math.sqrt(
      Math.pow(result.position.x - startPos.x, 2) +
      Math.pow(result.position.y - startPos.y, 2)
    );
    expect(dist).toBeGreaterThan(0);
  });

  test('throws error for unknown direction', () => {
    expect(() => env.moveEntity('invalid', 10)).toThrow('Unknown direction');
  });

  // ===== Boundary Collision =====

  test('stops at north edge', () => {
    env.entityPosition = { x: 200, y: 10 };
    const result = env.moveEntity('north', 20);

    expect(result.position.y).toBe(5); // entityRadius
    expect(result.collisions.length).toBeGreaterThan(0);
    expect(result.collisions[0].edge).toBe('north');
  });

  test('stops at south edge', () => {
    env.entityPosition = { x: 200, y: 290 };
    const result = env.moveEntity('south', 20);

    expect(result.position.y).toBe(295); // height - entityRadius
    expect(result.collisions.length).toBeGreaterThan(0);
    expect(result.collisions[0].edge).toBe('south');
  });

  test('stops at east edge', () => {
    env.entityPosition = { x: 390, y: 150 };
    const result = env.moveEntity('east', 20);

    expect(result.position.x).toBe(395); // width - entityRadius
    expect(result.collisions.length).toBeGreaterThan(0);
    expect(result.collisions[0].edge).toBe('east');
  });

  test('stops at west edge', () => {
    env.entityPosition = { x: 10, y: 150 };
    const result = env.moveEntity('west', 20);

    expect(result.position.x).toBe(5); // entityRadius
    expect(result.collisions.length).toBeGreaterThan(0);
    expect(result.collisions[0].edge).toBe('west');
  });

  test('handles corner collision', () => {
    env.entityPosition = { x: 10, y: 10 };
    const result = env.moveEntity('northwest', 20);

    // Should hit both north and west edges
    expect(result.position.x).toBe(5);
    expect(result.position.y).toBe(5);
    expect(result.collisions.length).toBe(2);
  });

  // ===== Object Discovery =====

  test('discovers object within range', () => {
    env.entityPosition = { x: 240, y: 150 }; // 10px from obj1 at (250, 150)
    const result = env.moveEntity('east', 5);

    expect(result.discoveries.length).toBeGreaterThan(0);
    expect(result.discoveries[0].object.id).toBe('obj1');
  });

  test('does not discover object outside range', () => {
    env.entityPosition = { x: 100, y: 150 }; // Far from obj1
    const result = env.moveEntity('south', 5);

    const obj1Discoveries = result.discoveries.filter(d => d.object.id === 'obj1');
    expect(obj1Discoveries.length).toBe(0);
  });

  test('discovers object only once', () => {
    env.entityPosition = { x: 240, y: 150 };

    // First discovery
    const result1 = env.moveEntity('east', 1);
    expect(result1.discoveries.length).toBeGreaterThan(0);

    // Move away and back
    env.moveEntity('west', 10);
    const result2 = env.moveEntity('east', 10);

    // Should not discover again
    expect(result2.discoveries.length).toBe(0);
  });

  test('marks discovered objects', () => {
    env.entityPosition = { x: 240, y: 150 };
    env.moveEntity('east', 5);

    const obj = env.objects.find(o => o.id === 'obj1');
    expect(obj.discovered).toBe(true);
  });

  // ===== Object Collision =====

  test('detects collision with object', () => {
    env.entityPosition = { x: 240, y: 150 };
    // obj1 is at (250, 150) with radius 10, entity has radius 5
    // Collision happens when distance < 15
    const result = env.moveEntity('east', 10);

    const objCollisions = result.collisions.filter(c => c.type === 'object');
    expect(objCollisions.length).toBeGreaterThan(0);
  });

  test('no collision when objects do not overlap', () => {
    env.entityPosition = { x: 200, y: 150 };
    const result = env.moveEntity('west', 5);

    const objCollisions = result.collisions.filter(c => c.type === 'object');
    expect(objCollisions.length).toBe(0);
  });

  // ===== getNearby =====

  test('getNearby returns objects within range', () => {
    env.entityPosition = { x: 250, y: 150 }; // At obj1 position
    const nearby = env.getNearby(50);

    expect(nearby.length).toBeGreaterThan(0);
    expect(nearby[0].id).toBe('obj1'); // Closest
  });

  test('getNearby sorts by distance', () => {
    env.entityPosition = { x: 200, y: 150 };
    const nearby = env.getNearby(200);

    expect(nearby.length).toBe(2);
    // obj1 at (250, 150) is 50px away
    // obj2 at (100, 100) is ~111px away
    expect(nearby[0].id).toBe('obj1');
    expect(nearby[1].id).toBe('obj2');
  });

  test('getNearby excludes objects outside range', () => {
    env.entityPosition = { x: 200, y: 150 };
    const nearby = env.getNearby(30);

    // Only obj1 should be in range (50px), obj2 is ~111px
    expect(nearby.length).toBe(0);
  });

  test('getNearby includes distance property', () => {
    env.entityPosition = { x: 250, y: 150 };
    const nearby = env.getNearby(50);

    expect(nearby[0]).toHaveProperty('distance');
    expect(nearby[0].distance).toBeCloseTo(0); // At same position
  });

  // ===== Events =====

  test('emits environment:moved event', () => {
    const callback = jest.fn();
    bus.on('environment:moved', callback);

    env.moveEntity('north', 10);

    expect(callback).toHaveBeenCalledWith({
      from: { x: 200, y: 150 },
      to: { x: 200, y: 140 },
      distance: 10
    });
  });

  test('emits environment:collision event on boundary hit', () => {
    const callback = jest.fn();
    bus.on('environment:collision', callback);

    env.entityPosition = { x: 10, y: 150 };
    env.moveEntity('west', 20);

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'edge',
        edge: 'west'
      })
    );
  });

  test('emits environment:discovery event', () => {
    const callback = jest.fn();
    bus.on('environment:discovery', callback);

    env.entityPosition = { x: 240, y: 150 };
    env.moveEntity('east', 5);

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        object: expect.objectContaining({ id: 'obj1' }),
        distance: expect.any(Number)
      })
    );
  });

  // ===== State Management =====

  test('getState returns complete environment state', () => {
    const state = env.getState();

    expect(state).toHaveProperty('entity');
    expect(state).toHaveProperty('objects');
    expect(state).toHaveProperty('bounds');
    expect(state.objects.length).toBe(2);
  });

  test('getState returns copy, not reference', () => {
    const state = env.getState();
    state.entity.x = 999;

    expect(env.entityPosition.x).toBe(200); // Unchanged
  });

  test('reset returns entity to center', () => {
    env.moveEntity('east', 50);
    env.reset();

    const state = env.getState();
    expect(state.entity.x).toBe(200); // Center
    expect(state.entity.y).toBe(150);
  });

  test('reset clears discoveries', () => {
    env.entityPosition = { x: 240, y: 150 };
    env.moveEntity('east', 5); // Discover obj1

    env.reset();

    const obj = env.objects.find(o => o.id === 'obj1');
    expect(obj.discovered).toBe(false);
  });

  // ===== Object Management =====

  test('addObject adds new object to environment', () => {
    env.addObject({ id: 'obj3', x: 300, y: 200, type: 'landmark', radius: 8 });

    const state = env.getState();
    expect(state.objects.length).toBe(3);
    expect(state.objects[2].id).toBe('obj3');
  });

  test('addObject initializes as not discovered', () => {
    env.addObject({ id: 'obj3', x: 300, y: 200, type: 'landmark', radius: 8 });

    const obj = env.objects.find(o => o.id === 'obj3');
    expect(obj.discovered).toBe(false);
  });

  test('removeObject removes object from environment', () => {
    env.removeObject('obj1');

    const state = env.getState();
    expect(state.objects.length).toBe(1);
    expect(state.objects.find(o => o.id === 'obj1')).toBeUndefined();
  });

  test('removeObject clears discovery state', () => {
    env.entityPosition = { x: 240, y: 150 };
    env.moveEntity('east', 5); // Discover obj1

    env.removeObject('obj1');

    expect(env.discoveredObjects.has('obj1')).toBe(false);
  });
});
