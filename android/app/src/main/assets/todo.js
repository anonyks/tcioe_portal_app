// The student's own to-do list, under "Up next" on Home. It is kept by the app on this phone,
// which also gives the reminders; nothing of it goes to the portal.
(function () {
  if (window.tcioeTodo || location.hostname !== 'portal.tcioe.edu.np') return;
  window.tcioeTodo = true;

  var style = document.createElement('style');
  style.textContent = [
    '@media (scripting: none){.tcioe-todo,.tcioe-task{display:none!important}}',
    '.tcioe-todo,.tcioe-task>div{--t-bg:#fff;--t-ink:#14161a;--t-soft:#6b7280;--t-line:rgba(128,128,128,.24);--t-field:rgba(128,128,128,.1)}',
    'html.tcioe-dark .tcioe-todo,html.tcioe-dark .tcioe-task>div{--t-bg:#141518;--t-ink:#f3f4f6;--t-soft:#9ca3af}',
    '.tcioe-todo{color:var(--t-ink);margin:22px 0}',
    '.tcioe-todo button,.tcioe-task button,.tcioe-todo li p,.tcioe-todo li>input{transition:color .2s,background-color .2s,border-color .2s,transform .15s}',
    '.tcioe-todo[data-tcioe-off]{display:none}',
    '.tcioe-todo header{display:flex;align-items:center;gap:10px;margin-bottom:8px}',
    '.tcioe-todo h2{font-size:19px;font-weight:800;margin:0}',
    '.tcioe-todo button,.tcioe-task button{font:inherit;color:inherit;background:none;border:1px solid var(--t-line);border-radius:16px;min-height:32px;padding:0 13px}',
    '.tcioe-todo button.icon,.tcioe-task button.icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;min-height:34px;padding:0;border-radius:17px}',
    '.tcioe-todo nav button.icon{border:0;border-radius:0;width:42px}',
    '.tcioe-todo nav button.icon+button.icon{border-left:1px solid var(--t-line)}',
    '.tcioe-undo{position:fixed;left:14px;right:14px;bottom:76px;z-index:76;display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-radius:14px;background:#14161a;color:#fff;font:14px sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)}',
    'html.tcioe-dark .tcioe-undo{background:#f3f4f6;color:#14161a}',
    '.tcioe-undo button{border:0;background:none;color:inherit;font:700 14px sans-serif;padding:0 0 0 16px}',
    '.tcioe-task .warn{color:#dc2626;font-size:12px;margin:12px 0 0}',
    '.tcioe-todo nav{display:flex;flex:1;align-items:center}',
    '.tcioe-todo nav button{border:0;border-radius:0;padding:0 12px;color:var(--t-soft);font-size:13px}',
    '.tcioe-todo nav button+button{border-left:1px solid var(--t-line)}',
    '.tcioe-todo nav button.on{color:var(--t-ink);font-weight:700}',
    '.tcioe-task button.on{background:var(--t-field);border-color:var(--t-ink);font-weight:700}',
    '.tcioe-task .end button.on{background:var(--t-ink);color:var(--t-bg)}',
    '.tcioe-todo ul{list-style:none;margin:0;padding:0;border:1px solid var(--t-line);border-radius:16px;overflow:hidden}',
    '.tcioe-todo li{display:flex;align-items:flex-start;gap:12px;padding:12px 14px;border-top:1px solid var(--t-line)}',
    '.tcioe-todo li:first-child{border-top:0}',
    '.tcioe-todo li>input{appearance:none;flex:none;width:14px;height:14px;margin:3px 0 0;border-radius:7px;border:1.5px solid var(--t-soft)}',
    '.tcioe-todo li[data-pri="2"]>input{border-color:#dc2626}',
    '.tcioe-todo li[data-pri="1"]>input{border-color:#d97706}',
    '.tcioe-todo li>input:checked{background:#16a34a;border-color:#16a34a}',
    '.tcioe-todo li>div{flex:1;min-width:0;overflow-wrap:anywhere}',
    '.tcioe-todo li p{margin:0}',
    '.tcioe-todo li small{display:block;color:var(--t-soft);font-size:12px}',
    '.tcioe-todo li small.late{color:#dc2626}',
    '.tcioe-todo li.done p{text-decoration:line-through;color:var(--t-soft)}',
    '.tcioe-todo .none{padding:16px;color:var(--t-soft);justify-content:center}',
    '.tcioe-todo>button{margin-top:8px;font-size:12px}',
    '.tcioe-task{position:fixed;inset:0;z-index:75;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(0,0,0,.5);font:14px sans-serif}',
    '.tcioe-task>div{max-height:88dvh;overflow:auto;background:var(--t-bg);color:var(--t-ink);border-radius:22px 22px 0 0;padding:14px 18px 18px}',
    '.tcioe-task h4{margin:14px 0 6px;font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--t-soft)}',
    '.tcioe-task input:not([type=checkbox]),.tcioe-task textarea{box-sizing:border-box;width:100%;min-height:42px;border:1px solid var(--t-line);border-radius:12px;background:var(--t-field);color:var(--t-ink);font:inherit;padding:9px 12px}',
    '.tcioe-task .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
    '.tcioe-task .two{flex-wrap:nowrap}',
    '.tcioe-task .step{display:flex;gap:10px;align-items:center;margin-bottom:6px}',
    '.tcioe-task .step input[type=checkbox]{flex:none;width:14px;height:14px;accent-color:#16a34a}',
    '.tcioe-task .end{display:flex;gap:8px;margin-top:18px}',
    '.tcioe-task .end button.icon{flex:1;width:auto;height:44px;border-radius:22px}',
    'html.tcioe-dark .tcioe-task{color-scheme:dark}'
  ].join('');
  document.documentElement.appendChild(style);

  function move(node, frames, ms, done) {
    if (window.tcioeMove) window.tcioeMove(node, frames, ms, done);
    else if (done) done();
  }
  var ARRIVE = [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }];
  // A row folds away before the list closes over it.
  function fold(row) {
    return [{ height: row.offsetHeight + 'px', opacity: 1, transform: 'none', overflow: 'hidden', boxSizing: 'border-box' },
      { height: '0px', opacity: 0, transform: 'translateX(24px)', paddingTop: 0, paddingBottom: 0, overflow: 'hidden', boxSizing: 'border-box' }];
  }

  function make(tag, text, className) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(label, action, on) {
    var node = make('button', label, on ? 'on' : '');
    node.type = 'button';
    node.onclick = action;
    return node;
  }
  var ICONS = {
    add: '<path d="M12 5v14M5 12h14"/>',
    all: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    today: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18M12 14v3"/>',
    done: '<path d="M20 6 9 17l-5-5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>'
  };
  // A button that shows a symbol; its name is still read out.
  function iconButton(name, label, action, on) {
    var node = button('', action, on);
    node.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + '</svg>';
    node.setAttribute('aria-label', label);
    node.className += ' icon';
    return node;
  }
  function read() {
    try { return JSON.parse(PortalApp.todos() || '[]'); } catch (e) { return []; }
  }
  function write(list) {
    PortalApp.saveTodos(JSON.stringify(list));
    draw();
  }
  // Read again before each change, since a reminder may have moved something on meanwhile.
  function change(id, edit) {
    var list = read();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) continue;
      if (edit(list[i]) === false) list.splice(i, 1);
      break;
    }
    write(list);
  }

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function day(date) { return date.getFullYear() + '-' + two(date.getMonth() + 1) + '-' + two(date.getDate()); }
  function moment(date, time) { return new Date(date + 'T' + (time || '09:00') + ':00').getTime(); }
  function after(time, repeat) {
    var date = new Date(time);
    if (repeat === 'daily') date.setDate(date.getDate() + 1);
    else if (repeat === 'weekly') date.setDate(date.getDate() + 7);
    else date.setMonth(date.getMonth() + 1);
    return date.getTime();
  }
  // When the next reminder is due, or 0 for none.
  function alarm(task) {
    var at = 0;
    if (task.remind === 'custom') at = task.custom ? new Date(task.custom).getTime() : 0;
    else if (task.remind !== '' && task.due) at = moment(task.due, task.time) - Number(task.remind) * 60000;
    if (!at) return 0;
    while (task.repeat && at <= Date.now()) at = after(at, task.repeat);
    return at > Date.now() ? at : 0;
  }

  function when(task) {
    if (!task.due) return '';
    var today = day(new Date()), next = day(new Date(Date.now() + 86400000));
    var name = task.due === today ? 'Today' : task.due === next ? 'Tomorrow'
      : new Date(task.due + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    return name + (task.time ? ' ' + task.time : '');
  }
  function late(task) {
    return !task.done && !!task.due && moment(task.due, task.time || '23:59') < Date.now();
  }

  // Deleting is immediate, with a few seconds to take it back.
  var undo = null;
  function leave(bar) {
    move(bar, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px)' }], 170, function () { bar.remove(); });
  }
  function rowOf(id) { return section.querySelector('li[data-id="' + id + '"]'); }
  function remove(gone) {
    var rows = gone.map(function (task) { return rowOf(task.id); }).filter(Boolean);
    if (!rows.length) return drop(gone);
    rows.forEach(function (row, i) { move(row, fold(row), 220, i ? function () {} : function () { drop(gone); }); });
  }
  function drop(gone) {
    write(read().filter(function (item) { return !gone.some(function (g) { return g.id === item.id; }); }));
    if (undo) undo.remove();
    var bar = undo = make('div', '', 'tcioe-undo');
    bar.appendChild(make('span', gone.length > 1 ? gone.length + ' tasks deleted' : 'Task deleted'));
    bar.appendChild(button('Undo', function () {
      leave(bar);
      write(read().concat(gone));
    }));
    document.body.appendChild(bar);
    move(bar, ARRIVE, 200);
    setTimeout(function () { leave(bar); }, 5000);
  }

  function tick(task, done) {
    change(task.id, function (item) {
      if (done && item.repeat && item.due) {
        // A repeating task moves to its next date instead of finishing.
        var next = new Date(after(moment(item.due, item.time), item.repeat));
        item.due = day(next);
        (item.steps || []).forEach(function (step) { step.done = false; });
        item.at = alarm(item);
        return;
      }
      item.done = done;
      item.at = done ? 0 : alarm(item);
    });
  }

  var view = 'open';
  var section = make('section', '', 'tcioe-todo');
  var seen = null, seenView = view;
  function draw() {
    var all = read(), today = day(new Date());
    var shown = all.filter(function (task) {
      if (view === 'done') return task.done;
      if (view === 'today') return !task.done && !!task.due && task.due <= today;
      return !task.done;
    }).sort(function (a, b) {
      return (a.due || '9999').localeCompare(b.due || '9999') || (a.time || '99').localeCompare(b.time || '99') || b.pri - a.pri;
    });
    section.textContent = '';
    var head = section.appendChild(make('header'));
    head.appendChild(make('h2', 'To-do'));
    var tabs = head.appendChild(make('nav'));
    [['open', 'all', 'All'], ['today', 'today', 'Today'], ['done', 'done', 'Done']].forEach(function (tab) {
      tabs.appendChild(iconButton(tab[1], tab[2], function () { view = tab[0]; draw(); }, view === tab[0]));
    });
    head.appendChild(iconButton('add', 'Add a task', function () { open(); }));
    var list = section.appendChild(make('ul'));
    if (!shown.length) list.appendChild(make('li', view === 'done' ? 'Nothing finished yet' : 'Nothing to do', 'none'));
    shown.forEach(function (task) {
      var row = list.appendChild(make('li', '', task.done ? 'done' : ''));
      row.dataset.pri = task.pri;
      row.dataset.id = task.id;
      var box = row.appendChild(make('input'));
      box.type = 'checkbox';
      box.checked = !!task.done;
      box.setAttribute('aria-label', 'Done: ' + task.title);
      box.onchange = function () {
        row.classList.toggle('done', box.checked);
        // The tick is seen before the row leaves.
        setTimeout(function () {
          move(row, fold(row), 220, function () { tick(task, box.checked); });
        }, 220);
      };
      var about = row.appendChild(make('div'));
      about.appendChild(make('p', task.title));
      var steps = task.steps || [];
      var facts = [when(task), task.tag,
        steps.length ? steps.filter(function (s) { return s.done; }).length + '/' + steps.length : '',
        task.repeat ? 'repeats ' + task.repeat : '', task.at ? 'reminder set' : ''].filter(Boolean).join(' \u00b7 ');
      if (facts) about.appendChild(make('small', facts, late(task) ? 'late' : ''));
      about.onclick = function () { open(task); };
      if (seenView === view && seen && seen.indexOf(task.id) < 0) move(row, ARRIVE, 240);
    });
    if (seenView !== view) move(list, ARRIVE, 200);
    seenView = view;
    seen = shown.map(function (task) { return task.id; });
    if (view === 'done' && shown.length) {
      var clear = section.appendChild(iconButton('trash', 'Delete finished tasks', function () {
        remove(read().filter(function (task) { return task.done; }));
      }));
      clear.style.cssText = 'display:flex;margin:8px 0 0 auto';
    }
  }

  var sheet = null;
  function close() {
    if (!sheet) return false;
    var gone = sheet;
    sheet = null;
    gone.style.pointerEvents = 'none';
    move(gone.firstChild, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 190);
    move(gone, [{ opacity: 1 }, { opacity: 0 }], 190, function () { gone.remove(); });
    return true;
  }
  window.tcioeTodoBack = close;

  function open(task) {
    close();
    var draft = task ? JSON.parse(JSON.stringify(task))
      : { id: Date.now(), title: '', note: '', due: '', time: '', remind: '', custom: '', repeat: '', pri: 0, tag: '', steps: [] };
    sheet = make('div', '', 'tcioe-task');
    sheet.onclick = function (event) { if (event.target === sheet) close(); };
    var body = sheet.appendChild(make('div'));
    function field(tag, type, key, hint, parent) {
      var node = (parent || body).appendChild(make(tag));
      if (type) node.type = type;
      node.value = draft[key] || '';
      node.placeholder = hint || '';
      node.setAttribute('aria-label', hint || key);
      node.oninput = node.onchange = function () { draft[key] = node.value; };
      return node;
    }
    function chips(title, key, options, changed) {
      body.appendChild(make('h4', title));
      var row = body.appendChild(make('div', '', 'row'));
      function paint() {
        row.textContent = '';
        options.forEach(function (option) {
          row.appendChild(button(option[1], function () {
            draft[key] = option[0];
            paint();
            if (changed) changed();
          }, String(draft[key]) === String(option[0])));
        });
      }
      paint();
    }

    var title = field('input', 'text', 'title', 'What needs doing?');
    body.appendChild(make('h4', 'Notes'));
    field('textarea', '', 'note', 'Details');
    body.appendChild(make('h4', 'Due'));
    var due = body.appendChild(make('div', '', 'row two'));
    field('input', 'date', 'due', 'Date', due);
    field('input', 'time', 'time', 'Time', due);
    var custom;
    chips('Remind me', 'remind', [['', 'Off'], [0, 'On time'], [10, '10 min before'], [60, '1 hour before'],
      [1440, '1 day before'], ['custom', 'Pick time']], function () {
      custom.style.display = draft.remind === 'custom' ? '' : 'none';
    });
    custom = field('input', 'datetime-local', 'custom', 'Reminder time');
    custom.style.cssText = 'margin-top:8px' + (draft.remind === 'custom' ? '' : ';display:none');
    chips('Repeat', 'repeat', [['', 'Never'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']]);
    chips('Priority', 'pri', [[0, 'Normal'], [1, 'High'], [2, 'Urgent']]);
    body.appendChild(make('h4', 'Subject or list'));
    field('input', 'text', 'tag', 'Networks, Project, Personal');
    body.appendChild(make('h4', 'Steps'));
    var steps = body.appendChild(make('div'));
    function paintSteps() {
      steps.textContent = '';
      draft.steps.forEach(function (step, index) {
        var row = steps.appendChild(make('div', '', 'step'));
        var box = row.appendChild(make('input'));
        box.type = 'checkbox';
        box.checked = step.done;
        box.onchange = function () { step.done = box.checked; };
        var text = row.appendChild(make('input'));
        text.type = 'text';
        text.value = step.t;
        text.placeholder = 'Step';
        text.oninput = function () { step.t = text.value; };
        row.appendChild(iconButton('close', 'Remove step', function () { draft.steps.splice(index, 1); paintSteps(); }));
      });
      steps.appendChild(iconButton('add', 'Add a step', function () {
        draft.steps.push({ t: '', done: false });
        paintSteps();
        var inputs = steps.querySelectorAll('input[type=text]');
        inputs[inputs.length - 1].focus();
      }));
    }
    paintSteps();

    var warn = body.appendChild(make('p', '', 'warn'));
    var end = body.appendChild(make('div', '', 'end'));
    if (task) {
      end.appendChild(iconButton('trash', 'Delete task', function () {
        close();
        remove([task]);
      }));
    }
    end.appendChild(iconButton('close', 'Cancel', close));
    end.appendChild(iconButton('done', 'Save', function () {
      draft.title = draft.title.trim();
      if (!draft.title) { title.focus(); return; }
      draft.steps = draft.steps.filter(function (step) { return step.t.trim(); });
      // A time alone means today.
      if (!draft.due && draft.time) draft.due = day(new Date());
      draft.at = draft.done ? 0 : alarm(draft);
      if (draft.remind !== '' && !draft.done) {
        if (!draft.at) { warn.textContent = 'Set a date and a time still to come for the reminder.'; return; }
        PortalApp.askNotify();
      }
      close();
      var list = read().filter(function (item) { return item.id !== draft.id; });
      list.push(draft);
      write(list);
    }, true));
    document.body.appendChild(sheet);
    move(sheet, [{ opacity: 0 }, { opacity: 1 }], 180);
    move(sheet.firstChild, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 260);
    if (!task) title.focus();
  }

  function place() {
    if (location.pathname !== '/dashboard') { section.remove(); close(); return; }
    var next = [].slice.call(document.querySelectorAll('main section h2')).filter(function (node) {
      return node.textContent.trim() === 'Up next' && !node.closest('.tcioe-copy');
    })[0];
    var above = next && next.closest('section');
    if (!window.tcioeReady || !window.tcioeReady(above) || above.nextElementSibling === section) return;
    draw();
    above.parentNode.insertBefore(section, above.nextSibling);
  }
  // Ticked from a notification, or moved on by a reminder, while the app was away.
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && section.isConnected) draw();
  });
  // At once when the portal draws, and on a slow tick in case that was missed.
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; place(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(place, 1000);
})();
