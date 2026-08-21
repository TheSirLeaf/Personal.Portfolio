(function () {
    'use strict';

    var KEY = 'portfolio-theme';

    function current() {
        return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    }

    window.siteTheme = {
        toggle: function () {
            var next = current() === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            try { localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
        }
    };
})();
