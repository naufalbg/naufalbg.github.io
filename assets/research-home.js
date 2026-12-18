(() => {
    'use strict';

    const track = document.querySelector('.research-roll-track');
    const group = track.querySelector('.research-roll-group');
    const rollToggle = document.querySelector('#roll-toggle');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Identical groups create a seamless wrap; duplicate links stay out of the tab order.
    const duplicate = group.cloneNode(true);
    duplicate.setAttribute('aria-hidden', 'true');
    duplicate.inert = true;
    track.appendChild(duplicate);
    track.classList.add('research-roll-ready');
    rollToggle.hidden = false;

    function updateMotionPreference() {
        track.classList.toggle('research-roll-static', reducedMotion.matches);
        rollToggle.hidden = reducedMotion.matches;
    }
    rollToggle.addEventListener('click', () => {
        const paused = track.classList.toggle('research-roll-paused');
        rollToggle.textContent = paused ? 'Resume gallery' : 'Pause gallery';
        rollToggle.setAttribute('aria-pressed', String(paused));
    });
    reducedMotion.addEventListener('change', updateMotionPreference);
    updateMotionPreference();

    const filters = [...document.querySelectorAll('.research-filter')];
    const grid = document.querySelector('.research-grid');
    const cards = [...grid.querySelectorAll('.research-card')];
    const sort = document.querySelector('#project-sort');
    const fieldOrder = filters.filter(filter => filter.dataset.filter !== 'all').map(filter => filter.dataset.filter);
    const count = document.querySelector('#project-count');
    let field = 'all';

    function renderProjects() {
        const ordered = [...cards];
        if (sort.value === 'field') {
            ordered.sort((a, b) => fieldOrder.indexOf(a.dataset.field) - fieldOrder.indexOf(b.dataset.field));
        } else if (sort.value === 'title') {
            ordered.sort((a, b) => a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent, 'en'));
        } else if (sort.value === 'newest') {
            ordered.sort((a, b) => Number(b.dataset.year || 0) - Number(a.dataset.year || 0));
        }
        let visible = 0;
        ordered.forEach(card => {
            const matches = field === 'all' || card.dataset.field === field;
            card.hidden = !matches;
            if (matches) visible += 1;
            grid.appendChild(card);
        });
        count.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'}`;
    }

    filters.forEach(button => {
        button.addEventListener('click', () => {
            field = button.dataset.filter;
            filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
            renderProjects();
        });
    });
    sort.addEventListener('change', renderProjects);
})();
