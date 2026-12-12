/* Main: typewriter, theme toggle, nav */
(function () {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Typewriter ---------- */
    // Starts on the first phrase in full, types one round through the rest, then rests on
    // the first again (moving text must stop). The hero's pause button holds it mid-word.
    const tw = document.getElementById("typewriter");
    const hero = document.getElementById("hero");
    const PHRASES =
        typeof SITE_DATA !== "undefined" && SITE_DATA.typewriterPhrases.length
            ? SITE_DATA.typewriterPhrases
            : ["Embedded Software Engineer"];

    if (tw) {
        const srText = document.getElementById("typewriter-text");
        if (srText) srText.textContent = PHRASES.join(", "); // screen readers get every phrase, never half of one
        tw.textContent = PHRASES[0];

        let pi = 0;
        let ci = PHRASES[0].length;
        let deleting = true;
        const rest = () => tw.parentElement.classList.add("rest");

        const tick = () => {
            if (hero && hero.classList.contains("paused")) return setTimeout(tick, 250);
            const phrase = PHRASES[pi];
            if (!deleting) {
                tw.textContent = phrase.slice(0, ++ci);
                if (ci < phrase.length) return setTimeout(tick, 55 + Math.random() * 50);
                if (pi === 0) return rest(); // back on the first phrase: done
                deleting = true;
                return setTimeout(tick, 1800);
            }
            tw.textContent = phrase.slice(0, --ci);
            if (ci > 0) return setTimeout(tick, 28);
            deleting = false;
            pi = (pi + 1) % PHRASES.length;
            setTimeout(tick, 350);
        };

        if (PHRASES.length > 1) setTimeout(tick, 2500);
        else rest();
    }

    /* ---------- Theme toggle ---------- */
    const root = document.documentElement;
    const themeBtn = document.getElementById("theme-toggle");

    // localStorage throws when cookies are blocked; a crash here would stop the nav scripts below.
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
