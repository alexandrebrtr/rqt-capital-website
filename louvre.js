/* The Cour Napoléon of the Louvre at night, in three dimensions: the glass pyramid and the palace around it.
   scene.js lays the water over the picture made here: red = brightness, green = lights, alpha = what hides the sky.
   Metres from the middle of the pyramid: x towards the Pavillon de l'Horloge, y towards the Richelieu wing, z up. */
(() => {
    const TURN = Math.PI / 180;
    const NEAR = 4, FAR = 900;

    // eye: just above the water. frame: length of the lens in screen heights, and where the pyramid stands
    // across the screen, 0 to 1. light: where the soft light comes from.
    // path: metres to the side and ahead, extra turn in degrees; the camera keeps an eye on the pyramid while it moves
    const PLACES = {
        court: {
            eye: [-67, -33, 0.35], light: [-0.45, -0.84, 0.3],
            frame: (wide, narrow) => (narrow ? [0.5, 0.6] : [Math.min(1.05, Math.max(0.74, 0.53 * wide)), Math.min(0.77, 0.5 + 0.47 / wide)]),
            path: (time, look, pan, away) => [5 * Math.sin(time * 0.09) + look * 3 - pan * 7, -20 * away, pan * 9 + look * 0.8]
        },
        axis: {
            eye: [-95, 0, 0.35], light: [-0.95, 0, 0.3],
            frame: (wide, narrow) => (narrow ? [0.66, 0.5] : [Math.min(1.3, Math.max(1.04, 0.69 * wide)), 0.5]),
            path: (time, look, pan, away) => [6 * Math.sin(time * 0.09) + look * 5, -18 * away, look * 0.6]
        }
    };

    const random = (a, b = 0) => {
        const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return v - Math.floor(v);
    };

    // A list of faces. Each corner: place (3), direction of the face (3), position on the face (2),
    // kind of face, width of one bay, random number, spare (4)
    const SIZE = 12;
    const mesh = () => {
        const corners = [], faces = [];
        const face = (points, normal, cells, about) => {
            const first = corners.length / SIZE;
            points.forEach((p, i) => corners.push(...p, ...normal, ...cells[i], ...about));
            for (let i = 2; i < points.length; i++) faces.push(first, first + i - 1, first + i);
        };
        const flat = (points, about, cells = points.map(p => [0, p[2]])) => {
            const [a, b, c] = points;
            const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
            const normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
            const length = Math.hypot(...normal) || 1;
            face(points, normal.map(v => v / length), cells, about);
        };
        return { corners, faces, face, flat };
    };

    /* ---------- the palace ---------- */

    const ARCADE = 1, UPPER = 2, ROOF = 3, PAVILION = 4, PLAIN = 5, SCULPTED = 6, DOME = 7;

    const palace = ({ flat }) => {
        let seed = 0;
        // One side of the court, walked with the court on the right hand. s: along, o: towards the court, z: height
        const side = (from, to) => {
            const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
            const d = [(to[0] - from[0]) / length, (to[1] - from[1]) / length], n = [d[1], -d[0]];
            const at = (s, o, z) => [from[0] + d[0] * s + n[0] * o, from[1] + d[1] * s + n[1] * o, z];
            const front = (s0, s1, o0, o1, z0, z1, about, u0, u1) => flat(
                [at(s0, o0, z0), at(s1, o0, z0), at(s1, o1, z1), at(s0, o1, z1)], about, [[u0, z0], [u1, z0], [u1, z1], [u0, z1]]);
            const box = (s0, s1, o0, o1, z0, z1, about) => {
                const ring = [[s0, o1], [s1, o1], [s1, o0], [s0, o0]];
                ring.forEach((a, i) => {
                    const b = ring[(i + 1) % 4];
                    flat([at(...a, z0), at(...b, z0), at(...b, z1), at(...a, z1)], about);
                });
            };
            // a roof on four slopes: steps of [distance from the edge, height]
            const slopes = (s0, s1, o0, o1, steps, about) => {
                for (let i = 1; i < steps.length; i++) {
                    const [e, z] = steps[i - 1], [f, y] = steps[i];
                    const low = [[s0 + e, o1 - e], [s1 - e, o1 - e], [s1 - e, o0 + e], [s0 + e, o0 + e]];
                    const top = [[s0 + f, o1 - f], [s1 - f, o1 - f], [s1 - f, o0 + f], [s0 + f, o0 + f]];
                    low.forEach((a, k) => {
                        const b = low[(k + 1) % 4], wide = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, less = f - e;
                        flat([at(...a, z), at(...b, z), at(...top[(k + 1) % 4], y), at(...top[k], y)], about,
                            [[-wide, z], [wide, z], [wide - less, y], [less - wide, y]]);
                    });
                }
            };
            const statue = (s, o, z) => {
                const about = [SCULPTED, 1, random(++seed), 0], lean = (random(seed, 3) - 0.5) * 0.16;
                box(s - 0.5, s + 0.5, o - 0.5, o + 0.5, z, z + 0.7, [PLAIN, 1, 0.8, 0]);
                const rings = [[0.36, 0.7], [0.42, 1.3], [0.3, 1.9], [0.44, 2.55], [0.13, 2.8], [0.2, 2.98], [0.17, 3.22], [0.02, 3.34]];
                for (let i = 1; i < rings.length; i++) {
                    const [r, a] = rings[i - 1], [q, b] = rings[i];
                    for (let k = 0; k < 6; k++) {
                        const p = [k, k + 1].map(v => [Math.cos(v * Math.PI / 3), Math.sin(v * Math.PI / 3)]);
                        const spot = (j, radius, h) => at(s + p[j][0] * radius * 1.15 + lean * h, o - p[j][1] * radius, z + h);
                        flat([spot(1, r, a), spot(0, r, a), spot(0, q, b), spot(1, q, b)].reverse(), about);
                    }
                }
            };
            return {
                length,
                wing(s0, s1, bays) {
                    const about = kind => [kind, (s1 - s0) / bays, random(++seed), 0];
                    front(s0, s1, 0, 0, 0, 9.3, about(ARCADE), 0, bays);
                    front(s0, s1, -4.2, -4.2, 8, 22.7, about(UPPER), 0, bays);
                    front(s0, s1, -5, -7.6, 22.2, 28.6, about(ROOF), 0, bays);
                    front(s0, s1, -7.6, -10, 28.6, 30, about(PLAIN), 0, 0);
                    for (let i = 2; i < bays; i += 3) {
                        const s = s0 + (s1 - s0) * i / bays;
                        box(s - 1.5, s + 1.5, -9.6, -8.5, 28, 32.6, [PLAIN, 1, 0.4, 0]);
                        box(s - 1.7, s + 1.7, -9.8, -8.3, 32.6, 33, [PLAIN, 1, 0.85, 0]);
                    }
                    for (let i = 1; i < bays; i++) statue(s0 + (s1 - s0) * i / bays, -0.55, 9.3);
                },
                pavilion(s0, s1, { out = 3, wall = 28.2, top = 41, steep = 5.4 } = {}) {
                    const wide = s1 - s0, about = kind => [kind, wide, random(++seed), wall];
                    front(s0, s1, out, out, 0, wall, about(PAVILION), -wide / 2, wide / 2);
                    // the sides: one bay above the terrace of the wing, a bare wall below
                    for (const s of [s0, s1]) {
                        const face = (inner, z0, z1, kind) => {
                            const ring = [[inner, z0], [out, z0], [out, z1], [inner, z1]];
                            if (s === s1) ring.reverse();
                            flat(ring.map(([o, z]) => at(s, o, z)), kind, ring.map(([o, z]) => [o - (out - 4.2) / 2, z]));
                        };
                        face(-9, 0, 9.3, [PLAIN, 1, 0.55, 1]);
                        face(-9, 9.3, wall, [PAVILION, 22, random(++seed), wall]);
                    }
                    box(s0 - 0.5, s1 + 0.5, -10, out + 0.5, wall - 0.8, wall, [PLAIN, 1, 0.95, 0]);
                    const rise = top - wall;
                    slopes(s0 + 0.6, s1 - 0.6, -15, out - 0.6, [[0, wall], [0.13 * steep, wall + rise * 0.28], [0.34 * steep, wall + rise * 0.55],
                        [0.64 * steep, wall + rise * 0.8], [steep, top]], about(DOME));
                    box(s0 + 0.4 + steep, s1 - 0.4 - steep, -14.8 + steep, out - 0.4 - steep, top, top + 0.9, [PLAIN, 1, 0.9, 0]);
                    // the carved gable
                    const middle = (s0 + s1) / 2, r = wide * 0.24;
                    const gable = Array.from({ length: 15 }, (_, i) => [Math.cos(Math.PI * (1 - i / 14)) * -r, Math.sin(Math.PI * i / 14) * r * 0.66]);
                    flat(gable.reverse().map(([a, b]) => at(middle - a, out + 0.7, wall + b)).reverse(), [SCULPTED, 1, 0.5, 1], gable.map(([a, b]) => [a, b]).reverse());
                    for (const s of [s0 + 1, middle - r - 1.6, middle + r + 1.6, s1 - 1]) statue(s, out - 0.2, wall);
                }
            };
        };
        const wide = [[-66, -12, 10], [12, 64, 10], [88, 128, 7]], tall = [[-87, -66], [-12, 12], [64, 88]];
        const north = side([-87, 63], [128, 63]), south = side([128, -64.5], [-87, -64.5]), east = side([130, 63], [130, -64.5]);
        for (const [a, b, bays] of wide) {
            north.wing(a + 87, b + 87, bays);
            south.wing(128 - b, 128 - a, bays);
        }
        for (const [a, b] of tall) {
            north.pavilion(a + 87, b + 87);
            south.pavilion(128 - b, 128 - a);
        }
        // the oldest side, around the Pavillon de l'Horloge
        east.wing(0, 45, 8);
        east.wing(81, 127.5, 8);
        east.pavilion(45, 53.4, { out: 2.6, wall: 25.4, top: 32, steep: 3 });
        east.pavilion(72.6, 81, { out: 2.6, wall: 25.4, top: 32, steep: 3 });
        east.pavilion(53.4, 72.6, { out: 5, wall: 32.5, top: 47.5, steep: 6.4 });
    };

    /* ---------- the glass ---------- */

    // panes: how many along a slope. The corner values are the distances to the two sloping edges, 1 to 0
    const pyramid = ({ flat }, [x, y], half, height, panes, turn, base = 0) => {
        const corner = k => {
            const a = turn + Math.PI / 4 + k * Math.PI / 2, r = half * Math.SQRT2;
            return [x + Math.cos(a) * r, y + Math.sin(a) * r, base];
        };
        for (let k = 0; k < 4; k++) flat([corner(k), corner(k + 1), [x, y, height]], [panes, half, random(k, 21), 0], [[1, 0], [0, 1], [0, 0]]);
    };

    /* ---------- drawing ---------- */

    const SHARED = `#version 300 es
precision highp float;
uniform sampler2D uNoise;
uniform float uTime;
uniform vec4 uEye;    // place and heading
float smoothNoise(vec2 p) {
    vec2 i = floor(p), f = p - i;
    return texture(uNoise, (i + f * f * (3. - 2. * f) + .5) / 256.).r;
}
float cloud(vec2 p) { return smoothNoise(p) * .56 + smoothNoise(p * 2.1 + 17.) * .28 + smoothNoise(p * 4.3 + 41.) * .16; }
float hash(vec2 p) {
    vec3 q = fract(p.xyx * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
// How much of a point still shows through the mist
float clear(vec3 view, float high) {
    float angle = uEye.w + atan(view.x, view.z);
    float wisp = cloud(vec2(angle * 9. + view.z * .02 - uTime * .02, view.z * .016 + uTime * .03));
    return exp(-view.z / 1150. - view.z / 420. * exp(-max(high, 0.) / (2.2 + 9. * wisp)));
}`;

    const VERTEX = `#version 300 es
precision highp float;
uniform vec4 uEye;
uniform vec2 uLens;
layout(location = 0) in vec3 aPlace;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aSpot;
layout(location = 3) in vec4 aAbout;
out vec3 vView, vPlace;
out vec2 vSpot;
flat out vec3 vNormal;
flat out vec4 vAbout;
void main() {
    vec3 d = aPlace - uEye.xyz;
    float s = sin(uEye.w), c = cos(uEye.w);
    vView = vec3(d.x * c - d.y * s, d.z, d.x * s + d.y * c);
    vPlace = aPlace;
    vSpot = aSpot;
    vNormal = aNormal;
    vAbout = aAbout;
    gl_Position = vec4(vView.x * uLens.x, vView.y * uLens.y - vView.z,
        vView.z * ${((FAR + NEAR) / (FAR - NEAR)).toFixed(8)} - ${(2 * FAR * NEAR / (FAR - NEAR)).toFixed(6)}, vView.z);
}`;

    const STONE = `${SHARED}
uniform vec3 uLight;
in vec3 vView, vPlace;
in vec2 vSpot;
flat in vec3 vNormal;
flat in vec4 vAbout;
out vec4 colour;
float band(float v, float a, float b, float w) { return smoothstep(a - w, a + w, v) - smoothstep(b - w, b + w, v); }
float rect(vec2 p, vec2 c, vec2 h, vec2 w) {
    vec2 d = 1. - smoothstep(h - w, h + w, abs(p - c));
    return d.x * d.y;
}
// an opening with a round top
float arch(vec2 p, float r, float low, float spring, vec2 w) {
    float a = p.y < spring ? abs(p.x) : length(p - vec2(0., spring));
    return (1. - smoothstep(r - w.x, r + w.x, a)) * smoothstep(low - w.y, low + w.y, p.y);
}
// a moulding that runs along the front: light on top, its shadow below
float mould(float z, float at, float tall, float w) { return band(z, at, at + tall, w) - .8 * band(z, at - tall * .7, at, w); }
// a tall window with its frame and its gable: x = change of the stone, y = the glass
vec2 window(vec2 p, vec2 c, vec2 h, float gable, vec2 w) {
    float frame = rect(p, c, h + vec2(.42, .34), w), glass = rect(p, c, h, w);
    float bars = max(rect(vec2(p.x, 0.), vec2(0.), vec2(.05, 1.), w), rect(vec2(0., p.y), vec2(0., c.y + h.y * .36), vec2(1., .06), w));
    vec2 q = p - vec2(0., c.y + h.y + .5);
    float slope = gable > .5 ? 1.25 - abs(q.x) * .74 : sqrt(max(0., 3.3 - q.x * q.x)) - .55;
    float top = step(abs(q.x), 1.75) * smoothstep(-w.y, w.y, q.y) * (1. - smoothstep(-w.y, w.y, q.y - slope));
    float inner = step(abs(q.x), 1.3) * smoothstep(-w.y, w.y, q.y - .2) * (1. - smoothstep(-w.y, w.y, q.y - slope + .32));
    return vec2(frame * .28 + top * .55 - inner * .5, glass * (1. - bars * .8));
}
void main() {
    float kind = vAbout.x, seed = vAbout.z, z = vSpot.y;
    vec3 n = normalize(vNormal);
    float key = .5 + .5 * dot(n, uLight);
    float wear = cloud(vec2(dot(vPlace.xy, vec2(.31, .37)), vPlace.z * .5) * 1.7);
    float l = (.13 + .27 * key * key) * (.86 + .28 * wear);
    float lights = 0., on = smoothstep(.5, 2.6, uTime);
    float bay = vAbout.y, u = vSpot.x;
    if (kind == ${ARCADE}. || kind == ${UPPER}. || kind == ${ROOF}.) {
        float id = floor(u);
        vec2 p = vec2((u - id - .5) * bay, z), w = max(vec2(fwidth(u) * bay, fwidth(z)) * .7, .012);
        float edge = bay * .5 - abs(p.x);                              // distance to the edge of the bay
        if (kind == ${ARCADE}.) {
            float open = arch(p, 1.55, .3, 4.7, w), ring = arch(p, 1.98, .3, 4.7, w) - open;
            float pier = 1. - smoothstep(.5 - w.x, .5 + w.x, edge);
            l *= 1. + .30 * ring + .30 * pier - .45 * band(edge, .5, .64, w.x);
            l *= 1. + .75 * mould(z, 7.35, .55, w.y) + .5 * mould(z, 4.55, .3, w.y) * (1. - open) * (1. - ring);
            float posts = .5 + .5 * cos(u * bay * 14.);
            l *= mix(1., mix(.45, 1.25, mix(posts, .5, smoothstep(.1, .3, w.x))), band(z, 8.2, 8.95, w.y) * step(.5, edge));
            l *= 1. + .5 * band(z, 8.95, 9.3, w.y);
            l *= .72 + .75 * exp(-z / 2.4);
            // the lit gallery behind the arches, really deeper than the front
            vec3 ray = normalize(vPlace - uEye.xyz);
            vec2 into = vec2(dot(ray.xy, vec2(-n.y, n.x)), ray.z) / max(.12, -dot(ray, n)) * 3.8;
            vec2 q = vec2(u * bay, z) + into;
            float at = (fract(q.x / bay) - .5) * bay;
            float lamp = exp(-length(vec2(at, (q.y - 5.2) * .8)) / 1.9);
            float door = arch(vec2(at, q.y), .95, 0., 3.1, w * 1.5);
            float glow = (.24 + 1.05 * lamp) * (1. - .55 * door) * (.75 + .5 * hash(vec2(id, seed * 91.)));
            float come = smoothstep(0., .6, uTime - .6 - 1.8 * hash(vec2(id, seed * 57.)));
            l = mix(l, .05 + glow * .16 * come, open);
            lights += open * glow * .46 * come;
            l += (1. - open) * ring * .10 * come;
        } else if (kind == ${UPPER}.) {
            float pier = 1. - smoothstep(.42 - w.x, .42 + w.x, edge), low = band(z, 8., 16.4, w.y), high = band(z, 17.8, 20.9, w.y);
            l *= 1. + .34 * pier * (low + high) - .4 * band(edge, .42, .56, w.x) * (low + high);
            vec2 a = window(p, vec2(0., 12.), vec2(.92, 2.15), mod(id, 2.), w), b = window(p, vec2(0., 19.35), vec2(.72, .95), 9., w);
            b.x *= step(z, 20.7) * step(17.8, z);
            a.x *= step(z, 16.4);
            l *= 1. + a.x * 1.1 + b.x * .8;
            float glass = max(a.y, b.y);
            float h = hash(vec2(id + seed * 311., floor(z / 17.)));
            float lit = step(h, .36) * smoothstep(0., .8, uTime - 1.2 - 4. * fract(h * 17.));
            l = mix(l, .055 + .05 * smoothstep(9., 14., z), glass);
            lights += glass * lit * (.13 + .22 * fract(h * 31.));
            l *= 1. + .75 * mould(z, 17.05, .6, w.y) + .85 * mould(z, 21.05, .6, w.y);
            float posts = .5 + .5 * cos(u * bay * 14.);
            l *= mix(1., mix(.4, 1.2, mix(posts, .5, smoothstep(.1, .3, w.x))), band(z, 21.7, 22.4, w.y));
            l *= .66 + .85 * exp(-max(0., z - 8.6) / 4.2);             // lamps on the terrace shine up the wall
        } else {
            l = (.10 + .05 * key) * (.9 + .2 * wear) * (1. + .25 * smoothstep(26., 28.6, z));
            l *= 1. - .16 * (1. - smoothstep(.05, .2, w.y)) * step(.8, fract(z * 2.2));
            vec2 q = vec2(p.x, z - 22.);
            float body = max(rect(q, vec2(0., 1.75), vec2(1.12, 1.75), w), 0.), cap = (1. - smoothstep(1.3 - w.x, 1.3 + w.x, length((q - vec2(0., 3.4)) * vec2(1., 1.25)))) * step(3.4, q.y);
            float stone = max(body, cap), glass = arch(q, .62, .5, 2.6, w);
            l = mix(l, (.12 + .22 * key) * (1. + .5 * cap), stone);
            float h = hash(vec2(id + 9., seed * 131.));
            l = mix(l, .05, glass);
            lights += glass * step(h, .22) * .26 * on;
        }
    } else if (kind == ${PAVILION}.) {
        float wall = vAbout.w, k = min(1., bay / 22.);
        vec2 p = vec2(u / k, z), w = max(vec2(fwidth(u) / k, fwidth(z)) * .7, .012);
        float x = abs(p.x), top = wall - 28.2;
        float col = 0., shade = 0.;                                     // engaged columns, in pairs
        for (int i = 0; i < 4; i++) {
            float c = i == 0 ? 3.7 : i == 1 ? 4.9 : i == 2 ? 9.3 : 10.4;
            float d = (p.x - sign(p.x) * c) / .43;
            float inside = 1. - smoothstep(1. - w.x / .43, 1. + w.x / .43, abs(d));
            col = max(col, inside);
            shade += inside * (.55 * sqrt(max(0., 1. - d * d)) - .22 * d);
            shade -= .4 * (1. - inside) * exp(-pow((abs(d) - 1.1) / .35, 2.));
        }
        float floors = band(z, .6, 7., w.y) + band(z, 8.6, 16.4, w.y) + band(z, 18., 25.6, w.y);
        l *= 1. + shade * floors;
        float gate = arch(p, 2.35, .2, 4.4, w), sides = arch(vec2(x - 7.1, z), 1.25, .3, 4.5, w);
        vec2 a = window(p, vec2(0., 12.), vec2(1.25, 2.3), 0., w), b = window(vec2(x - 7.1, z), vec2(0., 12.), vec2(.9, 2.1), 1., w);
        vec2 c = window(p, vec2(0., 21.4), vec2(1.2, 1.9), 1., w), e = window(vec2(x - 7.1, z), vec2(0., 21.4), vec2(.85, 1.7), 0., w);
        l *= 1. + (a.x + b.x) * step(z, 16.4) + (c.x + e.x) * step(17.8, z) * step(z, 25.6);
        float glass = max(max(a.y, b.y), max(c.y, e.y));
        float h = hash(vec2(floor(p.x / 3.5 + .5) + seed * 211., floor(z / 9.)));
        l = mix(l, .055, max(glass, max(gate, sides)));
        lights += glass * step(h, .5) * (.12 + .2 * fract(h * 31.)) * on;
        lights += (gate * .55 + sides * .42) * (.35 + .65 * exp(-abs(z - 5.) / 2.2)) * on;
        l *= 1. + .8 * mould(z, 7.4, .6, w.y) + .8 * mould(z, 17.05, .7, w.y) + .9 * mould(z, 26.3, .7, w.y);
        l *= .70 + .55 * exp(-z / 2.6) + .60 * step(8.4, z) * exp(-max(0., z - 8.4) / 4.5) + .5 * step(18., z) * exp(-max(0., z - 18.) / 5.);
    } else if (kind == ${DOME}.) {
        vec2 w = max(vec2(fwidth(u), fwidth(z)) * .7, .012);
        float wall = vAbout.w;
        l = (.10 + .07 * key) * (.9 + .2 * wear);
        l *= 1. - .16 * (1. - smoothstep(.05, .2, w.y)) * step(.8, fract(z * 2.2));
        vec2 q = vec2(u, z - wall - 5.4);
        float r = length(q * vec2(1., .92)), frame = 1. - smoothstep(1.7 - w.x, 1.7 + w.x, r), eye = 1. - smoothstep(1.02 - w.x, 1.02 + w.x, r);
        l = mix(l, .15 + .26 * key, frame * step(9., bay));
        l = mix(l, .05, eye * step(9., bay));
        lights += eye * step(9., bay) * .34 * on;
    } else if (kind == ${SCULPTED}.) {
        float carve = cloud(vec2(dot(vPlace.xy, vec2(1.)), vPlace.z) * 2.3 + seed * 40.);
        l = (.17 + .34 * key * key) * (.62 + .85 * carve);
        if (vAbout.w > .5) l *= 1.15;
    } else {
        l *= .55 + .75 * seed;
        if (vAbout.w > .5) {
            float w = max(fwidth(z), .012);
            l *= 1. + .8 * mould(z, 7.4, .6, w) + .8 * mould(z, 17.05, .7, w);
        }
    }
    float seen = clear(vView, vPlace.z);
    colour = vec4(l * seen, lights * seen, 0., seen);
}`;

    const GLASS = `${SHARED}
uniform float uPart;      // 1: the skin, .5: the frame inside
in vec3 vView, vPlace;
in vec2 vSpot;
flat in vec3 vNormal;
flat in vec4 vAbout;
out vec4 colour;
void main() {
    float panes = vAbout.x, up = 1. - vSpot.x - vSpot.y;
    vec3 ray = normalize(vPlace - uEye.xyz);
    float facing = -dot(ray, normalize(vNormal)), outside = step(0., facing);
    vec2 g = vSpot * panes, w = fwidth(g) * .75, f = abs(fract(g - .5) - .5);
    vec2 thin = 1. - smoothstep(vec2(.022), vec2(.022) + w, f);
    thin *= min(vec2(1.), .06 / w + .25);                              // far away, thinner instead of flickering
    float line = max(thin.x, thin.y);
    float rim = 1. - smoothstep(.05, .05 + max(w.x, w.y) * 1.2, min(min(g.x, g.y), up * panes * .8));
    vec2 id = floor(g);
    float h = hash(id + vAbout.z * 37.), come = smoothstep(0., .9, uTime - .5 - 2.1 * up - .7 * h);
    float breath = .88 + .12 * sin(uTime * .7 + h * 6.28 + up * 5.);
    float glow = (.05 + .40 * pow(1. - up, 1.7)) * (.72 + .56 * h) * breath * come;
    float edge = pow(1. - abs(facing), 3.);
    float body = uPart > .75 ? mix(.16, .34, outside) + .3 * edge : .0;
    float shine = uPart > .75 ? outside * (.05 + .16 * h * edge + .10 * smoothstep(.2, .9, up)) : 0.;
    float bright = line * mix(.34, .60, outside) * (uPart > .75 ? 1. : .55) + rim * mix(.30, .72, outside) * step(.75, uPart);
    float cover = clamp(max(body, max(line * (uPart > .75 ? .85 : .5), rim * step(.75, uPart))), 0., 1.);
    float light = glow * (uPart > .75 ? mix(.16, .22, outside) : .06);
    float seen = clear(vView, vPlace.z) * (panes < 6. ? .72 : 1.);     // the small ones stay discreet
    colour = vec4((bright * (.55 + .45 * come) + shine + body * .16 + glow * mix(.40, .78, outside) * step(.75, uPart)) * seen, light * seen, 0., cover * mix(1., seen, .4));
}`;

    const SKY = [`#version 300 es
out vec2 vPlace;
void main() {
    vPlace = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.;
    gl_Position = vec4(vPlace * 2. - 1., .99999, 1.);
}`, `${SHARED}
uniform vec3 uPicture;  // width and height in screen heights, length of the lens
in vec2 vPlace;
out vec4 colour;
void main() {
    vec2 p = vec2((vPlace.x - .5) * uPicture.x, vPlace.y * uPicture.y);
    float angle = uEye.w + atan(p.x, uPicture.z);
    float glow = exp(-pow((angle - ${(88 * TURN).toFixed(4)}) / .62, 2.));
    float high = cloud(vec2(angle * 3.1 + uTime * .010, p.y * 7. + uTime * .004));
    float l = mix(.335, .215, smoothstep(.0, .55, p.y)) + (high - .5) * mix(.06, .15, smoothstep(.05, .4, p.y));
    l += glow * .10 * exp(-p.y / .26);
    colour = vec4(l, 0., 0., 1.);
}`];

    // width and height of the picture are in screen heights. over: what stands in front of everything, drawn last
    const GREAT = [17.7, 21.65];      // the great pyramid: half a side, height
    window.Louvre = (gl, name, over) => {
        const place = PLACES[name];

        const programs = [[VERTEX, STONE], [VERTEX, GLASS], SKY].map(sources => {
            const p = gl.createProgram();
            sources.forEach((source, i) => {
                const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
                gl.shaderSource(shader, source);
                gl.compileShader(shader);
                gl.attachShader(p, shader);
            });
            gl.linkProgram(p);
            return p;
        });
        const [stone, glass, sky] = programs.map(p => {
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
                throw new Error(gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p) || 'The Louvre did not compile');
            }
            const u = {};
            for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
                const { name } = gl.getActiveUniform(p, i);
                u[name] = gl.getUniformLocation(p, name);
            }
            return { p, u };
        });

        const solid = fill => {
            const parts = mesh();
            fill(parts);
            const array = gl.createVertexArray();
            gl.bindVertexArray(array);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(parts.corners), gl.STATIC_DRAW);
            [3, 3, 2, 4].reduce((offset, size, i) => {
                gl.enableVertexAttribArray(i);
                gl.vertexAttribPointer(i, size, gl.FLOAT, false, SIZE * 4, offset * 4);
                return offset + size;
            }, 0);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(parts.faces), gl.STATIC_DRAW);
            return { array, count: parts.faces.length };
        };
        const walls = solid(palace);
        const small = solid(parts => {
            for (const spot of [[46, 0], [0, 45.5], [0, -45.5]]) pyramid(parts, spot, 4, 5, 5, Math.PI / 4);
        });
        const skin = solid(parts => pyramid(parts, [0, 0], ...GREAT, 18, 0));
        const frame = solid(parts => pyramid(parts, [0, 0], 16.4, 20.1, 9, 0));
        const nothing = gl.createVertexArray();

        const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
        const drawing = gl.createFramebuffer(), finished = gl.createFramebuffer(), texture = gl.createTexture();
        const colours = gl.createRenderbuffer(), depths = gl.createRenderbuffer();
        const far = Math.hypot(place.eye[0], place.eye[1]);
        let width = 0, height = 0, picture = [1, 1, 1], heading = 0, last = [-1, 0, 0, 0];

        return {
            // width and height in pixels, w and h in screen heights, wide: shape of the whole screen
            resize(toWidth, toHeight, w, h, wide, narrow, zoom) {
                const [length, across] = place.frame(wide, narrow), lens = length * zoom;
                heading = Math.atan2(-place.eye[0], -place.eye[1]) - Math.atan((across - 0.5) * wide / lens);
                picture = [w, h, lens];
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

            // look: pointer from -1 to 1, pan: how far the page has moved sideways, away: 1 farther back, 0 in place
            draw(time, look, pan, away) {
                const [side, front, turn] = place.path(time, look, pan, away);
                // Thirty pictures a second are enough while the view hardly moves
                if (Math.abs(time - last[0]) < 0.03 && Math.abs(side - last[1]) + Math.abs(front - last[2]) + Math.abs(turn - last[3]) < 0.02) return;
                last = [time, side, front, turn];
                const s = Math.sin(heading), c = Math.cos(heading);
                const eye = [place.eye[0] + c * side + s * front, place.eye[1] - s * side + c * front, place.eye[2],
                    heading + turn * TURN - Math.atan(side / far) * 0.86];

                gl.bindFramebuffer(gl.FRAMEBUFFER, drawing);
                gl.viewport(0, 0, width, height);
                gl.clearColor(0, 0, 0, 0);
                gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
                const use = ({ p, u }) => {
                    gl.useProgram(p);
                    gl.uniform4f(u.uEye, ...eye);
                    gl.uniform1f(u.uTime, time);
                    gl.uniform1i(u.uNoise, 1);
                    if (u.uLens) gl.uniform2f(u.uLens, 2 * picture[2] / picture[0], 2 * picture[2] / picture[1]);
                    return u;
                };
                const show = ({ array, count }) => {
                    gl.bindVertexArray(array);
                    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
                };

                gl.enable(gl.DEPTH_TEST);
                gl.enable(gl.CULL_FACE);
                gl.cullFace(gl.BACK);
                gl.uniform3f(use(stone).uLight, ...place.light);
                show(walls);

                // glass: what is behind first
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
                gl.depthMask(false);
                const part = use(glass).uPart;
                for (const [shape, value, hidden] of [[small, 1, gl.FRONT], [small, 1, gl.BACK], [skin, 1, gl.FRONT],
                    [frame, 0.5, gl.FRONT], [frame, 0.5, gl.BACK], [skin, 1, gl.BACK]]) {
                    gl.uniform1f(part, value);
                    gl.cullFace(hidden);
                    show(shape);
                }
                gl.disable(gl.CULL_FACE);

                // the sky fills whatever the palace and the mist have left open
                gl.disable(gl.DEPTH_TEST);
                gl.uniform3f(use(sky).uPicture, ...picture);
                gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
                gl.bindVertexArray(nothing);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                gl.depthMask(true);
                gl.disable(gl.BLEND);
                over?.draw(picture);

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

    // How high the letters must float to clear the pyramid, in screen heights. 0: they stand beside it
    window.Louvre.clear = (name, wide, narrow, zoom) => {
        if (name !== 'axis' && zoom === 1 && !narrow) return 0;
        const { eye, frame } = PLACES[name], [lens, across] = frame(wide, narrow);
        return GREAT[1] / Math.hypot(eye[0], eye[1]) * Math.hypot(lens * zoom, (across - 0.5) * wide) + 0.02;
    };
})();
