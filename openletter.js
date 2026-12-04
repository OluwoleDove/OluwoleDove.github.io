(function () {
    var root = document.documentElement;
    var themeButton = document.getElementById('letter-theme');
    var dateElement = document.getElementById('letter-date');

    function setTheme(theme) {
        var light = theme === 'light';
        root.classList.toggle('light-mode', light);
        themeButton.textContent = light ? 'Dark theme' : 'Light theme';
        themeButton.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    }

    var savedTheme;
    try { savedTheme = localStorage.getItem('theme'); } catch (e) {}
    setTheme(savedTheme === 'light' ? 'light' : 'dark');
    themeButton.addEventListener('click', function () {
        var theme = root.classList.contains('light-mode') ? 'dark' : 'light';
        setTheme(theme);
        try { localStorage.setItem('theme', theme); } catch (e) {}
    });

    // Display today's date in Nigeria, including after an open tab crosses midnight.
    function updateDate() {
        var today = new Date();
        dateElement.textContent = new Intl.DateTimeFormat('en-NG', {
            timeZone: 'Africa/Lagos', day: 'numeric', month: 'long', year: 'numeric'
        }).format(today);
        var parts = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Africa/Lagos', day: '2-digit', month: '2-digit', year: 'numeric'
        }).formatToParts(today);
        function part(type) { return parts.find(function (value) { return value.type === type; }).value; }
        dateElement.setAttribute('datetime', part('year') + '-' + part('month') + '-' + part('day'));
    }

    updateDate();
    setInterval(updateDate, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) updateDate(); });
}());
