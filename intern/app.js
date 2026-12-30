/* Teamspire Intern – Entwicklungsstände für Jens und Volker.
   Statische Seite, Daten in Supabase PROD (Tabellen intern_*). Zugriff nur mit Konto,
   Mitgliedschaft in intern_members und zweitem Faktor (Authenticator, aal2); das prüft die Datenbank (RLS). */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://hseomisqhrybhfthaeff.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_P-zcBaOLCC-dMENr5WiRDg_ziLEVJ5H';
  var KEEP_FLAG = 'ts-intern-keep-until';
  var KEEP_DAYS = 30;
  var APP_KEY = 'ts-intern-app';

  /* ---------- Sitzung: 30 Tage (localStorage) oder nur bis Fenster zu (sessionStorage) ---------- */
  function keepActive() {
    var until = Number(localStorage.getItem(KEEP_FLAG) || 0);
    return until > Date.now();
  }
  var storage = {
    getItem: function (k) { return localStorage.getItem(k) || sessionStorage.getItem(k); },
    setItem: function (k, v) {
      if (keepActive()) { localStorage.setItem(k, v); sessionStorage.removeItem(k); }
      else { sessionStorage.setItem(k, v); localStorage.removeItem(k); }
    },
    removeItem: function (k) { localStorage.removeItem(k); sessionStorage.removeItem(k); }
  };
  // abgelaufene 30 Tage: alte Sitzung wegwerfen
  if (localStorage.getItem(KEEP_FLAG) && !keepActive()) {
    Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ts-intern-auth') === 0) localStorage.removeItem(k); });
    localStorage.removeItem(KEEP_FLAG);
  }

  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { storage: storage, storageKey: 'ts-intern-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });

  /* ---------- Stammdaten ---------- */
  var STATUS = {
    idee: 'Idee', gemeldet: 'Gemeldet', konzept: 'Konzept', bereit: 'Bereit', in_arbeit: 'In Arbeit', dev: 'DEV',
    uat: 'UAT', freigegeben: 'Freigegeben', live: 'Live', zurueckgestellt: 'Zurückgestellt', verworfen: 'Verworfen'
  };
  var COLOR = {
    idee: '#C9A7FF', gemeldet: '#F28B8B', konzept: '#8E7CF0', bereit: '#e76624', in_arbeit: '#00a888', dev: '#d28e05',
    uat: '#e24d8b', freigegeben: '#9AA6B5', live: '#0aac23', zurueckgestellt: '#7D8A9B', verworfen: '#55606E'
  };
  var WEIGHT = { idee: 0, gemeldet: 0, konzept: 0, bereit: 10, in_arbeit: 40, dev: 70, uat: 85, freigegeben: 95, live: 100 };
  var FLOW = ['konzept', 'bereit', 'in_arbeit', 'dev', 'uat', 'freigegeben', 'live'];
  var STEPS = ['idee', 'konzept', 'bereit', 'in_arbeit', 'dev', 'uat', 'freigegeben', 'live'];
  var KIND = { epic: 'Epic', feature: 'Feature', bug: 'Bug', aufgabe: 'Aufgabe', idee: 'Idee' };
  var APP = { coach: 'Coach', player: 'Player', webseite: 'Webseite', backend: 'Backend', intern: 'Intern' };
  // Feste Farbe je App, bewusst anders als alle Statusfarben. Punkt = Status, Schild/Kante/Balken = App.
  var APPCOLOR = { coach: '#3CE87A', player: '#5CC8FF' };
  var OTHERCOLOR = '#A3AEBB';
  var PEOPLE = { jens: 'Jens', volker: 'Volker', claude: 'Claude' };
  var PRIO = { 1: 'Hoch', 2: 'Mittel', 3: 'Niedrig' };
  var REL_STATUS = { geplant: 'Geplant', in_entwicklung: 'In Entwicklung', uat: 'In UAT', bei_apple: 'Bei Apple', freigegeben: 'Freigegeben', live: 'Live' };
  var REL_KIND = { eas_update: 'JS-Update', store_build: 'Store-Build', hotfix: 'Hotfix', webseite: 'Webseite', neue_app: 'Neue App' };
  var MONTHS = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
  var PARTS = { notes: 'Release Notes', support: 'Support-Webseite', review: 'App-Review-Skript', e2e: 'E2E-Testkatalog', asc: 'App Store Connect', testcases: 'Key-Tester-Testcases', sql: 'SQL' };
  var CLOSED = { live: 1, freigegeben: 1, verworfen: 1 };

  var S = { me: null, items: [], releases: [], settings: {}, votes: [], todos: { todos: [], milestones: [] }, concepts: [], loadedAt: 0, filters: {}, app: localStorage.getItem(APP_KEY) || '' };
  var SWITCH = [['', 'Alle'], ['coach', 'Coach'], ['player', 'Player']];
  if (!SWITCH.some(function (x) { return x[0] === S.app; })) S.app = '';

  /* ---------- Helfer ---------- */
  var app = document.getElementById('app');
  function h(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) { return /^https:\/\//i.test(u || '') ? u : '#'; }
  function ts(id) { return 'TS-' + id; }
  function dot(st) { return '<i class="dot" style="background:' + (COLOR[st] || '#7D8A9B') + '"></i>'; }
  function chip(st) { return '<span class="chip">' + dot(st) + h(STATUS[st] || st) + '</span>'; }
  function av(p, small) { return p ? '<span class="av' + (small ? ' s' : '') + '" title="' + h(PEOPLE[p] || p) + '">' + h((PEOPLE[p] || p).charAt(0)) + '</span>' : ''; }
  function appColor(a) { return APPCOLOR[a] || OTHERCOLOR; }
  function appTag(a) { return '<span class="app" style="--a:' + appColor(a) + '">' + h(APP[a] || a) + '</span>'; }
  // Zählt nach Coach, Player und Rest (Webseite, Backend, Intern)
  function perApp(list) {
    var g = [['coach', 'Coach', 0], ['player', 'Player', 0], ['', 'Sonstige', 0]];
    list.forEach(function (i) { g[i.app === 'coach' ? 0 : i.app === 'player' ? 1 : 2][2]++; });
    return g.filter(function (x) { return x[2]; });
  }
  function split(list) {
    return perApp(list).map(function (x) { return '<span class="n" style="--a:' + appColor(x[0]) + '">' + x[1] + ' ' + x[2] + '</span>'; }).join('');
  }
  function appLegend(list) { return S.app ? '' : '<div class="split" style="margin-top:10px">' + split(list) + '</div>'; }
  function kindTag(k) { return '<span class="tag' + (k === 'bug' ? ' bug' : '') + '">' + h(KIND[k] || k) + '</span>'; }
  function fmtDate(d) {
    if (!d) return '';
    var x = new Date(d);
    if (isNaN(x)) return h(d);
    return x.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' });
  }
  function fmtDateTime(d) {
    var x = new Date(d);
    return x.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
  }
  function ago(d) {
    var m = Math.round((Date.now() - new Date(d)) / 60000);
    if (m < 60) return 'vor ' + Math.max(m, 1) + ' Min.';
    if (m < 60 * 24) return 'vor ' + Math.round(m / 60) + ' Std.';
    var t = Math.round(m / 1440);
    return t === 1 ? 'gestern' : 'vor ' + t + ' Tagen';
  }
  function isAdmin() { return S.me && S.me.role === 'admin'; }
  function byId(id) { return S.items.find(function (i) { return i.id === Number(id); }); }
  function rel(id) { return S.releases.find(function (r) { return r.id === id; }); }
  function eff(i) { return Number(i.effort_plan) > 0 ? Number(i.effort_plan) : 1; }
  function counted(i) { return i.kind !== 'epic' && i.kind !== 'idee' && i.status !== 'verworfen' && i.status !== 'zurueckgestellt'; }
  function relItems(r) { return S.items.filter(function (i) { return i.release_id === r.id && counted(i); }); }
  function grade(items) {
    var sum = 0, w = 0;
    items.forEach(function (i) { sum += eff(i); w += eff(i) * (WEIGHT[i.status] || 0); });
    return sum ? Math.round(w / sum) : 0;
  }
  // Umschalter Alle/Coach/Player: alle Seiten zeigen nur den gewählten Bereich
  function inApp(x) { return !S.app || x.app === S.app; }
  function myItems() { return S.items.filter(inApp); }
  function myReleases() { return S.releases.filter(inApp); }
  function currentRelease(app) {
    var all = S.releases.filter(function (r) { return !app || r.app === app; });
    var open = all.filter(function (r) { return r.status !== 'live'; }).sort(function (a, b) { return a.sort - b.sort; });
    return open[0] || all[all.length - 1];
  }
  function setApp(a) {
    S.app = a;
    if (a) localStorage.setItem(APP_KEY, a); else localStorage.removeItem(APP_KEY);
    Object.keys(S.filters).forEach(function (k) { S.filters[k].app = ''; S.filters[k].release = ''; });
    render();
  }
  function toast(msg, bad) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.innerHTML = (bad ? '<span class="err">' : '<span class="ok">') + h(msg) + '</span>';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, bad ? 6000 : 2500);
  }
  function fail(e) { toast('Fehler: ' + (e && (e.message || e.error_description) || e), true); }
  function monthOf(label) {
    var s = String(label || '').toLowerCase();
    for (var m = 0; m < 12; m++) if (s.indexOf(MONTHS[m]) >= 0 || s.indexOf(MONTHS[m].replace('ä', 'ae')) >= 0) {
      var y = (s.match(/20\d\d/) || [])[0];
      return { m: m, y: y ? Number(y) : null };
    }
    var d = s.match(/(\d\d)\.(\d\d)\.(20\d\d)/);
    if (d) return { m: Number(d[2]) - 1, y: Number(d[3]) };
    if (s.indexOf('herbst') >= 0) return { m: 9, y: Number((s.match(/20\d\d/) || [])[0]) || null };
    return null;
  }

  /* ---------- Tooltip für Diagramme ---------- */
  var tip = document.createElement('div');
  tip.className = 'toast';
  tip.style.cssText = 'display:none;pointer-events:none;right:auto;bottom:auto;max-width:280px;padding:8px 12px';
  document.body.appendChild(tip);
  document.addEventListener('mouseover', function (e) {
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) { tip.style.display = 'none'; return; }
    tip.textContent = el.getAttribute('data-tip');
    tip.style.display = 'block';
  });
  document.addEventListener('mousemove', function (e) {
    if (tip.style.display === 'none') return;
    var x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = x + 'px';
    tip.style.top = (e.clientY + 16) + 'px';
  });

  /* ---------- Anmeldung mit zweitem Faktor ---------- */
  function loginView(msg) {
    app.innerHTML =
      '<div class="login"><form class="card" id="f-login" autocomplete="on">' + logo() +
      '<div><h1 style="font-size:24px">Anmelden</h1><p class="lbl">Nur für Jens und Volker. Danach fragt die Seite den Code aus deiner Authenticator-App ab.</p></div>' +
      '<label class="field"><span>E-Mail</span><input type="email" name="email" autocomplete="username" required></label>' +
      '<label class="field"><span>Passwort</span><input type="password" name="pw" autocomplete="current-password" required></label>' +
      '<label class="check"><input type="checkbox" name="keep"> <span>30 Tage angemeldet bleiben (nur auf eigenen Geräten)</span></label>' +
      (msg ? '<p class="err">' + h(msg) + '</p>' : '') +
      '<button class="btn pri" type="submit">Weiter</button>' +
      '</form></div>';
    document.getElementById('f-login').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target;
      if (f.keep.checked) localStorage.setItem(KEEP_FLAG, String(Date.now() + KEEP_DAYS * 864e5));
      else localStorage.removeItem(KEEP_FLAG);
      f.querySelector('button').disabled = true;
      sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.pw.value }).then(function (r) {
        if (r.error) return loginView(r.error.message === 'Invalid login credentials' ? 'E-Mail oder Passwort stimmt nicht.' : /fetch/i.test(r.error.message) ? 'Keine Verbindung zum Server. Bitte Internet prüfen und nochmal versuchen.' : r.error.message);
        boot();
      });
    };
  }
  function logo() {
    return '<div class="brand" style="padding:0"><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="#10241A"/><path d="M10 11h16M18 11v15" stroke="#3CE87A" stroke-width="3.2" stroke-linecap="round"/></svg>' +
      '<div><b>Teamspire Intern</b><small>Entwicklungsstände</small></div></div>';
  }
  function codeForm(title, intro, extra, onCode) {
    app.innerHTML =
      '<div class="login"><form class="card" id="f-code">' + logo() +
      '<div><h1 style="font-size:24px">' + h(title) + '</h1><p class="lbl">' + intro + '</p></div>' + (extra || '') +
      '<label class="field"><span>6-stelliger Code</span><input class="code" name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label>' +
      '<p class="err" id="code-err" hidden></p>' +
      '<button class="btn pri" type="submit">Bestätigen</button>' +
      '<button class="btn link" type="button" id="b-out">Abmelden</button>' +
      '</form></div>';
    var f = document.getElementById('f-code');
    f.code.focus();
    document.getElementById('b-out').onclick = signOut;
    f.onsubmit = function (e) {
      e.preventDefault();
      f.querySelector('button').disabled = true;
      onCode(f.code.value.trim()).then(function (r) {
        if (r && r.error) {
          var el = document.getElementById('code-err');
          el.hidden = false;
          el.textContent = 'Der Code passt nicht. Nimm den aktuellen Code aus der App (er wechselt alle 30 Sekunden).';
          f.querySelector('button').disabled = false;
          f.code.value = '';
          f.code.focus();
          return;
        }
        boot();
      });
    };
  }
  function enrollView() {
    sb.auth.mfa.listFactors().then(function (lf) {
      var stale = ((lf.data && lf.data.all) || []).filter(function (f) { return f.status !== 'verified'; });
      return Promise.all(stale.map(function (f) { return sb.auth.mfa.unenroll({ factorId: f.id }); }));
    }).then(function () {
      return sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Teamspire Intern ' + new Date().toISOString().slice(0, 16), issuer: 'Teamspire Intern' });
    }).then(function (r) {
      if (r.error) return loginView('Authenticator konnte nicht eingerichtet werden: ' + r.error.message);
      var qr = r.data.totp.qr_code, secret = r.data.totp.secret, id = r.data.id;
      var img = /^data:image\/svg\+xml/.test(qr) ? qr : 'data:image/svg+xml;utf8,' + encodeURIComponent(qr);
      codeForm('Authenticator einrichten',
        'Einmalig: Öffne Microsoft Authenticator, Google Authenticator oder die Passwort-App auf dem iPhone, tippe auf „+“ bzw. „Konto hinzufügen“ und scanne den QR-Code. Gib danach den 6-stelligen Code ein, den die App anzeigt.',
        '<div class="qr"><img alt="QR-Code für die Authenticator-App" src="' + h(img) + '"></div>' +
        '<details><summary class="lbl" style="cursor:pointer">QR-Code lässt sich nicht scannen?</summary><p class="lbl">In der App „Schlüssel manuell eingeben“ wählen und diesen Schlüssel eintragen:</p><div class="secret">' + h(secret) + '</div></details>',
        function (code) { return sb.auth.mfa.challengeAndVerify({ factorId: id, code: code }); });
    });
  }
  function verifyView() {
    sb.auth.mfa.listFactors().then(function (lf) {
      var f = lf.data && lf.data.totp && lf.data.totp[0];
      if (!f) return enrollView();
      codeForm('Code eingeben', 'Öffne deine Authenticator-App und gib den 6-stelligen Code für „Teamspire Intern“ ein.', '',
        function (code) { return sb.auth.mfa.challengeAndVerify({ factorId: f.id, code: code }); });
    });
  }
  function noAccess(person) {
    app.innerHTML = '<div class="login"><div class="card" style="max-width:420px;display:flex;flex-direction:column;gap:14px;padding:32px">' + logo() +
      '<h1 style="font-size:24px">Kein Zugang</h1><p class="lbl">Dieses Konto ist nicht für Teamspire Intern freigeschaltet. ' +
      'Freigeschaltet sind nur die Konten von Jens und Volker.</p><button class="btn" id="b-out">Abmelden</button></div></div>';
    document.getElementById('b-out').onclick = signOut;
  }
  function signOut() {
    localStorage.removeItem(KEEP_FLAG);
    sb.auth.signOut().then(function () { location.hash = ''; loginView(); });
  }

  function boot() {
    sb.auth.getSession().then(function (s) {
      if (!s.data.session) return loginView();
      return sb.rpc('intern_whoami').then(function (w) {
        if (w.error) return loginView(w.error.message);
        if (!w.data || !w.data.person) return noAccess();
        S.me = w.data;
        return sb.auth.mfa.getAuthenticatorAssuranceLevel().then(function (a) {
          var cur = a.data && a.data.currentLevel, next = a.data && a.data.nextLevel;
          if (cur === 'aal2') return load(true);
          if (next === 'aal2') return verifyView();
          return enrollView();
        });
      });
    }).catch(fail);
  }

  /* ---------- Daten ---------- */
  function load(first) {
    return Promise.all([
      sb.from('intern_work_items').select('*').order('id'),
      sb.from('intern_releases').select('*').order('sort'),
      sb.from('intern_settings').select('*').eq('id', 1).maybeSingle(),
      sb.from('intern_votes').select('*'),
      sb.rpc('intern_todos'),
      sb.from('intern_concepts').select('id,title,doc_url,doc_rev,item_ids,synced_at').order('title')
        .then(function (r) { return { data: r.error ? null : r.data, missing: !!r.error }; })
    ]).then(function (r) {
      var err = r.find(function (x) { return x.error; });
      if (err) throw err.error;
      S.items = r[0].data || [];
      S.releases = r[1].data || [];
      S.settings = r[2].data || {};
      S.votes = r[3].data || [];
      S.todos = r[4].data || { todos: [], milestones: [] };
      S.concepts = r[5].data || [];
      S.conceptsMissing = r[5].missing;
      S.loadedAt = Date.now();
      if (first && !S.listening) {
        S.listening = true;
        window.addEventListener('hashchange', render);
        document.addEventListener('visibilitychange', function () {
          if (!document.hidden && Date.now() - S.loadedAt > 60000) load().then(render);
        });
      }
      render();
    }).catch(fail);
  }
  function save(q, okMsg) {
    return q.then(function (r) {
      if (r.error) throw r.error;
      if (okMsg) toast(okMsg);
      return load();
    }).catch(fail);
  }
  function updItem(id, patch, okMsg) { return save(sb.from('intern_work_items').update(patch).eq('id', id), okMsg); }

  /* ---------- Rahmen ---------- */
  var NAV = [['', 'Übersicht'], ['board', 'Board'], ['liste', 'Alle Work Items'], ['releases', 'Releases & Roadmap'], ['ideen', 'Ideen & Konzepte'], ['konzepte', 'Konzept-Dokumente']];
  function route() {
    var p = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
    return { page: p[0] || '', id: p[1], sub: p[2] };
  }
  function shell(active, body) {
    var me = S.me;
    var nav = NAV.map(function (n) {
      return '<a href="#/' + n[0] + '"' + (active === n[0] ? ' class="on" aria-current="page"' : '') + '>' + n[1] + '</a>';
    }).join('');
    app.innerHTML = '<div class="shell" style="--app:' + (S.app ? appColor(S.app) : '#3CE87A') + '"><nav class="nav" aria-label="Bereiche">' + logo() +
      '<div class="seg" role="group" aria-label="App">' + SWITCH.map(function (x) {
        return '<button type="button" data-app="' + x[0] + '" aria-pressed="' + (S.app === x[0]) + '" style="--a:' + (x[0] ? appColor(x[0]) : '#F2F5F8') + '">' + (x[0] ? '<i class="sq"></i>' : '') + x[1] + '</button>';
      }).join('') + '</div>' + nav +
      '<div class="sep"></div><a href="#/neu">+ ' + (isAdmin() ? 'Neues Work Item' : 'Neue Idee') + '</a>' +
      '<a href="#/konto"' + (active === 'konto' ? ' class="on"' : '') + '>Konto</a>' +
      '<div class="who">' + av(me.person) + '<div><b style="font-size:14px">' + h(PEOPLE[me.person]) + '</b><br><small class="lbl">' +
      (isAdmin() ? 'Bearbeiten' : 'Lesen, Ideen, Kommentare') + '</small></div></div></nav><main id="main">' + body + '</main></div>';
    document.querySelectorAll('[data-app]').forEach(function (b) {
      b.onclick = function () { setApp(b.getAttribute('data-app')); };
    });
    window.scrollTo(0, 0);
  }
  function render() {
    if (!S.me) return;
    var r = route();
    try {
      if (r.page === '') return dashboard();
      if (r.page === 'board') return board();
      if (r.page === 'liste') return list();
      if (r.page === 'item' && r.sub === 'bearbeiten') return editItem(byId(r.id));
      if (r.page === 'item') return itemView(byId(r.id));
      if (r.page === 'neu') return editItem(null);
      if (r.page === 'releases') return releases();
      if (r.page === 'ideen') return ideas();
      if (r.page === 'konzepte' && r.id) return conceptView(r.id);
      if (r.page === 'konzepte') return concepts();
      if (r.page === 'konto') return account();
      location.hash = '';
    } catch (e) { fail(e); }
  }

  /* ---------- Diagramme (SVG) ---------- */
  function stackBar(items, height) {
    var by = {}, total = 0;
    items.forEach(function (i) { by[i.status] = (by[i.status] || 0) + eff(i); total += eff(i); });
    if (!total) return '<div class="bar"></div>';
    return '<div class="stack" style="height:' + (height || 12) + 'px">' + FLOW.concat(['gemeldet', 'idee']).filter(function (s) { return by[s]; }).map(function (s) {
      return '<i style="flex:' + by[s] + ';background:' + COLOR[s] + '" data-tip="' + h(STATUS[s]) + ': ' + by[s] + ' Tage Aufwand"></i>';
    }).join('') + '</div>';
  }
  function legend(states) {
    return '<div class="filters" style="gap:14px;margin-top:10px">' + states.map(chip).join('') + '</div>';
  }
  function burnup(r) {
    var items = relItems(r);
    if (!items.length) return '<p class="lbl">Noch keine Work Items in diesem Release.</p>';
    var days = 30, W = 520, H = 180, pad = 28, end = new Date(); end.setHours(23, 59, 59, 0);
    var pts = [];
    for (var d = days - 1; d >= 0; d--) {
      var t = new Date(end - d * 864e5);
      var scope = 0, done = 0;
      items.forEach(function (i) {
        if (new Date(i.created_at) <= t) {
          scope++;
          var rf = i.reached && (i.reached.freigegeben || i.reached.live);
          if (rf && new Date(rf) <= t) done++;
        }
      });
      pts.push({ t: t, scope: scope, done: done });
    }
    var max = Math.max.apply(null, pts.map(function (p) { return p.scope; })) || 1;
    var x = function (k) { return pad + k * (W - pad - 8) / (days - 1); };
    var y = function (v) { return H - 22 - v * (H - 40) / max; };
    var line = function (key) { return pts.map(function (p, k) { return (k ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(p[key]).toFixed(1); }).join(''); };
    var hits = pts.map(function (p, k) {
      return '<rect x="' + (x(k) - 8) + '" y="0" width="16" height="' + H + '" fill="transparent" data-tip="' + fmtDate(p.t) + ': ' + p.done + ' von ' + p.scope + ' fertig"></rect>';
    }).join('');
    var last = pts[pts.length - 1];
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Burn-up: ' + last.done + ' von ' + last.scope + ' Work Items fertig">' +
      [0, 0.5, 1].map(function (f) { var v = Math.round(max * f); return '<line x1="' + pad + '" x2="' + (W - 8) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#1A2230"/><text x="' + (pad - 6) + '" y="' + (y(v) + 4) + '" fill="#9AA6B5" font-size="11" text-anchor="end">' + v + '</text>'; }).join('') +
      '<path d="' + line('scope') + '" fill="none" stroke="#9AA6B5" stroke-width="2" stroke-dasharray="4 4"/>' +
      '<path d="' + line('done') + '" fill="none" stroke="' + appColor(r.app) + '" stroke-width="2"/>' +
      '<text x="' + pad + '" y="' + (H - 4) + '" fill="#9AA6B5" font-size="11">' + fmtDate(pts[0].t) + '</text>' +
      '<text x="' + (W - 8) + '" y="' + (H - 4) + '" fill="#9AA6B5" font-size="11" text-anchor="end">heute</text>' +
      hits + '</svg>' +
      '<div class="filters" style="gap:14px;margin-top:6px"><span class="chip"><i class="dot" style="background:#9AA6B5"></i>Umfang ' + last.scope + '</span><span class="chip"><i class="dot" style="background:' + appColor(r.app) + '"></i>Fertig ' + last.done + '</span></div>';
  }
  function throughput() {
    var weeks = 8, W = 520, H = 170, pad = 24, now = new Date();
    var monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    var data = [];
    for (var k = weeks - 1; k >= 0; k--) {
      var from = new Date(monday - k * 7 * 864e5), to = new Date(from.getTime() + 7 * 864e5);
      var l = myItems().filter(function (i) {
        var rf = i.reached && (i.reached.freigegeben || i.reached.live);
        return i.kind !== 'epic' && i.kind !== 'idee' && rf && new Date(rf) >= from && new Date(rf) < to;
      });
      data.push({ from: from, n: l.length, by: perApp(l), l: l });
    }
    var max = Math.max.apply(null, data.map(function (d) { return d.n; })) || 1;
    var bw = (W - pad) / weeks;
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Fertig gewordene Work Items je Woche">' +
      data.map(function (d, k) {
        var bh = d.n ? Math.max(4, d.n * (H - 44) / max) : 0, x = pad + k * bw + 6, yy = H - 22 - bh;
        var kw = 'KW ' + isoWeek(d.from);
        var top = H - 22;
        return d.by.map(function (g, j) {
          var gh = bh * g[2] / d.n; top -= gh;
          return '<rect x="' + x + '" y="' + top + '" width="' + (bw - 12) + '" height="' + Math.max(gh - (j < d.by.length - 1 ? 2 : 0), 1) + '" rx="3" fill="' + appColor(g[0]) + '" data-tip="' + kw + ', ' + g[1] + ': ' + g[2] + ' fertig"></rect>';
        }).join('') + (bh ? '<text x="' + (x + (bw - 12) / 2) + '" y="' + (yy - 5) + '" fill="#C9D2DC" font-size="11" text-anchor="middle">' + d.n + '</text>' : '') +
          '<text x="' + (x + (bw - 12) / 2) + '" y="' + (H - 6) + '" fill="#9AA6B5" font-size="11" text-anchor="middle">' + kw + '</text>';
      }).join('') + '<line x1="' + pad + '" x2="' + W + '" y1="' + (H - 22) + '" y2="' + (H - 22) + '" stroke="#33445A"/></svg>' + appLegend([].concat.apply([], data.map(function (d) { return d.l; })));
  }
  function isoWeek(d) {
    var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7);
  }
  function hbars(rows) {
    var max = Math.max.apply(null, rows.map(function (r) { return r.l.length; })) || 1;
    return '<div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">' + rows.map(function (r) {
      var n = r.l.length;
      return '<div style="display:grid;grid-template-columns:110px 1fr 28px;gap:10px;align-items:center;font-size:14px"><span class="chip">' + dot(r.s) + h(STATUS[r.s]) + '</span>' +
        '<div class="bar" style="height:10px"><div class="stack" style="height:100%;width:' + (n / max * 100) + '%">' + perApp(r.l).map(function (g) {
          return '<i style="flex:' + g[2] + ';background:' + appColor(g[0]) + '" data-tip="' + h(STATUS[r.s]) + ', ' + g[1] + ': ' + g[2] + '"></i>';
        }).join('') + '</div></div><b style="text-align:right">' + n + '</b></div>';
    }).join('') + '</div>' + appLegend([].concat.apply([], rows.map(function (r) { return r.l; })));
  }

  /* ---------- Übersicht ---------- */
  // „Kurz gesagt“ für eine einzelne App entsteht aus Release und Work Items, damit es nicht veraltet.
  function kurzFor(app, cur) {
    var list = S.items.filter(function (i) { return i.app === app && i.kind !== 'epic' && i.kind !== 'idee'; })
      .sort(function (a, b) { return a.priority - b.priority || b.id - a.id; });
    var names = function (f) {
      var l = list.filter(f);
      return l.slice(0, 3).map(function (i) { return i.title; }).join(' · ') + (l.length > 3 ? ' und ' + (l.length - 3) + ' weitere' : '');
    };
    return {
      text: cur ? cur.summary : '',
      dran: names(function (i) { return i.status === 'in_arbeit'; }),
      next: names(function (i) { return i.status === 'bereit'; }),
      wait: names(function (i) { return i.blocked && !CLOSED[i.status]; })
    };
  }
  // To-dos haben kein App-Feld: Player-To-dos erkennt man am Titel.
  function todoFits(t) { return !S.app || /player/i.test(t.title) === (S.app === 'player'); }
  function appCard(a) {
    var r = currentRelease(a), it = r ? relItems(r) : [], g = grade(it);
    var n = function (f) { return S.items.filter(function (i) { return i.app === a && i.kind !== 'epic' && f(i); }).length; };
    return '<section class="card edge" style="--a:' + appColor(a) + '"><div class="hd"><h2>Teamspire - ' + APP[a] + '</h2><button class="btn link" data-app="' + a + '">Nur ' + APP[a] + ' zeigen</button></div>' +
      (r ? '<p class="lbl" style="margin-top:4px">' + h(r.id) + ' · ' + h(r.name) + '</p>' +
        '<div style="display:flex;align-items:center;gap:14px;margin:12px 0"><b style="font-size:24px">' + g + ' %</b><div style="flex:1">' + stackBar(it, 10) + '</div></div>' : '<p class="lbl">Noch kein Release.</p>') +
      '<p class="lbl">' + n(function (i) { return ['in_arbeit', 'dev', 'uat'].indexOf(i.status) >= 0; }) + ' in Arbeit oder Test · ' +
      n(function (i) { return i.kind === 'bug' && !CLOSED[i.status]; }) + ' offene Bugs · ' + n(function (i) { return i.kind === 'idee' && i.status === 'idee'; }) + ' neue Ideen</p></section>';
  }
  function dashboard() {
    var items = myItems(), releases = myReleases();
    var cur = currentRelease(S.app);
    var k = S.app ? kurzFor(S.app, cur) : S.settings.kurz || {};
    var ci = cur ? relItems(cur) : [];
    var g = grade(ci);
    var work = items.filter(function (i) { return i.kind !== 'epic' && (i.status === 'in_arbeit' || i.status === 'dev' || i.status === 'uat'); });
    var openBugs = items.filter(function (i) { return i.kind === 'bug' && !CLOSED[i.status]; });
    var weekAgo = Date.now() - 7 * 864e5;
    var bugsLastWeek = items.filter(function (i) {
      return i.kind === 'bug' && new Date(i.created_at) <= weekAgo && !(i.done_at && new Date(i.done_at) <= weekAgo) && i.status !== 'verworfen';
    }).length;
    var sub = function (l, txt) { return S.app || !l.length ? txt : '<span class="split">' + split(l) + '</span>'; };
    var ideasOpen = items.filter(function (i) { return i.kind === 'idee' && i.status === 'idee'; });
    var month = new Date().toISOString().slice(0, 7);
    var builds = (S.settings.builds || {})[month];
    var dist = FLOW.map(function (s) {
      return { s: s, l: items.filter(function (i) { return i.status === s && i.kind !== 'epic' && i.kind !== 'idee' && !(s === 'live' && i.done_at && new Date(i.done_at) < Date.now() - 30 * 864e5); }) };
    });
    var mine = (S.todos.todos || []).filter(function (t) { return (t.owner === S.me.person || t.owner === 'beide') && todoFits(t); }).slice(0, 6);
    var miles = (S.todos.milestones || []).slice(0, 4);
    var rels = releases.filter(function (r) { return r.status !== 'live'; });
    var prod = releases.filter(function (r) { return r.status === 'live' && r.app === (S.app || 'coach'); }).sort(function (a, b) { return b.sort - a.sort; })[0];
    var envRow = function (name, list, note) {
      return '<tr><td><b>' + name + '</b></td><td>' + (list || '–') + '</td><td class="lbl">' + note + '</td></tr>';
    };
    var relNames = function (st) { return releases.filter(function (r) { return r.status === st; }).map(function (r) { return h(r.id); }).join(', '); };

    shell('', '<div class="top"><div><p class="lbl">' + new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</p><h1>Übersicht' + (S.app ? ' ' + APP[S.app] : '') + '</h1></div>' +
      '<button class="btn sm" id="b-reload">Aktualisieren</button></div>' +

      '<section class="card hi"><div class="hd"><p class="lbl">Kurz gesagt</p>' + (isAdmin() && !S.app ? '<button class="btn link" id="b-kurz">Bearbeiten</button>' : '') + '</div>' +
      '<p style="font-size:19px;line-height:1.45;margin:8px 0 14px">' + h(k.text || 'Noch kein Text hinterlegt.') + '</p>' +
      '<div class="grid g3" style="gap:12px">' +
      [['Jetzt dran', k.dran], ['Als Nächstes', k.next], ['Wartet auf', k.wait]].map(function (x) {
        return '<div><p class="lbl">' + x[0] + '</p><p style="margin:4px 0 0">' + h(x[1] || '–') + '</p></div>';
      }).join('') + '</div></section>' +

      (S.app ? '' : '<section class="row" aria-label="Apps">' + ['coach', 'player'].map(appCard).join('') + '</section>') +

      '<section class="grid g-kpi">' +
      kpi('In Arbeit', work.length, sub(work, 'davon in UAT: ' + work.filter(function (i) { return i.status === 'uat'; }).length), '#/board') +
      kpi('Release ' + (cur ? h(cur.id) : '–'), g + ' %', cur ? h(cur.target_label || REL_STATUS[cur.status]) : '', '#/releases') +
      kpi('Offene Bugs', openBugs.length, sub(openBugs, (openBugs.length - bugsLastWeek >= 0 ? '+' : '') + (openBugs.length - bugsLastWeek) + ' zur Vorwoche'), '#/liste?art=bug') +
      kpi('Neue Ideen', ideasOpen.length, sub(ideasOpen, 'warten auf Bewertung'), '#/ideen') +
      kpi('Builds ' + new Date().toLocaleDateString('de-DE', { month: 'long' }), builds == null ? '–' : builds, 'iOS-Builds im Monat', null) +
      '</section>' +

      '<div class="row">' +
      '<section class="card wide"><div class="hd"><h2>' + (cur && !S.app ? appTag(cur.app) + ' ' : '') + 'Release ' + (cur ? h(cur.id) + ' · ' + h(cur.name) : '') + '</h2><a href="#/releases">Alle Releases</a></div>' +
      (cur ? '<p class="lbl" style="margin-top:4px">' + h(cur.summary || '') + '</p>' +
        '<div style="display:flex;align-items:flex-end;gap:16px;margin:16px 0 12px"><span class="huge">' + g + '<span style="font-size:28px"> %</span></span><span class="lbl" style="padding-bottom:8px">Entwicklungsgrad · ' + ci.length + ' Work Items · ' +
        h(cur.target_label || '') + '</span></div>' + stackBar(ci, 14) + legend(FLOW.filter(function (s) { return ci.some(function (i) { return i.status === s; }); })) +
        checklistSummary(cur) : '<p class="lbl">Kein offenes Release.</p>') + '</section>' +
      '<section class="card"><h2>Wo stehen die Work Items?</h2><p class="lbl">ohne Epics und Ideen, Live der letzten 30 Tage</p>' + hbars(dist) + '</section>' +
      '</div>' +

      '<div class="row">' +
      '<section class="card"><h2>' + (cur && !S.app ? appTag(cur.app) + ' ' : '') + 'Burn-up ' + (cur ? h(cur.id) : '') + '</h2><p class="lbl">letzte 30 Tage: Umfang und fertig (freigegeben oder live)</p>' + (cur ? burnup(cur) : '') + '</section>' +
      '<section class="card"><h2>Fertig je Woche</h2><p class="lbl">Work Items, die freigegeben oder live gingen</p>' + throughput() + '</section>' +
      '</div>' +

      '<div class="row">' +
      '<section class="card wide"><div class="hd"><h2>Gerade in Arbeit</h2><a href="#/board">Zum Board</a></div>' + itemTable(work.sort(function (a, b) { return FLOW.indexOf(b.status) - FLOW.indexOf(a.status); }).slice(0, 8), true) + '</section>' +
      '<section class="card"><h2>Wartet auf dich</h2><p class="lbl">offene To-dos von ' + h(PEOPLE[S.me.person]) + ' aus der gemeinsamen Liste</p><div class="list" style="margin-top:8px">' +
      (mine.length ? mine.map(function (t) {
        var late = t.due_on && t.due_on < new Date().toISOString().slice(0, 10);
        return '<div style="display:flex;gap:10px;justify-content:space-between"><span><span class="lbl">#' + h(t.nr) + '</span> ' + h(t.title) + '</span><span class="' + (late ? 'err' : 'lbl') + '" style="white-space:nowrap">' + fmtDate(t.due_on) + '</span></div>';
      }).join('') : '<p class="lbl">Nichts offen.</p>') + '</div>' +
      (miles.length ? '<h3>Nächste Termine</h3><div class="list">' + miles.map(function (m) { return '<div style="display:flex;justify-content:space-between;gap:10px"><span>' + h(m.title) + '</span><span class="lbl">' + fmtDate(m.day) + '</span></div>'; }).join('') + '</div>' : '') +
      '</section></div>' +

      '<div class="row">' +
      '<section class="card"><h2>Umgebungen</h2><p class="lbl">welcher Stand wo liegt</p><div class="scroll"><table class="t" style="margin-top:8px"><tbody>' +
      envRow('PROD', prod ? h(prod.id) : '', 'App Store, echte Nutzer') +
      envRow('Freigegeben', relNames('freigegeben'), 'wartet auf Veröffentlichung') +
      envRow('UAT', relNames('uat'), 'Test mit Key-Testern') +
      envRow('DEV', relNames('in_entwicklung'), 'in Entwicklung') + '</tbody></table></div></section>' +
      '<section class="card wide"><div class="hd"><h2>Roadmap</h2><a href="#/releases">Details</a></div><div class="list" style="margin-top:8px">' +
      rels.map(function (r) {
        var it = relItems(r), gr = grade(it);
        return '<div style="display:grid;grid-template-columns:minmax(0,1fr) 120px 44px;gap:12px;align-items:center"><span>' + (S.app ? '' : appTag(r.app) + ' ') + '<b>' + h(r.id) + '</b> <span class="lbl">' + h(r.name) + '</span><br><small class="lbl">' + h(r.target_label || '') + ' · ' + h(REL_STATUS[r.status]) + '</small></span>' +
          '<div class="bar"><i style="width:' + gr + '%;background:' + appColor(r.app) + '"></i></div><b style="text-align:right">' + gr + ' %</b></div>';
      }).join('') + '</div></section></div>' +
      '<p class="lbl">Stand ' + fmtDateTime(S.loadedAt) + ' · Entwicklungsgrad = Aufwand × Statusgewicht (Konzept 0 %, Bereit 10 %, In Arbeit 40 %, DEV 70 %, UAT 85 %, Freigegeben 95 %, Live 100 %)</p>');

    document.getElementById('b-reload').onclick = function () { load().then(function () { toast('Aktualisiert'); }); };
    var bk = document.getElementById('b-kurz');
    if (bk) bk.onclick = editKurz;
  }
  function kpi(label, value, sub, href) {
    var inner = '<p class="lbl">' + label + '</p><div class="big">' + value + '</div><div class="lbl" style="margin-top:4px">' + sub + '</div>';
    return href ? '<a class="card" href="' + href + '" style="color:inherit">' + inner + '</a>' : '<div class="card">' + inner + '</div>';
  }
  function checklistSummary(r) {
    var c = r.checklist || [];
    if (!c.length) return '';
    var done = c.filter(function (x) { return x.done; }).length;
    var next = c.find(function (x) { return !x.done; });
    return '<div style="margin-top:16px;padding-top:14px;border-top:1px solid #1A2230"><p class="lbl">Checkliste Releasetag: ' + done + ' von ' + c.length + ' erledigt</p>' +
      (next ? '<p style="margin:4px 0 0">Nächster Schritt: <b>' + h(next.t) + '</b> <span class="lbl">(' + h(next.how || '') + ')</span></p>' : '') + '</div>';
  }
  function editKurz() {
    var k = S.settings.kurz || {};
    var d = document.createElement('dialog');
    d.innerHTML = '<form method="dialog" style="display:flex;flex-direction:column;gap:14px"><h2>Kurz gesagt</h2>' +
      '<label class="field"><span>Text für Volker (zwei, drei Sätze)</span><textarea name="text" rows="3">' + h(k.text) + '</textarea></label>' +
      '<label class="field"><span>Jetzt dran</span><input name="dran" value="' + h(k.dran) + '"></label>' +
      '<label class="field"><span>Als Nächstes</span><input name="next" value="' + h(k.next) + '"></label>' +
      '<label class="field"><span>Wartet auf</span><input name="wait" value="' + h(k.wait) + '"></label>' +
      '<div class="filters" style="justify-content:flex-end"><button class="btn" value="cancel">Abbrechen</button><button class="btn pri" value="ok">Speichern</button></div></form>';
    document.body.appendChild(d);
    d.showModal();
    d.addEventListener('close', function () {
      if (d.returnValue === 'ok') {
        var f = d.querySelector('form');
        save(sb.from('intern_settings').update({ kurz: { text: f.text.value.trim(), dran: f.dran.value.trim(), next: f.next.value.trim(), wait: f.wait.value.trim() }, updated_at: new Date().toISOString(), updated_by: S.me.person }).eq('id', 1), 'Gespeichert');
      }
      d.remove();
    });
  }

  /* ---------- Tabellen und Filter ---------- */
  function itemTable(items, compact) {
    if (!items.length) return '<p class="lbl">Keine Work Items.</p>';
    return '<div class="scroll"><table class="t" style="margin-top:8px"><thead><tr><th>ID</th>' + (S.app ? '' : '<th>App</th>') + '<th>Titel</th><th>Status</th>' +
      (compact ? '' : '<th>Art</th>') + '<th>Release</th><th>Wer</th>' + (compact ? '' : '<th>Geändert</th>') + '</tr></thead><tbody>' +
      items.map(function (i) {
        return '<tr><td class="lbl nw">' + ts(i.id) + '</td>' + (S.app ? '' : '<td>' + appTag(i.app) + '</td>') + '<td><a href="#/item/' + i.id + '">' + h(i.title) + '</a>' + (i.blocked ? ' <span class="tag bug">blockiert</span>' : '') + (conceptsOf(i.id).length ? ' <span class="tag" title="Konzept im Intranet">Konzept</span>' : '') + '</td><td>' + chip(i.status) + '</td>' +
          (compact ? '' : '<td>' + kindTag(i.kind) + '</td>') +
          '<td class="lbl nw">' + h(i.release_id || '–') + '</td><td>' + av(i.assignee, true) + '</td>' + (compact ? '' : '<td class="lbl">' + ago(i.updated_at) + '</td>') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  function qs() {
    var q = {};
    (location.hash.split('?')[1] || '').split('&').forEach(function (p) { if (p) { var kv = p.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); } });
    return q;
  }
  function filterBar(key, withStatus) {
    var f = S.filters[key] || (S.filters[key] = {});
    var q = qs();
    if (q.art) { f.kind = q.art; }
    var sel = function (name, label, opts) {
      return '<select data-f="' + name + '" aria-label="' + label + '"><option value="">' + label + ': alle</option>' +
        Object.keys(opts).map(function (k) { return '<option value="' + h(k) + '"' + (f[name] === k ? ' selected' : '') + '>' + h(opts[k]) + '</option>'; }).join('') + '</select>';
    };
    var relOpts = {}; myReleases().forEach(function (r) { relOpts[r.id] = r.id; }); relOpts['-'] = 'ohne Release';
    return '<div class="filters" data-key="' + key + '"><input data-f="q" placeholder="Suchen (Titel oder TS-Nummer)" value="' + h(f.q || '') + '" style="width:260px;height:36px;font-size:14px;border-radius:18px">' +
      sel('kind', 'Art', KIND) + (S.app ? '' : sel('app', 'App', APP)) + sel('release', 'Release', relOpts) + sel('assignee', 'Wer', PEOPLE) +
      (withStatus ? sel('status', 'Status', STATUS) : '') + '</div>';
  }
  function applyFilter(key, items) {
    var f = S.filters[key] || {};
    var q = (f.q || '').toLowerCase().replace(/^ts-/, '');
    return items.filter(function (i) {
      if (f.kind && i.kind !== f.kind) return false;
      if (f.app && i.app !== f.app) return false;
      if (f.release && (f.release === '-' ? i.release_id : i.release_id !== f.release)) return false;
      if (f.assignee && i.assignee !== f.assignee) return false;
      if (f.status && i.status !== f.status) return false;
      if (q && String(i.id) !== q && (i.title + ' ' + (i.summary || '') + ' ' + (i.area || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function bindFilters(redraw) {
    document.querySelectorAll('.filters[data-key] [data-f]').forEach(function (el) {
      var key = el.closest('.filters').getAttribute('data-key');
      el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', function () {
        S.filters[key][el.getAttribute('data-f')] = el.value;
        if (location.hash.indexOf('?') >= 0) history.replaceState(null, '', location.hash.split('?')[0]);
        redraw();
      });
    });
  }

  /* ---------- Board ---------- */
  function board() {
    shell('board', '<div class="top"><div><p class="lbl">Ziehen ändert den Status' + (isAdmin() ? '' : ' (nur Jens)') + '</p><h1>Board</h1></div>' +
      '<a class="btn sm" href="#/neu">+ ' + (isAdmin() ? 'Work Item' : 'Idee') + '</a></div>' + filterBar('board') + '<div class="scroll" id="board-wrap"></div>');
    var draw = function () {
      var items = applyFilter('board', myItems().filter(function (i) {
        return i.kind !== 'epic' && i.kind !== 'idee' && (i.status !== 'live' || !i.done_at || new Date(i.done_at) > Date.now() - 21 * 864e5);
      }));
      document.getElementById('board-wrap').innerHTML = '<div class="board">' + FLOW.map(function (s) {
        var col = items.filter(function (i) { return i.status === s || (s === 'bereit' && i.status === 'gemeldet'); });
        return '<section class="col" data-status="' + s + '" aria-label="' + STATUS[s] + '"><div class="hd"><span class="chip" style="font-weight:600;color:var(--ink)">' + dot(s) + STATUS[s] + '</span><span class="lbl">' + col.length + '</span></div>' +
          col.map(function (i) {
            return '<a class="kc" style="--a:' + appColor(i.app) + '" href="#/item/' + i.id + '" draggable="' + (isAdmin() ? 'true' : 'false') + '" data-id="' + i.id + '"><div class="m">' + (S.app ? '' : appTag(i.app)) + '<span>' + ts(i.id) + '</span></div><p>' + h(i.title) + '</p>' +
              '<div class="m"><span><span' + (i.kind === 'bug' ? ' class="bug"' : '') + '>' + h(KIND[i.kind]) + '</span> · ' + h(i.release_id || 'ohne Release') + (i.blocked ? ' · <span class="bug">blockiert</span>' : '') + '</span>' + av(i.assignee, true) + '</div></a>';
          }).join('') + '</section>';
      }).join('') + '</div>';
      if (isAdmin()) dnd();
    };
    draw();
    bindFilters(draw);
  }
  function dnd() {
    var dragId = null;
    document.querySelectorAll('.kc[draggable=true]').forEach(function (c) {
      c.addEventListener('dragstart', function (e) { dragId = c.getAttribute('data-id'); e.dataTransfer.setData('text/plain', dragId); });
    });
    document.querySelectorAll('.col').forEach(function (col) {
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('drop'); });
      col.addEventListener('dragleave', function () { col.classList.remove('drop'); });
      col.addEventListener('drop', function (e) {
        e.preventDefault(); col.classList.remove('drop');
        var id = e.dataTransfer.getData('text/plain') || dragId, st = col.getAttribute('data-status'), it = byId(id);
        if (it && it.status !== st) updItem(it.id, { status: st }, ts(it.id) + ' → ' + STATUS[st]);
      });
    });
  }

  /* ---------- Liste ---------- */
  function list() {
    shell('liste', '<div class="top"><div><h1>Alle Work Items</h1></div><a class="btn sm" href="#/neu">+ ' + (isAdmin() ? 'Work Item' : 'Idee') + '</a></div>' +
      filterBar('liste', true) + '<section class="card" id="list-wrap"></section>');
    var draw = function () {
      var items = applyFilter('liste', myItems()).sort(function (a, b) { return new Date(b.updated_at) - new Date(a.updated_at); });
      document.getElementById('list-wrap').innerHTML = '<p class="lbl">' + items.length + ' Work Items</p>' + itemTable(items, false);
    };
    draw();
    bindFilters(draw);
  }

  /* ---------- Work Item ---------- */
  function itemView(i) {
    if (!i) { shell('liste', '<h1>Nicht gefunden</h1><p class="lbl">Dieses Work Item gibt es nicht.</p>'); return; }
    var stepIdx = STEPS.indexOf(i.status);
    var parent = i.parent_id && byId(i.parent_id);
    var children = S.items.filter(function (c) { return c.parent_id === i.id; });
    var crit = i.criteria || [];
    var env = i.env || {};
    var parts = i.release_parts || {};
    var links = i.links || [];
    var todoMap = {}; (S.todos.todos || []).forEach(function (t) { todoMap[t.nr] = t; });
    var r = i.release_id && rel(i.release_id);
    var kv = function (k, v) { return v ? '<dt>' + k + '</dt><dd>' + v + '</dd>' : ''; };

    shell('liste', '<div><a href="#/board" class="lbl">← Board</a></div>' +
      '<div class="top"><div><p class="lbl">' + appTag(i.app) + ' ' + ts(i.id) + ' · ' + h(KIND[i.kind]) + (parent ? ' · Epic <a href="#/item/' + parent.id + '">' + h(parent.title) + '</a>' : '') + '</p><h1>' + h(i.title) + '</h1></div>' +
      (isAdmin() ? '<select id="s-status" aria-label="Status" style="width:auto;height:40px">' + Object.keys(STATUS).map(function (s) { return '<option value="' + s + '"' + (s === i.status ? ' selected' : '') + '>' + STATUS[s] + '</option>'; }).join('') + '</select>' +
        '<a class="btn sm" href="#/item/' + i.id + '/bearbeiten">Bearbeiten</a>' : chip(i.status)) + '</div>' +
      (i.blocked ? '<div class="card" style="border-color:#5A2A2A;background:#1E1416"><b class="bug">Blockiert:</b> ' + h(i.blocked) + '</div>' : '') +
      (stepIdx >= 0 ? '<ol class="steps" aria-label="Fortschritt">' + STEPS.map(function (s, k) {
        return '<li><i style="background:' + (k <= stepIdx ? COLOR[i.status] : '#1A2230') + '"></i><span class="' + (k === stepIdx ? '' : 'lbl') + '"' + (k === stepIdx ? ' aria-current="step" style="font-weight:600"' : '') + '>' + STATUS[s] + '</span></li>';
      }).join('') + '</ol>' : '') +
      '<div class="row">' +
      '<div style="flex:2 1 520px;display:flex;flex-direction:column;gap:16px">' +
      (i.summary ? '<section class="card"><p class="lbl">In einem Satz</p><p style="font-size:17px;margin:6px 0 0">' + h(i.summary) + '</p></section>' : '') +
      (i.description ? '<section class="card"><h2>Beschreibung</h2><p style="white-space:pre-wrap;margin:8px 0 0">' + h(i.description) + '</p></section>' : '') +
      conceptCards(i) +
      (crit.length ? '<section class="card"><h2>Akzeptanzkriterien</h2><p class="lbl">' + crit.filter(function (c) { return c.done; }).length + ' von ' + crit.length + ' erfüllt</p><div style="margin-top:8px;display:flex;flex-direction:column;gap:6px">' +
        crit.map(function (c, k) { return '<label class="check"><input type="checkbox" data-crit="' + k + '"' + (c.done ? ' checked' : '') + (isAdmin() ? '' : ' disabled') + '><span>' + h(c.t) + '</span></label>'; }).join('') + '</div></section>' : '') +
      (children.length ? '<section class="card"><div class="hd"><h2>Work Items in diesem Epic</h2><span class="lbl">' + grade(children.filter(counted)) + ' % fertig</span></div>' + stackBar(children.filter(counted), 10) + itemTable(children, true) + '</section>' : '') +
      (Object.keys(env).length ? '<section class="card"><h2>Umgebungen</h2><div class="scroll"><table class="t"><thead><tr><th></th><th>Code</th><th>SQL</th></tr></thead><tbody>' +
        ['dev', 'uat', 'prod'].filter(function (e) { return env[e]; }).map(function (e) { return '<tr><td><b>' + e.toUpperCase() + '</b></td><td>' + h(env[e].code || '–') + '</td><td>' + h(env[e].sql || '–') + '</td></tr>'; }).join('') + '</tbody></table></div></section>' : '') +
      (i.kind === 'idee' ? voteBox(i) : '') +
      '<section class="card"><h2>Kommentare</h2><div id="comments" class="list" style="margin-top:8px"><p class="lbl">Lädt …</p></div>' +
      '<form id="f-comment" style="display:flex;flex-direction:column;gap:10px;margin-top:12px"><textarea name="body" rows="3" maxlength="4000" placeholder="Kommentar schreiben …" aria-label="Kommentar" required></textarea><div><button class="btn sm pri">Kommentieren</button></div></form></section>' +
      '</div>' +
      '<div style="flex:1 1 300px;display:flex;flex-direction:column;gap:16px">' +
      '<section class="card"><h2>Details</h2><dl class="kv" style="margin-top:12px">' +
      kv('Status', chip(i.status) + ' <span class="lbl">seit ' + fmtDate(i.status_changed_at) + '</span>') +
      kv('Release', r ? '<a href="#/releases">' + h(r.id) + '</a> <span class="lbl">' + h(r.target_label || '') + '</span>' : '–') +
      kv('Version', h(i.version)) + kv('App', appTag(i.app)) + kv('Bereich', h(i.area)) +
      kv('Zuständig', i.assignee ? '<span class="chip" style="font-size:14px;color:var(--ink)">' + av(i.assignee, true) + h(PEOPLE[i.assignee]) + '</span>' : '–') +
      kv('Priorität', h(PRIO[i.priority])) +
      kv('Aufwand', i.effort_plan ? h(i.effort_plan) + ' Tage geplant' + (i.effort_actual ? ', ' + h(i.effort_actual) + ' Tage tatsächlich' : '') : '') +
      kv('Ziel', h(i.target_label)) + kv('Abo', h(i.abo)) + kv('Quelle', h(i.source)) +
      kv('Angelegt', fmtDate(i.created_at) + ' von ' + h(PEOPLE[i.created_by] || i.created_by || '–')) +
      '</dl></section>' +
      (Object.keys(parts).length ? '<section class="card"><h2>Für das Release</h2><div class="list" style="margin-top:8px">' + Object.keys(parts).map(function (p) {
        return '<div style="display:flex;justify-content:space-between;gap:10px"><span>' + h(PARTS[p] || p) + '</span><span class="' + (/fertig|ok|erledigt|ja/i.test(parts[p]) ? 'ok' : 'lbl') + '">' + h(parts[p]) + '</span></div>';
      }).join('') + '</div></section>' : '') +
      ((links.length || (i.todo_nrs || []).length) ? '<section class="card"><h2>Verknüpft</h2><div class="list" style="margin-top:8px">' +
        links.map(function (l) { return '<div><a href="' + h(safeUrl(l.url)) + '" target="_blank" rel="noopener noreferrer">' + h(l.label || l.url) + ' ↗</a></div>'; }).join('') +
        (i.todo_nrs || []).map(function (n) { var t = todoMap[n]; return '<div><span class="lbl">To-do #' + h(n) + '</span> ' + (t ? h(t.title) + ' <span class="lbl">· ' + h(PEOPLE[t.owner] || t.owner) + ' · ' + fmtDate(t.due_on) + '</span>' : '<span class="ok">erledigt</span>') + '</div>'; }).join('') +
        '</div></section>' : '') +
      '<section class="card"><h2>Verlauf</h2><div id="history" class="list" style="margin-top:8px;font-size:14px"><p class="lbl">Lädt …</p></div></section>' +
      '</div></div>');

    var ss = document.getElementById('s-status');
    if (ss) ss.onchange = function () { updItem(i.id, { status: ss.value }, 'Status: ' + STATUS[ss.value]); };
    document.querySelectorAll('[data-crit]').forEach(function (cb) {
      cb.onchange = function () {
        var c = (i.criteria || []).map(function (x) { return { t: x.t, done: x.done }; });
        c[Number(cb.getAttribute('data-crit'))].done = cb.checked;
        updItem(i.id, { criteria: c });
      };
    });
    bindVotes(i);
    loadConceptPreviews(i);
    document.getElementById('f-comment').onsubmit = function (e) {
      e.preventDefault();
      var body = e.target.body.value.trim();
      if (!body) return;
      sb.from('intern_comments').insert({ item_id: i.id, person: S.me.person, body: body }).then(function (r) {
        if (r.error) return fail(r.error);
        e.target.body.value = '';
        loadThread(i.id);
      });
    };
    loadThread(i.id);
  }
  function loadThread(id) {
    Promise.all([
      sb.from('intern_comments').select('*').eq('item_id', id).order('created_at'),
      sb.from('intern_history').select('*').eq('item_id', id).order('created_at', { ascending: false }).limit(30)
    ]).then(function (r) {
      var c = document.getElementById('comments'), hi = document.getElementById('history');
      if (!c || !hi) return;
      var com = r[0].data || [];
      c.innerHTML = com.length ? com.map(function (x) {
        return '<div style="display:flex;gap:10px">' + av(x.person, true) + '<div style="flex:1"><b style="font-size:14px">' + h(PEOPLE[x.person] || x.person) + '</b> <span class="lbl">' + fmtDateTime(x.created_at) + '</span>' +
          ((isAdmin() || x.person === S.me.person) ? ' <button class="btn link" data-del="' + x.id + '" style="font-size:13px">löschen</button>' : '') +
          '<p style="margin:4px 0 0;white-space:pre-wrap">' + h(x.body) + '</p></div></div>';
      }).join('') : '<p class="lbl">Noch keine Kommentare.</p>';
      c.querySelectorAll('[data-del]').forEach(function (b) {
        b.onclick = function () { sb.from('intern_comments').delete().eq('id', b.getAttribute('data-del')).then(function (r) { if (r.error) fail(r.error); loadThread(id); }); };
      });
      var his = r[1].data || [];
      hi.innerHTML = his.length ? his.map(function (x) {
        return '<div><span class="lbl">' + fmtDateTime(x.created_at) + ' · ' + h(PEOPLE[x.person] || (x.person === 'github' ? 'GitHub' : x.person) || '') + '</span><br>' + h(x.what) + '</div>';
      }).join('') : '<p class="lbl">Kein Verlauf.</p>';
    });
  }

  /* ---------- Bearbeiten / Neu ---------- */
  function editItem(i) {
    var admin = isAdmin();
    if (i && !admin) { location.hash = '#/item/' + i.id; return; }
    var v = i || { kind: admin ? 'feature' : 'idee', status: admin ? 'konzept' : 'idee', priority: 2, app: S.app || 'coach', criteria: [], links: [], todo_nrs: [] };
    var opt = function (map, cur) { return Object.keys(map).map(function (k) { return '<option value="' + h(k) + '"' + (String(cur) === k ? ' selected' : '') + '>' + h(map[k]) + '</option>'; }).join(''); };
    var relOpts = { '': '– ohne –' }; S.releases.forEach(function (r) { relOpts[r.id] = r.id + ' · ' + r.name; });
    var epics = { '': '– kein Epic –' }; S.items.filter(function (x) { return x.kind === 'epic'; }).forEach(function (x) { epics[x.id] = ts(x.id) + ' ' + x.title; });
    var fld = function (label, html, wide) { return '<label class="field"' + (wide ? ' style="grid-column:1/-1"' : '') + '><span>' + label + '</span>' + html + '</label>'; };
    var inp = function (n, val, extra) { return '<input name="' + n + '" value="' + h(val == null ? '' : val) + '"' + (extra || '') + '>'; };

    shell(i ? 'liste' : '', '<div><a href="' + (i ? '#/item/' + i.id : '#/') + '" class="lbl">← zurück</a></div><h1>' + (i ? ts(i.id) + ' bearbeiten' : admin ? 'Neues Work Item' : 'Neue Idee') + '</h1>' +
      (!admin ? '<p class="lbl">Deine Idee landet unter „Ideen & Konzepte“. Jens und Claude bewerten sie und machen bei Bedarf ein Konzept daraus.</p>' : '') +
      '<form id="f-item" class="card" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px">' +
      fld('Titel', inp('title', v.title, ' required maxlength="140"'), true) +
      fld('In einem Satz', inp('summary', v.summary, ' maxlength="240"'), true) +
      fld('Beschreibung', '<textarea name="description" rows="6">' + h(v.description) + '</textarea>', true) +
      fld('App', '<select name="app">' + opt(APP, v.app) + '</select>') +
      (admin ? fld('Art', '<select name="kind">' + opt(KIND, v.kind) + '</select>') + fld('Status', '<select name="status">' + opt(STATUS, v.status) + '</select>') +
        fld('Bereich', inp('area', v.area, ' placeholder="Platz, Kabine, Team, KI …"')) +
        fld('Release', '<select name="release_id">' + opt(relOpts, v.release_id || '') + '</select>') + fld('Version (vierstellig)', inp('version', v.version, ' placeholder="3.2.1.0"')) +
        fld('Epic', '<select name="parent_id">' + opt(epics, v.parent_id || '') + '</select>') + fld('Zuständig', '<select name="assignee"><option value="">–</option>' + opt(PEOPLE, v.assignee || '') + '</select>') +
        fld('Priorität', '<select name="priority">' + opt(PRIO, v.priority) + '</select>') + fld('Aufwand geplant (Tage)', inp('effort_plan', v.effort_plan, ' type="number" step="0.5" min="0"')) +
        fld('Aufwand tatsächlich (Tage)', inp('effort_actual', v.effort_actual, ' type="number" step="0.5" min="0"')) + fld('Ziel (Text)', inp('target_label', v.target_label, ' placeholder="Februar/März 2027"')) +
        fld('Abo', inp('abo', v.abo, ' placeholder="Trainer, Cheftrainer …"')) + fld('Blockiert durch', inp('blocked', v.blocked, ' placeholder="leer = nicht blockiert"')) +
        fld('Verknüpfte To-dos (Nummern)', inp('todo_nrs', (v.todo_nrs || []).join(', '), ' placeholder="173, 217"')) +
        fld('Akzeptanzkriterien (eine pro Zeile, „[x] “ = erfüllt)', '<textarea name="criteria" rows="5">' + h((v.criteria || []).map(function (c) { return (c.done ? '[x] ' : '') + c.t; }).join('\n')) + '</textarea>', true) +
        fld('Links (eine pro Zeile: Name | https://…)', '<textarea name="links" rows="3">' + h((v.links || []).map(function (l) { return (l.label || '') + ' | ' + l.url; }).join('\n')) + '</textarea>', true)
        : '') +
      fld('Woher kommt die Idee?', inp('source', v.source, ' placeholder="Tester, Support-Anfrage, eigene Idee …"'), true) +
      '<p class="err" id="item-err" hidden style="grid-column:1/-1"></p>' +
      '<div class="filters" style="grid-column:1/-1;justify-content:flex-end"><a class="btn" href="' + (i ? '#/item/' + i.id : '#/') + '">Abbrechen</a><button class="btn pri">Speichern</button></div></form>');

    document.getElementById('f-item').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, num = function (x) { return x === '' ? null : Number(x); };
      var row = { title: f.title.value.trim(), summary: f.summary.value.trim() || null, description: f.description.value.trim() || null, source: f.source.value.trim() || null, app: f.app.value };
      if (admin) {
        Object.assign(row, {
          kind: f.kind.value, status: f.status.value, area: f.area.value.trim() || null, release_id: f.release_id.value || null,
          version: f.version.value.trim() || null, parent_id: num(f.parent_id.value), assignee: f.assignee.value || null, priority: Number(f.priority.value),
          effort_plan: num(f.effort_plan.value), effort_actual: num(f.effort_actual.value), target_label: f.target_label.value.trim() || null,
          abo: f.abo.value.trim() || null, blocked: f.blocked.value.trim() || null,
          todo_nrs: f.todo_nrs.value.split(/[ ,;#]+/).filter(Boolean).map(Number).filter(function (n) { return n > 0; }),
          criteria: f.criteria.value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { var d = /^\[x\]\s*/i.test(l); return { t: l.replace(/^\[[x ]?\]\s*/i, ''), done: d }; }),
          links: f.links.value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
            var p = l.split('|'); var url = (p[1] || p[0]).trim(); return { label: p[1] ? p[0].trim() : url, url: url };
          }).filter(function (l) { return /^https:\/\//.test(l.url); })
        });
      } else {
        row.kind = 'idee'; row.status = 'idee'; row.assignee = null;
      }
      var q = i ? sb.from('intern_work_items').update(row).eq('id', i.id).select('id').single()
                : sb.from('intern_work_items').insert(row).select('id').single();
      f.querySelector('button.pri').disabled = true;
      q.then(function (r) {
        if (r.error) { var el = document.getElementById('item-err'); el.hidden = false; el.textContent = r.error.message; f.querySelector('button.pri').disabled = false; return; }
        toast(i ? 'Gespeichert' : ts(r.data.id) + ' angelegt');
        load().then(function () { location.hash = '#/item/' + r.data.id; });
      });
    };
  }

  /* ---------- Releases & Roadmap ---------- */
  function releases() {
    var year = 2027;
    var roadmapRows = [
      ['Releases', myReleases().filter(function (r) { return r.status !== 'live'; }).map(function (r) { return { label: r.id, m: monthOf(r.target_label || r.target_on), href: '#/releases', app: r.app, plan: r.status === 'geplant' }; })],
      ['Epics', myItems().filter(function (i) { return i.kind === 'epic' && i.status !== 'live' && i.status !== 'verworfen'; }).map(function (i) { return { label: i.title, m: monthOf(i.target_label), href: '#/item/' + i.id, app: i.app, plan: i.status === 'konzept' }; })]
    ];
    var gantt = '<div class="scroll"><div class="gantt"><div class="r h"><span></span>' + MONTHS.map(function (m) { return '<span>' + m.charAt(0).toUpperCase() + m.slice(1, 3) + '</span>'; }).join('') + '</div>' +
      roadmapRows.map(function (row) {
        var placed = row[1].filter(function (x) { return x.m && (x.m.y === year || x.m.y === null); });
        var later = row[1].filter(function (x) { return !x.m || (x.m.y && x.m.y > year); });
        return '<div class="r"><b style="font-size:13px;grid-row:span ' + Math.max(placed.length, 1) + '">' + row[0] + '</b>' +
          placed.map(function (x, k) { return '<a href="' + x.href + '" class="' + (x.plan ? 'p' : '') + '" title="' + h(x.label) + '" style="--a:' + appColor(x.app) + ';grid-column:' + (x.m.m + 2) + ' / span ' + (x.m.m === 11 ? 1 : 2) + ';grid-row:' + (k + 1) + '" data-tip="' + h(x.label) + '">' + h(x.label) + '</a>'; }).join('') +
          '</div>' + (later.length ? '<p class="lbl later" style="margin:6px 0 0">Später: ' + later.map(function (x) { return '<a href="' + x.href + '">' + h(x.label) + '</a>'; }).join(', ') + '</p>' : '');
      }).join('') + '</div></div>';

    shell('releases', '<div class="top"><div><h1>Releases & Roadmap</h1><p class="lbl">Entwicklungsgrad je Release, Checkliste für den Releasetag, Zeitstrahl ' + year + '</p></div></div>' +
      '<section class="card"><h2>Roadmap ' + year + '</h2><p class="lbl">gestrichelt = noch Konzept oder geplant</p>' + (S.app ? '' : '<div class="split" style="margin-top:6px">' + [['coach', 'Coach'], ['player', 'Player'], ['', 'Sonstige']].map(function (x) { return '<span class="n" style="--a:' + appColor(x[0]) + '">' + x[1] + '</span>'; }).join('') + '</div>') + gantt + '</section>' +
      myReleases().sort(function (a, b) { return (a.status === 'live') - (b.status === 'live') || a.sort - b.sort; }).map(function (r) {
        var it = relItems(r), g = grade(it), c = r.checklist || [];
        return '<section class="card edge" style="--a:' + appColor(r.app) + '"><div class="top"><div><p class="lbl">' + appTag(r.app) + ' ' + h(REL_KIND[r.kind]) + (r.branch ? ' · ' + h(r.branch) : '') + '</p><h2 style="font-size:20px">' + h(r.id) + ' · ' + h(r.name) + '</h2>' +
          '<p class="lbl" style="margin-top:4px">' + h(r.summary || '') + '</p></div>' +
          (isAdmin() ? '<select data-rel="' + h(r.id) + '" aria-label="Status des Releases" style="width:auto;height:36px;font-size:14px">' + Object.keys(REL_STATUS).map(function (s) { return '<option value="' + s + '"' + (s === r.status ? ' selected' : '') + '>' + REL_STATUS[s] + '</option>'; }).join('') + '</select>' : '<span class="tag">' + h(REL_STATUS[r.status]) + '</span>') +
          '<div style="text-align:right"><div class="big" style="margin:0">' + g + ' %</div><p class="lbl">' + h(r.target_label || fmtDate(r.target_on)) + '</p></div></div>' +
          '<div style="margin:14px 0 4px">' + stackBar(it, 12) + '</div>' +
          (c.length ? '<h3>Checkliste</h3><div style="display:flex;flex-direction:column;gap:6px">' + c.map(function (x, k) {
            return '<label class="check"><input type="checkbox" data-chk="' + h(r.id) + '" data-k="' + k + '"' + (x.done ? ' checked' : '') + (isAdmin() ? '' : ' disabled') + '><span>' + h(x.t) + (x.how ? '<br><small class="lbl">' + h(x.how) + '</small>' : '') + '</span></label>';
          }).join('') + '</div>' : '') +
          '<details style="margin-top:12px"' + (r.status !== 'live' && it.length <= 12 ? ' open' : '') + '><summary class="lbl" style="cursor:pointer">' + it.length + ' Work Items</summary>' + itemTable(it, true) + '</details></section>';
      }).join(''));

    document.querySelectorAll('[data-rel]').forEach(function (s) {
      s.onchange = function () { save(sb.from('intern_releases').update({ status: s.value, updated_at: new Date().toISOString(), updated_by: S.me.person }).eq('id', s.getAttribute('data-rel')), 'Release ' + s.getAttribute('data-rel') + ': ' + REL_STATUS[s.value]); };
    });
    document.querySelectorAll('[data-chk]').forEach(function (cb) {
      cb.onchange = function () {
        var r = rel(cb.getAttribute('data-chk'));
        var c = (r.checklist || []).map(function (x) { return Object.assign({}, x); });
        c[Number(cb.getAttribute('data-k'))].done = cb.checked;
        save(sb.from('intern_releases').update({ checklist: c, updated_at: new Date().toISOString(), updated_by: S.me.person }).eq('id', r.id));
      };
    });
  }

  /* ---------- Ideen & Konzepte ---------- */
  function avgVotes(id) {
    var v = S.votes.filter(function (x) { return x.item_id === id; });
    var val = v.filter(function (x) { return x.value; }), cost = v.filter(function (x) { return x.cost; });
    return {
      value: val.length ? val.reduce(function (s, x) { return s + x.value; }, 0) / val.length : null,
      cost: cost.length ? cost.reduce(function (s, x) { return s + x.cost; }, 0) / cost.length : null,
      votes: v
    };
  }
  function voteBox(i) {
    var mine = S.votes.find(function (x) { return x.item_id === i.id && x.person === S.me.person; }) || {};
    var a = avgVotes(i.id);
    var sel = function (n, cur, opts) { return '<select data-vote="' + n + '" data-item="' + i.id + '" aria-label="' + n + '"><option value="">–</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(cur) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    var scale = [[1, '1 gering'], [2, '2'], [3, '3 mittel'], [4, '4'], [5, '5 hoch']];
    return '<section class="card"><h2>Bewertung</h2><p class="lbl">' + a.votes.map(function (x) { return h(PEOPLE[x.person]) + ': ' + h(x.vote) + (x.value ? ', Nutzen ' + x.value : '') + (x.cost ? ', Aufwand ' + x.cost : ''); }).join(' · ') + (a.votes.length ? '' : 'Noch nicht bewertet.') + '</p>' +
      '<div class="grid g3" style="margin-top:10px;gap:10px">' +
      '<label class="field"><span>Meine Stimme</span>' + sel('vote', mine.vote, [['dafür', 'Dafür'], ['offen', 'Offen'], ['dagegen', 'Dagegen']]) + '</label>' +
      '<label class="field"><span>Nutzen</span>' + sel('value', mine.value, scale) + '</label>' +
      '<label class="field"><span>Aufwand</span>' + sel('cost', mine.cost, scale) + '</label></div></section>';
  }
  function bindVotes() {
    document.querySelectorAll('[data-vote]').forEach(function (s) {
      s.onchange = function () {
        var id = Number(s.getAttribute('data-item'));
        var mine = S.votes.find(function (x) { return x.item_id === id && x.person === S.me.person; }) || {};
        var row = { item_id: id, person: S.me.person, vote: mine.vote || 'offen', value: mine.value || null, cost: mine.cost || null, updated_at: new Date().toISOString() };
        var k = s.getAttribute('data-vote');
        row[k] = s.value === '' ? (k === 'vote' ? 'offen' : null) : (k === 'vote' ? s.value : Number(s.value));
        save(sb.from('intern_votes').upsert(row, { onConflict: 'item_id,person' }), 'Bewertung gespeichert');
      };
    });
  }
  function ideas() {
    var all = myItems().filter(function (i) { return i.kind === 'idee' || (i.kind !== 'bug' && (i.status === 'konzept' || i.status === 'idee')); });
    var open = myItems().filter(function (i) { return i.kind === 'idee' && (i.status === 'idee' || i.status === 'zurueckgestellt'); });
    var concepts = myItems().filter(function (i) { return i.kind !== 'idee' && i.kind !== 'bug' && i.status === 'konzept'; });
    var funnel = [
      ['Ideen', myItems().filter(function (i) { return i.kind === 'idee'; }).length, COLOR.idee],
      ['Konzept', myItems().filter(function (i) { return i.kind !== 'bug' && i.kind !== 'idee' && i.status === 'konzept'; }).length, COLOR.konzept],
      ['In Umsetzung', myItems().filter(function (i) { return i.kind !== 'bug' && i.kind !== 'idee' && ['bereit', 'in_arbeit', 'dev', 'uat'].indexOf(i.status) >= 0; }).length, COLOR.in_arbeit],
      ['Fertig', myItems().filter(function (i) { return i.kind !== 'bug' && i.kind !== 'idee' && (i.status === 'freigegeben' || i.status === 'live'); }).length, COLOR.live]
    ];
    var fmax = Math.max.apply(null, funnel.map(function (f) { return f[1]; })) || 1;
    var rated = open.map(function (i) { return { i: i, a: avgVotes(i.id) }; }).filter(function (x) { return x.a.value && x.a.cost; });
    void all;

    shell('ideen', '<div class="top"><div><h1>Ideen & Konzepte</h1><p class="lbl">Ideen sammeln und bewerten; gute Ideen werden ein Konzept und dann ein Feature</p></div><a class="btn sm pri" href="#/neu">+ Neue Idee</a></div>' +
      '<div class="row">' +
      '<section class="card"><h2>Trichter</h2><div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">' + funnel.map(function (f) {
        return '<div style="display:grid;grid-template-columns:110px 1fr 30px;gap:10px;align-items:center;font-size:14px"><span>' + f[0] + '</span><div class="bar" style="height:12px"><i style="width:' + (f[1] / fmax * 100) + '%;background:' + f[2] + '" data-tip="' + f[0] + ': ' + f[1] + '"></i></div><b style="text-align:right">' + f[1] + '</b></div>';
      }).join('') + '</div></section>' +
      '<section class="card wide"><h2>Nutzen und Aufwand</h2><p class="lbl">Durchschnitt der Bewertungen von Jens und Volker · oben links = zuerst machen</p>' +
      '<div class="matrix" role="img" aria-label="Ideen nach Nutzen und Aufwand">' +
      '<span class="q" style="left:8px;top:6px">viel Nutzen, wenig Aufwand</span><span class="q" style="right:8px;top:6px">groß, gut planen</span>' +
      '<span class="q" style="left:8px;bottom:6px">nebenbei</span><span class="q" style="right:8px;bottom:6px">eher nicht</span>' +
      '<span style="position:absolute;left:50%;top:0;bottom:0;border-left:1px dashed #232D3B"></span><span style="position:absolute;top:50%;left:0;right:0;border-top:1px dashed #232D3B"></span>' +
      rated.map(function (x) {
        var left = (x.a.cost - 1) / 4 * 86 + 4, top = (5 - x.a.value) / 4 * 80 + 10;
        return '<a href="#/item/' + x.i.id + '" style="--a:' + appColor(x.i.app) + ';left:' + left + '%;top:' + top + '%" data-tip="' + h(ts(x.i.id) + ' ' + x.i.title + ': Nutzen ' + x.a.value.toFixed(1) + ', Aufwand ' + x.a.cost.toFixed(1)) + '"><i></i>' + h(ts(x.i.id)) + '</a>';
      }).join('') + '</div><p class="lbl" style="margin-top:6px">← wenig Aufwand · viel Aufwand →' + (rated.length < open.length ? ' · ' + (open.length - rated.length) + ' Ideen noch ohne Nutzen und Aufwand' : '') + '</p></section>' +
      '</div>' +
      '<section class="card"><h2>Offene Ideen (' + open.length + ')</h2><div class="ideas" style="margin-top:12px">' + open.map(function (i) {
        var mine = S.votes.find(function (x) { return x.item_id === i.id && x.person === S.me.person; }) || {};
        var others = S.votes.filter(function (x) { return x.item_id === i.id && x.person !== S.me.person; });
        return '<div class="idea" style="--a:' + appColor(i.app) + '"><div class="hd"><a href="#/item/' + i.id + '" class="lbl">' + (S.app ? '' : appTag(i.app) + ' ') + ts(i.id) + '</a>' + (i.status === 'zurueckgestellt' ? '<span class="tag">zurückgestellt</span>' : '') + '</div>' +
          '<a href="#/item/' + i.id + '" style="color:var(--ink);font-weight:600">' + h(i.title) + '</a>' +
          (i.summary ? '<p class="lbl" style="margin:0">' + h(i.summary) + '</p>' : '') +
          (i.source ? '<small class="lbl">Quelle: ' + h(i.source) + '</small>' : '') +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:auto">' +
          '<select data-vote="vote" data-item="' + i.id + '" aria-label="Stimme"><option value="">Stimme</option>' + [['dafür', 'Dafür'], ['offen', 'Offen'], ['dagegen', 'Dagegen']].map(function (o) { return '<option value="' + o[0] + '"' + (mine.vote === o[0] && mine.updated_at ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
          '<select data-vote="value" data-item="' + i.id + '" aria-label="Nutzen"><option value="">Nutzen</option>' + [1, 2, 3, 4, 5].map(function (n) { return '<option value="' + n + '"' + (mine.value === n ? ' selected' : '') + '>Nutzen ' + n + '</option>'; }).join('') + '</select>' +
          '<select data-vote="cost" data-item="' + i.id + '" aria-label="Aufwand"><option value="">Aufwand</option>' + [1, 2, 3, 4, 5].map(function (n) { return '<option value="' + n + '"' + (mine.cost === n ? ' selected' : '') + '>Aufwand ' + n + '</option>'; }).join('') + '</select></div>' +
          (others.length ? '<small class="lbl">' + others.map(function (x) { return h(PEOPLE[x.person]) + ': ' + h(x.vote) + (x.value ? ' · N ' + x.value : '') + (x.cost ? ' · A ' + x.cost : ''); }).join('; ') + '</small>' : '') +
          (isAdmin() ? '<div class="filters" style="gap:6px"><button class="btn sm" data-promote="' + i.id + '">Zum Konzept machen</button><button class="btn sm" data-park="' + i.id + '">' + (i.status === 'zurueckgestellt' ? 'Wieder aufnehmen' : 'Zurückstellen') + '</button></div>' : '') +
          '</div>';
      }).join('') + (open.length ? '' : '<p class="lbl">Keine offenen Ideen.</p>') + '</div></section>' +
      '<section class="card"><h2>In Konzeption (' + concepts.length + ')</h2>' + itemTable(concepts, false) + '</section>');

    bindVotes();
    document.querySelectorAll('[data-promote]').forEach(function (b) {
      b.onclick = function () { updItem(Number(b.getAttribute('data-promote')), { kind: 'feature', status: 'konzept' }, 'Ist jetzt ein Feature im Konzept'); };
    });
    document.querySelectorAll('[data-park]').forEach(function (b) {
      b.onclick = function () { var it = byId(b.getAttribute('data-park')); updItem(it.id, { status: it.status === 'zurueckgestellt' ? 'idee' : 'zurueckgestellt' }); };
    });
  }

  /* ---------- Konzepte (Volltext der Konzept-Docs) ---------- */
  // Markdown aus dem Doc-Export sicher anzeigen: erst alles escapen, dann nur bekannte Formate.
  function mdInline(s) {
    var keep = [];
    var put = function (html) { keep.push(html); return '\u0000' + (keep.length - 1) + '\u0000'; };
    s = s.replace(/`([^`]+)`/g, function (_, c) { return put('<code>' + h(c) + '</code>'); });
    s = s.replace(/\\([\\`*_{}\[\]()#+\-.!|>~<])/g, function (_, c) { return put(h(c)); });
    s = h(s);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt) { return put('<span class="lbl">[Bild' + (alt ? ': ' + alt : '') + ' – im Original-Doc]</span>'); });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, txt, url) {
      var u = url.replace(/&amp;/g, '&');
      return /^https:\/\//i.test(u) ? put('<a href="' + h(u) + '" target="_blank" rel="noopener noreferrer">' + txt + '</a>') : txt;
    });
    s = s.replace(/\*\*([^*]+?)\*\*/g, '<b>$1</b>');
    s = s.replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, '$1<i>$2</i>');
    s = s.replace(/(^|[^\w])_(?!\s)([^_]+?)_(?!\w)/g, '$1<i>$2</i>');
    s = s.replace(/~~([^~]+)~~/g, '<s>$1</s>');
    return s.replace(/\u0000(\d+)\u0000/g, function (_, n) { return keep[Number(n)]; });
  }
  function mdCells(line) {
    var t = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    var out = [], cur = '';
    for (var k = 0; k < t.length; k++) {
      if (t[k] === '\\' && t[k + 1] === '|') { cur += '\\|'; k++; continue; }
      if (t[k] === '|') { out.push(cur.trim()); cur = ''; continue; }
      cur += t[k];
    }
    out.push(cur.trim());
    return out;
  }
  function slug(txt, used) {
    var b = txt.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '') || 'abschnitt';
    var s = b, n = 2;
    while (used[s]) s = b + '-' + n++;
    used[s] = 1;
    return s;
  }
  // Gibt { html, toc } zurück. toc = Überschriften der 2. Ebene für das Inhaltsverzeichnis.
  function md(src) {
    var lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    var toc = [], used = {};
    var isList = function (l) { return /^\s*([-*+]|\d+[.)])\s+/.test(l); };
    var isBlockStart = function (l) { return /^(#{1,6})\s|^```|^\s*>|^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l) || isList(l) || /^\s*\|/.test(l); };
    function para(buf) {
      return '<p>' + buf.map(function (l, k) {
        var br = /\\$/.test(l) || / {2,}$/.test(l);
        var txt = mdInline(l.replace(/\\$/, '').trim());
        return txt + (br && k < buf.length - 1 ? '<br>' : '');
      }).join(' ') + '</p>';
    }
    function list(i) {
      var base = lines[i].match(/^\s*/)[0].length;
      var ordered = /^\s*\d+[.)]\s/.test(lines[i]);
      var start = ordered ? parseInt(lines[i].trim(), 10) : 1;
      var html = '', items = [];
      while (i < lines.length) {
        var l = lines[i];
        if (!l.trim()) {
          var nx = lines[i + 1];
          if (nx !== undefined && (isList(nx) && nx.match(/^\s*/)[0].length >= base || (/^\s+\S/.test(nx) && nx.match(/^\s*/)[0].length > base))) { i++; continue; }
          break;
        }
        var ind = l.match(/^\s*/)[0].length;
        if (isList(l) && ind === base) {
          items.push({ text: l.replace(/^\s*([-*+]|\d+[.)])\s+/, ''), sub: '' });
          i++;
        } else if (isList(l) && ind > base && items.length) {
          var r = list(i);
          items[items.length - 1].sub += r.html;
          i = r.i;
        } else if (ind > base && items.length && !isList(l)) {
          items[items.length - 1].text += '\n' + l.trim();
          i++;
        } else break;
      }
      html = items.map(function (it) {
        var m = it.text.match(/^\[([ xX])\]\s+([\s\S]*)$/);
        var body = (m ? m[2] : it.text).split('\n').map(function (x) { return mdInline(x.replace(/\\$/, '')); }).join('<br>');
        return '<li' + (m ? ' class="task"' : '') + '>' + (m ? '<span class="box' + (m[1] !== ' ' ? ' on' : '') + '" aria-hidden="true"></span>' : '') + body + it.sub + '</li>';
      }).join('');
      return { html: ordered ? '<ol' + (start > 1 ? ' start="' + start + '"' : '') + '>' + html + '</ol>' : '<ul>' + html + '</ul>', i: i };
    }
    function blocks(from, to) {
      var out = '', i = from;
      while (i < to) {
        var l = lines[i];
        if (!l.trim()) { i++; continue; }
        var m;
        if (/^```/.test(l)) {
          var code = []; i++;
          while (i < to && !/^```/.test(lines[i])) code.push(lines[i++]);
          i++;
          out += '<pre><code>' + h(code.join('\n')) + '</code></pre>';
        } else if ((m = l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/))) {
          var lvl = Math.max(2, m[1].length), txt = mdInline(m[2]), id = slug(txt, used);
          if (lvl === 2) toc.push({ id: id, t: txt });
          out += '<h' + lvl + ' id="k-' + id + '">' + txt + '</h' + lvl + '>';
          i++;
        } else if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) {
          out += '<hr>'; i++;
        } else if (/^\s*\|/.test(l) && i + 1 < to && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
          var head = mdCells(l), rows = [];
          i += 2;
          while (i < to && /^\s*\|/.test(lines[i])) rows.push(mdCells(lines[i++]));
          out += '<div class="scroll"><table class="t md-t"><thead><tr>' + head.map(function (c) { return '<th>' + mdInline(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            rows.map(function (r) { return '<tr>' + head.map(function (_, k) { return '<td>' + mdInline((r[k] || '').replace(/<br\s*\/?>/gi, '\n')).replace(/\n/g, '<br>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
        } else if (/^\s*>/.test(l)) {
          var q = [];
          while (i < to && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, ''));
          out += '<blockquote>' + md(q.join('\n')).html + '</blockquote>';
        } else if (isList(l)) {
          var r = list(i); out += r.html; i = r.i;
        } else {
          var buf = [];
          while (i < to && lines[i].trim() && !(buf.length && isBlockStart(lines[i]))) buf.push(lines[i++]);
          out += para(buf);
        }
      }
      return out;
    }
    // Die erste Überschrift ist der Titel des Docs; er steht schon oben auf der Seite.
    var first = 0;
    while (first < lines.length && !lines[first].trim()) first++;
    if (/^#\s/.test(lines[first] || '')) lines[first] = '';
    return { html: blocks(0, lines.length), toc: toc };
  }
  // Erster Abschnitt (bis zur zweiten Zwischenüberschrift) als Vorschau im Work Item.
  function mdPreview(src) {
    var lines = String(src || '').replace(/\r\n?/g, '\n').split('\n'), out = [], heads = 0;
    for (var k = 0; k < lines.length; k++) {
      if (/^#\s/.test(lines[k])) continue;
      if (!heads && /^\d{1,2}\\?\. .* · @/.test(lines[k])) continue;
      if (/^##\s/.test(lines[k]) && ++heads > 1) break;
      out.push(lines[k]);
      if (out.join('\n').length > 2500) { out.push('', '…'); break; }
    }
    return md(out.join('\n')).html;
  }
  function conceptsOf(id) { return (S.concepts || []).filter(function (c) { return (c.item_ids || []).indexOf(id) >= 0; }); }
  function conceptMeta(c) {
    return 'Doc-Stand ' + (c.doc_rev != null ? h(c.doc_rev) : '–') + ' · übernommen am ' + fmtDate(c.synced_at) +
      ' · <a href="' + h(safeUrl(c.doc_url)) + '" target="_blank" rel="noopener noreferrer">Original-Doc ↗</a>';
  }
  function conceptApps(c) {
    var a = {};
    (c.item_ids || []).forEach(function (n) { var i = byId(n); if (i) a[i.app] = 1; });
    return Object.keys(a);
  }
  // Konzept-Karte im Work Item: Kurzfassung aus dem Doc, ganzer Text auf eigener Seite.
  function conceptCards(i) {
    var list = conceptsOf(i.id);
    if (!list.length) return '';
    return list.map(function (c) {
      return '<section class="card concept"><p class="lbl">Konzept</p><h2 style="margin-top:2px">' + h(c.title) + '</h2>' +
        '<p class="lbl" style="margin-top:4px">' + conceptMeta(c) + '</p><div class="md md-prev" data-prev="' + c.id + '"><p class="lbl">Lädt …</p></div>' +
        '<div style="margin-top:10px"><a class="btn sm" href="#/konzepte/' + c.id + '">Ganzes Konzept lesen</a></div></section>';
    }).join('');
  }
  function loadConceptPreviews(i) {
    var list = conceptsOf(i.id);
    if (!list.length) return;
    sb.from('intern_concepts').select('id,body_md').in('id', list.map(function (c) { return c.id; })).then(function (r) {
      (r.data || []).forEach(function (c) {
        var el = document.querySelector('[data-prev="' + c.id + '"]');
        if (el) el.innerHTML = mdPreview(c.body_md);
      });
    });
  }
  function concepts() {
    var list = (S.concepts || []).filter(function (c) { return !S.app || conceptApps(c).indexOf(S.app) >= 0; });
    shell('konzepte', '<div class="top"><div><h1>Konzepte</h1><p class="lbl">Der volle Text aller Konzept-Docs, je Work Item. Claude übernimmt jede Änderung am Doc; maßgeblich bleibt das Original-Doc.</p></div></div>' +
      (S.conceptsMissing ? '<section class="card"><p class="lbl">Die Tabelle für Konzepte ist in der Datenbank noch nicht angelegt (SQL 2026-12-30_intern-konzepte.sql).</p></section>' :
      '<section class="card"><div class="scroll"><table class="t"><thead><tr><th>Konzept</th><th>Work Items</th><th>Doc-Stand</th><th>Übernommen</th></tr></thead><tbody>' +
      (list.length ? list.map(function (c) {
        return '<tr><td><a href="#/konzepte/' + c.id + '">' + h(c.title) + '</a></td><td>' + (c.item_ids || []).map(function (n) {
          var i = byId(n);
          return i ? '<a href="#/item/' + n + '" class="tag" style="color:var(--ink2)" title="' + h(i.title) + '">' + ts(n) + '</a>' : '';
        }).join(' ') + '</td><td>' + (c.doc_rev != null ? h(c.doc_rev) : '–') + '</td><td class="nw">' + fmtDate(c.synced_at) + '</td></tr>';
      }).join('') : '<tr><td colspan="4" class="lbl">Noch keine Konzepte übernommen.</td></tr>') + '</tbody></table></div></section>'));
  }
  function conceptView(id) {
    var c = (S.concepts || []).find(function (x) { return x.id === Number(id); });
    if (!c) { shell('konzepte', '<div><a href="#/konzepte" class="lbl">← Konzepte</a></div><h1>Nicht gefunden</h1><p class="lbl">Dieses Konzept gibt es nicht.</p>'); return; }
    var items = (c.item_ids || []).map(byId).filter(Boolean);
    shell('konzepte', '<div><a href="#/konzepte" class="lbl">← Konzepte</a></div>' +
      '<div class="top"><div><p class="lbl">Konzept</p><h1>' + h(c.title) + '</h1></div><a class="btn sm" href="' + h(safeUrl(c.doc_url)) + '" target="_blank" rel="noopener noreferrer">Original-Doc ↗</a></div>' +
      '<p class="lbl">' + conceptMeta(c) + '. Grafiken und Mockups aus dem Doc sind hier nur als Text beschrieben.</p>' +
      (items.length ? '<div style="display:flex;flex-wrap:wrap;gap:8px">' + items.map(function (i) {
        return '<a class="chip card" style="padding:8px 12px;border-radius:12px;color:var(--ink)" href="#/item/' + i.id + '">' + appTag(i.app) + ' ' + ts(i.id) + ' ' + h(i.title) + ' ' + chip(i.status) + '</a>';
      }).join('') + '</div>' : '') +
      '<div class="row" style="align-items:flex-start"><article class="card md" id="k-body" style="flex:3 1 560px"><p class="lbl">Lädt …</p></article>' +
      '<nav class="card toc" id="k-toc" aria-label="Inhalt" style="flex:1 1 240px" hidden></nav></div>');
    sb.from('intern_concepts').select('body_md').eq('id', c.id).maybeSingle().then(function (r) {
      var el = document.getElementById('k-body'), tc = document.getElementById('k-toc');
      if (!el) return;
      if (r.error || !r.data) { el.innerHTML = '<p class="err">Das Konzept konnte nicht geladen werden.</p>'; return; }
      var out = md(r.data.body_md);
      el.innerHTML = out.html;
      if (out.toc.length > 2) {
        tc.hidden = false;
        tc.innerHTML = '<h2>Inhalt</h2><ol>' + out.toc.map(function (t) { return '<li><a href="#k-' + t.id + '" data-jump="k-' + t.id + '">' + t.t + '</a></li>'; }).join('') + '</ol>';
        tc.querySelectorAll('[data-jump]').forEach(function (a) {
          a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.getAttribute('data-jump')); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        });
      }
    });
  }

  /* ---------- Konto ---------- */
  function account() {
    shell('konto', '<h1>Konto</h1>' +
      '<section class="card" style="max-width:560px"><h2>Passwort ändern</h2><form id="f-pw" style="display:flex;flex-direction:column;gap:12px;margin-top:12px">' +
      '<label class="field"><span>Neues Passwort (mindestens 12 Zeichen)</span><input type="password" name="pw" minlength="12" autocomplete="new-password" required></label>' +
      '<label class="field"><span>Wiederholen</span><input type="password" name="pw2" minlength="12" autocomplete="new-password" required></label>' +
      '<p class="err" id="pw-err" hidden></p><div><button class="btn pri">Passwort speichern</button></div></form></section>' +
      '<section class="card" style="max-width:560px"><h2>Authenticator</h2><p class="lbl" style="margin-top:6px">Dein Konto ist mit einer Authenticator-App geschützt. Neues Handy oder App gelöscht? Sag Claude Bescheid: Claude gibt dir ein SQL, das den alten Eintrag löscht. Beim nächsten Anmelden zeigt die Seite dann wieder einen QR-Code.</p></section>' +
      '<section class="card" style="max-width:560px"><h2>Abmelden</h2><p class="lbl" style="margin-top:6px">' + (keepActive() ? 'Du bleibst auf diesem Gerät bis ' + fmtDate(Number(localStorage.getItem(KEEP_FLAG))) + ' angemeldet.' : 'Die Anmeldung endet, wenn du das Fenster schließt.') + '</p><div style="margin-top:12px"><button class="btn" id="b-out">Abmelden</button></div></section>');
    document.getElementById('b-out').onclick = signOut;
    document.getElementById('f-pw').onsubmit = function (e) {
      e.preventDefault();
      var f = e.target, el = document.getElementById('pw-err');
      if (f.pw.value !== f.pw2.value) { el.hidden = false; el.textContent = 'Die beiden Eingaben sind unterschiedlich.'; return; }
      sb.auth.updateUser({ password: f.pw.value }).then(function (r) {
        if (r.error) { el.hidden = false; el.textContent = r.error.message; return; }
        f.reset(); el.hidden = true; toast('Passwort geändert');
      });
    };
  }

  boot();
})();
