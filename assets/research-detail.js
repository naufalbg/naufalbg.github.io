(() => {
    'use strict';
    const links = [...document.querySelectorAll('.detail-toc a[href^="#"]')];
    const sections = links.map(link => document.querySelector(link.getAttribute('href')));
    function updateSection() {
        let current = 0;
        sections.forEach((section, index) => {
            if (section.getBoundingClientRect().top <= 140) current = index;
        });
        links.forEach((link, index) => {
            if (index === current) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
    }
    window.addEventListener('scroll', updateSection, {passive: true});
    window.addEventListener('hashchange', updateSection);
    updateSection();
})();
