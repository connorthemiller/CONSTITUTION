/*
NAME:        DirectionResolver
PURPOSE:     Given two points, returns the nearest cardinal/intercardinal direction string
INPUTS:      fromX, fromY, toX, toY (numbers)
OUTPUTS:     Direction string ('north', 'south', 'east', 'west', 'northeast', etc.)
DEPENDENCIES: None
VERSION:     1

EXAMPLE:
  const { resolveDirection, oppositeDirection } = require('./index');
  resolveDirection(0, 0, 10, 0);   // 'east'
  resolveDirection(0, 0, 0, -10);  // 'north'
  oppositeDirection('north');       // 'south'

LIMITATIONS:
  - 8 directions only (no finer granularity)
  - Returns 'none' for same-point input
*/

const OPPOSITES = {
  north: 'south',
  south: 'north',
  east: 'west',
  west: 'east',
  northeast: 'southwest',
  southwest: 'northeast',
  northwest: 'southeast',
  southeast: 'northwest'
};

/**
 * Given two points, returns the nearest cardinal/intercardinal direction from (fromX, fromY) to (toX, toY)
 * @param {number} fromX
 * @param {number} fromY
 * @param {number} toX
 * @param {number} toY
 * @returns {string} Direction string or 'none' if points are identical
 */
function resolveDirection(fromX, fromY, toX, toY) {
  const dx = toX - fromX;
  const dy = toY - fromY;

  if (dx === 0 && dy === 0) {
    return 'none';
  }

  // atan2(dy, dx): 0=east, 90=south, 180=west, -90=north (canvas coords: y increases downward)
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  if (angle >= -22.5 && angle < 22.5) return 'east';
  if (angle >= 22.5 && angle < 67.5) return 'southeast';
  if (angle >= 67.5 && angle < 112.5) return 'south';
  if (angle >= 112.5 && angle < 157.5) return 'southwest';
  if (angle >= 157.5 || angle < -157.5) return 'west';
  if (angle >= -157.5 && angle < -112.5) return 'northwest';
  if (angle >= -112.5 && angle < -67.5) return 'north';
  if (angle >= -67.5 && angle < -22.5) return 'northeast';

  return 'none';
}

/**
 * Returns the opposite of a given direction
 * @param {string} direction
 * @returns {string} Opposite direction, or 'none' if input is 'none' or unknown
 */
function oppositeDirection(direction) {
  return OPPOSITES[direction] || 'none';
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { resolveDirection, oppositeDirection };
}
