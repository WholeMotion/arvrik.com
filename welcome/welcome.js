/* Arvrik private client intake (Lucas, Dec 7). Opens only with a client's private link (?k=<token>): the page sends it to the
   arvrik-intake function, which returns only that client's details. The answers go back to the same function, which saves them
   to HQ for Sam and Lucas. Nothing else is stored or sent. */
(function () {
  var D = window.ARVRIK_INTAKE;
  var ENDPOINT = 'https://qriqixvbiyzofdybndfo.supabase.co/functions/v1/arvrik-intake';
  var SECTIONS = { A: 'About your business', B: 'Your website', B2: 'How your website should feel' };
  var $ = function (id) { return document.getElementById(id); };
  var token = new URLSearchParams(location.search).get('k') || '';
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

  function refCards(client, f) {
    var wrap = el('div', { class: 'refs', role: 'radiogroup', 'aria-labelledby': 'l-' + f.id });
    var opts = f.id === 'ref_second' ? [{ name: '', why: 'No second choice', image: '' }].concat(client.refs) : client.refs;
    opts.forEach(function (r, i) {
      var id = f.id + '-' + i;
      var lab = el('label', { class: 'ref', for: id });
      var input = el('input', { type: 'radio', name: f.id, id: id, value: r.name });
      if ((client.prefill[f.id] || '') === r.name && r.name) input.checked = true;
      if (f.id === 'ref_second' && !r.name) input.checked = !client.prefill[f.id];
      lab.appendChild(input);
      if (r.image) lab.appendChild(el('img', { src: r.image, alt: 'Preview of the ' + r.name + ' style', loading: 'lazy', width: '320', height: '200' }));
      var t = el('span', { class: 'ref-text' });
      if (r.name) t.appendChild(el('strong', {}, r.name));
      t.appendChild(el('span', {}, r.why));
      if (r.link) { var a = el('a', { href: r.link, target: '_blank', rel: 'noopener' }, 'See the full style'); t.appendChild(a); }
      lab.appendChild(t);
      wrap.appendChild(lab);
    });
    return wrap;
  }

  function render(client) {
    $('who').textContent = 'Hi ' + client.name + '. This form takes about 15 minutes. We\'ve filled in what we already know, so please check it and add the rest.';
    var host = $('sections');
    ['A', 'B', 'B2'].forEach(function (s) {
      var fs = el('fieldset', { class: 'card' });
      fs.appendChild(el('legend', {}, SECTIONS[s]));
      D.fields.filter(function (f) { return f.section === s; }).forEach(function (f) {
        var row = el('div', { class: 'field' });
        var label = el(f.kind === 'choice' ? 'p' : 'label', { id: 'l-' + f.id, class: 'label' }, f.label + (f.required ? ' *' : ''));
        if (f.kind !== 'choice') label.setAttribute('for', f.id);
        row.appendChild(label);
        if (f.hint) row.appendChild(el('p', { class: 'hint', id: 'h-' + f.id }, f.hint));
        var pre = client.prefill[f.id] || '';
        if (f.id === 'ref_main' || f.id === 'ref_second') row.appendChild(refCards(client, f));
        else if (f.kind === 'choice') {
          var g = el('div', { class: 'choices', role: 'radiogroup', 'aria-labelledby': 'l-' + f.id });
          f.options.forEach(function (o, i) {
            var id = f.id + '-' + i;
            var l = el('label', { class: 'choice', for: id });
            var r = el('input', { type: 'radio', name: f.id, id: id, value: o });
            if (pre === o) r.checked = true;
            l.appendChild(r); l.appendChild(el('span', {}, o)); g.appendChild(l);
          });
          row.appendChild(g);
        } else {
          var input = el(f.kind === 'long' ? 'textarea' : 'input', { id: f.id, name: f.id, maxlength: String(f.max) });
          if (f.kind === 'link') { input.setAttribute('type', 'url'); input.setAttribute('placeholder', 'https://'); input.setAttribute('inputmode', 'url'); }
          else if (f.kind !== 'long') input.setAttribute('type', 'text');
          if (f.kind === 'long') input.setAttribute('rows', '3');
          if (f.hint) input.setAttribute('aria-describedby', 'h-' + f.id);
          if (f.required) input.setAttribute('required', '');
          input.value = pre;
          row.appendChild(input);
        }
        fs.appendChild(row);
      });
      host.appendChild(fs);
    });
    $('consent-text').textContent = D.consent;
    $('form').hidden = false;
    $('form').addEventListener('submit', function (e) { e.preventDefault(); send(); });
  }

  function answers() {
    var out = {};
    D.fields.forEach(function (f) {
      var radio = document.querySelector('input[name="' + f.id + '"]:checked');
      var box = document.getElementById(f.id);
      var v = radio ? radio.value : box ? box.value : '';
      if (v) out[f.id] = v.trim();
    });
    return out;
  }

  function send() {
    var status = $('status');
    if (!$('consent').checked) { status.textContent = 'Please tick the box above so we can use your answers.'; $('consent').focus(); return; }
    var missing = D.fields.filter(function (f) { return f.required && !answers()[f.id]; })[0];
    if (missing) { status.textContent = 'Please answer: ' + missing.label; var m = document.getElementById(missing.id) || document.querySelector('input[name="' + missing.id + '"]'); if (m) m.focus(); return; }
    $('send').disabled = true;
    status.textContent = 'Sending…';
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: token, consent: true, answers: answers() }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.j && res.j.error ? res.j.error : 'Something went wrong. Please try again.');
        $('form').hidden = true;
        $('thanks').hidden = false;
        $('thanks').focus();
      })
      .catch(function (err) { status.textContent = err.message || 'Something went wrong. Please try again.'; $('send').disabled = false; });
  }
})();
