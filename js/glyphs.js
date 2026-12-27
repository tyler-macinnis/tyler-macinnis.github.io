/* Startup render: the hero name is typeset character by character out of this file's own
   source code, then resolves into the real heading while the loose characters drift off.
   It builds on load and again every time the name scrolls back into view. Runs only when the inline script in <head> has set <html class="intro"> (motion allowed). */
(function glyphs() {
    "use strict";

    const root = document.documentElement;
    if (!root.classList.contains("intro")) return;
    root.classList.add("intro-run"); // tells the <head> failsafe this script made it

    const hero = document.getElementById("hero");
    const name = document.querySelector(".hero-name");
    if (!hero || !name) return root.classList.remove("intro");

    const SRC = glyphs.toString().replace(/\s+/g, ""); // the characters the name is built from
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const BUILD = 2.4; // seconds until the last character lands
    const FLIGHT = 0.45; // seconds a character takes to land
    const FADE = 0.55; // seconds the finished build takes to hand over to the real heading
    const RELEASE = 1.1; // seconds the loose characters drift before the canvas goes
    const PAD = { t: 70, r: 190, b: 50, l: 24 }; // room around the name for characters in flight
    const STAGES = [[0, "tracing outline"], [0.3, "filling glyphs"], [0.6, "typesetting surface"]];

    const ease = (p) => 1 - Math.pow(1 - p, 3);
    const rnd = Math.random;
    const cssVar = (v) => getComputedStyle(root).getPropertyValue(v).trim();

    // The rest of the hero rises as the build passes each mark.
    const rest = [...name.parentElement.children].filter((c) => c !== name);
    const MARKS = [0.3, 0.5, 0.68, 0.84];
    const progress = (p) => rest.forEach((c, i) => p >= (MARKS[i] ?? 0.84) && c.classList.add("in"));
    const reveal = () => name.classList.add("in");

    let stop = null; // ends the build in flight, if there is one
    let built = false; // the name is showing, or on its way
    let first = true; // the load-time build, which the rest of the hero waits on

    // The heading's text, drawn glyph for glyph where the browser laid it out, so wrapping,
    // letter-spacing and kerning all match the real thing.
    function textBitmap(el) {
        const M = 12; // descenders and side bearings fall outside the element's box
        const box = el.getBoundingClientRect();
        const w = Math.ceil(box.width) + M * 2;
        const h = Math.ceil(box.height) + M * 2;
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const m = c.getContext("2d", { willReadFrequently: true });
        const cs = getComputedStyle(el);
        m.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const ascent = m.measureText("M").fontBoundingBoxAscent;
        const range = document.createRange();
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let node; (node = walker.nextNode());) {
            for (let i = 0; i < node.length; i++) {
                range.setStart(node, i);
                range.setEnd(node, i + 1);
                const r = range.getBoundingClientRect();
                if (r.width) m.fillText(node.data[i], r.left - box.left + M, r.top - box.top + M + ascent);
            }
        }
        return { data: m.getImageData(0, 0, w, h).data, w, h, x: box.left - M, y: box.top - M };
    }

    // Cuts the bitmap into character cells and measures how much of each the text covers.
    // `sx` and `sy` shift the grid by a fraction of a cell, for layers that fill each other's gaps.
    function cells(bmp, px, sx, sy) {
        const cw = px * 0.6;
        const cols = Math.ceil(bmp.w / cw);
        const rows = Math.ceil(bmp.h / px);
        const out = [];
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const x0 = (col + sx) * cw;
                const y0 = (row + sy) * px;
                let a = 0;
                let n = 0;
                for (let y = Math.floor(y0); y < Math.min(bmp.h, y0 + px); y++) {
                    for (let x = Math.floor(x0); x < Math.min(bmp.w, x0 + cw); x++) {
                        a += bmp.data[(y * bmp.w + x) * 4 + 3];
                        n++;
                    }
                }
                // The character comes from the cell's place on the page, so the name reads
                // as a window onto one continuous wall of code.
                const ch = SRC[(row * cols + col + Math.round(sx * 28)) % SRC.length];
                if (n) out.push({ x: x0, y: y0, ch, cover: a / n / 255 });
            }
        }
        return out;
    }

    // Every character of the build: where it lands, when it sets off and where from.
    function plan(bmp, px) {
        const accent = cssVar("--accent");
        const bright = cssVar("--heading");
        const D = BUILD - FLIGHT;
        const base = root.dataset.theme === "light" ? 0.5 : 0.3; // dark ink on a light ground needs more weight
        const list = [];
        // Four interleaved grids: the first draws the letters, the rest pack them solid.
        [[0, 0], [0.5, 0.5], [0.25, 0.75], [0.75, 0.25]].forEach(([sx, sy], layer) => {
            for (const c of cells(bmp, px, sx, sy)) {
                if (c.cover < (layer ? 0.5 : 0.35)) continue;
                const u = (c.x / bmp.w) * 0.8 + (c.y / bmp.h) * 0.2; // left to right, top line first
                let t0;
                if (layer) t0 = 0.5 + u * 0.25 + rnd() * 0.25; // typesetting: packing the surface
                else if (c.cover < 0.8) t0 = 0.02 + u * 0.36 + rnd() * 0.06; // tracing: outlines sweep across first
                else t0 = 0.24 + u * 0.4 + rnd() * 0.1; // filling
                const lit = rnd() < 0.1; // a few catch the light
                list.push({
                    x: c.x,
                    y: c.y,
                    ch: c.ch,
                    style: lit ? bright : accent,
                    a: lit ? 0.9 : base + rnd() * 0.4 + (1 - c.y / bmp.h) * 0.3, // brighter towards the top
                    t0: t0 * D,
                    dx: 24 + rnd() * 150, // drifts in from the traces on the right
                    dy: (rnd() - 0.5) * 70,
                });
            }
        });
        return list;
    }

    function build(inputs) {
        const size = parseFloat(getComputedStyle(name).fontSize);
        const px = Math.min(6, Math.max(4, size / 17));
        const bmp = textBitmap(name);
        const list = plan(bmp, px);
        const total = list.length;

        const heroBox = hero.getBoundingClientRect();
        const left = bmp.x - heroBox.left - PAD.l;
        const top = bmp.y - heroBox.top - PAD.t;
        // The canvas sits on whole pixels; the leftover fraction moves the drawing instead.
        const ox = PAD.l + (left - Math.floor(left));
        const oy = PAD.t + (top - Math.floor(top));
        const W = Math.ceil(bmp.w + PAD.l + PAD.r + 1);
        const H = Math.ceil(bmp.h + PAD.t + PAD.b + 1);

        const canvas = document.createElement("canvas");
        canvas.className = "glyph-canvas";
        canvas.setAttribute("aria-hidden", "true");
        canvas.style.cssText = `left:${Math.floor(left)}px;top:${Math.floor(top)}px;width:${W}px;height:${H}px`;
        const layer = document.createElement("canvas"); // landed characters, drawn once
        const [ctx, lctx] = [canvas, layer].map((c) => {
            c.width = W * DPR;
            c.height = H * DPR;
            const x = c.getContext("2d");
            x.setTransform(DPR, 0, 0, DPR, ox * DPR, oy * DPR);
            x.font = `500 ${px}px "JetBrains Mono", ui-monospace, monospace`;
            x.textBaseline = "top";
            return x;
        });

        // Status readout, bottom left of the hero. The .glyph-hud-wide parts drop out on phones.
        const hud = document.createElement("div");
        hud.className = "glyph-hud mono";
        hud.setAttribute("aria-hidden", "true");
        hud.innerHTML =
            '<div><span class="glyph-hud-wide"></span><span class="glyph-hud-status"></span></div>' +
            '<div><span class="glyph-hud-wide"></span><span></span></div>';
        const [hudFile, hudStatus, hudFrame, hudCount] = hud.querySelectorAll("span");
        hudFile.textContent = `js/glyphs.js › typeset("${name.textContent.trim()}")  `;
        hero.append(canvas, hud);

        const frames = Math.round((BUILD + RELEASE) * 60);
        const pad3 = (n) => String(n).padStart(3, "0");
        const count = (n) => n.toLocaleString("en-US");
        const spark = cssVar("--heading");
        const width = window.innerWidth;
        let sparks = [];
        let released = [];
        let t = 0;
        let last = 0;
        let tick = 0;
        let landed = 0;
        let rel = -1; // when the release began; -1 while still building
        let raf = 0;

        // how: nothing = ran to the end; "skip" = show the heading now; "leave" = the heading
        // scrolled away mid-build, so it stays unbuilt for the next visit.
        function end(how) {
            cancelAnimationFrame(raf);
            inputs.forEach((ev) => window.removeEventListener(ev, skip));
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", resume);
            canvas.remove();
            stop = null;
            if (how !== "leave") reveal();
            progress(1);
            if (how) return hud.remove();
            hud.classList.add("out");
            setTimeout(() => hud.remove(), 450);
        }
        stop = end;

        // A new width would leave the build stranded where the heading used to be. (Phones fire
        // resize as the address bar slides, with the width unchanged.)
        const skip = () => end("skip");
        const resize = () => window.innerWidth !== width && end("skip");
        inputs.forEach((ev) => window.addEventListener(ev, skip, { passive: true }));
        window.addEventListener("resize", resize);

        // Time spent in a background tab doesn't count: the build picks up where it stopped.
        function resume() {
            last = 0;
        }
        document.addEventListener("visibilitychange", resume);

        function step(now) {
            const dt = last ? (now - last) / 1000 : 0; // real time, so a slow device still finishes on schedule
            last = now;
            t += dt;

            const fade = rel < 0 ? 1 : 1 - ease(Math.min(1, (t - rel) / FADE));
            ctx.clearRect(-ox, -oy, W, H);
            if (fade > 0) {
                ctx.globalAlpha = fade;
                ctx.drawImage(layer, -ox, -oy, W, H);
            }

            if (rel < 0) {
                for (const g of list) {
                    if (g.done || t < g.t0) continue;
                    const p = Math.min(1, (t - g.t0) / FLIGHT);
                    const e = ease(p);
                    ctx.globalAlpha = g.a * p;
                    ctx.fillStyle = g.style;
                    if (p >= 1) {
                        g.done = true;
                        landed++;
                        lctx.globalAlpha = g.a;
                        lctx.fillStyle = g.style;
                        lctx.fillText(g.ch, g.x, g.y);
                        ctx.fillText(g.ch, g.x, g.y);
                    } else {
                        // still scrambling until it is nearly home
                        const ch = p < 0.7 ? SRC[(rnd() * SRC.length) | 0] : g.ch;
                        ctx.fillText(ch, g.x + g.dx * (1 - e), g.y + g.dy * (1 - e));
                    }
                }
                // A few landed characters flare, so the surface never sits still.
                if (tick++ % 4 === 0) sparks = Array.from({ length: 10 }, () => list[(rnd() * total) | 0]);
                ctx.globalAlpha = 0.9;
                ctx.fillStyle = spark;
                for (const g of sparks) if (g.done) ctx.fillText(g.ch, g.x, g.y);

                if (t >= BUILD) {
                    rel = t;
                    reveal();
                    released = list.filter(() => rnd() < 0.22);
                    for (const g of released) {
                        g.vx = (rnd() - 0.5) * 34;
                        g.vy = -(24 + rnd() * 70);
                        g.life = 0.5 + rnd() * 0.6;
                    }
                }
            } else {
                // Release: loose characters peel off, rise and dissolve.
                const age = t - rel;
                for (const g of released) {
                    const k = age / g.life;
                    if (k >= 1) continue;
                    ctx.globalAlpha = g.a * (1 - k);
                    ctx.fillStyle = g.style;
                    const ch = k > 0.45 ? SRC[(rnd() * SRC.length) | 0] : g.ch;
                    ctx.fillText(ch, g.x + g.vx * age + Math.sin(age * 5 + g.x) * 5 * k, g.y + g.vy * age * (0.4 + k));
                }
                if (age >= RELEASE) return end();
            }

            const p = Math.min(1, t / BUILD);
            let status = "releasing glyphs";
            if (rel < 0) for (const [at, label] of STAGES) if (p >= at) status = label;
            hudStatus.textContent = "● " + status;
            const bar = Math.round(p * 16);
            hudFrame.textContent = `frame ${pad3(Math.min(Math.round(t * 60), frames))}/${pad3(frames)}  `;
            hudCount.textContent = `[${"█".repeat(bar)}${"░".repeat(16 - bar)}]  ${count(landed)} / ${count(total)} glyphs`;
            progress(p);

            raf = requestAnimationFrame(step);
        }
        raf = requestAnimationFrame(step);
    }

    // The build is drawn in the page's fonts, so the first one gives them a moment to arrive.
    const fonts = Promise.all([
        document.fonts.load(`500 ${parseFloat(getComputedStyle(name).fontSize)}px "Host Grotesk"`),
        document.fonts.load('500 6px "JetBrains Mono"'),
    ]).catch(() => { });

    function start() {
        built = true;
        Promise.race([fonts, new Promise((r) => setTimeout(r, 1200))])
            .then(() => {
                if (!built) return; // scrolled away again while waiting
                // On load the rest of the hero is waiting too, so a click or a key shows it all at once.
                build(first ? ["pointerdown", "keydown"] : []);
                first = false;
            })
            .catch(() => {
                reveal();
                progress(1);
            });
    }

    // Builds when the name comes into view below the nav bar, and clears it once it is fully
    // out of view, so every return to the top of the page gets a fresh build. The clearing
    // happens off screen: nobody sees the name go.
    new IntersectionObserver(
        (entries) => {
            const e = entries[entries.length - 1];
            if (!e.isIntersecting) {
                built = false;
                if (stop) stop("leave");
                name.classList.remove("in");
                progress(1); // arriving mid-page: the rest of the hero has nothing to wait for
            } else if (e.intersectionRatio >= 0.3 && !built) {
                start();
            }
        },
        { threshold: [0, 0.3], rootMargin: `-${parseFloat(cssVar("--nav-h")) || 0}px 0px 0px 0px` }
    ).observe(name);
})();
