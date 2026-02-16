const MoodDeriver = require('./index.js');
const EventBus = require('../../primitives/event-bus/index.js');

describe('MoodDeriver', () => {
  let deriver;

  beforeEach(() => {
    deriver = new MoodDeriver();
  });

  test('computes mood from drive state', () => {
    const mood = deriver.getMood({
      curiosity: 0.5,
      comfort: 0.5,
      hunger: 0.5,
      fatigue: 0.5,
      social: 0.5
    });

    expect(mood).toHaveProperty('valence');
    expect(mood).toHaveProperty('arousal');
    expect(mood).toHaveProperty('label');
  });

  test('valence is within -1 to 1 range', () => {
    const mood1 = deriver.getMood({
      comfort: 0.0,
      hunger: 0.0,
      fatigue: 0.0
    });
    expect(mood1.valence).toBeGreaterThanOrEqual(-1);
    expect(mood1.valence).toBeLessThanOrEqual(1);

    const mood2 = deriver.getMood({
      comfort: 1.0,
      hunger: 1.0,
      fatigue: 1.0
    });
    expect(mood2.valence).toBeGreaterThanOrEqual(-1);
    expect(mood2.valence).toBeLessThanOrEqual(1);
  });

  test('arousal is within 0 to 1 range', () => {
    const mood1 = deriver.getMood({
      curiosity: 1.0,
      hunger: 1.0,
      fatigue: 0.0
    });
    expect(mood1.arousal).toBeGreaterThanOrEqual(0);
    expect(mood1.arousal).toBeLessThanOrEqual(1);

    const mood2 = deriver.getMood({
      curiosity: 0.0,
      fatigue: 1.0
    });
    expect(mood2.arousal).toBeGreaterThanOrEqual(0);
    expect(mood2.arousal).toBeLessThanOrEqual(1);
  });

  test('high curiosity produces "curious" or "excited" mood', () => {
    const mood = deriver.getMood({
      curiosity: 0.9,
      comfort: 0.1,
      hunger: 0.1,
      fatigue: 0.05
    });

    expect(['curious', 'excited', 'alert', 'content']).toContain(mood.label);
    expect(mood.arousal).toBeGreaterThan(0.3); // Should have decent arousal
  });

  test('high hunger produces "hungry" or aroused mood', () => {
    const mood = deriver.getMood({
      hunger: 0.9,
      comfort: 0.1,
      curiosity: 0.2,
      fatigue: 0.1
    });

    expect(['hungry', 'agitated', 'alert', 'content']).toContain(mood.label);
    expect(mood.arousal).toBeGreaterThan(0.25); // Hunger creates urgency
  });

  test('high fatigue produces low arousal mood', () => {
    const mood = deriver.getMood({
      fatigue: 0.9,
      curiosity: 0.2,
      comfort: 0.3,
      hunger: 0.3
    });

    expect(mood.arousal).toBeLessThan(0.4); // Fatigue lowers arousal
    expect(['sleepy', 'tired', 'calm', 'relaxed']).toContain(mood.label);
  });

  test('balanced drives produce calm/neutral/content mood', () => {
    const mood = deriver.getMood({
      curiosity: 0.3,
      comfort: 0.3,
      hunger: 0.3,
      fatigue: 0.3,
      social: 0.3
    });

    expect(['calm', 'neutral', 'content', 'relaxed']).toContain(mood.label);
  });

  test('high discomfort produces lower valence mood', () => {
    const mood = deriver.getMood({
      comfort: 0.9,
      curiosity: 0.1,
      hunger: 0.4,
      fatigue: 0.2
    });

    expect(mood.valence).toBeLessThan(0.4); // Should be relatively low
    expect(['anxious', 'agitated', 'uncomfortable', 'alert', 'content']).toContain(mood.label);
  });

  test('high social need produces lower valence mood', () => {
    const mood = deriver.getMood({
      social: 0.8,
      curiosity: 0.2,
      comfort: 0.4,
      hunger: 0.3,
      fatigue: 0.4
    });

    expect(mood.valence).toBeLessThan(0.3); // Unmet social need reduces valence
    expect(['lonely', 'uncomfortable', 'neutral', 'calm', 'relaxed']).toContain(mood.label);
  });

  test('low all drives produces "relaxed" or "content" mood', () => {
    const mood = deriver.getMood({
      curiosity: 0.1,
      comfort: 0.1,
      hunger: 0.1,
      fatigue: 0.1,
      social: 0.1
    });

    expect(['relaxed', 'content', 'calm']).toContain(mood.label);
  });

  test('emits mood:changed event when label changes', () => {
    const bus = new EventBus();
    const deriver = new MoodDeriver(bus);
    const callback = jest.fn();

    bus.on('mood:changed', callback);

    // First mood
    deriver.getMood({ curiosity: 0.2, fatigue: 0.8 });

    // Change to different mood
    deriver.getMood({ curiosity: 0.9, fatigue: 0.1 });

    expect(callback).toHaveBeenCalled();
  });

  test('does not emit mood:changed if label stays same', () => {
    const bus = new EventBus();
    const deriver = new MoodDeriver(bus);
    const callback = jest.fn();

    bus.on('mood:changed', callback);

    // Same type of mood
    deriver.getMood({ curiosity: 0.8, fatigue: 0.1 });
    deriver.getMood({ curiosity: 0.85, fatigue: 0.1 });

    // Should only emit once (for first mood)
    expect(callback).toHaveBeenCalledTimes(1);
  });

  test('handles missing drives gracefully', () => {
    const mood = deriver.getMood({
      curiosity: 0.5
      // Other drives missing
    });

    expect(mood).toHaveProperty('valence');
    expect(mood).toHaveProperty('arousal');
    expect(mood).toHaveProperty('label');
  });

  test('handles empty drive state', () => {
    const mood = deriver.getMood({});

    expect(mood).toHaveProperty('valence');
    expect(mood).toHaveProperty('arousal');
    expect(mood).toHaveProperty('label');
  });

  test('arousal increases with curiosity', () => {
    const mood1 = deriver.getMood({
      curiosity: 0.2,
      fatigue: 0.3
    });

    const mood2 = deriver.getMood({
      curiosity: 0.9,
      fatigue: 0.3
    });

    expect(mood2.arousal).toBeGreaterThan(mood1.arousal);
  });

  test('arousal decreases with fatigue', () => {
    const mood1 = deriver.getMood({
      curiosity: 0.5,
      fatigue: 0.1
    });

    const mood2 = deriver.getMood({
      curiosity: 0.5,
      fatigue: 0.9
    });

    expect(mood2.arousal).toBeLessThan(mood1.arousal);
  });

  test('valence decreases with high unmet needs', () => {
    const mood1 = deriver.getMood({
      hunger: 0.1,
      comfort: 0.1,
      fatigue: 0.1
    });

    const mood2 = deriver.getMood({
      hunger: 0.9,
      comfort: 0.9,
      fatigue: 0.9
    });

    expect(mood2.valence).toBeLessThan(mood1.valence);
  });

  test('real-world scenario: well-rested curious creature', () => {
    const mood = deriver.getMood({
      curiosity: 0.8,
      hunger: 0.2,
      comfort: 0.1,
      fatigue: 0.1,
      social: 0.3
    });

    expect(mood.arousal).toBeGreaterThan(0.3); // Decent arousal from curiosity
    expect(mood.valence).toBeGreaterThan(0); // Positive valence
    expect(['curious', 'excited', 'content', 'alert']).toContain(mood.label);
  });

  test('real-world scenario: tired and uncomfortable creature', () => {
    const mood = deriver.getMood({
      fatigue: 0.9,
      comfort: 0.8,
      hunger: 0.7,
      curiosity: 0.2
    });

    expect(mood.arousal).toBeLessThan(0.4); // Low arousal due to fatigue
    expect(mood.valence).toBeLessThan(0); // Negative valence
    expect(['tired', 'sleepy', 'uncomfortable']).toContain(mood.label);
  });
});
