/* Hero canvas: particle network with circuit-trace style connections */
(function () {
    "use strict";

    const canvas = document.getElementById("hero-canvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    let particles = [];
    let width = 0;
    let height = 0;
    let rafId = null;

    const DENSITY = 1 / 16000; // particles per px^2
    const MAX_PARTICLES = 110;
    const LINK_DIST = 150;
    const SPEED = 0.35;

    function accent() {
        return getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#2ee6a8";
    }

    // Re-read the accent only when the theme changes, not every frame.
    let rgbTheme = null;
    let rgb = [0, 0, 0];
    function accentRgb() {
        const theme = document.documentElement.dataset.theme;
        if (theme !== rgbTheme) {
            rgbTheme = theme;
            rgb = hexToRgb(accent());
        }
        return rgb;
    }

    function hexToRgb(hex) {
        const h = hex.replace("#", "");
        const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
        const n = parseInt(v, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        // Mobile browsers fire resize when the address bar slides; the hero (100svh) stays put.
        if (rect.width === width && rect.height === height) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        seed();
        if (rafId === null) draw(); // paused or off-screen: a still frame, not a blank canvas
    }

    function seed() {
        const count = Math.min(Math.floor(width * height * DENSITY), MAX_PARTICLES);
        particles = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * SPEED,
            vy: (Math.random() - 0.5) * SPEED,
            r: Math.random() * 1.6 + 0.8,
        }));
    }

    function step() {
        draw();
        rafId = requestAnimationFrame(step);
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        const [cr, cg, cb] = accentRgb();

        for (const p of particles) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < 0 || p.x > width) p.vx *= -1;
            if (p.y < 0 || p.y > height) p.vy *= -1;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.8)`;
            ctx.fill();
        }

        // Circuit-trace links: orthogonal "L" segments instead of straight lines
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const a = particles[i];
                const b = particles[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dist = Math.hypot(dx, dy);
                if (dist > LINK_DIST) continue;

                const alpha = (1 - dist / LINK_DIST) * 0.4;
                ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, a.y); // horizontal then vertical, like a PCB trace
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            }
        }
    }

    function start() {
        if (rafId !== null) return;
        rafId = requestAnimationFrame(step);
    }

    function stop() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    resize();
    window.addEventListener("resize", resize);

    // Runs only while the hero is on screen, the tab is visible and the visitor hasn't paused it.
    const hero = document.getElementById("hero");
    let heroVisible = false;
    let userPaused = false;
    const sync = () => (heroVisible && !document.hidden && !userPaused ? start() : stop());

    new IntersectionObserver(
        (entries) =>
            entries.forEach((e) => {
                heroVisible = e.isIntersecting;
                sync();
            }),
        { threshold: 0 }
    ).observe(hero);

    document.addEventListener("visibilitychange", sync);

    // Pause button (WCAG 2.2.2): stops the traces; the typewriter in main.js reads .paused too.
    const pauseBtn = document.getElementById("hero-pause");
    if (pauseBtn) {
        pauseBtn.addEventListener("click", () => {
            userPaused = !userPaused;
            hero.classList.toggle("paused", userPaused);
            pauseBtn.setAttribute("aria-label", userPaused ? "Play animation" : "Pause animation");
            sync();
        });
    }
})();
