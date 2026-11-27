/* Arvrik website: the "Get your free Game Plan / Leak Audit" form (Lucas, Nov 25, task 536). Saves to the existing waitlist
   table with the same anonymous insert the other website forms use, named "Arvrik creator: ..." or "Arvrik business: ..." so HQ
   shows it on the right Arvrik page's Leads tab (src/lib/arvrik-site-requests.ts reads it back). Nothing is emailed from here and
   nothing is promised: the team reads it and Sam or Lucas write back. */
(function (root) {
  'use strict';
  var SB = 'https://qriqixvbiyzofdybndfo.supabase.co';
  var KEY = 'sb_publishable_Y_tKNLLO9BLRfP0AMSPjcw_9sNi3_hb';
  var KIND = 'Arvrik request';
  var TRACKS = { creator: 'Creators', business: 'Local Businesses' };
  var GOOD_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  // Nov 26 redesign (Lucas): one smart form, no "creator or business?" fork. The visitor says what they run and what they
  // want most; the lead goes to Viv (creators) or Recoup (local businesses) behind the scenes.
  var KINDS = { creator: 'Creator or coach', trainer: 'Personal trainer', gym: 'Gym or studio', medspa: 'Med spa', home: 'Home services', other: 'Something else' };
  var GOALS = { launch: 'Launch a program', attention: 'Get more attention', winback: 'Win back past customers', all: 'All of it' };

  /** Which team gets the request: programs go to the creator team, everything else to the local-business team. */
  function route(kind, goal) {
    if (goal === 'launch') return 'creator';
    if (kind === 'creator' || kind === 'trainer') return goal === 'winback' ? 'business' : 'creator';
    return 'business';
  }

  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  /** A link as typed: adds https:// when missing; null when it is not a web address. Empty is fine (it is optional). */
  function normalLink(raw) {
    var s = clean(raw);
    if (!s) return '';
    if (/^@?[A-Za-z0-9._]{2,30}$/.test(s) && s.indexOf('.') < 0) return s.charAt(0) === '@' ? s : '@' + s; // a social handle
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    return /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(s) && s.length <= 300 ? s : null;
  }

  /** Check the fields. Returns { ok:true, value } or { ok:false, field, message }. */
  function check(f) {
    var track = clean(f.track), name = clean(f.name), email = clean(f.email), what = clean(f.what), about = clean(f.about), link = normalLink(f.link);
    if (!TRACKS[track]) return { ok: false, field: 'track', message: 'Pick creator or local business.' };
    if (!what) return { ok: false, field: 'what', message: track === 'creator' ? 'What is your program or channel called?' : 'What is your business called?' };
    if (!name) return { ok: false, field: 'name', message: 'Please tell us your name.' };
    if (!GOOD_EMAIL.test(email) || email.length > 254) return { ok: false, field: 'email', message: 'That email doesn’t look quite right. Mind checking it?' };
    if (link === null) return { ok: false, field: 'link', message: 'That link doesn’t look like a web address or handle. Leave it blank if you’d rather.' };
    var kind = KINDS[clean(f.kind)] ? clean(f.kind) : '', goal = GOALS[clean(f.goal)] ? clean(f.goal) : '';
    return { ok: true, value: { track: track, kind: kind, goal: goal, name: name.slice(0, 60), email: email, what: what.slice(0, 80), about: about.slice(0, 400), link: link } };
  }

  /** The row to save (existing waitlist columns plus the free-text details column). */
  function row(v) {
    var details = [KIND, 'Track: ' + TRACKS[v.track]].concat(v.kind ? ['Runs: ' + KINDS[v.kind]] : [], v.goal ? ['Wants: ' + GOALS[v.goal]] : [], ['Name: ' + v.what, 'Contact: ' + v.name, 'Link: ' + (v.link || 'none given'), 'About: ' + (v.about || 'none given')]).join('\n').slice(0, 800);
    return { name: ('Arvrik ' + v.track + ': ' + v.what).slice(0, 80), email: v.email, wants_to_test: false, details: details };
  }

  /** Save once. Resolves { saved:true, already:bool } or rejects. */
  function save(v, fetcher) {
    return fetcher(SB + '/rest/v1/waitlist', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row(v)),
    }).then(function (res) {
      if (res.ok) return { saved: true, already: false };
      if (res.status === 409) return { saved: true, already: true };
      throw new Error('status ' + res.status);
    });
  }

  /** Counts a finished request in Google Analytics as "generate_lead" (Lucas, Nov 25). Never sends what was typed. */
  function lead(w, already) {
    try { if (w && typeof w.gtag === 'function' && !already) w.gtag('event', 'generate_lead', { form_name: 'request' }); } catch (e) { /* analytics must never break the form */ }
  }

  var api = { lead: lead, check: check, row: row, save: save, normalLink: normalLink, route: route, KINDS: KINDS, GOALS: GOALS, KIND: KIND };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root || !root.document) return;

  function wire(form) {
    var ok = form.querySelector('.ok'), err = form.querySelector('.err'), btn = form.querySelector('button[type=submit]');
    var label = btn.textContent;
    var whatLabel = form.querySelector('[data-what-label]');
    var steps = [].slice.call(form.querySelectorAll('[data-step]'));
    var bar = form.querySelector('[data-progress]');
    var at = 0;
    function pick(n) { var c = form.querySelector('[name=' + n + ']:checked'); return c ? c.value : ''; }
    function track() { return route(pick('kind'), pick('goal')); }
    function retitle() {
      var t = track();
      if (whatLabel) whatLabel.textContent = t === 'creator' ? 'Your program, channel or brand' : 'Your business name';
    }
    function show(i) {
      at = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach(function (s, j) { s.hidden = j !== at; });
      if (bar) bar.style.setProperty('--p', String((at + 1) / steps.length));
      form.setAttribute('data-at', String(at + 1));
    }
    function fail(field, message) {
      err.textContent = message;
      err.hidden = false;
      var bad = form.querySelector('[name=' + field + ']');
      if (bad) { bad.setAttribute('aria-invalid', 'true'); bad.focus(); }
    }
    function stepOk(i) {
      var s = steps[i];
      if (!s) return true;
      if (s.querySelector('[name=kind]') && !pick('kind')) { fail('kind', 'Pick what you run, even roughly.'); return false; }
      if (s.querySelector('[name=goal]') && !pick('goal')) { fail('goal', 'Pick what you want most.'); return false; }
      return true;
    }
    form.addEventListener('change', function (e) {
      if (e.target.name === 'kind' || e.target.name === 'goal') {
        retitle();
        err.hidden = true;
        // A tapped choice moves on by itself, so the first two steps are one tap each.
        var i = steps.indexOf(e.target.closest('[data-step]'));
        if (i >= 0 && i < steps.length - 1) setTimeout(function () { show(i + 1); var f = steps[i + 1].querySelector('input'); if (f) f.focus({ preventScroll: true }); }, 180);
      }
    });
    form.querySelectorAll('[data-back]').forEach(function (b) { b.addEventListener('click', function () { err.hidden = true; show(at - 1); }); });
    form.querySelectorAll('[data-next]').forEach(function (b) { b.addEventListener('click', function () { err.hidden = true; if (stepOk(at)) show(at + 1); }); });
    function done(already) {
      form.classList.add('sent');
      lead(root, already);
      var plan = track() === 'creator' ? 'Game Plan' : 'Leak Audit';
      ok.textContent = already ? 'We already have a request from that email, so you are on our list. Add anything when we write back.' : 'Thank you. We read every request ourselves and will write back with your free ' + plan + '.';
      ok.hidden = false;
      err.hidden = true;
    }
    form.addEventListener('input', function (e) { if (e.target.removeAttribute) e.target.removeAttribute('aria-invalid'); err.hidden = true; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      err.hidden = true;
      if (steps.length && at < steps.length - 1) { if (stepOk(at)) show(at + 1); return; }
      var hp = form.querySelector('[name=website2]');
      if (hp && hp.value) return; // a bot filled the hidden field
      if (!pick('kind')) { show(0); fail('kind', 'Pick what you run, even roughly.'); return; }
      if (!pick('goal')) { show(1); fail('goal', 'Pick what you want most.'); return; }
      var get = function (n) { var el = form.querySelector('[name=' + n + ']'); return el ? el.value : ''; };
      var res = check({ track: track(), kind: pick('kind'), goal: pick('goal'), name: get('name'), email: get('email'), what: get('what'), about: get('about'), link: get('link') });
      if (!res.ok) { fail(res.field, res.message); return; }
      btn.disabled = true;
      btn.textContent = 'Sending…';
      save(res.value, root.fetch.bind(root)).then(function (r) { done(r.already); }).catch(function () {
        err.textContent = 'That didn’t go through. Check your connection and try again.';
        err.hidden = false;
      }).then(function () {
        btn.disabled = false;
        btn.textContent = label;
      });
    });
    // Buttons above can pre-pick what the visitor runs (data-kind="gym"), and so can a link like ?kind=medspa.
    function preKind(k) { var r = form.querySelector('[name=kind][value=' + k + ']'); if (r) { r.checked = true; retitle(); show(1); } }
    var want = (root.location.search.match(/kind=(creator|trainer|gym|medspa|home|other)/) || [])[1];
    if (want) preKind(want);
    root.document.querySelectorAll('[data-kind]').forEach(function (a) { a.addEventListener('click', function () { preKind(a.getAttribute('data-kind')); }); });
    retitle();
    if (steps.length && !want) show(0);
  }
  function start() { root.document.querySelectorAll('form[data-request]').forEach(wire); }
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', start); else start();
})(typeof window !== 'undefined' ? window : null);
