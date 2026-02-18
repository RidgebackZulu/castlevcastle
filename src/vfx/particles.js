/**
 * Particle system for visual effects
 */

export class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    // Create explosion particles at position
    createExplosion(x, y, color = '#ff6b35', count = 30) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
            const speed = 50 + Math.random() * 200;

            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 3 + Math.random() * 8,
                color,
                alpha: 1,
                life: 0.5 + Math.random() * 0.5,
                maxLife: 0.5 + Math.random() * 0.5,
                gravity: 300 + Math.random() * 200,
                type: 'explosion'
            });
        }

        // Add smoke particles
        for (let i = 0; i < count / 2; i++) {
            this.particles.push({
                x: x + (Math.random() - 0.5) * 20,
                y: y + (Math.random() - 0.5) * 20,
                vx: (Math.random() - 0.5) * 50,
                vy: -50 - Math.random() * 100,
                size: 10 + Math.random() * 20,
                color: '#333',
                alpha: 0.8,
                life: 1 + Math.random() * 1,
                maxLife: 1 + Math.random() * 1,
                gravity: -50, // Floats upward
                type: 'smoke'
            });
        }
    }

    // Create debris particles for castle damage
    createDebris(x, y, color = '#555', count = 15) {
        for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI;
            const speed = 100 + Math.random() * 200;

            this.particles.push({
                x: x + (Math.random() - 0.5) * 30,
                y: y + (Math.random() - 0.5) * 30,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 4 + Math.random() * 10,
                color,
                alpha: 1,
                life: 1 + Math.random() * 1,
                maxLife: 1 + Math.random() * 1,
                gravity: 500,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 10,
                type: 'debris'
            });
        }
    }

    // Create ground impact dust
    createDust(x, y, count = 20) {
        for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.8;
            const speed = 30 + Math.random() * 80;

            this.particles.push({
                x: x + (Math.random() - 0.5) * 20,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed * 0.5,
                size: 5 + Math.random() * 15,
                color: '#8b7355',
                alpha: 0.6,
                life: 0.5 + Math.random() * 0.5,
                maxLife: 0.5 + Math.random() * 0.5,
                gravity: -20,
                type: 'dust'
            });
        }
    }

    // Create firing muzzle flash
    createMuzzleFlash(x, y, angle) {
        const radians = angle * Math.PI / 180;

        for (let i = 0; i < 15; i++) {
            const spread = (Math.random() - 0.5) * 0.5;
            const dir = radians + spread;
            const speed = 100 + Math.random() * 200;

            this.particles.push({
                x,
                y,
                vx: Math.cos(dir) * speed,
                vy: -Math.sin(dir) * speed,
                size: 4 + Math.random() * 8,
                color: '#ffaa00',
                alpha: 1,
                life: 0.1 + Math.random() * 0.2,
                maxLife: 0.1 + Math.random() * 0.2,
                gravity: 0,
                type: 'flash'
            });
        }
    }

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];

            // Update physics
            p.vy += p.gravity * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            // Update rotation for debris
            if (p.rotation !== undefined) {
                p.rotation += p.rotationSpeed * dt;
            }

            // Update life
            p.life -= dt;
            p.alpha = Math.max(0, p.life / p.maxLife);

            // Shrink over time
            if (p.type === 'smoke' || p.type === 'dust') {
                p.size *= 0.98;
            }

            // Remove dead particles
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    render(renderer) {
        for (const p of this.particles) {
            if (p.type === 'debris') {
                // Draw as rotated rectangle
                const cos = Math.cos(p.rotation);
                const sin = Math.sin(p.rotation);
                const hw = p.size / 2;
                const hh = p.size / 3;

                const points = [
                    { x: p.x + cos * -hw - sin * -hh, y: p.y + sin * -hw + cos * -hh },
                    { x: p.x + cos * hw - sin * -hh, y: p.y + sin * hw + cos * -hh },
                    { x: p.x + cos * hw - sin * hh, y: p.y + sin * hw + cos * hh },
                    { x: p.x + cos * -hw - sin * hh, y: p.y + sin * -hw + cos * hh }
                ];

                renderer.fillPolygon(points, p.color, p.alpha);
            } else {
                renderer.fillCircle(p.x, p.y, p.size, p.color, p.alpha);
            }
        }
    }

    clear() {
        this.particles = [];
    }
}

/**
 * Screen shake effect
 */
export class ScreenShake {
    constructor() {
        this.intensity = 0;
        this.duration = 0;
        this.elapsed = 0;
        this.offsetX = 0;
        this.offsetY = 0;
    }

    trigger(intensity = 10, duration = 0.3) {
        this.intensity = intensity;
        this.duration = duration;
        this.elapsed = 0;
    }

    update(dt) {
        if (this.elapsed < this.duration) {
            this.elapsed += dt;
            const progress = 1 - (this.elapsed / this.duration);
            const currentIntensity = this.intensity * progress;

            this.offsetX = (Math.random() - 0.5) * 2 * currentIntensity;
            this.offsetY = (Math.random() - 0.5) * 2 * currentIntensity;
        } else {
            this.offsetX = 0;
            this.offsetY = 0;
        }
    }

    apply(ctx) {
        ctx.translate(this.offsetX, this.offsetY);
    }
}
