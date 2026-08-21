/* ============================================================
   site.js — theme persistence + page-transition wave
   ============================================================ */
(function () {
    'use strict';

    /* ---------------- Config ---------------- */

    var THEME_KEY = 'portfolio-theme';
    var NAV_MARK = 'page-wave-nav';

    var COVER_MS = 260;         // keep in sync with .page-wave.cover::after (.26s)
    var REVEAL_DELAY_MS = 120;  // beat after ev:load so the new paint lands under cover
    var ECHO_COOLDOWN_MS = 600; // ignore non-user navigation cycles right after a reveal
    var STUCK_MS = 2500;        // absolute maximum time the screen may stay covered

    var DEBUG = true; // TODO: set back to false after verifying the fix

    /* ---------------- Debug ---------------- */

    var dbgLines = [];
    var dbgBox = null;

    function dbg(msg) {
        var line = '[' + performance.now().toFixed(0) + 'ms] ' + msg;
        dbgLines.push(line);
        if (dbgLines.length > 14) dbgLines.shift();
        console.debug('[wave] ' + line);
        if (!DEBUG) return;
        if (!dbgBox || !dbgBox.isConnected) {
            dbgBox = document.createElement('div');
            dbgBox.id = 'page-wave-debug';
            dbgBox.setAttribute('aria-hidden', 'true');
            dbgBox.style.cssText = 'position:fixed;bottom:8px;left:8px;z-index:10000;' +
                'background:rgba(0,0,0,.78);color:#7CFC98;font:11px/1.45 Consolas,monospace;' +
                'padding:6px 9px;border-radius:6px;max-width:72vw;white-space:pre-wrap;' +
                'pointer-events:none;';
            (document.documentElement || document.body).appendChild(dbgBox);
        }
        dbgBox.textContent = dbgLines.join('\n');
    }

    /* ---------------- State ---------------- */

    // idle -> covering -> covered -> revealing -> idle
    var phase = 'idle';
    var navTimer = null;
    var stuckTimer = null;
    var revealTimer = null;
    var lastRevealAt = -Infinity;

    /* ---------------- Theme ---------------- */

    function currentTheme() {
        return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    }

    function applyTheme(theme) {
        var root = document.documentElement;
        root.setAttribute('data-theme', theme);
        root.setAttribute('data-bs-theme', theme);
    }

    function persistTheme(theme) {
        try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* private mode */ }
        try {
            document.cookie = THEME_KEY + '=' + theme + '; path=/; max-age=31536000; samesite=lax';
        } catch (e) { /* ignore */ }
    }

    function reapplySavedTheme() {
        var theme;
        try { theme = localStorage.getItem(THEME_KEY); } catch (e) { }
        if (theme !== 'light' && theme !== 'dark') {
            theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
        }
        if (currentTheme() !== theme) {
            applyTheme(theme);
            dbg('theme reapplied -> ' + theme);
        }
    }

    window.siteTheme = {
        current: currentTheme,
        toggle: function () {
            var next = currentTheme() === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            persistTheme(next);
        }
    };

    /* ---------------- Wave element ---------------- */

    function getWave() {
        var el = document.getElementById('page-wave');
        if (!el) {
            // Remove stray copies inside <body>: enhanced navigation recreates
            // those and they would sit on top of / reset the real one.
            var strays = document.querySelectorAll('.page-wave');
            for (var i = 0; i < strays.length; i++) {
                strays[i].parentNode.removeChild(strays[i]);
                dbg('removed stray .page-wave inside body');
            }
            el = document.createElement('div');
            el.id = 'page-wave';
            el.className = 'page-wave';
            el.setAttribute('aria-hidden', 'true');
            // Append to <html>, NOT <body>: enhanced navigation patches the
            // body and would recreate (and reset) an element living there.
            (document.documentElement || document.body).appendChild(el);
        }
        return el;
    }

    function playWave(el, cls) {
        el.classList.remove('cover', 'run', 'run-full');
        void el.offsetWidth; // force reflow so the animation restarts
        el.classList.add(cls);
    }

    /* ---------------- Integrity watchdog ---------------- */

    // Enhanced navigation resets/strips our wave element mid-transition
    // (observed: class gone between ev:start and ev:load). A per-frame
    // watchdog restores coverage BEFORE the browser paints, so a frame can
    // never slip through uncovered.
    var integrityRunning = false;

    function startIntegrity() {
        if (integrityRunning) return;
        integrityRunning = true;
        requestAnimationFrame(integrityStep);
    }

    function integrityStep() {
        if (phase === 'idle') {
            integrityRunning = false;
            return;
        }

        var el = document.getElementById('page-wave');
        var alive = el && el.isConnected &&
            (el.classList.contains('cover') || el.classList.contains('run') ||
             el.classList.contains('run-full'));

        if (!alive) {
            el = getWave();
            playWave(el, phase === 'revealing' ? 'run' : 'cover');
            dbg('integrity: restored (' + phase + ')');
        }

        requestAnimationFrame(integrityStep);
    }

    /* ---------------- Choreography ---------------- */

    function startCovering(userInitiated) {
        if (phase === 'covering' || phase === 'covered') {
            dbg('cover skipped (phase=' + phase + ')');
            return;
        }
        // Swallow "echo" cycles fired right after a reveal (e.g. redirects).
        if (!userInitiated && performance.now() - lastRevealAt < ECHO_COOLDOWN_MS) {
            dbg('cover skipped (echo cooldown)');
            return;
        }

        phase = 'covering';
        playWave(getWave(), 'cover');
        startIntegrity();
        clearTimeout(stuckTimer);
        stuckTimer = setTimeout(function () {
            dbg('STUCK -> force reveal');
            phase = 'idle';
            playWave(getWave(), 'run');
        }, STUCK_MS);
        dbg('covering (' + (userInitiated ? 'click' : 'blazor') + ')');
    }

    function beginNavigation(url) {
        startCovering(true);
        try { sessionStorage.setItem(NAV_MARK, String(Date.now())); } catch (e) { }

        clearTimeout(navTimer);
        navTimer = setTimeout(function () {
            // If a navigation already went through by another path, do not
            // start a second one — that would replay the wave.
            if (phase !== 'covering') {
                dbg('navigateTo skipped (phase=' + phase + ')');
                return;
            }
            phase = 'covered';
            dbg('navigateTo -> ' + url);
            try {
                window.Blazor.navigateTo(url, false);
            } catch (err) {
                dbg('navigateTo threw: ' + err.message + ' | location.assign');
                location.assign(url); // Blazor unavailable: full reload
            }
        }, COVER_MS);
    }

    // Fired by Blazor when an enhanced navigation begins (covers back/forward too).
    function onNavigationStart() {
        dbg('ev:start (phase=' + phase + ')');
        startCovering(false);
    }

    // Fired once the fetched document has been handed over to Blazor. With
    // static SSR the new content is already in place at this point (verified:
    // zero post-load DOM mutations), so a short fixed beat is enough before
    // pulling the wave away.
    function onNavigationLoad() {
        dbg('ev:load (phase=' + phase + ')');
        if (phase !== 'covering' && phase !== 'covered') return; // duplicate/stray
        clearTimeout(stuckTimer);
        clearTimeout(navTimer);

        reapplySavedTheme();
        phase = 'revealing';
        clearTimeout(revealTimer);
        revealTimer = setTimeout(doReveal, REVEAL_DELAY_MS);
    }

    function doReveal() {
        if (phase !== 'revealing') return;
        playWave(getWave(), 'run');
        lastRevealAt = performance.now();
        phase = 'idle'; // watchdog stops; the run animation plays itself out
        dbg('revealed');
    }

    /* ---------------- Link interception ---------------- */

    function isInternalLink(a) {
        if (!a || !a.href) return false;
        if (a.target && a.target !== '_self') return false;
        if (a.hasAttribute('download')) return false;
        if (a.relList && a.relList.contains('external')) return false;
        if (a.protocol !== location.protocol || a.host !== location.host) return false;
        if (a.protocol !== 'http:' && a.protocol !== 'https:') return false;
        return true;
    }

    // Intercept internal link clicks: cover the screen first, and only then
    // hand over to Blazor, so the content swap happens while hidden.
    document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0) return;
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

        var t = e.target;
        var a = t && t.closest ? t.closest('a') : null;
        if (!a || !isInternalLink(a)) return;

        var dest = new URL(a.href);
        if (dest.hash && dest.pathname === location.pathname && dest.search === location.search) {
            return; // plain anchor scroll on the current page
        }

        e.preventDefault();
        e.stopImmediatePropagation(); // keep ALL other handlers (incl. Blazor) out

        // Culture switch: set the cookie client-side and go straight to the
        // target page, skipping the /culture/... redirect endpoint (an extra
        // navigation cycle makes the wave sweep twice).
        var cultureMatch = dest.pathname.match(/^\/culture\/(pt-BR|en-US)$/i);
        if (cultureMatch) {
            var target = dest.searchParams.get('redirectTo') || '/';
            var culture = cultureMatch[1];
            document.cookie = '.AspNetCore.Culture=c=' + culture + '|uic=' + culture +
                '; path=/; max-age=31536000; samesite=lax';
            dbg('culture click -> ' + culture + ' target=' + target);
            beginNavigation((new URL(target, location.origin)).href);
            return;
        }

        dbg('click -> ' + dest.pathname);
        beginNavigation(a.href);
    }, true);

    /* ---------------- Blazor wiring ---------------- */

    // Blazor exposes its navigation event dispatcher as Blazor.addEventListener.
    // This script runs before blazor.web.js, so poll until the global exists.
    (function registerNavListener() {
        if (window.Blazor && typeof window.Blazor.addEventListener === 'function') {
            window.Blazor.addEventListener('enhancednavigationstart', onNavigationStart);
            window.Blazor.addEventListener('enhancedload', onNavigationLoad);
            dbg('listeners registered');
        } else {
            setTimeout(registerNavListener, 50);
        }
    })();

    /* ---------------- Initial sweep ---------------- */

    // On a full page load, play the sweep once — unless this load is the
    // fallback of a navigation we just covered (then the new page simply
    // appears; replaying the wave would read as a double pass).
    var navMark = 0;
    try { navMark = Number(sessionStorage.getItem(NAV_MARK)) || 0; } catch (e) { }
    if (Date.now() - navMark > 1500) {
        playWave(getWave(), 'run-full');
        dbg('initial run-full');
    } else {
        dbg('full reload mid-transition: initial sweep suppressed');
    }
})();
