/*
NAME:        MoodDeriver
PURPOSE:     Computes mood from drive state using valence/arousal mapping
INPUTS:      None at construction; takes drive state as method parameter
OUTPUTS:     Mood object with valence, arousal, and human-readable label
DEPENDENCIES: None (EventBus optional for mood:changed events)
VERSION:     1

EXAMPLE:
  const deriver = new MoodDeriver();

  const driveState = {
    curiosity: 0.8,
    comfort: 0.3,
    fatigue: 0.2
  };

  const mood = deriver.getMood(driveState);
  // { valence: 0.5, arousal: 0.7, label: 'curious' }

LIMITATIONS:
  - Fixed mapping rules (not learned or adaptive)
  - Limited set of labeled moods
  - Does not track mood history or persistence
  - Assumes standard drive names (curiosity, comfort, hunger, fatigue, social)
*/

class MoodDeriver {
  /**
   * Create a mood deriver
   * @param {EventBus} eventBus - Optional event bus for emitting mood changes
   */
  constructor(eventBus = null) {
    this.eventBus = eventBus;
    this.lastMoodLabel = null; // Track last mood to detect changes
  }

  /**
   * Compute mood from drive state
   * @param {Object} driveState - Current drive values (e.g., {curiosity: 0.7, hunger: 0.5})
   * @returns {Object} Mood with valence, arousal, and label
   */
  getMood(driveState) {
    const valence = this._computeValence(driveState);
    const arousal = this._computeArousal(driveState);
    const label = this._labelMood(valence, arousal, driveState);

    // Emit mood:changed if label changed
    if (this.eventBus && label !== this.lastMoodLabel) {
      this.eventBus.emit('mood:changed', {
        oldMood: this.lastMoodLabel,
        newMood: label,
        valence,
        arousal
      });
      this.lastMoodLabel = label;
    }

    return { valence, arousal, label };
  }

  /**
   * Compute valence (negative to positive affect)
   * @private
   */
  _computeValence(drives) {
    const {
      curiosity = 0,
      comfort = 0,
      hunger = 0,
      fatigue = 0,
      social = 0
    } = drives;

    // Positive contributors: satisfied needs (low values are good)
    // Negative contributors: unsatisfied needs (high values are bad)

    let valence = 0;

    // Being comfortable is good
    valence += (1 - comfort) * 0.3;

    // Being well-fed is good (low hunger)
    valence += (1 - hunger) * 0.3;

    // Being rested is good (low fatigue)
    valence += (1 - fatigue) * 0.2;

    // Social needs met is good
    valence += (1 - social) * 0.2;

    // Curiosity being satisfied is neutral to slightly positive
    valence += (1 - Math.abs(curiosity - 0.5)) * 0.1;

    // Normalize to -1 to 1 range and clamp
    const normalized = (valence - 0.5) * 2;
    return Math.max(-1, Math.min(1, normalized));
  }

  /**
   * Compute arousal (low to high activation)
   * @private
   */
  _computeArousal(drives) {
    const {
      curiosity = 0,
      hunger = 0,
      fatigue = 0,
      comfort = 0
    } = drives;

    let arousal = 0;

    // High curiosity increases arousal
    arousal += curiosity * 0.5;

    // High hunger increases arousal (urgency)
    arousal += hunger * 0.4;

    // Discomfort increases arousal
    arousal += comfort * 0.3;

    // Fatigue decreases arousal strongly
    arousal -= fatigue * 0.6;

    // Clamp to 0-1 range
    return Math.max(0, Math.min(1, arousal));
  }

  /**
   * Label mood based on valence/arousal and dominant drives
   * @private
   */
  _labelMood(valence, arousal, drives) {
    // Find dominant drive (highest value)
    const driveEntries = Object.entries(drives);
    const [dominantDrive, dominantValue] = driveEntries.reduce(
      (max, entry) => entry[1] > max[1] ? entry : max,
      ['none', 0]
    );

    // Quadrant-based labeling with drive influence
    if (arousal > 0.6) {
      // High arousal
      if (valence > 0.2) {
        // High arousal, positive valence
        if (dominantDrive === 'curiosity' && dominantValue > 0.7) {
          return 'curious';
        }
        return 'excited';
      } else if (valence < -0.2) {
        // High arousal, negative valence
        if (dominantDrive === 'hunger' && dominantValue > 0.7) {
          return 'hungry';
        }
        if (dominantDrive === 'comfort' && dominantValue > 0.7) {
          return 'anxious';
        }
        return 'agitated';
      } else {
        // High arousal, neutral valence
        return 'alert';
      }
    } else if (arousal > 0.3) {
      // Medium arousal
      if (valence > 0.2) {
        return 'content';
      } else if (valence < -0.2) {
        if (dominantDrive === 'social' && dominantValue > 0.6) {
          return 'lonely';
        }
        return 'uncomfortable';
      } else {
        return 'neutral';
      }
    } else {
      // Low arousal
      if (valence > 0.2) {
        return 'relaxed';
      } else if (valence < -0.2) {
        if (dominantValue < 0.3) {
          return 'bored';
        }
        return 'tired';
      } else {
        if (dominantDrive === 'fatigue' && dominantValue > 0.7) {
          return 'sleepy';
        }
        return 'calm';
      }
    }
  }
}

// Export for both Node.js and browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MoodDeriver;
}
