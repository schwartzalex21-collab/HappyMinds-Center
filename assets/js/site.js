/* HappyMinds Center — script unic: meniu, submeniuri, formular de programare.
   Fără dependențe, fără cookie-uri, fără cereri către terți. */
(function () {
  'use strict';
  var doc = document;

  /* ---------- Meniu ---------- */
  var nav = doc.getElementById('nav');
  var menuBtn = doc.querySelector('.menu-btn');
  var subBtns = nav ? Array.prototype.slice.call(nav.querySelectorAll('.nav__btn')) : [];
  var desktop = window.matchMedia('(min-width:1200px)');

  function closeSubs(except) {
    subBtns.forEach(function (b) {
      if (b === except) return;
      b.setAttribute('aria-expanded', 'false');
      var p = doc.getElementById(b.getAttribute('aria-controls'));
      if (p) p.classList.remove('is-open');
    });
  }
  function setMenu(open) {
    if (!nav || !menuBtn) return;
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.querySelector('.menu-btn__lbl').textContent = open ? 'Închide' : 'Meniu';
    doc.body.style.overflow = open ? 'hidden' : '';
    if (!open) closeSubs();
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
  }
  subBtns.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = b.getAttribute('aria-expanded') !== 'true';
      if (desktop.matches) closeSubs(b);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      var p = doc.getElementById(b.getAttribute('aria-controls'));
      if (p) p.classList.toggle('is-open', open);
    });
  });
  doc.addEventListener('click', function (e) {
    if (desktop.matches && nav && !e.target.closest('.has-sub')) closeSubs();
    var a = e.target.closest('a[href]');
    if (a && nav && nav.classList.contains('is-open')) setMenu(false);
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var openBtn = subBtns.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
    if (openBtn) { closeSubs(); openBtn.focus(); return; }
    if (nav && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
  });
  if (nav) {
    nav.addEventListener('focusout', function (e) {
      if (!desktop.matches) return;
      var li = e.target.closest('.has-sub');
      if (li && (!e.relatedTarget || !li.contains(e.relatedTarget))) closeSubs();
    });
  }
  desktop.addEventListener('change', function () { setMenu(false); });

  /* ---------- Formular ---------- */
  var MSG = {
    nume: 'Vă rugăm să scrieți numele dumneavoastră.',
    telefon: 'Vă rugăm să scrieți un număr de telefon valid, de exemplu 07xx xxx xxx.',
    email: 'Adresa de email nu pare corectă. Verificați-o sau lăsați câmpul gol.',
    pentru: 'Alegeți pentru cine este programarea.',
    acord: 'Avem nevoie de acordul dumneavoastră pentru a vă putea contacta.'
  };
  function telOk(v) {
    var d = v.replace(/[\s().\-\/]/g, '');
    return /^(\+?4)?0[237]\d{8}$/.test(d) || /^\+\d{9,15}$/.test(d);
  }
  function setErr(form, name, msg) {
    var box = form.querySelector('[data-err="' + name + '"]');
    var els = form.querySelectorAll('[name="' + name + '"]');
    if (box) box.textContent = msg || '';
    Array.prototype.forEach.call(els, function (el) {
      if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    });
  }
  function validate(form) {
    var f = form.elements, first = null;
    function check(name, ok, focusEl) {
      setErr(form, name, ok ? '' : MSG[name]);
      if (!ok && !first) first = focusEl;
    }
    check('nume', f.nume.value.trim().length >= 2, f.nume);
    check('telefon', telOk(f.telefon.value.trim()), f.telefon);
    var em = f.email.value.trim();
    check('email', em === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em), f.email);
    var pentru = form.querySelector('[name="pentru"]:checked');
    check('pentru', !!pentru, form.querySelector('[name="pentru"]'));
    check('acord', f.acord.checked, f.acord);
    if (first) {
      var more = first.closest('details');
      if (more) more.open = true;
      first.focus();
    }
    return !first;
  }
  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function status(form, kind, html) {
    var s = form.querySelector('.form__status');
    s.className = 'form__status' + (kind ? ' is-' + kind : '');
    s.innerHTML = html || '';
    if (html) s.focus();
  }

  Array.prototype.forEach.call(doc.querySelectorAll('form[data-hm-form]'), function (form) {
    var btn = form.querySelector('button[type="submit"]');
    var btnText = btn.textContent;
    var tel = form.getAttribute('data-tel');
    var telHref = form.getAttribute('data-tel-href');
    var callUs = 'Vă rugăm să ne sunați la <a class="nowrap" href="' + telHref + '">' + tel + '</a>.';

    form.setAttribute('novalidate', '');
    form.addEventListener('input', function (e) {
      if (e.target.name && e.target.getAttribute('aria-invalid')) setErr(form, e.target.name, '');
    });
    form.addEventListener('change', function (e) {
      if (e.target.name === 'pentru' || e.target.name === 'acord') setErr(form, e.target.name, '');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status(form, '', '');
      if (!validate(form)) return;
      btn.disabled = true;
      btn.textContent = 'Se trimite…';
      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' },
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        return res.text().then(function (t) {
          var data = null;
          try { data = JSON.parse(t); } catch (err) { /* răspunsul nu este JSON */ }
          return { ok: res.ok, data: data };
        });
      }).then(function (r) {
        if (r.ok && r.data && r.data.ok === true) {
          form.reset();
          status(form, 'ok', '<strong>Cererea a fost trimisă.</strong> Vă contactăm telefonic pentru a stabili ziua și ora primei întâlniri. Dacă este urgent, ne puteți suna la <a class="nowrap" href="' + telHref + '">' + tel + '</a>.');
        } else if (r.data && r.data.error === 'validation' && r.data.message) {
          status(form, 'err', esc(r.data.message) + ' ' + callUs);
        } else {
          status(form, 'err', '<strong>Cererea nu a putut fi trimisă acum.</strong> ' + callUs);
        }
      }).catch(function () {
        status(form, 'err', '<strong>Cererea nu a putut fi trimisă acum.</strong> Verificați conexiunea la internet sau încercați din nou mai târziu. ' + callUs);
      }).then(function () {
        if (timer) clearTimeout(timer);
        btn.disabled = false;
        btn.textContent = btnText;
      });
    });
  });
})();
