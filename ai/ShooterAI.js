// ============================================
// Afro Penalty Cup — AI Shooter
// ============================================

import { getDifficulty } from './Difficulty.js';
import { randRange, randNormal, randBool } from '../utils/random.js';
import { clamp } from '../utils/math.js';

export class ShooterAI {
    constructor(playerStats, difficultyLevel = 'medium') {
        this.stats = playerStats; // { speed, power, accuracy, curve, overall }
        this.difficulty = getDifficulty(difficultyLevel);
    }

    /**
     * Generate an AI shot.
     * Returns shot parameters that would be used by physics.
     * @returns {{ targetX, targetY, power, curve }}
     */
    generateShot() {
        const diff = this.difficulty;
        const acc = this.stats.accuracy / 100;

        // Choose target zone — AI tends to aim for corners on higher difficulty
        let targetX, targetY;

        if (randBool(diff.aiShotAccuracy)) {
            // "Good" shot — aimed at a scoring zone
            const zones = [
                { x: -0.7, y: 0.1, weight: 3 },  // bottom left
                { x: 0.7, y: 0.1, weight: 3 },   // bottom right
                { x: -0.8, y: 0.8, weight: 2 },   // top left
                { x: 0.8, y: 0.8, weight: 2 },    // top right
                { x: 0, y: 0.2, weight: 1 },      // center low
                { x: -0.5, y: 0.5, weight: 2 },   // mid left
                { x: 0.5, y: 0.5, weight: 2 },    // mid right
            ];

            // Pick a zone
            const totalWeight = zones.reduce((s, z) => s + z.weight, 0);
            let r = Math.random() * totalWeight;
            let zone = zones[0];
            for (const z of zones) {
                r -= z.weight;
                if (r <= 0) { zone = z; break; }
            }

            // Add some variance based on accuracy
            const variance = diff.aiShotVariance * (1 - acc * 0.5);
            targetX = zone.x + randNormal(0, variance);
            targetY = zone.y + randNormal(0, variance * 0.5);
        } else {
            // "Poor" shot — more random, could miss
            targetX = randRange(-1.3, 1.3);
            targetY = randRange(-0.1, 1.2);
        }

        // Clamp to reasonable range
        targetX = clamp(targetX, -1.1, 1.1);
        targetY = clamp(targetY, 0, 1.1);

        // Power
        const power = clamp(
            diff.aiShotPower + randNormal(0, 0.1),
            0.4, 1.0
        );

        // Curve
        const curveAbility = this.stats.curve / 100;
        const curve = randBool(0.3) ? randRange(-curveAbility, curveAbility) * 0.5 : 0;

        return { targetX, targetY, power, curve };
    }

    /**
     * Get the delay before the AI shoots (simulating run-up time).
     * @returns {number} delay in seconds
     */
    getRunUpDelay() {
        return randRange(1.5, 2.5);
    }
}
