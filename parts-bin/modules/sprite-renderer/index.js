/*
NAME:        SpriteRenderer
PURPOSE:     Renders sprite with mood-modulated animation
INPUTS:      eventBus (EventBus), canvasContext, config (spriteSize, color, animationSpeed)
OUTPUTS:     Rendered sprite on canvas
DEPENDENCIES: EventBus, MoodDeriver (for mood state)
VERSION:     1

EXAMPLE:
  const renderer = new SpriteRenderer(bus, ctx, {
    spriteSize: 20,
    color: '#4ecdc4',
    animationSpeed: 1.0
  });

  renderer.render({ x: 200, y: 150 }, { valence: 0.5, arousal: 0.7 });

LIMITATIONS:
  - Simple shape sprite (no sprite sheets)
  - Limited animation variety
  - No rotation/facing
  - Single sprite only
*/

class SpriteRenderer {
  /**
   * Create a sprite renderer
   * @param {EventBus} eventBus - Event bus for emitting render events
   * @param {CanvasRenderingContext2D} canvasContext - Canvas 2D context
   * @param {Object} config - Configuration options
   * @param {number} config.spriteSize - Size of sprite in pixels (default 20)
   * @param {string} config.color - Sprite color (default '#4ecdc4')
   * @param {number} config.animationSpeed - Base animation speed multiplier (default 1.0)
   */
  constructor(eventBus, canvasContext, config = {}) {
    this.eventBus = eventBus;
    this.ctx = canvasContext;
    this.spriteSize = config.spriteSize ?? 20;
    this.color = config.color ?? '#4ecdc4';
    this.animationSpeed = config.animationSpeed ?? 1.0;

    // Animation state
    this.frame = 0;
    this.bounceOffset = 0;
    this.jitterOffset = { x: 0, y: 0 };
  }

  /**
   * Render the sprite at a position with mood-modulated animation
   * @param {Object} position - { x, y } position to render at
   * @param {Object} mood - { valence, arousal } mood state
   */
  render(position, mood) {
    const valence = mood.valence ?? 0;
    const arousal = mood.arousal ?? 0;

    // Calculate animation parameters from mood
    // Speed: 0.5x to 2.0x based on arousal
    const speedMult = 0.5 + (arousal * 1.5);

    // Bounce: positive valence creates bouncy motion (0-5px)
    const bounceAmount = valence > 0 ? (2 + valence * 3) : 0;

    // Jitter: high arousal + negative valence creates jittery motion (0-2px)
    const jitterAmount = (arousal > 0.6 && valence < 0) ? 2 : 0;

    // Update frame counter
    this.frame += this.animationSpeed * speedMult;

    // Calculate bounce offset (sine wave)
    this.bounceOffset = bounceAmount > 0
      ? Math.sin(this.frame * 0.1) * bounceAmount
      : 0;

    // Calculate jitter offset (random)
    if (jitterAmount > 0) {
      this.jitterOffset = {
        x: (Math.random() * 2 - 1) * jitterAmount,
        y: (Math.random() * 2 - 1) * jitterAmount
      };
    } else {
      this.jitterOffset = { x: 0, y: 0 };
    }

    // Calculate final position with offsets
    const finalX = position.x + this.jitterOffset.x;
    const finalY = position.y + this.bounceOffset + this.jitterOffset.y;

    // Draw sprite (simple circle)
    this.ctx.fillStyle = this.color;
    this.ctx.beginPath();
    this.ctx.arc(finalX, finalY, this.spriteSize / 2, 0, Math.PI * 2);
    this.ctx.fill();

    // Emit render event
    this.eventBus.emit('sprite:rendered', {
      position: { x: finalX, y: finalY },
      mood,
      frame: this.frame,
      bounceOffset: this.bounceOffset,
      jitterOffset: this.jitterOffset
    });
  }

  /**
   * Clear the canvas
   */
  clear() {
    if (this.ctx && this.ctx.canvas) {
      this.ctx.clearRect(0, 0, this.ctx.canvas.width, this.ctx.canvas.height);
    }
  }

  /**
   * Reset animation state
   */
  resetAnimation() {
    this.frame = 0;
    this.bounceOffset = 0;
    this.jitterOffset = { x: 0, y: 0 };
  }

  /**
   * Set sprite color
   * @param {string} color - New color (CSS color string)
   */
  setColor(color) {
    this.color = color;
  }

  /**
   * Set sprite size
   * @param {number} size - New size in pixels
   */
  setSize(size) {
    if (size <= 0) {
      throw new Error('Sprite size must be > 0');
    }
    this.spriteSize = size;
  }

  /**
   * Set animation speed multiplier
   * @param {number} speed - New speed multiplier
   */
  setAnimationSpeed(speed) {
    if (speed < 0) {
      throw new Error('Animation speed must be >= 0');
    }
    this.animationSpeed = speed;
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SpriteRenderer;
}
