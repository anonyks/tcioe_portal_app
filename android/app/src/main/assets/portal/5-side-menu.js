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
    // While the page cross-fades, the phone's bars wait: they change with it, not ahead of it.
    var send = function () { PortalApp.colors(p[0], p[1], p[2]); };
    if (window.tcioeFading) window.tcioeFading.then(send, send);
    else send();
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
    var asides = [].slice.call(document.querySelectorAll('aside'));
    // Inside Classroom the portal adds that section's own menu, which starts with a way back.
    // The app keeps one menu everywhere, and puts the section's entries on the page as buttons.
    var section = asides.filter(function (node) {
      var first = node.querySelector('a[href] svg');
      return first && /^Back/.test(first.closest('a').textContent.trim());
    })[0];
    sectionTabs(section && location.pathname.indexOf('/classroom') === 0 ? [].slice.call(section.querySelectorAll('a[href]'), 1)
      .filter(function (link) { return link.querySelector('svg') && !/^Help/.test(link.textContent.trim()); })
      .map(function (link) {
        return { path: link.getAttribute('href'), label: link.textContent.trim(), icon: link.querySelector('svg').innerHTML };
      }) : []);
    var aside = asides.filter(function (node) { return node !== section; }).sort(function (a, b) {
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
        if (link.querySelector('[aria-hidden] svg')) item.more = true;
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

  var sectionBar = document.createElement('nav'), sectionDrawn = '';
  sectionBar.className = 'tcioe-tabs';
  function sectionTabs(pages) {
    // They go under the page's own title, which comes after the header's.
    var titles = pages.length ? live('main h1') : [];
    var title = titles[titles.length - 1];
    if (!title) { sectionBar.remove(); return; }
    var above = title.nextElementSibling;
    if (above === sectionBar || !above || above.tagName !== 'P') above = title;
    var key = location.pathname + JSON.stringify(pages);
    if (key !== sectionDrawn) {
      sectionDrawn = key;
      sectionBar.textContent = '';
      pages.forEach(function (page) {
        var link = sectionBar.appendChild(document.createElement('a'));
        link.href = page.path;
        link.innerHTML = icon(page.icon) + '<span></span>';
        link.lastChild.textContent = page.label;
        if (page.path === location.pathname) link.setAttribute('aria-current', 'page');
      });
    }
    if (above.nextSibling !== sectionBar) above.parentNode.insertBefore(sectionBar, above.nextSibling);
  }
  // Pressed in the portal's own menu, so the page swaps without reloading.
  document.addEventListener('click', function (event) {
    var link = event.target.closest('.tcioe-tabs a');
    if (link && window.tcioeGo(link.getAttribute('href'))) event.preventDefault();
  }, true);

  function asideControl(match) {
    return [].filter.call(document.querySelectorAll('aside a, aside button'), match)[0];
  }
  // A page picked in the app's menu: pressed in the portal's own, so it swaps without reloading.
  window.tcioeGo = function (path) {
    var link = asideControl(function (node) { return node.getAttribute('href') === path; });
    if (link) link.click();
    return !!link;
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

