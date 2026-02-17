const CreatureV2 = require('./index');

// Minimal stubs for all dependencies
function makeEventBus() {
  const subs = {};
  return {
    on(event, cb) { (subs[event] = subs[event] || []).push(cb); },
    emit(event, data) { (subs[event] || []).forEach(cb => cb(data)); },
    _subs: subs
  };
}

function makeDriveManager(initialState = { curiosity: 0.5, hunger: 0.3, fatigue: 0.1 }) {
  const state = { ...initialState };
  return {
    update: jest.fn(),
    getState: jest.fn(() => ({ ...state })),
    getDrive: jest.fn((name) => state[name] ?? 0),
    setDrive: jest.fn((name, val) => { state[name] = Math.min(1.0, Math.max(0, val)); }),
    satisfy: jest.fn((name, amount) => { state[name] = Math.max(0, (state[name] || 0) - amount); }),
    getDriveNames: jest.fn(() => Object.keys(state)),
    resetDrive: jest.fn((name) => { state[name] = initialState[name]; }),
    _state: state
  };
}

function makeMoodDeriver() {
  return {
    getMood: jest.fn(() => ({ valence: 0.2, arousal: 0.4, label: 'content' }))
  };
}

function makeActionSelector(actionToReturn = null) {
  return {
    select: jest.fn(() => actionToReturn),
    resetCooldown: jest.fn()
  };
}

function makeEnvironment(objects = []) {
  const entityPosition = { x: 200, y: 150 };
  const envObjects = objects.map(o => ({ ...o, discovered: false }));
  return {
    moveEntity: jest.fn(() => ({ position: { ...entityPosition }, collisions: [], discoveries: [] })),
    getState: jest.fn(() => ({
      entity: { ...entityPosition },
      objects: envObjects.map(o => ({ ...o })),
      bounds: { width: 400, height: 300 }
    })),
    removeObject: jest.fn((id) => {
      const idx = envObjects.findIndex(o => o.id === id);
      if (idx !== -1) envObjects.splice(idx, 1);
    }),
    addObject: jest.fn((obj) => { envObjects.push({ ...obj, discovered: false }); }),
    reset: jest.fn()
  };
}

function makePerception(percepts = []) {
  return {
    perceive: jest.fn(() => percepts)
  };
}

function makeRenderer() {
  return {
    render: jest.fn(),
    clear: jest.fn(),
    resetAnimation: jest.fn(),
    frame: 0
  };
}

function makeActionGenerator(actions = []) {
  return {
    generate: jest.fn(() => actions)
  };
}

function createCreature(overrides = {}) {
  const bus = makeEventBus();
  const driveManager = overrides.driveManager || makeDriveManager();
  const moodDeriver = overrides.moodDeriver || makeMoodDeriver();
  const actionSelector = overrides.actionSelector || makeActionSelector();
  const environment = overrides.environment || makeEnvironment();
  const perception = overrides.perception || makePerception();
  const renderer = overrides.renderer || makeRenderer();
  const actionGenerator = overrides.actionGenerator || makeActionGenerator();

  const creature = new CreatureV2({
    bus,
    driveManager,
    moodDeriver,
    actionSelector,
    environment,
    perception,
    renderer,
    actionGenerator,
    foodRespawnMs: overrides.foodRespawnMs ?? 15000
  });

  return { creature, bus, driveManager, moodDeriver, actionSelector, environment, perception, renderer, actionGenerator };
}

