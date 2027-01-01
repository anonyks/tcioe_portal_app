  function viewButton(name) {
    return [].slice.call(live('main button[aria-pressed]')).filter(function (node) {
      return node.textContent.trim() === name;
    })[0];
  }
  var listedOn = null;
  function preferList() {
    if (location.pathname !== '/routine') { listedOn = null; return; }
    var list = viewButton('List');
    if (!ready(list) || listedOn === list || localStorage.getItem('tcioe.routineView') === 'Table') return;
    listedOn = list;
    if (list.getAttribute('aria-pressed') !== 'true') list.click();
  }
  document.addEventListener('click', function (event) {
    var button = event.isTrusted && event.target.closest('main button[aria-pressed]');
    var name = button && button.textContent.trim();
    if (name === 'Table' || name === 'List') localStorage.setItem('tcioe.routineView', name);
  }, true);

  // The pencil under the greeting chooses which parts of Home are shown.
  var parts = [
    ['projects', 'Department projects', 'Shortcuts'],
    ['shortcut', 'Routine button', 'Shortcuts'],
    ['classes', 'Classes today', 'Summary'],
    ['gpa', 'Latest GPA', 'Summary'],
    ['wifi', 'WiFi this month', 'Summary'],
    ['loans', 'Library loans', 'Summary'],
    ['upnext', 'Up next', 'Schedule'],
    ['todo', 'To-do', 'Schedule'],
    ['g-gpa', 'GPA by semester', 'Graphs'],
    ['g-grades', 'Grade distribution', 'Graphs'],
    ['g-load', 'Weekly class load', 'Graphs'],
    ['g-wifi', 'WiFi this month', 'Graphs']
  ];
  function hiddenParts() {
    var saved = localStorage.getItem('tcioe.hidden');
    if (saved !== null) return saved.split(',').filter(Boolean);
    // Carries over the earlier "Hide graphs" choice.
    return localStorage.getItem('tcioe.graphs') === 'off' ? ['g-gpa', 'g-grades', 'g-load', 'g-wifi'] : [];
  }
  function show(node, visible) {
    if (node) node.toggleAttribute('data-tcioe-off', !visible);
  }
  function heading(selector, text) {
    return [].slice.call(live(selector)).filter(function (node) {
      return node.textContent.trim() === text;
    })[0];
  }
  // The buttons under the greeting: Department projects, then the round routine button.
  function shortcuts() {
    var projects = [].slice.call(live('main header a, main header button')).filter(function (node) {
      return node.textContent.trim() === 'Department projects';
    })[0];
    var routine = projects && projects.nextElementSibling;
    return { projects: projects, routine: routine === pencil ? null : routine };
  }
  function applyParts() {
    if (location.pathname !== '/dashboard') return;
    // "Live from campus systems" is title enough for the graphs.
    var numbers = heading('main section h2', 'Your term in numbers');
    if (numbers) {
      show(numbers, false);
      if (numbers.nextElementSibling && !numbers.nextElementSibling.textContent) show(numbers.nextElementSibling, false);
    }
    var buttons = shortcuts();
    var hidden = hiddenParts();
    var grid = live('main .grid.border-y')[0];
    var graphSection = null, anyStat = false, anyGraph = false;
    parts.forEach(function (part) {
      var visible = hidden.indexOf(part[0]) < 0, node = null, title;
      if (part[2] === 'Summary' && grid) {
        node = [].slice.call(grid.children).filter(function (child) {
          var label = child.querySelector('p');
          return label && label.textContent.trim() === part[1];
        })[0];
        anyStat = anyStat || visible;
      } else if (part[2] === 'Shortcuts') {
        node = part[0] === 'projects' ? buttons.projects : buttons.routine;
      } else if (part[0] === 'todo') {
        node = live('main .tcioe-todo')[0];
      } else if (part[0] === 'upnext') {
        title = heading('main section h2', part[1]);
        node = title && title.closest('section');
      } else if (part[2] === 'Graphs') {
        title = heading('main section.viz h3', part[1]);
        node = title && title.closest('section.viz');
        if (node) graphSection = node.parentElement.closest('section');
        anyGraph = anyGraph || visible;
      }
      show(node, visible);
    });
    show(grid, anyStat);
    show(graphSection, anyGraph);
  }

  var sheet = document.createElement('div');
  sheet.className = 'tcioe-sheet';
  var sinking = [];
  function closeSheet() {
    var wasOpen = document.documentElement.classList.contains('tcioe-editing');
    if (wasOpen && !sinking.length) {
      var end = function () { document.documentElement.classList.remove('tcioe-editing'); sinking = []; };
      sinking = [window.tcioeMove(sheet, FADE, 190), window.tcioeMove(sheet.firstChild, SINK, 190, end)].filter(Boolean);
    }
    return wasOpen;
  }
  function openSheet() {
    sinking.forEach(function (run) { run.cancel(); });
    sinking = [];
    var hidden = hiddenParts(), group = '';
    sheet.innerHTML = '<div><header><span>Edit Home</span><button type="button" aria-label="Close">' + icon('<path d="M18 6 6 18M6 6l12 12"/>') + '</button></header></div>';
    var body = sheet.firstChild;
    body.querySelector('button').onclick = closeSheet;
    var found = greeting();
    if (found) {
      body.appendChild(document.createElement('h4')).textContent = 'Name';
      var name = body.appendChild(document.createElement('input'));
      name.type = 'text';
      name.maxLength = 24;
      name.setAttribute('aria-label', 'Name shown in the greeting');
      name.placeholder = found.portal;
      name.value = localStorage.getItem(NAME) || '';
      name.oninput = function () {
        var value = name.value.trim();
        if (value) localStorage.setItem(NAME, value);
        else localStorage.removeItem(NAME);
        applyName();
      };
    }
    parts.forEach(function (part) {
      if (part[2] !== group) {
        group = part[2];
        body.appendChild(document.createElement('h4')).textContent = group;
      }
      var row = body.appendChild(document.createElement('label'));
      row.appendChild(document.createElement('span')).textContent = part[1];
      var box = row.appendChild(document.createElement('input'));
      box.type = 'checkbox';
      box.checked = hidden.indexOf(part[0]) < 0;
      box.onchange = function () {
        var next = hiddenParts().filter(function (key) { return key !== part[0]; });
        if (!box.checked) next.push(part[0]);
        localStorage.setItem('tcioe.hidden', next.join(','));
        applyParts();
      };
    });
    document.documentElement.classList.add('tcioe-editing');
  }
  sheet.onclick = function (event) { if (event.target === sheet) closeSheet(); };

  var pencil = document.createElement('button');
  pencil.type = 'button';
  pencil.setAttribute('aria-label', 'Edit Home');
  pencil.innerHTML = icon('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>');
  pencil.onclick = openSheet;
  var date = document.createElement('div');
  date.className = 'tcioe-date text-ink';
  function placeDate(row) {
    var original = row.projects.parentNode.firstElementChild;
    if (original === date) original = date.nextElementSibling;
    if (!original || !/^\d{1,2} \w+ \d{4}$/.test(original.textContent.trim())) return;
    var now = new Date();
    var html = '<b>' + now.getDate() + '</b><span>' + now.toLocaleDateString('en-GB', { weekday: 'short' }) +
      '<small>' + now.toLocaleDateString('en-GB', { month: 'short' }).slice(0, 3) + '</small></span>';
    if (date.innerHTML !== html) date.innerHTML = html;
    date.setAttribute('aria-label', original.textContent.trim());
    show(original, false);
    if (date.nextSibling !== original) original.parentNode.insertBefore(date, original);
  }
  function placePencil() {
    var row = location.pathname === '/dashboard' && shortcuts();
    if (!row || !row.projects) { pencil.remove(); if (location.pathname !== '/dashboard') closeSheet(); return; }
    if (!ready(row.projects)) return;
    placeDate(row);
    if (pencil.parentNode === row.projects.parentNode) return;
    pencil.className = (row.routine || row.projects).className + ' tcioe-edit';
    row.projects.parentNode.appendChild(pencil);
  }

  // Today's card (list) or row (table) stands out, and the list opens scrolled to it.
  var scrolledTo = null, scrolledAt = 0;
  // The portal can put the page back at the top while it settles. Until the student touches it,
  // return to today before that is ever painted.
  document.addEventListener('scroll', function () {
    if (Date.now() - scrolledAt < 2500 && scrolledTo && scrolledTo.isConnected) scrolledTo.scrollIntoView({ block: 'start' });
  }, true);
  document.addEventListener('touchstart', function () { scrolledAt = 0; }, { capture: true, passive: true });
  function markToday() {
    if (location.pathname !== '/routine') { scrolledTo = null; return; }
    var day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    [].forEach.call(live('main h2'), function (title) {
      var card = title.parentElement.parentElement;
      var today = title.textContent.trim() === day;
      card.toggleAttribute('data-tcioe-today', today);
      // Straight there, with no gliding; again only if the portal has replaced the card.
      if (today && !(scrolledTo && scrolledTo.isConnected)) {
        scrolledTo = card;
        scrolledAt = Date.now();
        card.scrollIntoView({ block: 'start' });
      }
    });
    [].forEach.call(live('main tbody tr'), function (row) {
      row.toggleAttribute('data-tcioe-today', !!row.cells[0] && row.cells[0].textContent.trim() === day);
    });
  }

