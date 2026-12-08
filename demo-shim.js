/* Dental Hub demo: a static copy of the real screens. Every answer the server gave during a real run is stored in
   /demo-routes.json; this script answers the app's calls from it, so the screens open without a server. */
(function () {
  var B = '/dental-hub-demo';
  var nativeFetch = window.fetch.bind(window);
  var ow = window.open; window.open = function (u) { if (typeof u === 'string' && u.charAt(0) === '/' && u.indexOf(B + '/') !== 0) u = B + u; return ow.apply(window, arguments.length > 1 ? [u].concat([].slice.call(arguments, 1)) : [u]); };
  if (location.pathname.indexOf(B + '/p/') === 0) { var pp2 = location.pathname.slice(B.length).replace(/\/+$/, ''); history.replaceState(null, '', pp2 + location.search + location.hash); }
  var routesP = nativeFetch(B + '/demo-routes.json').then(function (r) { return r.json(); }).catch(function () { return { routes: {} }; });
  var exact = {}, bare = {}, misses = [], ready = false, portalIn = false;
  window.__demoMisses = misses;
  routesP.then(function (d) {
    Object.keys(d.routes || {}).forEach(function (k) {
      var v = d.routes[k], i = k.indexOf(' '), m = k.slice(0, i), p = k.slice(i + 1), b = p.split('?')[0];
      exact[k] = v;
      if (!bare[m + ' ' + b]) bare[m + ' ' + b] = v;
    });
    ready = true;
  });
  if (!localStorage.getItem('lang')) localStorage.setItem('lang', 'ar');
  function toPath(u) {
    if (typeof u === 'string') return u.indexOf(location.origin) === 0 ? u.slice(location.origin.length) : u;
    if (u && u.url) return u.url.indexOf(location.origin) === 0 ? u.url.slice(location.origin.length) : u.url;
    return String(u);
  }
  window.fetch = function (input, init) {
    var path = toPath(input); if (path.indexOf(B + '/') === 0) path = path.slice(B.length);
    if (path.indexOf('/api/') !== 0) return nativeFetch(input, init);
    var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    // The portal starts logged out, exactly like the real one: the patient types the number and password from the tour bar.
    if (path === '/api/portal/session/me' && method === 'GET' && !portalIn) return Promise.resolve(new Response('', { status: 401 }));
    if (method === 'POST' && /^\/api\/portal\/c\/[^/]+\/login$/.test(path)) portalIn = true;
    if (path === '/api/portal/session/logout') portalIn = false;
    return routesP.then(function () {
      var hit = exact[method + ' ' + path] || bare[method + ' ' + path.split('?')[0]];
      if (!hit) { misses.push(method + ' ' + path); return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }); }
      if (hit.a) return nativeFetch(B + '/demo-assets/' + hit.a).then(function (r) {
        return r.blob().then(function (b) { return new Response(b, { status: hit.s || 200, headers: { 'content-type': hit.ct || 'application/octet-stream' } }); });
      });
      var body = hit.b == null ? '' : hit.b;
      if (typeof body === 'string') body = body.split('/crowns/').join(B + '/crowns/').split('/teeth/').join(B + '/teeth/').split('/brand/').join(B + '/brand/').split('/api/files/').join(B + '/api/files/');
      return new Response(body, { status: hit.s || 200, headers: { 'content-type': hit.ct || 'application/json' } });
    });
  };

  // A ribbon that says plainly what this page is.
  function ribbon() {
    if (document.getElementById('demo-ribbon')) return;
    var d = document.createElement('div');
    d.id = 'demo-ribbon';
    d.dir = 'rtl';
    d.innerHTML = '<b>ديمو تجريبي</b> · بيانات مريضة تجريبية ونتائج محسوبة مسبقًا · للعرض فقط، مفيش حفظ ولا تعديل' +
      '<span dir="ltr" style="opacity:.85"> · Demo: sample data and precomputed results, read only</span>';
    d.style.cssText = 'position:fixed;z-index:2147483000;left:0;right:0;bottom:0;padding:7px 14px;background:#0F766E;color:#fff;' +
      'font:13px/1.5 system-ui,-apple-system,Segoe UI,Roboto,Arial;text-align:center;box-shadow:0 -2px 10px rgba(0,0,0,.18)';
    document.body.appendChild(d);
    var s = document.createElement('style');
    s.textContent = 'body{padding-bottom:38px!important}.tourbar{bottom:48px!important}' +
      '#demo-crown-note{position:fixed;left:10px;right:10px;z-index:2147483001;padding:8px 12px;border:1px solid #F59E0B;background:#FFFBEB;color:#78350F;border-radius:8px;font:12.5px/1.55 system-ui,Arial;box-shadow:0 2px 10px rgba(0,0,0,.18)}';
    document.head.appendChild(s);
  }
  // Step 5 of the tour (the crown check) reports what an unprepared atlas tooth really gives; say why, next to it.
  function crownNote() {
    var step = document.querySelector('[data-tour=step]');
    var bar = document.querySelector('[data-tour=bar]');
    var n = document.getElementById('demo-crown-note');
    if (!step || !bar || !/^5\s*\//.test(step.textContent.trim())) { if (n) n.remove(); return; }
    if (!n) {
      n = document.createElement('div');
      n.id = 'demo-crown-note'; n.dir = 'rtl';
      n.innerHTML = 'التحذيران دول متوقعين في الديمو: سنة الأطلس التجريبية مش محضّرة، فالاتصال والمساحة بيطلعوا "ضيق زيادة" و"السنة طالعة من التاج". الأرقام محسوبة فعلاً من الشكل، بس على سنة غير محضّرة. ' +
        '<span dir="ltr">Expected here: the sample atlas tooth is not prepared, so the check reports tight contacts and a crown that sits proud. The numbers are real measurements of that tooth.</span>';
      document.body.appendChild(n);
    }
    var r = bar.getBoundingClientRect();
    n.style.bottom = Math.round(window.innerHeight - r.top + 10) + 'px';
  }
  function tick() { ribbon(); crownNote(); }
  var mo = new MutationObserver(function () { tick(); });
  document.addEventListener('DOMContentLoaded', function () { tick(); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); });
  setInterval(tick, 700);
})();
