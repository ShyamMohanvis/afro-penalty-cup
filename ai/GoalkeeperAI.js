// ============================================
// Afro Penalty Cup — Goalkeeper AI
// ============================================

import { getDifficulty } from './Difficulty.js';
import { randRange, randBool, weightedPick } from '../utils/random.js';
import { clamp } from '../utils/math.js';

export class GoalkeeperAI {
    constructor(gkStats, difficultyLevel = 'medium') {
        this.stats = gkStats; // { reaction, jump, reflex, positioning, overall }
        this.difficulty = getDifficulty(difficultyLevel);
        this.shotHistory = []; // Track player's shot tendencies
        this.diveDirection = null;
        this.diveProgress = 0;
        this.diveState = 'ready'; // ready, diving, done
        this._decisionMade = false;
    }

    /** Reset for a new penalty */
    reset() {
        this.diveDirection = null;
        this.diveProgress = 0;
        this.diveState = 'ready';
        this._decisionMade = false;
    }

    /**
     * Decide where to dive based on difficulty and player tendencies.
     * @param {number} ballTargetX — where the ball is actually going (-1 to 1)
     * @param {number} ballTargetY — vertical target (0 to 1)
     * @returns {string} 'left' | 'right' | 'center'
     */
    decide(ballTargetX, ballTargetY) {
        if (this._decisionMade) return this.diveDirection;

        const diff = this.difficulty;
        const guessCorrectly = randBool(diff.gkGuessAccuracy);

        if (guessCorrectly) {
            // Dive the correct way
            if (ballTargetX < -0.2) {
                this.diveDirection = 'left';
            } else if (ballTargetX > 0.2) {
                this.diveDirection = 'right';
            } else {
                this.diveDirection = 'center';
            }
        } else {
            // Analyze tendencies for Legend difficulty
            if (diff === getDifficulty('legend') && this.shotHistory.length >= 2) {
                // Check if player has a preferred side
                const leftCount = this.shotHistory.filter(s => s < -0.2).length;
                const rightCount = this.shotHistory.filter(s => s > 0.2).length;
                const centerCount = this.shotHistory.length - leftCount - rightCount;

                this.diveDirection = weightedPick([
                    { value: 'left', weight: leftCount + 1 },
                    { value: 'right', weight: rightCount + 1 },
                    { value: 'center', weight: centerCount + 1 }
                ]);
            } else {
                // Random dive
                this.diveDirection = weightedPick([
                    { value: 'left', weight: 4 },
                    { value: 'right', weight: 4 },
                    { value: 'center', weight: 2 }
                ]);
            }
        }

        this._decisionMade = true;
        return this.diveDirection;
    }

    /**
     * Record a shot for tendency tracking.
     */
    recordShot(targetX) {
        this.shotHistory.push(targetX);
        if (this.shotHistory.length > 10) {
            this.shotHistory.shift();
        }
    }

    /**
     * Update dive animation.
     * @param {number} dt — delta time
     * @returns {{ state: string, progress: number, direction: string }}
     */
    updateDive(dt) {
        if (this.diveState === 'diving') {
            const diveSpeed = this.difficulty.gkDiveSpeed *
                              (0.7 + (this.stats.reaction / 100) * 0.3);
            this.diveProgress = clamp(this.diveProgress + dt * diveSpeed * 3, 0, 1);

            if (this.diveProgress >= 1) {
                this.diveState = 'done';
            }
        }

        return {
            state: this.diveState,
            progress: this.diveProgress,
            direction: this.diveDirection
        };
    }

    /** Start the dive animation */
    startDive() {
        this.diveState = 'diving';
        this.diveProgress = 0;
    }

    /**
     * Calculate save reach based on stats and difficulty.
     * @returns {number} reach factor (0-1)
     */
    getSaveReach() {
        const statFactor = (this.stats.jump + this.stats.reflex) / 200;
        return statFactor * this.difficulty.gkReach;
    }

    /**
     * Calculate reaction quality based on stats and difficulty.
     * @returns {number} reaction quality (0-1)
     */
    getReactionQuality() {
        const statFactor = this.stats.reaction / 100;
        return statFactor * this.difficulty.gkReach;
    }

    /** Get the dive state string for rendering */
    getRenderState() {
        if (this.diveState === 'ready') return 'ready';
        if (!this.diveDirection) return 'idle';

        switch (this.diveDirection) {
            case 'left': return 'dive_left';
            case 'right': return 'dive_right';
            case 'center': return 'jump';
            default: return 'idle';
        }
    }
}
