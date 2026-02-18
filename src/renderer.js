/**
 * WebGL 2D Renderer for Castle v Castle
 * Provides high-performance sprite and shape rendering
 */

export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.gl = canvas.getContext('webgl2') || canvas.getContext('webgl');

        if (!this.gl) {
            console.error('WebGL not supported, falling back to 2D canvas');
            this.ctx = canvas.getContext('2d');
            this.useWebGL = false;
        } else {
            this.useWebGL = true;
            this.initWebGL();
        }

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = window.innerWidth * dpr;
        this.canvas.height = window.innerHeight * dpr;
        this.width = window.innerWidth;
        this.height = window.innerHeight;

        if (this.useWebGL) {
            this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    initWebGL() {
        const gl = this.gl;

        // Vertex shader - handles position and color
        const vsSource = `
            attribute vec2 a_position;
            attribute vec4 a_color;
            uniform vec2 u_resolution;
            varying vec4 v_color;
            
            void main() {
                vec2 clipSpace = (a_position / u_resolution) * 2.0 - 1.0;
                gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
                v_color = a_color;
            }
        `;

        // Fragment shader - renders color
        const fsSource = `
            precision mediump float;
            varying vec4 v_color;
            
            void main() {
                gl_FragColor = v_color;
            }
        `;

        // Compile shaders
        const vertexShader = this.compileShader(gl.VERTEX_SHADER, vsSource);
        const fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, fsSource);

        // Create program
        this.program = gl.createProgram();
        gl.attachShader(this.program, vertexShader);
        gl.attachShader(this.program, fragmentShader);
        gl.linkProgram(this.program);

        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
            console.error('Program link error:', gl.getProgramInfoLog(this.program));
            return;
        }

        // Get attribute/uniform locations
        this.positionLocation = gl.getAttribLocation(this.program, 'a_position');
        this.colorLocation = gl.getAttribLocation(this.program, 'a_color');
        this.resolutionLocation = gl.getUniformLocation(this.program, 'u_resolution');

        // Create buffers
        this.positionBuffer = gl.createBuffer();
        this.colorBuffer = gl.createBuffer();

        // Enable blending for transparency
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        // Batch arrays
        this.positions = [];
        this.colors = [];
    }

    compileShader(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('Shader compile error:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }

        return shader;
    }

    clear(r = 0.04, g = 0.04, b = 0.07, a = 1) {
        if (this.useWebGL) {
            this.gl.clearColor(r, g, b, a);
            this.gl.clear(this.gl.COLOR_BUFFER_BIT);
        } else {
            this.ctx.fillStyle = `rgba(${r * 255}, ${g * 255}, ${b * 255}, ${a})`;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }

        // Reset batch
        this.positions = [];
        this.colors = [];
    }

    // Convert hex to RGBA array
    hexToRgba(hex, alpha = 1) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (result) {
            return [
                parseInt(result[1], 16) / 255,
                parseInt(result[2], 16) / 255,
                parseInt(result[3], 16) / 255,
                alpha
            ];
        }
        return [1, 1, 1, alpha];
    }

    // Draw a filled rectangle
    fillRect(x, y, width, height, color, alpha = 1) {
        const [r, g, b, a] = typeof color === 'string'
            ? this.hexToRgba(color, alpha)
            : [...color.slice(0, 3).map(c => c / 255), alpha];

        if (this.useWebGL) {
            // Two triangles make a rectangle
            const x1 = x, y1 = y;
            const x2 = x + width, y2 = y + height;

            this.positions.push(
                x1, y1, x2, y1, x1, y2,
                x1, y2, x2, y1, x2, y2
            );

            for (let i = 0; i < 6; i++) {
                this.colors.push(r, g, b, a);
            }
        } else {
            this.ctx.fillStyle = `rgba(${r * 255}, ${g * 255}, ${b * 255}, ${a})`;
            this.ctx.fillRect(x, y, width, height);
        }
    }

    // Draw a filled circle
    fillCircle(x, y, radius, color, alpha = 1, segments = 32) {
        const [r, g, b, a] = typeof color === 'string'
            ? this.hexToRgba(color, alpha)
            : [...color.slice(0, 3).map(c => c / 255), alpha];

        if (this.useWebGL) {
            // Create triangles from center to edge
            for (let i = 0; i < segments; i++) {
                const angle1 = (i / segments) * Math.PI * 2;
                const angle2 = ((i + 1) / segments) * Math.PI * 2;

                this.positions.push(
                    x, y,
                    x + Math.cos(angle1) * radius, y + Math.sin(angle1) * radius,
                    x + Math.cos(angle2) * radius, y + Math.sin(angle2) * radius
                );

                for (let j = 0; j < 3; j++) {
                    this.colors.push(r, g, b, a);
                }
            }
        } else {
            this.ctx.beginPath();
            this.ctx.arc(x, y, radius, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(${r * 255}, ${g * 255}, ${b * 255}, ${a})`;
            this.ctx.fill();
        }
    }

    // Draw a filled polygon
    fillPolygon(points, color, alpha = 1) {
        const [r, g, b, a] = typeof color === 'string'
            ? this.hexToRgba(color, alpha)
            : [...color.slice(0, 3).map(c => c / 255), alpha];

        if (this.useWebGL) {
            // Triangulate using fan method (works for convex polygons)
            for (let i = 1; i < points.length - 1; i++) {
                this.positions.push(
                    points[0].x, points[0].y,
                    points[i].x, points[i].y,
                    points[i + 1].x, points[i + 1].y
                );

                for (let j = 0; j < 3; j++) {
                    this.colors.push(r, g, b, a);
                }
            }
        } else {
            this.ctx.beginPath();
            this.ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                this.ctx.lineTo(points[i].x, points[i].y);
            }
            this.ctx.closePath();
            this.ctx.fillStyle = `rgba(${r * 255}, ${g * 255}, ${b * 255}, ${a})`;
            this.ctx.fill();
        }
    }

    // Draw a line
    drawLine(x1, y1, x2, y2, color, width = 2, alpha = 1) {
        const [r, g, b, a] = typeof color === 'string'
            ? this.hexToRgba(color, alpha)
            : [...color.slice(0, 3).map(c => c / 255), alpha];

        if (this.useWebGL) {
            // Create a thin rectangle for the line
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.sqrt(dx * dx + dy * dy);
            const nx = (-dy / len) * width / 2;
            const ny = (dx / len) * width / 2;

            this.positions.push(
                x1 + nx, y1 + ny,
                x1 - nx, y1 - ny,
                x2 + nx, y2 + ny,
                x2 + nx, y2 + ny,
                x1 - nx, y1 - ny,
                x2 - nx, y2 - ny
            );

            for (let i = 0; i < 6; i++) {
                this.colors.push(r, g, b, a);
            }
        } else {
            this.ctx.beginPath();
            this.ctx.moveTo(x1, y1);
            this.ctx.lineTo(x2, y2);
            this.ctx.strokeStyle = `rgba(${r * 255}, ${g * 255}, ${b * 255}, ${a})`;
            this.ctx.lineWidth = width;
            this.ctx.stroke();
        }
    }

    // Flush all batched draw calls
    flush() {
        if (!this.useWebGL || this.positions.length === 0) return;

        const gl = this.gl;

        gl.useProgram(this.program);

        // Set resolution
        gl.uniform2f(this.resolutionLocation, this.width, this.height);

        // Upload position data
        gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.positions), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(this.positionLocation);
        gl.vertexAttribPointer(this.positionLocation, 2, gl.FLOAT, false, 0, 0);

        // Upload color data
        gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.colors), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(this.colorLocation);
        gl.vertexAttribPointer(this.colorLocation, 4, gl.FLOAT, false, 0, 0);

        // Draw all triangles
        gl.drawArrays(gl.TRIANGLES, 0, this.positions.length / 2);
    }

    // Draw gradient sky background
    drawSky() {
        const segments = 20;
        const segmentHeight = this.height / segments;

        // Night sky gradient colors
        const topColor = [10, 10, 30];
        const midColor = [22, 33, 62];
        const bottomColor = [15, 52, 96];

        for (let i = 0; i < segments; i++) {
            const t = i / segments;
            let r, g, b;

            if (t < 0.5) {
                const t2 = t * 2;
                r = topColor[0] + (midColor[0] - topColor[0]) * t2;
                g = topColor[1] + (midColor[1] - topColor[1]) * t2;
                b = topColor[2] + (midColor[2] - topColor[2]) * t2;
            } else {
                const t2 = (t - 0.5) * 2;
                r = midColor[0] + (bottomColor[0] - midColor[0]) * t2;
                g = midColor[1] + (bottomColor[1] - midColor[1]) * t2;
                b = midColor[2] + (bottomColor[2] - midColor[2]) * t2;
            }

            this.fillRect(0, i * segmentHeight, this.width, segmentHeight + 1, [r, g, b]);
        }
    }

    // Draw stars
    drawStars(stars) {
        for (const star of stars) {
            const twinkle = 0.5 + Math.sin(Date.now() * 0.003 + star.offset) * 0.5;
            this.fillCircle(star.x, star.y, star.size, '#ffffff', twinkle * star.brightness);
        }
    }
}
