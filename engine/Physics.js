// ============================================
// Afro Penalty Cup — Ball Physics
// ============================================

import { lerp, clamp, Vec2 } from '../utils/math.js';

/**
 * Computes a 3D ball trajectory for a penalty kick.
 * We model the ball in 3D (x, y, z) where:
 *   x = horizontal (left/right from center of goal)
 *   y = vertical (height from ground)
 *   z = depth (distance from kick point to goal line)
 *
 * The physics computes the 3D path, and the renderer projects it to 2D canvas.
 */
export class BallPhysics {
    constructor() {
        this.reset();
    }

    reset() {
        // 3D position (meters, conceptually)
        this.x = 0;       // horizontal offset from center
        this.y = 0;       // height from ground
        this.z = 0;       // depth toward goal (0 = kick spot, 1 = goal line)

        this.vx = 0;      // horizontal velocity
        this.vy = 0;      // vertical velocity
        this.vz = 0;      // depth velocity

        this.spin = 0;    // spin for curve effect
        this.rotation = 0; // visual rotation angle

        this.history = []; // Array of {x, y, z} for trail
        
        this.active = false;
        this.hasReachedGoal = false;
        this.result = null; // 'goal', 'save', 'miss', 'post'
    }

    /**
     * Start ball flight.
     * @param {number} targetX — horizontal target (-1 left to 1 right)
     * @param {number} targetY — vertical target (0 ground to 1 top)
     * @param {number} power — shot power (0-1)
     * @param {number} curve — curve amount (-1 left curve to 1 right curve)
     * @param {number} accuracy — player accuracy stat (0-100), affects deviation
     */
    shoot(targetX, targetY, power, curve, accuracy) {
        this.reset();
        this.active = true;

        // Flight time decreases with power
        const flightTime = lerp(0.9, 0.45, power);
        this._flightTime = flightTime;
        this._elapsed = 0;

        // Apply accuracy deviation — lower accuracy = more random offset
        const deviationMax = lerp(0.25, 0.02, accuracy / 100);
        const devX = (Math.random() * 2 - 1) * deviationMax;
        const devY = (Math.random() * 2 - 1) * deviationMax * 0.5;

        // Store flight parameters
        this._startX = 0;
        this._startY = 0;
        this._startZ = 0;
        this._targetX = clamp(targetX + devX, -1.2, 1.2);
        this._targetY = clamp(targetY + devY, -0.1, 1.15);
        this._curve = curve * 0.3;
        this._power = power;

        // Visual spin
        this.spin = power * 15 + Math.abs(curve) * 5;
    }

    /**
     * Update ball position along its flight path.
     * @param {number} dt — delta time in seconds
     * @returns {{ x, y, z, active, hasReachedGoal }} current state
     */
    update(dt) {
        if (!this.active) return this;

        this._elapsed += dt;
        const t = clamp(this._elapsed / this._flightTime, 0, 1);

        // Z = linear toward goal
        this.z = t;

        // X = target with curve (quadratic bezier-like path)
        const curveOffset = this._curve * Math.sin(t * Math.PI);
        this.x = lerp(this._startX, this._targetX, t) + curveOffset;

        // Y = target with arc (ball rises then falls)
        const arcHeight = this._power * 0.15;
        const arc = arcHeight * Math.sin(t * Math.PI);
        this.y = lerp(this._startY, this._targetY, t) + arc;

        // Visual rotation
        this.rotation += this.spin * dt;

        // Record history for trail (limit to last 20 frames)
        this.history.push({ x: this.x, y: this.y, z: this.z });
        if (this.history.length > 20) {
            this.history.shift();
        }

        // Check if ball reached goal line
        if (t >= 1 && !this.hasReachedGoal) {
            this.hasReachedGoal = true;
        }

        return this;
    }

    /**
     * Get the final position where ball crosses the goal line.
     * Returns {x, y} in normalized goal coordinates.
     *   x: -1 (left post) to 1 (right post)
     *   y: 0 (ground) to 1 (crossbar)
     */
    getGoalLinePosition() {
        return {
            x: this._targetX + this._curve * Math.sin(Math.PI),
            y: this._targetY
        };
    }

    /**
     * Project 3D ball position to 2D canvas coordinates.
     * @param {object} goalRect — { left, top, width, height } of goal on canvas
     * @param {object} kickPos — { x, y } of kick position on canvas
     * @returns {{ canvasX, canvasY, scale }}
     */
    projectToCanvas(goalRect, kickPos) {
        const t = this.z; // 0 = kick, 1 = goal

        // Perspective: as z increases, position converges toward goal center
        const goalCenterX = goalRect.left + goalRect.width / 2;
        const goalCenterY = goalRect.top + goalRect.height;

        // Horizontal position: lerp from kick to goal target
        const goalX = goalCenterX + this.x * (goalRect.width / 2);
        const canvasX = lerp(kickPos.x, goalX, t);

        // Vertical position: lerp from kick to goal target, accounting for height
        const goalY = goalRect.top + goalRect.height * (1 - this.y);
        const canvasY = lerp(kickPos.y, goalY, t);

        // Scale decreases with distance (perspective)
        const scale = lerp(1.0, 0.35, t);

        return { canvasX, canvasY, scale };
    }
}

/**
 * Post-kick bounce physics for when ball hits post/crossbar.
 */
export class BouncePhysics {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.active = false;
        this.scale = 0.35;
    }

    start(x, y, hitSide) {
        this.x = x;
        this.y = y;
        this.active = true;

        // Bounce direction based on what was hit
        if (hitSide === 'left') {
            this.vx = -150;
            this.vy = 50;
        } else if (hitSide === 'right') {
            this.vx = 150;
            this.vy = 50;
        } else { // crossbar
            this.vx = (Math.random() - 0.5) * 100;
            this.vy = 120;
        }
    }

    update(dt) {
        if (!this.active) return;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += 400 * dt; // gravity
        this.scale = Math.max(0.35, this.scale + dt * 0.3); // grows as it bounces toward camera
        if (this.y > 700) this.active = false; // off screen
    }
}
