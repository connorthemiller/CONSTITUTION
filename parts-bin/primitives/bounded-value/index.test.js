const BoundedValue = require('./index.js');

describe('BoundedValue', () => {

  test('initializes with value within bounds', () => {
    const val = new BoundedValue(50, 0, 100);
    expect(val.get()).toBe(50);
  });

  test('clamps initial value above max', () => {
    const val = new BoundedValue(150, 0, 100);
    expect(val.get()).toBe(100);
  });

  test('clamps initial value below min', () => {
    const val = new BoundedValue(-10, 0, 100);
    expect(val.get()).toBe(0);
  });

  test('set() clamps value to max', () => {
    const val = new BoundedValue(50, 0, 100);
    val.set(120);
    expect(val.get()).toBe(100);
  });

  test('set() clamps value to min', () => {
    const val = new BoundedValue(50, 0, 100);
    val.set(-20);
    expect(val.get()).toBe(0);
  });

  test('set() accepts value within bounds', () => {
    const val = new BoundedValue(50, 0, 100);
    val.set(75);
    expect(val.get()).toBe(75);
  });

  test('add() increases value within bounds', () => {
    const val = new BoundedValue(50, 0, 100);
    val.add(20);
    expect(val.get()).toBe(70);
  });

  test('add() decreases value with negative delta', () => {
    const val = new BoundedValue(50, 0, 100);
    val.add(-30);
    expect(val.get()).toBe(20);
  });

  test('add() clamps at max', () => {
    const val = new BoundedValue(90, 0, 100);
    val.add(20);
    expect(val.get()).toBe(100);
  });

  test('add() clamps at min', () => {
    const val = new BoundedValue(10, 0, 100);
    val.add(-20);
    expect(val.get()).toBe(0);
  });

  test('works with negative bounds', () => {
    const val = new BoundedValue(0, -50, 50);
    expect(val.get()).toBe(0);

    val.set(-30);
    expect(val.get()).toBe(-30);

    val.add(-30);
    expect(val.get()).toBe(-50); // Clamped to min
  });

  test('works with floating point values', () => {
    const val = new BoundedValue(0.5, 0.0, 1.0);
    expect(val.get()).toBe(0.5);

    val.add(0.3);
    expect(val.get()).toBeCloseTo(0.8);

    val.add(0.5);
    expect(val.get()).toBe(1.0); // Clamped to max
  });

  test('works when min equals max', () => {
    const val = new BoundedValue(50, 100, 100);
    expect(val.get()).toBe(100); // Clamped to the single valid value

    val.set(999);
    expect(val.get()).toBe(100);

    val.add(-50);
    expect(val.get()).toBe(100);
  });

  test('throws error when min > max', () => {
    expect(() => {
      new BoundedValue(50, 100, 0);
    }).toThrow('Min cannot be greater than max');
  });

  test('handles zero as min or max', () => {
    const val1 = new BoundedValue(5, 0, 10);
    expect(val1.get()).toBe(5);

    const val2 = new BoundedValue(-5, -10, 0);
    expect(val2.get()).toBe(-5);
  });

  test('sequential operations work correctly', () => {
    const val = new BoundedValue(50, 0, 100);

    val.add(20);      // 70
    expect(val.get()).toBe(70);

    val.set(30);      // 30
    expect(val.get()).toBe(30);

    val.add(-40);     // -10 → clamped to 0
    expect(val.get()).toBe(0);

    val.add(150);     // 150 → clamped to 100
    expect(val.get()).toBe(100);
  });

  test('preserves precision for small increments', () => {
    const val = new BoundedValue(0, 0, 1);

    for (let i = 0; i < 10; i++) {
      val.add(0.1);
    }

    expect(val.get()).toBeCloseTo(1.0);
  });
});
