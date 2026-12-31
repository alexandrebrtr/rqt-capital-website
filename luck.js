// "Could it be luck?" Strategies with no edge at all, tested on five years of random returns.
// Everything here is simulated in the browser. Nothing comes from our own results.
(() => {
    const root = document.querySelector('.luck');
    const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
    const slider = root.querySelector('input'), output = root.querySelector('output');
    const [count, average] = root.querySelectorAll('.average b');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const YEARS = 5, DAYS = 252 * YEARS, REACH = 2;
    const MINT = '#e4f6f3', UNLIT = 'rgba(228, 246, 243, 0.28)', TEXT = '#bac5c2', WHITE = '#f5f9f8', ACCENT = '#fbfed3';

    /* ---------- the experiment ---------- */

    let spare = null;
    const chance = () => {                          // a random daily return, on average zero
        if (spare !== null) {
            const x = spare;
            spare = null;
            return x;
        }
        const r = Math.sqrt(-2 * Math.log(1 - Math.random())), a = 2 * Math.PI * Math.random();
        spare = r * Math.sin(a);
        return r * Math.cos(a);
    };
    const strategy = () => {
        let sum = 0, squares = 0;
        for (let day = 0; day < DAYS; day++) {
            const x = chance();
            sum += x;
            squares += x * x;
        }
        const mean = sum / DAYS;
        return { sharpe: mean / Math.sqrt(squares / DAYS - mean * mean) * Math.sqrt(252), up: Math.random() };
    };

    // The average of the best of n, from the bell curve itself
    const below = x => {
        const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
        const tail = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x / 2) / 2;
        return x < 0 ? tail : 1 - tail;
    };
    const averageBest = n => {
        let sum = 0;
        for (let i = -800; i < 800; i++) sum += (i >= 0) - below((i + 0.5) / 100) ** n;
        return sum / 100 / Math.sqrt(YEARS);
    };

    /* ---------- the picture ---------- */

    let tried = [], wanted = 100, shown = 0, mark = null, began = false, last = 0, running = false;

    const best = n => tried.slice(0, n).reduce((a, b) => (b.sharpe > a.sharpe ? b : a));
    const number = x => x.toFixed(2).replace('-', '−');
    const diamond = (x, y, r) => {
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y);
        ctx.fill();
    };

    const draw = () => {
        const wide = canvas.clientWidth, high = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
        if (canvas.width !== Math.round(wide * dpr) || canvas.height !== Math.round(high * dpr)) {
            canvas.width = Math.round(wide * dpr);
            canvas.height = Math.round(high * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, wide, high);
        // On a phone the result stands above the bell, there is no room beside it
        const small = wide < 600, size = small ? 34 : Math.min(64, wide * 0.075);
        const side = Math.min(40, wide * 0.05) + 6, base = high - 78, line = 78, top = small ? line + 58 : 62;
        const x = sharpe => wide / 2 + Math.max(-1, Math.min(1, sharpe / REACH)) * (wide / 2 - side);
        // the strategies fill the space under a bell curve
        const y = s => base - s.up * (base - top) * Math.exp(-s.sharpe * s.sharpe * YEARS / 2);

        ctx.textAlign = 'center';
        ctx.font = '400 15px "Host Grotesk", sans-serif';
        for (let i = -REACH * 10; i <= REACH * 10; i++) {
            const round = i % 10 === 0;
            ctx.fillStyle = round ? MINT : UNLIT;
            ctx.fillRect(Math.round(x(i / 10)), base + 12, 1, round ? 13 : 8);
            ctx.fillStyle = TEXT;
            if (round) ctx.fillText(String(i / 10).replace('-', '−'), x(i / 10), base + 42);
        }
        ctx.fillText('Sharpe ratio', wide / 2, base + 66);

        const n = Math.round(shown);
        if (!n) return;
        const winner = best(n);
        ctx.fillStyle = 'rgba(228, 246, 243, 0.72)';
        for (let i = 0; i < n; i++) if (tried[i] !== winner) diamond(x(tried[i].sharpe), y(tried[i]), small ? 3 : 3.6);

        // the best one, with its result
        const at = x(mark ?? winner.sharpe), label = n === 1 ? 'The only one' : `Best of ${n.toLocaleString('en')}`;
        const before = at + 26 + Math.max(size * 1.9, ctx.measureText(label).width) > wide, edge = at + (before ? -14 : 14);
        ctx.fillStyle = ACCENT;
        ctx.fillRect(Math.round(at), line, 1, y(winner) - line);
        ctx.shadowColor = 'rgba(251, 254, 211, 0.8)';
        ctx.shadowBlur = 18 * dpr;
        diamond(at, y(winner), 6);
        ctx.shadowBlur = 0;
        ctx.textAlign = before ? 'right' : 'left';
        ctx.fillStyle = TEXT;
        ctx.fillText(label, edge, line + 12);
        ctx.fillStyle = WHITE;
        ctx.font = `380 ${size}px "Host Grotesk", sans-serif`;
        ctx.letterSpacing = '-0.04em';
        ctx.fillText(number(winner.sharpe), edge, line + 18 + size * 0.86);
        ctx.letterSpacing = '0px';
    };

    const frame = now => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        shown = Math.min(wanted, shown + Math.max(18, wanted * 0.75) * dt);
        const goal = best(Math.max(1, Math.round(shown))).sharpe;
        mark = mark === null ? goal : mark + (goal - mark) * (1 - Math.exp(-dt * 12));
        if (Math.abs(goal - mark) < 0.002) mark = goal;
        running = shown < wanted || mark !== goal;
        draw();
        if (running) requestAnimationFrame(frame);
    };
    const play = () => {
        if (still) {
            shown = wanted;
            mark = null;
            draw();
        } else if (!running) {
            running = true;
            last = performance.now();
            requestAnimationFrame(frame);
        }
    };

    /* ---------- the controls ---------- */

    // Each step of the slider multiplies the number of strategies, from 1 to 1,000
    const set = () => {
        wanted = Math.round(10 ** (slider.value / 20));
        while (tried.length < wanted) tried.push(strategy());
        shown = Math.min(shown, wanted);
        const text = wanted.toLocaleString('en');
        output.textContent = count.textContent = text;
        average.textContent = number(Math.abs(averageBest(wanted)));
        const strategies = wanted > 1 ? 'strategies' : 'strategy';
        slider.setAttribute('aria-valuetext', `${text} ${strategies}`);
        canvas.setAttribute('aria-label', `${text} useless ${strategies} placed by Sharpe ratio. The best one reaches ${number(best(wanted).sharpe)} by luck alone.`);
    };
    slider.addEventListener('input', () => {
        set();
        shown = wanted;
        play();
    });
    root.querySelector('button').addEventListener('click', () => {
        tried = [];
        shown = 0;
        mark = null;
        set();
        play();
    });

    root.querySelector('.try').hidden = false;
    canvas.removeAttribute('aria-hidden');
    canvas.setAttribute('role', 'img');
    set();
    new ResizeObserver(() => { if (began) draw(); }).observe(canvas);
    new IntersectionObserver((entries, observer) => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        began = true;
        document.fonts.load('400 15px "Host Grotesk"').finally(play);
    }, { threshold: 0.3 }).observe(canvas);
})();
