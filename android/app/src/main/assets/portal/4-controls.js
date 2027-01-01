  var bar = document.createElement('nav');
  bar.className = 'tcioe-bar';
  var buttons = [
    ['Home', '/dashboard', '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>'],
    ['Routine', '/routine', '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18M8 2v4M16 2v4"/>'],
    ['Classroom', '/classroom', '<path d="M2 9.5 12 5l10 4.5L12 14z"/><path d="M6 11.5V17c3 2.5 9 2.5 12 0v-5.5M22 9.5V15"/>'],
    ['Notices', null, '<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>']
  ].map(function (item) {
    var button = document.createElement('button');
    button.innerHTML = icon(item[2]) + '<span>' + item[0] + '</span>';
    button.onclick = function () {
      if (item[1]) go(item[1]);
      else PortalApp.openNotices();
    };
    button.path = item[1];
    bar.appendChild(button);
    return button;
  });
  // Alerts sit in the portal's header, beside its light and dark switch.
  var bell = document.createElement('button');
  bell.type = 'button';
  bell.setAttribute('aria-label', 'Alerts');
  bell.innerHTML = icon('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>');
  bell.onclick = openNotes;
  var dot = document.createElement('span');
  dot.className = 'tcioe-dot';
  bell.appendChild(dot);
  var top = document.createElement('div');
  top.className = 'tcioe-actions';
  var report = document.createElement('button');
  report.type = 'button';
  report.setAttribute('aria-label', 'Report a bug');
  report.innerHTML = icon('<path d="m8 2 1.9 1.9M14.1 3.9 16 2M9 7.1v-1a3 3 0 1 1 6 0v1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6M12 20v-9M6.5 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M21 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4"/>');
  report.onclick = function () { PortalApp.reportProblem(); };
  bell.className = 'tcioe-bell';
  top.appendChild(report);
  top.appendChild(bell);
  var mode = document.createElement('button');
  mode.type = 'button';
  mode.className = 'tcioe-mode';
  function modeSwitch() { return document.querySelector('[aria-label="Switch to dark mode"]:not(.tcioe-mode),[aria-label="Switch to light mode"]:not(.tcioe-mode)'); }
  mode.onclick = function () {
    var theme = modeSwitch();
    if (!theme) return;
    if (!document.startViewTransition || still.matches) return theme.click();
    var change = document.startViewTransition(function () {
      theme.click();
      return new Promise(function (done) { setTimeout(done, 90); });
    });
    window.tcioeFading = change.ready;
    var over = function () { window.tcioeFading = null; };
    change.finished.then(over, over);
  };
  function placeButtons() {
    var path = location.pathname;
    var theme = modeSwitch();
    var inside = !!document.body && path !== '/' && path.indexOf('/login') !== 0 && path !== '/forgot-password' &&
      !!document.querySelector('[aria-label="Open navigation"]');
    document.documentElement.classList.toggle('tcioe-swap', inside);
    if (!inside) { top.remove(); mode.remove(); return; }
    if (!top.isConnected) document.body.appendChild(top);
    var label = theme ? theme.getAttribute('aria-label') : 'Light or dark';
    if (mode.getAttribute('aria-label') !== label) {
      mode.setAttribute('aria-label', label);
      mode.innerHTML = theme ? theme.innerHTML : icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');
    }
    if (!mode.isConnected) document.body.appendChild(mode);
  }

  // The name in the greeting can be changed, on this phone only; the portal is not told.
  var NAME = 'tcioe.copy:name';
  // Drawn over the portal's own greeting rather than written into it, so whatever the portal
  // redraws while loading cannot put the old name back.
  function greeting() {
    var title = live('main h1')[0];
    var parts = title && /^(Good \w+, )(.*)$/.exec(title.textContent);
    return parts ? { title: title, hello: parts[1], portal: parts[2] } : null;
  }
  // Every greeting on screen, the saved copy of Home too, takes the name kept on the phone
  // before it is first painted.
  function applyName() {
    var name = localStorage.getItem(NAME);
    [].forEach.call(document.querySelectorAll('main h1'), function (title) {
      var parts = /^(Good \w+, )/.exec(title.textContent);
      var value = name && parts ? parts[1] + name : null;
      if (title.getAttribute('data-tcioe-hello') === value) return;
      if (value) title.setAttribute('data-tcioe-hello', value);
      else title.removeAttribute('data-tcioe-hello');
    });
  }
  window.tcioeWatch(applyName);

  // The clock on "Up next" turns the 10 minute reminder on and off.
  function upNextClock() {
    var title = heading('main section h2', 'Up next');
    return title && title.closest('section').querySelector('.panel .chip');
  }
  function markClock() {
    var clock = upNextClock();
    if (!clock || !ready(clock)) return;
    var state = String(PortalApp.reminderOn());
    if (clock.getAttribute('aria-pressed') === state) return;
    clock.setAttribute('role', 'button');
    clock.setAttribute('aria-label', 'Reminder');
    clock.setAttribute('aria-pressed', state);
  }
  document.addEventListener('click', function (event) {
    var clock = upNextClock();
    if (!clock || !clock.contains(event.target)) return;
    PortalApp.toggleReminders();
    setTimeout(markClock, applyName, 100);
    setTimeout(markClock, 600);
  });

