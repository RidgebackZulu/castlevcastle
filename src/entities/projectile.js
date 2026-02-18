/**
 * Projectile with physics simulation
 */

export class Projectile {
    constructor(x, y, angle, power, isPlayer = true) {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;

        // Convert angle to radians and calculate velocity
        const radians = angle * Math.PI / 180;
        const speed = power * 15; // Scale power to velocity

        this.vx = Math.cos(radians) * speed * (isPlayer ? 1 : -1);
        this.vy = -Math.sin(radians) * speed; // Negative because Y increases downward

        this.isPlayer = isPlayer;
        this.radius = 8;
        this.active = true;
        this.hasLanded = false;

        // Trail effect
        this.trail = [];
        this.maxTrailLength = 30;

        // Physics constants
        this.gravity = 400; // pixels per second squared
        this.airResistance = 0.995;
    }

    update(dt, terrain) {
        if (!this.active) return;

        // Add current position to trail
        this.trail.push({ x: this.x, y: this.y, age: 0 });
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }

        // Age trail points
        for (const point of this.trail) {
            point.age += dt;
        }

        // Apply gravity
        this.vy += this.gravity * dt;

        // Apply air resistance
        this.vx *= this.airResistance;
        this.vy *= this.airResistance;

        // Update position
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Check ground collision
        const groundY = terrain.getHeightAt(this.x);
        if (this.y >= groundY - this.radius) {
            this.y = groundY - this.radius;
            this.active = false;
            this.hasLanded = true;
        }

        // Check out of bounds
        if (this.x < -100 || this.x > terrain.width + 100 || this.y > terrain.height + 100) {
            this.active = false;
        }
    }

    checkCastleCollision(castle) {
        if (!this.active) return false;

        if (castle.checkHit(this.x, this.y, this.radius)) {
            this.active = false;
            this.hasLanded = true;
            return true;
        }

        return false;
    }

    render(renderer) {
        // Draw trail
        for (let i = 0; i < this.trail.length; i++) {
            const point = this.trail[i];
            const alpha = (i / this.trail.length) * 0.8;
            const size = (i / this.trail.length) * this.radius * 0.8;

            const trailColor = this.isPlayer ? '#4a9eff' : '#ff4757';
            renderer.fillCircle(point.x, point.y, size, trailColor, alpha);
        }

        // Draw projectile body
        const mainColor = this.isPlayer ? '#4a9eff' : '#ff4757';
        const glowColor = this.isPlayer ? '#74b9ff' : '#ff6b81';

        // Outer glow
        renderer.fillCircle(this.x, this.y, this.radius + 4, mainColor, 0.3);

        // Main body
        renderer.fillCircle(this.x, this.y, this.radius, mainColor);

        // Inner highlight
        renderer.fillCircle(this.x - 2, this.y - 2, this.radius * 0.5, glowColor, 0.8);
    }

    getImpactPosition() {
        return { x: this.x, y: this.y };
    }
}
