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
    var LOCK_MS = 1000;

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
        setTimeout(function () { locked = false; }, LOCK_MS);

        var previous = current;
        current = index;
        if (previous > -1 && index > previous) setExit(slides[previous], slides[index].dataset.enter);
        progressBar.style.width = ((index + 1) / slides.length * 100) + '%';
        slides.forEach(function (slide, i) {
            slide.classList.toggle('is-active', i === index);
            slide.classList.toggle('is-past', i < index);
            if (i === index) { slide.removeAttribute('inert'); slide.scrollTop = 0; }
            else { slide.setAttribute('inert', ''); }
        });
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
        if (Math.abs(event.deltaY) > 12) step(event.deltaY > 0 ? 1 : -1);
    }, { passive: true });

    window.addEventListener('keydown', function (event) {
        var next = ['ArrowDown', 'ArrowRight', 'PageDown'];
        var previous = ['ArrowUp', 'ArrowLeft', 'PageUp'];
        if (next.indexOf(event.key) > -1) { event.preventDefault(); goTo(current + 1); }
        else if (previous.indexOf(event.key) > -1) { event.preventDefault(); goTo(current - 1); }
        else if (event.key === 'Home') goTo(0);
        else if (event.key === 'End') goTo(slides.length - 1);
    });

    var touchStart = null;
    window.addEventListener('touchstart', function (event) {
        touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }, { passive: true });
    window.addEventListener('touchend', function (event) {
        if (!touchStart) return;
        var dx = event.changedTouches[0].clientX - touchStart.x;
        var dy = event.changedTouches[0].clientY - touchStart.y;
        var dominant = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        touchStart = null;
        if (Math.abs(dominant) > 60) step(dominant < 0 ? 1 : -1);
    }, { passive: true });

    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (event) {
            var index = indexOfId(anchor.getAttribute('href').slice(1));
            if (index < 0) return;
            event.preventDefault();
            goTo(index);
            navMenu.classList.remove('nav-open');
        });
    });
    window.addEventListener('hashchange', function () { goTo(Math.max(indexOfId(location.hash.slice(1)), 0)); });

    mobileToggle.addEventListener('click', function () {
        var open = navMenu.classList.toggle('nav-open');
        mobileToggle.textContent = open ? 'Close' : 'Menu';
    });

    // Light and dark theme, dark by default.
    var themeButton = document.getElementById('theme-toggle');
    function setTheme(theme) {
        document.body.classList.toggle('light-mode', theme === 'light');
        try { localStorage.setItem('theme', theme); } catch (e) {}
    }
    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (e) {}
    setTheme(saved === 'light' ? 'light' : 'dark');
    themeButton.addEventListener('click', function () {
        setTheme(document.body.classList.contains('light-mode') ? 'dark' : 'light');
    });

    // Brands: a second row that runs the other way.
    var firstRow = document.querySelector('.logo-carousel-container');
    if (firstRow) {
        var secondRow = firstRow.cloneNode(true);
        secondRow.classList.add('rev');
        secondRow.setAttribute('aria-hidden', 'true');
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

    function drawTracker(days) {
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
        fetch('https://github-contributions-api.jogruber.de/v4/OluwoleDove?y=last')
            .then(function (response) { return response.json(); })
            .then(function (data) {
                var live = data.contributions.map(function (d) { return [d.date, d.level, d.count]; });
                if (live.length > 300) {
                    drawTracker(live);
                }
            })
            .catch(function () {});
    }

    // Hero: the name assembles letter by letter. The text stays real for readers and crawlers.
    var title = document.querySelector('.hero-main-title');
    var fullName = title.textContent.trim();
    title.setAttribute('aria-label', fullName);
    title.removeAttribute('data-in');
    title.textContent = '';
    var charIndex = 0;
    fullName.split(' ').forEach(function (word, wordIndex, words) {
        var wrapper = document.createElement('span');
        wrapper.className = 'char-word';
        wrapper.setAttribute('aria-hidden', 'true');
        word.split('').forEach(function (letter) {
            var span = document.createElement('span');
            span.className = 'char';
            span.style.setProperty('--k', charIndex++);
            span.textContent = letter;
            wrapper.appendChild(span);
        });
        title.appendChild(wrapper);
        if (wordIndex < words.length - 1) { title.appendChild(document.createTextNode(' ')); charIndex++; }
    });

    // Hero: spotlight and portrait tilt follow the pointer.
    var hero = document.getElementById('hero');
    var headshot = document.querySelector('.hero-headshot');
    hero.addEventListener('mousemove', function (event) {
        var box = hero.getBoundingClientRect();
        var x = (event.clientX - box.left) / box.width;
        var y = (event.clientY - box.top) / box.height;
        hero.style.setProperty('--mx', (x * 100) + '%');
        hero.style.setProperty('--my', (y * 100) + '%');
        headshot.style.setProperty('--tx', ((x - 0.5) * 14) + 'deg');
        headshot.style.setProperty('--ty', ((0.5 - y) * 10) + 'deg');
    });
    hero.addEventListener('mouseleave', function () {
        headshot.style.setProperty('--tx', '0deg');
        headshot.style.setProperty('--ty', '0deg');
    });

    // Contact: the local time in Port Harcourt.
    var clock = document.getElementById('clock-time');
    function tick() {
        clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' });
    }
    tick();
    setInterval(tick, 15000);

    // Land on the requested slide without animating it in from off screen.
    slides.forEach(function (slide) { slide.style.transition = 'none'; });
    goTo(Math.max(indexOfId(location.hash.slice(1)), 0), true);
    slides[0].offsetHeight;
    requestAnimationFrame(function () { slides.forEach(function (slide) { slide.style.transition = ''; }); });
});
