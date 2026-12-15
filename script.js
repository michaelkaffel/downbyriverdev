const nav = document.getElementById('nav');
const navLinks = document.querySelector('.nav-links');
const hamburger = document.querySelector('.hamburger')

window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 10);
});

hamburger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('nav-open');
    hamburger.setAttribute('aria-expanded', open);
    hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});

navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
        navLinks.classList.remove('nav-open');
        hamburger.setAttribute('aria-expanded', false);
        hamburger.setAttribute('aria-label', 'Open menu');
    });
});
// Cal.com booking popup — same approach as mtnmedmassage (GetStarted.astro).
// Cal's standard loader: queues Cal(...) calls until embed.js has loaded.
(function (C, A, L) {
    let p = function (a, ar) { a.q.push(ar); };
    let d = C.document;
    C.Cal = C.Cal || function () {
        let cal = C.Cal;
        let ar = arguments;
        if (!cal.loaded) {
            cal.ns = {};
            cal.q = cal.q || [];
            d.head.appendChild(d.createElement('script')).src = A;
            cal.loaded = true;
        }
        if (ar[0] === L) {
            const api = function () { p(api, arguments); };
            const namespace = ar[1];
            api.q = api.q || [];
            if (typeof namespace === 'string') {
                cal.ns[namespace] = cal.ns[namespace] || api;
                p(cal.ns[namespace], ar);
                p(cal, ['initNamespace', namespace]);
            } else p(cal, ar);
            return;
        }
        p(cal, ar);
    };
})(window, 'https://app.cal.com/embed/embed.js', 'init');

Cal('init', { origin: 'https://cal.com' });
Cal('ui', {
    theme: 'light',
    cssVarsPerTheme: { light: { 'cal-brand': '#CF8B68' } }, // --tc
    hideEventTypeDetails: false,
    layout: 'month_view',
});

// Open the popup ourselves rather than relying on Cal's data-cal-link
// auto-binding, which misses clicks made before embed.js loads. Cal('modal')
// is queued, so even an early click gets the popup. If embed.js fails, or the
// visitor ctrl/cmd/middle-clicks, the link opens cal.com normally.
(function () {
    const book = document.getElementById('book');
    const calScript = document.querySelector('script[src="https://app.cal.com/embed/embed.js"]');
    let calFailed = false;
    calScript?.addEventListener('error', () => { calFailed = true; });

    book?.addEventListener('click', (e) => {
        if (calFailed || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        Cal('modal', {
            calLink: book.dataset.calPopup,
            config: { layout: 'month_view' },
        });
    });
})();

// ============================================
// COOKIE CONSENT — ported from mtnmedmassage CookieConsent.astro
// GA never loads until the visitor clicks Accept: before that the page makes
// no requests to googletagmanager.com, and Decline means GA never loads (a
// hard gate, not Consent Mode). The choice is stored in localStorage, so the
// banner shows once per browser; storage errors count as "nothing stored".
// "Cookie settings" in the footer reopens it. Declining after GA has loaded
// clears its cookies and reloads, which is the clean way to drop it.
// ============================================
(function () {
    const CONSENT_KEY = 'dbr-cookie-consent';
    const GA_ID = 'G-731KL02RXE';

    const banner = document.querySelector('[data-cookie-banner]');
    if (!banner) return;
    let gaLoaded = false;

    const read = () => {
        try { return window.localStorage.getItem(CONSENT_KEY); } catch { return null; }
    };

    const write = (value) => {
        try { window.localStorage.setItem(CONSENT_KEY, value); } catch { /* won't persist */ }
    };

    const loadGA = () => {
        if (gaLoaded) return;
        gaLoaded = true;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function gtag() { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', GA_ID);
        const s = document.createElement('script');
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
        document.head.appendChild(s);
    };

    // GA's own cookies (_ga, _ga_<id>) on this host and its parent domain
    const clearGACookies = () => {
        const host = location.hostname;
        const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`];
        document.cookie
            .split(';')
            .map((c) => c.split('=')[0].trim())
            .filter((name) => name.startsWith('_ga'))
            .forEach((name) =>
                domains.forEach((d) => {
                    document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`;
                }),
            );
    };

    // While the banner is up, keep keyboard focus from scrolling under it
    // (WCAG 2.4.11): the page's scroll-padding-bottom tracks its height.
    const root = document.documentElement;
    const syncPadding = () =>
        root.style.setProperty('--cookie-banner-h', banner.hidden ? '0px' : `${banner.offsetHeight}px`);
    if ('ResizeObserver' in window) new ResizeObserver(syncPadding).observe(banner);

    const show = () => {
        banner.hidden = false;
        syncPadding();
    };

    const respond = (value) => {
        write(value);
        banner.hidden = true;
        syncPadding();
        if (value === 'accepted') {
            loadGA();
        } else if (gaLoaded) {
            clearGACookies();
            location.reload();
        }
    };

    banner.querySelectorAll('[data-consent]').forEach((btn) =>
        btn.addEventListener('click', () => respond(btn.dataset.consent)),
    );

    document.querySelectorAll('[data-cookie-settings-wrap]').forEach((el) => { el.hidden = false; });

    document.querySelectorAll('[data-cookie-settings]').forEach((el) =>
        el.addEventListener('click', (e) => {
            e.preventDefault();
            show();
            banner.querySelector('.cookie-accept').focus();
        }),
    );

    const stored = read();
    if (stored === 'accepted') loadGA();
    else if (stored !== 'declined') show();
})();

// ============================================
// PRIVACY & ACCESSIBILITY MODAL — ported from mtnmedmassage PrivacyModal.astro
// Opened by any link to #privacy and by visiting /#privacy directly.
// Without JS, :target shows it inline instead.
// ============================================
(function () {
    const dialog = document.getElementById('privacy');
    if (!dialog || typeof dialog.showModal !== 'function') return;

    const open = () => {
        if (!dialog.open) dialog.showModal();
    };

    document.querySelectorAll('a[href="#privacy"], a[href="/#privacy"]').forEach((link) =>
        link.addEventListener('click', (e) => {
            e.preventDefault();
            open();
        }),
    );

    // drop a #privacy hash on close so reloading doesn't reopen it
    const clearHash = () => {
        if (location.hash === '#privacy') {
            history.replaceState(null, '', location.pathname + location.search);
        }
    };
    const close = () => {
        dialog.close();
        clearHash();
    };

    dialog.querySelector('[data-close]').addEventListener('click', close);

    // click on the backdrop (outside the panel) closes it
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) close();
    });

    // Esc closes natively; tidy the hash then too
    dialog.addEventListener('close', clearHash);

    // deep link: downbyriverdev.com/#privacy
    if (location.hash === '#privacy') open();
    window.addEventListener('hashchange', () => {
        if (location.hash === '#privacy') open();
    });
})();
