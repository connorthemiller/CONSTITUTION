const ActionGenerator = require('./index');
const { resolveDirection, oppositeDirection } = require('../../primitives/direction-resolver/index');

function makePercept(overrides = {}) {
  return {
    source: 'proximity',
    summary: 'food nearby',
    content: 'A food object is 45px to the east',
    novelty: 1.0,
    valence: 0.5,
    arousal: 0.6,
    salience: 0.8,
    timestamp: 1,
    metadata: {
      objectId: 'food1',
      objectType: 'food',
      distance: 45,
      direction: 'east',
      ...(overrides.metadata || {})
    },
    ...overrides,
    metadata: {
      objectId: 'food1',
      objectType: 'food',
      distance: 45,
      direction: 'east',
      ...(overrides.metadata || {})
    }
  };
}

const defaultConfig = {
  resolveDirection,
  oppositeDirection,
  typeActions: {
    food: {
      approach: { satisfiesDrive: 'hunger', weight: 1.2 },
      eat: { satisfiesDrive: 'hunger', cost: 0.4, weight: 1.5, interactRange: 15 }
    },
    landmark: {
      approach: { satisfiesDrive: 'curiosity', weight: 1.0 },
      investigate: { satisfiesDrive: 'curiosity', cost: 0.3, weight: 1.2, interactRange: 20 }
    },
    obstacle: {
      flee: { satisfiesDrive: null, weight: 0.8 }
    }
  },
  baselineActions: [
    { id: 'explore_random', satisfiesDrive: 'curiosity', cost: 0.05, weight: 0.6,
      movement: { direction: 'random', distance: 15 }, fatigueCost: 0.02 },
    { id: 'rest', satisfiesDrive: 'fatigue', cost: 0.15, weight: 0.4, movement: null }
  ],
  approachDistance: 15,
  interactRange: 15
};

