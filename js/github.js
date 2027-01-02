/* Live GitHub integration: pulls public repos + recent activity
   for SITE_DATA.githubUsername and renders them into #projects.
   The last good result is kept in localStorage: it is drawn at once on
   the next visit, refreshed at most every 10 minutes (to stay well under
   the unauthenticated API rate limit), and still shown if GitHub fails. */
(function () {
    "use strict";

    const USER = SITE_DATA.githubUsername;
    if (!USER) return;

    const repoGrid = document.getElementById("gh-repos");
    const activityList = document.getElementById("gh-activity");
    const statusEl = document.getElementById("gh-status");
    if (!repoGrid || !activityList) return;

    const CACHE_TTL = 10 * 60 * 1000;
    const MAX_REPOS = 6;
    const MAX_EVENTS = 8;

    const LANG_COLORS = {
        C: "#555555",
        "C++": "#f34b7d",
        "C#": "#178600",
        Python: "#3572A5",
        Java: "#b07219",
        JavaScript: "#f1e05a",
        TypeScript: "#3178c6",
        HTML: "#e34c26",
        CSS: "#663399",
        SCSS: "#c6538c",
        Ruby: "#701516",
        Shell: "#89e051",
        PowerShell: "#012456",
        Rust: "#dea584",
        Go: "#00ADD8",
        Lua: "#000080",
        Assembly: "#6E4C13",
        Jupyter: "#DA5B0B",
    };

    const { esc, el } = window; // from render.js

    function relTime(iso) {
        const s = (Date.now() - new Date(iso).getTime()) / 1000;
        if (s < 60) return "just now";
        const m = s / 60;
        if (m < 60) return Math.floor(m) + "m ago";
        const h = m / 60;
        if (h < 24) return Math.floor(h) + "h ago";
        const d = h / 24;
        if (d < 30) return Math.floor(d) + "d ago";
        const mo = d / 30;
        if (mo < 12) return Math.floor(mo) + "mo ago";
        return Math.floor(mo / 12) + "y ago";
    }

    async function fetchJSON(url) {
        const res = await fetch(url, {
            headers: { Accept: "application/vnd.github+json" },
        });
        if (!res.ok) throw new Error("GitHub API " + res.status);
        return res.json();
    }

    // Last good result, kept across visits: { at: ms, repos: [...], events: [...] }.
    const CACHE_KEY = "gh-cache:v1";
    function loadCache() {
        try {
            const c = JSON.parse(localStorage.getItem(CACHE_KEY));
            return c && Array.isArray(c.repos) && Array.isArray(c.events) ? c : null;
        } catch (_) {
            return null; // bad cache: treat as none
        }
    }

    /* ---------- Repos ---------- */

    // Not projects: the profile README and this site's own repository.
    const SKIP = [USER, USER + ".github.io"].map((n) => n.toLowerCase());

    function renderRepos(repos) {
        const top = repos
            .filter((r) => !r.fork && !r.archived && !SKIP.includes(r.name.toLowerCase()))
            .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
            .slice(0, MAX_REPOS);

        repoGrid.innerHTML = "";
        top.forEach((r) => {
            const color = LANG_COLORS[r.language] || "var(--accent)";
            repoGrid.appendChild(
                el(`
        <a class="repo-card card" href="${esc(r.html_url)}" target="_blank" rel="noopener">
          <div class="repo-head">
            <span class="repo-name mono">${esc(r.name)}</span>
            ${r.stargazers_count ? `<span class="repo-stars mono" title="Stars">★ ${r.stargazers_count}</span>` : ""}
          </div>
          <p class="repo-desc">${esc(r.description || "No description yet.")}</p>
          <div class="repo-meta mono">
            ${r.language ? `<span class="repo-lang"><span class="lang-dot" style="background:${color}"></span>${esc(r.language)}</span>` : ""}
            <span class="repo-updated">updated ${relTime(r.pushed_at)}</span>
          </div>
        </a>`)
            );
        });
        return top;
    }

    /* ---------- Activity ---------- */

    const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");

    // Countable kinds, in display order. Any other kind is shown as literal text.
    const KINDS = {
        merged: (n) => "merged " + plural(n, "pull request"),
        opened: (n) => "opened " + plural(n, "pull request"),
        reviewed: (n) => "reviewed " + plural(n, "pull request"),
        push: (n) => plural(n, "push", "pushes"),
        issue: (n) => "opened " + plural(n, "issue"),
        comment: (n) => plural(n, "comment"),
        star: (n) => "starred " + plural(n, "repository", "repositories"),
    };

    const isMerged = (p) =>
        p.action === "merged" || (p.action === "closed" && p.pull_request && p.pull_request.merged);

    // Returns the kind of an event, or null for noise (branch churn, PR bookkeeping).
    function kindOf(ev, mergedPRs) {
        const p = ev.payload || {};
        switch (ev.type) {
            case "PushEvent":
                return "push";
            case "PullRequestEvent":
                if (isMerged(p)) return "merged";
                // An opened PR that was merged later is already counted as merged.
                return p.action === "opened" && !mergedPRs.has(ev.repo.name + "#" + p.number)
                    ? "opened"
                    : null;
            case "PullRequestReviewEvent":
                return "reviewed";
            case "IssuesEvent":
                return p.action === "opened" ? "issue" : null;
            case "IssueCommentEvent":
                return "comment";
            case "WatchEvent":
                return "star";
            case "CreateEvent":
                return p.ref_type === "repository" ? "created the repository" : null;
            case "ForkEvent":
                return "forked";
            case "ReleaseEvent":
                return "released " + ((p.release && p.release.tag_name) || "a new version");
            case "PublicEvent":
                return "open-sourced";
            default:
                return null;
        }
    }

    // One line per repository per day, instead of one line per raw event.
    function groupEvents(events) {
        const sorted = events
            .filter((ev) => ev.repo)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        const mergedPRs = new Set(
            sorted
                .filter((ev) => ev.type === "PullRequestEvent" && isMerged(ev.payload || {}))
                .map((ev) => ev.repo.name + "#" + ev.payload.number)
        );

        const groups = new Map(); // insertion order = newest first
        for (const ev of sorted) {
            const kind = kindOf(ev, mergedPRs);
            if (!kind) continue;
            const star = kind === "star"; // stars span many repos, so they share one line per day
            const label = star ? "" : ev.repo.name.replace(USER + "/", "");
            const key = label + "|" + new Date(ev.created_at).toDateString();
            if (!groups.has(key)) {
                groups.set(key, {
                    label,
                    when: ev.created_at,
                    url: star
                        ? `https://github.com/${USER}?tab=stars`
                        : "https://github.com/" + ev.repo.name,
                    counts: new Map(),
                });
            }
            const counts = groups.get(key).counts;
            counts.set(kind, (counts.get(kind) || 0) + 1);
        }

        return [...groups.values()].slice(0, MAX_EVENTS).map((g) => {
            const parts = [
                ...Object.keys(KINDS).filter((k) => g.counts.has(k)).map((k) => KINDS[k](g.counts.get(k))),
                ...[...g.counts.keys()].filter((k) => !KINDS[k]),
            ];
            return { text: (g.label ? g.label + ": " : "") + parts.join(", "), when: g.when, url: g.url };
        });
    }

    function renderActivity(events) {
        const items = groupEvents(events);

        activityList.innerHTML = "";
        items.forEach((it) => {
            activityList.appendChild(
                el(`
        <li>
          <span class="act-dot" aria-hidden="true"></span>
          <a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.text)}</a>
          <span class="act-time mono">${relTime(it.when)}</span>
        </li>`)
            );
        });
        return items;
    }

    /* ---------- Boot ---------- */

    const setStatus = (text) => { if (statusEl) statusEl.textContent = text; };

    function show(repos, events) {
        const topRepos = renderRepos(repos);
        // Expose for the terminal's `github` command.
        window.__GH = { repos: topRepos, activity: renderActivity(events) };
        return topRepos;
    }

    // Draw the last good result at once; only ask GitHub again once it is older than CACHE_TTL.
    const cached = loadCache();
    if (cached) show(cached.repos, cached.events);
    if (cached && Date.now() - cached.at < CACHE_TTL) {
        setStatus("[ live ]");
        return;
    }
    setStatus("[ syncing... ]");

    Promise.all([
        fetchJSON(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=100`),
        fetchJSON(`https://api.github.com/users/${USER}/events/public?per_page=100`),
    ])
        .then(([repos, events]) => {
            const topRepos = show(repos, events);
            try {
                // Only the shown repos are needed to redraw them; events stay raw for grouping.
                localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), repos: topRepos, events }));
            } catch (_) { /* storage full or blocked: still works, just no cache */ }
            setStatus("[ live ]");
        })
        .catch(() => {
            // Keep showing the last good result if there is one.
            if (cached) return setStatus(`[ cached · ${relTime(cached.at)} ]`);
            setStatus("[ offline ]");
            repoGrid.innerHTML =
                '<p class="gh-error mono">Could not reach the GitHub API right now — ' +
                `find everything at <a href="https://github.com/${USER}" target="_blank" rel="noopener">github.com/${USER}</a>.</p>`;
            const wrap = document.getElementById("gh-activity-wrap");
            if (wrap) wrap.hidden = true;
        });
})();
