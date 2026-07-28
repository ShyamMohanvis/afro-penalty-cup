// ============================================
// Afro Penalty Cup — Difficulty Presets
// ============================================

export const DIFFICULTIES = {
    easy: {
        name: 'Easy',
        icon: '🟢',
        gkReactionTime: 0.6,      // seconds before GK starts diving
        gkGuessAccuracy: 0.3,     // probability of guessing correctly
        gkDiveSpeed: 0.5,         // dive animation speed multiplier
        gkReach: 0.6,             // reach factor
        aiShotAccuracy: 0.6,      // AI shooter accuracy multiplier
        aiShotPower: 0.65,        // AI average shot power
        aiShotVariance: 0.25,     // how much AI shot varies
        playerTimingWindow: 0.6,  // wider = easier timing
        description: 'Goalkeeper reacts slowly and often dives the wrong way.'
    },
    medium: {
        name: 'Medium',
        icon: '🟡',
        gkReactionTime: 0.35,
        gkGuessAccuracy: 0.5,
        gkDiveSpeed: 0.75,
        gkReach: 0.75,
        aiShotAccuracy: 0.75,
        aiShotPower: 0.75,
        aiShotVariance: 0.18,
        playerTimingWindow: 0.45,
        description: 'Balanced challenge with fair goalkeeper reactions.'
    },
    hard: {
        name: 'Hard',
        icon: '🔴',
        gkReactionTime: 0.2,
        gkGuessAccuracy: 0.65,
        gkDiveSpeed: 0.9,
        gkReach: 0.85,
        aiShotAccuracy: 0.85,
        aiShotPower: 0.82,
        aiShotVariance: 0.12,
        playerTimingWindow: 0.35,
        description: 'Fast reactions and good guessing. Aim for the corners!'
    },
    legend: {
        name: 'Legend',
        icon: '💀',
        gkReactionTime: 0.1,
        gkGuessAccuracy: 0.8,
        gkDiveSpeed: 1.0,
        gkReach: 0.95,
        aiShotAccuracy: 0.92,
        aiShotPower: 0.88,
        aiShotVariance: 0.08,
        playerTimingWindow: 0.25,
        description: 'Near-perfect keeper. Only the best shots will beat him.'
    }
};

export function getDifficulty(level) {
    return DIFFICULTIES[level] || DIFFICULTIES.medium;
}

export const DIFFICULTY_KEYS = Object.keys(DIFFICULTIES);
