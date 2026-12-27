/* New York in three dimensions: the real volumes of its buildings (manhattan.js) and a Brooklyn Bridge made here.
   Each scene looks at them from the water. The result is a picture that skyline.js lays behind the pearls:
   red = brightness of the landscape, green = lights. */
(() => {
    const TURN = Math.PI / 180;
    const NEAR = 15, FAR = 30000;

    // eye: metres east, north and above the water. tower: direction of the main tower, in degrees from north.
    // frame: length of the lens in screen heights, and where that tower stands across the screen, 0 to 1.
    // mist: depth and height of the layer on the ground, distance that hides everything. town: where the sky glows.
    // ferry: start, direction in degrees, speed, length of its trip, place at the beginning.
    // path: metres to the side, metres ahead, turn in degrees. calm: smaller steps on a narrow screen
    const PLACES = {
        harbour: {
            seen: 1, eye: [-3650, -3420, 8], tower: 59.2, mist: [2300, 46, 9000], town: [63, 0.32], light: -128,
            ferry: { from: [-3080, -4200], heading: 11.7, speed: 8, run: 4700, start: 1230 },
            frame: (wide, narrow) => (narrow ? [1.08, 0.86] : [1.64, Math.min(0.85, 0.5 + 0.515 / wide)]),
            path: (time, look, pan, away, calm) => [104 * calm * Math.sin(time * 0.08) + look * 48 + pan * 320, -500 * away, pan * 6 + look * 0.5]
        },
        bridge: {
            seen: 2, eye: [-297, -3027, 3], tower: 262.6, mist: [1500, 34, 5200], town: [272, 0.42], light: 70,
            ferry: { from: [-1600, -3430], heading: 102, speed: 7, run: 1600, start: 420 },
            frame: (wide, narrow) => {
                const lens = narrow ? 0.95 : Math.min(0.9, Math.max(0.62, wide / 2));
                return [lens, narrow ? 0.31 : 0.5 + 0.627 * lens / wide];
            },
            path: (time, look, pan, away, calm) => [19 * calm * Math.sin(time * 0.09) + look * 12, -90 * away, look * 0.8]
        }
    };

    /* ---------- the buildings ---------- */

    const unpack = () => {
        const bytes = Uint8Array.from(atob(MANHATTAN), c => c.charCodeAt(0));
        let at = 6;
        const small = n => bytes.subarray(at, at += n);
        const large = n => {
            const low = small(n), high = small(n);
            return Int16Array.from(low, (v, i) => v | high[i] << 8);
        };
        const [volumes, corners, tops] = [0, 2, 4].map(i => bytes[i] | bytes[i + 1] << 8);
        const x = large(corners), y = large(corners);
        const [base, height, roof, house] = [0, 0, 0, 0].map(() => large(volumes));
        const [topX, topY, topZ] = [0, 0, 0].map(() => large(tops));
        const [count, kind, slope, lamp, power, seen] = [0, 0, 0, 0, 0, 0].map(() => small(volumes));
        const topSeen = small(tops);
        let next = 0;
        return {
            volumes: Array.from(count, (n, i) => {
                let px = 0, py = 0;
                const ring = Array.from({ length: n }, () => {
                    px += x[next] / 2;
                    py += y[next++] / 2;
                    return [px, py];
                });
                return {
                    ring, seen: seen[i], base: base[i] / 10, height: height[i] / 10, roof: roof[i] / 10, kind: kind[i],
                    slope: slope[i] / 256 * 2 * Math.PI, house: house[i], lamp: lamp[i] * 2, power: power[i] / 255
                };
            }),
            tops: Array.from(topX, (_, i) => ({ place: [topX[i] / 2, topY[i] / 2, topZ[i] / 10], seen: topSeen[i] }))
        };
    };

    // A list of faces. Each corner: place (3), direction of the face (3), window column and row (2),
    // house: its random number, share of lit windows, height where the floodlights start, their strength (4)
    const SIZE = 12;
    const mesh = () => {
        const corners = [], faces = [];
        const face = (points, normal, cells, house) => {
            const first = corners.length / SIZE;
            points.forEach((p, i) => corners.push(...p, ...normal, ...cells[i], ...house));
            for (let i = 2; i < points.length; i++) faces.push(first, first + i - 1, first + i);
        };
        const flat = (points, house, cells = points.map(() => [0, 0])) => {
            const [a, b, c] = points;
            const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
            const normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
            const length = Math.hypot(...normal) || 1;
            face(points, normal.map(v => v / length), cells, house);
        };
        return { corners, faces, face, flat };
    };

    // Fixed random numbers, so that every visit looks the same
    const random = (a, b = 0) => {
        const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return v - Math.floor(v);
    };

    const build = (volumes, place, { face, flat }) => {
        const [ex, ey] = place.eye, lens = place.frame(1.6)[0] * 900;
        for (const v of volumes) {
            if (!(v.seen & place.seen)) continue;
            const { ring, base, height, roof, kind, house } = v;
            const eaves = kind === 1 || kind === 2 ? height - roof : height;
            const centre = [0, 1].map(k => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
            let tops = ring.map(() => eaves);
            if (kind === 3) {
                const along = ring.map(p => p[0] * Math.sin(v.slope) + p[1] * Math.cos(v.slope));
                const low = Math.min(...along), span = Math.max(...along) - low || 1;
                tops = along.map(a => height - roof * (a - low) / span);
            }
            const seed = random(house, 1);
            const about = [seed, 0.05 + 0.30 * random(house, 2) ** 1.5, v.lamp || 1e4, v.power];
            const plain = [seed, 0, about[2], about[3]];
            ring.forEach((a, i) => {
                const j = (i + 1) % ring.length, b = ring[j];
                const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
                if (length < 0.3) return;
                const normal = [dy / length, -dx / length, 0];
                const tx = ex - (a[0] + b[0]) / 2, ty = ey - (a[1] + b[1]) / 2, distance = Math.hypot(tx, ty);
                const facing = (tx * normal[0] + ty * normal[1]) / distance;
                if (facing > -0.28) {
                    // Far away, one light stands for several windows: never smaller than two pixels
                    const pixel = 2.4 * distance / lens;
                    const row = Math.max(3.8, pixel);
                    const columns = Math.max(1, Math.round(length / Math.max(3.4, pixel / Math.max(0.2, facing))));
                    const from = Math.floor(random(house, i + 7) * 500);
                    face([[...a, base], [...b, base], [...b, tops[j]], [...a, tops[i]]], normal,
                        [[from, base / row], [from + columns, base / row], [from + columns, tops[j] / row], [from, tops[i] / row]],
                        length < 2.5 ? plain : about);
                }
                if (kind === 1) flat([[...a, eaves], [...b, eaves], [...centre, height]], plain);
                if (kind === 2) {
                    let below = [[...a, eaves], [...b, eaves]];
                    for (const f of [0.38, 0.7, 0.92, 1]) {
                        const r = Math.sqrt(1 - f * f), z = eaves + roof * f;
                        const above = [a, b].map(p => [centre[0] + (p[0] - centre[0]) * r, centre[1] + (p[1] - centre[1]) * r, z]);
                        flat([below[0], below[1], above[1], above[0]], plain);
                        below = above;
                    }
                }
            });
            if (kind === 3) {
                // the steep faces of One World Trade Center have windows too
                const across = p => (p[0] * Math.cos(v.slope) - p[1] * Math.sin(v.slope)) / 3.4 + 200;
                flat(ring.map((p, i) => [...p, tops[i]]), roof > 100 ? about : plain, ring.map((p, i) => [across(p), tops[i] / 3.8]));
            }
        }
    };

    /* ---------- the Brooklyn Bridge ---------- */

    // s: metres along the bridge from the Manhattan tower to the Brooklyn one, o: metres across, z: height
    const WEST = [-703, -3080], EAST = [-367, -3431];
    const SPAN = Math.hypot(EAST[0] - WEST[0], EAST[1] - WEST[1]), SIDE = 284, LAND = 640;
    const ALONG = [(EAST[0] - WEST[0]) / SPAN, (EAST[1] - WEST[1]) / SPAN];
    const at = (s, o, z) => [WEST[0] + ALONG[0] * s - ALONG[1] * o, WEST[1] + ALONG[1] * s + ALONG[0] * o, z];
    const outside = s => Math.max(-s, s - SPAN); // metres past the nearer tower, negative between the two
    const road = s => {
        const past = outside(s);
        if (past < 0) return 36 + 5 * (1 - (2 * s / SPAN - 1) ** 2);
        return past < SIDE ? 36 - 9 * past / SIDE : Math.max(6, 27 - 21 * (past - SIDE) / (LAND - SIDE));
    };
    const cable = s => {
        const past = outside(s);
        if (past < 0) return 44.5 + 37.5 * (2 * s / SPAN - 1) ** 2;
        const t = Math.min(1, past / SIDE);
        return 82 - 53 * t - 44 * t * (1 - t);
    };

    const bridge = ({ flat }) => {
        const wires = [], lamps = [];
        const stone = [0.5, 0, 34, 0.7], iron = [0.1, 0, 1e4, 0], granite = [0.1, 0, 1e4, 0];
        const wire = (a, b, strength) => wires.push(...a, strength, ...b, strength);
        const block = (s0, s1, o0, o1, z0, z1, about) => {
            const p = [[s0, o0], [s1, o0], [s1, o1], [s0, o1]];
            p.forEach((a, i) => {
                const b = p[(i + 1) % 4];
                flat([at(...a, z0), at(...b, z0), at(...b, z1), at(...a, z1)], about);
            });
            flat([at(s0, o1, z0), at(s1, o1, z0), at(s1, o0, z0), at(s0, o0, z0)], about);
        };

        const half = 5.15, spring = 62, arch = x => spring + Math.sqrt(Math.max(0, 4 * half * half - (Math.abs(x) + half) ** 2));
        for (const tower of [0, SPAN]) {
            block(tower - 9.4, tower + 9.4, -21.6, 21.6, 0, 33, granite);
            for (const face of [-1, 1]) {
                const s = tower + face * 7.8;
                const panel = (o0, o1, low0, low1) => {
                    const points = [at(s, o0, low0), at(s, o1, low1), at(s, o1, 84), at(s, o0, 84)];
                    flat(face > 0 ? points : points.reverse(), stone);
                };
                panel(-20.6, -14.6, 33, 33);
                panel(-4.3, 4.3, 33, 33);
                panel(14.6, 20.6, 33, 33);
                for (const middle of [-9.45, 9.45]) {
                    for (let k = 0; k < 10; k++) {
                        const x0 = -half + half * k / 5, x1 = x0 + half / 5;
                        panel(middle + x0, middle + x1, arch(x0), arch(x1));
                    }
                }
            }
            for (const o of [-20.6, 20.6]) {
                const points = [at(tower - 7.8, o, 33), at(tower + 7.8, o, 33), at(tower + 7.8, o, 84), at(tower - 7.8, o, 84)];
                flat(o < 0 ? points : points.reverse(), stone);
            }
            // inside of the two openings
            for (const middle of [-9.45, 9.45]) {
                for (const edge of [-1, 1]) {
                    const o = middle + edge * half;
                    const points = [at(tower - 7.8, o, 33), at(tower + 7.8, o, 33), at(tower + 7.8, o, spring), at(tower - 7.8, o, spring)];
                    flat(edge > 0 ? points : points.reverse(), granite);
                }
                for (let k = 0; k < 10; k++) {
                    const x0 = -half + half * k / 5, x1 = x0 + half / 5;
                    flat([at(tower - 7.8, middle + x1, arch(x1)), at(tower + 7.8, middle + x1, arch(x1)),
                        at(tower + 7.8, middle + x0, arch(x0)), at(tower - 7.8, middle + x0, arch(x0))], granite);
                }
            }
            block(tower - 8.6, tower + 8.6, -21.4, 21.4, 75.5, 77, stone);
            block(tower - 9.2, tower + 9.2, -22, 22, 81.5, 84.4, stone);
            // the fans of stays
            for (const o of [-12.6, -3.2, 3.2, 12.6]) {
                for (let reach = 14; reach <= 134; reach += 6) {
                    for (const way of [-1, 1]) wire(at(tower, o, 81), at(tower + way * reach, o, road(tower + way * reach) + 2), 0.3);
                }
            }
        }

        const step = SPAN / 96;
        for (let s = -LAND; s < SPAN + LAND; s += step) {
            const next = s + step, past = outside(s + step / 2);
            const z0 = road(s), z1 = road(next);
            // the roadway: two sides and the underside
            for (const o of [-13, 13]) {
                const drop = past > SIDE ? 40 : 2.2;
                const points = [at(s, o, z0 - drop), at(next, o, z1 - drop), at(next, o, z1 + 0.6), at(s, o, z0 + 0.6)];
                flat(o < 0 ? points : points.reverse(), past > SIDE ? granite : iron);
            }
            flat([at(s, 13, z0 - 2.2), at(next, 13, z1 - 2.2), at(next, -13, z1 - 2.2), at(s, -13, z0 - 2.2)], iron);
            if (past > SIDE) continue;
            for (const o of [-13, 13]) {
                wire(at(s, o, z0 + 5.4), at(next, o, z1 + 5.4), 0.55);
                wire(at(s, o, z0 + 0.6), at(s, o, z0 + 5.4), 0.4);
                wire(at(s, o, z0 + 0.6), at(next, o, z1 + 5.4), 0.3);
            }
            const c0 = cable(s), c1 = cable(next);
            for (const o of [-12.6, -3.2, 3.2, 12.6]) {
                for (const lift of [-0.35, 0, 0.35]) wire(at(s, o, c0 + lift), at(next, o, c1 + lift), 0.75);
                if (c0 > z0 + 3) wire(at(s, o, c0), at(s, o, z0 + 1), 0.34);
            }
        }
        // strings of lights on the two outer cables
        for (let s = -SIDE; s <= SPAN + SIDE; s += 9) {
            for (const o of [-12.6, 12.6]) lamps.push(...at(s, o, cable(s) + 0.6), 2.1);
        }
        return { wires, lamps };
    };
    const traffic = Array.from({ length: 110 }, (_, i) => ({
        from: random(i, 5) * 1800, speed: (9 + 5 * random(i, 6)) * (i % 2 ? 1 : -1), across: (i % 2 ? 1 : -1) * (6 + 4 * random(i, 8)), size: 1.4 + 1.1 * random(i, 9)
    }));

    const ferry = ({ flat }, heading) => {
        const s = Math.sin(heading * TURN), c = Math.cos(heading * TURN);
        const deck = (length, width, z0, z1, about) => {
            const ring = [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => {
                const l = a * length / 2, w = b * width / 2;
                return [l * s - w * c, l * c + w * s];
            });
            ring.forEach((a, i) => {
                const b = ring[(i + 1) % 4], columns = Math.round((i % 2 ? length : width) / 2.8);
                flat([[...a, z0], [...b, z0], [...b, z1], [...a, z1]], about, [[60, 0], [60 + columns, 0], [60 + columns, 1], [60, 1]]);
            });
        };
        const hull = [0.9, 0, 1e4, 0], cabin = [0.2, 0.86, 1e4, 0];
        deck(58, 14, 0, 3.2, hull);
        deck(50, 13, 3.2, 6.4, cabin);
        deck(42, 12, 6.4, 9.4, cabin);
        deck(7, 8, 9.4, 12.4, hull);
    };

    /* ---------- drawing ---------- */

    const SHARED = `#version 300 es
precision highp float;
uniform sampler2D uNoise;
uniform float uTime;
uniform vec3 uMist;   // depth and height of the layer on the ground, distance that hides everything
float smoothNoise(vec2 p) {
    vec2 i = floor(p), f = p - i;
    return texture(uNoise, (i + f * f * (3. - 2. * f) + .5) / 256.).r;
}
float cloud(vec2 p) { return smoothNoise(p) * .56 + smoothNoise(p * 2.1 + 17.) * .28 + smoothNoise(p * 4.3 + 41.) * .16; }
// How much of a point still shows through the mist
float clear(vec3 view, float high, float heading) {
    float angle = heading + atan(view.x, view.z);
    float wisp = cloud(vec2(angle * 10. + view.z * .0012 - uTime * .012, view.z * .0009 + uTime * .02));
    float layer = view.z / uMist.x * exp(-max(high, 0.) / (uMist.y * (.35 + 1.5 * wisp)));
    return exp(-view.z / uMist.z - layer);
}`;

    const PLACE = `#version 300 es
precision highp float;
uniform vec4 uEye;    // place and heading
uniform vec2 uLens;
vec4 project(vec3 place, out vec3 view) {
    vec3 d = place - uEye.xyz;
    float s = sin(uEye.w), c = cos(uEye.w);
    view = vec3(d.x * c - d.y * s, d.z, d.x * s + d.y * c);
    return vec4(view.x * uLens.x, view.y * uLens.y - view.z, view.z * ${((FAR + NEAR) / (FAR - NEAR)).toFixed(8)} - ${(2 * FAR * NEAR / (FAR - NEAR)).toFixed(6)}, view.z);
}`;

    const SOLID = [`${PLACE}
layout(location = 0) in vec3 aPlace;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aCell;
layout(location = 3) in vec4 aHouse;
out vec3 vView, vNormal;
out vec3 vCell;
flat out vec4 vHouse;
void main() {
    gl_Position = project(aPlace, vView);
    vNormal = aNormal;
    vCell = vec3(aCell, aPlace.z);
    vHouse = aHouse;
}`, `${SHARED}
uniform vec4 uEye;
uniform vec3 uLight;
in vec3 vView, vNormal;
in vec3 vCell;
flat in vec4 vHouse;
out vec4 colour;
float hash(vec2 p) {
    vec3 q = fract(p.xyx * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
void main() {
    float seed = vHouse.x, high = vCell.z;
    float key = .5 + .5 * dot(vNormal, uLight);
    float wall = (.045 + .20 * key * key) * mix(.62, 1.12, seed);
    float lights = 0.;
    if (vHouse.y > 0.) {
        vec2 cell = floor(vCell.xy), f = vCell.xy - cell, soft = fwidth(vCell.xy) * .8;
        vec2 rim = mix(vec2(.14, .24), vec2(.27, .22), step(.55, seed));
        vec2 pane = smoothstep(rim - soft, rim + soft, f) * smoothstep(rim - soft, rim + soft, 1. - f);
        float glass = pane.x * pane.y;
        vec2 id = cell + floor(seed * 971.);
        float late = step(hash(vec2(cell.y, seed * 613.)), .07);       // a floor where everyone is still at work
        float share = mix(vHouse.y, .82, late);
        float h = hash(id), k = hash(id.yx + 11.);
        float change = step(k, .10) * floor(uTime * .09 + k * 700.);   // a few windows go on and off
        h = fract(h + change * .618);
        float on = step(h, share) * smoothstep(k * 2.6 + .2, k * 2.6 + .8, uTime);
        lights = glass * on * (.16 + .84 * k * k * k) * .95;
        wall *= 1. - .30 * glass * (1. - on);
    }
    float lamp = step(vHouse.z, high) * vHouse.w * exp(-max(0., high - vHouse.z) / 70.);
    lamp *= (.45 + .55 * key) * smoothstep(.6, 2.4, uTime);
    wall += lamp * .40;
    lights += lamp * .07;
    float seen = clear(vView, high, uEye.w);
    colour = vec4(wall * seen, lights * mix(seen, sqrt(seen), .4), 0., seen);
}`];

    const WIRE = [`${PLACE}
layout(location = 0) in vec4 aPlace;
out vec3 vView;
out vec2 vHigh;
void main() {
    gl_Position = project(aPlace.xyz, vView);
    vHigh = aPlace.zw;
}`, `${SHARED}
uniform vec4 uEye;
in vec3 vView;
in vec2 vHigh;
out vec4 colour;
void main() {
    float seen = clear(vView, vHigh.x, uEye.w) * vHigh.y;
    colour = vec4(.10 * seen, 0., 0., seen);
}`];

    const LAMP = [`${PLACE}
layout(location = 0) in vec4 aPlace;   // size in thousandths of the screen height, negative: a light that blinks
uniform float uPixels, uTime;
out float vPower;
void main() {
    vec3 view;
    gl_Position = project(aPlace.xyz, view);
    float beat = fract(uTime * .42 + fract(aPlace.x * .137 + aPlace.y * .071));
    vPower = aPlace.w < 0. ? exp(-beat * 4.5) + .12 : 1.;
    vPower *= exp(-view.z / 14000.) * smoothstep(.4, 2.2, uTime);
    gl_PointSize = max(2., abs(aPlace.w) * clamp(700. / view.z, .8, 1.6) * uPixels * .003);
}`, `#version 300 es
precision highp float;
in float vPower;
out vec4 colour;
void main() {
    float r = length(gl_PointCoord - .5) * 2.;
    float l = 1. - smoothstep(.16, .42, r) + .30 * pow(max(0., 1. - r), 2.);
    colour = vec4(0., l * vPower, 0., 0.);
}`];

    const SKY = [`#version 300 es
out vec2 vPlace;
void main() {
    vPlace = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.;
    gl_Position = vec4(vPlace * 2. - 1., .99999, 1.);
}`, `${SHARED}
uniform vec4 uEye;
uniform vec3 uPicture;  // width and height in screen heights, length of the lens
uniform vec2 uTown;     // where the sky glows over the towers, and how widely
in vec2 vPlace;
out vec4 colour;
void main() {
    vec2 p = vec2((vPlace.x - .5) * uPicture.x, vPlace.y * uPicture.y);
    float angle = uEye.w + atan(p.x, uPicture.z);
    float glow = exp(-pow((angle - uTown.x) / uTown.y, 2.));
    float high = cloud(vec2(angle * 3.4 + uTime * .008, p.y * 7. + uTime * .003));
    float l = mix(.345, .225, smoothstep(.0, .55, p.y)) + (high - .5) * mix(.06, .15, smoothstep(.05, .4, p.y));
    l += glow * .12 * exp(-p.y / .24);
    float wisp = cloud(vec2(angle * 6. - uTime * .010, 3. + uTime * .012));
    float mist = exp(-p.y / (.030 + .13 * wisp * (.7 + .6 * glow)));
    l = mix(l, .56 + .20 * glow, mist * .95);
    colour = vec4(l, 0., 0., 1.);
}`];

    window.City = (gl, name) => {
        const place = PLACES[name];

        const program = ([vertex, fragment]) => {
            const p = gl.createProgram();
            for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
                const shader = gl.createShader(type);
                gl.shaderSource(shader, source);
                gl.compileShader(shader);
                gl.attachShader(p, shader);
            }
            gl.linkProgram(p);
            return p;
        };
        const programs = [SOLID, WIRE, LAMP, SKY].map(program);
        const [solid, wire, lamp, sky] = programs.map(p => {
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'New York did not compile');
            const u = {};
            for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
                const { name } = gl.getActiveUniform(p, i);
                u[name] = gl.getUniformLocation(p, name);
            }
            return { p, u };
        });

        // sizes: number of values for each attribute of a corner
        const shape = (data, sizes, usage = gl.STATIC_DRAW) => {
            const array = gl.createVertexArray(), buffer = gl.createBuffer();
            const stride = sizes.reduce((a, b) => a + b);
            gl.bindVertexArray(array);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, data, usage);
            sizes.reduce((offset, size, i) => {
                gl.enableVertexAttribArray(i);
                gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4);
                return offset + size;
            }, 0);
            return { array, buffer, count: data.length / stride };
        };

        const { volumes, tops } = unpack();
        const parts = mesh();
        build(volumes, place, parts);
        const over = name === 'bridge' ? bridge(parts) : { wires: [], lamps: [] };
        for (const top of tops) if (top.seen & place.seen) over.lamps.push(...top.place.map((v, i) => v + (i === 2 ? 1.5 : 0)), -2.1);
        const solids = ({ corners, faces }) => {
            const made = shape(new Float32Array(corners), [3, 3, 2, 4]);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(faces), gl.STATIC_DRAW);
            return { array: made.array, count: faces.length };
        };
        const city = solids(parts);
        const small = mesh();
        ferry(small, place.ferry.heading);
        const boat = solids(small);
        const wires = shape(new Float32Array(over.wires), [4]);
        const lamps = shape(new Float32Array(over.lamps), [4]);
        const cars = name === 'bridge' && shape(new Float32Array(traffic.length * 4), [4], gl.DYNAMIC_DRAW);
        const nothing = gl.createVertexArray();

        const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
        const drawing = gl.createFramebuffer(), finished = gl.createFramebuffer(), texture = gl.createTexture();
        const colours = gl.createRenderbuffer(), depths = gl.createRenderbuffer();
        let width = 0, height = 0, picture = [1, 1, 1], heading = 0, calm = 1, last = [-1, 0, 0, 0];

        return {
            // width and height in pixels, w and h in screen heights, wide: shape of the whole screen
            resize(toWidth, toHeight, w, h, wide, narrow) {
                const [lens, across] = place.frame(wide, narrow);
                heading = place.tower * TURN - Math.atan((across - 0.5) * wide / lens);
                picture = [w, h, lens];
                calm = narrow ? 0.38 : 1;
                last = [-1, 0, 0, 0];
                if (width === toWidth && height === toHeight) return;
                width = toWidth;
                height = toHeight;
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, texture);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.bindFramebuffer(gl.FRAMEBUFFER, finished);
                gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
                gl.bindFramebuffer(gl.FRAMEBUFFER, drawing);
                for (const [buffer, format, attachment] of [[colours, gl.RGBA8, gl.COLOR_ATTACHMENT0], [depths, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
                    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
                    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
                    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, buffer);
                }
            },

            // look: pointer from -1 to 1, pan: how far the page has moved sideways, away: 1 far out on the water, 0 in place
            draw(time, look, pan, away) {
                const [side, front, turn] = place.path(time, look, pan, away, calm);
                // Thirty pictures a second are enough while the view hardly moves
                if (Math.abs(time - last[0]) < 0.03 && Math.abs(side - last[1]) + Math.abs(front - last[2]) + Math.abs(turn - last[3]) * 30 < 0.4) return;
                last = [time, side, front, turn];
                const s = Math.sin(heading), c = Math.cos(heading);
                const eye = [place.eye[0] + c * side + s * front, place.eye[1] - s * side + c * front, place.eye[2], heading + turn * TURN];
                const light = heading + place.light * TURN;

                gl.bindFramebuffer(gl.FRAMEBUFFER, drawing);
                gl.viewport(0, 0, width, height);
                gl.clearColor(0, 0, 0, 0);
                gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
                gl.enable(gl.DEPTH_TEST);
                const use = ({ p, u }) => {
                    gl.useProgram(p);
                    if (u.uEye) gl.uniform4f(u.uEye, ...eye);
                    if (u.uLens) gl.uniform2f(u.uLens, 2 * picture[2] / picture[0], 2 * picture[2] / picture[1]);
                    if (u.uTime) gl.uniform1f(u.uTime, time);
                    if (u.uMist) gl.uniform3f(u.uMist, ...place.mist);
                    if (u.uNoise) gl.uniform1i(u.uNoise, 1);
                    return u;
                };

                let u = use(solid);
                gl.uniform3f(u.uLight, Math.sin(light) * 0.97, Math.cos(light) * 0.97, 0.24);
                gl.enable(gl.CULL_FACE);
                gl.bindVertexArray(city.array);
                gl.drawElements(gl.TRIANGLES, city.count, gl.UNSIGNED_INT, 0);
                // The ferry: the same view, from where the boat is
                const { from, heading: way, speed, run, start } = place.ferry;
                const gone = (start + time * speed) % run;
                gl.uniform4f(u.uEye, eye[0] - from[0] - Math.sin(way * TURN) * gone, eye[1] - from[1] - Math.cos(way * TURN) * gone, 0.6, eye[3]);
                gl.bindVertexArray(boat.array);
                gl.drawElements(gl.TRIANGLES, boat.count, gl.UNSIGNED_INT, 0);
                gl.disable(gl.CULL_FACE);

                gl.enable(gl.BLEND);
                gl.depthMask(false);
                if (wires.count) {
                    use(wire);
                    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
                    gl.bindVertexArray(wires.array);
                    gl.drawArrays(gl.LINES, 0, wires.count);
                }
                u = use(lamp);
                gl.uniform1f(u.uPixels, height / picture[1]);
                gl.blendFunc(gl.ONE, gl.ONE);
                gl.bindVertexArray(lamps.array);
                gl.drawArrays(gl.POINTS, 0, lamps.count);
                if (cars) {
                    const whole = SPAN + 2 * LAND;
                    const data = traffic.flatMap(car => {
                        const s = (((car.from + car.speed * time) % whole) + whole) % whole - LAND;
                        return [...at(s, car.across, road(s) + 3.2), car.size];
                    });
                    gl.bindVertexArray(cars.array);
                    gl.bindBuffer(gl.ARRAY_BUFFER, cars.buffer);
                    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(data));
                    gl.drawArrays(gl.POINTS, 0, cars.count);
                }

                // the sky shows through the mist: it fills whatever the city has left open
                gl.disable(gl.DEPTH_TEST);
                u = use(sky);
                gl.uniform3f(u.uPicture, ...picture);
                gl.uniform2f(u.uTown, place.town[0] * TURN, place.town[1]);
                gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
                gl.bindVertexArray(nothing);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                gl.depthMask(true);
                gl.disable(gl.BLEND);

                gl.bindFramebuffer(gl.READ_FRAMEBUFFER, drawing);
                gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, finished);
                gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
                gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, texture);
                gl.generateMipmap(gl.TEXTURE_2D);
            }
        };
    };
})();
