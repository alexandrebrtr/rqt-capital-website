/* The two scenes: the letters RQT (logo.js) above a trading floor at night (floor.js).
   This file adds the polished floor with its reflections, the glow of the screens and the colours. */
(() => {
    // Fixed random numbers, so that every visit looks the same
    let s = 11;
    const random = () => (s = (s * 16807) % 2147483647) / 2147483647;

    const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
    const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize;        // canvas in pixels
uniform float uText;       // top of the text, in screen heights
uniform vec3 uCamera, uLens;   // see floor.js
uniform sampler2D uRoom, uNoise, uMirror;
out vec4 colour;

vec3 tone(float l) {
    vec3 c = mix(vec3(.018, .029, .031), vec3(.170, .268, .274), smoothstep(0., .42, l));
    c = mix(c, vec3(.600, .700, .684), smoothstep(.30, .74, l));
    return mix(c, vec3(.965, .992, .984), smoothstep(.70, 1., l));
}
float soft(vec2 p) {
    vec2 i = floor(p), f = p - i;
    return texture(uNoise, (i + f * f * (3. - 2. * f) + .5) / 256.).r;
}
// Large polished tiles: they show the room upside down, sharp where a thing stands, softer the higher it is
vec3 ground(vec2 at, vec2 p) {
    float down = max(uLens.z - p.y, .0004), far = uLens.x * uCamera.y / down;
    vec2 spot = vec2(uCamera.x + (p.x - uLens.y) * far / uLens.x, uCamera.z - far) / 1.4;
    vec2 tile = floor(spot), edge = abs(fract(spot) - .5), thin = fwidth(spot);
    float joint = max(smoothstep(.5 - thin.x * 1.2 - .003, .5 - thin.x * .2, edge.x), smoothstep(.5 - thin.y * 1.2 - .003, .5 - thin.y * .2, edge.y));
    joint *= min(1., .03 / max(thin.x, thin.y));
    float high = textureLod(uMirror, at, 3.5).a;
    float spread = min(.075, .62 * high * uLens.x / far), grain = texture(uNoise, gl_FragCoord.xy / 256.).g - .5;
    float level = log2(1. + spread * uSize.y * .13);
    vec3 seen = vec3(0.);
    float bend = (soft(spot * 9.) - .5) * .005;
    for (int i = -2; i <= 2; i++) {
        float t = (float(i) + grain) / 2.5;
        seen += textureLod(uMirror, at + vec2(bend * (1. + t), t * spread), level).rgb * (1. - .55 * abs(t));
    }
    seen /= 3.68;
    float shine = .82 + .90 * pow(1. - down / length(vec2(down, uLens.x)), 3.);
    shine *= .86 + .20 * texture(uNoise, (tile + .5) / 256.).b;
    shine *= .80 + .30 * soft(spot * 1.7 + 9.);
    vec3 l = seen * shine * (1. - .55 * joint);
    l.r += (.025 + .10 * exp(-abs(spot.y * 1.4 + 5.4) * .55)) * (1. - .5 * joint);
    float mist = 1. - exp(-max(0., far - 4.) * .040);
    return mix(l, vec3(.212, 0., 0.), mist * vec3(1., .75, .75));
}
void main() {
    vec2 at = gl_FragCoord.xy / uSize, p = vec2((gl_FragCoord.x - .5 * uSize.x) / uSize.y, at.y);
    vec4 room = textureLod(uRoom, at, 0.);
    vec3 l = room.rgb;
    if (room.a < .999) l += ground(at, p) * (1. - room.a);
    vec2 near = textureLod(uRoom, at, 3.).gb, wide = textureLod(uRoom, at, 5.).gb;    // glow around the lights
    l.gb += near * .45 + wide * .75;
    vec3 c = tone(l.r * 1.2);
    c += vec3(.86, 1., .97) * l.g * 1.12 * (1. - .5 * c.g);
    c += vec3(1., 1., .74) * l.b * 1.12 * (1. - .4 * c.g);
    c *= 1. - .30 * (1. - smoothstep(.0, uText + .02, p.y));          // the floor falls to black under the text
    c *= 1. - .35 * smoothstep(.55, 1.25, length(p - vec2(uLens.y, .62)));
    c += (texture(uNoise, gl_FragCoord.xy / 256.).a - .5) * .018;     // grain, against banding
    colour = vec4(c, 1.);
}`;

    const texels = Uint8Array.from({ length: 256 * 256 * 4 }, () => random() * 255);

    // files: the code shown on the screens. onfail: the scene could not be drawn after all.
    // Returns null when WebGL 2 is not available
    window.Scene = (canvas, { place, files = [], still = false, onready, onfail }) => {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
        if (!gl) return null;

        let ready = false, scale = 1, program, nothing, logo, floor, u;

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
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'The scene did not compile');
            logo = Logo(gl);
            floor = Floor(gl, place, logo);
            nothing = gl.createVertexArray();
            gl.useProgram(program);
            const names = ['uSize', 'uText', 'uCamera', 'uLens', 'uRoom', 'uNoise', 'uMirror'];
            u = Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
            gl.uniform1i(u.uRoom, 0);
            gl.uniform1i(u.uNoise, 1);
            gl.uniform1i(u.uMirror, 4);
            ready = true;
            resize(scale);
            onready?.();
        };
        const begin = async () => {
            try {
                await Floor.load(files);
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

        let w = 0, h = 0, unit = 0, middle = 0, centre = 0, text = 0, lens = [1, 0, 0.5], space = {};

        // room: the free part of the canvas for the letters, in CSS pixels
        const resize = (to, room = space) => {
            scale = to;
            space = room;
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = Math.round(w * scale);
            canvas.height = Math.round(h * scale);
            const wide = w / h, narrow = wide < 0.9, low = h < 540 && !narrow;
            const { left = 0, top = 0, bottom = h } = room;
            // All lengths are in screen heights, up from the bottom. The letters are 100 units high
            const menu = 1 - top / h;
            text = 1 - bottom / h;
            const frame = Floor.frame(place, { wide, narrow, low, text });
            lens = frame.lens;
            const under = Math.max(text, frame.sky), roof = Math.min(menu, frame.top ?? 1);
            const from = Math.max(left / h - wide / 2, -wide / 2), until = wide / 2;
            unit = Math.min(0.0021, (narrow ? 0.74 : 0.30) * wide / Logo.width, (until - from) * 0.86 / Logo.width, (roof - under) / 124);
            middle = low ? (from + until) / 2 : lens[1];
            centre = (roof + under) / 2;
            if (!ready) return;
            floor.resize(canvas.width, canvas.height, wide, frame);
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
            const eye = floor.draw(now, look, pan, Math.max(leave, (1 - Math.min(1, now / 5)) ** 3));
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.useProgram(program);
            gl.bindVertexArray(nothing);
            gl.uniform2f(u.uSize, canvas.width, canvas.height);
            gl.uniform1f(u.uText, text);
            gl.uniform3f(u.uCamera, ...eye);
            gl.uniform3f(u.uLens, ...lens);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        begin();
        return { resize, draw, get ready() { return ready; } };
    };
})();
