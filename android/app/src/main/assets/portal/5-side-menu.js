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
  function placeRemindSwitch(before) {
    if (remindSwitch.nextSibling !== before) {
      remindSwitch.className = before.className;
      before.parentNode.insertBefore(remindSwitch, before);
    }
    var state = String(PortalApp.reminderOn());
    if (remindSwitch.getAttribute('aria-checked') !== state) {
      remindSwitch.setAttribute('role', 'switch');
      remindSwitch.setAttribute('aria-checked', state);
      remindSwitch.innerHTML = icon('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>') + '<span>Reminder</span><i class="tcioe-toggle"></i>';
    }
  }
  // New portal alerts as phone pop-ups, above the reminder's switch.
  var alertSwitch = document.createElement('button');
  alertSwitch.type = 'button';
  alertSwitch.onclick = function () { PortalApp.toggleAlerts(); };
  function placeAlertSwitch() {
    if (!remindSwitch.parentNode) return;
    if (alertSwitch.nextSibling !== remindSwitch) {
      alertSwitch.className = remindSwitch.className;
      remindSwitch.parentNode.insertBefore(alertSwitch, remindSwitch);
    }
    var state = String(PortalApp.alertsOn());
    if (alertSwitch.getAttribute('aria-checked') !== state) {
      alertSwitch.setAttribute('role', 'switch');
      alertSwitch.setAttribute('aria-checked', state);
      alertSwitch.innerHTML = icon('<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M10 7h4"/>') + '<span>Alert pop-ups</span><i class="tcioe-toggle"></i>';
    }
  }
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

  function placeLockSwitch() {
    var logOut = [].slice.call(document.querySelectorAll('aside button, aside a')).filter(function (node) {
      return node !== lockSwitch && node.textContent.trim() === 'Log out';
    })[0];
    if (!ready(logOut)) return;
    var helpRow = [].slice.call(document.querySelectorAll('aside a')).filter(function (node) {
      return /^Help/.test(node.textContent.trim());
    })[0];
    if (aboutSwitch.nextSibling !== logOut) {
      aboutSwitch.className = (helpRow || logOut).className;
      logOut.parentNode.insertBefore(aboutSwitch, logOut);
    }
    if (!PortalApp.lockSupported()) { placeRemindSwitch(aboutSwitch); return; }
    if (lockSwitch.nextSibling !== aboutSwitch) {
      // Styled like the neutral rows, not like the red "Log out".
      lockSwitch.className = (helpRow || logOut).className;
      logOut.parentNode.insertBefore(lockSwitch, aboutSwitch);
    }
    placeRemindSwitch(lockSwitch);
    var state = String(PortalApp.lockOn());
    if (lockSwitch.getAttribute('aria-checked') !== state) {
      lockSwitch.setAttribute('role', 'switch');
      lockSwitch.setAttribute('aria-checked', state);
      lockSwitch.innerHTML = icon('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>') + '<span>App lock</span><i class="tcioe-toggle"></i>';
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

