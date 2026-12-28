/* The two scenes: the letters RQT (logo.js) above the water, in front of Paris (paris.js).
   This file adds the broken reflection, the glow of the lights and the colours. */
(() => {
    // Fixed random numbers, so that every visit looks the same
    let s = 11;
    const random = () => (s = (s * 16807) % 2147483647) / 2147483647;

    const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
    const FRAGMENT = `
precision highp float;
uniform vec2 uSize;        // canvas in pixels
uniform float uHorizon;    // height of the waterline, from the bottom, 0 to 1
uniform float uTime;
uniform vec2 uView;        // width and height of the picture of Paris, in screen heights
uniform sampler2D uMap, uNoise;

vec3 tone(float l) {
    vec3 c = mix(vec3(.028, .036, .036), vec3(.255, .298, .290), smoothstep(0., .42, l));
    c = mix(c, vec3(.640, .705, .690), smoothstep(.34, .74, l));
    return mix(c, vec3(.965, .992, .984), smoothstep(.70, 1., l));
}
vec2 land(vec2 p, float blur) {                                       // brightness, lights
    return texture2D(uMap, vec2(p.x / uView.x + .5, p.y / uView.y), blur).rg;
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
        l.y = l.y * .4 + .85 * (1. - exp(-trail * 1.9));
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

        let ready = false, scale = 1, program, triangle, logo, paris, u;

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
            logo = Logo(gl);
            paris = Paris(gl, place, logo);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('The scene did not compile');
            gl.useProgram(program);
            triangle = gl.createVertexArray();
            gl.bindVertexArray(triangle);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
            const corner = gl.getAttribLocation(program, 'a');
            gl.enableVertexAttribArray(corner);
            gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
            const names = ['uSize', 'uHorizon', 'uTime', 'uView', 'uMap', 'uNoise'];
            u = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
            gl.uniform1i(u.uMap, 0);
            gl.uniform1i(u.uNoise, 1);
            ready = true;
            resize(scale);
            onready?.();
        };
        const begin = async () => {
            try {
                await Paris.load(place);
                if (!gl.isContextLost()) setup();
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
            const { left = 0, top = 0, bottom = h } = room;
            const low = h < 540 && !narrow;
            // On a small screen the text stands in the water, below the houses
            horizon = narrow || low ? Math.min(0.54, Math.max(narrow ? 0.44 : 0.38, 1 - bottom / h)) : 0.38;
            // All lengths are in screen heights, up from the waterline. The letters are 100 units high
            const high = 1 - horizon, roof = high - top / h;
            const frame = Paris.frame(place, { wide, narrow, low, high, free: roof });
            const floor = Math.max(high - bottom / h, frame.sky[1]);
            const from = Math.max(left / h - wide / 2, frame.sky[0]), until = wide / 2 - (frame.sky[0] > -wide / 2 ? 0.06 * wide : 0);
            unit = Math.min(0.0021, (narrow ? 0.74 : 0.30) * wide / Logo.width, (until - from) * 0.94 / Logo.width, (roof - floor) / 124);
            middle = (from + until) / 2;
            centre = Math.min(roof - unit * 62, Math.max(floor + unit * 62, place === 'street' ? (roof + floor) / 2 : high * 0.67));
            if (!ready) return;
            const view = [wide * 1.06, high];
            paris.resize(Math.round(canvas.height * view[0]), Math.round(canvas.height * view[1]), view, frame);
            gl.useProgram(program);
            gl.uniform2f(u.uSize, canvas.width, canvas.height);
            gl.uniform2f(u.uView, ...view);
            gl.uniform1f(u.uHorizon, horizon);
        };

        // time in seconds, look: pointer from -1 to 1, leave: 0 while reading, 1 when the scene is gone,
        // pan: how far the page has moved sideways, in screens
        const draw = (time, look, leave, pan) => {
            if (!ready || !canvas.width) return;
            const now = still ? 40 : time;
            logo.set({
                time: now, leave,
                word: [middle, centre + (still ? 0 : unit * 1.6 * Math.sin(now * 0.7)), unit],
                turn: [look[0] * 0.30 + (still ? -0.24 : 0.24 * Math.sin(now * 0.29 - 1.3)), look[1] * -0.14 + 0.05],
                come: [0, 1, 2].map(i => Math.min(1, Math.max(0, (now - 0.35 - i * 0.22) / 1.7)))
            });
            paris.draw(now, look[0], pan, Math.max(leave, (1 - Math.min(1, now / 5)) ** 3));
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.useProgram(program);
            gl.bindVertexArray(triangle);
            gl.uniform1f(u.uTime, now);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        begin();
        return { resize, draw, get ready() { return ready; } };
    };
})();
