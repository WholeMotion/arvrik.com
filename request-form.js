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
  // Nov 26 redesign (Lucas): one smart form. Nov 27 (Lucas, site v2): it asks "Creator or local business?" first, so the
  // lead goes to Viv (creators, track 'creator') or Recoup (local businesses, track 'business') exactly as the visitor said.
  var KINDS = { creator: 'Creator or coach', trainer: 'Personal trainer', gym: 'Gym or studio', medspa: 'Massage or med spa', home: 'HVAC or plumbing', other: 'Something else' };
  var GOALS = { course: 'A course', program: 'A program', community: 'A community', unsure: 'Not sure yet', launch: 'Launch a program', attention: 'Get more attention', winback: 'Win back past customers', all: 'All of it' };
  var CREATOR_GOALS = { course: 1, program: 1, community: 1, unsure: 1, launch: 1 };

  /** Which team gets the request: the visitor's own answer first; otherwise creators and launches go to the creator team. */
  function route(kind, goal, track) {
    if (TRACKS[track]) return track;
    if (kind === 'creator' || CREATOR_GOALS[goal]) return 'creator';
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

  var api = { lead: lead, check: check, row: row, save: save, normalLink: normalLink, route: route, KINDS: KINDS, GOALS: GOALS, KIND: KIND, SB: SB, TRACKS: TRACKS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root || !root.document) return;

  function wire(form) {
    var done = form.querySelector('.done'), doneText = form.querySelector('[data-done-text]'), err = form.querySelector('.err');
    var btn = form.querySelector('button[type=submit]'), next = form.querySelector('[data-next]'), back = form.querySelector('[data-back]');
    var whatLabel = form.querySelector('[data-what-label]'), atText = form.querySelector('[data-at-text]');
    var steps = [].slice.call(form.querySelectorAll('[data-step]'));
    var bar = form.querySelector('[data-progress]');
    var at = 0, sending = false;
    function pick(n) { var c = form.querySelector('[name=' + n + ']:checked'); return c ? c.value : ''; }
    function track() { return route(pick('kind'), pick('goal'), pick('track')); }
    function plan() { return track() === 'creator' ? 'Game Plan' : 'Leak Audit'; }
    /** The second question, the name label and the button follow the first answer. */
    function retitle() {
      var t = pick('track');
      form.querySelectorAll('[data-for]').forEach(function (g) { g.hidden = !!t && g.getAttribute('data-for') !== t; });
      if (whatLabel) whatLabel.textContent = t === 'creator' ? 'Your program, channel or brand' : 'Your business name';
      if (btn && !sending) btn.textContent = t ? 'Get my free ' + plan() : 'Get my free plan';
    }
    function show(i, focus) {
      at = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach(function (s, j) { s.hidden = j !== at; });
      if (bar) bar.style.setProperty('--p', String((at + 1) / steps.length));
      if (atText) atText.textContent = String(at + 1);
      form.setAttribute('data-at', String(at + 1));
      if (back) back.style.visibility = at > 0 ? 'visible' : 'hidden';
      if (next) next.hidden = at >= steps.length - 1;
      if (btn) btn.hidden = at < steps.length - 1;
      if (focus) {
        var first = [].slice.call(steps[at].querySelectorAll('input')).filter(function (el) { return !el.closest('[hidden]'); })[0];
        if (first) first.focus({ preventScroll: true });
      }
    }
    function clearErr() {
      err.hidden = true;
      form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); });
    }
    function fail(field, message) {
      err.textContent = message;
      err.hidden = false;
      var group = form.querySelector('[data-group=' + field + ']');
      var bad = group ? group.querySelector('input') : form.querySelector('[name=' + field + ']');
      if (group) group.setAttribute('aria-invalid', 'true');
      if (bad) { if (!group) bad.setAttribute('aria-invalid', 'true'); bad.setAttribute('aria-describedby', err.id || ''); bad.focus(); }
    }
    /** What each step needs before moving on. */
    function stepOk(i) {
      if (i === 0 && !pick('track')) { fail('track', 'Pick creator or local business.'); return false; }
      if (i === 1 && pick('track') === 'creator' && !pick('goal')) { fail('goal', 'Pick what you would like to launch, even roughly.'); return false; }
      if (i === 1 && pick('track') !== 'creator' && !pick('kind')) { fail('kind', 'Pick what you run, even roughly.'); return false; }
      return true;
    }
    form.addEventListener('change', function (e) {
      var n = e.target.name;
      if (n !== 'track' && n !== 'kind' && n !== 'goal') return;
      // The two paths ask different second questions; switching path clears the other path's answer.
      if (n === 'track') {
        var other = pick('track') === 'creator' ? 'kind' : 'goal';
        form.querySelectorAll('[name=' + other + ']').forEach(function (r) { r.checked = false; });
      }
      retitle();
      clearErr();
      // A tapped choice moves on by itself, so the first two steps are one tap each.
      var i = steps.indexOf(e.target.closest('[data-step]'));
      if (i >= 0 && i < steps.length - 1) setTimeout(function () { show(i + 1, true); }, 180);
    });
    if (back) back.addEventListener('click', function () { clearErr(); show(at - 1, true); });
    if (next) next.addEventListener('click', function () { clearErr(); if (stepOk(at)) show(at + 1, true); });
    function finish(already, v) {
      form.classList.add('sent');
      lead(root, already);
      doneText.textContent = already
        ? 'We already have a request from ' + v.email + ', so you are on our list. Add anything you like when we write back.'
        : 'Thank you, ' + v.name.split(' ')[0] + '. A real person reads every request. We will write back to ' + v.email + ' with your free ' + plan() + '.';
      done.hidden = false;
      done.focus({ preventScroll: true });
      if (done.scrollIntoView) done.scrollIntoView({ block: 'center' });
    }
    form.addEventListener('input', function (e) {
      if (e.target.type === 'radio' || !e.target.removeAttribute) return;
      e.target.removeAttribute('aria-invalid');
      e.target.removeAttribute('aria-describedby');
      err.hidden = true;
    });
    // A field left with something that will not pass is marked as soon as the visitor moves on.
    form.addEventListener('focusout', function (e) {
      var el = e.target;
      if (el.name === 'email' && el.value && !GOOD_EMAIL.test(clean(el.value))) el.setAttribute('aria-invalid', 'true');
      if (el.name === 'link' && el.value && normalLink(el.value) === null) el.setAttribute('aria-invalid', 'true');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      clearErr();
      if (steps.length && at < steps.length - 1) { if (stepOk(at)) show(at + 1, true); return; }
      var hp = form.querySelector('[name=website2]');
      if (hp && hp.value) return; // a bot filled the hidden field
      if (!pick('track')) { show(0); stepOk(0); return; }
      if (!stepOk(1)) { show(1); stepOk(1); return; }
      var get = function (n) { var el = form.querySelector('[name=' + n + ']'); return el ? el.value : ''; };
      var t = track();
      var res = check({ track: t, kind: t === 'creator' ? 'creator' : pick('kind'), goal: t === 'creator' ? pick('goal') : '', name: get('name'), email: get('email'), what: get('what'), about: get('about'), link: get('link') });
      if (!res.ok) { fail(res.field, res.message); return; }
      sending = true;
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.textContent = 'Sending…';
      save(res.value, root.fetch.bind(root)).then(function (r) { finish(r.already, res.value); }).catch(function () {
        err.textContent = 'That didn’t go through. Check your connection and try again. Your answers are still here.';
        err.hidden = false;
      }).then(function () {
        sending = false;
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        retitle();
      });
    });
    // Buttons can pre-pick the path (data-track="business"), and so can a link like ?track=creator or ?kind=medspa.
    function prePick(t, k) {
      var r = form.querySelector('[name=track][value=' + t + ']');
      if (!r) return;
      if (!r.checked) { r.checked = true; form.querySelectorAll('[name=' + (t === 'creator' ? 'kind' : 'goal') + ']').forEach(function (x) { x.checked = false; }); }
      var kr = k && t === 'business' ? form.querySelector('[name=kind][value=' + k + ']') : null;
      if (kr) kr.checked = true;
      clearErr();
      retitle();
      show(kr ? 2 : 1);
    }
    var q = root.location.search;
    var wantKind = (q.match(/kind=(creator|trainer|gym|medspa|home|other)/) || [])[1];
    var wantTrack = (q.match(/track=(creator|business)/) || [])[1] || (wantKind ? (wantKind === 'creator' ? 'creator' : 'business') : '');
    root.document.querySelectorAll('[data-track]').forEach(function (a) { a.addEventListener('click', function () { prePick(a.getAttribute('data-track')); }); });
    root.document.querySelectorAll('[data-kind]').forEach(function (a) { var k = a.getAttribute('data-kind'); a.addEventListener('click', function () { prePick(k === 'creator' ? 'creator' : 'business', k); }); });
    retitle();
    if (wantTrack) prePick(wantTrack, wantKind); else if (steps.length) show(0);
  }
  function start() { root.document.querySelectorAll('form[data-request]').forEach(wire); }
  if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', start); else start();
})(typeof window !== 'undefined' ? window : null);
