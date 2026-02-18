/**
 * Terrain generation and rendering
 */

export class Terrain {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.groundLevel = height * 0.7; // Base ground level
        this.points = [];
        this.generate();
    }

    generate() {
        this.points = [];
        const segments = 100;
        const segmentWidth = this.width / segments;

        // Generate hilly terrain using sine waves
        for (let i = 0; i <= segments; i++) {
            const x = i * segmentWidth;
            const normalizedX = x / this.width;

            // Multiple sine waves for natural look
            let y = this.groundLevel;
            y += Math.sin(normalizedX * Math.PI * 3) * 30;
            y += Math.sin(normalizedX * Math.PI * 7) * 15;
            y += Math.sin(normalizedX * Math.PI * 13) * 8;

            // Keep castles on flat ground
            if (normalizedX < 0.15 || normalizedX > 0.85) {
                y = this.groundLevel;
            }

            this.points.push({ x, y });
        }
    }

    getHeightAt(x) {
        // Find the segment containing x
        const normalizedX = x / this.width;
        const segments = this.points.length - 1;
        const segmentIndex = Math.floor(normalizedX * segments);
        const clampedIndex = Math.max(0, Math.min(segments - 1, segmentIndex));

        const p1 = this.points[clampedIndex];
        const p2 = this.points[clampedIndex + 1];

        if (!p1 || !p2) return this.groundLevel;

        // Linear interpolation between points
        const t = (x - p1.x) / (p2.x - p1.x);
        return p1.y + (p2.y - p1.y) * t;
    }

    render(renderer) {
        // Draw ground fill
        const groundPoints = [...this.points];

        // Add bottom corners to close the polygon
        groundPoints.push({ x: this.width, y: this.height });
        groundPoints.push({ x: 0, y: this.height });

        // Dark ground base
        renderer.fillPolygon(groundPoints, '#1a1a2e');

        // Draw grass layer on top
        const grassHeight = 5;
        for (let i = 0; i < this.points.length - 1; i++) {
            const p1 = this.points[i];
            const p2 = this.points[i + 1];

            const grassPoints = [
                { x: p1.x, y: p1.y },
                { x: p2.x, y: p2.y },
                { x: p2.x, y: p2.y + grassHeight },
                { x: p1.x, y: p1.y + grassHeight }
            ];

            renderer.fillPolygon(grassPoints, '#2d5a3d');
        }

        // Draw some random grass blades
        for (let i = 0; i < 200; i++) {
            const x = Math.random() * this.width;
            const baseY = this.getHeightAt(x);
            const height = 3 + Math.random() * 8;
            const sway = Math.sin(Date.now() * 0.002 + x * 0.1) * 2;

            renderer.drawLine(
                x, baseY,
                x + sway, baseY - height,
                '#3d7a4d', 1, 0.6
            );
        }
    }
}
