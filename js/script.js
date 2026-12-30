(function () {
    'use strict';

    /**
     * Normalize a URL pathname so "/" and "/index.html" can be compared consistently.
     * @param {string} pathname
     * @returns {string}
     */
    function normalizePath(pathname) {
        if (!pathname || pathname === '/') {
            return '/index.html';
        }
        return pathname.endsWith('/') ? pathname + 'index.html' : pathname;
    }

    /**
     * Check whether the user prefers reduced motion.
     * @returns {boolean}
     */
    function prefersReducedMotion() {
        return (
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        );
    }

    /**
     * Move keyboard focus to a scrolled target without leaving permanent tabindex attributes.
     * @param {HTMLElement} target
     */
    function focusTarget(target) {
        var addedTabIndex = false;

        if (!target.hasAttribute('tabindex') && target.tabIndex < 0) {
            target.setAttribute('tabindex', '-1');
            addedTabIndex = true;
        }

        try {
            target.focus({ preventScroll: true });
        } catch (err) {
            target.focus();
        }

        if (addedTabIndex) {
            target.addEventListener(
                'blur',
                function handleBlur() {
                    target.removeAttribute('tabindex');
                },
                { once: true }
            );
        }
    }

    /**
     * Enable smooth scrolling and keyboard focus management for same-page hash links,
     * including links written as "index.html#contact" or "earn.html#contact" on that page.
     */
    function initSmoothScrolling() {
        var links = document.querySelectorAll('a[href*="#"]');
        var currentPath = normalizePath(window.location.pathname);

        links.forEach(function (link) {
            link.addEventListener('click', function (event) {
                if (
                    event.defaultPrevented ||
                    event.button !== 0 ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                ) {
                    return;
                }

                var rawHref = link.getAttribute('href');
                if (!rawHref || rawHref === '#') {
                    return;
                }

                var linkTarget = (link.getAttribute('target') || '').trim().toLowerCase();
                if (link.hasAttribute('download') || (linkTarget && linkTarget !== '_self')) {
                    return;
                }

                var targetUrl;
                try {
                    targetUrl = new URL(rawHref, window.location.href);
                } catch (err) {
                    return;
                }

                if (
                    targetUrl.origin !== window.location.origin ||
                    normalizePath(targetUrl.pathname) !== currentPath ||
                    !targetUrl.hash ||
                    targetUrl.hash === '#'
                ) {
                    return;
                }

                var targetId;
                try {
                    targetId = decodeURIComponent(targetUrl.hash.slice(1));
                } catch (err) {
                    return;
                }

                var target = document.getElementById(targetId);
                if (!target) {
                    return;
                }

                event.preventDefault();

                target.scrollIntoView({
                    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                    block: 'start'
                });

                if (
                    window.history &&
                    typeof window.history.pushState === 'function' &&
                    window.location.hash !== targetUrl.hash
                ) {
                    try {
                        window.history.pushState(null, '', targetUrl.hash);
                    } catch (err) {
                        // Ignore history errors in restricted environments (e.g., some file:// contexts).
                    }
                }

                focusTarget(target);
            });
        });
    }

    /**
     * Mark the current page link in primary navigation with aria-current="page"
     * when not already declared in HTML and when a single unambiguous match exists.
     */
    function initCurrentNavLink() {
        var nav = document.querySelector('header nav');
        if (!nav || nav.querySelector('[aria-current="page"]')) {
            return;
        }

        var currentPath = normalizePath(window.location.pathname);
        var links = nav.querySelectorAll('ul a[href]');
        var matches = [];

        links.forEach(function (link) {
            var rawHref = link.getAttribute('href');
            if (!rawHref || rawHref.indexOf('#') === 0) {
                return;
            }

            var linkUrl;
            try {
                linkUrl = new URL(rawHref, window.location.href);
            } catch (err) {
                return;
            }

            if (
                linkUrl.origin === window.location.origin &&
                normalizePath(linkUrl.pathname) === currentPath &&
                !linkUrl.hash
            ) {
                matches.push(link);
            }
        });

        if (matches.length === 1) {
            matches[0].setAttribute('aria-current', 'page');
        }
    }

    function init() {
        initSmoothScrolling();
        initCurrentNavLink();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
