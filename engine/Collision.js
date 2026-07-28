// ============================================
// Afro Penalty Cup — Collision Detection
// ============================================

import { clamp } from '../utils/math.js';

/**
 * Goal zone definitions in normalized coordinates.
 * x: -1 (left post) to 1 (right post)
 * y: 0 (ground) to 1 (crossbar)
 */
const GOAL = {
    POST_WIDTH: 0.08,      // post thickness in normalized coords
    CROSSBAR_HEIGHT: 0.08, // crossbar thickness
};

/**
 * Check what the ball hit when it crosses the goal line.
 * @param {number} x — normalized horizontal position (-1 to 1)
 * @param {number} y — normalized vertical position (0 to 1)
 * @returns {{ result: string, hitSide?: string }}
 *   result: 'goal' | 'post' | 'miss'
 *   hitSide: 'left' | 'right' | 'crossbar' (only when result is 'post')
 */
export function checkGoalCollision(x, y) {
    // Miss — wide left
    if (x < -1) return { result: 'miss', side: 'wide_left' };
    // Miss — wide right
    if (x > 1) return { result: 'miss', side: 'wide_right' };
    // Miss — over the bar
    if (y > 1) return { result: 'miss', side: 'over' };
    // Miss — somehow under (shouldn't happen with proper kick)
    if (y < -0.05) return { result: 'miss', side: 'ground' };

    // Left post
    if (x >= -1 && x <= -1 + GOAL.POST_WIDTH) {
        return { result: 'post', hitSide: 'left' };
    }
    // Right post
    if (x >= 1 - GOAL.POST_WIDTH && x <= 1) {
        return { result: 'post', hitSide: 'right' };
    }
    // Crossbar
    if (y >= 1 - GOAL.CROSSBAR_HEIGHT && y <= 1) {
        // Could still be a goal (just under the bar) — 50/50
        if (Math.random() > 0.5) {
            return { result: 'goal' };
        }
        return { result: 'post', hitSide: 'crossbar' };
    }

    // Inside the goal frame
    return { result: 'goal' };
}

/**
 * Check if the goalkeeper saves the ball.
 * @param {number} ballX — normalized ball x (-1 to 1)
 * @param {number} ballY — normalized ball y (0 to 1)
 * @param {string} diveDirection — 'left' | 'right' | 'center'
 * @param {number} diveReach — how far the keeper reaches (0-1, based on stats)
 * @param {number} reactionQuality — timing quality (0-1, based on reaction stat + difficulty)
 * @returns {boolean} true if saved
 */
export function checkSave(ballX, ballY, diveDirection, diveReach, reactionQuality) {
    // Keeper horizontal position based on dive
    let keeperX = 0;
    let reachWidth = 0.35 * diveReach; // base reach width
    let reachHeight = 0.6 + diveReach * 0.3; // vertical reach

    if (diveDirection === 'left') {
        keeperX = -0.5 * diveReach;
        reachWidth = 0.45 * diveReach;
    } else if (diveDirection === 'right') {
        keeperX = 0.5 * diveReach;
        reachWidth = 0.45 * diveReach;
    } else {
        // Center — smaller horizontal reach, better vertical
        reachWidth = 0.25 * diveReach;
        reachHeight = 0.85;
    }

    // Scale reach by reaction quality
    reachWidth *= (0.5 + reactionQuality * 0.5);
    reachHeight *= (0.5 + reactionQuality * 0.5);

    // Check if ball is within keeper's reach
    const dx = Math.abs(ballX - keeperX);
    const withinX = dx <= reachWidth;

    // Vertical check — keeper can reach higher in center
    const withinY = ballY <= reachHeight;

    // High shots in corners are hardest to save
    if (ballY > 0.7 && Math.abs(ballX) > 0.6) {
        // Reduce save probability for top-corner shots
        return withinX && withinY && Math.random() < reactionQuality * 0.6;
    }

    return withinX && withinY;
}

/**
 * Determine goalkeeper dive zone (for rendering).
 * Returns the zone the ball is heading toward.
 * @param {number} x — normalized x
 * @param {number} y — normalized y
 * @returns {{ zone: string, description: string }}
 */
export function getTargetZone(x, y) {
    const col = x < -0.33 ? 'left' : x > 0.33 ? 'right' : 'center';
    const row = y < 0.4 ? 'low' : y > 0.7 ? 'high' : 'mid';
    return {
        zone: `${row}_${col}`,
        description: `${row} ${col}`
    };
}
