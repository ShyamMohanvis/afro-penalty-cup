// ============================================
// Afro Penalty Cup — Math Utilities
// ============================================

/** Clamp value between min and max */
export function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

/** Linear interpolation */
export function lerp(a, b, t) {
    return a + (b - a) * t;
}

/** Inverse lerp — returns t for a given value between a and b */
export function inverseLerp(a, b, val) {
    if (a === b) return 0;
    return clamp((val - a) / (b - a), 0, 1);
}

/** Remap value from one range to another */
export function remap(val, inMin, inMax, outMin, outMax) {
    const t = inverseLerp(inMin, inMax, val);
    return lerp(outMin, outMax, t);
}

/** Distance between two points */
export function dist(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
}

/** Angle between two points in radians */
export function angle(x1, y1, x2, y2) {
    return Math.atan2(y2 - y1, x2 - x1);
}

/** Degrees to radians */
export function degToRad(deg) {
    return deg * (Math.PI / 180);
}

/** Radians to degrees */
export function radToDeg(rad) {
    return rad * (180 / Math.PI);
}

/** Normalize an angle to [0, 2π] */
export function normalizeAngle(rad) {
    while (rad < 0) rad += Math.PI * 2;
    while (rad >= Math.PI * 2) rad -= Math.PI * 2;
    return rad;
}

// ---- Easing Functions ----

export const Ease = {
    linear: t => t,

    inQuad: t => t * t,
    outQuad: t => t * (2 - t),
    inOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,

    inCubic: t => t * t * t,
    outCubic: t => (--t) * t * t + 1,
    inOutCubic: t => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,

    inQuart: t => t * t * t * t,
    outQuart: t => 1 - (--t) * t * t * t,

    inExpo: t => t === 0 ? 0 : Math.pow(2, 10 * (t - 1)),
    outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),

    inBack: t => t * t * (2.70158 * t - 1.70158),
    outBack: t => { t--; return t * t * (2.70158 * t + 1.70158) + 1; },

    outBounce: t => {
        if (t < 1 / 2.75) return 7.5625 * t * t;
        if (t < 2 / 2.75) { t -= 1.5 / 2.75; return 7.5625 * t * t + 0.75; }
        if (t < 2.5 / 2.75) { t -= 2.25 / 2.75; return 7.5625 * t * t + 0.9375; }
        t -= 2.625 / 2.75;
        return 7.5625 * t * t + 0.984375;
    },

    outElastic: t => {
        if (t === 0 || t === 1) return t;
        return Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1;
    }
};

// ---- Simple Vector2D ----

export class Vec2 {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    copy() { return new Vec2(this.x, this.y); }
    set(x, y) { this.x = x; this.y = y; return this; }

    add(v) { return new Vec2(this.x + v.x, this.y + v.y); }
    sub(v) { return new Vec2(this.x - v.x, this.y - v.y); }
    scale(s) { return new Vec2(this.x * s, this.y * s); }

    length() { return Math.sqrt(this.x * this.x + this.y * this.y); }
    normalize() {
        const len = this.length();
        return len > 0 ? this.scale(1 / len) : new Vec2(0, 0);
    }

    dot(v) { return this.x * v.x + this.y * v.y; }
    angleTo(v) { return Math.atan2(v.y - this.y, v.x - this.x); }
    distTo(v) { return this.sub(v).length(); }

    lerpTo(v, t) {
        return new Vec2(lerp(this.x, v.x, t), lerp(this.y, v.y, t));
    }

    rotate(rad) {
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        return new Vec2(this.x * cos - this.y * sin, this.x * sin + this.y * cos);
    }
}
