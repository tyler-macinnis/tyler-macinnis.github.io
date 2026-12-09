/* Main: typewriter, theme toggle, nav, scroll reveal */
(function () {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Typewriter ---------- */
    const tw = document.getElementById("typewriter");
    const PHRASES =
        typeof SITE_DATA !== "undefined" && SITE_DATA.typewriterPhrases.length
            ? SITE_DATA.typewriterPhrases
            : ["Embedded Software Engineer"];

    if (tw) {
        let pi = 0;
        let ci = 0;
        let deleting = false;

        (function tick() {
            const phrase = PHRASES[pi];
            if (!deleting) {
                ci++;
                tw.textContent = phrase.slice(0, ci);
                if (ci === phrase.length) {
                    deleting = true;
                    setTimeout(tick, 1800);
                    return;
                }
                setTimeout(tick, 55 + Math.random() * 50);
            } else {
                ci--;
                tw.textContent = phrase.slice(0, ci);
                if (ci === 0) {
                    deleting = false;
                    pi = (pi + 1) % PHRASES.length;
                    setTimeout(tick, 350);
                    return;
                }
                setTimeout(tick, 28);
            }
        })();
    }

    /* ---------- Theme toggle ---------- */
    const root = document.documentElement;
    const themeBtn = document.getElementById("theme-toggle");

    // localStorage throws when cookies are blocked; a crash here would leave .reveal sections invisible.
    let savedTheme = null;
    try {
        savedTheme = localStorage.getItem("theme");
    } catch (_) { /* storage blocked — use default */ }
    if (savedTheme === "light" || savedTheme === "dark") {
        root.dataset.theme = savedTheme;
    }

    if (themeBtn) {
        themeBtn.addEventListener("click", () => {
            const next = root.dataset.theme === "dark" ? "light" : "dark";
            const apply = () => { root.dataset.theme = next; };
            // Cross-fade where supported; instant otherwise.
            if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
            else apply();
            try {
                localStorage.setItem("theme", next);
            } catch (_) { /* storage blocked — theme lasts this visit only */ }
        });
    }

    /* ---------- Mobile nav ---------- */
    const nav = document.querySelector(".nav");
    const navToggle = document.querySelector(".nav-toggle");

    if (nav && navToggle) {
        navToggle.addEventListener("click", () => {
            const open = nav.classList.toggle("open");
            navToggle.setAttribute("aria-expanded", String(open));
        });
        nav.querySelectorAll(".nav-links a").forEach((a) =>
            a.addEventListener("click", () => {
                nav.classList.remove("open");
                navToggle.setAttribute("aria-expanded", "false");
            })
        );
        // Close the mobile menu when tapping anywhere outside it.
        document.addEventListener("click", (e) => {
            if (nav.classList.contains("open") && !nav.contains(e.target)) {
                nav.classList.remove("open");
                navToggle.setAttribute("aria-expanded", "false");
            }
        });
    }

    /* ---------- Scroll reveal ---------- */
    const revealEls = document.querySelectorAll(".reveal");
    if (reduceMotion) {
        revealEls.forEach((el) => el.classList.add("visible"));
    } else {
        const io = new IntersectionObserver(
            (entries) => {
                let i = 0; // stagger elements that enter together (e.g. a row of cards)
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.style.animationDelay = i++ * 70 + "ms";
                        entry.target.classList.add("visible");
                        io.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12 }
        );
        revealEls.forEach((el) => io.observe(el));
    }

    /* ---------- Project carousel ---------- */
    // Advances slowly while on screen; hover or focus pauses it, and any manual navigation stops it for good.
    const carousel = document.querySelector(".project-carousel");
    if (carousel) {
        const track = carousel.querySelector(".project-track");
        const slides = track.children;
        const dotsEl = carousel.querySelector(".carousel-dots");
        const dots = Array.from(slides, (s, i) => {
            const d = document.createElement("button");
            d.type = "button";
            d.className = "carousel-dot";
            d.setAttribute("aria-label", "Show project " + (i + 1) + ": " + s.querySelector("h3").textContent);
            return dotsEl.appendChild(d);
        });
        const SECONDS_PER_SLIDE = 8;
        let current = 0, auto = true, paused = false, inView = false, idle = 0;

        const go = (i) => {
            current = (i + slides.length) % slides.length;
            track.scrollTo({
                left: slides[current].offsetLeft - slides[0].offsetLeft,
                behavior: reduceMotion ? "auto" : "smooth",
            });
        };
        const syncDots = () => {
            current = Math.round((track.scrollLeft / track.scrollWidth) * slides.length);
            dots.forEach((d, i) => d.setAttribute("aria-current", String(i === current)));
        };
        const stop = () => { auto = false; };

        track.addEventListener("scroll", syncDots, { passive: true });
        syncDots();
        dots.forEach((d, i) => d.addEventListener("click", () => { stop(); go(i); }));
        carousel.querySelectorAll(".carousel-btn").forEach((b) =>
            b.addEventListener("click", () => { stop(); go(current + Number(b.dataset.step)); })
        );
        track.addEventListener("pointerdown", stop); // swipe or drag
        track.addEventListener("keydown", stop); // arrow-key scrolling
        carousel.addEventListener("mouseenter", () => { paused = true; });
        carousel.addEventListener("mouseleave", () => { paused = false; });
        carousel.addEventListener("focusin", () => { paused = true; });
        carousel.addEventListener("focusout", () => { paused = false; });
        new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.5 }).observe(carousel);

        // Counting idle seconds gives a full interval after the user stops hovering or scrolls back to it.
        setInterval(() => {
            if (!auto || paused || !inView || document.hidden) idle = 0;
            else if (++idle >= SECONDS_PER_SLIDE) { idle = 0; go(current + 1); }
        }, 1000);
    }

    /* ---------- Active nav link ---------- */
    // The section crossing a line 40% down the viewport is the current one.
    // shortcut: on very tall screens the last section may never reach the line; add a bottom-of-page check if that shows up.
    const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
    const spy = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                navLinks.forEach((a) => {
                    if (a.hash === "#" + entry.target.id) a.setAttribute("aria-current", "location");
                    else a.removeAttribute("aria-current");
                });
            });
        },
        { rootMargin: "-40% 0px -60% 0px" }
    );
    document.querySelectorAll("main > section[id]").forEach((s) => spy.observe(s));

    /* ---------- Footer year ---------- */
    const year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());
})();
