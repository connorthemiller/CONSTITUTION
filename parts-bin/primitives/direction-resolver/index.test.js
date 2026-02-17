const { resolveDirection, oppositeDirection } = require('./index');

describe('resolveDirection', () => {
  test('east: positive X, zero Y', () => {
    expect(resolveDirection(0, 0, 10, 0)).toBe('east');
  });

  test('west: negative X, zero Y', () => {
    expect(resolveDirection(0, 0, -10, 0)).toBe('west');
  });

  test('south: zero X, positive Y (canvas down)', () => {
    expect(resolveDirection(0, 0, 0, 10)).toBe('south');
  });

  test('north: zero X, negative Y (canvas up)', () => {
    expect(resolveDirection(0, 0, 0, -10)).toBe('north');
  });

  test('northeast: positive X, negative Y', () => {
    expect(resolveDirection(0, 0, 10, -10)).toBe('northeast');
  });

  test('northwest: negative X, negative Y', () => {
    expect(resolveDirection(0, 0, -10, -10)).toBe('northwest');
  });

  test('southeast: positive X, positive Y', () => {
    expect(resolveDirection(0, 0, 10, 10)).toBe('southeast');
  });

  test('southwest: negative X, positive Y', () => {
    expect(resolveDirection(0, 0, -10, 10)).toBe('southwest');
  });

  test('same point returns none', () => {
    expect(resolveDirection(5, 5, 5, 5)).toBe('none');
  });

  test('works with non-origin from point', () => {
    expect(resolveDirection(100, 100, 110, 100)).toBe('east');
    expect(resolveDirection(100, 100, 100, 90)).toBe('north');
  });

  test('nearly axis-aligned defaults to cardinal', () => {
    // Slightly off-axis should still resolve to cardinal
    expect(resolveDirection(0, 0, 100, 1)).toBe('east');
    expect(resolveDirection(0, 0, 1, -100)).toBe('north');
  });

  test('boundary angle (exactly 22.5 degrees) resolves to southeast', () => {
    // At exactly 22.5 degrees, atan2 returns 22.5 which hits the southeast bucket
    const x = Math.cos(22.5 * Math.PI / 180);
    const y = Math.sin(22.5 * Math.PI / 180);
    expect(resolveDirection(0, 0, x, y)).toBe('southeast');
  });
});

describe('oppositeDirection', () => {
  test('north → south', () => {
    expect(oppositeDirection('north')).toBe('south');
  });

  test('south → north', () => {
    expect(oppositeDirection('south')).toBe('north');
  });

  test('east → west', () => {
    expect(oppositeDirection('east')).toBe('west');
  });

  test('west → east', () => {
    expect(oppositeDirection('west')).toBe('east');
  });

  test('northeast → southwest', () => {
    expect(oppositeDirection('northeast')).toBe('southwest');
  });

  test('southwest → northeast', () => {
    expect(oppositeDirection('southwest')).toBe('northeast');
  });

  test('northwest → southeast', () => {
    expect(oppositeDirection('northwest')).toBe('southeast');
  });

  test('southeast → northwest', () => {
    expect(oppositeDirection('southeast')).toBe('northwest');
  });

  test('none returns none', () => {
    expect(oppositeDirection('none')).toBe('none');
  });

  test('unknown direction returns none', () => {
    expect(oppositeDirection('up')).toBe('none');
  });
});
