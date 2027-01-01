  // Following a notification leaves the panel, so the page it opens is not hidden behind it.
  document.addEventListener('click', function (event) {
    if (event.target.closest('#portal-activity-rail a')) setTimeout(closeNotes, 50);
  }, true);

  // The page colour as red, green, blue, whatever notation the portal's theme uses.
  var pageColor = '';
  var canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function readColor() {
    var page = document.querySelector('.bg-app') || document.body;
    if (!page) return;
    var color = getComputedStyle(page).backgroundColor;
    if (color === pageColor) return;
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    var p = canvas.getImageData(0, 0, 1, 1).data;
    if (p[3] < 200) return;
    pageColor = color;
    bar.style.background = color;
    PortalApp.colors(p[0], p[1], p[2]);
  }

  window.tcioeRecolor = readColor;

  // A switch for the app lock, in the side menu above "Log out".
  var lockSwitch = document.createElement('button');
  lockSwitch.type = 'button';
  lockSwitch.onclick = function () { PortalApp.toggleLock(); };
  // Reminders 10 minutes before class are set from the routine as this page lists it.
  var remindSwitch = document.createElement('button');
  remindSwitch.type = 'button';
  remindSwitch.onclick = function () { PortalApp.toggleReminders(); };
  // New portal alerts as phone pop-ups.
  var alertSwitch = document.createElement('button');
  alertSwitch.type = 'button';
  alertSwitch.onclick = function () { PortalApp.toggleAlerts(); };
  var sentRoutine = '';
  function readRoutine() {
    if (location.pathname !== '/routine' || document.querySelector('.tcioe-copy')) return;
    var classes = [];
    [].forEach.call(live('main section'), function (section) {
      var day = section.querySelector('h2');
      [].forEach.call(section.querySelectorAll('li'), function (row) {
        var times = row.querySelectorAll(':scope > div:first-child > p');
        var about = row.querySelectorAll(':scope > div:nth-child(2) > p');
        if (!day || !times.length || !about.length || !/^\d{1,2}:\d\d$/.test(times[0].textContent.trim())) return;
        var name = about[0].childNodes[0] ? about[0].childNodes[0].textContent.trim() : '';
        if (!name) return;
        if (about[0].querySelector('span')) name += ' (Lab)';
        classes.push({ day: day.textContent.trim(), start: times[0].textContent.trim(), title: name,
          room: about[1] ? about[1].textContent.split(' \u00b7 ')[0].trim() : '' });
      });
    });
    var json = JSON.stringify(classes);
    if (!classes.length || json === sentRoutine) return;
    sentRoutine = json;
    PortalApp.routine(json);
  }

  // One of the app's switches, drawn again only when it flips.
  function draw(row, on, paths, label) {
    var state = String(on);
    if (row.getAttribute('aria-checked') === state) return;
    row.setAttribute('role', 'switch');
    row.setAttribute('aria-checked', state);
    row.innerHTML = icon(paths) + '<span>' + label + '</span><i class="tcioe-toggle"></i>';
  }

  // The app's rows go in the menu's scrolling list under their own heading, spaced like the
  // portal's sections, so the pinned foot stays as the portal made it.
  var group = null;
  function appSection(menu) {
    if (!menu) return null;
    if (group && menu.contains(group.box)) return group;
    if (group) group.box.remove();
    // The list is whatever scrolls around the menu's last page link, whatever it is built of.
    var links = [].filter.call(menu.querySelectorAll('a[href^="/"]'), function (a) {
      return a.pathname !== location.pathname && a.querySelector('svg') && !/^(Help|Log out)/.test(a.textContent.trim());
    });
    var link = links[links.length - 1], list = link && link.parentNode;
    while (list && list !== menu && !/auto|scroll/.test(getComputedStyle(list).overflowY)) list = list.parentNode;
    if (!list || list === menu) return null;
    var block = link;
    while (block.parentNode !== list) block = block.parentNode;
    var box = document.createElement('div');
    box.className = 'tcioe-app';
    box.innerHTML = '<p>App</p>';
    // Inside the block that holds the links, so the rows line up with them.
    (block === link ? list : block).appendChild(box);
    group = { box: box, list: box, row: link.className };
    return group;
  }

  function placeLockSwitch() {
    var logOut = [].slice.call(document.querySelectorAll('aside button, aside a')).filter(function (node) {
      return node !== lockSwitch && node.textContent.trim() === 'Log out';
    })[0];
    if (!ready(logOut)) return;
    var helpRow = [].slice.call(document.querySelectorAll('aside a')).filter(function (node) {
      return /^Help/.test(node.textContent.trim());
    })[0];
    var locks = PortalApp.lockSupported();
    draw(alertSwitch, PortalApp.alertsOn(), '<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M10 7h4"/>', 'Alert pop-ups');
    draw(remindSwitch, PortalApp.reminderOn(), '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>', 'Reminder');
    if (locks) draw(lockSwitch, PortalApp.lockOn(), '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 'App lock');
    var rows = locks ? [alertSwitch, remindSwitch, lockSwitch, aboutSwitch] : [alertSwitch, remindSwitch, aboutSwitch];
    var home = appSection(logOut.closest('aside'));
    // Without the expected list, they keep to the foot of the menu.
    var list = home ? home.list : logOut.parentNode;
    var next = home ? null : logOut;
    // The portal's icons are a little smaller than the app's buttons use.
    var other = (helpRow || logOut).querySelector('svg');
    var size = other ? getComputedStyle(other).width : '';
    for (var i = rows.length - 1; i >= 0; i--) {
      var row = rows[i];
      if (row.parentNode !== list || row.nextSibling !== next) {
        row.className = home ? home.row : (helpRow || logOut).className;
        row.style.width = '100%';
        row.style.textAlign = 'left';
        list.insertBefore(row, next);
      }
      var picture = row.querySelector('svg');
      if (picture && size && picture.style.width !== size) picture.style.width = picture.style.height = size;
      next = row;
    }
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest('aside button, aside a');
    if (button && button.textContent.trim() === 'Log out') PortalApp.logOut();
  }, true);

  var aboutSwitch = document.createElement('button');
  aboutSwitch.type = 'button';
  aboutSwitch.innerHTML = icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>') + '<span>About this app</span>';
  aboutSwitch.onclick = function () { PortalApp.about(); };

  // The portal's bug button reports to the college site. In this app it opens the project's
  // GitHub issues instead.
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.bug-fab')) return;
    event.preventDefault();
    event.stopPropagation();
    PortalApp.reportProblem();
  }, true);

