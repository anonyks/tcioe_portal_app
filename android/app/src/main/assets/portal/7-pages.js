  function safely(step) {
    try { step(); } catch (error) { console.warn('TCIOE: a feature failed', error); }
  }

  // Home's "All results" button leads to every service instead.
  function allServices() {
    if (location.pathname !== '/dashboard') return;
    var link = live('main a.pill[href="/results"]')[0];
    if (!link || !link.firstChild || link.firstChild.textContent.trim() !== 'All results') return;
    link.firstChild.textContent = 'All services';
    link.setAttribute('href', '/services');
    link.setAttribute('data-tcioe-services', '');
  }
  // The portal's router still remembers the old address, so the tap is handled here.
  document.addEventListener('click', function (event) {
    if (!event.target.closest('a[data-tcioe-services]')) return;
    event.preventDefault();
    event.stopPropagation();
    if (window.next && window.next.router) window.next.router.push('/services');
    else location.assign('/services');
  }, true);

  // Some alerts link to a /notices page the portal does not have; show the app's notices.
  document.addEventListener('click', function (event) {
    if (!event.target.closest('a[href="/notices"],a[href="https://tcioe.edu.np/notices"]')) return;
    event.preventDefault();
    event.stopPropagation();
    closeNotes();
    PortalApp.openNotices();
  }, true);

  // Mail, Drive, Calendar and other sites open in their own apps when the phone has them.
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[href]');
    if (!link || !/^(https?:|\/google-sso)/.test(link.getAttribute('href'))) return;
    if (!PortalApp.openElsewhere(link.href)) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  // Passkeys work in the app once the college lists it. Until then, this is the way to add one.
  var viaBrowser = document.createElement('button');
  viaBrowser.type = 'button';
  viaBrowser.textContent = 'Or add it in your browser';
  viaBrowser.style.cssText = 'display:block;width:100%;margin-top:4px;padding:4px 16px 8px;text-align:right;font-size:12px;text-decoration:underline;opacity:.75;background:none;border:0;color:inherit';
  viaBrowser.onclick = function () { PortalApp.openInBrowser(location.href); };
  function passkeyInBrowser() {
    var add = [].slice.call(live('main button')).filter(function (node) {
      return node.textContent.trim() === 'Add a passkey';
    })[0];
    if (!add) { viaBrowser.remove(); return; }
    var row = add.closest('form') || add.parentNode;
    if (row.nextSibling !== viaBrowser) row.parentNode.insertBefore(viaBrowser, row.nextSibling);
  }

  // The portal's service tiles open a new window. Its own pages are better in place, with the
  // bottom bar and theme; Google sign-in and other sites still get their own window.
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[target="_blank"]');
    var href = link && link.getAttribute('href');
    if (!href || href.charAt(0) !== '/' || href.indexOf('/google-sso') === 0 || !window.next || !window.next.router) return;
    event.preventDefault();
    event.stopPropagation();
    window.next.router.push(href);
  }, true);

  // Reads the course from the account page once, for picking notices. It stays on the phone.
  var askedCourse = false;
  function learnCourse() {
    if (askedCourse || location.pathname.indexOf('/login') === 0 || PortalApp.course()) return;
    askedCourse = true;
    fetch('/account', { credentials: 'same-origin' }).then(function (reply) { return reply.text(); }).then(function (html) {
      var text = new DOMParser().parseFromString(html, 'text/html').body.textContent;
      var found = /Program\W{0,6}(BCT|BEI|BCE|BAR|BME|BAM|BIE)/.exec(text);
      if (found) PortalApp.setCourse(found[1]);
    }).catch(function () {});
  }

  // Controls go into the portal's own layout as soon as React has taken over the spot they go
  // beside. Waiting for the whole page to finish loading could take many seconds.
  function ready(node) {
    return !!node && (document.readyState === 'complete' ||
      Object.keys(node).some(function (key) { return key.indexOf('__reactFiber') === 0; }));
  }
  window.tcioeReady = ready;
  // The phone layout resizes everything, so it goes on before the first frame, not a tick later.
  function phone() {
    var menu = document.querySelector('[aria-label="Open navigation"]');
    var signedOut = /^\/($|login|forgot-password)/.test(location.pathname);
    // Until the portal has drawn its menu button, go by the screen's width.
    document.documentElement.classList.toggle('tcioe-phone',
      menu ? !!menu.offsetParent : !signedOut && innerWidth < 1024);
  }
  function place() {
    phone();
    // Each on its own, so a change to the portal that breaks one feature leaves the rest working.
    [placeButtons,
      markClock, placeLockSwitch, passkeyInBrowser, readRoutine, placePencil, applyParts, allServices, preferList, markToday].forEach(safely);
  }

  // The portal swaps pages without reloading, so keep checking what belongs on screen.
  function update() {
    var rail = document.getElementById('portal-activity-rail');
    keepAlerts(rail);
    if (!rail && !savedAlerts.isConnected) closeNotes();
    // The live list has arrived: it takes the saved one's place.
    if (savedAlerts.isConnected && rail && rail.querySelector('li')) { savedAlerts.remove(); openNotes(); }
    var last = !rail && lastAlerts();
    var unread = rail ? /(\d+) new/.exec(rail.textContent) : last && last.count && [0, last.count];
    dot.style.display = unread ? '' : 'none';
    if (unread) dot.textContent = unread[1];
    buttons.forEach(function (button) {
      button.classList.toggle('on', button.path === location.pathname);
    });
    safely(readColor);
    place();
    safely(learnCourse);
    if (location.pathname.indexOf('/login') === 0) PortalApp.signedOut();
  }
  document.documentElement.appendChild(bar);
  document.documentElement.appendChild(scrim);
  document.documentElement.appendChild(sheet);

  // Put the app's controls in as soon as the portal draws its own, not on the next timer tick.
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; place(); });
  }).observe(document.documentElement, { childList: true, subtree: true });

  // The portal changes page without reloading: react at once.
  var lastPath = location.pathname;
  function moved() {
    if (location.pathname === lastPath) return;
    lastPath = location.pathname;
    requestAnimationFrame(function () {
      update();
      [].forEach.call(document.querySelectorAll('main > div:not(.sticky)'), function (page) {
        window.tcioeMove(page, [{ opacity: .6 }, { opacity: 1 }], 130);
      });
    });
  }
  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    history[name] = function () {
      var result = original.apply(this, arguments);
      setTimeout(moved, 0);
      return result;
    };
  });
  window.addEventListener('popstate', function () { setTimeout(moved, 0); });

  window.addEventListener('load', function () {
    update();
    // Fetch the bottom bar's pages ahead of time, so switching to them is quick.
    var router = window.next && window.next.router;
    if (router && router.prefetch && location.pathname.indexOf('/login') !== 0) {
      buttons.forEach(function (button) { if (button.path) router.prefetch(button.path); });
    }
  });

  update();
  setInterval(function () { update(); if (document.querySelector('[aria-label="Open navigation"]')) keepCopy(); }, 700);
})();
