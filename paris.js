/* Paris behind the letters: two photographs of its quays and streets from the 1860s, turned into night.
   scene.js lays the water over the picture made here: red = brightness, green = lights.
   The sky of each photograph has been taken out, so that clouds can drift behind the roofs. */
(() => {
    const within = (x, low, high) => Math.min(high, Math.max(low, x));

    // file: the photograph, cut at the waterline, and below it, half as high, its lights alone.
    // shape: width over height of the photograph. part: share of the file taken by the photograph, then by the lights.
    // frame: how it stands on a screen of a given shape (narrow: a phone, low: a phone held sideways),
    //   with so much room between the water and the top of the screen (high) or the menu (free).
    //   tall: its height in screen heights, across: the point of its width that is in the middle, 0 to 1,
    //   sky: where the free sky for the letters begins, from the middle of the screen and up from the water.
    // path: moves aside, comes closer
    const PLACES = {
        quays: {
            file: 'img/quays.webp', shape: 3.8152, part: [0.65656, 0.32779],
            frame({ wide, narrow, low, free }) {
                if (narrow) {
                    const tall = Math.min(0.29, free * 0.64);
                    return { tall, across: 0.485, sky: [-wide / 2, tall] };
                }
                const tall = low ? 0.42 : within(wide * 0.29, 0.46, 0.5);
                const across = low ? 1 - wide / 2 / tall / this.shape : 0.5;
                return { tall, across, sky: [(0.54 - across) * tall * this.shape, tall / 2] };    // to the right of Notre-Dame
            },
            path: (time, look, pan, away) => [0.012 * Math.sin(time * 0.09) + look * 0.012 - pan * 0.07, 0.10 * away]
        },
        street: {
            file: 'img/street.webp', shape: 2.5321, part: [0.65992, 0.32963],
            frame({ wide, narrow, low, high, free }) {
                const tall = narrow ? within(free * 1.4, high + 0.01, 0.62) : low ? 0.66 : within(wide * 0.43, 0.66, 0.74);
                return { tall, across: narrow ? 0.43 : 0.445, sky: [-wide / 2, tall * 0.4 + 0.015] };    // above the dome
            },
            path: (time, look, pan, away) => [0.006 * Math.sin(time * 0.09) + look * 0.008, 0.03 + 0.02 * Math.sin(time * 0.07) - 0.12 * away]
        }
    };

    const VERTEX = `#version 300 es
out vec2 vPlace;
void main() {
    vPlace = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.;
    gl_Position = vec4(vPlace * 2. - 1., 0., 1.);
}`;
    const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uPhoto, uNoise;
uniform float uTime;
uniform vec2 uPicture;   // width and height of the picture, in screen heights
uniform vec4 uFrame;     // width and height of the photograph, its point in the middle, how far it has moved
uniform vec2 uPart;
in vec2 vPlace;
out vec4 colour;
float smoothNoise(vec2 p) {
    vec2 i = floor(p), f = p - i;
    return texture(uNoise, (i + f * f * (3. - 2. * f) + .5) / 256.).r;
}
float cloud(vec2 p) { return smoothNoise(p) * .56 + smoothNoise(p * 2.1 + 17.) * .28 + smoothNoise(p * 4.3 + 41.) * .16; }
void main() {
    vec2 p = vec2((vPlace.x - .5) * uPicture.x, vPlace.y * uPicture.y);
    float high = cloud(vec2(p.x * 2.4 + 7. + uTime * .012, p.y * 7. + uTime * .004));
    float sky = mix(.335, .215, smoothstep(0., .55, p.y)) + (high - .5) * mix(.06, .16, smoothstep(.05, .4, p.y));

    float across = uFrame.z + (p.x - uFrame.w) / uFrame.x, up = p.y / uFrame.y;
    vec2 photo = texture(uPhoto, vec2(across, 1. - uPart.x * max(0., 1. - up))).ra * step(up, 1.);
    float lights = texture(uPhoto, vec2(across, uPart.y * min(up, .998))).r * step(up, 1.);
    lights *= (.88 + .12 * sin(uTime * 1.3 + across * 160.)) * smoothstep(.3, 2.2, uTime);
    float ends = 1. - .93 * smoothstep(-.045, .012, max(-across, across - 1.));    // beyond its edges, only dark shapes
    lights *= ends;
    float l = sky * (1. - photo.y) + photo.x * ends;                  // the photograph is stored with its sky at zero
    float mist = exp(-p.y / .05) * smoothstep(.35, .75, cloud(vec2(p.x * 3. - uTime * .03, p.y * 9. + uTime * .02)));
    colour = vec4(mix(l, .30, mist * .30), lights, 0., 1.);
}`;

    const photos = {};

    // over: what stands in front of everything, drawn last
    window.Paris = (gl, name, over) => {
        const place = PLACES[name];
        const program = gl.createProgram();
        for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        const u = {};
        for (const key of ['uPhoto', 'uNoise', 'uTime', 'uPicture', 'uFrame', 'uPart']) u[key] = gl.getUniformLocation(program, key);

        // Drawing beyond the left or right edge of a picture shows it again, mirrored
        const filter = () => {
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        };
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photos[name]);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D);
        filter();
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'The view did not compile');

        const nothing = gl.createVertexArray();
        const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
        const drawing = gl.createFramebuffer(), finished = gl.createFramebuffer(), texture = gl.createTexture();
        const colours = gl.createRenderbuffer(), depths = gl.createRenderbuffer();
        let width = 0, height = 0, picture = [1, 1], frame = {}, last = [-1, 0, 0];

        return {
            // width and height in pixels, picture: the same in screen heights, frame: see above
            resize(toWidth, toHeight, toPicture, toFrame) {
                picture = toPicture;
                frame = toFrame;
                last = [-1, 0, 0];
                if (width === toWidth && height === toHeight) return;
                width = toWidth;
                height = toHeight;
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, texture);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
                filter();
                gl.bindFramebuffer(gl.FRAMEBUFFER, finished);
                gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
                gl.bindFramebuffer(gl.FRAMEBUFFER, drawing);
                for (const [buffer, format, attachment] of [[colours, gl.RGBA8, gl.COLOR_ATTACHMENT0], [depths, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
                    gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
                    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
                    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, buffer);
                }
            },

            // look: pointer from -1 to 1, pan: how far the page has moved sideways, away: 1 before and after, 0 in place
            draw(time, look, pan, away) {
                const [side, near] = place.path(time, look, pan, away);
                // Thirty pictures a second are enough while the view hardly moves
                if (Math.abs(time - last[0]) < 0.03 && Math.abs(side - last[1]) + Math.abs(near - last[2]) < 0.0002) return;
                last = [time, side, near];
                const tall = frame.tall * (1 + near);

                gl.bindFramebuffer(gl.FRAMEBUFFER, drawing);
                gl.viewport(0, 0, width, height);
                gl.useProgram(program);
                gl.uniform1i(u.uPhoto, 2);
                gl.uniform1i(u.uNoise, 1);
                gl.uniform1f(u.uTime, time);
                gl.uniform2f(u.uPicture, ...picture);
                gl.uniform4f(u.uFrame, tall * place.shape, tall, frame.across, side);
                gl.uniform2f(u.uPart, ...place.part);
                gl.bindVertexArray(nothing);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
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

    // To call first: a scene can only be made once its photograph is there
    window.Paris.load = async name => {
        const photo = new Image();
        photo.src = PLACES[name].file;
        await photo.decode();
        photos[name] = photo;
    };

    window.Paris.frame = (name, screen) => PLACES[name].frame(screen);
})();
