// ============================================
// SHADOW STRIKE - Utility Functions
// ============================================

const Utils = {
    // Lerp
    lerp(a, b, t) {
        return a + (b - a) * t;
    },

    // Clamp
    clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    },

    // Random range
    random(min, max) {
        return Math.random() * (max - min) + min;
    },

    // Random int
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    // Distance between two Vector3s
    distance(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    },

    // Distance 2D (xz plane)
    distance2D(a, b) {
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        return Math.sqrt(dx * dx + dz * dz);
    },

    // Degrees to radians
    degToRad(deg) {
        return deg * Math.PI / 180;
    },

    // Radians to degrees
    radToDeg(rad) {
        return rad * 180 / Math.PI;
    },

    // Smooth damp (similar to Unity's SmoothDamp)
    smoothDamp(current, target, velocity, smoothTime, maxSpeed, dt) {
        smoothTime = Math.max(0.0001, smoothTime);
        const omega = 2.0 / smoothTime;
        const x = omega * dt;
        const exp = 1.0 / (1.0 + x + 0.48 * x * x + 0.235 * x * x * x);
        let change = current - target;
        const maxChange = maxSpeed * smoothTime;
        change = Utils.clamp(change, -maxChange, maxChange);
        const temp = (velocity + omega * change) * dt;
        velocity = (velocity - omega * temp) * exp;
        let output = target + (change + temp) * exp;
        if (target - current > 0.0 === output > target) {
            output = target;
            velocity = 0;
        }
        return { value: output, velocity: velocity };
    },

    // Easing functions
    easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    },

    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    },

    easeOutElastic(t) {
        const c4 = (2 * Math.PI) / 3;
        return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
    },

    // Create a simple color
    colorFromHSL(h, s, l) {
        return new THREE.Color().setHSL(h, s, l);
    },

    // Ray-box intersection test
    rayBoxIntersect(origin, direction, boxMin, boxMax) {
        let tmin = (boxMin.x - origin.x) / direction.x;
        let tmax = (boxMax.x - origin.x) / direction.x;
        if (tmin > tmax) [tmin, tmax] = [tmax, tmin];

        let tymin = (boxMin.y - origin.y) / direction.y;
        let tymax = (boxMax.y - origin.y) / direction.y;
        if (tymin > tymax) [tymin, tymax] = [tymax, tymin];

        if ((tmin > tymax) || (tymin > tmax)) return false;
        if (tymin > tmin) tmin = tymin;
        if (tymax < tmax) tmax = tymax;

        let tzmin = (boxMin.z - origin.z) / direction.z;
        let tzmax = (boxMax.z - origin.z) / direction.z;
        if (tzmin > tzmax) [tzmin, tzmax] = [tzmax, tzmin];

        if ((tmin > tzmax) || (tzmin > tmax)) return false;
        return true;
    },

    // Format time as mm:ss
    formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    },

    // Screen shake effect data
    createScreenShake(intensity, duration) {
        return {
            intensity,
            duration,
            elapsed: 0,
            active: true
        };
    },

    // Get shake offset
    getShakeOffset(shake, dt) {
        if (!shake.active) return { x: 0, y: 0 };
        shake.elapsed += dt;
        if (shake.elapsed >= shake.duration) {
            shake.active = false;
            return { x: 0, y: 0 };
        }
        const progress = shake.elapsed / shake.duration;
        const decay = 1 - progress;
        return {
            x: (Math.random() - 0.5) * shake.intensity * decay,
            y: (Math.random() - 0.5) * shake.intensity * decay
        };
    }
};
