/* The two scenes: the letters R Q T in pearls, held above the water in front of New York.
   city.js draws the skyline, then one full-screen shader adds the pearls and the broken reflection. */
(() => {
    // Each letter is a string of pearls, one unit apart
    const line = (from, to, count) => Array.from({ length: count }, (_, i) => {
        const f = count > 1 ? i / (count - 1) : 0;
        return [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f];
    });
    const arc = (cx, cy, r, from, to, count) => Array.from({ length: count }, (_, i) => {
        const a = (from + (to - from) * i / (count - 1)) * Math.PI / 180;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
    const R = [...line([0, 2], [0, -2], 5), [1, 2], ...arc(1.9, 1, 1, 85, -85, 4), [1, 0], [2.42, -0.98], [2.94, -1.92]];
    const Q = [...arc(0, 0, 2, 15, 345, 12), [0.68, -0.68], [2.16, -2.16]];
    const T = [...line([-2, 2], [2, 2], 5), ...line([0, 1], [0, -2], 4)];
    const pearls = [[R, -7.15], [Q, -0.45], [T, 5.15]]
        .flatMap(([letter, shift]) => letter.map(([x, y]) => ({ x: x + shift, y })));

    // Fixed random numbers, so that every visit looks the same
    let s = 11;
    const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const p of pearls) {
        const a = random() * Math.PI * 2;
        Object.assign(p, {
            phase: random() * 6.28,
            far: [Math.cos(a) * (5 + random() * 9), 2 + Math.sin(a) * 5 + random() * 5, (random() - 0.3) * 9],
            wait: (p.x + 7) * 0.045 + random() * 0.35
        });
    }

    const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
    const FRAGMENT = `
precision highp float;
uniform vec2 uSize;        // canvas in pixels
uniform float uHorizon;    // height of the waterline, from the bottom, 0 to 1
uniform float uTime;
uniform vec2 uView;        // width and height of the picture of the city, in screen heights
uniform sampler2D uMap, uNoise;
uniform vec4 uBox;         // where the pearls are: left, bottom, right, top
uniform vec4 uPearl[${pearls.length}]; // x, y from the waterline, radius, turn of the light

vec3 tone(float l) {
    vec3 c = mix(vec3(.028, .036, .036), vec3(.255, .298, .290), smoothstep(0., .42, l));
    c = mix(c, vec3(.640, .705, .690), smoothstep(.34, .74, l));
    return mix(c, vec3(.965, .992, .984), smoothstep(.70, 1., l));
}
vec2 land(vec2 p, float blur) {                                       // brightness, lights
    return texture2D(uMap, vec2(p.x / uView.x + .5, p.y / uView.y), blur).rg;
}
float pearl(vec3 n, float turn) {
    float c = cos(turn), s = sin(turn);
    vec3 m = vec3(mat2(c, -s, s, c) * n.xy, n.z);
    float key = clamp(dot(m, vec3(-.36, .76, .54)) * .5 + .5, 0., 1.);
    float l = .07 + .80 * key * key * (.35 + .65 * key);              // soft light from above
    vec3 r = vec3(2. * n.z * n.xy, 2. * n.z * n.z - 1.);              // what a polished ball sees
    float up = smoothstep(-.34, .30, r.y);
    vec2 seen = texture2D(uMap, vec2(.5 + r.x * .42, abs(r.y) * .7 + .05), 2.).rg;
    l = mix(l, mix(.07, seen.x * 1.15 + seen.y, up), .30);
    l += .30 * smoothstep(.70, 1., key);                              // sheen
    l += (.10 + .35 * smoothstep(.2, 1., -n.y)) * pow(1. - n.z, 2.5); // edge, lit by the water below
    return clamp(l, .02, 1.);
}
vec2 scene(vec2 p, vec2 l, float soft, float drop) {                  // the pearls over a landscape l
    vec2 q = p - vec2(0., drop);
    if (q.x < uBox.x || q.y < uBox.y || q.x > uBox.z || q.y > uBox.w) return l;
    for (int i = 0; i < ${pearls.length}; i++) {
        vec4 b = uPearl[i];
        vec2 d = (q - b.xy) / b.z;
        float r = dot(d, d);
        if (r < 1.) {
            r = sqrt(r);
            l = mix(l, vec2(pearl(vec3(d, sqrt(1. - r * r)), b.w), 0.), 1. - smoothstep(1. - soft / b.z, 1., r));
        }
    }
    return l;
}
float dust(vec2 p, float cells) {
    vec2 g = p * cells, id = floor(g);
    vec4 h = texture2D(uNoise, (id + .5) / 256.);
    vec4 k = texture2D(uNoise, (id + vec2(37.5, 91.5)) / 256.);
    vec2 o = .5 + .32 * vec2(sin(uTime * (.2 + h.r * .3) + h.g * 40.), cos(uTime * (.15 + h.b * .3) + h.r * 40.));
    float size = mix(.018, .05, k.r * k.r);
    float seen = step(.60, k.g) * (.35 + .65 * sin(uTime * (.4 + h.b) + k.b * 40.) * .5 + .325);
    return seen * (1. - smoothstep(size * .3, size, length(g - id - o)));
}
void main() {
    float px = 1. / uSize.y;
    vec2 p = vec2((gl_FragCoord.x - .5 * uSize.x) * px, gl_FragCoord.y * px - uHorizon);
    vec2 l;
    if (p.y > 0.) {
        l = land(p, 0.);
        l.y += land(p, 3.).y * .45 + land(p, 5.).y * .7;              // glow around the lights
        l = scene(p, l, 1.6 * px, 0.);
    } else {
        float d = -p.y;
        float z = .055 / (d + .010);                                  // distance of this patch of water
        vec2 w = vec2(p.x * z * .20, z * 1.15);
        vec2 n1 = texture2D(uNoise, w * vec2(.55, .42) + vec2(uTime * .0045, uTime * .012)).rg - .5;
        vec2 n2 = texture2D(uNoise, w * vec2(1.45, 1.25) + vec2(-uTime * .007, uTime * .021)).gb - .5;
        vec2 n3 = texture2D(uNoise, w * vec2(3.6, 3.3) + vec2(uTime * .012, uTime * .033)).br - .5;
        vec2 n = n1 * 1.15 + n2 * .75 + n3 * .34;
        float swell = .010 + .30 * d;
        vec2 m = vec2(p.x + n.x * swell * .30, d + n.y * swell * 1.15);
        m.y = max(m.y, 0.);
        l = land(m, 0.);
        float trail = 0.;                                             // each light draws a long broken line
        for (int i = 0; i < 4; i++) trail += land(vec2(m.x, m.y * (.5 + .46 * float(i))), 1.8).y;
        l.y = l.y * .4 + trail * 2.2;
        l = scene(m, l, 3. * px, -.030);
        float keep = mix(.80, .46, smoothstep(0., .40, d));
        l.x = l.x * keep + (n.y * .10 + n3.x * .05) * smoothstep(.0, .05, d) * exp(-d * 5.);
        l.y *= keep;
        l.x = mix(l.x, land(vec2(p.x, .004), 0.).x * .55, exp(-d * 230.) * .8); // the shore itself
    }
    float band = exp(-pow(p.y / .15, 2.));
    vec3 c = tone(l.x);
    c += vec3(.975, .995, .915) * l.y * (1. - .5 * c.g);
    c += vec3(.90, 1., .97) * dust(p + 3.7, 15.) * .55 * band;
    c *= 1. - .55 * smoothstep(.12, uHorizon + .02, -p.y);            // the near water falls to black
    c += (texture2D(uNoise, gl_FragCoord.xy / 256.).a - .5) * .018;   // grain, against banding
    gl_FragColor = vec4(c, 1.);
}`;

    const texels = Uint8Array.from({ length: 256 * 256 * 4 }, () => random() * 255);

    // Returns null when WebGL 2 is not available. onfail: the scene could not be drawn after all
    window.Skyline = (canvas, { place, still = false, onready, onfail }) => {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
        if (!gl) return null;

        let ready = false, scale = 1, program, triangle, city, u;

        const setup = () => {
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, texels);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

            program = gl.createProgram();
            for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
                const shader = gl.createShader(type);
                gl.shaderSource(shader, source);
                gl.compileShader(shader);
                gl.attachShader(program, shader);
            }
            gl.linkProgram(program);
            city = City(gl, place);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('The scene did not compile');
            gl.useProgram(program);
            triangle = gl.createVertexArray();
            gl.bindVertexArray(triangle);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
            const corner = gl.getAttribLocation(program, 'a');
            gl.enableVertexAttribArray(corner);
            gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
            const names = ['uSize', 'uHorizon', 'uTime', 'uView', 'uPearl', 'uBox', 'uMap', 'uNoise'];
            u = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
            gl.uniform1i(u.uMap, 0);
            gl.uniform1i(u.uNoise, 1);
            ready = true;
            resize(scale);
            onready?.();
        };
        const begin = () => {
            try {
                setup();
            } catch (error) {
                console.warn('The animated scene is not available:', error);
                onfail?.();
            }
        };
        // Phones may take the graphics memory back while the page is in the background
        canvas.addEventListener('webglcontextlost', event => {
            event.preventDefault();
            ready = false;
        });
        canvas.addEventListener('webglcontextrestored', begin);

        let w = 0, h = 0, unit = 0, middle = 0, centre = 0, horizon = 0.38, space = {};
        const data = new Float32Array(pearls.length * 4);

        // room: the free part of the canvas for the letters, in CSS pixels
        const resize = (to, room = space) => {
            scale = to;
            space = room;
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = Math.round(w * scale);
            canvas.height = Math.round(h * scale);
            const wide = w / h;
            const narrow = wide < 0.9;
            horizon = narrow ? 0.44 : 0.38;
            // All lengths are in screen heights, up from the waterline. The word is 16.6 steps wide and 6.2 high
            const { left = 0, top = 0, bottom = h } = room;
            const roof = 1 - horizon - top / h, floor = 1 - horizon - bottom / h;
            unit = Math.min(0.054, (narrow ? 0.054 : 0.031) * wide, (w - left) / h / 16.6, (roof - floor) / 6.2);
            middle = left / 2 / h;
            centre = Math.min(roof - unit * 3.1, Math.max(floor + unit * 3.1, (1 - horizon) * (narrow ? 0.52 : 0.43)));
            if (!ready) return;
            const view = [wide * 1.06, 1 - horizon];
            city.resize(Math.round(canvas.height * view[0]), Math.round(canvas.height * view[1]), ...view, wide, narrow);
            gl.useProgram(program);
            gl.uniform2f(u.uSize, canvas.width, canvas.height);
            gl.uniform2f(u.uView, ...view);
            gl.uniform1f(u.uHorizon, horizon);
        };

        // time in seconds, look: pointer from -1 to 1, leave: 0 while reading, 1 when the scene is gone,
        // pan: how far the page has moved sideways, in screens
        const draw = (time, look, leave, pan) => {
            if (!ready || !canvas.width) return;
            const yaw = look[0] * 0.34 + (still ? 0.2 : 0.2 * Math.sin(time * 0.31));
            const pitch = look[1] * 0.16;
            const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
            const sorted = pearls.map(p => {
                const t = still ? 1 : Math.min(1, Math.max(0, (time - 0.25 - p.wait) / 1.9));
                const away = (1 - t) ** 4 + leave * leave * 1.25;
                const x = p.x + p.far[0] * away;
                const y = p.y + p.far[1] * away + (still ? 0 : 0.07 * Math.sin(time * 0.8 + p.phase));
                const z0 = p.far[2] * away;
                const x1 = x * cy + z0 * sy, z1 = z0 * cy - x * sy;
                const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
                const size = 15 / Math.max(3, 15 - z2);
                return [x1 * size, y1 * size, 0.445 * size * Math.min(1, t * 3), z2, p.phase];
            }).sort((p, q) => p[3] - q[3]);
            const box = [9, 9, -9, -9];
            sorted.forEach((p, i) => {
                const x = middle + p[0] * unit, y = centre + p[1] * unit, r = Math.max(1e-4, p[2] * unit);
                data.set([x, y, r, Math.sin(p[4]) * 0.35 + yaw * 0.5], i * 4);
                box[0] = Math.min(box[0], x - r);
                box[1] = Math.min(box[1], y - r);
                box[2] = Math.max(box[2], x + r);
                box[3] = Math.max(box[3], y + r);
            });
            const now = still ? 40 : time;
            city.draw(now, look[0], pan, Math.max(leave, (1 - Math.min(1, now / 5)) ** 3));
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.useProgram(program);
            gl.bindVertexArray(triangle);
            gl.uniform4fv(u.uPearl, data);
            gl.uniform4f(u.uBox, ...box);
            gl.uniform1f(u.uTime, now);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        begin();
        return { resize, draw, get ready() { return ready; } };
    };
})();
