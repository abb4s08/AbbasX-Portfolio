"use strict";
(() => {
    const one = (selector) => document.querySelector(selector);
    const all = (selector) => Array.from(document.querySelectorAll(selector));
    const hero = one('.hero'), art = one('.hero-art'), portrait = one('.portrait');
    const canvas = one('#field'), ctx = canvas.getContext('2d');
    const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(pointer:fine) and (min-width:901px)');
    let paused = prefersStill.matches, inView = true, frame = 0, last = 0, seconds = 0;
    let w = 0, h = 0, cx = 0, cy = 0, size = 0, small = false;
    let mx = 0, my = 0, tx = 0, ty = 0;
    const clock = one('#clock');
    const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
    function updateClock() { clock.textContent = format.format(new Date()) + ' IST'; }
    updateClock();
    setInterval(updateClock, 15000);
    // Keep motion deterministic so layout changes never reshuffle the stars.
    let seed = 9301;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const stars = Array.from({ length: 225 }, () => [rand(), rand(), rand(), rand() * 6.28]);
    const pi = Math.PI;
    // Draw in portrait-relative units, keeping strokes crisp at every screen size.
    function orbit(s, t) {
        const tau = pi * 2, unit = 1 / s;
        function arc(rx, ry, start, length, width, color) {
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, start, start + length);
            ctx.lineWidth = width * unit;
            ctx.strokeStyle = color;
            ctx.stroke();
        }
        const ticks = small ? 96 : 180;
        for (let major = 0; major < 2; major++) {
            ctx.beginPath();
            for (let i = 0; i < ticks; i++) {
                if (Number(i % 6 === 0) !== major)
                    continue;
                const a = i * tau / ticks + t * .028;
                const x = Math.cos(a), y = Math.sin(a), d = major ? .019 : .007;
                ctx.moveTo(.609 * x, .417 * y);
                ctx.lineTo((.609 + d) * x, (.417 + d) * y);
            }
            ctx.strokeStyle = major ? '#9deaffb0' : '#78bff969';
            ctx.lineWidth = (major ? 1.4 : .9) * unit;
            ctx.stroke();
        }
        // Counter-rotating metal segments and inset illuminated strips.
        for (let i = 0; i < 8; i++) {
            const start = i * pi / 4 - t * .068;
            const tint = i % 2 ? '#a883ff' : '#53dfff';
            arc(.592, .402, start, .68, small ? 3 : 5, tint + '34');
            arc(.592, .402, start, .39, 1.65, tint + 'be');
            arc(.592, .402, start + .437, .045, 2.6, tint + 'bd');
            arc(.647, .456, i * pi / 4 + t * .043, .58, .85, tint + '86');
            arc(.492, .321, i * pi / 4 + t * .13, .33, 1.2, tint + '75');
        }
        for (const [rx, ry, speed, phase, color] of [
            [.564, .378, .34, 3.53, '#36deff'], [.564, .378, .34, .39, '#36deff'],
            [.647, .456, -.215, 2.85, '#b77aff'], [.647, .456, -.215, -.29, '#b77aff']
        ]) {
            const a = phase + t * speed, sign = Math.sign(speed);
            const x = rx * Math.cos(a), y = ry * Math.sin(a);
            // Fade each trail towards its tail.
            const tail = a - sign * .48;
            const fade = ctx.createLinearGradient(rx * Math.cos(tail), ry * Math.sin(tail), x, y);
            fade.addColorStop(0, color + '00');
            fade.addColorStop(.84, color);
            fade.addColorStop(1, '#e4ffff');
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, tail, a, sign < 0);
            ctx.strokeStyle = fade;
            ctx.globalAlpha = .22;
            ctx.lineWidth = 6 * unit;
            ctx.stroke();
            ctx.globalAlpha = .95;
            ctx.lineWidth = 1.9 * unit;
            ctx.stroke();
            const r = (small ? 2.1 : 3.1) * unit;
            const halo = ctx.createRadialGradient(x, y, 0, x, y, 6 * r);
            halo.addColorStop(0, '#fff');
            halo.addColorStop(.18, color);
            halo.addColorStop(1, color + '00');
            ctx.fillStyle = halo;
            ctx.fillRect(x - 6 * r, y - 6 * r, 12 * r, 12 * r);
            ctx.beginPath();
            ctx.arc(x, y, r, 0, tau);
            ctx.fillStyle = '#efffff';
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        // Tracking markers on the outer rim.
        for (let i = 0; i < 4; i++) {
            const a = t * .043 + i * pi / 2 + .65;
            ctx.save();
            ctx.translate(.647 * Math.cos(a), .456 * Math.sin(a));
            ctx.rotate(pi / 4 + .48);
            const r = small ? 3 : 4.3;
            ctx.scale(unit, unit);
            ctx.fillStyle = '#09132b';
            ctx.strokeStyle = '#90eaff';
            ctx.lineWidth = 1.3;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.strokeRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = '#d8ffff';
            ctx.fillRect(-1.3, -1.3, 2.6, 2.6);
            ctx.restore();
        }
    }
    function draw() {
        if (!w || !h)
            return;
        ctx.clearRect(0, 0, w, h);
        const t = seconds, px = cx + mx * 14, py = cy + my * 12, s = size;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const [u, v, k, a] of stars.slice(0, small ? 60 : 135)) {
            ctx.globalAlpha = (.4 + .25 * Math.sin(t * (.4 + k) + a)) * (u < .42 ? .38 : 1);
            ctx.fillStyle = k > .65 ? '#dbcaff' : '#ac90ef';
            ctx.beginPath();
            ctx.arc(w * u + mx * k * 14 + Math.sin(t * .14 + a) * 6, h * v + my * 10 * k + Math.cos(t * .16 + a) * 9, .3 + k ** 3 * 1.25, 0, pi * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.translate(px, py);
        ctx.scale(s, s);
        // Filaments spiral around the portrait on a gently precessing, tilted plane.
        const angle = -.49 + .045 * Math.sin(t * .25) + my * .075;
        ctx.rotate(angle);
        const glow = ctx.createRadialGradient(0, 0, .08, 0, 0, .68);
        glow.addColorStop(0, '#6727df33');
        glow.addColorStop(.6, '#7730ed18');
        glow.addColorStop(1, '#5424ad00');
        ctx.fillStyle = glow;
        ctx.fillRect(-.76, -.76, 1.52, 1.52);
        const lines = small ? 9 : 15;
        for (let i = 0; i < lines; i++) {
            const f = i / (lines - 1);
            const rx = .49 + f * .123, ry = .296 + f * .125;
            ctx.beginPath();
            ctx.ellipse(0, .012, rx, ry, .43 * (f - .5) + .055 * Math.sin(t * .27 + f * 4), 0, 2 * pi);
            ctx.strokeStyle = 'rgba(83,177,255,' + (.062 + .105 * (1 - f)) + ')';
            ctx.lineWidth = (i % 8 === 0 ? 1.05 : .62) / s;
            ctx.stroke();
        }
        const fit = small ? .88 : 1;
        ctx.scale(fit, fit);
        orbit(s * fit, t);
        ctx.restore();
        // A flowing ribbon continues beyond both sides of the canvas.
        const gradient = ctx.createLinearGradient(0, 0, w, 0);
        const stops = small ? [[0, '#9367ffbb'], [.38, '#67dcff'], [1, '#a263ffbb']] :
            [[0, '#8145ff17'], [.3, '#7543df03'], [.43, '#8547ff30'], [.59, '#48e4ff'], [.77, '#7541e8'], [.91, '#c89aff'], [1, '#8642ff92']];
        stops.forEach(([pos, color]) => gradient.addColorStop(pos, color));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = gradient;
        const count = small ? 14 : 24;
        for (let i = 0; i < count; i++) {
            const f = i / (count - 1), q = f - .5, shift = Math.sin(t * .48 + f * 2) * .035 + my * .045;
            ctx.beginPath();
            ctx.moveTo(-.1 * w, py + s * (.18 + q * .22));
            ctx.bezierCurveTo(px - s * 1.08, py + s * (.54 - q * .12 + shift), px - s * .8, py + s * (-.08 + q * .32 + shift), px - s * .38, py + s * (.065 + q * .063));
            ctx.bezierCurveTo(px + s * .05, py + s * (.28 - q * .4), px + s * .25, py + s * (-.035 + q * .22 + shift), px + s * .52, py + s * (-.055 + q * .11));
            ctx.bezierCurveTo(px + s * .72, py + s * (-.08 - q * .25 + shift), px + s * .91, py + s * (-.59 + q * .44 + shift), px + s * 1.5, py - s * .17);
            ctx.lineWidth = i % 7 === 0 ? 1.15 : .68;
            ctx.globalAlpha = .18 + .36 * (1 - Math.abs(q * 2));
            ctx.stroke();
            if (i % 6 === 0) {
                ctx.lineWidth = 12;
                ctx.globalAlpha = .032;
                ctx.stroke();
            }
        }
        ctx.restore();
    }
    function resizeField() {
        w = hero.clientWidth;
        h = hero.clientHeight;
        small = w <= 720;
        const ratio = Math.min(devicePixelRatio || 1, small ? 1.35 : 1.65);
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const box = art.getBoundingClientRect(), base = hero.getBoundingClientRect();
        cx = box.left - base.left + box.width * .5;
        cy = box.top - base.top + box.height * .49;
        size = Math.max(1, Math.min(box.width, box.height));
        draw();
    }
    function tick(now) {
        frame = 0;
        if(document.documentElement.classList.contains('knight-active')) return;
    if (paused || !inView || document.hidden)
            return;
        const elapsed = now - last;
        if (elapsed >= (small ? 39 : 30)) {
            seconds += Math.min(elapsed, 64) / 1000;
            last = now;
            mx += (tx - mx) * .13;
            my += (ty - my) * .13;
            draw();
        }
        frame = requestAnimationFrame(tick);
    }
    function wake() { if (!frame && !paused && inView && !document.hidden)
        frame = requestAnimationFrame(tick); }
    new ResizeObserver(resizeField).observe(hero);
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; wake(); }).observe(hero);
    window.addEventListener('knight-finished',wake,{once:true});
    document.addEventListener('visibilitychange', wake);
    resizeField();
    wake();
    const motionButton = one('#motion-toggle');
    let animations;
    const hasGSAP = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
    if (hasGSAP)
        gsap.registerPlugin(ScrollTrigger);
    function activateMotion(entrance = false) {
        if (!hasGSAP || paused)
            return;
        animations = gsap.context(() => {
            if (entrance && !location.hash && window.scrollY < 8) {
                gsap.timeline({ defaults: { ease: 'power3.out' }, delay: .32 })
                    .from('.header', { opacity: 0, y: -14, duration: .55 })
                    .from('.availability', { opacity: 0, y: 12, duration: .45 }, .05)
                    .from('h1 b', { yPercent: 110, duration: .88, stagger: .105, ease: 'power4.out' }, .11)
                    .from('.hero-art .portrait', { opacity: 0, y: 26, scale: .97, duration: 1.05, clearProps: 'transform,opacity' }, .15)
                    .from('.role-line,.summary,.actions,.hero-foot', { y: 17, opacity: 0, duration: .65, stagger: .09 }, .39);
            }
            const reveal = (selector, offset) => {
                all(selector).forEach(el => {
                    if (el.getBoundingClientRect().top < innerHeight * .9)
                        return;
                    gsap.from(el, { y: offset, opacity: 0, duration: .78, ease: 'power3.out', clearProps: 'transform,opacity',
                        scrollTrigger: { trigger: el, start: 'top 94%', once: true } });
                });
            };
            reveal('.section:not(.contact) h2,.tools h2,.bio p,.skill-list dl>div,.roles article,.academic>div', 23);
            const grade = one('.grade b span');
            const score = { value: 8.82 };
            const gradeStart = { trigger: '.degree-panel', start: 'top 85%', once: true };
            gsap.from('.grade-arc', { strokeDashoffset: 100, duration: 1.55, ease: 'power3.out', scrollTrigger: gradeStart });
            gsap.from(score, { value: 0, duration: 1.55, ease: 'power3.out', scrollTrigger: { ...gradeStart },
                onUpdate: () => { grade.textContent = score.value.toFixed(2); } });
            gsap.from('.credentials > :not(:first-child)', { opacity: 0, y: 36, rotationX: -9, transformPerspective: 850,
                stagger: .12, duration: .78, ease: 'power3.out', clearProps: 'opacity,transform',
                scrollTrigger: { trigger: '.credentials a:nth-child(2)', start: 'top 93%', once: true } });
            reveal('.credentials a:first-child', 26);
            reveal('.event-rail,.project', 38);
            gsap.from('.timeline', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.roles', start: 'top 78%', end: 'bottom 67%', scrub: .55 } });
            gsap.to('.portrait svg', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .55 } });
            gsap.to('.sky', { yPercent: 15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .6 } });
        });
    }
    function motionState() {
        document.documentElement.classList.toggle('paused', paused);
        motionButton.setAttribute('aria-label', paused ? 'Enable animations' : 'Pause animations');
        motionButton.setAttribute('aria-pressed', String(paused));
        motionButton.querySelector('path').setAttribute('d', paused ? 'M7 4L19 12L7 20Z' : 'M8 5v14M16 5v14');
        if (paused) {
            animations?.revert();
            one(".grade b span").textContent = "8.82";
            animations = null;
            all('.portrait,.button,.cover').forEach(e => { e.style.transform = ''; e.style.opacity = ''; });
            tx = ty = mx = my = 0;
            draw();
            const pause = document.querySelector('.play-events[aria-label^="Pause"]');
            pause?.click();
        }
        else {
            wake();
            activateMotion(false);
        }
    }
    motionButton.onclick = () => { paused = !paused; motionState(); };
    prefersStill.addEventListener('change', () => { paused = prefersStill.matches; motionState(); });
    if (paused)
        motionState();
    else
        activateMotion(true);
    const progress = one('.progress');
    function track() {
        const distance = document.documentElement.scrollHeight - innerHeight;
        progress.style.transform = 'scaleX(' + Math.min(1, scrollY / Math.max(1, distance)) + ')';
    }
    addEventListener('scroll', track, { passive: true });
    addEventListener('resize', track);
    track();
    function refresh() { requestAnimationFrame(() => { track(); if (hasGSAP)
        ScrollTrigger.refresh(); }); }
    all('.intern-projects details').forEach(project => project.addEventListener('toggle', refresh));
    const icons = ['python', 'neural-network', 'react', 'postgresql'];
    const icon = one('#tool-icon');
    const rows = all('.skill-list dl>div');
    rows.forEach((row, i) => {
        const term = row.querySelector('dt'), list = row.querySelector('dd');
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.textContent = term.textContent;
        term.replaceChildren(toggle);
        list.id = 'skills-' + i;
        toggle.setAttribute('aria-controls', list.id);
        toggle.setAttribute('aria-expanded', String(i === 0));
        list.hidden = i !== 0;
        toggle.onclick = () => {
            const expand = list.hidden;
            rows.forEach(other => {
                const on = other === row && expand;
                other.querySelector('dd').hidden = !on;
                other.querySelector('button').setAttribute('aria-expanded', String(on));
            });
            if (expand) {
                icon.src = 'assets/tech/' + icons[i] + '.svg';
                if (!paused && hasGSAP)
                    gsap.fromTo(icon, { scale: .8, opacity: .25, rotation: -9 }, { scale: 1, opacity: 1, rotation: 0, duration: .45 });
            }
            refresh();
        };
    });
    all('[data-filter],[data-events]').forEach(button => button.addEventListener('click', () => {
        if (hasGSAP && !paused) {
            const targets = button.hasAttribute('data-filter') ? '.project:not([hidden]) .cover' : '.event-rail article:not([hidden])';
            gsap.fromTo(targets, { opacity: .42, y: 12 }, { opacity: 1, y: 0, duration: .44, stagger: .055, overwrite: 'auto', clearProps: 'opacity,transform' });
        }
        refresh();
    }));
    if (hasGSAP) {
        const moveX = gsap.quickTo(portrait, 'x', { duration: .85, ease: 'power3.out' });
        const moveY = gsap.quickTo(portrait, 'y', { duration: .85, ease: 'power3.out' });
        document.addEventListener('pointermove', event => {
            if (paused || !fine.matches || event.pointerType !== 'mouse')
                return;
            if (inView) {
                tx = (event.clientX / innerWidth - .5) * 2;
                ty = (event.clientY / innerHeight - .5) * 2;
                moveX(tx * 4);
                moveY(ty * 3);
            }
        });
        document.documentElement.addEventListener('pointerleave', () => { tx = ty = 0; });
        all('.button,.project').forEach(el => {
            const cover = el.querySelector('.cover');
            const target = cover || el;
            el.addEventListener('pointermove', e => {
                if (paused || !fine.matches || e.pointerType !== 'mouse')
                    return;
                const rect = el.getBoundingClientRect(), x = (e.clientX - rect.left) / rect.width - .5, y = (e.clientY - rect.top) / rect.height - .5;
                const to = cover ? { rotateY: x * 5, rotateX: -y * 4, transformPerspective: 950 } : { x: x * 11, y: y * 9 };
                gsap.to(target, { ...to, duration: .4, ease: 'power3.out', overwrite: 'auto' });
            });
            el.addEventListener('pointerleave', () => {
                if (!paused && fine.matches)
                    gsap.to(target, { x: 0, y: 0, rotateX: 0, rotateY: 0, duration: .52, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' });
            });
        });
    }
    if (location.hash || paused)
        one('.curtain').hidden = true;
    refresh();
})();