describe('CreatureV2', () => {
  describe('tick loop order', () => {
    test('calls modules in correct order: drives → mood → perceive → generate → select → render', () => {
      const callOrder = [];
      const driveManager = makeDriveManager();
      driveManager.update = jest.fn(() => callOrder.push('drives'));
      const moodDeriver = makeMoodDeriver();
      moodDeriver.getMood = jest.fn(() => { callOrder.push('mood'); return { valence: 0, arousal: 0, label: 'neutral' }; });
      const perception = makePerception();
      perception.perceive = jest.fn(() => { callOrder.push('perceive'); return []; });
      const actionGenerator = makeActionGenerator();
      actionGenerator.generate = jest.fn(() => { callOrder.push('generate'); return []; });
      const actionSelector = makeActionSelector();
      actionSelector.select = jest.fn(() => { callOrder.push('select'); return null; });
      const renderer = makeRenderer();
      renderer.render = jest.fn(() => callOrder.push('render'));

      const { bus } = createCreature({ driveManager, moodDeriver, perception, actionGenerator, actionSelector, renderer });
      bus.emit('tick', { elapsedMs: 100 });

      expect(callOrder).toEqual(['drives', 'mood', 'perceive', 'generate', 'select', 'render']);
    });
  });

  describe('dynamic action generation', () => {
    test('passes percepts to action generator', () => {
      const percepts = [{ metadata: { objectId: 'food1', objectType: 'food', distance: 45, direction: 'east' } }];
      const perception = makePerception(percepts);
      const actionGenerator = makeActionGenerator();

      const { bus } = createCreature({ perception, actionGenerator });
      bus.emit('tick', { elapsedMs: 100 });

      expect(actionGenerator.generate).toHaveBeenCalledWith(percepts);
    });

    test('passes generated actions to selector', () => {
      const generatedActions = [
        { id: 'approach_food1', satisfiesDrive: 'hunger', cost: 0, weight: 1.2, movement: { direction: 'east', distance: 15 } },
        { id: 'explore_random', satisfiesDrive: 'curiosity', cost: 0.05, weight: 0.6, movement: { direction: 'random', distance: 15 } }
      ];
      const actionGenerator = makeActionGenerator(generatedActions);
      const actionSelector = makeActionSelector();

      const { bus } = createCreature({ actionGenerator, actionSelector });
      bus.emit('tick', { elapsedMs: 100 });

      expect(actionSelector.select).toHaveBeenCalledWith(
        expect.any(Object),
        generatedActions
      );
    });
  });

  describe('movement and fatigue', () => {
    test('movement action calls environment.moveEntity', () => {
      const action = { id: 'explore_random', satisfiesDrive: 'curiosity', cost: 0.05, weight: 0.6, movement: { direction: 'north', distance: 15 } };
      const actionSelector = makeActionSelector(action);
      const environment = makeEnvironment();

      const { bus } = createCreature({ actionSelector, environment });
      bus.emit('tick', { elapsedMs: 100 });

      expect(environment.moveEntity).toHaveBeenCalledWith('north', 15);
    });

    test('movement applies fatigue cost', () => {
      const action = { id: 'explore_random', satisfiesDrive: 'curiosity', cost: 0.05, weight: 0.6, movement: { direction: 'north', distance: 15 }, fatigueCost: 0.02 };
      const actionSelector = makeActionSelector(action);
      const driveManager = makeDriveManager({ curiosity: 0.5, hunger: 0.3, fatigue: 0.1 });

      const { bus } = createCreature({ actionSelector, driveManager });
      bus.emit('tick', { elapsedMs: 100 });

      expect(driveManager.setDrive).toHaveBeenCalledWith('fatigue', expect.closeTo(0.12));
    });

    test('rest action does not move', () => {
      const action = { id: 'rest', satisfiesDrive: 'fatigue', cost: 0.15, weight: 0.4, movement: null };
      const actionSelector = makeActionSelector(action);
      const environment = makeEnvironment();

      const { bus } = createCreature({ actionSelector, environment });
      bus.emit('tick', { elapsedMs: 100 });

      expect(environment.moveEntity).not.toHaveBeenCalled();
    });

    test('rest satisfies fatigue drive', () => {
      const action = { id: 'rest', satisfiesDrive: 'fatigue', cost: 0.15, weight: 0.4, movement: null };
      const actionSelector = makeActionSelector(action);
      const driveManager = makeDriveManager({ curiosity: 0.5, hunger: 0.3, fatigue: 0.8 });

      const { bus } = createCreature({ actionSelector, driveManager });
      bus.emit('tick', { elapsedMs: 100 });

      expect(driveManager.satisfy).toHaveBeenCalledWith('fatigue', 0.15);
    });
  });

  describe('eating food', () => {
    test('eat action removes food from environment', () => {
      const foodObj = { id: 'food1', x: 100, y: 100, type: 'food', radius: 8 };
      const action = { id: 'eat_food1', satisfiesDrive: 'hunger', cost: 0.4, weight: 1.5, movement: null, interactTarget: 'food1' };
      const actionSelector = makeActionSelector(action);
      const environment = makeEnvironment([foodObj]);

      const { bus } = createCreature({ actionSelector, environment });
      bus.emit('tick', { elapsedMs: 100 });

      expect(environment.removeObject).toHaveBeenCalledWith('food1');
    });

    test('eat action emits creature:ate event', () => {
      const foodObj = { id: 'food1', x: 100, y: 100, type: 'food', radius: 8 };
      const action = { id: 'eat_food1', satisfiesDrive: 'hunger', cost: 0.4, weight: 1.5, movement: null, interactTarget: 'food1' };
      const actionSelector = makeActionSelector(action);
      const environment = makeEnvironment([foodObj]);
      const ateEvents = [];

      const { bus } = createCreature({ actionSelector, environment });
      bus.on('creature:ate', (data) => ateEvents.push(data));
      bus.emit('tick', { elapsedMs: 100 });

      expect(ateEvents).toHaveLength(1);
      expect(ateEvents[0].objectId).toBe('food1');
    });

    test('eat action satisfies hunger drive', () => {
      const foodObj = { id: 'food1', x: 100, y: 100, type: 'food', radius: 8 };
      const action = { id: 'eat_food1', satisfiesDrive: 'hunger', cost: 0.4, weight: 1.5, movement: null, interactTarget: 'food1' };
      const actionSelector = makeActionSelector(action);
      const driveManager = makeDriveManager({ curiosity: 0.5, hunger: 0.8, fatigue: 0.1 });
      const environment = makeEnvironment([foodObj]);

      const { bus } = createCreature({ actionSelector, driveManager, environment });
      bus.emit('tick', { elapsedMs: 100 });

      expect(driveManager.satisfy).toHaveBeenCalledWith('hunger', 0.4);
    });
  });

  describe('food respawn', () => {
    test('food respawns after configured time', () => {
      const foodObj = { id: 'food1', x: 100, y: 100, type: 'food', radius: 8 };
      const action = { id: 'eat_food1', satisfiesDrive: 'hunger', cost: 0.4, weight: 1.5, movement: null, interactTarget: 'food1' };

      // First tick: eat the food
      const actionSelector = makeActionSelector(action);
      const environment = makeEnvironment([foodObj]);
      const respawnEvents = [];

      const { bus, creature } = createCreature({ actionSelector, environment, foodRespawnMs: 500 });
      bus.on('environment:respawned', (data) => respawnEvents.push(data));
      bus.emit('tick', { elapsedMs: 100 });

      expect(environment.removeObject).toHaveBeenCalledWith('food1');

      // Switch selector to return null (no more eating)
      actionSelector.select = jest.fn(() => null);

      // Eat tick already subtracted 100ms, so 400ms remain
      bus.emit('tick', { elapsedMs: 100 });
      expect(respawnEvents).toHaveLength(0); // 300ms remain

      bus.emit('tick', { elapsedMs: 100 });
      expect(respawnEvents).toHaveLength(0); // 200ms remain

      bus.emit('tick', { elapsedMs: 100 });
      expect(respawnEvents).toHaveLength(0); // 100ms remain

      bus.emit('tick', { elapsedMs: 100 }); // 0ms remain → respawn
      expect(respawnEvents).toHaveLength(1);
      expect(respawnEvents[0].objectId).toBe('food1');
      expect(environment.addObject).toHaveBeenCalledWith(expect.objectContaining({ id: 'food1', type: 'food' }));
    });
  });

  describe('events', () => {
    test('emits creature:acted on every action', () => {
      const action = { id: 'explore_random', satisfiesDrive: 'curiosity', cost: 0.05, weight: 0.6, movement: { direction: 'random', distance: 15 } };
      const actionSelector = makeActionSelector(action);
      const actedEvents = [];

      const { bus } = createCreature({ actionSelector });
      bus.on('creature:acted', (data) => actedEvents.push(data));
      bus.emit('tick', { elapsedMs: 100 });

      expect(actedEvents).toHaveLength(1);
      expect(actedEvents[0].actionId).toBe('explore_random');
    });

    test('does not emit creature:acted when no action selected', () => {
      const actionSelector = makeActionSelector(null);
      const actedEvents = [];

      const { bus } = createCreature({ actionSelector });
      bus.on('creature:acted', (data) => actedEvents.push(data));
      bus.emit('tick', { elapsedMs: 100 });

      expect(actedEvents).toHaveLength(0);
    });
  });

  describe('no percepts scenario', () => {
    test('works with empty percepts - still gets baseline actions', () => {
      const baselineActions = [
        { id: 'explore_random', satisfiesDrive: 'curiosity', cost: 0.05, weight: 0.6, movement: { direction: 'random', distance: 15 } }
      ];
      const actionGenerator = makeActionGenerator(baselineActions);
      const actionSelector = makeActionSelector(baselineActions[0]);
      const perception = makePerception([]);

      const { bus } = createCreature({ perception, actionGenerator, actionSelector });

      // Should not throw
      expect(() => bus.emit('tick', { elapsedMs: 100 })).not.toThrow();
    });
  });

  describe('renderer', () => {
    test('does not call renderer.clear()', () => {
      const renderer = makeRenderer();
      const { bus } = createCreature({ renderer });
      bus.emit('tick', { elapsedMs: 100 });
      expect(renderer.clear).not.toHaveBeenCalled();
    });

    test('calls renderer.render with position and mood', () => {
      const renderer = makeRenderer();
      const { bus } = createCreature({ renderer });
      bus.emit('tick', { elapsedMs: 100 });
      expect(renderer.render).toHaveBeenCalledWith(
        expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }),
        expect.objectContaining({ valence: expect.any(Number), arousal: expect.any(Number) })
      );
    });
  });

  describe('investigate action', () => {
    test('investigate action does not remove object from environment', () => {
      const action = { id: 'investigate_landmark1', satisfiesDrive: 'curiosity', cost: 0.3, weight: 1.2, movement: null, interactTarget: 'landmark1' };
      const actionSelector = makeActionSelector(action);
      const environment = makeEnvironment([{ id: 'landmark1', x: 350, y: 250, type: 'landmark', radius: 10 }]);

      const { bus } = createCreature({ actionSelector, environment });
      bus.emit('tick', { elapsedMs: 100 });

      expect(environment.removeObject).not.toHaveBeenCalled();
    });
  });

  describe('getState', () => {
    test('includes eatenFood in state', () => {
      const foodObj = { id: 'food1', x: 100, y: 100, type: 'food', radius: 8 };
      const action = { id: 'eat_food1', satisfiesDrive: 'hunger', cost: 0.4, weight: 1.5, movement: null, interactTarget: 'food1' };
      const actionSelector = makeActionSelector(action);
      const environment = makeEnvironment([foodObj]);

      const { bus, creature } = createCreature({ actionSelector, environment, foodRespawnMs: 15000 });
      bus.emit('tick', { elapsedMs: 100 });

      const state = creature.getState();
      expect(state.eatenFood).toHaveLength(1);
      expect(state.eatenFood[0].id).toBe('food1');
    });
  });
});
