// ============================================
// Afro Penalty Cup — Random Utilities
// ============================================

/** Random float between min (inclusive) and max (exclusive) */
export function randRange(min, max) {
    return min + Math.random() * (max - min);
}

/** Random integer between min and max (both inclusive) */
export function randInt(min, max) {
    return Math.floor(min + Math.random() * (max - min + 1));
}

/** Random boolean with given probability (0-1) */
export function randBool(probability = 0.5) {
    return Math.random() < probability;
}

/** Pick random element from array */
export function randPick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

/** Weighted random pick — items is [{value, weight}, ...] */
export function weightedPick(items) {
    const total = items.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * total;
    for (const item of items) {
        r -= item.weight;
        if (r <= 0) return item.value;
    }
    return items[items.length - 1].value;
}

/** Shuffle array in-place (Fisher-Yates) */
export function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

/** Gaussian random (Box-Muller) — mean=0, stdev=1 */
export function randGaussian() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/** Gaussian random with custom mean and standard deviation */
export function randNormal(mean = 0, stdev = 1) {
    return mean + randGaussian() * stdev;
}

/** Random color with HSL */
export function randColor(hueMin = 0, hueMax = 360, sat = 70, light = 50) {
    const h = randRange(hueMin, hueMax);
    return `hsl(${h}, ${sat}%, ${light}%)`;
}
