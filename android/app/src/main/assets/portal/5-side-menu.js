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

  // Reminders 10 minutes before class are set from the routine as this page lists it.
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

  // The app draws the side menu itself, so it opens even when the portal is slow or gone. This
  // reads the portal's own entries for it, from the menu the page holds, shown or not.
  var sentMenu = '';
  function learnMenu() {
    var aside = [].slice.call(document.querySelectorAll('aside')).sort(function (a, b) {
      return b.querySelectorAll('a[href]').length - a.querySelectorAll('a[href]').length;
    })[0];
    if (!aside) return;
    var items = [], title = '', head = '', links = 0;
    [].forEach.call(aside.querySelectorAll('*'), function (node) {
      if (node.closest('button, svg')) return;
      var text = node.textContent.trim();
      var link = node.closest('a[href]');
      if (link) {
        var picture = node === link && link.querySelector('svg');
        // A link without an icon above the entries is the logo, which names the college.
        if (!links && text && !link.querySelector('svg')) title = text;
        if (!picture || !text) return;
        if (head) items.push({ head: head });
        head = '';
        links++;
        var item = { path: link.getAttribute('href'), label: text, icon: picture.innerHTML };
        var add = besides(link);
        if (add) item.add = add.getAttribute('aria-label') || 'Add';
        items.push(item);
      } else if (!node.firstElementChild && text.length > 1 && text.length < 30) {
        if (links) head = text; else title = text;
      }
    });
    var json = JSON.stringify({ title: title, items: items });
    if (links < 3 || json === sentMenu) return;
    sentMenu = json;
    PortalApp.sideMenu(json);
  }

  // An icon button sharing a row with one link, like the "+" beside Classroom.
  function besides(link) {
    var row = link.parentNode;
    if (row.querySelectorAll('a[href]').length !== 1) return null;
    var button = row.querySelector('button');
    return button && button.textContent.trim().length < 2 ? button : null;
  }
  function asideControl(match) {
    return [].filter.call(document.querySelectorAll('aside a, aside button'), match)[0];
  }
  // A page picked in the app's menu: pressed in the portal's own, so it swaps without reloading.
  window.tcioeGo = function (path) {
    var link = asideControl(function (node) { return node.getAttribute('href') === path; });
    if (link) link.click();
    return !!link;
  };
  window.tcioeAdd = function (path) {
    var link = asideControl(function (node) { return node.getAttribute('href') === path; });
    var button = link && besides(link);
    if (button) button.click();
    return !!button;
  };
  // Signing out is the portal's to do; the app only presses its button.
  window.tcioeLogOut = function () {
    var button = asideControl(function (node) { return node.textContent.trim() === 'Log out'; });
    if (button) button.click();
    return !!button;
  };

  document.addEventListener('click', function (event) {
    var button = event.target.closest('aside button, aside a');
    if (button && button.textContent.trim() === 'Log out') PortalApp.logOut();
  }, true);

  // The portal's bug button reports to the college site. In this app it opens the project's
  // GitHub issues instead.
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.bug-fab')) return;
    event.preventDefault();
    event.stopPropagation();
    PortalApp.reportProblem();
  }, true);

