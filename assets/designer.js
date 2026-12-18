(() => {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    function enhanceSlider(container) {
        const slider = container.querySelector('.slider');
        const slides = [...slider.querySelectorAll('.slide')];
        if (slides.length < 2) return;
        const prev = container.querySelector('.slider-prev');
        const next = container.querySelector('.slider-next');
        const label = document.createElement('div');
        label.className = 'slider-index';
        label.setAttribute('role', 'status');
        label.setAttribute('aria-live', 'polite');
        label.setAttribute('aria-atomic', 'true');
        container.appendChild(label);
        container.classList.add('slider-ready');
        container.tabIndex = -1;
        container.setAttribute('role', 'region');
        container.setAttribute('aria-roledescription', 'carousel');
        container.setAttribute('aria-label', 'Project image gallery');
        slides.forEach((slide, i) => {
            slide.setAttribute('role', 'group');
            slide.setAttribute('aria-roledescription', 'slide');
            slide.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
        });
        let current = 0;
        let target = 0;
        let settling = 0;
        let frame = 0;
        const index = () => clamp(Math.round(slider.scrollLeft / (slider.clientWidth || 1)), 0, slides.length - 1);
        const update = () => {
            current = index();
            const text = `${current + 1} / ${slides.length}`;
            if (label.textContent !== text) label.textContent = text;
            prev.setAttribute('aria-disabled', String(current === 0));
            next.setAttribute('aria-disabled', String(current === slides.length - 1));
        };
        const go = (value, instant = false) => {
            target = clamp(value, 0, slides.length - 1);
            slider.scrollTo({ left: target * slider.clientWidth, behavior: instant || reducedMotion.matches ? 'instant' : 'smooth' });
        };
        prev.addEventListener('click', event => go(target - 1, event.detail === 0));
        next.addEventListener('click', event => go(target + 1, event.detail === 0));
        slider.addEventListener('scroll', () => {
            if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); });
            clearTimeout(settling);
            settling = setTimeout(() => { target = index(); }, 160);
        }, { passive: true });
        container.addEventListener('keydown', event => {
            const actions = { ArrowLeft: target - 1, ArrowRight: target + 1, Home: 0, End: slides.length - 1 };
            if (!(event.key in actions) || event.altKey || event.ctrlKey || event.metaKey) return;
            event.preventDefault();
            go(actions[event.key], true);
        });

        // Native touch scrolling preserves horizontal swipes, vertical scrolling and pinch zoom.
        let pointerId = null;
        let startX = 0;
        let startScroll = 0;
        slider.addEventListener('pointerdown', event => {
            if (event.pointerType === 'touch' || event.button !== 0 || !event.isPrimary || pointerId !== null) return;
            pointerId = event.pointerId;
            startX = event.clientX;
            startScroll = slider.scrollLeft;
            slider.classList.add('is-dragging');
            slider.scrollTo({ left: startScroll, behavior: 'instant' });
            slider.setPointerCapture(pointerId);
        });
        slider.addEventListener('pointermove', event => {
            if (event.pointerId !== pointerId) return;
            slider.scrollLeft = startScroll - (event.clientX - startX);
        });
        const endDrag = event => {
            if (event.pointerId !== pointerId) return;
            pointerId = null;
            const nearest = index();
            if (slider.hasPointerCapture(event.pointerId)) slider.releasePointerCapture(event.pointerId);
            slider.classList.remove('is-dragging');
            go(nearest);
        };
        slider.addEventListener('pointerup', endDrag);
        slider.addEventListener('pointercancel', endDrag);
        slider.addEventListener('lostpointercapture', endDrag);
        slider.addEventListener('dragstart', event => event.preventDefault());
        if ('ResizeObserver' in window) {
            new ResizeObserver(() => { go(target, true); update(); }).observe(slider);
        }
        update();
    }

    function setupMobileNav() {
        const header = document.querySelector('.main-header');
        const headerRight = header?.querySelector('.header-right');
        // Preserve the existing visible navigation if native modal dialogs are unavailable.
        if (!headerRight || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
        const hamburger = document.createElement('button');
        hamburger.type = 'button';
        hamburger.className = 'nav-hamburger';
        hamburger.setAttribute('aria-label', 'Open navigation menu');
        hamburger.setAttribute('aria-expanded', 'false');
        hamburger.setAttribute('aria-controls', 'mobile-nav');
        hamburger.setAttribute('aria-haspopup', 'dialog');
        const bars = '<span class="bar" aria-hidden="true"></span>'.repeat(3);
        hamburger.innerHTML = bars;
        headerRight.appendChild(hamburger);
        header.classList.add('nav-enhanced');

        const overlay = document.createElement('dialog');
        overlay.className = 'mobile-nav-overlay';
        overlay.id = 'mobile-nav';
        overlay.setAttribute('aria-label', 'Navigation menu');
        const home = new URL(header.querySelector('.logo').getAttribute('href'), location.href);
        const about = new URL('about.html', home);
        overlay.innerHTML = `<button type="button" class="nav-hamburger mobile-nav-close is-open" aria-label="Close navigation menu">${bars}</button><nav aria-label="Primary"><ul class="mobile-nav-links"></ul></nav>`;
        const list = overlay.querySelector('ul');
        const links = [
            ['Work', home.href], ['About', about.href],
            ['LinkedIn', 'https://www.linkedin.com/in/naufalbagasg'],
            ['Contact', 'mailto:naufal.b.ganefriady@gmail.com']
        ];
        links.forEach(([text, href]) => {
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.textContent = text;
            link.href = href;
            if (text === 'LinkedIn') { link.target = '_blank'; link.rel = 'noopener'; }
            if (text === 'About' && location.pathname === about.pathname) link.setAttribute('aria-current', 'page');
            if (text === 'Work' && location.pathname !== about.pathname) link.setAttribute('aria-current', location.pathname.includes('/projects/') ? 'location' : 'page');
            item.appendChild(link);
            list.appendChild(item);
        });
        document.body.appendChild(overlay);
        let scrollY = 0;
        let bodyStyle = '';
        let locked = false;
        const close = () => { if (overlay.open) { overlay.close(); restore(); } };
        const restore = () => {
            if (!locked || overlay.open) return;
            locked = false;
            document.body.style.cssText = bodyStyle;
            window.scrollTo({ top: scrollY, behavior: 'instant' });
            hamburger.setAttribute('aria-expanded', 'false');
            if (mobile.matches) hamburger.focus({ preventScroll: true });
            else header.querySelector('.logo').focus({ preventScroll: true });
        };
        const mobile = window.matchMedia('(max-width: 980px)');
        hamburger.addEventListener('click', () => {
            if (!mobile.matches) return;
            scrollY = window.scrollY;
            bodyStyle = document.body.style.cssText;
            overlay.showModal();
            locked = true;
            Object.assign(document.body.style, { position: 'fixed', top: `-${scrollY}px`, width: '100%', overflow: 'hidden' });
            hamburger.setAttribute('aria-expanded', 'true');
        });
        overlay.querySelector('button').addEventListener('click', close);
        overlay.addEventListener('keydown', event => {
            if (event.key !== 'Tab') return;
            const items = [...overlay.querySelectorAll('button, a[href]')];
            const current = items.indexOf(document.activeElement);
            const direction = event.shiftKey ? -1 : 1;
            event.preventDefault();
            items[(current + direction + items.length) % items.length].focus();
        });
        overlay.addEventListener('close', restore);
        overlay.addEventListener('click', event => {
            if (event.target === overlay || event.target.closest('a')) close();
        });
        mobile.addEventListener('change', () => { if (!mobile.matches) close(); });
        window.addEventListener('pagehide', () => { close(); restore(); });
        window.addEventListener('pageshow', () => { if (!overlay.open) restore(); });
    }

    function setupReveal() {
        if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
        const targets = document.querySelectorAll('.featured-story, .about-intro__inner, .intro-academic-badge, .story-card, .about-header, .about-content-grid, .article-category, .article-title, .article-wrapper > .slider-container, .article-content, .download-box');
        const show = element => { element.classList.remove('reveal-pending'); element.classList.add('is-visible'); };
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => { if (entry.isIntersecting) { show(entry.target); observer.unobserve(entry.target); } });
        }, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });
        targets.forEach(element => {
            if (element.getBoundingClientRect().top < window.innerHeight) return;
            element.classList.add('reveal-pending');
            element.addEventListener('focusin', () => show(element));
            observer.observe(element);
        });
        reducedMotion.addEventListener('change', () => {
            if (reducedMotion.matches) { targets.forEach(show); observer.disconnect(); }
        });
    }

    function setupInternalTransitions() {
        document.querySelectorAll('a[href]').forEach(link => {
            if (link.target === '_blank' || link.hasAttribute('download')) return;
            const href = link.getAttribute('href');
            if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

            let url;
            try { url = new URL(link.href, window.location.href); } catch { return; }
            if (url.origin !== window.location.origin) return;

            link.addEventListener('click', event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                document.body.classList.add('page-transitioning');
                setTimeout(() => { window.location.href = link.href; }, 240);
            });
        });
        
        window.addEventListener('pageshow', (event) => {
            if (event.persisted) {
                document.body.classList.remove('page-transitioning');
            }
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        setupMobileNav();
        document.querySelectorAll('.slider-container').forEach(enhanceSlider);
        setupReveal();
        setupInternalTransitions();
        // Keep native navigation: no delayed clicks or opacity left in the back/forward cache.
    });
})();
