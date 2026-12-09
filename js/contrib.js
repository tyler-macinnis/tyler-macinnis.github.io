/* Interactive running-total contribution graph (#contributions).
   Daily counts come from contributions.json, which the profile repo's
   GitHub Action regenerates every day: { start: "YYYY-MM-DD", counts: [n, ...] }. */
(function () {
    "use strict";

    const USER = SITE_DATA.githubUsername;
    const card = document.getElementById("contributions");
    if (!USER || !card) return;

    const URL = `https://raw.githubusercontent.com/${USER}/${USER}/main/profile/contributions.json`;
    const chart = document.getElementById("contrib-chart");
    const svg = chart.querySelector("svg");
    const tip = chart.querySelector(".contrib-tip");
    const totalEl = document.getElementById("contrib-total");
    const rangeEl = document.getElementById("contrib-range");
    const buttons = card.querySelectorAll(".contrib-periods button");

    const DAY = 864e5;
    const H = 260, L = 48, R = 12, T = 12, B = 28;
    const fmtNum = (n) => n.toLocaleString("en-US");
    const fmtDate = (t) =>
        new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

    function niceMax(v) {
        if (v <= 4) return 4;
        const p = 10 ** Math.floor(Math.log10(v / 4));
        return [1, 2, 2.5, 5, 10].map((m) => m * p * 4).find((n) => n >= v);
    }

    let days = []; // [{ t: ms since epoch (UTC midnight), n: count }]
    let view = null; // what is drawn right now, for hover lookups

    function draw(span, animate) {
        const W = chart.clientWidth;
        const slice = span ? days.slice(-span) : days;
        let run = 0;
        const pts = slice.map((d) => ({ t: d.t, n: d.n, total: (run += d.n) }));
        const max = niceMax(run);
        const pw = W - L - R, ph = H - T - B;
        const x = (i) => L + (pts.length > 1 ? (i / (pts.length - 1)) * pw : pw);
        const y = (v) => T + ph - (v / max) * ph;
        view = { pts, x, y, pw };

        const line = "M" + pts.map((p, i) => x(i).toFixed(1) + "," + y(p.total).toFixed(1)).join("L");
        const grid = [0, 1, 2, 3, 4].map((k) => {
            const v = (max / 4) * k;
            return `<line class="c-grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>` +
                `<text class="c-axis" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmtNum(v)}</text>`;
        }).join("");
        const mid = Math.floor((pts.length - 1) / 2);
        const xs = [[0, "start"], [mid, "middle"], [pts.length - 1, "end"]]
            .map(([i, a]) => `<text class="c-axis" x="${x(i)}" y="${H - 8}" text-anchor="${a}">${fmtDate(pts[i].t)}</text>`).join("");

        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("aria-label",
            `Running total of GitHub contributions: ${fmtNum(run)} from ${fmtDate(pts[0].t)} to ${fmtDate(pts.at(-1).t)}`);
        svg.innerHTML = `
      <defs><linearGradient id="c-fill" x1="0" y1="0" x2="0" y2="1">
        <stop class="c-stop" offset="0" stop-opacity=".35"/><stop class="c-stop" offset="1" stop-opacity="0"/>
      </linearGradient></defs>
      ${grid}
      <path class="c-area" d="${line}L${x(pts.length - 1)},${y(0)}L${L},${y(0)}Z" fill="url(#c-fill)"/>
      <path class="c-line${animate ? " c-animate" : ""}" d="${line}" pathLength="1"/>
      ${xs}
      <line class="c-guide" y1="${T}" y2="${T + ph}" visibility="hidden"/>
      <circle class="c-dot" r="4" visibility="hidden"/>`;

        totalEl.textContent = fmtNum(run);
        rangeEl.textContent = `contributions · ${fmtDate(pts[0].t)} – ${fmtDate(pts.at(-1).t)}`;
    }

    function hover(e) {
        if (!view) return;
        const { pts, x, y, pw } = view;
        const px = e.clientX - svg.getBoundingClientRect().left;
        const i = Math.max(0, Math.min(pts.length - 1, Math.round(((px - L) / pw) * (pts.length - 1))));
        const p = pts[i];
        const guide = svg.querySelector(".c-guide"), dot = svg.querySelector(".c-dot");
        guide.setAttribute("x1", x(i)); guide.setAttribute("x2", x(i));
        dot.setAttribute("cx", x(i)); dot.setAttribute("cy", y(p.total));
        guide.setAttribute("visibility", "visible"); dot.setAttribute("visibility", "visible");

        tip.innerHTML = `<strong>${fmtNum(p.total)}</strong> total<br>+${fmtNum(p.n)} on ${fmtDate(p.t)}`;
        tip.hidden = false;
        // Keep the tooltip inside the chart: flip to the left of the cursor near the right edge.
        const left = x(i) + 12 + tip.offsetWidth > chart.clientWidth ? x(i) - 12 - tip.offsetWidth : x(i) + 12;
        tip.style.left = left + "px";
        tip.style.top = Math.max(0, y(p.total) - tip.offsetHeight - 8) + "px";
    }

    function unhover() {
        tip.hidden = true;
        svg.querySelectorAll(".c-guide, .c-dot").forEach((n) => n.setAttribute("visibility", "hidden"));
    }

    const span = () => Number(card.querySelector('.contrib-periods [aria-pressed="true"]').dataset.days);

    buttons.forEach((b) =>
        b.addEventListener("click", () => {
            buttons.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
            draw(span(), true);
        })
    );
    svg.addEventListener("pointermove", hover);
    svg.addEventListener("pointerleave", unhover);

    fetch(URL)
        .then((r) => {
            if (!r.ok) throw new Error("contributions.json " + r.status);
            return r.json();
        })
        .then(({ start, counts }) => {
            const t0 = Date.parse(start + "T00:00:00Z");
            days = counts.map((n, i) => ({ t: t0 + i * DAY, n }));
            draw(span(), true);
            let lastW = chart.clientWidth;
            // Redraw on width changes only; the observer's first call would cut the intro animation short.
            new ResizeObserver(() => {
                if (chart.clientWidth !== lastW) draw(span(), false);
                lastW = chart.clientWidth;
            }).observe(chart);
        })
        .catch(() => {
            card.hidden = true;
        });
})();
