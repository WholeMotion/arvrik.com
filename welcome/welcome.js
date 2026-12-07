/* Arvrik private client welcome form, v2 (Lucas, Dec 7). Opens only with a client's private link (?k=<token>): the page sends it to
   the arvrik-intake function, which returns only that client's details. One box per piece of information, tick boxes with an
   "Other" box where there can be several answers, one box per day for opening hours, and an "anything else" box in every section.
   The answers go back to the same function, which saves them to HQ for Sam and Lucas. Nothing else is stored or sent. */
(function () {
  var D = window.ARVRIK_INTAKE;
  var ENDPOINT = 'https://qriqixvbiyzofdybndfo.supabase.co/functions/v1/arvrik-intake';
  var $ = function (id) { return document.getElementById(id); };
  var token = new URLSearchParams(location.search).get('k') || '';
  var client = null;
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text) e.textContent = text;
    return e;
  }
  function unknown() { $('unknown').hidden = false; }
  if (!D || !/^[A-Za-z0-9_-]{20,64}$/.test(token)) return unknown();
  fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: token, load: true }) })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { if (j && j.client) render(j.client); else unknown(); }, unknown);

  var split = function (v) { return (v || '').split(/;\s*/).map(function (s) { return s.trim(); }).filter(Boolean); };
  function optionsFor(f) { return f.clientOptions === 'services' ? (client.services || []) : (f.options || []); }

  function refCards(f) {
    var wrap = el('div', { class: 'refs', role: 'radiogroup', 'aria-labelledby': 'l-' + f.id });
    var opts = f.id === 'ref_second' ? [{ name: '', why: 'No second choice', image: '' }].concat(client.refs) : client.refs;
    opts.forEach(function (r, i) {
      var id = f.id + '-' + i;
      var lab = el('label', { class: 'ref' + (r.name ? '' : ' none'), for: id });
      var input = el('input', { type: 'radio', name: f.id, id: id, value: r.name });
      if ((client.prefill[f.id] || '') === r.name && r.name) input.checked = true;
      if (f.id === 'ref_second' && !r.name) input.checked = !client.prefill[f.id];
      lab.appendChild(input);
      if (r.image) lab.appendChild(el('img', { src: r.image, alt: 'Preview of the ' + r.name + ' style', loading: 'lazy', width: '320', height: '200' }));
      var t = el('span', { class: 'ref-text' });
      if (r.name) t.appendChild(el('strong', {}, r.name));
      t.appendChild(el('span', {}, r.why));
      if (r.link) t.appendChild(el('a', { href: r.link, target: '_blank', rel: 'noopener' }, 'See the full style'));
      lab.appendChild(t);
      wrap.appendChild(lab);
    });
    return wrap;
  }

  function choice(f, pre) {
    var g = el('div', { class: 'chips', role: 'radiogroup', 'aria-labelledby': 'l-' + f.id });
    f.options.forEach(function (o, i) {
      var id = f.id + '-' + i;
      var l = el('label', { class: 'chip', for: id });
      var r = el('input', { type: 'radio', name: f.id, id: id, value: o });
      if (pre === o) r.checked = true;
      l.appendChild(r); l.appendChild(el('span', {}, o)); g.appendChild(l);
    });
    return g;
  }

  function multi(f, pre) {
    var g = el('div', { class: 'multi', role: 'group', 'aria-labelledby': 'l-' + f.id });
    var chips = el('div', { class: 'chips' });
    var picked = split(pre);
    var opts = optionsFor(f);
    opts.forEach(function (o, i) {
      var id = f.id + '-' + i;
      var l = el('label', { class: 'chip', for: id });
      var c = el('input', { type: 'checkbox', name: f.id, id: id, value: o });
      if (picked.indexOf(o) >= 0) c.checked = true;
      l.appendChild(c); l.appendChild(el('span', {}, o)); chips.appendChild(l);
    });
    g.appendChild(chips);
    if (f.other) {
      var rest = picked.filter(function (p) { return opts.indexOf(p) < 0; }).join('; ');
      var oid = f.id + '-other';
      var ol = el('label', { class: 'other-label', for: oid }, opts.length ? 'Other, or more detail' : 'Type your answer');
      var oi = el('input', { type: 'text', id: oid, 'data-other': f.id, maxlength: String(f.max), placeholder: 'Type anything we missed' });
      oi.value = rest;
      g.appendChild(ol); g.appendChild(oi);
    }
    if (f.maxPick) {
      var note = el('p', { class: 'pick-note', 'aria-live': 'polite' });
      g.appendChild(note);
      var sync = function () {
        var boxes = g.querySelectorAll('input[type=checkbox]');
        var n = 0; boxes.forEach(function (b) { if (b.checked) n++; });
        boxes.forEach(function (b) { b.disabled = !b.checked && n >= f.maxPick; b.parentNode.classList.toggle('off', b.disabled); });
        note.textContent = n + ' of ' + f.maxPick + ' picked';
      };
      g.addEventListener('change', sync); sync();
    }
    return g;
  }

  function hours(f, pre) {
    var map = {};
    split(pre).forEach(function (p) { var m = p.match(/^(\w{3}):\s*(.*)$/); if (m) map[m[1]] = m[2]; });
    var g = el('div', { class: 'hours', role: 'group', 'aria-labelledby': 'l-' + f.id });
    D.days.forEach(function (d) {
      var id = f.id + '-' + d;
      var row = el('div', { class: 'day' });
      row.appendChild(el('label', { for: id }, d));
      var i = el('input', { type: 'text', id: id, 'data-day': d, maxlength: '50', placeholder: '9 am to 5 pm, or Closed', autocomplete: 'off' });
      i.value = map[d] || '';
      row.appendChild(i); g.appendChild(row);
    });
    var copy = el('button', { type: 'button', class: 'mini' }, 'Copy Monday to Tuesday–Friday');
    copy.addEventListener('click', function () {
      var mon = g.querySelector('[data-day=Mon]').value;
      ['Tue', 'Wed', 'Thu', 'Fri'].forEach(function (d) { g.querySelector('[data-day=' + d + ']').value = mon; });
      progress();
    });
    g.appendChild(copy);
    return g;
  }

  function input(f, pre) {
    var long = f.kind === 'long';
    var i = el(long ? 'textarea' : 'input', { id: f.id, name: f.id, maxlength: String(f.max) });
    var types = { link: 'url', email: 'email', tel: 'tel' };
    if (!long) i.setAttribute('type', types[f.kind] || 'text');
    if (f.kind === 'link') { i.setAttribute('placeholder', 'https://'); i.setAttribute('inputmode', 'url'); }
    if (f.kind === 'email') i.setAttribute('autocomplete', 'email');
    if (f.kind === 'tel') i.setAttribute('autocomplete', 'tel');
    if (f.placeholder) i.setAttribute('placeholder', f.placeholder);
    if (long) i.setAttribute('rows', f.max > 900 ? '5' : '3');
    if (f.hint) i.setAttribute('aria-describedby', 'h-' + f.id);
    if (f.required) i.setAttribute('required', '');
    i.value = pre;
    return i;
  }

  function render(c) {
    client = c;
    $('who').textContent = 'Hi ' + c.name + '. Your new website starts here. We have already filled in what we found about you, so most of this is a quick check. It takes about 15 minutes.';
    var host = $('sections');
    var nav = $('steps');
    D.sections.forEach(function (s, n) {
      var fs = el('fieldset', { class: 'card section', id: 'sec-' + s.id });
      var lg = el('legend', {}); lg.appendChild(el('span', { class: 'num' }, String(n + 1))); lg.appendChild(document.createTextNode(s.title));
      fs.appendChild(lg);
      fs.appendChild(el('p', { class: 'sec-intro' }, s.intro));
      var a = el('a', { href: '#sec-' + s.id, 'data-sec': s.id }); a.appendChild(el('span', { class: 'num' }, String(n + 1))); a.appendChild(el('span', { class: 't' }, s.title));
      nav.appendChild(el('li')).appendChild(a);
      D.fields.filter(function (f) { return f.section === s.id; }).forEach(function (f) {
        var row = el('div', { class: 'field' + (f.kind === 'hours' ? ' wide' : '') });
        var grouped = f.kind === 'choice' || f.kind === 'multi' || f.kind === 'hours';
        var label = el(grouped ? 'p' : 'label', { id: 'l-' + f.id, class: 'label' }, f.label);
        if (f.required) label.appendChild(el('span', { class: 'req', 'aria-label': 'required' }, ' *'));
        if (!grouped) label.setAttribute('for', f.id);
        row.appendChild(label);
        if (f.hint) row.appendChild(el('p', { class: 'hint', id: 'h-' + f.id }, f.hint));
        var pre = c.prefill[f.id] || '';
        if (f.id === 'ref_main' || f.id === 'ref_second') row.appendChild(refCards(f));
        else if (f.kind === 'choice') row.appendChild(choice(f, pre));
        else if (f.kind === 'multi') row.appendChild(multi(f, pre));
        else if (f.kind === 'hours') row.appendChild(hours(f, pre));
        else row.appendChild(input(f, pre));
        fs.appendChild(row);
      });
      host.appendChild(fs);
    });
    $('consent-text').textContent = D.consent;
    $('form').hidden = false;
    $('steps').hidden = false;
    $('form').addEventListener('submit', function (e) { e.preventDefault(); send(); });
    $('form').addEventListener('input', progress);
    $('form').addEventListener('change', progress);
    progress();
    var secs = host.querySelectorAll('.section');
    var current = '';
    var onScroll = function () {
      var id = secs[0].id;
      secs.forEach(function (s) { if (s.getBoundingClientRect().top < 160) id = s.id; });
      if (id === current) return;
      current = id;
      nav.querySelectorAll('a').forEach(function (a) {
        var on = a.getAttribute('data-sec') === id.slice(4);
        a.classList.toggle('on', on);
        if (on) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
        if (on && nav.scrollTo) nav.scrollTo({ left: a.parentNode.offsetLeft - 16, behavior: 'smooth' });
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function value(f) {
    if (f.kind === 'multi') {
      var out = [];
      document.querySelectorAll('input[name="' + f.id + '"]:checked').forEach(function (c) { out.push(c.value); });
      var o = document.querySelector('[data-other="' + f.id + '"]');
      if (o && o.value.trim()) out.push(o.value.trim());
      return out.join('; ');
    }
    if (f.kind === 'hours') {
      return D.days.map(function (d) { var v = document.querySelector('[data-day=' + d + ']').value.trim(); return v ? d + ': ' + v : ''; }).filter(Boolean).join('; ');
    }
    var radio = document.querySelector('input[name="' + f.id + '"]:checked');
    var box = document.getElementById(f.id);
    return radio ? radio.value : box ? box.value : '';
  }
  function answers() {
    var out = {};
    D.fields.forEach(function (f) { var v = value(f); if (v && v.trim()) out[f.id] = v.trim(); });
    return out;
  }

  function progress() {
    var a = answers();
    D.sections.forEach(function (s) {
      var fs = D.fields.filter(function (f) { return f.section === s.id; });
      var done = fs.filter(function (f) { return a[f.id]; }).length;
      var link = document.querySelector('#steps a[data-sec="' + s.id + '"]');
      var ready = fs.every(function (f) { return !f.required || a[f.id]; }) && done > 0;
      if (link) link.classList.toggle('done', ready);
    });
    var total = D.fields.length, n = Object.keys(a).length;
    $('meter').style.setProperty('--p', Math.round((n / total) * 100) + '%');
    $('meter-text').textContent = n + ' of ' + total + ' answered';
  }

  function send() {
    var status = $('status');
    var a = answers();
    var missing = D.fields.filter(function (f) { return f.required && !a[f.id]; })[0];
    if (missing) {
      status.textContent = 'Almost there. Please answer: ' + missing.label;
      var m = document.getElementById(missing.id) || document.querySelector('input[name="' + missing.id + '"]') || document.querySelector('[data-other="' + missing.id + '"]');
      if (m) { m.scrollIntoView({ block: 'center' }); m.focus(); }
      return;
    }
    if (!$('consent').checked) { status.textContent = 'Please tick the box above so we can use your answers.'; $('consent').focus(); return; }
    $('send').disabled = true;
    status.textContent = 'Sending…';
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: token, consent: true, answers: a }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.j && res.j.error ? res.j.error : 'Something went wrong. Please try again.');
        $('form').hidden = true;
        $('steps').hidden = true;
        $('thanks').hidden = false;
        $('thanks').focus();
        window.scrollTo(0, 0);
      })
      .catch(function (err) { status.textContent = err.message || 'Something went wrong. Please try again.'; $('send').disabled = false; });
  }
})();
