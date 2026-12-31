/* The trading floor behind the letters, at night: rows of desks with lit screens, a wall of code, and clocks
   that tell the real time. Nothing is a photograph: boxes make the room, two drawings fill the screens.
   Picture made here: red = brightness, green = lights, blue = cream lights. Where alpha is 0 the floor is bare,
   and scene.js lays the reflection over it. Lengths are in metres; the camera looks towards the wall. */
(() => {
    // Fixed random numbers, so that every visit looks the same
    let s = 5;
    const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const between = (low, high) => low + (high - low) * random();
    const within = (x, low, high) => Math.min(high, Math.max(low, x));

    const ROWS = [6.6, 9.3, 12, 14.7], WALL = 17.6, CEILING = 6.9, AISLE = 1.05, DESK = 1.9;
    const [CODE, SCREEN, TOP, DARK, CHAIR, LAMP, ROOM, CLOCKS] = [0, 1, 2, 3, 4, 5, 6, 7];
    const TILE = [512, 288], TILES = 28, FILES = 10;    // the first ten screens hold code

    /* ---------- what stands in the room ---------- */

    const furnish = () => {
        const out = [];
        // place: middle, size: width, height, depth
        const box = (place, size, kind, turn = 0, tile = 0) => out.push(...place, ...size, turn, kind, tile, random());

        const screen = (x, y, z, wide, high, turn) => {
            const tile = random() < 0.42 ? Math.floor(random() * FILES) : FILES + Math.floor(random() * (TILES - FILES));
            box([x, y, z], [wide, high, 0.035], SCREEN, turn, random() < 0.03 ? -1 : tile);
        };
        for (const row of ROWS) for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
            const x = side * (AISLE + DESK * (i + 0.5)), z = -row;
            box([x, 0.74, z + 0.22], [DESK - 0.03, 0.035, 0.86], TOP);
            box([x, 0.42, z - 0.16], [DESK - 0.03, 0.6, 0.03], DARK);
            box([x + 0.62, 0.36, z + 0.2], [0.42, 0.68, 0.66], DARK);
            box([x - 0.9, 0.36, z + 0.2], [0.05, 0.72, 0.8], DARK);
            const chance = random();
            if (chance < 0.62) {
                for (const y of [1.0, 1.345]) for (const at of [-1, 0, 1]) {
                    screen(x + at * 0.572, y, z + Math.abs(at) * 0.055, 0.56, 0.33, -at * 0.21);
                }
            } else if (chance < 0.84) {
                for (const y of [1.0, 1.345]) screen(x, y, z, 0.56, 0.33, 0);
                for (const at of [-1, 1]) screen(x + at * 0.47, 1.17, z + 0.05, 0.36, 0.64, -at * 0.24);
            } else {
                screen(x, 1.03, z, 1.18, 0.42, 0);
                for (const at of [-1, 1]) screen(x + at * 0.3, 1.42, z + 0.02, 0.56, 0.33, -at * 0.1);
            }
            for (const at of [-0.45, 0.45]) box([x + at, 0.95, z - 0.06], [0.04, 0.45, 0.04], DARK);
            box([x + between(-0.1, 0.1), 0.765, z + 0.42], [0.42, 0.018, 0.14], DARK);
            if (random() < 0.86) box([x + between(-0.28, 0.28), 0.67, z + between(0.95, 1.25)], [between(0.62, 0.82), 1.34, 0.001], CHAIR);
        }
        // the room comes last, so that what it hides behind the desks is not drawn for nothing
        box([0, CEILING / 2, -WALL - 0.3], [40, CEILING, 0.2], ROOM);
        box([0, CEILING + 0.05, -8], [40, 0.1, 30], ROOM);
        for (const side of [-1, 1]) {
            box([side * 15.6, CEILING / 2, -8], [0.2, CEILING, 30], ROOM);
            for (let z = 2; z < WALL; z += 2.7) box([side * 15.2, CEILING / 2, -z], [0.5, CEILING, 0.5], ROOM);
            for (const x of [2.4, 6.4, 10.4]) box([side * x, CEILING - 0.12, -8], [0.09, 0.05, 26], LAMP);
        }
        for (let z = 1; z < WALL; z += 2.7) box([0, CEILING - 0.35, -z], [40, 0.3, 0.14], ROOM);
        box([0, 3.45, -WALL], [20, 4.9, 0.1], CODE);
        box([0, 6.2, -WALL], [20, 0.43, 0.1], CLOCKS);
        return new Float32Array(out);
    };

    // Corners and directions of a box
    const cube = () => {
        const out = [];
        for (const axis of [0, 1, 2]) for (const side of [-1, 1]) {
            const corner = (a, b) => {
                const p = [0, 0, 0], n = [0, 0, 0];
                p[axis] = side / 2;
                n[axis] = side;
                p[(axis + 1) % 3] = a * side / 2;
                p[(axis + 2) % 3] = b / 2;
                return [...p, ...n];
            };
            const quad = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
            for (const i of [0, 1, 2, 0, 2, 3]) out.push(...quad[i]);
        }
        return new Float32Array(out);
    };

    /* ---------- what the screens show ---------- */

    // The code on the wall and on the screens: the three files shown on the Firm page, without their colours
    const PYTHON = {
        'deflated_sharpe.py': `from math import e, sqrt
from statistics import NormalDist

normal = NormalDist()
EULER = 0.5772156649


def best_by_luck(ideas, spread):
    """The Sharpe ratio that the best of several
    useless ideas reaches by luck alone."""
    a = normal.inv_cdf(1 - 1 / ideas)
    b = normal.inv_cdf(1 - 1 / (ideas * e))
    return spread * ((1 - EULER) * a + EULER * b)


def deflated_sharpe(sharpe, days, skew, kurtosis,
                    ideas, spread):
    """How sure we are that it is not luck."""
    bar = best_by_luck(ideas, spread)
    noise = (1 - skew * sharpe
             + (kurtosis - 1) / 4 * sharpe ** 2)
    score = (sharpe - bar) * sqrt(days - 1)
    return normal.cdf(score / sqrt(noise))`,
        'walk_forward.py': `def walk_forward(years, first=5):
    """Learn from the past, meet a new year."""
    for n in range(first, len(years)):
        yield years[:n], years[n]


def judge(strategy, prices, first=5):
    """Only the years it has never seen count."""
    years, results = sorted(prices), []
    for past, new in walk_forward(years, first):
        strategy.learn([prices[y] for y in past])
        results += [strategy.trade(prices[new])]
    return results`,
        'position_size.py': `def position_size(capital, target, volatility,
                  limit):
    """The wilder the market, the smaller it is."""
    leverage = min(target / volatility, limit)
    return capital * leverage


def after_losses(size, drawdown, start, stop):
    """Smaller after losses, then nothing."""
    if drawdown >= stop:
        return 0
    room = (stop - drawdown) / (stop - start)
    return size * min(1, room)`
    };

    const grey = (value, alpha = 1) => `rgb(${value * 255} ${value * 255} ${value * 255} / ${alpha})`;
    const WORDS = /(#.*|"""[\s\S]*?"""|"[^"]*"|\b(?:from|import|def|return|for|in|if|yield|range|len|sorted|min|max)\b|\b\d[\d.]*\b)/g;

    // Lines of code, brighter for the words of the language, quieter for the comments
    const write = (pen, text, x, y, size, leading, from = 0, count = 99) => {
        pen.font = `${size}px "Fragment Mono", ui-monospace, Menlo, Consolas, monospace`;
        pen.textBaseline = 'top';
        const wide = pen.measureText('0').width;
        let line = -from, column = 0;
        for (const part of text.split(WORDS)) {
            const quiet = /^("""|#)/.test(part), word = /^[a-z]+$/.test(part) && part.search(WORDS) === 0;
            WORDS.lastIndex = 0;
            pen.fillStyle = grey(quiet ? 0.6 : word ? 1 : /^\d/.test(part) ? 0.96 : 0.86);
            part.split('\n').forEach((piece, i) => {
                if (i) {
                    line++;
                    column = 0;
                }
                if (line >= 0 && line < count) pen.fillText(piece, x + column * wide, y + line * leading);
                column += piece.length;
            });
        }
    };

    const DRAWINGS = [
        // candles, with their average and the volume
        (pen, w, h) => {
            const count = 46, step = (w - 34) / count, prices = [];
            let price = 0, average = 0, drift = between(-0.05, 0.12);
            for (let i = 0; i < count; i++) {
                const open = price;
                price += (random() - 0.5) * 1.6 + drift;
                average = i ? average + (price - average) * 0.14 : price;
                prices.push([open, price, Math.max(open, price) + random() * 0.7, Math.min(open, price) - random() * 0.7, average, random()]);
            }
            const high = Math.max(...prices.map(p => p[2])), low = Math.min(...prices.map(p => p[3]));
            const y = value => 26 + (high - value) / (high - low) * (h - 92);
            for (let i = 0; i < 6; i++) {
                pen.fillStyle = grey(0.2);
                pen.fillRect(10, 26 + i * (h - 92) / 5, w - 44, 1);
                pen.fillStyle = grey(0.42);
                pen.fillRect(w - 28, 23 + i * (h - 92) / 5, 20, 5);
            }
            prices.forEach(([open, close, top, bottom, , volume], i) => {
                const x = 10 + i * step, up = close > open;
                pen.fillStyle = grey(up ? 1 : 0.46);
                pen.fillRect(x + step / 2 - 0.75, y(top), 1.5, y(bottom) - y(top));
                pen.fillRect(x + 1.2, Math.min(y(open), y(close)), step - 2.4, Math.max(1.5, Math.abs(y(open) - y(close))));
                pen.fillStyle = grey(up ? 0.5 : 0.3);
                pen.fillRect(x + 1.2, h - 10 - volume * 34, step - 2.4, volume * 34);
            });
            pen.strokeStyle = grey(0.7);
            pen.lineWidth = 1.6;
            pen.beginPath();
            prices.forEach((p, i) => pen.lineTo(10 + (i + 0.5) * step, y(p[4])));
            pen.stroke();
        },
        // a curve over its area
        (pen, w, h) => {
            const points = [];
            let value = 0;
            for (let i = 0; i <= 90; i++) points.push(value += (random() - 0.44) * 1.2);
            const high = Math.max(...points), low = Math.min(...points);
            const y = v => 34 + (high - v) / (high - low) * (h - 74);
            pen.beginPath();
            points.forEach((v, i) => pen.lineTo(12 + i * (w - 24) / 90, y(v)));
            pen.strokeStyle = grey(1);
            pen.lineWidth = 2.4;
            pen.stroke();
            pen.lineTo(w - 12, h - 14);
            pen.lineTo(12, h - 14);
            const shade = pen.createLinearGradient(0, 30, 0, h);
            shade.addColorStop(0, grey(1, 0.42));
            shade.addColorStop(1, grey(1, 0.02));
            pen.fillStyle = shade;
            pen.fill();
        },
        // an order book: what is bid on the left, what is asked on the right
        (pen, w, h) => {
            for (const side of [-1, 1]) for (let i = 0; i < 15; i++) {
                const long = (0.12 + 0.8 * random() * (0.35 + i / 18)) * (w / 2 - 70), y = 28 + i * 17;
                pen.fillStyle = grey(side < 0 ? 0.62 : 0.34);
                pen.fillRect(side < 0 ? w / 2 - 44 - long : w / 2 + 44, y, long, 11);
                pen.fillStyle = grey(0.9);
                pen.fillRect(w / 2 + (side < 0 ? -36 : 8), y + 2, 28, 7);
            }
        },
        // correlations: a grid of squares
        (pen, w, h) => {
            const size = 14, wide = Math.floor((w - 20) / size), high = Math.floor((h - 34) / size);
            for (let i = 0; i < wide; i++) for (let j = 0; j < high; j++) {
                const wave = 0.5 + 0.28 * Math.sin(i * 0.5 + j * 0.24) + 0.26 * Math.sin(j * 0.6 - i * 0.17) + (random() - 0.5) * 0.3;
                pen.fillStyle = grey(within(0.08 + wave * wave * 0.8, 0.06, 1));
                pen.fillRect(10 + i * size, 24 + j * size, size - 1.5, size - 1.5);
            }
        },
        // a curve of depth, falling to the middle and rising again
        (pen, w, h) => {
            for (const side of [-1, 1]) {
                let y = h - 26;
                pen.beginPath();
                pen.moveTo(w / 2 + side * 5, h - 12);
                for (let i = 0; i <= 30; i++) {
                    pen.lineTo(w / 2 + side * (5 + i * (w / 2 - 18) / 30), y);
                    y -= random() * random() * (h - 60) / 9;
                    y = Math.max(28, y);
                    pen.lineTo(w / 2 + side * (5 + i * (w / 2 - 18) / 30), y);
                }
                pen.lineTo(w / 2 + side * (w / 2 - 13), h - 12);
                pen.fillStyle = grey(side < 0 ? 0.5 : 0.25);
                pen.fill();
                pen.strokeStyle = grey(side < 0 ? 1 : 0.7);
                pen.lineWidth = 2;
                pen.stroke();
            }
        }
    ];
    const ORDER = [0, 0, 1, 0, 2, 3, 0, 4, 0, 1, 2, 0, 3, 0, 4, 1, 0, 2];

    const drawing = (wide, high) => {
        const canvas = document.createElement('canvas');
        canvas.width = wide;
        canvas.height = high;
        const pen = canvas.getContext('2d');
        pen.fillRect(0, 0, wide, high);
        return pen;
    };

    // Twenty-eight screens, four side by side
    const screens = () => {
        const pen = drawing(2048, 2048), text = Object.values(PYTHON).join('\n\n\n'), lines = text.split('\n').length;
        for (let i = 0; i < TILES; i++) {
            const [w, h] = TILE;
            pen.save();
            pen.translate(i % 4 * w, Math.floor(i / 4) * h);
            pen.beginPath();
            pen.rect(0, 0, w, h);
            pen.clip();
            pen.fillStyle = grey(0.16);
            pen.fillRect(0, 0, w, h);
            if (i < FILES) {
                write(pen, text, 16, 12, 14.5, 18, Math.floor(i * (lines - 14) / (FILES - 1)), 15);
            } else {
                pen.fillStyle = grey(0.2);
                pen.fillRect(0, 0, w, 15);
                pen.fillStyle = grey(0.6);
                pen.fillRect(10, 5, between(40, 110), 5);
                DRAWINGS[ORDER[i - FILES]](pen, w, h);
            }
            pen.restore();
        }
        return pen.canvas;
    };

    // The wall: the three files side by side. Below, on the same sheet, the clocks
    const wall = () => {
        const pen = drawing(2048, 1024), files = Object.entries(PYTHON), wide = 2048 / files.length;
        files.forEach(([name, text], i) => {
            pen.fillStyle = grey(0.13);
            pen.fillRect(i * wide + 3, 3, wide - 6, 506);
            pen.fillStyle = grey(0.22);
            pen.fillRect(i * wide + 3, 3, wide - 6, 30);
            write(pen, `# ${name}`, i * wide + 24, 11, 15, 20);
            write(pen, text, i * wide + 24, 50, 17, 19);
        });
        return pen;
    };
    const CITIES = [['Paris', 'Europe/Paris'], ['London', 'Europe/London'], ['New York', 'America/New_York'], ['Chicago', 'America/Chicago'], ['Tokyo', 'Asia/Tokyo']];
    const clocks = pen => {
        pen.fillStyle = grey(0.05);
        pen.fillRect(0, 512, 2048, 44);
        pen.textBaseline = 'middle';
        CITIES.forEach(([city, timeZone], i) => {
            const x = (i + 0.5) * 2048 / CITIES.length;
            const hour = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date());
            pen.font = '430 27px "Host Grotesk", Helvetica, Arial, sans-serif';
            pen.fillStyle = grey(0.62);
            pen.textAlign = 'right';
            pen.fillText(city.toUpperCase(), x + 8, 535);
            pen.fillStyle = grey(1);
            pen.textAlign = 'left';
            pen.fillText(hour, x + 22, 535);
        });
        pen.textAlign = 'left';
    };

    /* ---------- drawing the room ---------- */

    const NEAR = 0.15, FAR = 60;
    const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aCorner;
layout(location = 1) in vec3 aFace;
layout(location = 2) in vec3 aPlace;
layout(location = 3) in vec3 aSize;
layout(location = 4) in vec4 aKind;    // turn, material, which screen, chance
uniform vec3 uCamera, uLens;           // lens: strength, then where straight ahead is on the picture
uniform vec2 uPicture;
uniform float uFlip;                   // -1 for the room upside down, seen in the floor
out vec3 vPlace, vCorner;
flat out vec3 vFace, vSize;
flat out vec4 vKind;
void main() {
    float c = cos(aKind.x), s = sin(aKind.x);
    vec3 p = aCorner * aSize;
    vPlace = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) + aPlace;
    vCorner = aCorner + .5;
    vFace = aFace;
    vSize = aSize;
    vKind = aKind;
    vec3 q = vec3(vPlace.x, vPlace.y * uFlip, vPlace.z) - uCamera;
    float far = -q.z;
    vec2 at = (uLens.x * q.xy + uLens.yz * far) * 2. / uPicture - vec2(0., far);
    gl_Position = vec4(at, far * ${((FAR + NEAR) / (FAR - NEAR)).toFixed(6)} - ${(2 * FAR * NEAR / (FAR - NEAR)).toFixed(6)}, far);
}`;
    const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uScreens, uWall, uNoise;
uniform vec3 uCamera;
uniform float uTime, uFlip;
in vec3 vPlace, vCorner;
flat in vec3 vFace, vSize;
flat in vec4 vKind;
out vec4 colour;

float rnd(float a, float b) { return texture(uNoise, (floor(vec2(a, b)) + .5) / 256.).r; }
float card(vec2 p, vec2 size, float round) { vec2 q = abs(p) - size + round; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - round; }

// One of the screens. Code is being written; everything else flickers a little
vec3 screen(vec2 at) {
    float tile = vKind.z, chance = vKind.w;
    vec2 edge = min(at, 1. - at) * vSize.xy;
    float inside = smoothstep(.008, .011, min(edge.x, edge.y));
    if (tile < 0.) return vec3((.03 + .05 * at.y) * inside, 0., 0.);
    vec2 part = at;
    if (vSize.y > vSize.x) part = vec2(at.x * .62, at.y);                       // an upright screen shows a narrower part
    vec2 cell = vec2(mod(tile, 4.), floor(tile / 4.));
    float light = texture(uScreens, vec2((cell.x + part.x) / 4., (cell.y + 1. - part.y) * ${(TILE[1] / 2048).toFixed(6)})).r;
    float cream = 0.;
    if (tile < ${FILES}.) {
        float line = (1. - at.y) * 16. - .67, written = mod(uTime * (.35 + chance * .5) + chance * 90., 24.);
        float here = floor(written), row = floor(line);
        light = row > here || (row == here && part.x > .03 + fract(written) * .7) ? min(light, .1) : light;
        light *= 1.18;
        cream = step(abs(row - here), .1) * step(abs(part.x - .045 - fract(written) * .7), .008) * step(here, 15.);
    } else {
        cream = step(abs(at.y - .25 - .5 * rnd(chance * 200., uTime * .8 + tile)), .004) * step(tile, 16.) * .7;
    }
    float alive = .86 + .14 * rnd(chance * 251., uTime * 6. + chance * 100.);
    light *= inside * alive * (.86 + .5 * fract(chance * 7.3));
    return vec3(light, light * light * .42, cream * inside);
}
void main() {
    int kind = int(vKind.y + .5);
    float up = max(0., vFace.y), away = distance(vPlace, uCamera), chance = vKind.w;
    vec3 l = vec3(0.);
    if (kind == ${CODE}) {
        vec2 at = vCorner.xy;
        float third = floor(at.x * 3.), line = floor((.905 - at.y) * 26.8);
        float light = texture(uWall, vec2(at.x, (1. - at.y) * .4980)).r;
        float written = uTime * 9. - third * 5. - 3., across = fract(at.x * 3.);
        light = line > floor(written) || (line == floor(written) && across > fract(written)) ? min(light, .08) : light;
        l = vec3(light * .92, light * light * .30, 0.);
    } else if (kind == ${CLOCKS}) {
        float light = texture(uWall, vec2(vCorner.x, .5 + (1. - vCorner.y) * .043)).r;
        l = vec3(light * .95, light * light * .34, 0.);
    } else if (kind == ${SCREEN}) {
        l = vFace.z > .5 ? screen(vCorner.xy) : vec3(.02 + .05 * up, 0., 0.);
    } else if (kind == ${TOP}) {
        float near = exp(-(vCorner.z) * 2.6);                                   // lit by the screens at its far side
        l.r = up > .5 ? .07 + .46 * near * (.65 + .35 * sin(vPlace.x * 7.)) : .16 * step(.5, vFace.z);
    } else if (kind == ${CHAIR}) {
        vec2 p = (vCorner.xy - vec2(.5, 0.)) * vec2(.76, vSize.y);
        float back = card(vec2(p.x / (1. + .5 * (p.y - .88)), p.y - .86), vec2(.225, .25), .12);
        float d = max(back, -back - .030);                                      // the frame of the back
        d = min(d, card(p - vec2(0., .73), vec2(.19, .020), .02));
        d = min(d, card(p - vec2(0., .62), vec2(.024, .22), .02));
        if (chance > .45) d = min(d, card(p - vec2(0., 1.24), vec2(.125, .048), .045));
        if (chance > .45) d = min(d, card(p - vec2(0., 1.15), vec2(.014, .08), .01));
        d = min(d, card(p - vec2(0., .47), vec2(.25, .045), .04));
        d = min(d, card(p - vec2(0., .25), vec2(.026, .2), .01));
        d = min(d, card(p - vec2(0., .05), vec2(.27, .018), .018));
        d = min(d, card(vec2(abs(p.x) - .32, p.y - .69), vec2(.038, .017), .015));
        d = min(d, card(vec2(abs(p.x) - .32, p.y - .57), vec2(.012, .12), .01));
        if (d > 0. && (back > 0. || mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) > .5)) discard;
        l.r = d > 0. ? .03 : .02 + .30 * smoothstep(-.022, 0., d) * smoothstep(.5, 1.1, p.y);    // edges catch the light behind
    } else if (kind == ${LAMP}) {
        l = vec3(.80, .22, 0.);
    } else if (kind == ${ROOM}) {
        l.r = .03 + .05 * max(0., vFace.z) + .09 * exp(-(${CEILING.toFixed(1)} - vPlace.y) * 1.2);
    } else {
        l.r = .014 + .02 * up;
    }
    // the air between the camera and the wall, brighter at the height of the screens
    float mist = 1. - exp(-max(0., away - 4.) * .040);
    l = mix(l, vec3(.09 + .27 * exp(-abs(vPlace.y - 1.9) * .42), 0., 0.), mist * vec3(1., .75, .75));
    colour = vec4(l, uFlip > 0. ? 1. : .1 + .9 * min(1., vPlace.y / ${CEILING.toFixed(1)}));
}`;

    // Where the camera stands and what it does.
    // frame: for a screen of a given shape (narrow: a phone, low: a phone held sideways) whose text starts at
    //   text and whose menu ends at roof, in screen heights from the bottom.
    //   camera: aside, up, forward. lens: strength, the point straight ahead. sky: where the free space for the letters begins.
    // path: how the camera moves
    const VIEWS = {
        floor: {
            seed: 149594371,        // the same seed always gives the same desks and screens
            frame({ narrow, low, text }) {
                if (narrow) return { camera: [0, 2.3, 0.4], lens: [0.9, 0, within(text + 0.2, 0.66, 0.78)], sky: text + 0.16 };
                if (low) return { camera: [0, 2.2, 0.6], lens: [1.05, 0, 0.66], sky: 0.6 };
                return { camera: [0, 2.35, 0], lens: [0.95, 0, 0.665], sky: 0.55 };
            },
            path: (time, look, pan, away) => [
                look[0] * 0.35 + 0.22 * Math.sin(time * 0.11) + pan * 2.6,
                look[1] * -0.10 + 0.05 * Math.sin(time * 0.16),
                1.5 * away - 0.25 * Math.sin(time * 0.07)
            ]
        },
        aisle: {
            seed: 5,
            frame({ narrow }) {
                return { camera: [0, 1.66, -4.2], lens: [narrow ? 0.7 : 0.8, 0, narrow ? 0.56 : 0.52], sky: narrow ? 0.62 : 0.54, top: narrow ? 0.775 : 0.76 };
            },
            path: (time, look, pan, away) => [
                look[0] * 0.16 + 0.10 * Math.sin(time * 0.10),
                look[1] * -0.06 + 0.03 * Math.sin(time * 0.17),
                1.9 * away - 0.15 * Math.sin(time * 0.06)
            ]
        }
    };

    let sheets = null;

    // over: what hangs in front of everything
    window.Floor = (gl, name, over) => {
        const view = VIEWS[name];
        const program = gl.createProgram();
        for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'The room did not compile');
        const u = {};
        for (const key of ['uScreens', 'uWall', 'uNoise', 'uCamera', 'uLens', 'uPicture', 'uTime', 'uFlip']) u[key] = gl.getUniformLocation(program, key);

        const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
        const sheet = (unit, canvas) => {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, canvas);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        };
        sheet(2, sheets.screens);
        sheet(3, sheets.wall.canvas);
        let minute = new Date().getMinutes();

        s = view.seed;
        const things = furnish(), count = things.length / 10, array = gl.createVertexArray();
        gl.bindVertexArray(array);
        const attribute = (data, stride, parts, step) => {
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            for (const [i, size, from] of parts) {
                gl.enableVertexAttribArray(i);
                gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, from * 4);
                gl.vertexAttribDivisor(i, step);
            }
        };
        attribute(cube(), 6, [[0, 3, 0], [1, 3, 3]], 0);
        attribute(things, 10, [[2, 3, 0], [3, 3, 3], [4, 4, 6]], 1);
        gl.bindVertexArray(null);

        // Two pictures: the room, and the same upside down for the floor, at half the size
        const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
        const picture = (unit, smooth) => {
            const texture = gl.createTexture(), finished = gl.createFramebuffer(), target = smooth ? gl.createFramebuffer() : finished;
            const colours = gl.createRenderbuffer(), depths = gl.createRenderbuffer();
            let width = 0, height = 0;
            return {
                resize(toWidth, toHeight) {
                    if (width === toWidth && height === toHeight) return;
                    width = toWidth;
                    height = toHeight;
                    gl.activeTexture(gl.TEXTURE0 + unit);
                    gl.bindTexture(gl.TEXTURE_2D, texture);
                    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                    gl.bindFramebuffer(gl.FRAMEBUFFER, finished);
                    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
                    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
                    const buffers = [[depths, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]];
                    if (smooth) buffers.push([colours, gl.RGBA8, gl.COLOR_ATTACHMENT0]);
                    for (const [buffer, format, attachment] of buffers) {
                        gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
                        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smooth ? samples : 0, format, width, height);
                        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, buffer);
                    }
                },
                begin() {
                    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
                    gl.viewport(0, 0, width, height);
                    gl.clearColor(0, 0, 0, 0);
                    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
                },
                end() {
                    if (smooth) {
                        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target);
                        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, finished);
                        gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
                    }
                    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                    gl.activeTexture(gl.TEXTURE0 + unit);
                    gl.bindTexture(gl.TEXTURE_2D, texture);
                    gl.generateMipmap(gl.TEXTURE_2D);
                }
            };
        };
        const room = picture(0, true), mirror = picture(4, false);
        let frame = null, size = [1, 1], last = [-1, 0, 0, 0], eye = [0, 0, 0], turn = 0;

        return {
            // width and height in pixels, wide: width in screen heights, to: see frame above
            resize(width, height, wide, to) {
                frame = to;
                size = [wide, 1];
                last = [-1, 0, 0, 0];
                turn = 0;
                room.resize(width, height);
                mirror.resize(Math.ceil(width / 2), Math.ceil(height / 2));
            },

            // look: pointer from -1 to 1, pan: how far the page has moved sideways, away: 1 before and after, 0 in place
            // Returns where the camera is
            draw(time, look, pan, away) {
                const move = view.path(time, look, pan, away);
                // Thirty pictures a second are enough while the view hardly moves
                if (Math.abs(time - last[0]) < 0.03 && move.every((m, i) => Math.abs(m - last[i + 1]) < 0.002)) return eye;
                last = [time, ...move];
                eye = frame.camera.map((c, i) => c + move[i]);
                const now = new Date().getMinutes();
                if (now !== minute) {
                    minute = now;
                    clocks(sheets.wall);
                    gl.activeTexture(gl.TEXTURE3);
                    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RED, gl.UNSIGNED_BYTE, sheets.wall.canvas);
                    gl.generateMipmap(gl.TEXTURE_2D);
                }
                for (const [target, flip] of [[mirror, -1], [room, 1]]) {
                    if (flip < 0 && turn++ % 2) continue;       // the reflection is soft: every other time is enough
                    target.begin();
                    gl.useProgram(program);
                    gl.uniform1i(u.uNoise, 1);
                    gl.uniform1i(u.uScreens, 2);
                    gl.uniform1i(u.uWall, 3);
                    gl.uniform3f(u.uCamera, ...eye);
                    gl.uniform3f(u.uLens, ...frame.lens);
                    gl.uniform2f(u.uPicture, ...size);
                    gl.uniform1f(u.uTime, time);
                    gl.uniform1f(u.uFlip, flip);
                    gl.enable(gl.DEPTH_TEST);
                    gl.bindVertexArray(array);
                    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
                    gl.disable(gl.DEPTH_TEST);
                    if (flip > 0) over?.draw(size);
                    target.end();
                }
                return eye;
            }
        };
    };

    // To call first: the screens are drawn once the two fonts are there
    window.Floor.load = async () => {
        if (sheets) return;
        await Promise.all(['17px "Fragment Mono"', '430 27px "Host Grotesk"'].map(font => document.fonts.load(font))).catch(() => {});
        const pen = wall();
        clocks(pen);
        sheets = { screens: screens(), wall: pen };
    };

    window.Floor.frame = (name, screen) => VIEWS[name].frame(screen);
})();
