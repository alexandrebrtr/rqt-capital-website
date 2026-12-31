(() => {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const smooth = (a, b, x) => {
        const t = clamp((x - a) / (b - a));
        return t * t * (3 - 2 * t);
    };

    // With reduced motion, the page is a plain vertical page with still pictures
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const low = matchMedia('(max-height: 540px) and (orientation: landscape)');
    const journey = $('.journey'), stage = $('.stage'), track = $('.track'), opening = $('.opening');
    const panels = $$('.panel'), route = $$('.route li'), pulse = $('.pulse'), ruler = $('.ruler'), more = $('.more'), ring = $('.ring'), footer = $('footer');

    /* ---------- the two scenes of the trading floor ---------- */

    // Its screens show the code of the page
    const files = $$('.code code').map(code => ({ name: code.dataset.name, text: code.textContent }));

    const scene = (element, place) => {
        let skyline = null, room, quality = 1, before = 0, sum = 0, count = 0, settled = false, born = null;
        // a still picture takes over when the scene cannot be drawn
        const onfail = () => {
            view.off = true;
            const picture = document.createElement('div');
            picture.className = 'skyline off';
            view.element.replaceWith(picture);
            view.element = picture;
        };
        const onready = () => still && view.draw(20, [0, 0], 0, 0);
        const view = {
            element,
            off: false,
            // seconds since the scene is ready: its fonts may arrive after the page
            age: time => (skyline?.ready ? time - (born ??= time) : 0),
            start() {
                if (skyline || view.off) return;
                skyline = Scene(element, { place, files, still, onready, onfail });
                if (!skyline) onfail();
                view.resize();
            },
            draw: (...args) => skyline?.draw(...args),
            resize(space = room) {
                room = space;
                // six million pixels at most, for very large screens
                skyline?.resize(Math.min(1.5, devicePixelRatio || 1, Math.sqrt(6e6 / (innerWidth * innerHeight))) * quality, room);
                onready();
            },
            // Too slow? Draw with fewer pixels, as long as it really makes a difference
            watch(ms) {
                if (settled) return;
                sum += Math.min(ms, 60);
                if (++count < 40) return;
                const mean = sum / count;
                sum = count = 0;
                if (mean <= 22) {
                    before = 0;
                } else if (before && mean > before * 0.88) {
                    quality /= 0.75;
                    settled = true;
                    view.resize();
                } else if (quality > 0.5) {
                    before = mean;
                    quality *= 0.75;
                    view.resize();
                }
            }
        };
        return view;
    };
    const first = scene($('.stage .skyline'), 'floor');
    const second = scene($('footer .skyline'), 'aisle');
    first.start();
    // The second scene waits until the first has settled, or until it comes near
    setTimeout(second.start, 7000);
    // Still pictures too show the right time on their clocks
    if (still) setInterval(() => { first.resize(); second.resize(); }, 60000);
    new IntersectionObserver(entries => entries[0].isIntersecting && second.start(), { rootMargin: '100% 0px' }).observe(footer);

    /* ---------- the four solids ---------- */

    const POSE = {
        cylinder: [0.4, 0.46, 1],
        octahedron: [0.36, 0.32, 3.4],
        sphere: [0.5, 0.4, 5.6],
        cube: [Math.PI / 4, Math.asin(Math.tan(Math.PI / 6)), 7.9]
    };
    const solids = panels.map(panel => {
        const canvas = $('canvas', panel);
        const [yaw, pitch, seed] = POSE[canvas.dataset.solid];
        return { panel, canvas, ctx: canvas.getContext('2d'), shape: Solids.shapes[canvas.dataset.solid], yaw, pitch, seed };
    });
    const drawSolid = (s, turn, tilt, time) => {
        s.ctx.clearRect(0, 0, s.box, s.box);
        Solids.drawSolid(s.ctx, s.box, s.shape, { yaw: s.yaw + turn, pitch: s.pitch + tilt, seed: s.seed, time });
    };

    /* ---------- layout ---------- */

    let width = 0, height = 0, distance = 0, stops = [0];

    if (!still) {
        journey.classList.add('pinned');
        const anchor = document.createElement('div');
        anchor.className = 'anchor';
        $('.panels').removeAttribute('id');
        anchor.id = 'approach';
        journey.append(anchor);
    }

    const layout = () => {
        width = stage.clientWidth;
        height = stage.clientHeight;
        const dpr = Math.min(2, devicePixelRatio || 1);
        // The solids give way when the text needs the room above the path
        for (const s of solids) s.canvas.style.width = '';
        const over = still || low.matches ? 0 : 20 + Math.max(...panels.map(panel => {
            const text = $('p', panel);
            return text.offsetTop + text.offsetHeight - $('.route', panel).offsetTop;
        }));
        const least = solids[0].canvas.clientWidth - over;
        if (over > 0) for (const s of solids) s.canvas.style.width = `${least > 64 ? least : 0}px`;
        for (const s of solids) {
            s.box = s.canvas.clientWidth;
            s.canvas.width = s.canvas.height = Math.round(s.box * dpr);
            s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (still) drawSolid(s, 0, 0, 0);
        }
        if (!still) {
            for (const s of solids) {
                s.centre = s.panel.offsetLeft + s.panel.offsetWidth / 2;
                s.half = s.panel.offsetWidth / 2;
            }
            route.places = route.map(step => step.offsetLeft + step.offsetWidth / 2 + step.closest('.route').offsetLeft + step.closest('.panel').offsetLeft);
            stops = [0, ...solids.map(s => s.centre - width / 2)];
            distance = stops[stops.length - 1];
            journey.style.height = `${height + distance}px`;
            $('.anchor').style.top = `${stops[1]}px`;
            ruler.width = 220 * dpr;
            ruler.height = 18 * dpr;
            ruler.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        // The letters stand above the title, or beside it on a phone held sideways
        const title = $('h1');
        first.resize(low.matches
            ? { left: title.offsetLeft + title.offsetWidth, top: 76 }
            : { top: width > 600 ? 88 : 74, bottom: title.offsetTop - 16 });
        second.resize({ top: low.matches ? 66 : 76, bottom: $('footer p').offsetTop - 16 });
        current();
    };

    /* ---------- drawing ---------- */

    const look = [0, 0], aim = [0, 0];
    let position = 0;

    const drawRuler = progress => {
        const ctx = ruler.getContext('2d');
        ctx.clearRect(0, 0, 220, 18);
        for (let i = 0; i <= 36; i++) {
            const near = Math.exp(-(((i / 36 - progress) * 13) ** 2));
            const h = 6 + near * 11;
            ctx.fillStyle = `rgba(228, 246, 243, ${0.3 + near * 0.7})`;
            ctx.fillRect(Math.round(i * 6.08), (18 - h) / 2, 1, h);
        }
    };

    const drawStage = time => {
        track.style.transform = `translate3d(${-position}px, 0, 0)`;
        const along = position / stops[1];
        const gone = smooth(0.24, 0.72, along);
        const age = first.age(time);
        first.element.style.opacity = (1 - gone) * (first.off ? 1 : smooth(0, 0.9, age));
        if (gone < 1) first.draw(age, look, clamp(along), position / width);
        more.style.opacity = 1 - smooth(0.05, 0.3, along);
        for (const s of solids) {
            const from = (s.centre - position - width / 2) / width;
            if (s.box && Math.abs(from) < 0.5 + s.half / width) {
                drawSolid(s, from * 2.3 + look[0] * 0.22 + Math.sin(time * 0.45 + s.seed) * 0.05, look[1] * 0.12, time * 0.035);
            }
        }
        const shown = smooth(0.55, 0.95, along);
        ruler.style.opacity = pulse.style.opacity = shown;
        if (!shown) return;
        const progress = clamp((position - stops[1]) / (distance - stops[1]));
        drawRuler(progress);
        // A light follows the path: it passes the first step at the start, the last one at the end
        const light = route.places[0] + position - stops[1] + progress * (route.places[2] - route.places[0]);
        pulse.style.transform = `translate3d(${light - position}px, 0, 0)`;
        pulse.style.setProperty('--tail', `${Math.min(width / 2, light - solids[0].centre + solids[0].half)}px`);
        route.forEach((step, i) => step.classList.toggle('on', route.places[i] < light + 2));
    };

    const drawFooter = time => {
        const seen = (scrollY + innerHeight - footer.offsetTop) / footer.offsetHeight;
        if (!second.off) second.element.style.opacity = smooth(0, 0.9, second.age(time));
        second.draw(time + 10, look, 1 - smooth(0.3, 0.97, seen), 0);
    };

    /* ---------- moving ---------- */

    const target = () => clamp(scrollY - journey.offsetTop, 0, distance);
    const seen = new Set();
    let running = false, start = 0, last = 0;

    const frame = now => {
        if (!seen.size || document.hidden) {
            running = false;
            return;
        }
        const ms = now - last;
        const dt = Math.min(0.05, ms / 1000);
        const time = (now - start) / 1000;
        last = now;
        for (let i = 0; i < 2; i++) look[i] += (aim[i] - look[i]) * (1 - Math.exp(-dt * 4));
        if (seen.has(stage)) {
            position += (target() - position) * (1 - Math.exp(-dt * (coarse ? 26 : 10)));
            if (Math.abs(target() - position) < 0.1) position = target();
            // Before drawing: a scene that changes size is empty until it is drawn again
            if (time > 1.5 && position < stops[1] * 0.7) first.watch(ms);
            drawStage(time);
        }
        if (seen.has(footer)) {
            second.watch(ms);
            drawFooter(time);
        }
        requestAnimationFrame(frame);
    };
    const run = () => {
        if (running || still) return;
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
    };

    /* ---------- menu ---------- */

    const links = $$('.bar nav a').concat($('.bar .last'));
    const current = () => {
        const middle = scrollY + innerHeight / 2;
        const approach = still ? $('#approach').offsetTop : journey.offsetTop + (stops[1] + innerHeight) / 2;
        const id = middle >= $('#contact').offsetTop ? 'contact'
            : middle >= $('#progress').offsetTop ? 'progress'
            : middle >= $('#firm').offsetTop ? 'firm'
            : middle >= approach ? 'approach' : 'top';
        for (const link of links) {
            if (link.hash === `#${id}`) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        }
    };

    layout();
    addEventListener('scroll', current, { passive: true });
    new ResizeObserver(() => {
        if (stage.clientWidth !== width || stage.clientHeight !== height) layout();
    }).observe(stage);

    if (!still) {
        position = target();
        start = performance.now();
        const observer = new IntersectionObserver(entries => {
            for (const { target: element, isIntersecting } of entries) {
                if (isIntersecting) seen.add(element);
                else seen.delete(element);
            }
            run();
        });
        observer.observe(stage);
        observer.observe(footer);
        document.addEventListener('visibilitychange', run);

        // Sideways gestures follow the same path as the vertical scroll
        const step = by => {
            const gap = i => Math.abs(stops[i] - target());
            const here = stops.reduce((best, _, i) => (gap(i) < gap(best) ? i : best), 0);
            scrollTo({ top: journey.offsetTop + stops[clamp(here + by, 0, stops.length - 1)], behavior: 'smooth' });
        };
        stage.addEventListener('wheel', event => {
            if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
            event.preventDefault();
            scrollBy({ top: event.deltaX, behavior: 'instant' });
        }, { passive: false });
        let touch = null;
        stage.addEventListener('touchstart', event => { touch = event.touches[0]; }, { passive: true });
        stage.addEventListener('touchend', event => {
            const dx = event.changedTouches[0].clientX - touch.clientX;
            const dy = event.changedTouches[0].clientY - touch.clientY;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
        }, { passive: true });
        addEventListener('keydown', event => {
            if (!seen.has(stage) || event.altKey || event.metaKey || event.ctrlKey || event.target.closest?.('input, textarea')) return;
            if (event.key === 'ArrowRight') step(1);
            if (event.key === 'ArrowLeft') step(-1);
        });
        // Keyboard focus on a link that has slid out of view brings it back
        opening.addEventListener('focusin', event => {
            if (event.target.matches(':focus-visible') && target() > 40) scrollTo({ top: journey.offsetTop });
        });

        // The ring replaces the pointer over the moving scene, not over its links
        let mouse = null;
        const point = () => {
            if (mouse) ring.classList.toggle('on', document.elementFromPoint(...mouse)?.closest('a, .stage') === stage);
        };
        addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse') return;
            mouse = [event.clientX, event.clientY];
            aim[0] = event.clientX / width * 2 - 1;
            aim[1] = event.clientY / height * 2 - 1;
            ring.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
            point();
        }, { passive: true });
        addEventListener('scroll', point, { passive: true });
        document.documentElement.addEventListener('pointerleave', () => { mouse = null; ring.classList.remove('on'); });
        stage.addEventListener('pointerdown', () => ring.classList.add('press'));
        addEventListener('pointerup', () => ring.classList.remove('press'));
    }

    /* ---------- code: the three files share one window ---------- */

    const pages = $$('.files figure'), tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Files');
    const open = chosen => pages.forEach((page, i) => {
        page.classList.toggle('open', i === chosen);
        tabs.children[i].setAttribute('aria-selected', i === chosen);
        tabs.children[i].tabIndex = i === chosen ? 0 : -1;
    });
    pages.forEach((page, i) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.id = `file-${i}`;
        const [name, ending] = $('b', page).textContent.split('.');
        const extension = document.createElement('span');
        extension.textContent = `.${ending}`;
        tab.append(name, extension);
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', page.id = `code-${i}`);
        page.setAttribute('role', 'tabpanel');
        page.setAttribute('aria-labelledby', tab.id);
        tab.addEventListener('click', () => open(i));
        tabs.append(tab);
    });
    tabs.addEventListener('keydown', event => {
        const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!by) return;
        const next = (pages.findIndex(page => page.classList.contains('open')) + by + pages.length) % pages.length;
        open(next);
        tabs.children[next].focus();
    });
    $('.files').before(tabs);
    open(0);

    /* ---------- contact form ---------- */

    const form = $('form');
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const button = $('button', form), status = $('.status', form);
        button.disabled = true;
        status.textContent = 'Sending…';
        try {
            const answer = await fetch(form.action, {
                method: 'POST',
                headers: { Accept: 'application/json' },
                body: new FormData(form)
            });
            if (!answer.ok) throw new Error(answer.status);
            form.reset();
            status.textContent = 'Message sent. We will reply by email.';
        } catch {
            status.textContent = 'The message could not be sent. Please try again, or write to us on LinkedIn.';
        }
        button.disabled = false;
    });
})();
