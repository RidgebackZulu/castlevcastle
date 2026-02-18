/**
 * AI Player with multiple strategies
 */

export class AIPlayer {
    constructor(difficulty = 'medium') {
        this.difficulty = difficulty;
        this.lastShot = null;
        this.shotHistory = [];

        // Strategy parameters based on difficulty
        this.config = this.getConfig(difficulty);
    }

    getConfig(difficulty) {
        const configs = {
            easy: {
                angleError: 15,      // Random error in degrees
                powerError: 20,      // Random error in power %
                adjustmentRate: 0.3, // How much to learn from misses
                thinkTime: 1500,     // ms before firing
                strategy: 'random'
            },
            medium: {
                angleError: 8,
                powerError: 12,
                adjustmentRate: 0.5,
                thinkTime: 1000,
                strategy: 'adjusting'
            },
            hard: {
                angleError: 3,
                powerError: 5,
                adjustmentRate: 0.8,
                thinkTime: 500,
                strategy: 'precision'
            }
        };

        return configs[difficulty] || configs.medium;
    }

    calculateShot(aiCastle, playerCastle, terrain) {
        const startX = aiCastle.x - 40;
        const startY = aiCastle.groundY - 100;
        const targetX = playerCastle.x;
        const targetY = playerCastle.groundY - 50;

        // Calculate ideal trajectory
        const dx = startX - targetX; // AI shoots left
        const dy = targetY - startY;
        const distance = Math.abs(dx);

        // Physics-based angle/power calculation
        // Using projectile motion equations
        const g = 400; // gravity
        const targetAngle = this.calculateOptimalAngle(distance, dy, g);
        const targetPower = this.calculateRequiredPower(distance, targetAngle, g);

        let angle = targetAngle;
        let power = targetPower;

        // Apply strategy modifications
        switch (this.config.strategy) {
            case 'random':
                // Pure random within reasonable bounds
                angle = 30 + Math.random() * 30;
                power = 40 + Math.random() * 40;
                break;

            case 'adjusting':
                // Learn from previous shots
                if (this.lastShot && this.shotHistory.length > 0) {
                    const adjustment = this.calculateAdjustment();
                    angle += adjustment.angle;
                    power += adjustment.power;
                }
                // Add some error
                angle += (Math.random() - 0.5) * this.config.angleError;
                power += (Math.random() - 0.5) * this.config.powerError;
                break;

            case 'precision':
                // Mostly accurate with small random variance
                angle += (Math.random() - 0.5) * this.config.angleError;
                power += (Math.random() - 0.5) * this.config.powerError;
                break;
        }

        // Clamp values
        angle = Math.max(15, Math.min(75, angle));
        power = Math.max(30, Math.min(100, power));

        // Store for learning
        this.lastShot = { angle, power, targetX, targetY };

        return { angle, power, thinkTime: this.config.thinkTime };
    }

    calculateOptimalAngle(distance, dy, g) {
        // Simplified optimal angle calculation
        // For flat terrain, 45 degrees is optimal
        // Adjust based on height difference
        const baseAngle = 45;
        const heightAdjust = Math.atan2(-dy, distance) * (180 / Math.PI) * 0.3;
        return baseAngle + heightAdjust;
    }

    calculateRequiredPower(distance, angle, g) {
        // Calculate power needed to reach target at given angle
        const radians = angle * Math.PI / 180;
        const sin2a = Math.sin(2 * radians);

        // v^2 = (g * d) / sin(2a)
        // power is proportional to velocity
        const v2 = (g * distance) / Math.max(0.1, sin2a);
        const v = Math.sqrt(Math.max(0, v2));

        // Convert velocity to power percentage (0-100)
        const power = (v / 15) * 0.6; // Scale to match projectile speed
        return Math.max(30, Math.min(100, power));
    }

    calculateAdjustment() {
        if (this.shotHistory.length === 0) {
            return { angle: 0, power: 0 };
        }

        const lastResult = this.shotHistory[this.shotHistory.length - 1];
        const rate = this.config.adjustmentRate;

        let angleAdj = 0;
        let powerAdj = 0;

        // Adjust based on where the shot landed
        if (lastResult.hitX !== undefined) {
            const errorX = lastResult.targetX - lastResult.hitX;

            // If shot was short, increase power
            if (errorX > 0) {
                powerAdj = Math.min(10, errorX * 0.02) * rate;
            } else {
                powerAdj = Math.max(-10, errorX * 0.02) * rate;
            }

            // Adjust angle based on over/undershoot
            if (Math.abs(errorX) > 100) {
                angleAdj = (errorX > 0 ? 2 : -2) * rate;
            }
        }

        return { angle: angleAdj, power: powerAdj };
    }

    recordShotResult(hitX, hitY, wasHit) {
        if (this.lastShot) {
            this.shotHistory.push({
                ...this.lastShot,
                hitX, hitY, wasHit
            });

            // Keep only last 5 shots for memory
            if (this.shotHistory.length > 5) {
                this.shotHistory.shift();
            }
        }
    }

    reset() {
        this.lastShot = null;
        this.shotHistory = [];
    }
}
