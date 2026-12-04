/* ============================================
   OLUWOLE FASAKIN PORTFOLIO - SCRIPTS
   One goTo() drives wheel, touch, keys, nav links and the URL hash.
   ============================================ */
document.addEventListener('DOMContentLoaded', function () {
    var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
    var navMenu = document.querySelector('.nav-menu');
    var mobileToggle = document.querySelector('.mobile-nav-toggle');
    var now = document.getElementById('now');
    var current = -1;
    var locked = false;
    var LOCK_MS = 1100;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var transitionTimer;

    document.getElementById('total').textContent = pad(slides.length);

    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function indexOfId(id) {
        for (var i = 0; i < slides.length; i++) { if (slides[i].id === id) return i; }
        return -1;
    }

    var progressBar = document.getElementById('bar');
    var EXIT_VECTORS = { right: ['-22%', '0'], left: ['22%', '0'], top: ['0', '22%'], bottom: ['0', '-22%'] };

    // The leaving slide drifts away against the direction the next one arrives from.
    function setExit(slide, direction) {
        var vector = EXIT_VECTORS[direction] || ['0', '0'];
        slide.style.setProperty('--exit-x', vector[0]);
        slide.style.setProperty('--exit-y', vector[1]);
    }

    function goTo(index, instant) {
        if (index < 0 || index >= slides.length || index === current) return;
        if (locked && !instant) return;
        locked = !instant;
        clearTimeout(transitionTimer);

        var previous = current;
        current = index;
        var incoming = slides[index];
        var direction = incoming.dataset.enter || 'right';
        var opposite = { right: 'left', left: 'right', top: 'bottom', bottom: 'top' };
        if (previous > index) direction = opposite[direction];
        var entrances = { right: 'translateX(100%)', left: 'translateX(-100%)', top: 'translateY(-100%)', bottom: 'translateY(100%)' };
        incoming.style.transition = 'none';
        incoming.style.setProperty('--from', entrances[direction]);
        incoming.classList.remove('is-past', 'is-leaving', 'is-revealed');
        incoming.offsetHeight;
        incoming.style.transition = instant ? 'none' : '';
        if (previous > -1) setExit(slides[previous], direction);
        progressBar.style.width = ((index + 1) / slides.length * 100) + '%';
        slides.forEach(function (slide, i) {
            slide.classList.toggle('is-active', i === index);
            slide.classList.toggle('is-past', i === previous);
            slide.classList.toggle('is-leaving', i === previous);
            if (i !== index && i !== previous) slide.classList.remove('is-revealed');
            if (i === index) { slide.removeAttribute('inert'); slide.scrollTop = 0; }
            else { slide.setAttribute('inert', ''); }
        });
        // Paint the concealed content before revealing it, including the first visit.
        incoming.offsetHeight;
        requestAnimationFrame(function () {
            if (current === index) incoming.classList.add('is-revealed');
        });
        transitionTimer = setTimeout(function () {
            locked = false;
            if (previous > -1) slides[previous].classList.remove('is-leaving', 'is-revealed');
        }, instant || reducedMotion ? 0 : LOCK_MS);
        navLinks.forEach(function (link) {
            link.classList.toggle('active', link.getAttribute('href') === '#' + slides[index].id);
        });
        now.textContent = pad(index + 1);
        try { history.replaceState(null, '', '#' + slides[index].id); } catch (e) {}
    }

    // A slide taller than the screen scrolls first and only changes at its edge.
    function canScroll(direction) {
        var slide = slides[current];
        if (slide.scrollHeight <= slide.clientHeight + 2) return false;
        if (direction > 0) return slide.scrollTop + slide.clientHeight < slide.scrollHeight - 2;
        return slide.scrollTop > 2;
    }
    function step(direction) { if (!canScroll(direction)) goTo(current + direction); }

    window.addEventListener('wheel', function (event) {
        if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        if (navMenu.classList.contains('nav-open')) return;
        if (Math.abs(event.deltaY) > 12) step(event.deltaY > 0 ? 1 : -1);
    }, { passive: true });

    window.addEventListener('keydown', function (event) {
        if (event.target.closest('input, textarea, select, [contenteditable]')) return;
        var next = ['ArrowDown', 'ArrowRight', 'PageDown'];
        var previous = ['ArrowUp', 'ArrowLeft', 'PageUp'];
        if (next.indexOf(event.key) > -1) { event.preventDefault(); goTo(current + 1); }
        else if (previous.indexOf(event.key) > -1) { event.preventDefault(); goTo(current - 1); }
        else if (event.key === 'Home') goTo(0);
        else if (event.key === 'End') goTo(slides.length - 1);
    });

    var touchStart = null;
    window.addEventListener('touchstart', function (event) {
        if (event.touches.length !== 1 || navMenu.classList.contains('nav-open')) { touchStart = null; return; }
        touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY, scrollTop: slides[current].scrollTop, scrollMax: slides[current].scrollHeight - slides[current].clientHeight };
    }, { passive: true });
    window.addEventListener('touchend', function (event) {
        if (!touchStart) return;
        var dx = event.changedTouches[0].clientX - touchStart.x;
        var dy = event.changedTouches[0].clientY - touchStart.y;
        var start = touchStart;
        touchStart = null;
        if (Math.abs(dx) > Math.abs(dy)) {
            if (Math.abs(dx) > 60) goTo(current + (dx < 0 ? 1 : -1));
        } else if (Math.abs(dy) > 60) {
            var direction = dy < 0 ? 1 : -1;
            var wasScrollable = direction > 0 ? start.scrollTop < start.scrollMax - 2 : start.scrollTop > 2;
            if (!wasScrollable) goTo(current + direction);
        }
    }, { passive: true });
    window.addEventListener('touchcancel', function () { touchStart = null; }, { passive: true });

    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (event) {
            var index = indexOfId(anchor.getAttribute('href').slice(1));
            if (index < 0) return;
            event.preventDefault();
            goTo(index);
            navMenu.classList.remove('nav-open');
            mobileToggle.textContent = 'Menu';
            mobileToggle.setAttribute('aria-expanded', 'false');
        });
    });
    window.addEventListener('hashchange', function () { goTo(Math.max(indexOfId(location.hash.slice(1)), 0)); });

    mobileToggle.addEventListener('click', function () {
        var open = navMenu.classList.toggle('nav-open');
        mobileToggle.textContent = open ? 'Close' : 'Menu';
        mobileToggle.setAttribute('aria-expanded', String(open));
    });

    // Light and dark theme, dark by default.
    var themeButton = document.getElementById('theme-toggle');
    function setTheme(theme) {
        document.body.classList.toggle('light-mode', theme === 'light');
        themeButton.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
        try { localStorage.setItem('theme', theme); } catch (e) {}
    }
    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (e) {}
    setTheme(saved === 'light' ? 'light' : 'dark');
    themeButton.addEventListener('click', function () {
        setTheme(document.body.classList.contains('light-mode') ? 'dark' : 'light');
    });

    // Preserve the original team section's opposing scrolling rows.
    var firstRow = document.querySelector('.logo-carousel-container');
    if (firstRow) {
        var secondRow = firstRow.cloneNode(true);
        secondRow.classList.add('rev');
        secondRow.setAttribute('aria-hidden', 'true');
        secondRow.setAttribute('inert', '');
        secondRow.removeAttribute('data-in');
        firstRow.parentNode.appendChild(secondRow);
    }

    // GitHub tracker: the real contribution calendar, drawn cell by cell and refreshed live when the API answers.
    var ghGrid = document.getElementById('gh-grid');
    var ghTip = document.getElementById('gh-tip');
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    function renderStats(days) {
        var total = 0, active = 0, streak = 0, longest = 0, best = 0;
        days.forEach(function (day) {
            total += day[2];
            best = Math.max(best, day[2]);
            if (day[2] > 0) { active++; streak++; longest = Math.max(longest, streak); }
            else { streak = 0; }
        });
        document.getElementById('gh-total').textContent = total.toLocaleString('en');
        document.getElementById('gh-active').textContent = active;
        document.getElementById('gh-streak').textContent = longest;
        document.getElementById('gh-best').textContent = best;
    }

    var contributionYear = new Date().getFullYear();
    function thisYear(days) {
        var today = new Date();
        var end = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
        return days.filter(function (day) { return day[0].slice(0, 4) === String(contributionYear) && day[0] <= end; });
    }
    function drawTracker(days) {
        days = thisYear(days);
        renderStats(days);
        var months = document.getElementById('gh-months');
        ghGrid.innerHTML = '';
        months.innerHTML = '';
        var lastMonth = -1;
        days.forEach(function (day, index) {
            var date = new Date(day[0] + 'T00:00:00');
            var column = Math.floor((index + new Date(days[0][0] + 'T00:00:00').getDay()) / 7);
            var row = (index + new Date(days[0][0] + 'T00:00:00').getDay()) % 7;
            var cell = document.createElement('i');
            cell.className = 'gh-cell';
            cell.dataset.l = day[1];
            cell.style.setProperty('--c', column);
            cell.style.setProperty('--r', row);
            cell.style.gridColumn = column + 1;
            cell.style.gridRow = row + 1;
            var label = date.toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' });
            cell.dataset.tip = (day[2] === 0 ? 'No contributions' : day[2] + (day[2] === 1 ? ' contribution' : ' contributions')) + ' on ' + label;
            ghGrid.appendChild(cell);
            if (date.getMonth() !== lastMonth && row === 0 || (index === 0 && lastMonth === -1)) {
                lastMonth = date.getMonth();
                var tag = document.createElement('span');
                tag.textContent = MONTHS[lastMonth];
                tag.style.gridColumn = column + 1;
                months.appendChild(tag);
            }
        });
    }

    if (ghGrid) {
        drawTracker(JSON.parse(document.getElementById('gh-data').textContent));
        ghGrid.addEventListener('mouseover', function (event) {
            if (event.target.dataset.tip) ghTip.textContent = event.target.dataset.tip;
        });
        // Live refresh. If the request is blocked or fails, the embedded snapshot stays.
        fetch('https://github-contributions-api.jogruber.de/v4/OluwoleDove?y=' + contributionYear)
            .then(function (response) { if (!response.ok) throw new Error('Contribution refresh failed'); return response.json(); })
            .then(function (data) {
                var live = data.contributions.map(function (d) { return [d.date, d.level, d.count]; });
                if (thisYear(live).length > 0) {
                    drawTracker(live);
                }
            })
            .catch(function () {});
    }

    // Contact: the local time in Port Harcourt.
    var clock = document.getElementById('clock-time');
    function tick() {
        clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' });
    }
    tick();
    setInterval(tick, 15000);

    // Land on the requested slide without animating it in from off screen.
    document.documentElement.classList.add('deck-ready');
    goTo(Math.max(indexOfId(location.hash.slice(1)), 0), true);
    slides[0].offsetHeight;
    requestAnimationFrame(function () { slides.forEach(function (slide) { slide.style.transition = ''; }); });
});
