/**
 * Castle entity with destructible sections
 */

export class Castle {
    constructor(x, groundY, isPlayer = true) {
        this.x = x;
        this.groundY = groundY;
        this.isPlayer = isPlayer;
        this.maxHealth = 100;
        this.health = this.maxHealth;

        // Castle dimensions
        this.width = 120;
        this.height = 150;

        // Castle sections for destruction effects
        this.sections = this.createSections();

        // Visual properties
        this.baseColor = isPlayer ? '#4a6fa5' : '#8b4a4a';
        this.accentColor = isPlayer ? '#6a9fd5' : '#a55a5a';
        this.damageColor = '#2a2a2a';
    }

    createSections() {
        // Define destructible sections relative to castle position
        return [
            { name: 'leftTower', health: 1, x: -50, y: -130, width: 25, height: 80 },
            { name: 'rightTower', health: 1, x: 25, y: -130, width: 25, height: 80 },
            { name: 'mainKeep', health: 1, x: -30, y: -100, width: 60, height: 100 },
            { name: 'leftWall', health: 1, x: -60, y: -50, width: 30, height: 50 },
            { name: 'rightWall', health: 1, x: 30, y: -50, width: 30, height: 50 },
            { name: 'gate', health: 1, x: -15, y: -40, width: 30, height: 40 }
        ];
    }

    takeDamage(amount, hitX, hitY) {
        this.health = Math.max(0, this.health - amount);

        // Damage the closest section
        let closestSection = null;
        let minDist = Infinity;

        for (const section of this.sections) {
            if (section.health <= 0) continue;

            const sectionCenterX = this.x + section.x + section.width / 2;
            const sectionCenterY = this.groundY + section.y + section.height / 2;
            const dist = Math.hypot(hitX - sectionCenterX, hitY - sectionCenterY);

            if (dist < minDist) {
                minDist = dist;
                closestSection = section;
            }
        }

        if (closestSection) {
            closestSection.health -= amount / 25; // Sections take proportional damage
            if (closestSection.health < 0) closestSection.health = 0;
        }

        return this.health <= 0;
    }

    getCollisionBox() {
        return {
            x: this.x - this.width / 2,
            y: this.groundY - this.height,
            width: this.width,
            height: this.height
        };
    }

    checkHit(px, py, radius = 10) {
        const box = this.getCollisionBox();

        // Circle-rectangle collision
        const closestX = Math.max(box.x, Math.min(px, box.x + box.width));
        const closestY = Math.max(box.y, Math.min(py, box.y + box.height));
        const dist = Math.hypot(px - closestX, py - closestY);

        return dist < radius;
    }

    render(renderer) {
        const baseY = this.groundY;

        // Draw each section
        for (const section of this.sections) {
            const sectionColor = section.health > 0.5
                ? this.baseColor
                : section.health > 0
                    ? this.lerpColor(this.baseColor, this.damageColor, 1 - section.health * 2)
                    : this.damageColor;

            const sx = this.x + section.x;
            const sy = baseY + section.y;

            if (section.health > 0) {
                // Main section body
                renderer.fillRect(sx, sy, section.width, section.height, sectionColor);

                // Add some detail
                if (section.name.includes('Tower')) {
                    // Crenellations on towers
                    const crenWidth = 5;
                    for (let i = 0; i < 3; i++) {
                        renderer.fillRect(
                            sx + i * (crenWidth + 3) + 2,
                            sy - 8,
                            crenWidth, 8,
                            this.accentColor
                        );
                    }
                }

                if (section.name === 'mainKeep') {
                    // Windows
                    renderer.fillRect(sx + 10, sy + 20, 10, 15, '#1a1a2e');
                    renderer.fillRect(sx + 40, sy + 20, 10, 15, '#1a1a2e');

                    // Main window
                    renderer.fillRect(sx + 20, sy + 50, 20, 25, '#1a1a2e');
                }

                if (section.name === 'gate') {
                    // Draw gate arch
                    renderer.fillRect(sx + 5, sy + 5, 20, 35, '#1a1a2e');
                }

                // Damage cracks overlay
                if (section.health < 1) {
                    const crackAlpha = (1 - section.health) * 0.5;
                    renderer.fillRect(sx, sy, section.width, section.height, '#000000', crackAlpha);
                }
            } else {
                // Rubble for destroyed sections
                renderer.fillRect(sx, baseY - 10, section.width, 10, '#333');
                for (let i = 0; i < 5; i++) {
                    renderer.fillRect(
                        sx + Math.random() * section.width,
                        baseY - 5 - Math.random() * 10,
                        5 + Math.random() * 10,
                        5 + Math.random() * 5,
                        '#444'
                    );
                }
            }
        }

        // Castle base/foundation
        renderer.fillRect(this.x - 65, baseY, 130, 15, '#2a2a3a');

        // Flag on main keep if not destroyed
        const mainKeep = this.sections.find(s => s.name === 'mainKeep');
        if (mainKeep && mainKeep.health > 0) {
            const flagX = this.x;
            const flagY = baseY - 120;

            // Pole
            renderer.drawLine(flagX, flagY, flagX, flagY + 30, '#8b7355', 2);

            // Flag with wave animation
            const wave = Math.sin(Date.now() * 0.005) * 3;
            const flagColor = this.isPlayer ? '#4a9eff' : '#ff4757';

            renderer.fillPolygon([
                { x: flagX, y: flagY },
                { x: flagX + 25 + wave, y: flagY + 8 },
                { x: flagX, y: flagY + 16 }
            ], flagColor);
        }
    }

    lerpColor(color1, color2, t) {
        // Simple hex color interpolation
        const c1 = this.hexToRgb(color1);
        const c2 = this.hexToRgb(color2);

        const r = Math.round(c1.r + (c2.r - c1.r) * t);
        const g = Math.round(c1.g + (c2.g - c1.g) * t);
        const b = Math.round(c1.b + (c2.b - c1.b) * t);

        return `rgb(${r}, ${g}, ${b})`;
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 0, g: 0, b: 0 };
    }
}
