/* Frosted solids, drawn on canvas.
   The outline, lattice and dots are vector paths. The soft shading is computed on a
   small grid from the solid's real surface, then scaled up inside the outline. */
(() => {
    const TAU = Math.PI * 2;
    const GRID = 64;

    /* ---------- maths ---------- */

    const rotation = (yaw, pitch) => {
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        // rows of the matrix: screen right, screen up, towards the viewer
        return [cy, 0, sy, sy * sp, cp, -cy * sp, -sy * cp, sp, cy * cp];
    };
    const turn = (m, [x, y, z]) => [
        m[0] * x + m[1] * y + m[2] * z,
        m[3] * x + m[4] * y + m[5] * z,
        m[6] * x + m[7] * y + m[8] * z
    ];
    const smooth = (a, b, x) => {
        const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
    };

    // Value noise in three dimensions, so the clouds turn with the solid
    const seeds = new Float32Array(512);
    let s = 7;
    for (let i = 0; i < 256; i++) {
        s = (s * 16807) % 2147483647;
        seeds[i] = seeds[i + 256] = s / 2147483647;
    }
    const perm = new Uint8Array(512);
    for (let i = 0; i < 256; i++) perm[i] = i;
    for (let i = 255; i > 0; i--) {
        s = (s * 16807) % 2147483647;
        const j = s % (i + 1), k = perm[i];
        perm[i] = perm[j];
        perm[j] = k;
    }
    for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];

    const noise = (x, y, z) => {
        const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
        let u = x - xi, v = y - yi, w = z - zi;
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        w = w * w * (3 - 2 * w);
        const X = xi & 255, Y = yi & 255, Z = zi & 255;
        const a = perm[X] + Y, b = perm[X + 1 & 255] + Y;
        const aa = perm[a & 255] + Z, ab = perm[a + 1 & 255] + Z;
        const ba = perm[b & 255] + Z, bb = perm[b + 1 & 255] + Z;
        const mix = (p, q, t) => p + (q - p) * t;
        return mix(
            mix(mix(seeds[aa], seeds[ba], u), mix(seeds[ab], seeds[bb], u), v),
            mix(mix(seeds[aa + 1], seeds[ba + 1], u), mix(seeds[ab + 1], seeds[bb + 1], u), v), w);
    };

    /* ---------- shapes ---------- */

    // corners: body before rounding, round: rounding radius, faces: outward normals with distance,
    // dots: [point, normals it lies on], lines: [from, to, normals of the faces it belongs to]
    const cube = () => {
        const b = 1.17, round = 0.31, corners = [], faces = [], dots = [], lines = [];
        for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push([x * b, y * b, z * b]);
        for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
            const n = [0, 0, 0];
            n[axis] = side;
            faces.push({ n, d: b + round });
        }
        for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
            const on = [[x, 0, 0], [0, y, 0], [0, 0, z]].filter(n => n.some(Boolean));
            if (on.length) dots.push([[x, y, z], on]);
        }
        for (const p of [-1, 1]) for (const q of [-1, 1]) {
            lines.push([[-1, p, q], [1, p, q], [[0, p, 0], [0, 0, q]]]);
            lines.push([[p, -1, q], [p, 1, q], [[p, 0, 0], [0, 0, q]]]);
            lines.push([[p, q, -1], [p, q, 1], [[p, 0, 0], [0, q, 0]]]);
        }
        return { corners, round, faces, dots, lines, size: 2.22 };
    };

    const octahedron = () => {
        const h = 1.72, b = 2.02, round = 0.3, corners = [], faces = [], dots = [], lines = [];
        const tips = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
        const k = 1 / Math.sqrt(3);
        const touching = p => {
            const on = [];
            for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
                if (Math.abs(p[0] * x + p[1] * y + p[2] * z - h) < 1e-6) on.push([x * k, y * k, z * k]);
            }
            return on;
        };
        for (const t of tips) {
            corners.push(t.map(c => c * b));
            const p = t.map(c => c * h);
            dots.push([p, touching(p)]);
        }
        for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
            faces.push({ n: [x * k, y * k, z * k], d: b * k + round });
            const p = [x * h / 3, y * h / 3, z * h / 3];
            dots.push([p, touching(p)]);
        }
        for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
            if (i >> 1 === j >> 1) continue;
            const p = tips[i].map(c => c * h), q = tips[j].map(c => c * h);
            const m = p.map((c, n) => (c + q[n]) / 2);
            lines.push([p, q, touching(m)]);
            dots.push([m, touching(m)]);
        }
        return { corners, round, faces, dots, lines, size: 2.3 };
    };

    const cylinder = () => {
        const r = 1.12, h = 1.12, R = 1.32, H = 1.3, round = 0.27, sides = 36;
        const corners = [], faces = [], dots = [], lines = [];
        const at = (a, rad, y) => [Math.cos(a) * rad, y, Math.sin(a) * rad];
        const out = a => [Math.cos(a), 0, Math.sin(a)];
        for (const y of [-1, 1]) {
            faces.push({ n: [0, y, 0], d: H + round });
            for (let i = 0; i < sides; i++) corners.push(at(i / sides * TAU, R, y * H));
        }
        for (let i = 0; i < 18; i++) faces.push({ n: out(i / 18 * TAU), d: R + round });
        const rings = [-1, -1 / 3, 1 / 3, 1];
        for (const level of rings) {
            const cap = Math.abs(level) === 1 ? [[0, level, 0]] : [];
            for (let i = 0; i < sides; i++) {
                const a = i / sides * TAU, a2 = (i + 1) / sides * TAU;
                lines.push([at(a, r, level * h), at(a2, r, level * h), [out((a + a2) / 2), ...cap]]);
            }
            for (let i = 0; i < 8; i++) {
                const a = i / 8 * TAU;
                dots.push([at(a, r, level * h), [out(a), ...cap]]);
            }
        }
        for (let i = 0; i < 8; i += 2) {
            const a = i / 8 * TAU;
            lines.push([at(a, r, -h), at(a, r, h), [out(a)]]);
        }
        for (const y of [-1, 1]) dots.push([[0, y * h, 0], [[0, y, 0]]]);
        return { corners, round, faces, dots, lines, size: 2.22 };
    };

    const sphere = () => {
        const r = 1.56, dots = [], lines = [], steps = 48;
        const at = (lat, lon) => [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
        const add = (p, q) => {
            const m = p.map((c, i) => (c + q[i]) / 2);
            lines.push([p.map(c => c * r), q.map(c => c * r), [m]]);
        };
        for (let k = 0; k < 3; k++) for (let i = 0; i < steps; i++) {
            add(at(i / steps * TAU, k / 3 * Math.PI), at((i + 1) / steps * TAU, k / 3 * Math.PI));
        }
        for (const lat of [-0.62, 0, 0.62]) for (let i = 0; i < steps; i++) {
            add(at(lat, i / steps * TAU), at(lat, (i + 1) / steps * TAU));
        }
        for (const lat of [-0.62, 0, 0.62]) for (let i = 0; i < 6; i++) {
            const p = at(lat, i / 6 * TAU);
            dots.push([p.map(c => c * r), [p]]);
        }
        for (const y of [-1, 1]) dots.push([[0, y * r, 0], [[0, y, 0]]]);
        return { corners: [[0, 0, 0]], round: 2.12, faces: null, dots, lines, size: 2.22 };
    };

    /* ---------- shading ---------- */

    const patch = document.createElement('canvas');
    patch.width = patch.height = GRID;
    const patchCtx = patch.getContext('2d', { willReadFrequently: true });
    const pixels = patchCtx.createImageData(GRID, GRID);
    // Colours sampled from light to shade
    const RAMP = [[247, 254, 252], [228, 246, 243], [205, 226, 223], [168, 190, 187], [128, 151, 149]];
    const LIGHT = [-0.36, 0.62, 0.7];

    const put = (i, tone) => {
        const t = Math.min(0.999, Math.max(0, tone)) * (RAMP.length - 1);
        const k = Math.floor(t), f = t - k, a = RAMP[k], b = RAMP[k + 1];
        pixels.data[i] = a[0] + (b[0] - a[0]) * f;
        pixels.data[i + 1] = a[1] + (b[1] - a[1]) * f;
        pixels.data[i + 2] = a[2] + (b[2] - a[2]) * f;
        pixels.data[i + 3] = 255;
    };

    const shadeSolid = (solid, m, span, seed, time) => {
        const front = solid.faces && solid.faces
            .map(f => ({ n: turn(m, f.n), d: f.d }))
            .filter(f => f.n[2] > 0.02);
        const R = solid.round;
        for (let j = 0, i = 0; j < GRID; j++) {
            const y = (0.5 - (j + 0.5) / GRID) * 2 * span;
            for (let k = 0; k < GRID; k++, i += 4) {
                const x = ((k + 0.5) / GRID - 0.5) * 2 * span;
                let nx = 0, ny = 0, nz = 0, z;
                if (front) {
                    z = Infinity;
                    for (const f of front) z = Math.min(z, (f.d - f.n[0] * x - f.n[1] * y) / f.n[2]);
                    let sum = 0;
                    for (const f of front) {
                        const w = Math.exp(-5.5 * ((f.d - f.n[0] * x - f.n[1] * y) / f.n[2] - z));
                        nx += f.n[0] * w;
                        ny += f.n[1] * w;
                        nz += f.n[2] * w;
                        sum += w;
                    }
                    nx /= sum; ny /= sum; nz /= sum;
                } else {
                    const q = Math.min(0.98, (x * x + y * y) / (R * R));
                    nz = Math.sqrt(1 - q);
                    nx = x / R; ny = y / R; z = nz * R;
                }
                const lit = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
                // back to the solid's own axes for the clouds
                const px = m[0] * x + m[3] * y + m[6] * z;
                const py = m[1] * x + m[4] * y + m[7] * z;
                const pz = m[2] * x + m[5] * y + m[8] * z;
                const cloud = noise(px * 0.62 + seed, py * 0.62 + time, pz * 0.62 + seed);
                put(i, 0.56 - lit * 0.56 + smooth(0.42, 0.98, cloud) * 0.6);
            }
        }
        patchCtx.putImageData(pixels, 0, 0);
    };

    /* ---------- drawing ---------- */

    const hull = points => {
        if (points.length < 3) return points;
        const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
        const half = list => {
            const out = [];
            for (const q of list) {
                while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], q) <= 1e-9) out.pop();
                out.push(q);
            }
            out.pop();
            return out;
        };
        return half(p).concat(half(p.reverse()));
    };

    // Outline of a rounded solid: its hull grown by the rounding radius
    const outline = (points, radius) => {
        const path = new Path2D();
        const n = points.length;
        if (n < 3) {
            path.arc(points[0][0], points[0][1], radius, 0, TAU);
            return path;
        }
        const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2;
        for (let i = 0; i < n; i++) {
            path.arc(points[i][0], points[i][1], radius,
                angle(points[(i + n - 1) % n], points[i]), angle(points[i], points[(i + 1) % n]));
        }
        path.closePath();
        return path;
    };

    const INK = '6, 14, 15';

    const drawSolid = (ctx, box, solid, { yaw, pitch, seed = 0, time = 0 }) => {
        const m = rotation(yaw, pitch);
        const scale = box / 2 / solid.size;
        const flat = p => {
            const q = turn(m, p);
            return [box / 2 + q[0] * scale, box / 2 - q[1] * scale, q[2]];
        };
        const shape = outline(hull(solid.corners.map(flat)), solid.round * scale);

        ctx.save();
        ctx.clip(shape);
        shadeSolid(solid, m, solid.size, seed, time);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(patch, 0, 0, box, box);
        ctx.strokeStyle = 'rgba(255, 255, 255, .55)';
        ctx.lineWidth = 2;
        ctx.stroke(shape);
        ctx.restore();

        const facing = normals => {
            let best = -1;
            for (const n of normals) best = Math.max(best, m[6] * n[0] + m[7] * n[1] + m[8] * n[2]);
            return smooth(0, 0.16, best);
        };
        ctx.lineWidth = Math.max(0.75, box * 0.0026);
        for (const [p, q, normals] of solid.lines) {
            const a = facing(normals);
            if (!a) continue;
            const [x1, y1] = flat(p), [x2, y2] = flat(q);
            ctx.strokeStyle = `rgba(${INK}, ${a * 0.42})`;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
        const r = Math.max(1.4, box * 0.0112);
        for (const [p, normals] of solid.dots) {
            const a = facing(normals);
            if (!a) continue;
            const [x, y] = flat(p);
            ctx.fillStyle = `rgba(${INK}, ${a})`;
            ctx.beginPath();
            ctx.arc(x, y, r * (0.4 + 0.6 * a), 0, TAU);
            ctx.fill();
        }
    };

    window.Solids = {
        shapes: { cube: cube(), octahedron: octahedron(), cylinder: cylinder(), sphere: sphere() },
        drawSolid
    };
})();