describe('ActionGenerator', () => {
  let generator;

  beforeEach(() => {
    generator = new ActionGenerator(defaultConfig);
  });

  describe('baseline actions', () => {
    test('no percepts returns only baseline actions', () => {
      const actions = generator.generate([]);
      expect(actions).toHaveLength(2);
      expect(actions[0].id).toBe('explore_random');
      expect(actions[1].id).toBe('rest');
    });

    test('null percepts returns only baselines', () => {
      const actions = generator.generate(null);
      expect(actions).toHaveLength(2);
    });

    test('undefined percepts returns only baselines', () => {
      const actions = generator.generate(undefined);
      expect(actions).toHaveLength(2);
    });

    test('baselines are always appended even with percepts', () => {
      const percept = makePercept();
      const actions = generator.generate([percept]);
      const ids = actions.map(a => a.id);
      expect(ids).toContain('explore_random');
      expect(ids).toContain('rest');
    });
  });

  describe('food percepts', () => {
    test('food far away generates approach action', () => {
      const percept = makePercept({ metadata: { objectId: 'food1', objectType: 'food', distance: 45, direction: 'east' } });
      const actions = generator.generate([percept]);
      const approach = actions.find(a => a.id === 'approach_food1');
      expect(approach).toBeDefined();
      expect(approach.satisfiesDrive).toBe('hunger');
      expect(approach.weight).toBe(1.2);
      expect(approach.movement.direction).toBe('east');
      expect(approach.movement.distance).toBe(15);
    });

    test('food within interact range generates eat action', () => {
      const percept = makePercept({ metadata: { objectId: 'food1', objectType: 'food', distance: 10, direction: 'east' } });
      const actions = generator.generate([percept]);
      const eat = actions.find(a => a.id === 'eat_food1');
      expect(eat).toBeDefined();
      expect(eat.satisfiesDrive).toBe('hunger');
      expect(eat.cost).toBe(0.4);
      expect(eat.weight).toBe(1.5);
      expect(eat.movement).toBeNull();
      expect(eat.interactTarget).toBe('food1');
    });

    test('food at exactly interact range generates eat action', () => {
      const percept = makePercept({ metadata: { objectId: 'food1', objectType: 'food', distance: 15, direction: 'east' } });
      const actions = generator.generate([percept]);
      const eat = actions.find(a => a.id === 'eat_food1');
      expect(eat).toBeDefined();
    });

    test('food just beyond interact range generates approach', () => {
      const percept = makePercept({ metadata: { objectId: 'food1', objectType: 'food', distance: 16, direction: 'east' } });
      const actions = generator.generate([percept]);
      expect(actions.find(a => a.id === 'approach_food1')).toBeDefined();
      expect(actions.find(a => a.id === 'eat_food1')).toBeUndefined();
    });
  });

  describe('obstacle percepts', () => {
    test('obstacle generates flee with opposite direction', () => {
      const percept = makePercept({ metadata: { objectId: 'obstacle1', objectType: 'obstacle', distance: 20, direction: 'north' } });
      const actions = generator.generate([percept]);
      const flee = actions.find(a => a.id === 'flee_obstacle1');
      expect(flee).toBeDefined();
      expect(flee.movement.direction).toBe('south');
      expect(flee.weight).toBe(0.8);
    });

    test('obstacle flee direction is opposite regardless of distance', () => {
      const percept = makePercept({ metadata: { objectId: 'obstacle1', objectType: 'obstacle', distance: 5, direction: 'northeast' } });
      const actions = generator.generate([percept]);
      const flee = actions.find(a => a.id === 'flee_obstacle1');
      expect(flee.movement.direction).toBe('southwest');
    });
  });

  describe('landmark percepts', () => {
    test('landmark far away generates approach', () => {
      const percept = makePercept({ metadata: { objectId: 'landmark1', objectType: 'landmark', distance: 40, direction: 'west' } });
      const actions = generator.generate([percept]);
      const approach = actions.find(a => a.id === 'approach_landmark1');
      expect(approach).toBeDefined();
      expect(approach.satisfiesDrive).toBe('curiosity');
    });

    test('landmark within interact range generates investigate', () => {
      const percept = makePercept({ metadata: { objectId: 'landmark1', objectType: 'landmark', distance: 15, direction: 'west' } });
      const actions = generator.generate([percept]);
      const investigate = actions.find(a => a.id === 'investigate_landmark1');
      expect(investigate).toBeDefined();
      expect(investigate.satisfiesDrive).toBe('curiosity');
      expect(investigate.cost).toBe(0.3);
      expect(investigate.interactTarget).toBe('landmark1');
    });

    test('landmark uses its own interactRange (20)', () => {
      const percept = makePercept({ metadata: { objectId: 'landmark1', objectType: 'landmark', distance: 18, direction: 'west' } });
      const actions = generator.generate([percept]);
      // 18 <= 20 (landmark interactRange), so should be investigate
      expect(actions.find(a => a.id === 'investigate_landmark1')).toBeDefined();
      expect(actions.find(a => a.id === 'approach_landmark1')).toBeUndefined();
    });
  });

  describe('multiple percepts', () => {
    test('generates actions for each percept plus baselines', () => {
      const percepts = [
        makePercept({ metadata: { objectId: 'food1', objectType: 'food', distance: 45, direction: 'east' } }),
        makePercept({ metadata: { objectId: 'obstacle1', objectType: 'obstacle', distance: 20, direction: 'north' } }),
        makePercept({ metadata: { objectId: 'landmark1', objectType: 'landmark', distance: 10, direction: 'west' } })
      ];
      const actions = generator.generate(percepts);
      const ids = actions.map(a => a.id);
      expect(ids).toContain('approach_food1');
      expect(ids).toContain('flee_obstacle1');
      expect(ids).toContain('investigate_landmark1');
      expect(ids).toContain('explore_random');
      expect(ids).toContain('rest');
      expect(actions).toHaveLength(5);
    });
  });

  describe('unknown types', () => {
    test('unknown object type generates no percept-specific actions', () => {
      const percept = makePercept({ metadata: { objectId: 'mystery1', objectType: 'crystal', distance: 30, direction: 'south' } });
      const actions = generator.generate([percept]);
      // Should only have baselines
      expect(actions).toHaveLength(2);
    });

    test('percept with missing metadata generates no actions', () => {
      const percept = { source: 'proximity', summary: 'something', metadata: {} };
      const actions = generator.generate([percept]);
      expect(actions).toHaveLength(2);
    });
  });

  describe('action format compatibility', () => {
    test('generated actions have all ActionSelector required fields', () => {
      const percept = makePercept({ metadata: { objectId: 'food1', objectType: 'food', distance: 45, direction: 'east' } });
      const actions = generator.generate([percept]);
      const approach = actions.find(a => a.id === 'approach_food1');
      expect(approach).toHaveProperty('id');
      expect(approach).toHaveProperty('satisfiesDrive');
      expect(approach).toHaveProperty('cost');
      expect(approach).toHaveProperty('weight');
      expect(approach).toHaveProperty('movement');
    });

    test('action IDs are unique per object', () => {
      const percepts = [
        makePercept({ metadata: { objectId: 'food1', objectType: 'food', distance: 45, direction: 'east' } }),
        makePercept({ metadata: { objectId: 'food2', objectType: 'food', distance: 30, direction: 'west' } })
      ];
      const actions = generator.generate(percepts);
      const ids = actions.map(a => a.id);
      const unique = new Set(ids);
      expect(unique.size).toBe(ids.length);
    });
  });

  describe('baselines are copies', () => {
    test('baseline actions are not mutated between calls', () => {
      const actions1 = generator.generate([]);
      actions1[0].weight = 999;
      const actions2 = generator.generate([]);
      expect(actions2[0].weight).toBe(0.6);
    });
  });
});
